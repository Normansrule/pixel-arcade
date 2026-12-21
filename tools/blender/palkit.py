# Pixel Arcade pal kit, built in Blender (bpy 5.x):  python3 tools/blender/palkit.py  -> js/chars3d/pals.js
# The original collectible creatures of HARBOR PALS (critters/): twelve species in six evolution pairs across six elements
# (water, fire, grass, spark, stone, gale), the young trainers (player, rivals, the lighthouse gym keeper) and the
# Shellcap, the clam-shell capsule the trainers throw to befriend a wild pal.
# Every creature is a set of rigid parts with the pivot at the joint (body, head, jaw, legs, fins, wings, tail, crest,
# antennae, claws, eye stalks). Organic masses are unions of ellipsoids and Skin-modifier chains fused by a voxel Remesh,
# relaxed by a Smooth modifier, roughened by a Displace where the creature is mossy or rocky, decimated, and their ambient
# occlusion baked in Cycles into vertex colours. Each vertex carries a palette slot (base, belly, accent, dark, glow,
# horn, blush, extra), so one draw call shows several colours; the game picks the palette per species or per trainer.
# The rig description (parent, joint offset, animation role, mirrored copies) and the big expressive eye sockets (found by
# ray casting onto the sculpted head) are exported next to the meshes, so the game builds every pal from data.
# Authoring axes (three.js): x = the creature's left, y = up, z = forward. Left limbs only: the game mirrors them.
#   python3 tools/blender/palkit.py --render DIR    also renders a workbench contact sheet of every rig into DIR
import bpy, bmesh, sys, os, math, json, random
from mathutils import Vector, Matrix, Euler
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import charkit as K

BASE, BELLY, ACC, DARK, GLOW, HORN, BLUSH, EXTRA = range(8)
PI = math.pi
RENDER = sys.argv[sys.argv.index('--render') + 1] if '--render' in sys.argv else None

def B(p): return Vector((p[0], -p[2], p[1]))
def A(p): return Vector((p[0], p[2], -p[1]))
def v3(r): return (r, r, r) if isinstance(r, (int, float)) else tuple(r)
def sm(a, b, x):
    t = max(0.0, min(1.0, (x - a) / (b - a))); return t * t * (3 - 2 * t)

# ---------------------------------------------------------------- primitives (authoring axes)
def mk(bm, name='p', c=(0, 0, 0), s=1, rot=None):
    s = v3(s)
    R = Euler(rot, 'XYZ').to_matrix() if rot else Matrix.Identity(3)
    for v in bm.verts:
        p = R @ Vector((v.co.x * s[0], v.co.y * s[1], v.co.z * s[2]))
        v.co = B((p.x + c[0], p.y + c[1], p.z + c[2]))
    if (s[0] * s[1] * s[2]) < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob)
    for p in me.polygons: p.use_smooth = True
    return ob

def sph(c, r, rot=None, seg=24, rings=14, fn=None):
    """an ellipsoid; fn(p) may reshape the unit sphere (authoring axes) before scaling."""
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=rings, radius=1)
    for v in bm.verts:
        p = Vector((v.co.x, v.co.z, v.co.y))
        v.co = Vector(fn(p)) if fn else p
    bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
    ob = mk(bm, 'sph', c, r, rot); fix_normals(ob); return ob

def cone(p0, d, r, l, seg=8):
    """a pointed cone (claw, tooth, spike, beak) from p0 along direction d."""
    d = Vector(d).normalized(); p0 = Vector(p0)
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r * .06, depth=l)
    q = Vector((0, 0, 1)).rotation_difference(d).to_matrix()
    for v in bm.verts: v.co = q @ v.co + p0 + d * l * .5
    ob = mk(bm, 'cone'); fix_normals(ob); return ob

def cyl(p0, p1, r0, r1=None, seg=14):
    r1 = r0 if r1 is None else r1
    p0, p1 = Vector(p0), Vector(p1); d = p1 - p0; L = d.length
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r0, radius2=max(r1, 1e-4), depth=L)
    q = Vector((0, 0, 1)).rotation_difference(d.normalized()).to_matrix()
    for v in bm.verts: v.co = q @ v.co + (p0 + p1) / 2
    ob = mk(bm, 'cyl'); fix_normals(ob); return ob

def box(c, size, rot=None):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts: v.co = Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2]))
    return mk(bm, 'box', c, 1, rot)

def torus(c, R, r, rot=None, seg=24, rseg=8):
    bm = bmesh.new(); rings = []
    for i in range(seg):
        a = i / seg * 2 * PI; ring = []
        for k in range(rseg):
            b = k / rseg * 2 * PI
            ring.append(bm.verts.new(((R + r * math.cos(b)) * math.cos(a), r * math.sin(b), (R + r * math.cos(b)) * math.sin(a))))
        rings.append(ring)
    for i in range(seg):
        for k in range(rseg):
            bm.faces.new((rings[i][k], rings[i][(k + 1) % rseg], rings[(i + 1) % seg][(k + 1) % rseg], rings[(i + 1) % seg][k]))
    ob = mk(bm, 'tor', c, 1, rot); fix_normals(ob); return ob

def fix_normals(ob):
    bm = bmesh.new(); bm.from_mesh(ob.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    if bm.calc_volume(signed=True) < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
    bm.to_mesh(ob.data); bm.free()

def skin(chains, sub=2):
    """chains: [(points, radii, attach index or None)] grown by the Skin modifier."""
    V, E, Rr = [], [], []
    for pts, rad, at in chains:
        s = len(V)
        V += [B(p) for p in pts]; E += [(s + i, s + i + 1) for i in range(len(pts) - 1)]
        Rr += [(r, r) if isinstance(r, (int, float)) else tuple(r)[:2] for r in rad]
        if at is not None: E.append((at, s))
    me = bpy.data.meshes.new('skin'); me.from_pydata(V, E, [])
    ob = bpy.data.objects.new('skin', me); bpy.context.scene.collection.objects.link(ob)
    sk = ob.modifiers.new('skin', 'SKIN'); sk.use_smooth_shade = True
    for i, r in enumerate(Rr):
        sv = me.skin_vertices[0].data[i]; sv.radius = r; sv.use_root = (i == 0)
    ss = ob.modifiers.new('sub', 'SUBSURF'); ss.levels = sub; ss.render_levels = sub
    apply_mods(ob); return ob

def fin(outline, thick, sub=2, bend=None):
    """a thin membrane (fin, wing, leaf, sail) from a 3D outline; bend(p) reshapes it before it is made solid."""
    me = bpy.data.meshes.new('fin'); me.from_pydata([B(p) for p in outline], [], [list(range(len(outline)))])
    ob = bpy.data.objects.new('fin', me); bpy.context.scene.collection.objects.link(ob)
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.triangulate(bm, faces=bm.faces[:])
    if sub: bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=sub, use_grid_fill=True)
    if bend:
        for v in bm.verts: v.co = B(bend(A(v.co)))
    bm.to_mesh(me); bm.free()
    so = ob.modifiers.new('so', 'SOLIDIFY'); so.thickness = thick; so.offset = 0
    apply_mods(ob); fix_normals(ob)
    for p in me.polygons: p.use_smooth = True
    return ob

