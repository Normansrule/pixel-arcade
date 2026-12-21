# Pixel Arcade Starfall Vanguard kit, built in Blender (bpy 5.x):  python3 tools/blender/vanguardkit.py -> js/chars3d/vanguard.js
# Original characters and vehicles for STARFALL VANGUARD, each a set of rigid hard-surface / organic parts that turn about real
# joint pivots (pelvis, chest, head, upper arm, forearm+hand, thigh, shin, foot):
#   vanguard  - the player: a heavy power-armoured super-soldier with a wrap-around amber visor, a sculpted cuirass, a reactor
#               backpack with glowing vents and layered pauldrons;
#   marine    - the human squad: plate carrier with pouches, open-face helmet with a flipped-up visor and a bare face;
#   skitter   - Kyrr grunt: squat and hunched, a breather mask fed by twin glowing gas sacs in a back frame, wide clawed feet;
#   warden    - Kyrr elite: tall, lean, swept fin crest, glowing visor slit, tusked jaw, scaled armour with flared shoulder
#               crests; carries the "arc blade" (a hilt with a ringed guard and a long glowing blade);
#   ravager   - Kyrr brute: hulking, hunched shoulder mound, ribbed belly plates, heavy brow, tusks and a spined mane;
#   vigil     - Kyrr shield bearer: lean and avian with a long beaked head, quill crest and a wrist shield emitter;
#   overseer  - the boss: a brute in ornate armour, crown fins, glowing chest gem and skirt plates.
# Vehicles: the JACKRABBIT buggy (chassis, wheel, turret post, gun cradle, barrel cluster), the BASTION hover tank (hull,
# turret, cannon) and the Kyrr SKIFF hover gunship (hull, cannon).
# Faces carry a paint channel (0 armour/kind colour, 1 dark suit, 2 bare metal, 3 glow, 4 skin/hide, 5 visor glass). Sharp
# edges are split for crisp hard-surface shading, then Cycles bakes ambient occlusion per part into the vertex colours.
# All coordinates below are written in three.js space (x right, y up, -z forward) and converted for Blender; units are metres
# at game scale before each kind's body scale. The JSON carries each kind's rig (joint offsets).
import bpy, bmesh, sys, os, math, json
from mathutils import Matrix, Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import charkit as K

ARMOR, DARK, STEEL, GLOW, SKIN, VISOR = range(6)
SPLIT = math.radians(36)
PI = math.pi


def to_b(v):  # three (x, y, z) -> blender (x, -z, y)
    return Vector((v[0], -v[2], v[1]))


def euler(rot):
    rx, ry, rz = rot
    return Matrix.Rotation(rz, 3, 'Z') @ Matrix.Rotation(ry, 3, 'Y') @ Matrix.Rotation(rx, 3, 'X')


class Part:
    def __init__(self, name):
        self.name = name
        self.bm = bmesh.new()
        self.ml = self.bm.faces.layers.int.new('pm')

    def _place(self, vs, fn, mat, before, bev=0, sharp=False):
        for v in vs:
            v.co = to_b(fn(Vector(v.co)))
        if bev > 0:
            es = {e for v in vs for e in v.link_edges}
            if sharp:
                es = {e for e in es if e.is_manifold and e.calc_face_angle(0) > .6}
            if es:
                bmesh.ops.bevel(self.bm, geom=list(es), offset=bev, offset_type='OFFSET', segments=1, profile=.5,
                                affect='EDGES', clamp_overlap=True)
        for f in self.bm.faces:
            if f not in before:
                f[self.ml] = mat

    def box(self, c, s, mat=ARMOR, bev=.012, taper=(1, 1), shear=(0, 0), rot=(0, 0, 0), btaper=(1, 1), sx=1):
        """three-space centre c, size s=(w,h,d); taper scales the top (+y) face in x/z, btaper the bottom, shear moves the top"""
        before = set(self.bm.faces)
        vs = bmesh.ops.create_cube(self.bm, size=1)['verts']
        R = euler(rot)

        def fn(p):
            x, y, z = p.x, p.z, -p.y  # cube local -> treat blender z as up
            if y > 0:
                x, z = x * taper[0] + shear[0], z * taper[1] + shear[1]
            else:
                x, z = x * btaper[0], z * btaper[1]
            q = R @ Vector((x * s[0], y * s[1], z * s[2]))
            return Vector((sx * (q.x + c[0]), q.y + c[1], q.z + c[2]))
        self._place(vs, fn, mat, before, min(bev, min(s) * .3))

    def cyl(self, c, r, h, axis='y', mat=STEEL, seg=12, r2=None, bev=.006, rot=(0, 0, 0), sx=1, sc=(1, 1)):
        """cylinder/cone of length h along axis ('x','y','z' in three space); r2 is the radius at the +axis end"""
        before = set(self.bm.faces)
        vs = bmesh.ops.create_cone(self.bm, cap_ends=True, cap_tris=False, segments=seg, radius1=r,
                                   radius2=r if r2 is None else r2, depth=h)['verts']
        R = euler(rot)

        def fn(p):
            a, b, t = p.x * sc[0], p.y * sc[1], p.z  # t along the cone axis
            q = {'y': Vector((a, t, b)), 'x': Vector((t, a, b)), 'z': Vector((a, b, t))}[axis]
            q = R @ q
            return Vector((sx * (q.x + c[0]), q.y + c[1], q.z + c[2]))
        self._place(vs, fn, mat, before, min(bev, r * .3, h * .2), sharp=True)

    def ell(self, c, r, mat=SKIN, seg=12, rings=8, rot=(0, 0, 0), sx=1, warp=None):
        """ellipsoid with radii r=(rx,ry,rz); warp(p)->p bends the unit-sphere point before scaling"""
        before = set(self.bm.faces)
        vs = bmesh.ops.create_uvsphere(self.bm, u_segments=seg, v_segments=rings, radius=1)['verts']
        R = euler(rot)

        def fn(p):
            q = Vector((p.x, p.z, -p.y))
            if warp:
                q = warp(q)
            q = R @ Vector((q.x * r[0], q.y * r[1], q.z * r[2]))
            return Vector((sx * (q.x + c[0]), q.y + c[1], q.z + c[2]))
        self._place(vs, fn, mat, before)

    def both(self, fn):
        fn(1)
        fn(-1)

    def finish(self):
        bm = self.bm
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        sharp = [e for e in bm.edges if e.is_manifold and e.calc_face_angle(0) > SPLIT or not e.is_manifold]
        bmesh.ops.split_edges(bm, edges=sharp)
        bmesh.ops.triangulate(bm, faces=bm.faces)
        bm.verts.index_update()
        mats = [0] * len(bm.verts)
        for f in bm.faces:
            for v in f.verts:
                mats[v.index] = f[self.ml]
        me = bpy.data.meshes.new(self.name)
        bm.to_mesh(me)
        bm.free()
        for p in me.polygons:
            p.use_smooth = True
        ob = bpy.data.objects.new(self.name, me)
        bpy.context.scene.collection.objects.link(ob)
        ob['mats'] = mats
        return ob


