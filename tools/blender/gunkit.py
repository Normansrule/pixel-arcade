# Pixel Arcade gun kit, built in Blender (bpy 5.x):  python3 tools/blender/gunkit.py  -> js/chars3d/guns.js
# Detailed first-person small arms for the military shooters (first used by Frontline Ops). Original designs:
#   ar       HAVOC-4 piston carbine: flat-top upper, flared magwell, slotted free-float handguard, curved polymer mag
#   smg      WASP-9 compact SMG: boxy polymer receiver, vented barrel shroud, side-folding skeleton stock
#   lmg      MAULER-60 light machine gun: long receiver with hinged feed cover, box mag, heavy finned barrel, bipod
#   sniper   LONGBOW .338 bolt-action: skeleton chassis stock, fluted heavy barrel, integral long scope with turrets
#   shotgun  BREACHER-12 pump gun: alloy receiver, under-barrel tube, ribbed fore-end, ghost-ring sights
#   pistol   P-11 polymer pistol: serrated slide, accessory rail, flush magazine
# plus attachments (red dot, holographic sight, 3x combat scope, suppressor, compensator, vertical and angled grips,
# tactical laser) and a 12-gauge shell. Every gun is split into material groups (_m anodised metal, _p polymer, _s bare
# steel) and moving parts (_mag, _bolt, _pump, _irons) so the game can animate reloads; each moving part is modelled
# around its own pivot, listed in GUNS.meta. Parts get hard edges (edge split) and Cycles-baked ambient occlusion.
# Axes are three.js (x right, y up, z = muzzle) in metres, pistol grip at the origin.
import bpy, bmesh, sys, os, math, json
from mathutils import Vector, Matrix, Euler
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import charkit as K

PI = math.pi
GROUPS = {}          # material group -> list of objects for the part being built
CUR = ['m']          # current material group
META = {}

def to_blender(v): return Vector((v.x, -v.z, v.y))

def mk(bm, name='o', smooth=True):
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

def finish(ob, mat, keep=True):
    for v in ob.data.vertices: v.co = to_blender(mat @ v.co)
    ob.data.update()
    if keep: GROUPS.setdefault(CUR[0], []).append(ob)
    return ob

def g(name): CUR[0] = name

def box(size, pos=(0, 0, 0), rot=(0, 0, 0), bev=.003, seg=1, keep=True):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts: v.co = Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2]))
    ob = mk(bm, 'b', False)
    b = min(bev, min(size) * .45)
    if b > 0: modifier(ob, 'BEVEL', width=b, segments=seg)
    return finish(ob, M(pos, rot), keep)

def cyl(r1, r2, length, pos=(0, 0, 0), rot=(PI / 2, 0, 0), seg=16, bev=0.0, open_=False, thick=0.0):
    """cylinder along local y; the default rotation lays it along +z (the bore)"""
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=not open_, cap_tris=False, segments=seg, radius1=r1, radius2=r2, depth=length)
    for v in bm.verts: v.co = Vector((v.co.x, v.co.z, -v.co.y))
    ob = mk(bm, 'c', True)
    if thick > 0: modifier(ob, 'SOLIDIFY', thickness=thick, offset=1)
    if bev > 0: modifier(ob, 'BEVEL', width=bev, segments=1, limit_method='ANGLE')
    return finish(ob, M(pos, rot))

def ring(R, r, pos=(0, 0, 0), rot=(0, 0, 0), seg=20, mseg=6):
    """torus around the local z axis"""
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=seg, minor_segments=mseg)
    ob = bpy.context.active_object
    for p in ob.data.polygons: p.use_smooth = True
    return finish(ob, M(pos, rot))

def prof(pts, w, x=0.0, bev=.003, seg=1, rot=(0, 0, 0), pos=(0, 0, 0)):
    """side profile (u = forward z, v = up y) extruded across x, centred on x"""
    bm = bmesh.new()
    a = [bm.verts.new((x - w / 2, v, u)) for u, v in pts]
    b = [bm.verts.new((x + w / 2, v, u)) for u, v in pts]
    n = len(pts)
    bm.faces.new(a); bm.faces.new(b[::-1])
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new([a[i], a[j], b[j], b[i]])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    ob = mk(bm, 'p', False)
    if bev > 0: modifier(ob, 'BEVEL', width=bev, segments=seg, limit_method='ANGLE')
    return finish(ob, M(pos, rot))