def apply_mods(ob):
    bpy.context.view_layer.objects.active = ob
    for m in list(ob.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)

def tri_count(ob): return sum(len(p.vertices) - 2 for p in ob.data.polygons)

def dec(ob, tris):
    n = tri_count(ob)
    if n > tris:
        m = ob.modifiers.new('dec', 'DECIMATE'); m.ratio = tris / n
        apply_mods(ob)
    return ob

def joinall(obs):
    a = obs[0]
    for b in obs[1:]: K.join(a, b)
    return a

def fuse(obs, voxel=.012, smooth=5, disp=0.0, disp_size=.1):
    """union pieces into one seamless skin: voxel remesh, relax, optional noise displacement."""
    a = joinall(list(obs))
    m = a.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = voxel; m.use_smooth_shade = True
    if smooth:
        s = a.modifiers.new('s', 'SMOOTH'); s.factor = .5; s.iterations = smooth
    if disp:
        tex = bpy.data.textures.new('n', 'CLOUDS'); tex.noise_scale = disp_size; tex.noise_depth = 2
        d = a.modifiers.new('d', 'DISPLACE'); d.texture = tex; d.strength = disp; d.mid_level = .5
    apply_mods(a)
    for p in a.data.polygons: p.use_smooth = True
    return a

def deform(ob, fn):
    for v in ob.data.vertices: v.co = B(fn(A(v.co)))
    return ob

PARTS = {}    # geometry name -> object
RIGS = {}     # rig name -> description

def part(name, pieces, tris=700):
    """pieces: [(slot, object)]; slot is a palette index or fn(p) -> index evaluated per vertex (authoring axes)."""
    obs = []
    for slot, ob in pieces:
        at = ob.data.attributes.new('slot', 'INT', 'POINT')
        for i, d in enumerate(at.data):
            d.value = slot(A(ob.data.vertices[i].co)) if callable(slot) else slot
        obs.append(ob)
    o = joinall(obs); o.name = name
    dec(o, tris)
    PARTS[name] = o
    return o

def organic(name, pieces, slot, tris=900, voxel=.012, smooth=5, disp=0.0, disp_size=.1, extra=()):
    """fuse pieces into one organic mass coloured by slot(p); extra [(slot, object)] are hard pieces kept separate."""
    o = fuse(pieces, voxel, smooth, disp, disp_size)
    dec(o, tris)
    return part(name, [(slot, o)] + list(extra), tris=tris + sum(tri_count(e[1]) for e in extra))

def pack(ob):
    me = ob.data; me.calc_loop_triangles()
    P = [A(v.co) for v in me.vertices]
    N = [A(v.normal) for v in me.vertices]
    ao = [c.color[0] for c in me.color_attributes['ao'].data]
    sl = [d.value for d in me.attributes['slot'].data]
    I = [i for t in me.loop_triangles for i in t.vertices]
    lo = [min(p[i] for p in P) for i in range(3)]; hi = [max(p[i] for p in P) for i in range(3)]
    q = [int(round((p[i] - lo[i]) / max(1e-6, hi[i] - lo[i]) * 65535)) - 32768 for p in P for i in range(3)]
    return {'n': len(P), 'lo': [round(v, 4) for v in lo], 'hi': [round(v, 4) for v in hi], 'p': K.b64('h', q),
            'N': K.b64('b', [max(-127, min(127, int(round(c * 127)))) for n in N for c in n]),
            'a': K.b64('B', [max(0, min(255, int(a * 255))) for a in ao]), 's': K.b64('B', sl), 'i': K.b64('H', I)}

# ---------------------------------------------------------------- rigs
class Rig:
    """nodes: id -> {geo, parent, at, role, mirror}; eyes cast onto a node's surface."""
    def __init__(s, name, pal, height, fly=0.0, glow=0.0, **kw):
        s.name = name; s.nodes = []; s.eyes = []; s.pal = pal; s.h = height; s.fly = fly; s.glow = glow; s.meta = kw
        RIGS[name] = s
    def node(s, id, geo, parent=None, at=(0, 0, 0), role='', mirror=False, rot=(0, 0, 0)):
        s.nodes.append({'id': id, 'g': geo, 'p': parent, 'at': [round(v, 4) for v in at], 'r': role,
                        'rot': [round(v, 4) for v in rot]})
        if mirror:
            s.nodes.append({'id': id + 'R', 'g': geo, 'p': parent, 'at': [round(-at[0], 4), round(at[1], 4), round(at[2], 4)],
                            'r': role, 'm': 1, 'rot': [round(rot[0], 4), round(-rot[1], 4), round(-rot[2], 4)]})
    def eye(s, node, center, yaw, pitch, r, iris=None, twin=False):
        """cast from outside toward center along (yaw from +z toward +x, pitch up) and sit the eye in the surface.
        twin: one eye on a mirrored node pair (eye stalks) instead of a left/right pair on one node."""
        ob = PARTS[next(n['g'] for n in s.nodes if n['id'] == node)]
        t = K.bvh_of(ob)
        for sgn in ((1,) if twin else (1, -1)):
            y, p = math.radians(yaw) * sgn, math.radians(pitch)
            d = Vector((math.sin(y) * math.cos(p), math.sin(p), math.cos(y) * math.cos(p)))
            c = Vector(center)
            hit = t.ray_cast(B(c + d * 3), B(-d) - B((0, 0, 0)))
            if hit[0] is None:
                print('eye miss', s.name, node); hp, hn = c + d * r, d
            else:
                hp, hn = A(hit[0]), A(hit[1]).normalized()
            n = (hn * .55 + d * .45).normalized()
            e = hp - n * r * .42
            s.eyes.append({'n': node, 'at': [round(v, 4) for v in e], 'd': [round(v, 4) for v in n], 'r': r,
                           'iris': iris or 0})
            if twin: s.eyes.append(dict(s.eyes[-1], n=node + 'R'))
    def out(s):
        o = {'nodes': s.nodes, 'eyes': s.eyes, 'pal': s.pal, 'h': s.h}
        if s.fly: o['fly'] = s.fly
        if s.glow: o['glow'] = s.glow
        o.update(s.meta)
        return o

def L(*a): return list(a)

