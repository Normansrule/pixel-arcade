# Pixel Arcade gear kit, built in Blender (bpy 5.x):  python3 tools/blender/gearkit.py  -> js/chars3d/gear.js
# Low-poly load-bearing gear and small arms for the military shooters (first used by Dropzone), cheap enough to merge
# into dozens of skinned soldiers:
#   carrier    plate carrier: front and back plates, cummerbund, three rifle-magazine pouches with flaps, admin pouch,
#              shoulder straps, radio pouch and a rear drag handle (metres, chest bone at the origin, +z = front)
#   backpack   assault pack: main bag, lid, side pouches, front pocket with compression straps and a bedroll
#   canopy     ram-air parachute wing: arched span, airfoil cells with ribs, open nose (metres, centred on the origin)
#   rifle      carbine: upper/lower receiver, free-float handguard with top rail, barrel and brake, curved magazine,
#              pistol grip, buffer tube and stock, low-power optic (grip at the origin, +z = muzzle)
#   smg        compact sub-machine gun with a folding stock and a straight magazine (same frame as rifle)
# Every part gets Cycles-baked ambient occlusion like the other kits. Parts are modelled in three.js axes
# (x right, y up, z forward) and converted to Blender axes before export, so pack() turns them straight back.
import bpy, bmesh, sys, os, math, json
from mathutils import Vector, Matrix, Euler
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import charkit as K

PARTS = []   # objects of the item being built

def to_blender(v):
    return Vector((v.x, -v.z, v.y))

def finish(ob, mat):
    """move a locally built object into place: mat is a three-space Matrix, then convert to Blender axes"""
    for v in ob.data.vertices:
        p = mat @ v.co
        v.co = to_blender(p)
    ob.data.update()
    PARTS.append(ob)
    return ob

def mk(bm, name, smooth=True):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob)
    for p in me.polygons: p.use_smooth = smooth
    return ob

def modifier(ob, kind, **kw):
    m = ob.modifiers.new(kind, kind)
    for k, v in kw.items(): setattr(m, k, v)
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.modifier_apply(modifier=m.name)

def M(pos=(0, 0, 0), rot=(0, 0, 0)):
    return Matrix.Translation(Vector(pos)) @ Euler(rot, 'XYZ').to_matrix().to_4x4()

def box(size, pos=(0, 0, 0), rot=(0, 0, 0), bev=.01, seg=2):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts: v.co = Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2]))
    ob = mk(bm, 'b', False)
    b = min(bev, min(size) * .45)
    if b > 0: modifier(ob, 'BEVEL', width=b, segments=seg)
    for p in ob.data.polygons: p.use_smooth = True
    return finish(ob, M(pos, rot))

def cyl(r1, r2, length, pos=(0, 0, 0), rot=(0, 0, 0), seg=10, bev=0.0):
    """cylinder along local y"""
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=seg, radius1=r1, radius2=r2, depth=length)
    # create_cone builds along z: swap to y
    for v in bm.verts: v.co = Vector((v.co.x, v.co.z, -v.co.y))
    ob = mk(bm, 'c', True)
    if bev > 0: modifier(ob, 'BEVEL', width=bev, segments=1, limit_method='ANGLE')
    return finish(ob, M(pos, rot))

def merge(name):
    global PARTS
    a = PARTS[0]
    for b in PARTS[1:]: K.join(a, b)
    a.name = name; a.data.name = name
    PARTS = []
    return a

def tris(ob): return sum(len(p.vertices) - 2 for p in ob.data.polygons)