# ------------------------------------------------------------------ rigs
# hipY: hip height; hipX/hipD: hip joint offset from the pelvis; thigh/shin: lengths; spine/chest/neck: torso chain;
# sh: shoulder joint on the chest; ua/fa: upper/fore arm length; lean: forward hunch (radians) used by the poses.
RIG = {
    'vanguard': dict(hipY=.98, hipX=.115, hipD=-.04, thigh=.44, shin=.45, spine=.08, chest=.26, neck=.34, sh=[.32, .12, 0], ua=.3, fa=.3, lean=0),
    'marine': dict(hipY=.98, hipX=.11, hipD=-.04, thigh=.44, shin=.45, spine=.08, chest=.26, neck=.33, sh=[.3, .12, 0], ua=.3, fa=.3, lean=0),
    'skitter': dict(hipY=.98, hipX=.14, hipD=-.04, thigh=.44, shin=.45, spine=.08, chest=.26, neck=.32, sh=[.38, .1, 0], ua=.3, fa=.3, lean=.45),
    'warden': dict(hipY=.98, hipX=.11, hipD=-.04, thigh=.44, shin=.45, spine=.08, chest=.26, neck=.34, sh=[.36, .14, 0], ua=.3, fa=.3, lean=0),
    'ravager': dict(hipY=.98, hipX=.15, hipD=-.04, thigh=.44, shin=.45, spine=.08, chest=.26, neck=.4, sh=[.47, .16, 0], ua=.3, fa=.3, lean=.22),
    'vigil': dict(hipY=.98, hipX=.1, hipD=-.04, thigh=.44, shin=.45, spine=.08, chest=.26, neck=.3, sh=[.28, .1, 0], ua=.3, fa=.3, lean=.3),
    'overseer': dict(hipY=.98, hipX=.15, hipD=-.04, thigh=.44, shin=.45, spine=.08, chest=.26, neck=.42, sh=[.48, .18, 0], ua=.3, fa=.3, lean=.18, limbs='ravager'),
}


# ------------------------------------------------------------------ shared limb builders (three space, joint at origin)
def thigh_h(p, k=1.0, plate=True, mat_plate=ARMOR):
    p.cyl((0, -.21, 0), .085 * k, .42, 'y', DARK, seg=10, r2=.1 * k)
    p.ell((0, -.02, 0), (.1 * k, .08, .1 * k), DARK, seg=10, rings=6)
    if plate:
        p.box((0, -.2, -.075 * k), (.16 * k, .3, .05), mat_plate, bev=.015, taper=(1.1, 1), rot=(.05, 0, 0))
        p.box((.085 * k, -.18, 0), (.04, .26, .14 * k), mat_plate, bev=.012)


def shin_h(p, k=1.0, mat=ARMOR):
    p.cyl((0, -.22, 0), .065 * k, .42, 'y', DARK, seg=10, r2=.08 * k)
    p.box((0, -.2, -.05 * k), (.14 * k, .34, .09 * k), mat, bev=.02, taper=(1.15, 1.1), btaper=(.85, .9))
    p.ell((0, -.01, -.07 * k), (.075 * k, .07, .05), mat, seg=10, rings=6)  # knee pad
    p.box((0, -.04, -.115 * k), (.05, .03, .02), GLOW, bev=0)


def boot_h(p, k=1.0):
    p.box((0, -.04, -.05), (.13 * k, .1, .26), DARK, bev=.02, taper=(.9, .8))
    p.box((0, -.065, -.07), (.14 * k, .05, .3), STEEL, bev=.012)
    p.box((0, .0, -.12), (.12 * k, .06, .12), ARMOR, bev=.015, rot=(-.3, 0, 0))


def uarm_h(p, k=1.0, pauld=1.0, mat=ARMOR):
    p.cyl((0, -.15, 0), .07 * k, .28, 'y', DARK, seg=10, r2=.075 * k)
    p.box((0, -.14, 0), (.12 * k, .16, .12 * k), mat, bev=.02)
    if pauld:  # layered shoulder plates
        p.box((.035 * pauld, .045, 0), (.2 * pauld * k, .07, .25 * pauld * k), mat, bev=.025, rot=(0, 0, -.32), taper=(.62, .8))
        p.box((.08 * pauld, -.02, 0), (.16 * pauld * k, .05, .23 * pauld * k), mat, bev=.015, rot=(0, 0, -.6), taper=(.8, .9))
        p.box((.11 * pauld, -.07, 0), (.12 * pauld * k, .04, .2 * pauld * k), DARK, bev=.01, rot=(0, 0, -.8))


def farm_h(p, k=1.0, mat=ARMOR, glove=DARK, claws=False):
    p.cyl((0, -.14, 0), .062 * k, .26, 'y', DARK, seg=10, r2=.068 * k)
    p.box((0, -.15, -.01), (.115 * k, .2, .12 * k), mat, bev=.02, taper=(1.12, 1.1))
    p.box((0, -.3, -.01), (.085 * k, .1, .1 * k), glove, bev=.018)  # fist
    p.box((0, -.33, -.06 * k), (.08 * k, .04, .04), glove, bev=.01)  # fingers wrapped forward
    if claws:
        for i in (-1, 0, 1):
            p.cyl((i * .025 * k, -.37, -.07 * k), .012, .07, 'y', STEEL, seg=5, r2=.002, rot=(-.6, 0, 0))