def cut(ob, cutters):
    """boolean-subtract cutter boxes [(size,pos,rot)] from an already finished object"""
    for size, pos, rot in cutters:
        c = box(size, pos, rot, bev=0, keep=False)
        m = ob.modifiers.new('cut', 'BOOLEAN'); m.operation = 'DIFFERENCE'; m.solver = 'EXACT'; m.object = c
        bpy.context.view_layer.objects.active = ob
        bpy.ops.object.modifier_apply(modifier=m.name)
        bpy.data.objects.remove(c, do_unlink=True)
    return ob

def rail(z0, z1, y, w=.021, step=.01):
    """picatinny-style rail: base strip plus cross slots (teeth), top at y + .008"""
    box((w, .005, z1 - z0), (0, y + .0025, (z0 + z1) / 2), bev=.0012)
    z = z0 + .004
    while z < z1 - .003:
        box((w + .003, .0035, .0052), (0, y + .0062, z), bev=0)
        z += step

def merge(name):
    """join each material group into one object: name_m, name_p, name_s ..."""
    out = []
    for grp, obs in GROUPS.items():
        if not obs: continue
        a = obs[0]
        for b in obs[1:]: K.join(a, b)
        a.name = name + ('_' + grp if grp else ''); a.data.name = a.name
        out.append(a)
    GROUPS.clear(); CUR[0] = 'm'
    return out

def part(name, grp='m'):
    """single-group moving part"""
    obs = []
    for gg, L in GROUPS.items(): obs += L
    a = obs[0]
    for b in obs[1:]: K.join(a, b)
    a.name = name; a.data.name = name
    GROUPS.clear(); CUR[0] = 'm'
    return [a]

def mag_prof(top_f, top_r, bot_f, bot_r, bend, w, n=6, bev=.003):
    pf, pr = [], []
    for i in range(n + 1):
        t = i / n; k = bend * math.sin(t * PI)
        pf.append((top_f[0] + (bot_f[0] - top_f[0]) * t + k, top_f[1] + (bot_f[1] - top_f[1]) * t))
        pr.append((top_r[0] + (bot_r[0] - top_r[0]) * t + k, top_r[1] + (bot_r[1] - top_r[1]) * t))
    pts = pr[::-1] + pf   # rear (bottom->top) then front (top->bottom): a closed outline
    return prof(pts, w, bev=bev)

def grip(u0, v0, w=.03, ang=0.0):
    """pistol grip with finger swells and a beavertail"""
    pts = [(u0 - .034, v0), (u0 + .022, v0), (u0 + .02, v0 - .012), (u0 + .012, v0 - .03), (u0 + .016, v0 - .045), (u0 + .008, v0 - .062),
           (u0 + .01, v0 - .078), (u0 + .002, v0 - .098), (u0 - .05, v0 - .106), (u0 - .056, v0 - .094), (u0 - .046, v0 - .05), (u0 - .044, v0 - .01)]
    prof(pts, w, bev=.006, seg=2)

def trigger(u, v):
    g('s'); box((.005, .026, .007), (0, v - .014, u), (-.25, 0, 0), bev=.0015)
    g('m'); prof([(u - .028, v - .004), (u + .036, v - .004), (u + .036, v - .036), (u - .03, v - .036), (u - .03, v - .031), (u + .03, v - .031), (u + .03, v - .009), (u - .028, v - .009)], .006, bev=.0012)

def irons(rear_u, front_u, sight, base_r, base_f, ears=True):
    """flip-up aperture rear sight and protected front post; sight = line height"""
    g('m')
    box((.024, .008, .014), (0, base_r + .004, rear_u), bev=.0015)
    box((.012, sight - base_r - .004, .006), (0, (base_r + sight) / 2 - .002, rear_u), bev=.001)
    ring(.0056, .0018, (0, sight, rear_u), seg=16, mseg=5)
    if ears:
        for s in (-1, 1): box((.0034, sight - base_r + .006, .008), (s * .0098, (sight + base_r) / 2 + .004, rear_u), bev=.001)
    box((.022, .007, .014), (0, base_f + .0035, front_u), bev=.0015)
    box((.0028, sight - base_f, .0038), (0, (sight + base_f) / 2, front_u), bev=.0006)
    for s in (-1, 1): box((.003, sight - base_f + .006, .008), (s * .0088, (sight + base_f) / 2 + .003, front_u), bev=.0008)

