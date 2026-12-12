# Pixel Arcade limb kit, built in Blender (bpy 5.x):  python3 tools/blender/limbkit.py  -> js/chars3d/limbs.js
# Replaces the plain capsules and tapered cylinders used for arms and legs with sculpted segments: each one is lofted
# from cross-sections whose radius changes around and along the limb (deltoid, biceps, triceps, forearm swell, quads,
# the teardrop above the knee, hamstrings, calf, shin bone, wrist and ankle), closed with rounded joint caps, then
# smoothed with a Subdivision Surface modifier, decimated and AO-baked in Cycles like the head and body kits.
# Cloth versions (sleeve, trouser leg) add soft folds at the elbow and knee and a turned cuff.
# Units on export (three.js axes, +y up, +z front): the top joint at the origin, the segment hangs to y = -1, and the
# reference radius R (stored with each part) is the radius at the top joint, so body3d.js limbGeo(name,len,r) scales
# x,z by r/R and y by len.
import bpy, bmesh, sys, os, math, json
from mathutils import Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import charkit as K

R = .2          # reference radius at the top joint, in units of segment length
NA, NL = 20, 24 # around, along

def g(x, c, w): return math.exp(-((x - c) / w) ** 2)
def ga(a, c, w):
    d = (a - c + math.pi) % (2 * math.pi) - math.pi
    return math.exp(-(d / w) ** 2)
FRONT, OUT, BACK, IN = 0.0, math.pi / 2, math.pi, -math.pi / 2

