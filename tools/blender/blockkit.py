# Pixel Arcade block fighter kit, built in Blender (bpy 5.x):  python3 tools/blender/blockkit.py  -> js/chars3d/blockers.js
# Six original chunky arena fighters for STRIKE ZONE, made of bevelled blocks on a shared rigid skeleton:
#   SHADE (ninja)  COSMO (astronaut)  BRINE (pirate)  UNIT-9 (robot)  RIOT (punk)  VALOR (knight)
# Every body part is a rigid piece hung on a joint pivot (hips, spine, neck, shoulders, upper / lower arms, thighs, shins),
# so the game can pose them without skinning. Each vertex carries a palette slot (main, second, trim, skin, dark, metal,
# glow, hair, white, wood) so the game can recolour a fighter for a team, and Cycles-baked ambient occlusion.
# Faces use weighted normals, so the big faces stay flat and the bevels catch the light like moulded plastic.
# The nine weapons the fighters carry are built the same way.
# Animation clips (run, crouch, slide, air / bunny-hop, two deaths, idle) are keyframed on a hierarchy of empties with
# Bezier curves, then sampled at 30 fps into joint quaternions (three.js axes) for the game to play and blend.
# Authoring is in three.js axes (x left of the fighter, y up, z forward: the fighter faces +z); Blender gets (x, -z, y).
import bpy, bmesh, sys, os, math, json, base64, struct
from mathutils import Vector, Matrix, Euler, Quaternion

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SLOTS = ['main', 'second', 'trim', 'skin', 'dark', 'metal', 'glow', 'hair', 'white', 'wood']
SL = {k: i for i, k in enumerate(SLOTS)}

def to_b(v):
    """three.js (x, y up, z forward) -> Blender (x, -z, y)"""
    return Vector((v[0], -v[2], v[1]))

# ---------------------------------------------------------------- skeleton (three.js axes, metres, offsets from the parent)
JOINTS = [  # name, parent, offset
    ('root', None, (0, 0, 0)),
    ('hips', 'root', (0, .95, 0)),
    ('spine', 'hips', (0, .10, 0)),
    ('neck', 'spine', (0, .56, 0)),
    ('shR', 'spine', (-.24, .50, 0)), ('shL', 'spine', (.24, .50, 0)),
    ('upR', 'shR', (0, 0, 0)), ('upL', 'shL', (0, 0, 0)),
    ('loR', 'upR', (0, -.29, 0)), ('loL', 'upL', (0, -.29, 0)),
    ('thR', 'hips', (-.11, 0, 0)), ('thL', 'hips', (.11, 0, 0)),
    ('knR', 'thR', (0, -.44, 0)), ('knL', 'thL', (0, -.44, 0)),
]
JP = {n: p for n, p, o in JOINTS}
JO = {n: o for n, p, o in JOINTS}
def jworld(n):
    x = y = z = 0.0
    while n:
        o = JO[n]; x += o[0]; y += o[1]; z += o[2]; n = JP[n]
    return (x, y, z)
# rigid parts and the joint each hangs on
PARTS = {'pelvis': 'hips', 'torso': 'spine', 'head': 'neck', 'padR': 'shR', 'padL': 'shL', 'upR': 'upR', 'upL': 'upL',
         'loR': 'loR', 'loL': 'loL', 'thR': 'thR', 'thL': 'thL', 'shinR': 'knR', 'shinL': 'knL'}

# ---------------------------------------------------------------- primitive builder
class Part:
    """collects bevelled primitives for one rigid part; coordinates are relative to the part's joint pivot (three.js axes)"""
    def __init__(self, name):
        self.name = name; self.prims = []
    def box(self, c, s, slot, rot=(0, 0, 0), bev=.022, taper=(1, 1), seg=2):
        self.prims.append(('box', c, s, SL[slot], rot, bev, taper, seg)); return self
    def cyl(self, c, r, h, slot, rot=(0, 0, 0), n=10, r2=None, bev=.008):
        self.prims.append(('cyl', c, (r, h, r if r2 is None else r2), SL[slot], rot, bev, n, 1)); return self
    def ball(self, c, r, slot, n=10):
        self.prims.append(('ball', c, (r, r, r), SL[slot], (0, 0, 0), 0, n, 1)); return self