# ================================================================ WATER: Drizzlet -> Torrentail
def drizzlet():
    # a round raindrop pup with a curling wave crest, flippers and a fluke tail
    def drop(p):
        k = 1 - .32 * max(0, p.y) ** 2
        return Vector((p.x * k, p.y, p.z * k + .1 * max(0, p.y) ** 2 * -1))
    body = organic('drizBody', [sph((0, 0, 0), (.3, .31, .29), fn=drop),
                                sph((0, -.05, .2), (.13, .1, .09))],                       # little muzzle
                   lambda p: BELLY if (p.z > .12 and p.y < .06) or (p.y < -.2) else BASE, tris=1200)
    crest = organic('drizCrest', [skin([([(0, 0, 0), (0, .1, -.03), (0, .17, -.11), (0, .15, -.2), (0, .08, -.22), (0, .04, -.17)],
                                         [.075, .06, .05, .04, .03, .02], None)])],
                    lambda p: BELLY if p.z < -.13 else BASE, tris=420)
    flip = organic('drizFlip', [skin([([(0, 0, 0), (.08, -.05, .03), (.15, -.11, .04)], [(.05, .03), (.06, .03), (.04, .02)], None)])],
                   lambda p: BASE, tris=260)
    fluke = part('drizFluke', [(lambda p: BELLY if p.z < -.12 else BASE,
                               fin([(0, 0, .02), (.08, .02, -.12), (.13, .04, -.2), (.04, .03, -.16), (0, .02, -.12),
                                    (-.04, .03, -.16), (-.13, .04, -.2), (-.08, .02, -.12)], .03,
                                   bend=lambda p: Vector((p.x, p.y + .25 * p.x * p.x, p.z)))),
                              (BASE, skin([([(0, 0, .06), (0, .01, -.06)], [.06, .04], None)]))], tris=300)
    foot = organic('drizFoot', [sph((0, -.03, .02), (.07, .05, .08))], lambda p: BELLY, tris=160)
    r = Rig('drizzlet', [0x45a8f0, 0xe6f6ff, 0x2d6fc0, 0x10203a, 0x9ee8ff, 0xffffff, 0xff9fb4, 0x45a8f0], .72)
    r.node('body', 'drizBody', None, (0, .32, 0), 'body')
    r.node('crest', 'drizCrest', 'body', (0, .27, -.02), 'crest')
    r.node('fin', 'drizFlip', 'body', (.25, -.05, .02), 'fin', mirror=True)
    r.node('tail', 'drizFluke', 'body', (0, -.16, -.26), 'tail')
    r.node('leg', 'drizFoot', 'body', (.12, -.25, .06), 'leg', mirror=True)
    r.eye('body', (0, .04, 0), 27, 13, .095)

def torrentail():
    # a long newt-like tide runner with a frothy wave sail along its back, gill fronds and a finned tail
    body = organic('torBody', [skin([([(0, 0, -.42), (0, .02, -.15), (0, .04, .15), (0, .07, .38)],
                                      [(.21, .19), (.28, .26), (.28, .25), (.22, .2)], None)])],
                   lambda p: BELLY if p.y < -.09 else BASE, tris=1100)
    head = organic('torHead', [sph((0, .02, .16), (.21, .17, .22)), sph((0, -.01, .3), (.16, .11, .12)),
                               skin([([(.16, .05, .04), (.26, .14, -.06), (.31, .21, -.14)], [.045, .032, .015], None)]),
                               skin([([(-.16, .05, .04), (-.26, .14, -.06), (-.31, .21, -.14)], [.045, .032, .015], None)]),
                               skin([([(.17, -.01, .06), (.29, .04, -.05)], [.04, .02], None)]),
                               skin([([(-.17, -.01, .06), (-.29, .04, -.05)], [.04, .02], None)])],
                   lambda p: ACC if abs(p.x) > .2 else BELLY if p.y < -.06 else BASE, tris=1300)
    jaw = organic('torJaw', [sph((0, -.02, .12), (.15, .06, .17))], lambda p: BELLY, tris=320)
    def wave(p):
        return Vector((p.x + .03 * math.sin(p.z * 14), p.y, p.z))
    sail = part('torSail', [(lambda p: BELLY if p.y > .2 else ACC,
                             fin([(0, 0, .36), (0, .2, .26), (0, .14, .14), (0, .3, .02), (0, .2, -.1), (0, .35, -.22),
                                  (0, .2, -.3), (0, .12, -.42), (0, 0, -.44)], .028, sub=3, bend=wave))], tris=500)
    tail = organic('torTail', [skin([([(0, 0, 0), (0, .02, -.3), (0, .08, -.58), (0, .15, -.82)], [.16, .12, .075, .03], None)])],
                   lambda p: BELLY if p.y < -.06 else BASE, tris=500,
                   extra=[(ACC, fin([(0, .02, -.25), (0, .17, -.5), (0, .28, -.86), (0, .1, -.8), (0, -.07, -.55)], .022))])
    leg = organic('torLeg', [skin([([(0, 0, 0), (.06, -.13, .03), (.08, -.24, .07)], [.09, .07, .06], None)]),
                             sph((.08, -.27, .11), (.08, .04, .09))], lambda p: BASE if p.y > -.22 else BELLY, tris=360)
    r = Rig('torrentail', [0x2160c8, 0xdaf0ff, 0x46b8f0, 0x0c1830, 0x9ee8ff, 0xffffff, 0xff9fb4, 0x2160c8], 1.15)
    r.node('body', 'torBody', None, (0, .5, 0), 'body')
    r.node('neck', 'torHead', 'body', (0, .1, .42), 'head')
    r.node('jaw', 'torJaw', 'neck', (0, -.08, .08), 'jaw')
    r.node('sail', 'torSail', 'body', (0, .2, 0), 'crest')
    r.node('tail', 'torTail', 'body', (0, 0, -.42), 'tail')
    r.node('legF', 'torLeg', 'body', (.2, -.12, .26), 'legF', mirror=True)
    r.node('legB', 'torLeg', 'body', (.2, -.12, -.28), 'legB', mirror=True)
    r.eye('neck', (0, .06, .12), 38, 24, .075)