# ================================================================ HAVOC-4 assault rifle
def gun_ar():
    out = []
    g('m')
    prof([(-.05, 0), (.165, 0), (.165, .034), (.12, .04), (-.05, .04)], .03, bev=.0025)                      # lower receiver
    prof([(.064, .004), (.139, .004), (.137, -.04), (.141, -.048), (.066, -.048), (.068, -.04)], .037, bev=.003)  # flared magwell
    prof([(-.062, .04), (.2, .04), (.2, .078), (-.04, .079), (-.062, .07)], .032, bev=.0025)                 # upper receiver
    rail(-.05, .2, .078)
    box((.002, .016, .058), (-.0165, .06, .075), bev=.0006)                                                     # ejection port cover (right side after flip)
    box((.006, .012, .016), (-.019, .066, .02), bev=.0015)                                                       # brass deflector
    cyl(.0085, .0085, .02, (.017, .055, .02), (0, 0, PI / 2), seg=10)                                            # forward assist
    box((.008, .02, .012), (.016, .02, .12), bev=.0015)                                                          # mag release
    box((.004, .012, .028), (.017, .03, .14), bev=.001)                                                          # bolt catch
    trigger(.03, .0)
    cyl(.016, .016, .2, (0, .056, -.165), seg=14)                                                                 # buffer tube
    cyl(.019, .019, .012, (0, .056, -.062), seg=14)                                                               # castle nut
    box((.026, .02, .03), (0, .07, .5), bev=.003)                                                                 # gas block
    g('s')
    cyl(.0085, .0085, .19, (0, .058, .555), seg=12)                                                               # barrel
    cyl(.0122, .0122, .05, (0, .058, .64), seg=12, bev=.0015)                                                    # muzzle brake
    cyl(.0135, .0135, .008, (0, .058, .612), seg=12)
    g('p')
    hg = prof([(.2, .027), (.47, .027), (.482, .036), (.482, .08), (.47, .086), (.2, .086)], .052, bev=.006, seg=2)  # handguard
    cut(hg, [((.06, .013, .028), (0, .052, .26 + i * .045), (0, 0, 0)) for i in range(5)])                    # side slots
    cut(hg, [((.02, .02, .028), (0, .027, .27 + i * .05), (0, 0, 0)) for i in range(4)])                        # bottom slots
    rail(.2, .47, .086)
    prof([(-.12, .028), (-.305, .016), (-.322, .024), (-.326, .092), (-.31, .1), (-.16, .088), (-.12, .078)], .04, bev=.006, seg=2)  # stock
    box((.042, .016, .07), (0, .107, -.23), bev=.005, seg=2)                                                     # cheek riser
    box((.044, .088, .012), (0, .057, -.33), bev=.004)                                                           # butt pad
    box((.008, .02, .04), (.022, .05, -.2), bev=.002)                                                            # sling mount
    grip(0, .004)
    out += merge('ar')
    irons(-.02, .455, .113, .086, .094)
    out += part('ar_irons')
    g('p')                                                                                                        # mag, pivot (0,-.03,.1)
    mag_prof((.028, 0), (-.031, 0), (.05, -.17), (-.006, -.18), .006, .03, bev=.003)
    box((.036, .014, .066), (0, -.177, .024), (-.12, 0, 0), bev=.004, seg=2)                                     # floor plate
    for i in range(4): box((.032, .004, .006), (0, -.05 - i * .03, .036 + i * .004), (-.12, 0, 0), bev=.001)   # ribs
    g('s'); box((.02, .006, .04), (0, .002, -.004), bev=.001)                                                    # feed lips
    out += part('ar_mag')
    g('s')                                                                                                        # charging handle, pivot (0,.07,-.075)
    box((.012, .01, .03), (0, 0, 0), bev=.002); box((.05, .008, .012), (0, .002, -.012), bev=.002)
    out += part('ar_bolt')
    META['ar'] = {'sight': .113, 'rail': .086, 'optic': [.04, .02], 'muzzle': [.058, .665], 'mdev': .64, 'under': [.026, .36],
                  'laser': [.032, .056, .4], 'mag': [0, -.03, .1], 'bolt': [0, .07, -.075], 'eject': [.02, .06, .07]}
    return out