def prim_bm(kind, c, s, rot, bev, extra, seg):
    bm = bmesh.new()
    if kind == 'box':
        bmesh.ops.create_cube(bm, size=1)
        tx, tz = extra
        for v in bm.verts:
            x, y, z = v.co.x * s[0], v.co.z * s[1], -v.co.y * s[2]     # local three.js coords (create_cube is in Blender axes)
            if y > 0: x *= tx; z *= tz
            v.co = Vector((x, y, z))
        b = min(bev, min(s[0] * min(1, tx), s[1], s[2] * min(1, tz)) * .32)
        if b > .002:
            bmesh.ops.bevel(bm, geom=list(bm.verts) + list(bm.edges), offset=b, segments=seg, profile=.6, affect='EDGES', clamp_overlap=True)
    elif kind == 'cyl':
        r, h, r2 = s
        bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=extra, radius1=r, radius2=r2, depth=h)
        for v in bm.verts:     # cone axis is Blender z: make it three.js y
            v.co = Vector((v.co.x, v.co.z, -v.co.y))
        b = min(bev, r * .3, h * .3)
        if b > .002:
            edges = [e for e in bm.edges if abs(e.verts[0].co.y - e.verts[1].co.y) < 1e-5 and abs(abs(e.verts[0].co.y) - h / 2) < 1e-4]
            bmesh.ops.bevel(bm, geom=edges + list({v for e in edges for v in e.verts}), offset=b, segments=1, affect='EDGES', clamp_overlap=True)
    else:
        bmesh.ops.create_uvsphere(bm, u_segments=extra, v_segments=max(6, extra * 2 // 3), radius=s[0])
    R = Euler(rot, 'XYZ').to_matrix()
    for v in bm.verts:
        v.co = to_b(R @ v.co + Vector(c))
    return bm

def build_part(part, world_off, name):
    """join the part's primitives into one Blender object placed at its rest position; vertex int attr 'slot'"""
    out = bmesh.new()
    lay = out.verts.layers.int.new('slot')
    off = to_b(world_off)
    for kind, c, s, slot, rot, bev, extra, seg in part.prims:
        bm = prim_bm(kind, c, s, rot, bev, extra, seg)
        vm = {}
        for v in bm.verts:
            nv = out.verts.new(v.co + off); nv[lay] = slot; vm[v.index] = nv
        bm.verts.index_update()
        for f in bm.faces:
            try: out.faces.new([vm[v.index] for v in f.verts])
            except ValueError: pass
        bm.free()
    bmesh.ops.recalc_face_normals(out, faces=out.faces)
    me = bpy.data.meshes.new(name); out.to_mesh(me); out.free()
    for p in me.polygons: p.use_smooth = True
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob)
    m = ob.modifiers.new('wn', 'WEIGHTED_NORMAL'); m.mode = 'FACE_AREA'; m.weight = 100; m.keep_sharp = True; m.thresh = 1
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.modifier_apply(modifier='wn')
    return ob

# ---------------------------------------------------------------- shared body blocks
def base_body(P, o):
    """o: proportions / slots. returns dict of Part"""
    sl = o.get
    P['pelvis'].box((0, -.01, 0), (.36, .2, .22), sl('pants', 'second')).box((0, .07, 0), (.38, .07, .245), sl('belt', 'dark'), bev=.012)
    P['torso'].box((0, .27, 0), (.4, .48, .26), sl('chest', 'main'), bev=.03, taper=(1.06, 1.02))
    P['head'].box((0, .02, 0), (.13, .1, .13), 'skin', bev=.01)
    P['head'].box((0, .19, .005), (.32, .31, .31), sl('face', 'skin'), bev=.035, seg=3)
    for s, k in ((-1, 'R'), (1, 'L')):
        P['up' + k].box((0, -.13, 0), (.125, .28, .13), sl('sleeve', 'main'), bev=.02)
        P['lo' + k].box((0, -.1, 0), (.115, .21, .12), sl('forearm', 'main'), bev=.02)
        P['lo' + k].box((0, -.27, .005), (.135, .13, .14), sl('hand', 'skin'), bev=.025)
        P['th' + k].box((0, -.21, 0), (.165, .44, .175), sl('pants', 'second'), bev=.022)
        if not (o.get('peg') and s == 1):
            P['shin' + k].box((0, -.19, 0), (.15, .38, .16), sl('shin', 'second'), bev=.02)
            P['shin' + k].box((0, -.44, .035), (.17, .12, .27), sl('boot', 'dark'), bev=.03)

def face_eyes(P, slot='dark', y=.21, z=.162, gap=.07, w=.055, h=.075, white=True):
    for s in (-1, 1):
        if white: P['head'].box((s * gap, y, z - .004), (w + .03, h + .02, .02), 'white', bev=.006)
        P['head'].box((s * gap, y - .005, z + .004), (w, h, .02), slot, bev=.006)

def ninja():
    P = {k: Part(k) for k in PARTS}
    base_body(P, {'pants': 'main', 'shin': 'main', 'sleeve': 'main', 'forearm': 'main', 'chest': 'main', 'face': 'main', 'hand': 'dark', 'boot': 'dark', 'belt': 'trim'})
    h = P['head']
    h.box((0, .215, .13), (.33, .085, .07), 'skin', bev=.015)            # eye slit band
    face_eyes(P, 'dark', y=.215, z=.168, w=.06, h=.045)
    h.box((0, .3, 0), (.34, .06, .335), 'trim', bev=.012)                # headband
    h.box((0, .3, -.175), (.08, .07, .04), 'trim', bev=.01)              # knot
    for s in (-1, 1): h.box((s * .05, .25, -.3), (.06, .03, .26), 'trim', rot=(-.5, s * .25, 0), bev=.008)   # tails
    h.box((0, .3, .172), (.09, .045, .015), 'metal', bev=.006)           # band plate
    t = P['torso']
    t.box((0, .3, .02), (.42, .05, .27), 'second', rot=(0, 0, .75), bev=.01)   # cross strap
    t.box((0, .24, .13), (.18, .26, .03), 'second', bev=.01)             # wrap front
    t.box((0, .3, -.17), (.06, .78, .06), 'dark', rot=(0, 0, .75), bev=.012)   # katana sheath on the back
    t.box((.26, .62, -.17), (.05, .2, .05), 'wood', rot=(0, 0, .75), bev=.01)  # handle
    t.box((.2, .56, -.17), (.13, .03, .08), 'metal', rot=(0, 0, .75), bev=.008)   # guard
    P['pelvis'].box((-.15, .04, -.12), (.08, .2, .05), 'trim', rot=(.3, 0, .2), bev=.01)  # sash tail
    for k in 'RL':
        P['lo' + k].box((0, -.07, 0), (.125, .06, .13), 'second', bev=.01)       # wrist wraps
        P['shin' + k].box((0, -.32, 0), (.16, .08, .17), 'second', bev=.01)      # leg wraps
    for k, s in (('R', -1), ('L', 1)): P['pad' + k].box((s * .02, .02, 0), (.15, .05, .15), 'second', bev=.012)
    return P, {'main': 0x23263a, 'second': 0x3a3f5c, 'trim': 0xe0303a, 'skin': 0xe0b08a, 'dark': 0x111218, 'metal': 0xb8c0cc,
               'glow': 0xff3a48, 'hair': 0x111111, 'white': 0xf4f4f0, 'wood': 0x6a3a22}

def astronaut():
    P = {k: Part(k) for k in PARTS}
    base_body(P, {'pants': 'main', 'shin': 'main', 'sleeve': 'main', 'forearm': 'main', 'chest': 'main', 'face': 'main', 'hand': 'second', 'boot': 'second', 'belt': 'second'})
    h = P['head']
    h.box((0, .19, .0), (.36, .34, .35), 'main', bev=.06, seg=3)        # helmet shell
    h.box((0, .19, .14), (.28, .2, .1), 'glow', bev=.04, seg=3)         # visor
    h.box((0, .19, .165), (.24, .03, .05), 'white', bev=.01)            # visor glint
    h.box((-.19, .19, 0), (.04, .12, .12), 'second', bev=.012)          # ear modules
    h.box((.19, .19, 0), (.04, .12, .12), 'second', bev=.012)
    h.cyl((.12, .42, -.08), .008, .2, 'metal', n=6)                     # antenna
    h.ball((.12, .53, -.08), .022, 'glow', n=8)
    t = P['torso']
    t.box((0, .3, .14), (.24, .16, .05), 'second', bev=.012)            # chest panel
    for i, sl in enumerate(('glow', 'trim', 'white')): t.box((-.07 + i * .07, .32, .168), (.04, .04, .02), sl, bev=.006)
    t.box((0, .3, -.2), (.34, .42, .16), 'white', bev=.03)              # life-support pack
    t.box((0, .3, -.285), (.22, .26, .02), 'second', bev=.006)
    for s in (-1, 1): t.cyl((s * .12, .52, -.2), .045, .06, 'trim', n=10)  # tanks caps
    t.box((0, .07, 0), (.41, .05, .27), 'trim', bev=.012)                # orange belt stripe
    for k, s in (('R', -1), ('L', 1)):
        P['up' + k].box((0, -.16, 0), (.135, .05, .14), 'trim', bev=.01)
        P['th' + k].box((0, -.3, 0), (.175, .05, .185), 'trim', bev=.01)
        P['shin' + k].box((0, -.44, .035), (.2, .14, .3), 'second', bev=.035)   # moon boots
        P['pad' + k].box((s * .02, .02, 0), (.16, .07, .17), 'main', bev=.025)
    return P, {'main': 0xf2f2ee, 'second': 0x8a93a6, 'trim': 0xff8a1a, 'skin': 0xe8b890, 'dark': 0x1a1c22, 'metal': 0xc8ccd4,
               'glow': 0x40c8ff, 'hair': 0x222222, 'white': 0xffffff, 'wood': 0x7a5030}

def pirate():
    P = {k: Part(k) for k in PARTS}
    base_body(P, {'pants': 'second', 'shin': 'second', 'sleeve': 'main', 'forearm': 'main', 'chest': 'main', 'face': 'skin', 'hand': 'skin', 'boot': 'dark', 'belt': 'dark', 'peg': True})
    h = P['head']
    face_eyes(P, 'dark', y=.22, z=.162)
    h.box((-.07, .23, .168), (.09, .07, .02), 'dark', bev=.006)          # eye patch
    h.box((0, .245, .02), (.36, .018, .34), 'dark', rot=(0, 0, .5), bev=.004)  # patch strap
    h.box((0, .09, .12), (.3, .16, .12), 'hair', bev=.03)                # beard
    h.box((0, .02, .15), (.14, .08, .08), 'hair', bev=.02)
    h.box((0, .15, .175), (.16, .03, .03), 'hair', bev=.01)              # moustache
    h.box((0, .16, .17), (.06, .07, .05), 'skin', bev=.015)              # nose
    h.box((0, .36, 0), (.42, .05, .42), 'dark', bev=.012)                # tricorn brim
    h.box((0, .43, 0), (.3, .14, .3), 'dark', bev=.03, taper=(.8, .8))   # crown
    for a in (0, 2.09, 4.19):                                            # turned-up brim sides
        h.box((math.sin(a) * .17, .41, math.cos(a) * .17), (.3, .1, .03), 'dark', rot=(0, a, 0), bev=.01)
    h.box((0, .44, .155), (.08, .07, .02), 'white', bev=.008)            # skull emblem
    h.box((0, .38, .03), (.31, .03, .31), 'trim', bev=.006)              # gold band
    t = P['torso']
    t.box((0, .27, .135), (.18, .46, .02), 'white', bev=.006)           # shirt front
    for i in range(3): t.box((0, .14 + i * .12, .15), (.18, .02, .015), 'glow', bev=.004)   # stripes
    for s in (-1, 1):
        t.box((s * .12, .27, .14), (.06, .48, .03), 'main', bev=.008)    # lapels
        for i in range(3): t.ball((s * .12, .14 + i * .12, .158), .016, 'trim', n=6)
    t.box((0, .3, 0), (.42, .05, .275), 'dark', rot=(0, 0, -.7), bev=.008)  # bandolier
    t.box((0, .06, .14), (.1, .07, .02), 'trim', bev=.008)               # buckle
    pv = P['pelvis']
    for s in (-1, 1): pv.box((s * .1, -.17, -.07), (.17, .3, .06), 'main', rot=(.15, 0, s * -.1), bev=.012)   # coat tails
    for k, s in (('R', -1), ('L', 1)):
        P['lo' + k].box((0, -.03, 0), (.14, .07, .145), 'trim', bev=.012)   # cuffs
        P['pad' + k].box((s * .02, .02, 0), (.15, .05, .15), 'trim', bev=.012)
    P['loL'].prims = [p for p in P['loL'].prims if not (p[0] == 'box' and abs(p[1][1] + .27) < 1e-6)]   # no left hand:
    P['loL'].cyl((0, -.24, 0), .02, .1, 'metal', n=8).box((0, -.33, .03), (.025, .1, .025), 'metal', rot=(.9, 0, 0), bev=.006)  # a hook
    P['shinL'].cyl((0, -.27, 0), .045, .5, 'wood', n=8, r2=.035)        # peg leg
    P['shinL'].cyl((0, -.04, 0), .085, .1, 'dark', n=10)
    return P, {'main': 0xb8232c, 'second': 0x3a3550, 'trim': 0xf0c040, 'skin': 0xe2a878, 'dark': 0x1c1614, 'metal': 0xc0c4c8,
               'glow': 0xd02030, 'hair': 0x8a3a1a, 'white': 0xf2ece0, 'wood': 0x8a5a30}

def robot():
    P = {k: Part(k) for k in PARTS}
    base_body(P, {'pants': 'second', 'shin': 'main', 'sleeve': 'second', 'forearm': 'main', 'chest': 'main', 'face': 'main', 'hand': 'metal', 'boot': 'dark', 'belt': 'dark'})
    h = P['head']
    h.box((0, .2, 0), (.36, .3, .32), 'main', bev=.03)                   # monitor head
    h.box((0, .2, .14), (.3, .22, .05), 'dark', bev=.02)                 # screen
    for s in (-1, 1): h.box((s * .07, .23, .168), (.06, .06, .01), 'glow', bev=.008)   # pixel eyes
    h.box((0, .145, .168), (.12, .022, .01), 'glow', bev=.004)           # mouth
    for s in (-1, 1): h.cyl((s * .19, .2, 0), .05, .04, 'metal', rot=(0, 0, 1.5708), n=12)   # ear bolts
    h.cyl((0, .4, 0), .012, .12, 'metal', n=6); h.ball((0, .47, 0), .03, 'glow', n=8)
    h.box((0, .355, -.06), (.2, .03, .12), 'second', bev=.01)            # top vent
    t = P['torso']
    t.cyl((0, .32, .13), .07, .03, 'glow', rot=(1.5708, 0, 0), n=14)     # chest core
    t.cyl((0, .32, .125), .095, .03, 'metal', rot=(1.5708, 0, 0), n=14)
    for s in (-1, 1):
        for i in range(3): t.box((s * .15, .14 + i * .06, .135), (.06, .025, .01), 'second', bev=.004)
    t.box((0, .32, -.17), (.3, .34, .1), 'second', bev=.02)              # back battery
    for i in range(4): t.box((0, .2 + i * .07, -.225), (.22, .025, .01), 'glow' if i == 0 else 'dark', bev=.004)
    for k, s in (('R', -1), ('L', 1)):
        P['pad' + k].cyl((s * .02, .0, 0), .09, .11, 'metal', rot=(0, 0, 1.5708), n=12)
        P['up' + k].cyl((0, -.29, 0), .055, .13, 'metal', rot=(0, 0, 1.5708), n=10)   # elbow joint
        P['th' + k].cyl((0, -.44, 0), .07, .15, 'metal', rot=(0, 0, 1.5708), n=10)    # knee joint
        P['shin' + k].box((0, -.2, .085), (.1, .2, .02), 'glow', bev=.006)            # shin light
    return P, {'main': 0x5ec8c0, 'second': 0x3a4a5a, 'trim': 0xffc040, 'skin': 0x9aa4b0, 'dark': 0x14181e, 'metal': 0xb8c2cc,
               'glow': 0x7dff6a, 'hair': 0x222222, 'white': 0xffffff, 'wood': 0x6a4a2a}

def punk():
    P = {k: Part(k) for k in PARTS}
    base_body(P, {'pants': 'second', 'shin': 'second', 'sleeve': 'main', 'forearm': 'skin', 'chest': 'main', 'face': 'skin', 'hand': 'skin', 'boot': 'dark', 'belt': 'metal'})
    h = P['head']
    h.box((0, .23, .165), (.26, .07, .03), 'dark', bev=.01)              # shades
    h.box((0, .235, .18), (.22, .02, .01), 'glow', bev=.003)             # lens shine
    h.box((0, .12, .162), (.1, .02, .015), 'dark', bev=.004)             # grin
    h.box((0, .17, .17), (.05, .06, .04), 'skin', bev=.012)
    for i in range(6):                                                   # mohawk
        z = .12 - i * .055
        h.box((0, .38 + .04 * math.sin(i * .6), z), (.06, .16 + .04 * (i < 4), .06), 'hair', rot=(-.25 + i * .1, 0, 0), bev=.012, taper=(.4, .7))
    for s in (-1, 1): h.box((s * .165, .18, .03), (.02, .04, .02), 'metal', bev=.004)   # earrings
    t = P['torso']
    t.box((0, .25, .132), (.16, .44, .02), 'white', bev=.006)            # shirt under the jacket
    t.box((0, .27, .145), (.08, .08, .01), 'glow', bev=.004)             # print
    for s in (-1, 1): t.box((s * .12, .27, .14), (.08, .48, .03), 'main', bev=.01)
    t.box((0, .3, -.14), (.3, .3, .02), 'second', bev=.006)              # back patch
    for i in range(5): t.ball((-.12 + i * .06, .46, -.14), .014, 'metal', n=6)
    t.box((.08, .04, .14), (.2, .02, .02), 'metal', rot=(0, 0, .3), bev=.004)   # chain
    for k, s in (('R', -1), ('L', 1)):
        P['pad' + k].box((s * .02, .03, 0), (.16, .06, .16), 'main', bev=.015)
        for i in range(3): P['pad' + k].box((s * .02 + (i - 1) * .045, .08, 0), (.025, .05, .025), 'metal', bev=.004, taper=(.2, .2))   # studs
        P['lo' + k].box((0, -.05, 0), (.13, .05, .135), 'dark', bev=.008)    # wristband
        P['th' + k].box((0, -.25, .09), (.09, .05, .01), 'skin', bev=.004)   # rip
        P['shin' + k].box((0, -.36, 0), (.17, .07, .18), 'dark', bev=.012)   # boot cuff
    return P, {'main': 0x1e1e24, 'second': 0x2f5aa8, 'trim': 0xff3d9a, 'skin': 0xc8906a, 'dark': 0x0e0e12, 'metal': 0xd8dce4,
               'glow': 0xff3d9a, 'hair': 0xff2fa0, 'white': 0xf0f0f0, 'wood': 0x6a4a2a}

def knight():
    P = {k: Part(k) for k in PARTS}
    base_body(P, {'pants': 'metal', 'shin': 'metal', 'sleeve': 'second', 'forearm': 'metal', 'chest': 'metal', 'face': 'metal', 'hand': 'metal', 'boot': 'metal', 'belt': 'wood'})
    h = P['head']
    h.box((0, .19, 0), (.34, .34, .33), 'metal', bev=.04, taper=(.92, .92))   # great helm
    h.box((0, .21, .165), (.26, .03, .02), 'dark', bev=.004)             # eye slit
    h.box((0, .21, .17), (.2, .014, .01), 'glow', bev=.003)
    h.box((0, .19, .17), (.03, .3, .02), 'metal', bev=.006)              # nose ridge
    for i in range(3): h.box((.05 + i * .03, .11, .168), (.014, .05, .02), 'dark', bev=.003)   # breaths
    h.box((0, .36, 0), (.2, .04, .2), 'trim', bev=.01)                   # crown ring
    for i in range(5):                                                   # plume
        h.box((0, .43 + .02 * i, -.04 - i * .05), (.05, .12 - i * .012, .07), 'glow', rot=(.35 + i * .15, 0, 0), bev=.015)
    t = P['torso']
    t.box((0, .25, .132), (.3, .44, .02), 'main', bev=.008)              # tabard
    t.box((0, .3, .145), (.12, .14, .01), 'trim', bev=.004)              # emblem
    t.box((0, .3, .152), (.05, .1, .01), 'main', bev=.003)
    t.box((0, .3, -.135), (.3, .4, .02), 'main', bev=.008)
    pv = P['pelvis']
    pv.box((0, -.12, .12), (.26, .2, .02), 'main', bev=.006)             # tabard skirt
    pv.box((0, -.12, -.12), (.26, .2, .02), 'main', bev=.006)
    for k, s in (('R', -1), ('L', 1)):
        P['pad' + k].box((s * .03, .03, 0), (.2, .1, .2), 'metal', bev=.03, taper=(.8, .85))   # pauldrons
        P['pad' + k].box((s * .03, -.03, 0), (.21, .03, .21), 'trim', bev=.008)
        P['lo' + k].box((0, -.04, 0), (.14, .08, .15), 'metal', bev=.015, taper=(.85, .85))  # gauntlet cuff
        P['th' + k].box((0, -.42, .08), (.1, .08, .04), 'metal', bev=.012)    # knee cop
        P['shin' + k].box((0, -.44, .07), (.17, .08, .3), 'metal', bev=.02)   # sabaton
    return P, {'main': 0x2a5ad8, 'second': 0x4a4f5c, 'trim': 0xf0c040, 'skin': 0xd8aa88, 'dark': 0x101216, 'metal': 0xcfd6e0,
               'glow': 0x3d9bff, 'hair': 0x333333, 'white': 0xffffff, 'wood': 0x6a3a22}

CHARS = [('shade', 'SHADE', ninja), ('cosmo', 'COSMO', astronaut), ('brine', 'BRINE', pirate),
         ('unit9', 'UNIT-9', robot), ('riot', 'RIOT', punk), ('valor', 'VALOR', knight)]

# ---------------------------------------------------------------- weapons (gun frame: grip at the origin, barrel along +z)
def guns():
    G = {}
    def g(n): G[n] = Part(n); return G[n]
    r = g('rifle')
    r.box((0, 0, .12), (.07, .11, .42), 'dark', bev=.015).box((0, .02, .45), (.05, .06, .22), 'second', bev=.012).cyl((0, .025, .6), .016, .14, 'metal', rot=(1.5708, 0, 0), n=8)
    r.box((0, -.11, .14), (.05, .16, .07), 'dark', rot=(.25, 0, 0), bev=.012).box((0, -.08, -.02), (.05, .14, .06), 'dark', rot=(-.2, 0, 0), bev=.012)
    r.box((0, -.01, -.2), (.06, .1, .2), 'second', bev=.015).box((0, .09, .1), (.05, .05, .1), 'dark', bev=.01).box((.036, .01, .2), (.006, .02, .2), 'glow', bev=0)
    s = g('smg')
    s.box((0, 0, .06), (.07, .1, .3), 'second', bev=.015).cyl((0, .02, .28), .02, .12, 'dark', rot=(1.5708, 0, 0), n=8)
    s.box((0, -.15, .1), (.04, .22, .05), 'dark', bev=.01).box((0, -.08, -.04), (.05, .13, .055), 'dark', rot=(-.2, 0, 0), bev=.01).box((0, 0, -.16), (.035, .05, .16), 'metal', bev=.008)
    s.box((.036, .015, .06), (.006, .02, .2), 'glow', bev=0)
    sh = g('shotgun')
    sh.box((0, 0, .04), (.075, .1, .34), 'dark', bev=.015).cyl((0, .025, .42), .025, .42, 'metal', rot=(1.5708, 0, 0), n=10).cyl((0, -.03, .36), .022, .3, 'dark', rot=(1.5708, 0, 0), n=8)
    sh.box((0, -.035, .3), (.07, .07, .16), 'wood', bev=.015).box((0, -.03, -.26), (.06, .11, .26), 'wood', bev=.018).box((0, -.08, -.04), (.05, .13, .06), 'dark', rot=(-.2, 0, 0), bev=.01)
    sn = g('sniper')
    sn.box((0, 0, .08), (.07, .1, .52), 'dark', bev=.015).cyl((0, .02, .6), .016, .46, 'metal', rot=(1.5708, 0, 0), n=8).cyl((0, .11, .08), .035, .3, 'dark', rot=(1.5708, 0, 0), n=10)
    sn.cyl((0, .11, .235), .04, .02, 'glow', rot=(1.5708, 0, 0), n=10).box((0, -.03, -.3), (.06, .12, .28), 'second', bev=.018).box((0, -.08, -.03), (.05, .13, .06), 'dark', rot=(-.2, 0, 0), bev=.01)
    sn.box((.04, .03, .1), (.04, .015, .015), 'metal', bev=0)
    l = g('lmg')
    l.box((0, 0, .08), (.09, .13, .5), 'second', bev=.018).cyl((0, .02, .52), .022, .36, 'metal', rot=(1.5708, 0, 0), n=8).box((-.08, -.08, .06), (.11, .13, .15), 'dark', bev=.018)
    l.box((0, -.02, -.3), (.06, .11, .24), 'dark', bev=.015).box((0, -.08, -.03), (.05, .13, .06), 'dark', rot=(-.2, 0, 0), bev=.01).box((.046, .02, .1), (.006, .025, .3), 'glow', bev=0)
    l.box((0, .085, .12), (.07, .04, .2), 'dark', bev=.01)
    p = g('pistol')
    p.box((0, 0, .06), (.04, .055, .2), 'dark', bev=.01).box((0, -.07, 0), (.035, .1, .05), 'second', rot=(.25, 0, 0), bev=.008).box((.021, .012, .06), (.004, .012, .12), 'glow', bev=0)
    rv = g('revolver')
    rv.cyl((0, .02, .15), .016, .2, 'metal', rot=(1.5708, 0, 0), n=8).cyl((0, .0, .02), .034, .07, 'dark', rot=(1.5708, 0, 0), n=6).box((0, -.075, -.04), (.035, .11, .05), 'wood', rot=(.3, 0, 0), bev=.01)
    rv.box((0, .03, .03), (.03, .03, .14), 'metal', bev=.006)
    rl = g('rl')
    rl.cyl((0, .02, .1), .07, .95, 'second', rot=(1.5708, 0, 0), n=12).cyl((0, .02, .58), .085, .1, 'dark', rot=(1.5708, 0, 0), n=12).cyl((0, .02, -.38), .08, .08, 'dark', rot=(1.5708, 0, 0), n=12)
    rl.box((0, -.1, 0), (.04, .13, .05), 'dark', bev=.01).box((0, .11, .12), (.05, .06, .14), 'dark', bev=.01).box((0, .095, .3), (.02, .02, .2), 'glow', bev=0).cyl((0, .02, .45), .072, .04, 'trim', rot=(1.5708, 0, 0), n=12)
    k = g('knife')
    k.box((0, 0, .14), (.015, .045, .2), 'metal', bev=.004, taper=(1, .5)).box((0, 0, .03), (.05, .02, .025), 'dark', bev=.004).box((0, 0, -.04), (.03, .035, .11), 'dark', bev=.008)
    k.box((.009, .012, .14), (.002, .008, .16), 'glow', bev=0)
    return G
GUN_PAL = {'dark': 0x24262c, 'second': 0x3c414c, 'metal': 0x9aa2ae, 'wood': 0x9a6232, 'trim': 0xff8a1a, 'glow': 0xffffff}

# ---------------------------------------------------------------- AO + export
def bake_ao(ob, samples=40, dist=.22):
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = samples
    if not sc.world: sc.world = bpy.data.worlds.new('w')
    sc.world.light_settings.distance = dist
    me = ob.data
    if 'ao' not in me.color_attributes: me.color_attributes.new('ao', 'FLOAT_COLOR', 'POINT')
    me.color_attributes.active_color = me.color_attributes['ao']
    if not me.materials: me.materials.append(bpy.data.materials.new('m_' + ob.name))
    bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); bpy.context.view_layer.objects.active = ob
    bpy.ops.object.bake(type='AO', target='VERTEX_COLORS')