# ================================================================ FIRE: Emberbug -> Kilnback
def emberbug():
    # a chubby ember beetle that carries a lantern bulb on a curling antenna
    body = organic('embBody', [sph((0, 0, 0), (.27, .24, .3), fn=lambda p: Vector((p.x, p.y * (.75 if p.y < 0 else 1), p.z))),
                               sph((0, -.02, .22), (.18, .15, .12))],
                   lambda p: BELLY if p.y < -.06 or (p.z > .22 and p.y < .05) else BASE, tris=1100)
    def spots(p):
        if abs(p.x) < .018 and p.y > .08: return DARK
        for c in ((.12, .17, -.05), (-.12, .17, -.05), (.17, .1, -.16), (-.17, .1, -.16), (.08, .2, -.2), (-.08, .2, -.2)):
            if (p - Vector(c)).length < .055: return DARK
        return ACC
    shell = organic('embShell', [sph((0, .08, -.06), (.29, .2, .3), fn=lambda p: Vector((p.x, max(p.y, -.2), p.z)))], spots, tris=900)
    stalk = organic('embStalk', [skin([([(0, 0, 0), (0, .1, .05), (0, .17, .15), (0, .16, .25)], [.03, .025, .02, .02], None)])],
                    lambda p: DARK, tris=220,
                    extra=[(GLOW, sph((0, .13, .31), (.075, .085, .08)))])
    leg = organic('embLeg', [skin([([(0, 0, 0), (.06, -.07, 0), (.08, -.15, .02)], [.05, .042, .046], None)])],
                  lambda p: DARK if p.y < -.12 else BASE, tris=200)
    r = Rig('emberbug', [0xf2802c, 0xffe2b0, 0xd23a1c, 0x3a160c, 0xffd050, 0xfff2d0, 0xff8a8a, 0xf2802c], .62, glow=1.0)
    r.node('body', 'embBody', None, (0, .26, 0), 'body')
    r.node('shell', 'embShell', 'body', (0, .02, 0), 'crest')
    r.node('stalk', 'embStalk', 'body', (0, .2, .14), 'antenna')
    r.node('legF', 'embLeg', 'body', (.18, -.1, .1), 'legF', mirror=True)
    r.node('legB', 'embLeg', 'body', (.18, -.1, -.12), 'legB', mirror=True)
    r.eye('body', (0, .02, .1), 26, 8, .085)

def kilnback():
    # a sturdy tortoise whose domed shell is a brick kiln, glowing through its mortar and puffing from a chimney
    body = organic('kilBody', [sph((0, 0, 0), (.42, .26, .5)), sph((0, -.05, .45), (.2, .17, .15))],
                   lambda p: BELLY if p.y < -.08 else BASE, tris=900)
    def bricks(p):
        if p.y > .42: return DARK
        rowh = .085; row = math.floor((p.y + 1) / rowh)
        a = math.atan2(p.x, p.z) / (2 * PI) * 22 + (row % 2) * .5
        fy = ((p.y + 1) / rowh) % 1; fa = a % 1
        if fy < .14 or fa < .07: return GLOW
        return ACC if (int(a) + row) % 3 == 0 else BASE
    shell = organic('kilShell', [sph((0, .08, -.03), (.5, .4, .58), fn=lambda p: Vector((p.x, max(p.y, -.12), p.z))),
                                 cyl((0, .42, -.12), (0, .62, -.14), .1, .085)], bricks, tris=1600, voxel=.014, disp=.01, disp_size=.06)
    head = organic('kilHead', [sph((0, .02, .12), (.16, .15, .18)), sph((0, -.02, .25), (.13, .1, .1)),
                               skin([([(.09, .12, .08), (.13, .16, .2)], [.05, .03], None)]),
                               skin([([(-.09, .12, .08), (-.13, .16, .2)], [.05, .03], None)])],
                   lambda p: BELLY if p.y < -.06 else BASE, tris=800)
    jaw = organic('kilJaw', [sph((0, -.02, .12), (.12, .05, .12))], lambda p: BELLY, tris=240)
    leg = organic('kilLeg', [skin([([(0, 0, 0), (.02, -.16, .02), (.03, -.3, .04)], [.12, .11, .13], None)])],
                  lambda p: HORN if p.y < -.36 else BASE, tris=320,
                  extra=[(HORN, cone((.04 + dx, -.36, .14), (0, -.2, 1), .03, .07)) for dx in (-.05, 0, .05)])
    tail = organic('kilTail', [skin([([(0, 0, 0), (0, -.03, -.12), (0, -.07, -.2)], [.08, .05, .015], None)])], lambda p: BASE, tris=160)
    r = Rig('kilnback', [0x6a4632, 0xf0c890, 0x8a3a24, 0x2a221e, 0xff7a20, 0xf8e8c8, 0xff8a6a, 0x6a4632], 1.08, glow=1.6,
            smoke=[0, .64, -.14])
    r.node('body', 'kilBody', None, (0, .42, 0), 'body')
    r.node('shell', 'kilShell', 'body', (0, .05, 0), 'shell')
    r.node('neck', 'kilHead', 'body', (0, .06, .5), 'head')
    r.node('jaw', 'kilJaw', 'neck', (0, -.08, .08), 'jaw')
    r.node('legF', 'kilLeg', 'body', (.3, -.1, .26), 'legF', mirror=True)
    r.node('legB', 'kilLeg', 'body', (.3, -.1, -.26), 'legB', mirror=True)
    r.node('tail', 'kilTail', 'body', (0, -.02, -.5), 'tail')
    r.eye('neck', (0, .06, .12), 34, 14, .07)

# ================================================================ GRASS: Sproutle -> Thicketusk
def sproutle():
    # a pear-shaped burrowing mole with a two-leaf sprout, a pink snout and digging paws
    def pear(p):
        k = 1 + .22 * max(0, -p.y)
        return Vector((p.x * k, p.y, p.z * k))
    body = organic('sprBody', [sph((0, 0, 0), (.25, .3, .25), fn=pear), sph((0, -.04, .22), (.12, .1, .1))],
                   lambda p: BELLY if (p.z > .1 and p.y < .02) else BASE, tris=1100,
                   extra=[(BLUSH, sph((0, -.03, .33), (.055, .045, .045)))])
    def leaf(s):
        return fin([(0, 0, 0), (.06 * s, .03, .04), (.14 * s, .06, .04), (.2 * s, .09, 0), (.13 * s, .07, -.04), (.05 * s, .03, -.03)], .016,
                   bend=lambda p: Vector((p.x, p.y + .5 * p.x * p.x, p.z)))
    sprout = part('sprSprout', [(DARK, cyl((0, 0, 0), (0, .12, 0), .02, .015)),
                                (lambda p: ACC if abs(p.z) > .012 else GLOW, deform(leaf(1), lambda p: p + Vector((0, .12, 0)))),
                                (lambda p: ACC if abs(p.z) > .012 else GLOW, deform(leaf(-1), lambda p: p + Vector((0, .12, 0))))], tris=500)
    paw = organic('sprPaw', [skin([([(0, 0, 0), (.04, -.04, .07), (.05, -.06, .12)], [.045, .045, .05], None)])],
                  lambda p: BELLY, tris=220, extra=[(HORN, cone((.05 + dx, -.07, .15), (0, -.3, 1), .015, .05)) for dx in (-.025, 0, .025)])
    foot = organic('sprFoot', [sph((0, -.03, .03), (.075, .045, .09))], lambda p: BELLY, tris=160)
    r = Rig('sproutle', [0x9a7552, 0xf3e2c0, 0x5ccf4a, 0x2a5a1c, 0xa8f070, 0xf8f0e0, 0xff9fb0, 0x9a7552], .66)
    r.node('body', 'sprBody', None, (0, .32, 0), 'body')
    r.node('sprout', 'sprSprout', 'body', (0, .28, -.02), 'crest')
    r.node('arm', 'sprPaw', 'body', (.17, -.06, .16), 'arm', mirror=True)
    r.node('leg', 'sprFoot', 'body', (.11, -.29, .03), 'leg', mirror=True)
    r.eye('body', (0, .06, 0), 31, 14, .08)