# ================================================================ WASP-9 SMG
def gun_smg():
    out = []
    g('p')
    prof([(-.07, -.004), (.2, -.004), (.21, .02), (.21, .072), (-.06, .078), (-.07, .06)], .046, bev=.006, seg=2)  # receiver
    prof([(.086, -.004), (.2, -.004), (.2, -.032), (.1, -.032)], .044, bev=.004)                                 # magwell / foregrip block
    for i in range(5): box((.048, .004, .005), (0, -.026 + i * .0, .11 + i * .018), bev=.001)                 # grip ridges
    grip(0, -.002)
    trigger(.03, -.006)
    g('m')
    rail(-.05, .17, .078, .02)
    sh = cyl(.019, .019, .09, (0, .04, .255), seg=16)                                                            # vented shroud
    cut(sh, [((.06, .008, .012), (0, .04, .23 + i * .022), (0, 0, 0)) for i in range(3)])
    for s in (-1, 1): cyl(.006, .006, .24, (s * .016, .064, -.17), seg=8)                                       # side-folding stock arms
    box((.04, .08, .012), (0, .04, -.29), bev=.004)                                                              # butt plate
    box((.03, .012, .03), (0, .066, -.285), bev=.003)
    box((.012, .014, .04), (.026, .068, -.03), bev=.003)                                                        # cocking tube cap
    box((.002, .018, .05), (-.0235, .05, .06), bev=.0006)                                                       # ejection port
    g('s')
    cyl(.009, .009, .05, (0, .04, .32), seg=12)                                                                  # barrel stub
    cyl(.012, .012, .022, (0, .04, .345), seg=12, bev=.0015)
    out += merge('smg')
    irons(-.03, .172, .094, .078, .078)
    out += part('smg_irons')
    g('m')                                                                                                        # mag, pivot (0,-.02,.07)
    prof([(-.022, 0), (.02, 0), (.03, -.18), (-.012, -.185)], .026, bev=.003)
    box((.03, .012, .046), (0, -.186, .009), bev=.003)
    out += part('smg_mag')
    g('s'); box((.008, .014, .02), (0, 0, 0), bev=.002); cyl(.006, .006, .02, (.012, 0, 0), (0, 0, PI / 2), seg=8)  # cocking handle, pivot (.026,.068,.02)
    out += part('smg_bolt')
    META['smg'] = {'sight': .094, 'rail': .078, 'optic': [.0, .0], 'muzzle': [.04, .356], 'mdev': .34, 'under': [-.03, .16],
                   'laser': [.03, .042, .17], 'mag': [0, -.02, .07], 'bolt': [.026, .068, .02], 'eject': [.025, .05, .06]}
    return out