def loft(name, prof, cap0=.55, cap1=.55):
    """prof(t, a) -> (radius, x-scale, y-scale); t 0 top .. 1 bottom, a angle (0 = front)."""
    bm = bmesh.new(); rings = []
    for j in range(NL + 1):
        t = j / NL; ring = []
        for i in range(NA):
            a = i / NA * 2 * math.pi
            r, sx, sy = prof(t, a)
            # Blender: front is -Y, outward (+x of a left limb) is +X
            ring.append(bm.verts.new((math.sin(a) * r * sx, -math.cos(a) * r * sy, -t)))
        rings.append(ring)
    for j in range(NL):
        for i in range(NA):
            a, b, c, d = rings[j][i], rings[j][(i + 1) % NA], rings[j + 1][(i + 1) % NA], rings[j + 1][i]
            bm.faces.new((a, d, c, b))
    # rounded joint caps: a few shrinking rings, then a pole
    for end, k in ((0, cap0), (NL, cap1)):
        base = rings[end]; z0 = base[0].co.z; sgn = 1 if end == 0 else -1; prev = base
        cen = Vector((sum(v.co.x for v in base) / NA, sum(v.co.y for v in base) / NA, z0))
        for s in (1, 2, 3):
            f = math.cos(s / 4 * math.pi / 2); h = math.sin(s / 4 * math.pi / 2)
            ring = [bm.verts.new((cen.x + (v.co.x - cen.x) * f, cen.y + (v.co.y - cen.y) * f, z0 + sgn * h * R * k)) for v in base]
            for i in range(NA):
                q = (prev[i], prev[(i + 1) % NA], ring[(i + 1) % NA], ring[i])
                bm.faces.new(q if end == 0 else q[::-1])
            prev = ring
        pole = bm.verts.new((cen.x, cen.y, z0 + sgn * R * k))
        for i in range(NA):
            tri = (prev[i], prev[(i + 1) % NA], pole)
            bm.faces.new(tri if end == 0 else tri[::-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob)
    for p in me.polygons: p.use_smooth = True
    m = ob.modifiers.new('sub', 'SUBSURF'); m.levels = 1
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.modifier_apply(modifier='sub')
    return ob

# ---------------------------------------------------------------- bare / tight segments
def p_uarm(t, a):
    base = R * (1 - .3 * t) * (1 - .08 * g(t, .9, .12))
    bump = (.3 * g(t, .12, .14) * (ga(a, OUT, 1.2) + .5)        # deltoid cap
            + .34 * g(t, .45, .18) * ga(a, FRONT, .7)            # biceps
            + .24 * g(t, .36, .2) * ga(a, BACK, .85)            # triceps
            + .08 * g(t, .96, .05) * ga(a, BACK, .6))           # elbow point
    return base * (1 + bump), 1.0, .92

def p_farm(t, a):
    base = R * (.86 - .38 * t ** 1.2)
    bump = (.32 * g(t, .22, .17) * ga(a, OUT + .5, .95)           # brachioradialis swell, outer front
            + .16 * g(t, .3, .2) * ga(a, IN, 1.0)                 # flexors
            + .06 * g(t, .02, .06) * ga(a, BACK, .5))           # olecranon
    flat = 1 + .25 * t                                            # the wrist is wider than it is deep
    return base * (1 + bump), flat, 1 / (1 + .12 * t)

def p_thigh(t, a):
    base = R * (1.08 - .38 * t)
    bump = (.26 * g(t, .35, .24) * ga(a, FRONT, .85)              # quads
            + .26 * g(t, .78, .1) * ga(a, IN + .5, .55)          # vastus medialis teardrop above the knee
            + .2 * g(t, .3, .25) * ga(a, BACK, 1.0)             # hamstrings
            + .1 * g(t, .15, .2) * ga(a, OUT, .9)                # hip
            + .07 * g(t, .97, .05) * ga(a, FRONT, .5))          # kneecap
    return base * (1 + bump), 1.0, .97

def p_shin(t, a):
    base = R * (.82 - .42 * t ** 1.1)
    bump = (.44 * g(t, .3, .15) * ga(a, BACK - .25, .8)           # calf, inner head lower and fuller
            + .32 * g(t, .25, .13) * ga(a, BACK + .35, .7)
            - .06 * g(t, .5, .35) * ga(a, FRONT, .5)             # flat shin bone
            + .12 * g(t, .97, .04) * (ga(a, IN, .5) + ga(a, OUT, .5)))  # ankle bones
    return base * (1 + bump), 1.0, 1.05

# ---------------------------------------------------------------- cloth segments
def folds(t, a, at, span, n, amp, tilt=.35):
    """soft diagonal folds where the joint bends: rings of fabric around `at`"""
    w = g(t, at, span)
    return amp * w * (.5 + .5 * math.cos((t - at) / span * n * math.pi + math.sin(a) * tilt * 3))

def p_sleeve(t, a):
    base = R * 1.08 * (1 - .18 * t)
    bump = (.12 * g(t, .12, .16) * (ga(a, OUT, 1.2) + .4)
            + folds(t, a, .84, .18, 4, .15) * (ga(a, FRONT, 1.1) + .35)
            + .16 * g(t, .985, .03))                                # turned cuff
    return base * (1 + bump), 1.0, .94

def p_pant(t, a):
    base = R * 1.12 * (1 - .22 * t)
    bump = (.1 * g(t, .3, .3) * ga(a, BACK, 1.2)
            + folds(t, a, .9, .14, 4, .13) * (ga(a, BACK, 1.0) + .3)  # creases behind the knee
            + .05 * g(t, .2, .3) * ga(a, FRONT, .4))                    # pressed crease down the front
    return base * (1 + bump), 1.0, .98

def p_pantL(t, a):
    base = R * .96 * (1 - .16 * t)
    bump = (folds(t, a, .82, .2, 5, .16) * (ga(a, FRONT, 1.3) + .4)    # fabric bunching above the shoe
            + .06 * g(t, .1, .2) * ga(a, FRONT, .5)
            + .08 * g(t, 1, .04))
    return base * (1 + bump), 1.0, .98

PARTS = [('uarm', p_uarm), ('farm', p_farm), ('thigh', p_thigh), ('shin', p_shin), ('sleeve', p_sleeve), ('pant', p_pant), ('pantL', p_pantL)]

def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    obs = [loft(n, f) for n, f in PARTS]
    for ob in obs:
        K.decimate(ob, .4)
        print(ob.name, len(ob.data.polygons), 'faces')
    for ob in obs: ob.hide_render = True
    for ob in obs:
        ob.hide_render = False; K.bake_ao([ob], samples=32); ob.hide_render = True
    kit = {o.name: dict(K.pack(o), R=R) for o in obs}
    js = ('// Generated by tools/blender/limbkit.py in Blender ' + bpy.app.version_string + '. Do not edit by hand.\n'
          '// Sculpted arm and leg segments (lofted muscle cross-sections, Subdivision Surface, Cycles-baked ambient occlusion).\n'
          'export const LIMB=' + json.dumps(kit, separators=(',', ':')) + ';\n')
    with open(os.path.join(K.ROOT, 'js', 'chars3d', 'limbs.js'), 'w') as f: f.write(js)
    print('limbs.js', len(js) // 1024, 'KB')
    out = os.environ.get('LIMB_BLEND')
    if out: bpy.ops.wm.save_as_mainfile(filepath=out)

if __name__ == '__main__':
    main()