def thicketusk():
    # a broad forest boar with a mossy back sprouting leaf blades, curling bark tusks and a leafy tail tuft
    body = organic('thkBody', [skin([([(0, 0, -.5), (0, .05, -.2), (0, .08, .15), (0, .06, .42)],
                                      [(.3, .28), (.4, .38), (.43, .4), (.33, .3)], None)])],
                   lambda p: ACC if p.y > .22 + .05 * math.sin(p.z * 9) else BELLY if p.y < -.2 else BASE, tris=1300, disp=.03, disp_size=.05)
    mane = part('thkMane', [(lambda p: GLOW if p.y > .18 else ACC,
                             fin([(0, 0, .1), (.04, .12, .02), (0, .2, -.04), (-.04, .12, .02)], .02, sub=1,
                                 bend=lambda p, z=z: p + Vector((0, .36 + .06 * math.cos(z * 3), z)))) for z in (.32, .14, -.04, -.22, -.4)], tris=500)
    head = organic('thkHead', [sph((0, 0, .12), (.25, .23, .24)), skin([([(0, -.04, .2), (0, -.1, .36), (0, -.12, .44)], [.17, .15, .14], None)]),
                               cone((.15, .15, .02), (.5, 1, -.6), .07, .14), cone((-.15, .15, .02), (-.5, 1, -.6), .07, .14)],
                   lambda p: BLUSH if p.z > .5 else BELLY if p.y < -.14 else BASE, tris=1200,
                   extra=[(HORN, skin([([(.12 * s, -.14, .38), (.19 * s, -.1, .48), (.22 * s, .02, .52), (.18 * s, .1, .5)], [.05, .042, .03, .012], None)]))
                          for s in (1, -1)])
    leg = organic('thkLeg', [skin([([(0, 0, 0), (0, -.24, 0), (.0, -.42, .03)], [(.14, .12), .1, .11], None)])],
                  lambda p: DARK if p.y < -.42 else BASE, tris=320)
    tail = part('thkTail', [(BASE, cyl((0, 0, 0), (0, .06, -.18), .04, .03)),
                            (ACC, fin([(0, .04, -.16), (.08, .14, -.28), (0, .12, -.4), (-.08, .14, -.28)], .02, sub=1))], tris=260)
    r = Rig('thicketusk', [0x6e4c32, 0xd8c09a, 0x4ea83a, 0x221812, 0x8ee060, 0xf2ead0, 0xc88a7a, 0x6e4c32], 1.18)
    r.node('body', 'thkBody', None, (0, .64, 0), 'body')
    r.node('mane', 'thkMane', 'body', (0, 0, 0), 'crest')
    r.node('neck', 'thkHead', 'body', (0, .02, .48), 'head')
    r.node('legF', 'thkLeg', 'body', (.24, -.14, .28), 'legF', mirror=True)
    r.node('legB', 'thkLeg', 'body', (.24, -.14, -.32), 'legB', mirror=True)
    r.node('tail', 'thkTail', 'body', (0, .12, -.52), 'tail')
    r.eye('neck', (0, .06, .14), 44, 22, .07)

# ================================================================ SPARK: Fizzbulb -> Stormantle
def fizzbulb():
    # a floating glass bulb jelly with coiled spring antennae and three dangling glow-tipped tendrils
    body = organic('fizBody', [sph((0, 0, 0), (.27, .25, .27), fn=lambda p: Vector((p.x, p.y * (.7 if p.y < 0 else 1), p.z)))],
                   lambda p: ACC if -.13 < p.y < -.06 else BELLY if p.y < -.13 else BASE, tris=1000)
    pts = [(.035 * math.cos(i * .9), .03 * i, .035 * math.sin(i * .9)) for i in range(9)]
    coil = part('fizCoil', [(DARK, skin([(pts, [.016] * 9, None)])), (GLOW, sph(pts[-1], .04))], tris=420)
    tend = organic('fizTend', [skin([([(0, 0, 0), (0, -.12, .01), (.01, -.22, -.01)], [.03, .022, .016], None)])], lambda p: BELLY, tris=180,
                   extra=[(GLOW, sph((.01, -.25, -.01), .035))])
    r = Rig('fizzbulb', [0xffd640, 0xfff7c8, 0xf0a020, 0x2a2410, 0xfff070, 0xffffff, 0xffa0a0, 0xffd640], .78, fly=.3, glow=1.2)
    r.node('body', 'fizBody', None, (0, .52, 0), 'body')
    r.node('coil', 'fizCoil', 'body', (.12, .2, 0), 'antenna', mirror=True, rot=(0, 0, -.35))
    r.node('tendA', 'fizTend', 'body', (0, -.14, .1), 'tendril')
    r.node('tendB', 'fizTend', 'body', (.1, -.14, -.07), 'tendril')
    r.node('tendC', 'fizTend', 'body', (-.1, -.14, -.07), 'tendril')
    r.eye('body', (0, .02, 0), 25, 4, .088)

def stormantle():
    # a floating storm manta: broad crackling wings, curled horn fins and a whip tail with a forked spark
    body = organic('stmBody', [sph((0, 0, 0), (.25, .14, .42)), cone((.12, .02, .32), (.2, .5, 1), .05, .18), cone((-.12, .02, .32), (-.2, .5, 1), .05, .18)],
                   lambda p: BELLY if p.y < -.05 else ACC if p.z > .4 else BASE, tris=1000)
    def wbend(p): return Vector((p.x, p.y - .12 * p.x * p.x + .04 * math.sin(p.z * 6), p.z))
    wing = part('stmWing', [(lambda p: GLOW if p.x > .62 or (p.x > .25 and p.z < -.22) else BASE,
                             fin([(0, 0, .3), (.18, 0, .25), (.5, 0, .08), (.82, 0, -.08), (.7, 0, -.18), (.42, 0, -.24), (.15, 0, -.3), (0, 0, -.3)],
                                 .035, sub=3, bend=wbend))], tris=600)
    tail = organic('stmTail', [skin([([(0, 0, 0), (0, .02, -.3), (0, .06, -.6), (0, .1, -.86)], [.06, .04, .025, .012], None)])],
                   lambda p: BASE, tris=260,
                   extra=[(GLOW, cone((0, .1, -.86), (.6, .3, -1), .03, .14)), (GLOW, cone((0, .1, -.86), (-.6, .3, -1), .03, .14))])
    r = Rig('stormantle', [0x26306e, 0xe8ecff, 0x4a5ab0, 0x0c0e22, 0xffe24a, 0xffffff, 0xffa0c0, 0x26306e], 1.2, fly=.75, glow=1.6)
    r.node('body', 'stmBody', None, (0, .95, 0), 'body')
    r.node('wing', 'stmWing', 'body', (.18, 0, 0), 'wing', mirror=True)
    r.node('tail', 'stmTail', 'body', (0, 0, -.4), 'tail')
    r.eye('body', (0, .02, .18), 36, 30, .07)