# ================================================================ MAULER-60 LMG
def gun_lmg():
    out = []
    g('m')
    prof([(-.1, -.004), (.26, -.004), (.27, .03), (.26, .092), (-.08, .1), (-.1, .08)], .062, bev=.004)      # receiver
    for i in range(6): box((.064, .006, .012), (0, .02 + i * .0, -.07 + i * .05), bev=.001)                   # rivet ribs
    cyl(.0125, .0125, .36, (0, .05, .47), seg=12)                                                                # barrel
    fins = cyl(.019, .019, .12, (0, .05, .33), seg=14)                                                           # finned jacket
    cut(fins, [((.05, .05, .006), (0, .05, .285 + i * .018), (0, 0, 0)) for i in range(6)])
    box((.012, .07, .012), (0, .098, .59), bev=.002)                                                             # front sight tower
    for s in (-1, 1):                                                                                             # folded bipod
        cyl(.0045, .0045, .2, (s * .014, .028, .43), (PI / 2 - .08, 0, 0), seg=8)
        box((.012, .012, .02), (s * .014, .02, .53), bev=.002)
    prof([(.05, .094), (.07, .16), (.2, .16), (.22, .094), (.2, .094), (.19, .145), (.08, .145), (.07, .094)], .014, bev=.002)  # carry handle
    box((.03, .04, .02), (.034, .03, .02), bev=.004)                                                             # charging handle housing
    g('s')
    cyl(.017, .017, .05, (0, .05, .66), seg=14, bev=.002)                                                        # flash hider
    g('p')
    prof([(.27, .018), (.45, .024), (.45, .08), (.27, .09)], .058, bev=.006, seg=2)                              # handguard
    prof([(-.1, .02), (-.36, .0), (-.372, .006), (-.372, .1), (-.12, .096)], .05, bev=.008, seg=2)             # stock
    box((.054, .02, .02), (0, .075, -.35), bev=.004)
    grip(0, -.002)
    trigger(.03, -.004)
    out += merge('lmg')
    irons(-.01, .59, .135, .118, .122, ears=False)
    out += part('lmg_irons')
    g('p')                                                                                                        # box mag, pivot (0,-.004,.11)
    box((.1, .12, .13), (-.01, -.07, -.02), bev=.012, seg=2)
    box((.104, .012, .134), (-.01, -.12, -.02), bev=.004)
    box((.03, .04, .006), (-.06, -.06, -.02), bev=.003)                                                         # latch
    g('s')
    for i in range(5): cyl(.0045, .002, .026, (-.03 + i * .0, .005, -.06 + i * .02), (0, 0, PI / 2), seg=6)  # belt rounds
    out += part('lmg_mag')
    g('m')                                                                                                        # feed cover, pivot (0,.1,-.06), hinged at its rear
    prof([(0, 0), (.19, -.008), (.21, .004), (.2, .018), (.01, .02)], .058, bev=.003)
    rail(.01, .18, .018, .024)
    out += part('lmg_bolt')
    META['lmg'] = {'sight': .135, 'rail': .126, 'optic': [.09, .08], 'muzzle': [.05, .69], 'mdev': .685, 'under': [.018, .36],
                   'laser': [.036, .05, .38], 'mag': [0, -.004, .11], 'bolt': [0, .1, -.06], 'eject': [.03, .06, .04]}
    return out

# ================================================================ LONGBOW .338 sniper
def gun_sniper():
    out = []
    g('m')
    cyl(.022, .022, .22, (0, .066, .05), seg=16)                                                                 # round action
    cyl(.0125, .011, .52, (0, .06, .69), seg=14)                                                                 # heavy barrel
    fl = cyl(.0135, .0125, .3, (0, .06, .6), seg=14)                                                             # fluting
    cut(fl, [((.004, .03, .26), (math.cos(a) * .014, .06 + math.sin(a) * .014, .6), (0, 0, a)) for a in (0, PI / 3, 2 * PI / 3, PI, 4 * PI / 3, 5 * PI / 3)])
    cyl(.019, .019, .07, (0, .06, .97), seg=14, bev=.002)                                                        # muzzle brake
    rail(-.05, .22, .086, .022)
    for z in (-.01, .15): box((.03, .03, .016), (0, .101, z), bev=.004)                                          # scope rings
    for z in (-.01, .15): ring(.0195, .004, (0, .13, z), seg=20)
    cyl(.018, .018, .3, (0, .13, .06), seg=20)                                                                   # scope tube
    cyl(.018, .029, .06, (0, .13, .23), seg=20); cyl(.029, .029, .05, (0, .13, .285), seg=20)                  # objective bell
    cyl(.018, .023, .04, (0, .13, -.105), seg=20); cyl(.023, .023, .05, (0, .13, -.15), seg=20)                # eyepiece
    cyl(.012, .012, .03, (0, .153, .07), (0, 0, 0), seg=14); cyl(.012, .012, .03, (.025, .13, .07), (0, 0, PI / 2), seg=14)  # turrets
    box((.034, .05, .08), (0, -.03, .07), bev=.005)                                                              # mag well
    g('p')
    prof([(-.08, -.012), (.43, -.012), (.44, .012), (.43, .05), (-.06, .052)], .054, bev=.008, seg=2)          # chassis fore-end
    prof([(-.08, .0), (-.24, -.004), (-.24, .02), (-.2, .03), (-.13, .03), (-.1, .06)], .03, bev=.004)         # skeleton stock spine
    prof([(-.24, -.022), (-.44, -.026), (-.448, .096), (-.4, .1), (-.24, .098), (-.24, .07), (-.4, .072), (-.41, .0), (-.24, .004)], .042, bev=.006, seg=2)  # stock frame
    box((.044, .02, .14), (0, .108, -.33), bev=.006, seg=2)                                                      # cheek rest
    box((.046, .13, .014), (0, .036, -.45), bev=.005)                                                            # butt pad
    grip(0, -.006, .032)
    for s in (-1, 1): cyl(.005, .005, .24, (s * .014, -.01, .33), (PI / 2 + .08, 0, 0), seg=8)               # folded bipod legs
    trigger(.03, -.01)
    out += merge('sniper')
    g('m')                                                                                                        # mag, pivot (0,-.06,.07)
    box((.03, .06, .07), (0, -.02, 0), bev=.004)
    out += part('sniper_mag')
    g('s')                                                                                                        # bolt handle, pivot = bore (0,.066,.0)
    cyl(.005, .005, .05, (.026, .0, .0), (0, 0, PI / 2), seg=8)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=.011, segments=12, ring_count=8)
    ob = bpy.context.active_object
    for p in ob.data.polygons: p.use_smooth = True
    finish(ob, M((.052, 0, 0)))
    cyl(.016, .016, .06, (0, 0, -.06), seg=12)                                                                    # bolt body (shows when drawn back)
    out += part('sniper_bolt')
    META['sniper'] = {'sight': .13, 'rail': .094, 'optic': [.04, .04], 'muzzle': [.06, 1.01], 'mdev': 1.0, 'under': [-.012, .34],
                      'laser': [.034, .02, .3], 'mag': [0, -.06, .07], 'bolt': [0, .066, .0], 'eject': [.03, .07, .05], 'scope': 1}
    return out