def b64(fmt, arr):
    return base64.b64encode(struct.pack('<%d%s' % (len(arr), fmt), *arr)).decode()

def pack(ob, pivot_b):
    """split vertices by corner normal; positions relative to the pivot, three.js axes; slot + AO per vertex"""
    me = ob.data; me.calc_loop_triangles()
    cn = me.corner_normals
    slot = me.attributes['slot'].data
    ao = me.color_attributes['ao'].data if 'ao' in me.color_attributes else None
    key2i, P, N, S, A, I = {}, [], [], [], [], []
    for tri in me.loop_triangles:
        for li in tri.loops:
            vi = me.loops[li].vertex_index; n = cn[li].vector
            k = (vi, round(n.x, 2), round(n.y, 2), round(n.z, 2))
            if k not in key2i:
                key2i[k] = len(P); co = me.vertices[vi].co - pivot_b
                P.append((co.x, co.z, -co.y)); N.append((n.x, n.z, -n.y)); S.append(slot[vi].value)
                A.append(ao[vi].color[0] if ao else 1)
            I.append(key2i[k])
    lo = [min(p[i] for p in P) for i in range(3)]; hi = [max(p[i] for p in P) for i in range(3)]
    q = [int(round((p[i] - lo[i]) / max(1e-6, hi[i] - lo[i]) * 65535)) - 32768 for p in P for i in range(3)]
    return {'n': len(P), 'lo': [round(v, 5) for v in lo], 'hi': [round(v, 5) for v in hi], 'p': b64('h', q),
            'N': b64('b', [max(-127, min(127, int(round(c * 127)))) for n in N for c in n]),
            's': b64('B', S), 'a': b64('B', [max(0, min(255, int(a * 255))) for a in A]), 'i': b64('H', I)}