# ================================================================ STONE: Cobblin -> Basticlaw
def stone_slot(dark=.0):
    def f(p):
        n = math.sin(p.x * 31 + p.y * 7) * math.sin(p.z * 27 - p.y * 11)
        return DARK if n > .72 - dark else ACC if n < -.8 and p.y < .1 else BASE
    return f

def cobblin():
    # a hermit crab hiding in a heavy cobblestone shell, with stalked eyes and one oversized claw
    body = organic('cobBody', [sph((0, 0, .02), (.19, .13, .2))], lambda p: BELLY if p.y < -.04 else BLUSH, tris=600)
    shell = organic('cobShell', [sph((0, .1, -.12), (.27, .26, .27)), sph((.1, .2, -.2), (.15, .14, .15)), sph((-.12, .02, -.25), (.14, .12, .14))],
                    stone_slot(), tris=1300, voxel=.014, disp=.06, disp_size=.06)
    stalk = organic('cobStalk', [skin([([(0, 0, 0), (.01, .1, .02), (.015, .17, .02)], [.028, .024, .045], None)])], lambda p: BLUSH, tris=200)
    claw = organic('cobClaw', [skin([([(0, 0, 0), (.06, -.02, .07), (.07, -.01, .14)], [.035, .045, .07], None)]),
                               sph((.07, 0, .2), (.075, .06, .07))], lambda p: HORN if p.z > .22 else BLUSH, tris=500,
                   extra=[(HORN, cone((.04, .04, .24), (0, -.2, 1), .03, .1))])
    leg = organic('cobLeg', [skin([([(0, 0, 0), (.1, .04, 0), (.15, -.1, .01)], [.022, .02, .01], None)])], lambda p: BLUSH, tris=140)
    r = Rig('cobblin', [0x9c958a, 0xffd8c0, 0x7e9a64, 0x5a544c, 0xfff0a0, 0xfff2e0, 0xf08a68, 0x9c958a], .62)
    r.node('body', 'cobBody', None, (0, .2, .04), 'body')
    r.node('shell', 'cobShell', 'body', (0, 0, 0), 'shell')
    r.node('stalk', 'cobStalk', 'body', (.06, .08, .15), 'stalk', mirror=True, rot=(0, 0, -.2))
    r.node('claw', 'cobClaw', 'body', (.15, -.02, .1), 'claw', mirror=True)
    r.node('legF', 'cobLeg', 'body', (.14, -.05, .02), 'legF', mirror=True)
    r.node('legB', 'cobLeg', 'body', (.14, -.05, -.1), 'legB', mirror=True)
    r.eye('stalk', (.015, .17, .02), 0, 20, .07, twin=True)

def basticlaw():
    # a great crab carrying a little stone watchtower, with lit windows, crenellations and two hammer claws
    body = organic('basBody', [sph((0, 0, .05), (.38, .2, .34))], lambda p: BELLY if p.y < -.06 else BLUSH, tris=900)
    def tower(p):
        if p.y > .58: return DARK if (math.atan2(p.x, p.z) * 8 / PI) % 2 < 1 else BASE
        a = math.atan2(p.x, p.z)
        if .22 < p.y < .34 and abs(((a + PI) / (2 * PI) * 4) % 1 - .5) < .1: return GLOW
        row = math.floor(p.y / .07); col = ((a + PI) / (2 * PI) * 16 + (row % 2) * .5) % 1
        if (p.y / .07) % 1 < .12 or col < .06: return DARK
        return stone_slot(.2)(p)
    shell = organic('basTower', [cyl((0, -.05, -.16), (0, .62, -.2), .34, .28, seg=24)] +
                    [box((.28 * math.sin(i * PI / 4), .66, -.2 + .28 * math.cos(i * PI / 4)), (.09, .1, .09)) for i in range(8)],
                    tower, tris=1500, voxel=.014, smooth=2, disp=.015, disp_size=.05)
    stalk = organic('basStalk', [skin([([(0, 0, 0), (.02, .12, .03), (.025, .2, .03)], [.035, .03, .05], None)])], lambda p: BLUSH, tris=220)
    claw = organic('basClaw', [skin([([(0, 0, 0), (.1, -.02, .1), (.14, -.01, .2)], [.06, .07, .1], None)]),
                               sph((.15, .01, .3), (.14, .12, .13))], lambda p: HORN if p.z > .34 else BLUSH, tris=700,
                   extra=[(HORN, cone((.1, .08, .34), (0, -.2, 1), .05, .16)), (HORN, cone((.2, .08, .34), (0, -.2, 1), .04, .13))])
    leg = organic('basLeg', [skin([([(0, 0, 0), (.16, .08, 0), (.26, -.2, .02)], [.045, .04, .018], None)])], lambda p: BLUSH, tris=180)
    r = Rig('basticlaw', [0xa49c8e, 0xffd2b0, 0x76905e, 0x4a443e, 0xffcc60, 0xfff0dc, 0xd2603e, 0xa49c8e], 1.3, glow=.9)
    r.node('body', 'basBody', None, (0, .4, .06), 'body')
    r.node('shell', 'basTower', 'body', (0, .05, 0), 'shell')
    r.node('stalk', 'basStalk', 'body', (.1, .12, .26), 'stalk', mirror=True, rot=(0, 0, -.2))
    r.node('claw', 'basClaw', 'body', (.3, -.02, .2), 'claw', mirror=True)
    r.node('legF', 'basLeg', 'body', (.3, -.05, .05), 'legF', mirror=True)
    r.node('legB', 'basLeg', 'body', (.3, -.05, -.14), 'legB', mirror=True)
    r.eye('stalk', (.025, .2, .03), 0, 20, .075, twin=True)