# ---------------------------------------------------------------- plate carrier (chest bone at origin)
def carrier():
    box((.31, .33, .045), (0, .11, .135), bev=.018, seg=3)                      # front plate bag
    box((.31, .34, .04), (0, .12, -.132), bev=.018, seg=3)                      # back plate bag
    for s in (-1, 1):
        box((.045, .17, .25), (s * .19, .02, 0), bev=.016)                      # cummerbund sides
        box((.055, .035, .27), (s * .11, .3, 0), (0, 0, s * -.08), bev=.012)    # shoulder straps
        box((.07, .05, .035), (s * .11, .29, .14), bev=.01)                     # strap pads
    for i in (-1, 0, 1):                                                        # rifle magazine pouches
        box((.088, .125, .058), (i * .096, .005, .184), bev=.014)
        box((.09, .04, .062), (i * .096, .075, .186), (-.12, 0, 0), bev=.01)    # flap
        box((.03, .012, .01), (i * .096, .05, .217), bev=.003)                  # velcro tab
    box((.15, .085, .04), (0, .2, .175), bev=.012)                              # admin pouch
    box((.11, .05, .006), (0, .205, .197), bev=.002)                            # id patch
    box((.065, .15, .06), (.22, .07, -.04), bev=.014)                           # radio pouch
    cyl(.007, .004, .22, (.235, .25, -.05), seg=5)                              # antenna
    box((.11, .035, .03), (0, .3, -.16), bev=.01)                               # drag handle
    box((.2, .025, .02), (0, -.06, .16), bev=.006)                              # bottom bungee
    for s in (-1, 1): box((.06, .1, .05), (s * .155, -.03, .165), bev=.012)     # side utility pouches
    return merge('carrier')

# ---------------------------------------------------------------- backpack (chest bone at origin, sits behind the back plate)
def backpack():
    box((.3, .4, .15), (0, .12, -.235), bev=.045, seg=3)                        # main bag
    box((.31, .07, .17), (0, .335, -.235), (.08, 0, 0), bev=.03, seg=3)         # lid
    for s in (-1, 1):
        box((.055, .22, .11), (s * .175, .08, -.24), bev=.02)                   # side pouches
        box((.012, .26, .012), (s * .07, .12, -.318), bev=.004)                 # compression straps
        box((.035, .018, .02), (s * .07, .02, -.322), bev=.004)                 # buckles
    box((.22, .19, .055), (0, .03, -.325), bev=.022)                            # front pocket
    cyl(.06, .06, .34, (0, -.115, -.25), (0, 0, math.pi / 2), seg=12)          # bedroll
    for s in (-1, 1): box((.02, .13, .02), (s * .12, -.115, -.25), bev=.005)    # bedroll straps
    box((.08, .025, .02), (0, .375, -.235), bev=.006)                           # grab handle
    return merge('backpack')

# ---------------------------------------------------------------- ram-air canopy
def canopy():
    NS, NC = 28, 10            # span and chord segments
    SPAN, CH, RAD = 7.0, 2.7, 5.2
    half = SPAN / 2 / RAD      # half arc angle
    bm = bmesh.new()
    def surf(th, u, upper):
        # th: arc angle across the span, u: 0 = nose (front, +z), 1 = tail
        z = CH * (.5 - u)
        t = .34 * (1 - (2 * u - .35) ** 2 / 1.9) if u > 0 else .2
        t = max(.02, t) * (1 - .45 * u)
        off = t * (.62 if upper else -.38)
        cell = (th / (2 * half) + .5) * 7
        bulge = .05 * abs(math.sin(cell * math.pi)) if upper else 0
        r = RAD + off + bulge
        return Vector((math.sin(th) * r, math.cos(th) * r - RAD, z))
    grids = {}
    for upper in (True, False):
        g = [[bm.verts.new(to_blender(surf(-half + 2 * half * i / NS, j / NC, upper))) for j in range(NC + 1)] for i in range(NS + 1)]
        grids[upper] = g
        for i in range(NS):
            for j in range(NC):
                q = [g[i][j], g[i + 1][j], g[i + 1][j + 1], g[i][j + 1]]
                bm.faces.new(q if upper else q[::-1])
    # tail closed, nose left open (cell mouths); ribs on every second span station
    U, L = grids[True], grids[False]
    for i in range(NS):
        bm.faces.new([U[i][NC], U[i + 1][NC], L[i + 1][NC], L[i][NC]])
    for i in range(0, NS + 1, 4):
        for j in range(NC):
            bm.faces.new([U[i][j], U[i][j + 1], L[i][j + 1], L[i][j]])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    ob = mk(bm, 'canopy', True)
    return ob