# ------------------------------------------------------------------ characters
def build_vanguard():
    o = {}
    p = Part('vg_pelvis')
    p.box((0, 0, 0), (.36, .2, .25), DARK, bev=.03)
    p.box((0, .05, -.01), (.4, .09, .28), ARMOR, bev=.02)                # armoured belt
    p.box((0, -.06, -.13), (.14, .16, .04), ARMOR, bev=.012, rot=(.15, 0, 0))  # front plate
    p.both(lambda s: p.box((.2, -.06, 0), (.05, .18, .2), ARMOR, bev=.012, rot=(0, 0, -.18), sx=s))  # tassets
    p.box((0, .05, .15), (.2, .07, .03), STEEL, bev=.008)
    p.box((0, .05, -.152), (.06, .03, .01), GLOW, bev=0)
    o['pelvis'] = p.finish()

    p = Part('vg_chest')
    p.cyl((0, -.2, 0), 0.13, .3, 'y', DARK, seg=12, r2=0.143)  # waist into the pelvis
    p.box((0, -.07, 0), (.3, .18, .2), DARK, bev=.03)                    # abdomen
    for i in range(3):
        p.box((0, -.14 + i * .055, -.1), (.2 - i * .01, .045, .04), ARMOR, bev=.01)
    p.box((0, .12, -.01), (.46, .3, .3), ARMOR, bev=.04, taper=(1.08, 1.05), btaper=(.78, .85))  # cuirass
    p.both(lambda s: p.box((.11, .16, -.15), (.18, .2, .05), ARMOR, bev=.02, rot=(-.22, .35, 0), sx=s))  # chest plates
    p.box((0, .07, -.165), (.1, .14, .03), DARK, bev=.01)
    p.box((0, .07, -.18), (.03, .09, .01), GLOW, bev=0)
    p.cyl((0, .29, 0), .13, .07, 'y', DARK, seg=14, r2=.11)             # collar
    p.box((0, .14, .2), (.34, .36, .16), DARK, bev=.03, taper=(.92, 1))  # reactor pack
    p.box((0, .14, .29), (.26, .28, .04), ARMOR, bev=.012)
    for i in range(4):
        p.box((0, .05 + i * .06, .312), (.18, .018, .01), GLOW, bev=0)
    p.both(lambda s: p.cyl((.15, .22, .24), .04, .22, 'y', STEEL, seg=8, sx=s))
    o['chest'] = p.finish()

    p = Part('vg_head')
    p.cyl((0, .02, 0), .06, .08, 'y', DARK, seg=10)                      # neck
    p.box((0, .12, .005), (.22, .22, .25), ARMOR, bev=.06, taper=(.86, .9))  # helmet dome
    p.ell((0, .17, .0), (.115, .085, .13), ARMOR, seg=14, rings=8)
    p.box((0, .115, -.112), (.2, .085, .06), VISOR, bev=.025, taper=(1, 1), rot=(.12, 0, 0))  # visor wrap
    p.both(lambda s: p.box((.095, .11, -.06), (.04, .11, .1), VISOR, bev=.015, rot=(0, -.5, 0), sx=s))
    p.box((0, .045, -.115), (.13, .06, .05), ARMOR, bev=.02, btaper=(.7, 1))  # chin guard
    p.both(lambda s: p.box((.12, .07, .02), (.04, .12, .16), ARMOR, bev=.012, sx=s))  # cheek guards
    p.box((0, .07, .13), (.18, .1, .05), DARK, bev=.012, rot=(.3, 0, 0))  # neck flare
    p.cyl((.115, .2, .05), .008, .16, 'y', STEEL, seg=5)                 # antenna
    p.box((0, .265, -.03), (.04, .02, .16), ARMOR, bev=.006)             # crest ridge
    o['head'] = p.finish()

    p = Part('vg_uarm'); uarm_h(p, 1.05, 1.25); p.box((.1, .03, -.0), (.02, .02, .16), GLOW, bev=0); o['uarm'] = p.finish()
    p = Part('vg_farm'); farm_h(p, 1.05); o['farm'] = p.finish()
    p = Part('vg_thigh'); thigh_h(p, 1.08); o['thigh'] = p.finish()
    p = Part('vg_shin'); shin_h(p, 1.08); o['shin'] = p.finish()
    p = Part('vg_foot'); boot_h(p, 1.1); o['foot'] = p.finish()
    return o


def build_marine():
    o = {}
    p = Part('mr_pelvis')
    p.box((0, 0, 0), (.34, .2, .24), DARK, bev=.03)
    p.box((0, .05, 0), (.37, .06, .27), STEEL, bev=.01)
    for x in (-.13, .13):
        p.box((x, -.0, -.14), (.08, .09, .05), ARMOR, bev=.012)
    p.box((.19, -.04, .02), (.05, .14, .12), ARMOR, bev=.01)
    o['pelvis'] = p.finish()

    p = Part('mr_chest')
    p.cyl((0, -.2, 0), 0.12, .3, 'y', DARK, seg=12, r2=0.132)  # waist into the pelvis
    p.box((0, -.06, 0), (.29, .18, .2), DARK, bev=.03)
    p.box((0, .12, -.0), (.4, .3, .27), ARMOR, bev=.035, taper=(1.05, 1), btaper=(.85, .9))  # plate carrier
    for x in (-.11, 0, .11):
        p.box((x, .0, -.15), (.085, .1, .05), ARMOR, bev=.012)          # magazine pouches
        p.box((x, .055, -.17), (.085, .02, .02), DARK, bev=0)
    p.box((-.12, .19, -.145), (.1, .08, .03), DARK, bev=.01)
    p.box((.12, .19, -.15), (.06, .04, .02), GLOW, bev=0)                # chest light
    p.cyl((0, .28, 0), .11, .06, 'y', DARK, seg=12)
    p.box((0, .1, .18), (.3, .32, .12), DARK, bev=.03)                   # pack
    p.box((0, .14, .25), (.26, .14, .04), ARMOR, bev=.012)
    p.cyl((.16, .3, .2), .012, .4, 'y', STEEL, seg=5)                    # radio whip
    o['chest'] = p.finish()

    p = Part('mr_head')
    p.cyl((0, .02, 0), .055, .08, 'y', SKIN, seg=10)
    p.ell((0, .11, -.005), (.085, .105, .1), SKIN, seg=14, rings=10)     # face/head
    p.box((0, .09, -.098), (.025, .04, .03), SKIN, bev=.008, rot=(-.2, 0, 0))  # nose
    p.box((0, .05, -.09), (.06, .03, .03), SKIN, bev=.01)                # jaw
    p.both(lambda s: p.ell((.034, .125, -.087), (.014, .008, .006), DARK, seg=6, rings=4, sx=s))  # eyes
    p.box((0, .14, -.092), (.1, .012, .02), DARK, bev=0)                 # brows
    p.ell((0, .17, .005), (.108, .08, .125), ARMOR, seg=14, rings=8,
          warp=lambda q: Vector((q.x, max(q.y, -.15), q.z)))             # helmet shell
    p.box((0, .14, -.105), (.2, .025, .06), ARMOR, bev=.008, rot=(.2, 0, 0))  # brim
    p.box((0, .23, -.09), (.16, .05, .03), VISOR, bev=.01, rot=(.9, 0, 0))   # flipped-up visor
    p.both(lambda s: p.box((.1, .12, .0), (.03, .06, .08), DARK, bev=.008, sx=s))  # ear guards
    p.cyl((-.11, .18, .03), .015, .05, 'x', GLOW, seg=6)                 # helmet lamp
    o['head'] = p.finish()

    p = Part('mr_uarm'); uarm_h(p, 1.0, .85); o['uarm'] = p.finish()
    p = Part('mr_farm'); farm_h(p, 1.0); o['farm'] = p.finish()
    p = Part('mr_thigh'); thigh_h(p, 1.0); p.box((.1, -.2, .0), (.05, .1, .1), DARK, bev=.01); o['thigh'] = p.finish()
    p = Part('mr_shin'); shin_h(p, 1.0); o['shin'] = p.finish()
    p = Part('mr_foot'); boot_h(p, 1.0); o['foot'] = p.finish()
    return o