# ================================================================ BREACHER-12 shotgun
def gun_shotgun():
    out = []
    g('m')
    prof([(-.05, 0), (.17, 0), (.175, .03), (.17, .072), (-.04, .074), (-.05, .06)], .046, bev=.004)          # receiver
    box((.002, .02, .06), (-.0235, .05, .08), bev=.0006)                                                        # ejection port
    cyl(.0135, .0135, .42, (0, .022, .38), seg=14)                                                                # magazine tube
    cyl(.016, .016, .02, (0, .022, .6), seg=14, bev=.002)                                                        # tube cap
    box((.03, .04, .02), (0, .04, .56), bev=.004)                                                                # barrel clamp
    rail(-.03, .16, .074, .02)
    trigger(.03, .004)
    g('s')
    cyl(.0145, .0145, .5, (0, .056, .42), seg=16)                                                                 # barrel
    cyl(.0165, .0165, .02, (0, .056, .665), seg=16, bev=.002)
    g('p')
    prof([(-.05, .01), (-.37, -.035), (-.382, -.03), (-.382, .062), (-.36, .068), (-.05, .07)], .042, bev=.007, seg=2)  # stock
    box((.044, .1, .014), (0, .015, -.385), (.13, 0, 0), bev=.005)
    grip(0, .004)
    out += merge('shotgun')
    irons(.08, .645, .082, .074, .062)
    out += part('shotgun_irons')
    g('p')                                                                                                        # pump, pivot (0,.02,.3)
    pm = box((.05, .046, .17), (0, 0, 0), bev=.012, seg=2)
    cut(pm, [((.06, .005, .006), (0, -.022, -.06 + i * .024), (0, 0, 0)) for i in range(6)])
    for s in (-1, 1): box((.004, .03, .15), (s * .025, .0, 0), bev=.001)
    out += part('shotgun_pump')
    g('p'); cyl(.0098, .0098, .05, (0, 0, .005), seg=12)                                                          # 12-gauge shell along z, base at origin
    g('s'); cyl(.0108, .0108, .014, (0, 0, -.008), seg=12)
    out += merge('shell')
    META['shotgun'] = {'sight': .082, 'rail': .082, 'optic': [.03, .03], 'muzzle': [.056, .675], 'mdev': .675, 'under': [-.01, .3],
                       'laser': [.03, .05, .5], 'pump': [0, .02, .3], 'eject': [.03, .05, .05]}
    return out