# ---------------------------------------------------------------- small arms (grip at origin, +z = muzzle)
def rifle():
    box((.046, .056, .3), (0, .022, .06), bev=.008)                             # upper receiver
    box((.04, .05, .2), (0, -.026, .06), bev=.008)                              # lower receiver
    box((.03, .012, .05), (.024, .03, .02), bev=.003)                           # ejection port cover
    box((.012, .012, .03), (0, .055, -.08), bev=.003)                           # charging handle
    cyl(.03, .03, .3, (0, .018, .36), (math.pi / 2, 0, 0), seg=8, bev=.004)     # handguard
    box((.022, .012, .44), (0, .055, .2), bev=.003)                             # top rail
    for k in range(10): box((.026, .006, .012), (0, .062, .0 + k * .042), bev=.0)  # rail teeth
    cyl(.009, .009, .2, (0, .018, .6), (math.pi / 2, 0, 0), seg=8)              # barrel
    cyl(.015, .015, .06, (0, .018, .72), (math.pi / 2, 0, 0), seg=8, bev=.002)  # muzzle brake
    box((.008, .04, .012), (0, .04, .5), bev=.002)                              # front sight post
    for k in range(3): box((.036, .07, .04), (0, -.075 - k * .055, .12 + k * .018), (.18 + k * .12, 0, 0), bev=.008)  # curved magazine
    box((.034, .1, .045), (0, -.085, -.03), (-.32, 0, 0), bev=.012)            # pistol grip
    box((.012, .04, .07), (0, -.06, .02), bev=.004)                             # trigger guard
    cyl(.016, .016, .18, (0, .01, -.17), (math.pi / 2, 0, 0), seg=8)            # buffer tube
    box((.042, .09, .14), (0, -.005, -.28), bev=.015)                           # stock
    box((.046, .1, .02), (0, -.008, -.355), bev=.006)                           # butt pad
    box((.03, .03, .05), (0, .07, .06), bev=.006)                               # optic mount
    cyl(.02, .022, .13, (0, .1, .06), (math.pi / 2, 0, 0), seg=10, bev=.003)     # optic tube
    cyl(.026, .026, .02, (0, .1, .13), (math.pi / 2, 0, 0), seg=10)              # objective bell
    box((.026, .036, .06), (0, -.035, .34), bev=.008)                           # vertical grip stub
    return merge('rifle')

def smg():
    box((.048, .07, .26), (0, .01, .05), bev=.01)                               # receiver
    box((.05, .055, .14), (0, .01, .24), bev=.01)                               # front shroud
    cyl(.011, .011, .1, (0, .02, .35), (math.pi / 2, 0, 0), seg=8)              # barrel
    cyl(.018, .018, .08, (0, .02, .41), (math.pi / 2, 0, 0), seg=10, bev=.002)  # suppressor stub
    box((.018, .012, .26), (0, .052, .1), bev=.003)                             # top rail
    box((.03, .16, .036), (0, -.11, .12), (.08, 0, 0), bev=.008)                # straight magazine
    box((.034, .1, .044), (0, -.075, -.03), (-.3, 0, 0), bev=.012)             # grip
    for s in (-1, 1): box((.008, .012, .2), (s * .02, .0, -.17), bev=.003)       # folding stock arms
    box((.05, .07, .016), (0, -.01, -.27), bev=.006)                            # butt plate
    box((.03, .03, .04), (0, .07, .02), bev=.006)                               # red-dot body
    return merge('smg')

def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    items = [carrier(), backpack(), canopy(), rifle(), smg()]
    for ob, r in zip(items, (.36, .4, 1, .42, .5)):
        if r < 1: K.decimate(ob, r)
    for ob in items:
        print(ob.name, tris(ob), 'tris')
        ob.hide_render = True
    for ob in items:
        ob.hide_render = False; K.bake_ao([ob], samples=24); ob.hide_render = True
    kit = {o.name: K.pack(o) for o in items}
    js = ('// Generated by tools/blender/gearkit.py in Blender ' + bpy.app.version_string + '. Do not edit by hand.\n'
          '// Low-poly soldier gear (plate carrier, assault pack, ram-air canopy) and small arms (carbine, SMG) with baked ambient occlusion.\n'
          'export const GEAR=' + json.dumps(kit, separators=(',', ':')) + ';\n')
    with open(os.path.join(K.ROOT, 'js', 'chars3d', 'gear.js'), 'w') as f: f.write(js)
    print('gear.js', len(js) // 1024, 'KB')

if __name__ == '__main__':
    main()