def build_skitter():
    o = {}
    p = Part('sk_pelvis')
    p.ell((0, 0, 0), (.2, .12, .15), SKIN, seg=12, rings=8)
    p.box((0, .02, -.08), (.3, .1, .1), ARMOR, bev=.02, taper=(1, .8))
    p.box((0, -.05, -.13), (.12, .14, .03), ARMOR, bev=.01, rot=(.25, 0, 0))
    o['pelvis'] = p.finish()

    p = Part('sk_chest')
    p.cyl((0, -.2, 0), 0.15, .3, 'y', SKIN, seg=12, r2=0.165)  # waist into the pelvis
    p.ell((0, .05, 0), (.27, .24, .22), SKIN, seg=14, rings=10)          # barrel torso
    p.box((0, .07, -.12), (.4, .26, .1), ARMOR, bev=.03, taper=(1.1, 1), rot=(-.1, 0, 0))  # harness plate
    p.both(lambda s: p.box((.22, .2, -.02), (.12, .08, .24), ARMOR, bev=.02, rot=(0, 0, -.5), sx=s))  # shoulder guards
    p.box((0, .14, .2), (.34, .4, .1), STEEL, bev=.02)                   # tank frame
    p.both(lambda s: p.ell((.085, .17, .27), (.08, .15, .07), GLOW, seg=10, rings=8, sx=s))  # gas sacs
    p.both(lambda s: p.cyl((.085, .17, .3), .086, .02, 'y', STEEL, seg=10, sx=s))
    p.both(lambda s: p.cyl((.085, .02, .26), .06, .05, 'y', DARK, seg=10, sx=s))
    p.cyl((0, .38, .2), .025, .18, 'y', DARK, seg=6)                     # vent stack
    p.ell((0, .48, .2), (.04, .04, .04), GLOW, seg=8, rings=6)
    p.cyl((.1, .24, .02), .022, .3, 'z', DARK, seg=6, rot=(.5, 0, 0))    # feed hose
    o['chest'] = p.finish()

    p = Part('sk_head')
    p.ell((0, .05, -.03), (.15, .13, .17), SKIN, seg=14, rings=10)
    p.box((0, .1, .0), (.24, .06, .22), ARMOR, bev=.02, rot=(.15, 0, 0))  # skull cap
    p.both(lambda s: p.ell((.075, .09, -.155), (.035, .03, .02), GLOW, seg=8, rings=6, sx=s))  # eyes
    p.box((0, -.01, -.17), (.15, .09, .1), STEEL, bev=.02, taper=(1, .8))  # breather mask
    p.both(lambda s: p.cyl((.05, -.02, -.23), .025, .05, 'z', DARK, seg=8, sx=s))
    p.cyl((0, -.04, -.24), .02, .06, 'z', GLOW, seg=6)
    p.both(lambda s: p.cyl((.13, .02, -.05), .015, .1, 'x', SKIN, seg=6, r2=.004, sx=s))  # nubs
    o['head'] = p.finish()

    p = Part('sk_uarm'); uarm_h(p, 1.2, .0, ARMOR); p.ell((0, -.04, 0), (.09, .09, .09), SKIN, seg=10, rings=6); o['uarm'] = p.finish()
    p = Part('sk_farm'); farm_h(p, 1.15, ARMOR, SKIN, claws=True); o['farm'] = p.finish()
    p = Part('sk_thigh'); p.ell((0, -.18, 0), (.11, .24, .11), SKIN, seg=10, rings=8); p.box((0, -.16, -.08), (.16, .2, .05), ARMOR, bev=.015); o['thigh'] = p.finish()
    p = Part('sk_shin'); p.ell((0, -.2, 0), (.085, .24, .09), SKIN, seg=10, rings=8); p.box((0, -.18, -.07), (.13, .22, .05), ARMOR, bev=.015); o['shin'] = p.finish()
    p = Part('sk_foot')
    p.box((0, -.04, -.04), (.17, .08, .22), SKIN, bev=.03, taper=(.8, .8))
    for i in (-1, 0, 1):
        p.cyl((i * .055, -.06, -.17), .02, .08, 'z', STEEL, seg=5, r2=.004)
    o['foot'] = p.finish()
    return o


def build_warden():
    o = {}
    p = Part('wd_pelvis')
    p.ell((0, 0, 0), (.17, .1, .13), DARK, seg=12, rings=6)
    p.box((0, .03, 0), (.34, .08, .26), ARMOR, bev=.02, taper=(1, 1))
    p.box((0, -.12, -.12), (.14, .26, .03), ARMOR, bev=.012, rot=(.12, 0, 0), btaper=(.5, 1))  # loin plate
    p.box((0, -.1, .12), (.18, .22, .03), ARMOR, bev=.012, rot=(-.12, 0, 0), btaper=(.6, 1))
    p.box((0, .03, -.135), (.05, .05, .01), GLOW, bev=0)
    o['pelvis'] = p.finish()

    p = Part('wd_chest')
    p.cyl((0, -.2, 0), 0.11, .3, 'y', DARK, seg=12, r2=0.121)  # waist into the pelvis
    p.ell((0, -.05, 0), (.15, .17, .12), DARK, seg=12, rings=8)
    p.box((0, .1, -.01), (.42, .32, .28), ARMOR, bev=.05, taper=(1.12, 1.05), btaper=(.6, .8))  # sleek cuirass
    p.box((0, .05, -.15), (.06, .26, .03), GLOW, bev=.005, btaper=(.3, 1))  # spine light
    p.both(lambda s: p.box((.28, .28, .0), (.26, .06, .32), ARMOR, bev=.02, rot=(0, 0, -.45), taper=(.6, .8), sx=s))  # crests
    p.both(lambda s: p.cyl((.38, .36, .04), .03, .3, 'y', ARMOR, seg=6, r2=.002, rot=(0, 0, -.9), sx=s))  # crest spikes
    p.box((0, .15, .17), (.28, .3, .1), DARK, bev=.03)
    p.both(lambda s: p.box((.08, .16, .225), (.04, .22, .02), GLOW, bev=0, sx=s))
    o['chest'] = p.finish()

    p = Part('wd_head')
    p.cyl((0, .0, 0), .055, .12, 'y', SKIN, seg=10)
    p.ell((0, .1, .0), (.11, .13, .17), ARMOR, seg=14, rings=10, warp=lambda q: Vector((q.x * (1 - .25 * max(0, q.z)), q.y, q.z)))  # long helm
    p.box((0, .23, .08), (.03, .16, .34), ARMOR, bev=.01, rot=(-.35, 0, 0), taper=(1, .5))  # fin crest
    p.box((0, .12, -.16), (.15, .025, .05), GLOW, bev=.004)             # visor slit
    p.ell((0, .02, -.12), (.07, .05, .08), SKIN, seg=10, rings=6)        # lower face
    p.both(lambda s: p.cyl((.05, -.02, -.16), .018, .14, 'z', VISOR, seg=6, r2=.003, rot=(.4, .3, 0), sx=s))  # tusks
    o['head'] = p.finish()

    p = Part('wd_uarm'); uarm_h(p, .95, .75, ARMOR); o['uarm'] = p.finish()
    p = Part('wd_farm'); farm_h(p, .95, ARMOR, SKIN, claws=True); p.box((.07, -.16, 0), (.02, .14, .03), GLOW, bev=0); o['farm'] = p.finish()
    p = Part('wd_thigh'); thigh_h(p, .95); o['thigh'] = p.finish()
    p = Part('wd_shin'); shin_h(p, .95); p.cyl((0, -.06, .07), .02, .16, 'z', ARMOR, seg=6, r2=.002, rot=(-.6, 0, 0)); o['shin'] = p.finish()
    p = Part('wd_foot')
    p.box((0, -.04, -.06), (.11, .07, .3), DARK, bev=.02, taper=(.8, .7))
    p.box((0, -.01, -.06), (.12, .04, .22), ARMOR, bev=.012)
    p.cyl((0, -.04, .08), .02, .1, 'z', ARMOR, seg=6, r2=.004)           # heel spur
    o['foot'] = p.finish()
    return o