def tris(ob): return sum(len(p.vertices) - 2 for p in ob.data.polygons)

# ---------------------------------------------------------------- animation: keyframed empties sampled to quaternions
# keys: {joint: [(t, (rx, ry, rz))]} three.js-style Euler (x pitch, y yaw, z roll), loc: {joint: [(t, (x, y, z))]} offsets
RUN_T = .66
def clip_defs():
    T = RUN_T; q = T / 4
    C = {}
    C['idle'] = dict(len=2.0, loop=True, rot={
        'spine': [(0, (.03, 0, 0)), (1, (.06, 0, 0)), (2, (.03, 0, 0))],
        'neck': [(0, (-.02, 0, 0)), (1, (-.05, 0, 0)), (2, (-.02, 0, 0))],
        'thR': [(0, (-.05, 0, -.04)), (2, (-.05, 0, -.04))], 'thL': [(0, (.04, 0, .04)), (2, (.04, 0, .04))],
        'knR': [(0, (.08, 0, 0)), (2, (.08, 0, 0))], 'knL': [(0, (.12, 0, 0)), (2, (.12, 0, 0))]},
        loc={'hips': [(0, (0, 0, 0)), (1, (0, -.012, 0)), (2, (0, 0, 0))]})
    C['run'] = dict(len=T, loop=True, rot={
        'thR': [(0, (-.85, 0, 0)), (q, (-.1, 0, 0)), (2 * q, (.62, 0, 0)), (3 * q, (-.25, 0, 0)), (T, (-.85, 0, 0))],
        'thL': [(0, (.62, 0, 0)), (q, (-.25, 0, 0)), (2 * q, (-.85, 0, 0)), (3 * q, (-.1, 0, 0)), (T, (.62, 0, 0))],
        'knR': [(0, (.3, 0, 0)), (q, (.25, 0, 0)), (2 * q, (1.5, 0, 0)), (3 * q, (1.6, 0, 0)), (T, (.3, 0, 0))],
        'knL': [(0, (1.5, 0, 0)), (q, (1.6, 0, 0)), (2 * q, (.3, 0, 0)), (3 * q, (.25, 0, 0)), (T, (1.5, 0, 0))],
        'hips': [(0, (0, .14, 0)), (2 * q, (0, -.14, 0)), (T, (0, .14, 0))],
        'spine': [(0, (.16, -.16, 0)), (q, (.2, 0, 0)), (2 * q, (.16, .16, 0)), (3 * q, (.2, 0, 0)), (T, (.16, -.16, 0))],
        'neck': [(0, (-.08, .04, 0)), (2 * q, (-.08, -.04, 0)), (T, (-.08, .04, 0))],
        'upR': [(0, (.5, 0, -.08)), (2 * q, (-.5, 0, -.08)), (T, (.5, 0, -.08))], 'upL': [(0, (-.5, 0, .08)), (2 * q, (.5, 0, .08)), (T, (-.5, 0, .08))],
        'loR': [(0, (-.6, 0, 0)), (T, (-.6, 0, 0))], 'loL': [(0, (-.6, 0, 0)), (T, (-.6, 0, 0))]},
        loc={'hips': [(0, (0, -.04, 0)), (q, (0, .03, 0)), (2 * q, (0, -.04, 0)), (3 * q, (0, .03, 0)), (T, (0, -.04, 0))]})
    C['crouch'] = dict(len=1.0, loop=True, rot={
        'thR': [(0, (-1.25, 0, -.1)), (1, (-1.25, 0, -.1))], 'thL': [(0, (-.55, 0, .12)), (1, (-.55, 0, .12))],
        'knR': [(0, (1.9, 0, 0)), (1, (1.9, 0, 0))], 'knL': [(0, (2.2, 0, 0)), (1, (2.2, 0, 0))],
        'spine': [(0, (.22, 0, 0)), (1, (.22, 0, 0))], 'neck': [(0, (-.12, 0, 0)), (1, (-.12, 0, 0))]},
        loc={'hips': [(0, (0, -.36, 0)), (1, (0, -.36, 0))]})
    C['slide'] = dict(len=.4, loop=True, rot={
        'root': [(0, (-.12, 0, .05)), (.2, (-.14, 0, .06)), (.4, (-.12, 0, .05))],
        'thR': [(0, (-1.5, 0, -.12)), (.4, (-1.5, 0, -.12))], 'knR': [(0, (.18, 0, 0)), (.4, (.18, 0, 0))],
        'thL': [(0, (-.35, 0, .35)), (.4, (-.35, 0, .35))], 'knL': [(0, (1.95, 0, 0)), (.4, (1.95, 0, 0))],
        'spine': [(0, (-.32, .12, 0)), (.2, (-.36, .12, 0)), (.4, (-.32, .12, 0))], 'neck': [(0, (.22, -.1, 0)), (.4, (.22, -.1, 0))],
        'upR': [(0, (.3, 0, -.5)), (.4, (.3, 0, -.5))], 'upL': [(0, (.2, 0, .9)), (.4, (.2, 0, .9))]},
        loc={'hips': [(0, (0, -.5, 0)), (.2, (0, -.51, 0)), (.4, (0, -.5, 0))]})
    # bunny-hop airtime: push-off, knees tucked at the apex, legs reaching for the landing
    C['air'] = dict(len=.6, loop=False, rot={
        'thR': [(0, (.35, 0, 0)), (.18, (-1.05, 0, -.05)), (.42, (-1.0, 0, -.05)), (.6, (-.45, 0, 0))],
        'thL': [(0, (-.3, 0, 0)), (.18, (-.7, 0, .05)), (.42, (-.75, 0, .05)), (.6, (-.2, 0, 0))],
        'knR': [(0, (.4, 0, 0)), (.18, (1.75, 0, 0)), (.42, (1.6, 0, 0)), (.6, (.45, 0, 0))],
        'knL': [(0, (.9, 0, 0)), (.18, (1.9, 0, 0)), (.42, (1.8, 0, 0)), (.6, (.6, 0, 0))],
        'spine': [(0, (.05, 0, 0)), (.18, (.22, 0, 0)), (.6, (.1, 0, 0))], 'neck': [(0, (0, 0, 0)), (.18, (-.12, 0, 0)), (.6, (-.05, 0, 0))],
        'upR': [(0, (0, 0, -.3)), (.18, (-.4, 0, -.7)), (.6, (0, 0, -.3))], 'upL': [(0, (0, 0, .3)), (.18, (-.4, 0, .7)), (.6, (0, 0, .3))]},
        loc={'hips': [(0, (0, 0, 0)), (.18, (0, .06, 0)), (.6, (0, 0, 0))]})
    # deaths: knocked back and toppling, or folding forward. root pivots at the feet.
    C['dieB'] = dict(len=1.1, loop=False, rot={
        'root': [(0, (0, 0, 0)), (.15, (-.12, 0, .05)), (.55, (-1.52, 0, .12)), (.7, (-1.42, 0, .1)), (.85, (-1.5, 0, .1)), (1.1, (-1.5, 0, .1))],
        'spine': [(0, (0, 0, 0)), (.2, (-.4, .1, 0)), (.6, (-.15, .2, 0)), (1.1, (-.1, .2, 0))],
        'neck': [(0, (0, 0, 0)), (.2, (.5, 0, 0)), (.65, (-.3, .3, 0)), (1.1, (-.2, .4, 0))],
        'thR': [(0, (0, 0, 0)), (.3, (-.7, 0, -.1)), (.7, (-.3, 0, -.2)), (1.1, (-.25, 0, -.25))],
        'thL': [(0, (0, 0, 0)), (.3, (-.2, 0, .1)), (.7, (-.9, 0, .2)), (1.1, (-.8, 0, .25))],
        'knR': [(0, (0, 0, 0)), (.3, (1.1, 0, 0)), (.7, (.3, 0, 0)), (1.1, (.4, 0, 0))],
        'knL': [(0, (0, 0, 0)), (.3, (.5, 0, 0)), (.7, (1.3, 0, 0)), (1.1, (1.2, 0, 0))],
        'upR': [(0, (0, 0, -.2)), (.25, (-2.4, 0, -.5)), (.7, (-2.9, 0, -.9)), (1.1, (-2.8, 0, -1.1))],
        'upL': [(0, (0, 0, .2)), (.25, (-2.0, 0, .8)), (.7, (-2.6, 0, 1.2)), (1.1, (-2.5, 0, 1.3))],
        'loR': [(0, (0, 0, 0)), (.3, (-.6, 0, 0)), (1.1, (-.3, 0, 0))], 'loL': [(0, (0, 0, 0)), (.3, (-1.0, 0, 0)), (1.1, (-.5, 0, 0))]},
        loc={'hips': [(0, (0, 0, 0)), (.3, (0, -.22, 0)), (.6, (0, -.12, .02)), (1.1, (0, -.12, .02))]})
    C['dieF'] = dict(len=1.1, loop=False, rot={
        'root': [(0, (0, 0, 0)), (.3, (.2, 0, -.05)), (.62, (1.5, 0, -.1)), (.76, (1.4, 0, -.08)), (.9, (1.48, 0, -.1)), (1.1, (1.48, 0, -.1))],
        'spine': [(0, (0, 0, 0)), (.3, (.5, 0, 0)), (.7, (.1, -.2, 0)), (1.1, (.05, -.2, 0))],
        'neck': [(0, (0, 0, 0)), (.3, (.3, 0, 0)), (.7, (-.6, -.5, 0)), (1.1, (-.5, -.6, 0))],
        'thR': [(0, (0, 0, 0)), (.3, (-1.1, 0, -.1)), (.7, (-.2, 0, -.15)), (1.1, (-.1, 0, -.2))],
        'thL': [(0, (0, 0, 0)), (.3, (-.9, 0, .1)), (.7, (.1, 0, .15)), (1.1, (.15, 0, .2))],
        'knR': [(0, (0, 0, 0)), (.3, (1.8, 0, 0)), (.7, (.6, 0, 0)), (1.1, (.5, 0, 0))],
        'knL': [(0, (0, 0, 0)), (.3, (1.6, 0, 0)), (.7, (.9, 0, 0)), (1.1, (1.1, 0, 0))],
        'upR': [(0, (0, 0, -.2)), (.3, (-1.4, 0, -.4)), (.7, (-2.6, 0, -.5)), (1.1, (-2.7, 0, -.6))],
        'upL': [(0, (0, 0, .2)), (.3, (-1.2, 0, .5)), (.7, (-2.4, 0, .9)), (1.1, (-2.5, 0, 1.0))],
        'loR': [(0, (0, 0, 0)), (.3, (-.9, 0, 0)), (1.1, (-.4, 0, 0))], 'loL': [(0, (0, 0, 0)), (.3, (-.7, 0, 0)), (1.1, (-.3, 0, 0))]},
        loc={'hips': [(0, (0, 0, 0)), (.3, (0, -.4, .05)), (.62, (0, -.2, .1)), (1.1, (0, -.2, .1))]})
    return C