# ================================================================ P-11 pistol
def gun_pistol():
    out = []
    g('p')
    prof([(-.025, 0), (.15, 0), (.15, .034), (-.025, .034)], .026, bev=.004)                                    # frame
    box((.02, .006, .07), (0, -.003, .095), bev=.0012)                                                           # accessory rail (under)
    prof([(-.036, .004), (.018, .004), (.006, -.03), (.002, -.06), (-.004, -.098), (-.058, -.094), (-.06, -.08), (-.044, -.03), (-.046, -.004)], .03, bev=.005, seg=2)  # grip
    prof([(.0, 0), (.07, 0), (.07, -.006), (.05, -.03), (.0, -.03), (.0, -.024), (.044, -.024), (.06, -.006), (.0, -.006)], .016, bev=.002)  # trigger guard
    g('s'); box((.005, .022, .007), (0, -.012, .025), (-.2, 0, 0), bev=.0015)
    g('m'); box((.008, .012, .02), (.015, .02, .03), bev=.002)                                                  # slide stop
    out += merge('pistol')
    g('m')                                                                                                        # slide, pivot (0,0,0)
    sl = prof([(-.03, .034), (.15, .034), (.152, .06), (.145, .066), (-.022, .068), (-.03, .06)], .028, bev=.003)
    cut(sl, [((.04, .022, .0028), (0, .05, -.02 + i * .0065), (0, 0, 0)) for i in range(5)])                    # rear serrations
    cut(sl, [((.006, .02, .04), (-.014, .056, .08), (0, 0, 0))])                                                 # ejection port
    box((.0035, .012, .005), (0, .072, .14), bev=.0008)                                                          # front sight
    for s in (-1, 1): box((.006, .012, .007), (s * .0065, .0725, -.016), bev=.0008)                             # rear sight
    g('s'); cyl(.0062, .0062, .006, (0, .05, .152), seg=12)                                                       # muzzle
    out += part('pistol_bolt')
    g('p')                                                                                                        # mag, pivot (0,-.1,-.02)
    box((.024, .02, .04), (0, 0, 0), (.25, 0, 0), bev=.004)
    out += part('pistol_mag')
    META['pistol'] = {'sight': .0785, 'rail': -.006, 'muzzle': [.05, .16], 'mdev': .155, 'laser': [0, .012, .09], 'mag': [0, -.1, -.02],
                      'bolt': [0, 0, 0], 'eject': [.02, .06, .03]}
    return out