def build_ravager():
    o = {}
    p = Part('rv_pelvis')
    p.ell((0, 0, 0), (.24, .14, .18), SKIN, seg=12, rings=8)
    p.box((0, .04, 0), (.46, .1, .36), ARMOR, bev=.025)
    p.box((0, -.1, -.17), (.22, .24, .04), ARMOR, bev=.015, rot=(.15, 0, 0), btaper=(.7, 1))
    p.both(lambda s: p.box((.24, -.06, 0), (.06, .2, .26), ARMOR, bev=.015, rot=(0, 0, -.25), sx=s))
    o['pelvis'] = p.finish()

    p = Part('rv_chest')
    p.cyl((0, -.2, 0), 0.19, .3, 'y', SKIN, seg=12, r2=0.209)  # waist into the pelvis
    p.ell((0, -.02, 0), (.27, .2, .22), SKIN, seg=14, rings=10)
    for i in range(3):
        p.box((0, -.13 + i * .07, -.19 + i * .01), (.26 - i * .02, .055, .05), ARMOR, bev=.012)  # ribbed belly
    p.box((0, .18, .0), (.62, .34, .42), ARMOR, bev=.05, taper=(.9, .95), btaper=(.8, .9))   # chest
    p.box((0, .33, .1), (.5, .2, .34), ARMOR, bev=.06, taper=(.7, .7))       # shoulder mound
    p.both(lambda s: p.box((.36, .3, 0), (.24, .2, .34), ARMOR, bev=.04, rot=(0, 0, -.35), taper=(.6, .8), sx=s))
    p.both(lambda s: [p.cyl((.36 + .07 * i, .45, .06 - .06 * i), .035, .22, 'y', STEEL, seg=6, r2=.003, rot=(.3, 0, -.4 - i * .15), sx=s) for i in range(2)])  # spines
    p.both(lambda s: p.box((.15, .15, -.215), (.12, .03, .02), GLOW, bev=0, sx=s))
    for i in range(4):
        p.cyl((-.15 + i * .1, .42, .22), .03, .2, 'y', DARK, seg=6, r2=.004, rot=(.7, 0, 0))  # mane quills
    o['chest'] = p.finish()

    p = Part('rv_head')
    p.ell((0, .04, -.04), (.17, .15, .18), SKIN, seg=14, rings=10)
    p.box((0, .12, -.1), (.3, .07, .14), ARMOR, bev=.025, rot=(.25, 0, 0))  # heavy brow
    p.both(lambda s: p.ell((.07, .07, -.18), (.03, .018, .015), GLOW, seg=8, rings=4, sx=s))
    p.box((0, -.05, -.15), (.2, .1, .12), SKIN, bev=.03, taper=(1, .8))   # jaw
    p.both(lambda s: p.cyl((.08, -.04, -.2), .028, .16, 'y', VISOR, seg=6, r2=.004, rot=(-.2, 0, -.25), sx=s))  # tusks
    p.box((0, .18, .04), (.2, .06, .22), ARMOR, bev=.02)                 # helm
    for i in range(3):
        p.cyl(((i - 1) * .06, .23, .1), .025, .16, 'y', DARK, seg=6, r2=.003, rot=(.9, 0, 0))
    o['head'] = p.finish()

    p = Part('rv_uarm'); uarm_h(p, 1.45, .9, ARMOR); o['uarm'] = p.finish()
    p = Part('rv_farm'); farm_h(p, 1.45, ARMOR, SKIN, claws=True)
    for i in range(3):
        p.cyl((.1, -.08 - i * .06, 0), .02, .1, 'x', STEEL, seg=5, r2=.003)
    o['farm'] = p.finish()
    p = Part('rv_thigh'); thigh_h(p, 1.4); o['thigh'] = p.finish()
    p = Part('rv_shin'); shin_h(p, 1.35); o['shin'] = p.finish()
    p = Part('rv_foot')
    p.box((0, -.04, -.04), (.19, .1, .26), SKIN, bev=.03, taper=(.85, .8))
    p.box((0, -.02, -.06), (.2, .05, .22), ARMOR, bev=.015)
    for i in (-1, 1):
        p.cyl((i * .05, -.06, -.19), .028, .07, 'z', DARK, seg=6, r2=.006)
    o['foot'] = p.finish()
    return o