def three_euler_to_blender(e):
    # three (x pitch, y yaw, z roll) as an intrinsic XYZ rotation -> the same rotation in Blender axes
    m3 = Euler(e, 'XYZ').to_matrix()
    C = Matrix(((1, 0, 0), (0, 0, -1), (0, 1, 0)))      # three -> Blender
    return (C @ m3 @ C.transposed()).to_euler('XYZ')

def bake_clips(fps=30):
    sc = bpy.context.scene; sc.render.fps = fps
    emp = {}
    for n, p, o in JOINTS:
        e = bpy.data.objects.new('j_' + n, None); sc.collection.objects.link(e)
        if p: e.parent = emp[p]
        e.location = to_b(o); e.rotation_mode = 'XYZ'; emp[n] = e
    rest = {n: emp[n].location.copy() for n in emp}
    out = {}
    for name, c in clip_defs().items():
        for e in emp.values():
            e.animation_data_clear(); e.rotation_euler = (0, 0, 0)
        for n in emp: emp[n].location = rest[n]
        L = c['len']
        def key(e, path, t, val):
            setattr(e, path, val); e.keyframe_insert(data_path=path, frame=1 + t * fps)
        for j, ks in c['rot'].items():
            for t, v in ks: key(emp[j], 'rotation_euler', t, three_euler_to_blender(v))
            if c['loop']:    # wrap keys so Bezier handles stay smooth across the loop seam
                t, v = ks[-2]; key(emp[j], 'rotation_euler', t - L, three_euler_to_blender(v))
                t, v = ks[1]; key(emp[j], 'rotation_euler', t + L, three_euler_to_blender(v))
        for j, ks in c.get('loc', {}).items():
            for t, v in ks: key(emp[j], 'location', t, rest[j] + to_b(v))
            if c['loop']:
                t, v = ks[-2]; key(emp[j], 'location', t - L, rest[j] + to_b(v))
                t, v = ks[1]; key(emp[j], 'location', t + L, rest[j] + to_b(v))
        nf = int(round(L * fps))
        joints = sorted(set(c['rot']) | set(c.get('loc', {})))
        tr = {j: [] for j in joints}; lc = {j: [] for j in c.get('loc', {})}
        for f in range(nf + 1):
            sc.frame_set(1 + f)
            for j in joints:
                q = emp[j].rotation_euler.to_quaternion()
                tr[j] += [round(q.x, 4), round(q.z, 4), round(-q.y, 4), round(q.w, 4)]
            for j in lc:
                d = emp[j].location - rest[j]
                lc[j] += [round(d.x, 4), round(d.z, 4), round(-d.y, 4)]
        out[name] = {'len': L, 'fps': fps, 'n': nf + 1, 'loop': c['loop'], 'q': tr, 'p': lc}
        print('clip', name, nf + 1, 'frames', len(joints), 'joints')
    for e in emp.values(): bpy.data.objects.remove(e)
    return out