# ================================================================ GALE: Gustling -> Galeon
def gustling():
    # a puffball gull chick with a windswept tuft, stubby wings and orange feet
    body = organic('gusBody', [sph((0, 0, 0), (.25, .25, .25)), cone((0, .2, -.02), (0, 1, -.6), .08, .14), cone((.04, .2, .04), (.4, 1, .1), .06, .12),
                               cone((0, -.02, -.22), (0, .3, -1), .1, .14)],
                   lambda p: BELLY if (p.z > .06 and p.y < .1) or p.y < -.16 else BASE, tris=1100)
    beak = organic('gusBeak', [cone((0, 0, 0), (0, -.15, 1), .06, .1, seg=10)], lambda p: HORN, tris=120, voxel=.008, smooth=1)
    wing = part('gusWing', [(lambda p: ACC if p.z < -.1 else BASE,
                             fin([(0, 0, .08), (.06, -.04, .04), (.1, -.1, -.08), (.04, -.12, -.16), (0, -.04, -.06)], .045,
                                 bend=lambda p: Vector((p.x, p.y, p.z))))], tris=200)
    foot = part('gusFoot', [(HORN, cyl((0, 0, 0), (0, -.08, 0), .018)),
                            (HORN, fin([(0, -.08, -.02), (.05, -.08, .08), (0, -.08, .06), (-.05, -.08, .08)], .02, sub=1))], tris=160)
    r = Rig('gustling', [0x9ad2f2, 0xffffff, 0x5a96c8, 0x1a2a3a, 0xdff6ff, 0xffa038, 0xff9fb4, 0x9ad2f2], .6)
    r.node('body', 'gusBody', None, (0, .32, 0), 'body')
    r.node('beak', 'gusBeak', 'body', (0, -.02, .23), 'jaw')
    r.node('wing', 'gusWing', 'body', (.22, .02, 0), 'wing', mirror=True)
    r.node('leg', 'gusFoot', 'body', (.08, -.23, .02), 'leg', mirror=True)
    r.eye('body', (0, .05, 0), 32, 16, .08)

def galeon():
    # a sleek sea-kite bird with a swept crest, long hooked wings and twin tail streamers
    body = organic('galBody', [skin([([(0, -.04, -.3), (0, 0, 0), (0, .08, .24)], [.13, (.2, .18), (.16, .15)], None)])],
                   lambda p: BELLY if p.y < -.02 else BASE, tris=900)
    head = organic('galHead', [sph((0, .02, .04), (.14, .14, .15)), cone((0, .1, -.04), (0, .6, -1), .05, .2), cone((.04, .08, -.02), (.3, .8, -1), .04, .16),
                               cone((-.04, .08, -.02), (-.3, .8, -1), .04, .16)],
                   lambda p: DARK if p.y > .12 and p.z < 0 else BELLY if p.y < -.04 else BASE, tris=900,
                   extra=[(HORN, cone((0, -.01, .14), (0, -.12, 1), .045, .22, seg=10))])
    wing = part('galWing', [(lambda p: DARK if p.x > .72 else ACC if p.z < -.12 else BASE,
                             fin([(0, 0, .14), (.3, .04, .12), (.62, .06, .02), (.95, .02, -.14), (.7, .02, -.16), (.42, 0, -.2), (.12, 0, -.2), (0, 0, -.14)],
                                 .03, sub=3, bend=lambda p: Vector((p.x, p.y + .1 * math.sin(p.x * 3.2), p.z))))], tris=600)
    tail = part('galTail', [(lambda p: DARK if p.z < -.45 else BASE, fin([(0, 0, 0), (.06, 0, -.25), (.12, -.04, -.55), (.03, 0, -.25)], .02, sub=1)),
                            (lambda p: DARK if p.z < -.45 else BASE, fin([(0, 0, 0), (-.06, 0, -.25), (-.12, -.04, -.55), (-.03, 0, -.25)], .02, sub=1))], tris=300)
    leg = part('galLeg', [(HORN, cyl((0, 0, 0), (0, -.26, .02), .03, .022)), (HORN, cyl((0, -.26, .02), (0, -.42, .06), .022, .02)),
                          (HORN, fin([(0, -.42, .02), (.05, -.43, .13), (0, -.43, .1), (-.05, -.43, .13)], .02, sub=1))], tris=240)
    r = Rig('galeon', [0x4d6c9e, 0xf4f8ff, 0x7aa6d8, 0x1a2440, 0xc8ecff, 0xffc040, 0xff9fb4, 0x4d6c9e], 1.12)
    r.node('body', 'galBody', None, (0, .62, 0), 'body')
    r.node('neck', 'galHead', 'body', (0, .16, .28), 'head')
    r.node('wing', 'galWing', 'body', (.14, .06, .04), 'wing', mirror=True)
    r.node('tail', 'galTail', 'body', (0, -.04, -.3), 'tail')
    r.node('leg', 'galLeg', 'body', (.08, -.16, 0), 'leg', mirror=True)
    r.eye('neck', (0, .04, .04), 46, 16, .058)

# ================================================================ the trainers
def trainer():
    # a young chibi trainer: big head with a tuft of hair, cap, rain jacket, backpack, shorts and sneakers
    head = organic('kidHead', [sph((0, .22, .01), (.24, .23, .23)), sph((.21, .22, -.01), (.04, .055, .04)), sph((-.21, .22, -.01), (.04, .055, .04)),
                               sph((0, .31, -.06), (.25, .17, .22)), cone((0, .34, -.2), (0, -.3, -1), .09, .14),
                               cone((.13, .33, .16), (.25, -.6, 1), .06, .1), cone((-.05, .34, .18), (-.1, -.7, 1), .07, .11),
                               cone((.2, .28, .08), (.4, -.8, .5), .05, .1)],
                   lambda p: BASE if (p.y < .29 - .3 * max(0, -p.z) and p.z > -.04) or (p.y < .24 and p.z > -.12 and abs(p.x) > .19) else BELLY,
                   tris=1600, extra=[(BASE, sph((0, .18, .23), (.03, .025, .025)))])
    def capslot(p): return EXTRA if (p.y > .04 and p.z > .12 and abs(p.x) < .06) else GLOW
    cap = part('kidCap', [(capslot, sph((0, 0, 0), (.255, .13, .245), fn=lambda p: Vector((p.x, max(p.y, -.05), p.z)))),
                          (GLOW, fin([(-.17, -.005, .13), (.17, -.005, .13), (.13, -.04, .32), (0, -.05, .36), (-.13, -.04, .32)], .025, sub=2,
                                     bend=lambda p: Vector((p.x, p.y - .35 * p.x * p.x, p.z))))], tris=700)
    torso = organic('kidTorso', [sph((0, .22, 0), (.17, .2, .13)), sph((0, .03, 0), (.155, .11, .125)), cyl((0, .38, 0), (0, .46, 0), .06)],
                    lambda p: BASE if p.y > .385 else DARK if p.y < .08 else EXTRA if abs(p.x) < .016 and p.z > .08 else BELLY if p.y > .31 and p.z > .06 else ACC,
                    tris=1600)
    bag = organic('kidBag', [sph((0, .24, -.17), (.13, .15, .08)), sph((0, .16, -.23), (.1, .07, .04))], lambda p: BLUSH, tris=400)
    arm = organic('kidArm', [skin([([(0, 0, 0), (.02, -.14, 0), (.02, -.25, .02)], [.06, .052, .048], None)]), sph((.02, -.3, .03), .052)],
                  lambda p: BASE if p.y < -.255 else ACC, tris=700)
    leg = organic('kidLeg', [skin([([(0, 0, 0), (0, -.16, 0), (0, -.3, 0)], [.075, .066, .06], None)]),
                             sph((0, -.36, .05), (.07, .055, .11))],
                  lambda p: HORN if p.y < -.37 else EXTRA if p.y < -.3 else DARK if p.y > -.13 else BASE, tris=900)
    # palette: skin, hair, jacket, shorts, cap, sole, bag, trim / socks / cap badge
    r = Rig('trainer', [0xffd2b0, 0x4a2c1c, 0x2fa4a8, 0x2a3450, 0xe8402e, 0xffffff, 0xffb030, 0xf8f0e0], 1.36)
    r.node('hip', 'kidTorso', None, (0, .5, 0), 'body')
    r.node('neck', 'kidHead', 'hip', (0, .42, 0), 'head')
    r.node('cap', 'kidCap', 'neck', (0, .35, .0), 'cap')
    r.node('bag', 'kidBag', 'hip', (0, 0, 0), 'bag')
    r.node('arm', 'kidArm', 'hip', (.2, .36, 0), 'arm', mirror=True)
    r.node('leg', 'kidLeg', 'hip', (.085, 0, 0), 'leg', mirror=True)
    r.eye('neck', (0, .2, 0), 21, -4, .054)