def build_vigil():
    o = {}
    p = Part('vi_pelvis')
    p.ell((0, 0, 0), (.15, .09, .12), SKIN, seg=12, rings=6)
    p.box((0, .03, 0), (.28, .06, .22), ARMOR, bev=.015)
    p.box((0, -.1, -.1), (.1, .2, .02), DARK, bev=.008, btaper=(.4, 1))
    o['pelvis'] = p.finish()

    p = Part('vi_chest')
    p.cyl((0, -.2, 0), 0.1, .3, 'y', SKIN, seg=12, r2=0.110)  # waist into the pelvis
    p.ell((0, .03, 0), (.16, .22, .14), SKIN, seg=12, rings=10)
    p.box((0, .1, -.06), (.28, .24, .12), ARMOR, bev=.03, taper=(1.15, 1), btaper=(.7, 1), rot=(-.1, 0, 0))
    p.box((0, .14, .1), (.2, .24, .06), DARK, bev=.015)
    for i in range(5):  # back quills
        p.cyl(((i - 2) * .045, .25, .12), .012, .22, 'y', ARMOR, seg=5, r2=.002, rot=(.9, 0, (i - 2) * .12))
    p.both(lambda s: p.box((.16, .22, .0), (.1, .05, .16), ARMOR, bev=.012, rot=(0, 0, -.4), sx=s))
    o['chest'] = p.finish()

    p = Part('vi_head')
    p.cyl((0, .02, -.02), .04, .12, 'y', SKIN, seg=8, rot=(-.4, 0, 0))  # neck
    p.ell((0, .12, -.06), (.08, .08, .13), SKIN, seg=12, rings=8)
    p.cyl((0, .1, -.22), .045, .16, 'z', ARMOR, seg=8, r2=.006, sc=(1, .7))  # beak (points forward)
    p.both(lambda s: p.ell((.055, .14, -.12), (.022, .02, .02), GLOW, seg=8, rings=4, sx=s))
    p.box((0, .17, -.04), (.11, .03, .16), ARMOR, bev=.01)
    for i in range(4):  # quill crest sweeping back
        p.cyl(((i - 1.5) * .03, .2, .05), .012, .22 - abs(i - 1.5) * .04, 'z', GLOW if i in (1, 2) else ARMOR, seg=5, r2=.002, rot=(-.5, 0, 0))
    o['head'] = p.finish()

    p = Part('vi_uarm'); uarm_h(p, .8, 0, ARMOR); o['uarm'] = p.finish()
    p = Part('vi_farm'); farm_h(p, .8, ARMOR, SKIN, claws=True)
    p.cyl((.075, -.16, -.0), .09, .04, 'x', STEEL, seg=12)                 # shield emitter disc on the outer wrist
    p.cyl((.1, -.16, -.0), .05, .02, 'x', GLOW, seg=10)
    o['farm'] = p.finish()
    p = Part('vi_thigh'); thigh_h(p, .8, True); o['thigh'] = p.finish()
    p = Part('vi_shin'); shin_h(p, .8); o['shin'] = p.finish()
    p = Part('vi_foot')
    p.box((0, -.05, -.05), (.1, .06, .2), SKIN, bev=.02, taper=(.7, .7))
    for i in (-1, 0, 1):
        p.cyl((i * .035, -.07, -.16), .014, .1, 'z', DARK, seg=5, r2=.003)
    o['foot'] = p.finish()
    return o


def build_overseer():
    o = {}  # limbs are shared with the ravager (rig 'limbs')
    p = Part('ov_pelvis')
    p.ell((0, 0, 0), (.24, .14, .18), DARK, seg=12, rings=8)
    p.box((0, .04, 0), (.48, .1, .38), ARMOR, bev=.025)
    for i in range(6):  # skirt plates
        a = i / 6 * 2 * PI + PI / 6
        p.box((math.sin(a) * .22, -.18, -math.cos(a) * .17), (.16, .34, .03), ARMOR, bev=.01, rot=(math.cos(a) * .25, -a, -math.sin(a) * .25), btaper=(1.2, 1))
    p.box((0, .04, -.2), (.08, .05, .01), GLOW, bev=0)
    o['pelvis'] = p.finish()

    p = Part('ov_chest')
    p.cyl((0, -.2, 0), 0.19, .3, 'y', DARK, seg=12, r2=0.209)  # waist into the pelvis
    p.ell((0, -.02, 0), (.27, .2, .22), DARK, seg=14, rings=10)
    p.box((0, .18, .0), (.64, .36, .44), ARMOR, bev=.05, taper=(.92, .95), btaper=(.8, .9))
    p.ell((0, .14, -.2), (.08, .1, .05), GLOW, seg=10, rings=8)          # chest gem
    p.cyl((0, .14, -.2), .11, .04, 'z', STEEL, seg=12)
    p.both(lambda s: p.box((.37, .32, 0), (.26, .2, .36), ARMOR, bev=.04, rot=(0, 0, -.35), taper=(.6, .8), sx=s))
    p.both(lambda s: p.box((.42, .5, .05), (.06, .3, .1), ARMOR, bev=.012, rot=(0, 0, -.35), taper=(.3, .6), sx=s))  # shoulder pylons
    p.both(lambda s: p.box((.44, .5, -.01), (.02, .24, .02), GLOW, bev=0, rot=(0, 0, -.35), sx=s))
    p.box((0, .2, .24), (.46, .4, .06), DARK, bev=.02, btaper=(1.3, 1))    # cape slab
    o['chest'] = p.finish()

    p = Part('ov_head')
    p.ell((0, .04, -.04), (.17, .15, .18), SKIN, seg=14, rings=10)
    p.box((0, .12, -.1), (.32, .08, .16), ARMOR, bev=.025, rot=(.25, 0, 0))
    p.both(lambda s: p.ell((.07, .07, -.18), (.03, .018, .015), GLOW, seg=8, rings=4, sx=s))
    p.box((0, -.05, -.15), (.2, .1, .12), ARMOR, bev=.03, taper=(1, .8))
    p.both(lambda s: p.cyl((.09, -.04, -.2), .03, .18, 'y', VISOR, seg=6, r2=.004, rot=(-.2, 0, -.3), sx=s))
    for i in range(5):  # crown fins
        p.box(((i - 2) * .07, .3 - abs(i - 2) * .04, .02), (.025, .26 - abs(i - 2) * .05, .1), ARMOR, bev=.006, taper=(.3, .5), rot=(-.2, 0, (i - 2) * -.2))
    p.box((0, .26, -.04), (.02, .14, .02), GLOW, bev=0)
    o['head'] = p.finish()
    return o


# ------------------------------------------------------------------ props
def build_props():
    o = {}
    p = Part('arc_blade')  # hilt in the fist, blade along -z
    p.cyl((0, 0, 0), .025, .22, 'z', DARK, seg=8)
    p.cyl((0, 0, -.12), .075, .03, 'z', ARMOR, seg=12)
    p.cyl((0, 0, -.12), .055, .035, 'z', GLOW, seg=12)
    p.box((0, 0, -.6), (.018, .08, .9), GLOW, bev=.004, taper=(.4, .1))
    p.both(lambda s: p.box((.045, 0, -.42), (.012, .05, .5), GLOW, bev=.003, taper=(.3, .1), rot=(0, -.06, 0), sx=s))
    o['blade'] = p.finish()
    p = Part('fuel_rod')
    p.cyl((0, 0, 0), .035, .5, 'z', STEEL, seg=8)
    p.cyl((0, 0, -.1), .045, .26, 'z', GLOW, seg=8)
    o['rod'] = p.finish()
    return o