# ---------------------------------------------------------------- main
def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    samples = int(os.environ.get('BLOCK_SAMPLES', '40'))
    data = {'joints': [[n, p, [round(v, 4) for v in o]] for n, p, o in JOINTS], 'parts': PARTS, 'slots': SLOTS, 'chars': [], 'guns': {}}
    for cid, cname, fn in CHARS:
        P, pal = fn()
        obs = {}
        for pn, part in P.items():
            if not part.prims: continue
            obs[pn] = build_part(part, jworld(PARTS[pn]), cid + '_' + pn)
        # AO: head, torso and pelvis bake together (they touch); limbs bake alone so a raised arm is not darkened
        core = [obs[k] for k in ('head', 'torso', 'pelvis') if k in obs]
        for ob in bpy.context.scene.objects: ob.hide_render = True
        for ob in core: ob.hide_render = False
        for ob in core: bake_ao(ob, samples)
        for k, ob in obs.items():
            if ob in core: continue
            for o2 in bpy.context.scene.objects: o2.hide_render = o2 is not ob
            bake_ao(ob, samples)
        parts = {k: pack(ob, to_b(jworld(PARTS[k]))) for k, ob in obs.items()}
        print(cname, sum(tris(o) for o in obs.values()), 'tris')
        data['chars'].append({'id': cid, 'name': cname, 'pal': {k: '#%06x' % v for k, v in pal.items()}, 'parts': parts})
        for ob in obs.values(): bpy.data.objects.remove(ob)
    for n, part in guns().items():
        ob = build_part(part, (0, 0, 0), 'gun_' + n)
        for o2 in bpy.context.scene.objects: o2.hide_render = o2 is not ob
        bake_ao(ob, samples, .08)
        data['guns'][n] = pack(ob, Vector((0, 0, 0)))
        bpy.data.objects.remove(ob)
    data['gunPal'] = {k: '#%06x' % v for k, v in GUN_PAL.items()}
    data['clips'] = bake_clips()
    js = ('// Generated by tools/blender/blockkit.py in Blender ' + bpy.app.version_string + '. Do not edit by hand.\n'
          '// Six chunky block fighters (rigid parts on joint pivots, palette slots, baked AO), nine weapons and sampled\n'
          '// animation clips (idle, run, crouch, slide, air, dieB, dieF) as joint quaternions in three.js axes.\n'
          'export const BLOCKERS=' + json.dumps(data, separators=(',', ':')) + ';\n')
    with open(os.path.join(ROOT, 'js', 'chars3d', 'blockers.js'), 'w') as f: f.write(js)
    print('blockers.js', len(js) // 1024, 'KB')

if __name__ == '__main__':
    main()