# ================================================================ attachments (base on the rail at the origin, +z forward)
def attachments():
    out = []
    g('m')                                                                                                        # red dot: open tube on a low mount
    box((.024, .014, .046), (0, .007, 0), bev=.003)
    cyl(.019, .019, .052, (0, .031, 0), seg=24, open_=True, thick=.0025)
    ring(.0195, .0026, (0, .031, .026), seg=24); ring(.0195, .0026, (0, .031, -.026), seg=24)
    box((.012, .01, .016), (0, .053, 0), bev=.003); box((.01, .012, .012), (.022, .031, 0), bev=.003)
    out += part('reddot'); META['reddot'] = {'sight': .031, 'lens': [.019, .016, .03]}
    g('m')                                                                                                        # holographic: hooded window
    box((.03, .012, .07), (0, .006, 0), bev=.003)
    for s in (-1, 1): box((.005, .038, .05), (s * .0175, .03, .006), bev=.0015)
    box((.04, .005, .056), (0, .051, .006), bev=.0015)
    box((.036, .008, .008), (0, .013, .03), bev=.0015)
    for s in (-1, 1): box((.012, .01, .02), (s * .012, .017, -.026), bev=.002)
    out += part('holo'); META['holo'] = {'sight': .032, 'lens': [.03, .032, .026]}
    g('m')                                                                                                        # 3x combat scope
    box((.026, .016, .07), (0, .008, 0), bev=.003)
    cyl(.0165, .0165, .1, (0, .038, 0), seg=20)
    cyl(.0165, .022, .034, (0, .038, .064), seg=20, open_=True, thick=.002)
    cyl(.0175, .0175, .03, (0, .038, -.064), seg=20, open_=True, thick=.002)
    box((.007, .006, .07), (0, .058, 0), bev=.002)
    box((.012, .012, .02), (.019, .038, 0), bev=.003); box((.014, .014, .014), (0, .058, 0), bev=.003)
    out += part('acog'); META['acog'] = {'sight': .038, 'lens': [.019, .08, .0155, -.079]}
    g('m')                                                                                                        # suppressor (rear at origin)
    cyl(.019, .019, .17, (0, 0, .085), seg=20)
    cyl(.0205, .0205, .012, (0, 0, .006), seg=20, bev=.0015)
    cyl(.02, .02, .008, (0, 0, .166), seg=20, bev=.0015)
    for i in range(3): ring(.0192, .0012, (0, 0, .04 + i * .045), seg=20, mseg=4)
    g('s'); cyl(.006, .006, .002, (0, 0, .171), seg=12)
    out += part('supp'); META['supp'] = {'len': .17, 'r': .019}
    g('s')                                                                                                        # compensator
    cp = cyl(.0155, .0155, .06, (0, 0, .03), seg=16, bev=.0015)
    cut(cp, [((.006, .05, .008), (0, .0, .012 + i * .014), (0, 0, 0)) for i in range(3)])
    cut(cp, [((.05, .006, .008), (0, .012, .012 + i * .014), (0, 0, 0)) for i in range(3)])
    out += part('comp'); META['comp'] = {'len': .06}
    g('p')                                                                                                        # vertical grip (top at origin)
    box((.024, .012, .04), (0, -.004, 0), bev=.004)
    cyl(.013, .015, .085, (0, -.048, 0), (.12, 0, 0), seg=14, bev=.002)
    for i in range(4): ring(.0145, .0016, (0, -.03 - i * .016, .0), (PI / 2, 0, 0), seg=14, mseg=4)
    out += part('vgrip')
    g('p')                                                                                                        # angled grip
    prof([(-.035, 0), (.03, 0), (.05, -.032), (.035, -.036), (-.012, -.012)], .024, bev=.004, seg=2)
    box((.024, .01, .07), (0, .002, .005), bev=.003)
    out += part('agrip')
    g('m')                                                                                                        # tac laser (side box, emitter forward)
    box((.02, .024, .052), (0, 0, 0), bev=.004, seg=2)
    box((.008, .012, .02), (-.01, 0, -.012), bev=.002)
    cyl(.0055, .0055, .006, (0, .004, .028), seg=12)
    box((.006, .004, .01), (0, .014, -.01), bev=.001)
    out += part('laser'); META['laser'] = {'tip': [0, .004, .031]}
    return out

def tris(ob): return sum(len(p.vertices) - 2 for p in ob.data.polygons)

def bake(ob, samples=20):
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = samples
    if not sc.world: sc.world = bpy.data.worlds.new('w')
    sc.world.light_settings.distance = .03
    me = ob.data
    if 'ao' not in me.color_attributes: me.color_attributes.new('ao', 'FLOAT_COLOR', 'POINT')
    me.color_attributes.active_color = me.color_attributes['ao']
    if not me.materials: me.materials.append(bpy.data.materials.new('m_' + ob.name))
    bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); bpy.context.view_layer.objects.active = ob
    bpy.ops.object.bake(type='AO', target='VERTEX_COLORS')

def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    items = gun_ar() + gun_smg() + gun_lmg() + gun_sniper() + gun_shotgun() + gun_pistol() + attachments()
    total = 0
    for ob in items:
        modifier(ob, 'EDGE_SPLIT', split_angle=math.radians(38))
        ob.hide_render = True
        total += tris(ob)
    print('parts', len(items), 'tris', total)
    for ob in items:
        ob.hide_render = False; bake(ob); ob.hide_render = True
    kit = {o.name: K.pack(o) for o in items}
    kit['meta'] = META
    js = ('// Generated by tools/blender/gunkit.py in Blender ' + bpy.app.version_string + '. Do not edit by hand.\n'
          '// First-person small arms (carbine, SMG, LMG, bolt sniper, pump shotgun, pistol) split into material groups and moving\n'
          '// parts, plus optics, muzzle devices, grips and a laser, with baked ambient occlusion. Metres, +z = muzzle, grip at the origin.\n'
          'export const GUNS=' + json.dumps(kit, separators=(',', ':')) + ';\n')
    with open(os.path.join(K.ROOT, 'js', 'chars3d', 'guns.js'), 'w') as f: f.write(js)
    print('guns.js', len(js) // 1024, 'KB')

if __name__ == '__main__':
    main()