def build_buggy():
    o = {}
    p = Part('bg_chassis')
    p.box((0, .75, 0), (1.9, .3, 4.0), DARK, bev=.04)                    # frame
    p.box((0, .98, -1.45), (2.0, .36, 1.3), ARMOR, bev=.06, rot=(-.12, 0, 0), taper=(.9, .85))  # hood
    p.box((0, .9, -2.15), (2.1, .3, .25), STEEL, bev=.04)                # bumper
    for i in range(5):
        p.box((-.4 + i * .2, .95, -2.05), (.08, .25, .06), DARK, bev=.01)  # grille
    p.both(lambda s: p.box((1.05, .95, -1.45), (.35, .25, 1.2), ARMOR, bev=.05, rot=(0, 0, .2), sx=s))  # fenders
    p.both(lambda s: p.box((1.05, .95, 1.45), (.35, .25, 1.2), ARMOR, bev=.05, rot=(0, 0, .2), sx=s))
    p.box((0, 1.0, 1.45), (1.9, .3, 1.6), ARMOR, bev=.05)                 # rear deck
    p.both(lambda s: p.box((.47, 1.15, .1), (.5, .3, .55), DARK, bev=.06, sx=s))  # seats
    p.both(lambda s: p.box((.47, 1.45, .38), (.5, .6, .14), DARK, bev=.05, rot=(.15, 0, 0), sx=s))
    p.both(lambda s: p.cyl((.95, 1.55, -.55), .05, 1.3, 'y', STEEL, seg=8, rot=(0, 0, .12), sx=s))  # roll cage
    p.both(lambda s: p.cyl((.95, 1.62, .5), .05, 1.45, 'y', STEEL, seg=8, rot=(-.2, 0, .12), sx=s))
    p.cyl((0, 2.15, -.55), .05, 1.72, 'x', STEEL, seg=8)
    p.cyl((0, 2.3, .65), .05, 1.72, 'x', STEEL, seg=8)
    p.both(lambda s: p.cyl((.86, 2.24, .05), .045, 1.25, 'z', STEEL, seg=8, sx=s))
    p.both(lambda s: p.box((.75, 1.0, -2.08), (.3, .12, .05), GLOW, bev=0, sx=s))   # headlights
    p.both(lambda s: p.box((.8, 1.05, 2.27), (.26, .1, .05), GLOW, bev=0, sx=s))     # tail lights
    p.box((-.45, 1.5, -.45), (.32, .06, .06), DARK, bev=.01, rot=(-1.1, 0, 0))       # steering column
    p.cyl((-.45, 1.58, -.5), .17, .04, 'z', DARK, seg=14, rot=(-.5, 0, 0))
    p.both(lambda s: p.cyl((1.15, .62, -1.45), .06, .5, 'x', STEEL, seg=8, sx=s))    # axles
    p.both(lambda s: p.cyl((1.15, .62, 1.45), .06, .5, 'x', STEEL, seg=8, sx=s))
    p.box((-.7, 1.2, 2.15), (.4, .4, .3), DARK, bev=.03)                  # spare / jerry can
    o['chassis'] = p.finish()

    p = Part('bg_wheel')
    p.cyl((0, 0, 0), .55, .46, 'x', DARK, seg=20, bev=.05)
    for i in range(10):
        a = i / 10 * 2 * PI
        p.box((0, math.cos(a) * .53, math.sin(a) * .53), (.48, .07, .12), DARK, bev=.01, rot=(a, 0, 0))
    p.cyl((0, 0, 0), .3, .48, 'x', STEEL, seg=12, bev=.02)
    p.cyl((0, 0, 0), .1, .52, 'x', ARMOR, seg=8)
    o['wheel'] = p.finish()

    p = Part('bg_post')  # turret yaw base (origin at the yaw ring)
    p.cyl((0, .25, 0), .22, .5, 'y', DARK, seg=12)
    p.cyl((0, .02, 0), .32, .08, 'y', STEEL, seg=14)
    p.box((0, .78, -.45), (1.0, .55, .08), ARMOR, bev=.02, rot=(.15, 0, 0), taper=(.85, 1))  # gun shield
    p.box((0, .78, -.5), (.3, .1, .02), DARK, bev=0)
    o['post'] = p.finish()

    p = Part('bg_cradle')  # pitch body (origin at trunnion)
    p.box((0, 0, -.2), (.42, .38, .9), DARK, bev=.03)
    p.both(lambda s: p.box((.28, 0, 0), (.1, .32, .52), ARMOR, bev=.015, sx=s))
    p.cyl((0, 0, -.7), .2, .12, 'z', STEEL, seg=12)
    p.both(lambda s: p.cyl((.16, .12, .35), .03, .3, 'z', STEEL, seg=6, rot=(.4, 0, 0), sx=s))  # handles
    p.box((0, .24, -.1), (.08, .1, .2), STEEL, bev=.01)
    o['cradle'] = p.finish()

    p = Part('bg_barrels')  # spins about z
    for i in range(3):
        a = i / 3 * 2 * PI
        p.cyl((math.cos(a) * .1, math.sin(a) * .1, -.55), .045, 1.1, 'z', STEEL, seg=8)
    p.cyl((0, 0, -.1), .17, .08, 'z', DARK, seg=12)
    p.cyl((0, 0, -1.02), .17, .08, 'z', DARK, seg=12)
    o['barrels'] = p.finish()
    return o