# ================================================================ the Shellcap
def shellcap():
    # a palm-sized clam capsule: a ribbed pearl bowl and a fluted teal lid on a brass hinge, with a glowing seam
    def bowl(p):
        a = math.atan2(p.x, p.z); k = 1 + .1 * abs(math.sin(a * 6)) * sm(.0, -.6, p.y)
        return Vector((p.x * k, min(p.y, .0) * .75, p.z * k))
    def lid(p):
        a = math.atan2(p.x - .0, p.z + .9); k = 1 + .12 * abs(math.sin(math.atan2(p.x, p.z + 1.0) * 9))
        return Vector((p.x * k, max(p.y, 0) * .62, p.z * k))
    shell = part('capBowl', [(lambda p: ACC if p.y > -.012 else BASE, sph((0, 0, 0), .1, fn=bowl, seg=40, rings=20)),
                             (ACC, torus((0, -.004, 0), .1, .008, seg=40)),
                             (DARK, cyl((0, -.012, -.108), (0, .012, -.108), .03, .03, seg=10))], tris=1000)
    lidp = part('capLid', [(lambda p: GLOW if p.y < .012 else BELLY, sph((0, 0, .1), .1, fn=lid, seg=40, rings=20)),
                           (EXTRA, sph((0, .075, .1), (.03, .02, .03)))], tris=900)
    r = Rig('shellcap', [0xf5e6cc, 0x2bb3a6, 0xc88a50, 0x8a6430, 0x8ff8e8, 0xffffff, 0xffffff, 0xfff4c0], .2)
    r.node('bowl', 'capBowl', None, (0, .1, 0), 'body')
    r.node('lid', 'capLid', 'bowl', (0, 0, -.1), 'lid')

SPECIES = [drizzlet, torrentail, emberbug, kilnback, sproutle, thicketusk, fizzbulb, stormantle, cobblin, basticlaw, gustling, galeon, trainer, shellcap]

def contact_sheet(out):
    """workbench render of every rig, assembled, for a quick look at silhouettes."""
    sc = bpy.context.scene
    sc.render.engine = 'BLENDER_WORKBENCH'; sc.display.shading.light = 'STUDIO'; sc.display.shading.color_type = 'VERTEX'
    sc.display.shading.show_cavity = True
    sc.render.resolution_x = 1600; sc.render.resolution_y = 900
    cols = 5; made = []
    for i, (name, rig) in enumerate(RIGS.items()):
        ox, oz = (i % cols) * 2.2, -(i // cols) * 2.2
        world = {}
        for n in rig.nodes:
            src = PARTS[n['g']]
            o = src.copy(); o.data = src.data.copy(); sc.collection.objects.link(o); o.hide_render = False
            par = world.get(n['p'], Vector((ox, 0, oz)))
            at = Vector(n['at']); pos = par + at
            world[n['id']] = pos
            o.location = B(pos)
            if n.get('m'): o.scale = (-1, 1, 1)
            o.rotation_euler = (0, 0, 0)
            me = o.data
            ca = me.color_attributes.new('col', 'FLOAT_COLOR', 'POINT')
            sl = me.attributes['slot'].data; ao = me.color_attributes['ao'].data
            for k, d in enumerate(ca.data):
                c = rig.pal[sl[k].value]; a = ao[k].color[0]
                d.color = (((c >> 16) & 255) / 255 * a, ((c >> 8) & 255) / 255 * a, (c & 255) / 255 * a, 1)
            me.color_attributes.active_color = ca
            made.append(o)
        mir = {n['id'] for n in rig.nodes if n.get('m')}
        for e in rig.eyes:
            sx = -1 if e['n'] in mir else 1
            p = world[e['n']] + Vector((e['at'][0] * sx, e['at'][1], e['at'][2]))
            bpy.ops.mesh.primitive_uv_sphere_add(radius=e['r'], location=B(p)); made.append(bpy.context.object)
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
    cam.data.type = 'ORTHO'; cam.data.ortho_scale = 11.5
    cam.location = B((4.4, 6, 9.0)); cam.rotation_euler = Euler((math.radians(65), 0, math.radians(20)), 'XYZ')
    sc.render.filepath = os.path.join(out, 'pals_sheet.png'); bpy.ops.render.render(write_still=True)

def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for f in SPECIES: f()
    obs = list(PARTS.values())
    for o in obs: o.hide_render = True
    for o in obs:
        o.hide_render = False; K.bake_ao([o], samples=24); o.hide_render = True
    kit = {}; total = 0
    for name, o in PARTS.items():
        kit[name] = pack(o); total += tri_count(o)
        print(name, tri_count(o), 'tris')
    print('total', total, 'tris')
    rigs = {k: r.out() for k, r in RIGS.items()}
    js = ('// Generated by tools/blender/palkit.py in Blender ' + bpy.app.version_string + '. Do not edit by hand.\n'
          '// HARBOR PALS creatures, trainers and the Shellcap as rigid sculpted parts with pivots at their joints: quantised\n'
          '// positions (p), normals (N), baked ambient occlusion (a), palette slot per vertex (s), triangles (i).\n'
          '// PAL_RIGS: per rig the node tree (geometry, parent, joint offset, animation role, mirrored copies), eye sockets,\n'
          '// palette, height. Axes: x = the creature\'s left, y = up, z = forward.\n'
          'export const PAL_GEO=' + json.dumps(kit, separators=(',', ':')) + ';\n'
          'export const PAL_RIGS=' + json.dumps(rigs, separators=(',', ':')) + ';\n')
    out = os.environ.get('PAL_OUT') or os.path.join(K.ROOT, 'js', 'chars3d', 'pals.js')
    with open(out, 'w') as f: f.write(js)
    print(out, len(js) // 1024, 'KB')
    if RENDER:
        os.makedirs(RENDER, exist_ok=True); contact_sheet(RENDER)

if __name__ == '__main__':
    main()