def build_tank():
    o = {}
    p = Part('tk_hull')
    p.box((0, 1.3, 0), (3.5, .9, 6.0), ARMOR, bev=.08, taper=(.92, .95))
    p.box((0, 1.25, -3.15), (3.4, .5, 1.0), ARMOR, bev=.06, rot=(.45, 0, 0))   # sloped glacis
    p.box((0, 1.3, 3.15), (3.4, .7, .6), ARMOR, bev=.05, rot=(-.25, 0, 0))
    p.box((0, 1.95, .2), (2.9, .45, 4.8), ARMOR, bev=.06, taper=(.9, .95))
    p.both(lambda s: p.box((1.95, 1.2, 0), (.45, .7, 5.6), DARK, bev=.05, btaper=(.8, 1), sx=s))  # side skirts
    p.both(lambda s: [p.box((2.19, 1.25, -2 + i * 1.33), (.04, .4, .9), ARMOR, bev=.01, sx=s) for i in range(4)])
    for x, z in ((-1.6, -2.2), (1.6, -2.2), (-1.6, 2.2), (1.6, 2.2)):
        p.cyl((x, .78, z), .78, .44, 'y', DARK, seg=18, r2=.68)                 # hover pods
        p.cyl((x, .55, z), .6, .05, 'y', GLOW, seg=18)
        p.cyl((x, .6, z), .7, .06, 'y', STEEL, seg=18)
    p.both(lambda s: p.box((1.35, 1.55, -3.6), (.45, .12, .06), GLOW, bev=0, sx=s))   # headlamps
    p.both(lambda s: p.box((1.45, 1.55, 3.48), (.3, .14, .06), GLOW, bev=0, sx=s))
    p.both(lambda s: p.cyl((.9, 2.35, 2.5), .18, .6, 'y', STEEL, seg=10, sx=s))       # exhaust stacks
    p.box((0, 2.25, 2.5), (1.2, .3, .7), DARK, bev=.03)
    for i in range(5):
        p.box((0, 2.41, 2.25 + i * .12), (1.0, .02, .05), GLOW, bev=0)
    o['hull'] = p.finish()

    p = Part('tk_turret')  # origin on the yaw ring
    p.cyl((0, .25, 0), 1.35, .5, 'y', DARK, seg=10)
    p.box((0, .6, .25), (2.3, .7, 2.8), ARMOR, bev=.07, taper=(.82, .85), btaper=(1, 1))
    p.box((0, .6, -1.15), (1.5, .55, .5), ARMOR, bev=.05, rot=(.35, 0, 0))   # mantlet cheeks
    p.box((-.72, 1.05, .8), (.55, .3, .5), DARK, bev=.03)                    # commander hatch
    p.cyl((.7, 1.06, .7), .2, .22, 'y', STEEL, seg=10)
    p.both(lambda s: p.box((.95, .7, -1.08), (.06, .06, .5), GLOW, bev=0, sx=s))
    p.box((1.18, .75, .9), (.2, .5, 1.6), DARK, bev=.02)                     # stowage
    o['turret'] = p.finish()

    p = Part('tk_cannon')  # origin at the trunnion, barrel along -z
    p.cyl((0, 0, -.3), .32, .9, 'z', DARK, seg=12)
    p.cyl((0, 0, -2.3), .2, 3.6, 'z', STEEL, seg=14, r2=.18)
    p.cyl((0, 0, -1.4), .26, .5, 'z', DARK, seg=12)                           # evacuator
    p.box((0, 0, -4.15), (.62, .3, .45), DARK, bev=.03)                       # muzzle brake
    p.box((0, 0, -4.15), (.66, .12, .2), STEEL, bev=.01)
    p.cyl((.6, -.15, -.6), .07, 1.0, 'z', DARK, seg=8)                        # coaxial gun
    o['cannon'] = p.finish()
    return o


def build_skiff():
    o = {}
    p = Part('sf_hull')
    p.ell((0, 1.4, 0), (1.3, .55, 2.6), ARMOR, seg=18, rings=10, warp=lambda q: Vector((q.x * (1 - .25 * max(0, -q.z)), q.y * (1 + .3 * q.z), q.z)))
    p.both(lambda s: p.ell((1.25, 1.25, -.8), (.45, .3, 2.0), ARMOR, seg=12, rings=8, rot=(0, .12, 0), sx=s))  # forward prongs
    p.both(lambda s: p.ell((1.25, 1.2, -2.3), (.18, .14, .45), GLOW, seg=10, rings=6, sx=s))
    p.ell((0, 1.85, .2), (.55, .25, .9), VISOR, seg=12, rings=8)              # canopy
    p.ell((0, .95, .3), (.8, .12, 1.4), GLOW, seg=14, rings=6)                 # anti-grav belly
    p.both(lambda s: p.box((.7, 1.7, 1.9), (.1, .7, .9), ARMOR, bev=.03, rot=(-.5, 0, -.4), taper=(.4, .4), sx=s))  # tail fins
    p.box((0, 1.4, 2.6), (.8, .3, .2), GLOW, bev=.02)                          # drive glow
    o['hull'] = p.finish()
    p = Part('sf_cannon')
    p.ell((0, 0, 0), (.3, .25, .4), ARMOR, seg=12, rings=8)
    p.cyl((0, 0, -.6), .09, .9, 'z', DARK, seg=10)
    p.cyl((0, 0, -1.05), .14, .12, 'z', GLOW, seg=10)
    o['cannon'] = p.finish()
    return o


BUILDERS = {'vanguard': build_vanguard, 'marine': build_marine, 'skitter': build_skitter, 'warden': build_warden,
            'ravager': build_ravager, 'vigil': build_vigil, 'overseer': build_overseer}
VEHICLES = {'buggy': build_buggy, 'tank': build_tank, 'skiff': build_skiff}


def pack_part(ob):
    d = K.pack(ob)
    d['c'] = K.b64('B', list(ob['mats']))
    return d


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    groups = {}
    for kind, fn in BUILDERS.items():
        groups[('char', kind)] = fn()
    for kind, fn in VEHICLES.items():
        groups[('veh', kind)] = fn()
    groups[('props', '')] = build_props()
    obs = [ob for g in groups.values() for ob in g.values()]
    for ob in obs:
        ob.hide_render = True
    samples = int(os.environ.get('VG_SAMPLES', '24'))
    tv = 0
    for ob in obs:
        ob.hide_render = False
        K.bake_ao([ob], samples=samples)
        ob.hide_render = True
        tv += len(ob.data.vertices)
        print(ob.name, len(ob.data.vertices), 'verts', flush=True)
    kit = {'chars': {}, 'vehicles': {}, 'props': {}}
    for (cat, kind), parts in groups.items():
        packed = {k: pack_part(o) for k, o in parts.items()}
        if cat == 'char':
            kit['chars'][kind] = {'rig': RIG[kind], 'parts': packed}
        elif cat == 'veh':
            kit['vehicles'][kind] = packed
        else:
            kit['props'] = packed
    js = ('// Generated by tools/blender/vanguardkit.py in Blender ' + bpy.app.version_string + '. Do not edit by hand.\n'
          '// Starfall Vanguard: seven original characters (vanguard, marine, skitter, warden, ravager, vigil, overseer) as rigid parts\n'
          '// with joint pivots and rigs, three vehicles (buggy, hover tank, Kyrr skiff) and props, with a per-vertex paint channel\n'
          '// (c: 0 armour 1 dark 2 metal 3 glow 4 skin 5 visor) and Cycles-baked ambient occlusion (a).\n'
          'export const VANGUARD=' + json.dumps(kit, separators=(',', ':')) + ';\n')
    with open(os.path.join(K.ROOT, 'js', 'chars3d', 'vanguard.js'), 'w') as f:
        f.write(js)
    print('vanguard.js', len(js) // 1024, 'KB', tv, 'verts total')


if __name__ == '__main__':
    main()
