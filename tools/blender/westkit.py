# Pixel Arcade western kit, built in Blender (bpy 5.x):  python3 tools/blender/westkit.py  -> js/chars3d/west.js
# The riders, outlaws and townsfolk of DUSTWATER (west/) and their horses, sculpted as rigid parts with the pivot at the joint.
#
# RIDERS  hips (pelvis, gunbelt with cartridge loops, buckle, holster) · thigh (plain or with leather chaps) · shin (riding boot
#         with spur, or a town shoe) · torso (shirt, vest or waistcoat, bandana) · duster (upper coat over the torso) · poncho ·
#         coat tail and dress skirt (hang from the hips) · upper arm · forearm with cuff and gloved hand · hats (cattleman,
#         flat-crowned gambler, wide vaquero, bowler) · bandana mask · moustache · tin star. Left limbs only: the game mirrors.
#         The proportions match the joint layout in west/rig.js (hips .95 m, thigh .44, shin .49, shoulders .43 over the spine).
# HORSE   body (barrel, withers, quarters, chest) · neck with mane · head (skull, cheeks, ears, eyes, forelock, bridle) · jaw
#         (hinged) · forearm / gaskin · cannon with knee or hock · pastern with hoof · tail · tack (blanket, saddle, horn,
#         fenders, stirrups, cinch, breast collar, saddlebags, bedroll). The saddle and blanket are shells taken off the body.
# Organic masses are unions of ellipsoids along a path fused by a voxel Remesh and relaxed by Smooth; cloth shells are offset
# copies of the body underneath, opened where the garment is open and given thickness by Solidify; gear stays separate so colour
# borders are crisp. Each vertex carries a palette slot, and ambient occlusion is baked in Cycles into vertex colours.
# Authoring axes: x = the figure's left, y = up, z = forward (three.js axes). Blender sees (x, -z, y).
import bpy, bmesh, sys, os, math, json
from mathutils import Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import charkit as K
import brawlkit as BK
from brawlkit import sph, cyl, box, torus, lathe, fuse, cut, joinall, dec, deform, fin, prism, star, apply_mods, fix_normals, tri_count, B, A

PI = math.pi
# rider palette slots
SKIN, HAT, BAND, SHIRT, VEST, COAT, PANTS, BOOT, BELT, KERCH, BRASS, METAL, GLOVE, HAIR, SOLE, CHAPS, STRIPE, DRESS, SLEEVE, CUFF = range(20)
# horse palette slots
H_COAT, H_MANE, H_LEG, H_SOCK, H_HOOF, H_EYE, H_BLAZE, H_LEATH, H_LEATH2, H_BLANK, H_BLANK2, H_METAL, H_ROLL, H_MUZZ, H_BELLY = range(15)
PARTS = BK.PARTS

def part(name, pieces):
    return BK.part(name, pieces)

def retag(ob, fn):
    """re-assign palette slots by position: fn(authoring point, slot) -> slot."""
    at = ob.data.attributes['slot']
    for v, d in zip(ob.data.vertices, at.data):
        d.value = fn(A(v.co), d.value)
    return ob

def lerp3(a, b, t): return tuple(a[i] + (b[i] - a[i]) * t for i in range(3))

def path(pts, rad, sub=3, seg=14, rings=9):
    """ellipsoids strung along a path (authoring points, radii (rx, ry, rz) or r), to be fused into one mass."""
    obs = []
    for i in range(len(pts) - 1):
        for k in range(sub):
            t = k / sub
            r = lerp3(BK.v3(rad[i]), BK.v3(rad[i + 1]), t)
            obs.append(sph(lerp3(pts[i], pts[i + 1], t), r, seg=seg, rings=rings))
    obs.append(sph(pts[-1], BK.v3(rad[-1]), seg=seg, rings=rings))
    return obs

def sheet(rows, thick=.012, closed=False, name='sheet'):
    """a cloth sheet through rows of authoring points (every row the same length), solidified."""
    bm = bmesh.new()
    vs = [[bm.verts.new(B(p)) for p in row] for row in rows]
    n = len(rows[0])
    for a, b in zip(vs, vs[1:]):
        for i in range(n if closed else n - 1):
            j = (i + 1) % n
            bm.faces.new((a[i], a[j], b[j], b[i]))
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob)
    if thick:
        so = ob.modifiers.new('so', 'SOLIDIFY'); so.thickness = thick; so.offset = 0
        apply_mods(ob)
    fix_normals(ob)
    for p in ob.data.polygons: p.use_smooth = True
    return ob

def ring(c, rx, rz, a0=0.0, a1=2 * PI, n=24, f=None):
    """points on an ellipse in the xz plane at height c[1] from angle a0 to a1 (0 = +x, PI/2 = +z, the front)."""
    out = []
    for i in range(n):
        a = a0 + (a1 - a0) * i / (n - 1 if a1 - a0 < 2 * PI - 1e-6 else n)
        p = (c[0] + math.cos(a) * rx, c[1], c[2] + math.sin(a) * rz)
        out.append(f(p, a) if f else p)
    return out

def shell(src, off, keep, thick=.012, name='shell'):
    """a garment: a copy of the body pushed out along its normals by off, cut to the faces keep(authoring centroid) accepts."""
    o = K.copy_obj(src, name)
    bm = bmesh.new(); bm.from_mesh(o.data); bm.normal_update()
    for v in bm.verts: v.co += v.normal * off
    dead = [f for f in bm.faces if not keep(A(f.calc_center_median()))]
    bmesh.ops.delete(bm, geom=dead, context='FACES')
    bm.to_mesh(o.data); bm.free()
    if 'slot' in o.data.attributes: o.data.attributes.remove(o.data.attributes['slot'])
    if thick:
        so = o.modifiers.new('so', 'SOLIDIFY'); so.thickness = thick; so.offset = 1
        apply_mods(o)
    for p in o.data.polygons: p.use_smooth = True
    return o

def wrap(src, rows, off, thick=.012, closed=False, name='wrap'):
    """a sheet laid on the surface of src: each row is a list of (outside point, inside point) rays; the sheet sits off above
    where each ray meets the surface, so its edges are exactly where the rows say."""
    t = K.bvh_of(src)
    out = []
    for row in rows:
        r = []
        for o, c in row:
            d = (Vector(c) - Vector(o)).normalized()
            hit = t.ray_cast(B(o), B(d), 20)
            r.append(tuple(A(hit[0]) - d * off) if hit[0] is not None else tuple(c))
        out.append(r)
    return sheet(out, thick, closed, name)

def zrow(z, a0, a1, n, cy=0.0, R=1.5):
    """rays toward the trunk axis at depth z, from angle a0 to a1 (0 = the left side, PI/2 = straight up)."""
    return [((math.cos(a) * R, cy + math.sin(a) * R, z), (0, cy, z)) for a in [a0 + (a1 - a0) * i / (n - 1) for i in range(n)]]

def yrow(y, gap, n, R=1.0):
    """rays toward the torso axis at height y, all the way round except a front opening of half-angle gap."""
    a0, a1 = PI / 2 + gap, PI / 2 + 2 * PI - gap
    return [((math.cos(a) * R, y, math.sin(a) * R), (0, y, 0)) for a in [a0 + (a1 - a0) * i / (n - 1) for i in range(n)]]

def smooth(a, b, x):
    t = max(0.0, min(1.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)

# ================================================================ RIDERS
def r_hips():
    pel = fuse([sph((0, .0, .0), (.176, .14, .118)), sph((0, -.07, -.025), (.165, .1, .125)), sph((0, -.08, -.01), (.12, .06, .09)),
                sph((.1, -.1, 0), (.088, .075, .09)), sph((-.1, -.1, 0), (.088, .075, .09))], .014, 4, 520)
    belt = lathe([(.188, -.002), (.2, .0), (.2, .072), (.188, .074)], loop=True, seg=30)
    deform(belt, lambda p: Vector((p.x, p.y - .018 * max(0, -p.x) / .2, p.z * .69)))
    loops = []
    for i in range(11):
        a = PI * .62 + i * .155
        loops.append(box((math.cos(a) * .202, .036, math.sin(a) * .14), (.019, .04, .014), rot=(0, -a + PI / 2, 0)))
    for i in range(11):
        a = PI * .62 + i * .155
        loops.append(cyl((math.cos(a) * .207, .055, math.sin(a) * .143), (math.cos(a) * .207, .074, math.sin(a) * .143), .006, .003, seg=6))
    buckle = box((0, .036, .14), (.07, .056, .016), bevel=.004)
    tongue = box((0, .036, .15), (.05, .036, .006))
    holster = fuse([cyl((-.214, .0, .055), (-.222, -.25, .065), .04, .03, seg=12), box((-.214, -.03, .056), (.035, .09, .07))], .01, 2, 260)
    flap = box((-.212, .02, .056), (.05, .06, .085), bevel=.01)
    tie = cyl((-.222, -.22, .07), (-.12, -.25, .09), .006, seg=6)
    return part('rHips', [(PANTS, pel), (BELT, belt, 300), (BRASS, joinall(loops), 300), (BRASS, buckle), (METAL, tongue), (BELT, holster), (BELT, flap), (BELT, tie)])

def r_thigh(chaps=False):
    th = fuse(path([(0, .07, .005), (0, -.12, .012), (0, -.3, .006), (0, -.45, 0)], [(.094, .09, .1), (.093, .09, .1), (.08, .08, .086), (.066, .06, .072)]), .012, 5, 340)
    pieces = [(PANTS, th)]
    if chaps:
        ch = shell(th, .012, lambda p: p.z > -.035 or p.x > .045, thick=.008, name='chaps')
        fr = []
        for i in range(10):
            y = .02 - i * .045
            fr.append(box((.1, y, -.01), (.03, .02, .006), rot=(0, 0, -.3)))
        pieces += [(CHAPS, ch, 300), (CHAPS, joinall(fr))]
        cb = lathe([(.1, .03), (.104, .03), (.104, .07), (.1, .07)], loop=True, seg=20)
        pieces.append((BELT, cb))
    return part('rThighChaps' if chaps else 'rThigh', pieces)

def r_shin(kind='boot'):
    leg = fuse(path([(0, .03, 0), (0, -.14, .008), (0, -.3, .004)], [(.068, .06, .072), (.064, .07, .07), (.058, .06, .062)]), .011, 4, 200)
    if kind == 'boot':
        shaft = lathe([(.0, -.2), (.069, -.2), (.072, -.3), (.07, -.395), (.066, -.43), (0, -.43)], seg=20)
        top = lathe([(.074, -.15), (.079, -.15), (.079, -.19), (.071, -.2), (.07, -.2)], seg=20, loop=True)
        deform(top, lambda p: Vector((p.x, p.y + .03 * max(0, p.z) / .08, p.z)))
        pulls = [box((s * .072, -.16, 0), (.012, .05, .025)) for s in (1, -1)]
        foot = fuse([sph((0, -.445, .02), (.058, .046, .115)), sph((0, -.45, .1), (.05, .036, .07)), sph((0, -.44, -.055), (.056, .05, .06)), cyl((0, -.36, 0), (0, -.45, 0), .062, .06)], .01, 3, 260)
        deform(foot, lambda p: Vector((p.x, max(p.y, -.482), p.z)))
        heel = box((0, -.482, -.06), (.066, .03, .07), bevel=.006)
        sole = box((0, -.488, .04), (.1, .012, .24), bevel=.005)
        deform(sole, lambda p: Vector((p.x * (1 - max(0, p.z - .1) * 2.5), p.y + max(0, p.z - .12) * .15, p.z)))
        spur = torus((0, -.458, -.09), .062, .007, rot=(0, 0, 0), s=(1, 1, .9), seg=16, rseg=5)
        cut(spur, (0, 0, -.06), (0, 0, 1), fill=False)
        rowel = star(6, .007, .026, .006, c=(0, -.46, -.165), rot=(0, PI / 2, 0))
        shank = cyl((0, -.46, -.15), (0, -.46, -.165), .005, seg=6)
        return part('rShinBoot', [(PANTS, leg), (BOOT, shaft, 220), (BOOT, top), (BOOT, joinall(pulls)), (BOOT, foot), (SOLE, heel), (SOLE, sole), (METAL, spur), (METAL, rowel), (METAL, shank)])
    # town shoe: trousers to the ankle and a low laced shoe
    cuffs = fuse(path([(0, -.3, .004), (0, -.42, 0)], [(.058, .06, .062), (.064, .04, .068)]), .011, 3, 140)
    foot = fuse([sph((0, -.455, .03), (.052, .04, .11)), sph((0, -.45, -.04), (.05, .045, .06))], .01, 3, 200)
    deform(foot, lambda p: Vector((p.x, max(p.y, -.482), p.z)))
    sole = box((0, -.486, .03), (.094, .012, .22), bevel=.005)
    return part('rShinShoe', [(PANTS, leg), (PANTS, cuffs), (BOOT, foot), (SOLE, sole)])

TORSO_PATH = ([(0, -.06, 0), (0, .1, .004), (0, .26, .012), (0, .37, .006), (0, .45, -.01)],
              [(.168, .07, .11), (.174, .1, .116), (.2, .1, .128), (.214, .08, .122), (.17, .05, .1)])

def torso_core():
    pts, rad = TORSO_PATH
    obs = path(pts, rad, sub=3)
    obs += [sph((s * .16, .405, -.005), (.08, .062, .08)) for s in (1, -1)]
    obs += [sph((s * .085, .3, .06), (.09, .08, .07)) for s in (1, -1)]
    obs.append(cyl((0, .4, -.005), (0, .55, .01), .066, .058, seg=14))
    return fuse(obs, .013, 5, 900)

def r_torso(kind):
    """kind: 'vest' (shirt, open vest, bandana), 'waist' (shirt, buttoned waistcoat, string tie), 'blouse' (high collar),
    'shirt' (shirt, bandana) — the duster and poncho are separate overlays."""
    t = torso_core()
    neck = cyl((0, .45, .0), (0, .6, .008), .056, .052, seg=14)
    pieces = [(SHIRT, t), (SKIN, neck)]
    col = sheet([ring((0, y, .005), .074 + (y - .5) * .15, .07 + (y - .5) * .15, PI / 2 + .45, PI / 2 + 2 * PI - .45, 18) for y in (.5, .535, .555)], .008)
    pieces.append((SHIRT, col))
    buttons = [sph((0, .06 + i * .085, .128 + .01 * (i > 2)), (.008, .008, .005), seg=6, rings=4) for i in range(4)]
    if kind == 'vest':
        v = wrap(t, [yrow(y, .2 + max(0, y - .12) * 1.25, 30) for y in [-.05 + i * .04 for i in range(12)]], .01, .01, name='vest')
        pockets = [box((s * .1, .15, .135), (.06, .008, .01)) for s in (1, -1)]
        vb = [sph((.038, .05 + i * .08, .14), (.007, .007, .005), seg=6, rings=4) for i in range(4)]
        pieces += [(VEST, v, 700), (VEST, joinall(pockets)), (BRASS, joinall(vb)), (SHIRT, joinall(buttons))]
    elif kind == 'waist':
        v = wrap(t, [yrow(y, .05 + max(0, y - .24) * 2.4, 30) for y in [-.06 + i * .04 for i in range(12)]], .01, .01, name='waist')
        vb = [sph((0, .05 + i * .065, .142), (.008, .008, .005), seg=6, rings=4) for i in range(4)]
        chain = cyl((.0, .12, .143), (.1, .1, .135), .004, seg=5)
        tie = joinall([box((0, .53, .075), (.05, .02, .012)), box((0, .48, .08), (.014, .07, .008), rot=(.2, 0, 0))])
        pieces += [(VEST, v, 700), (BRASS, joinall(vb)), (BRASS, chain), (KERCH, tie)]
    elif kind == 'blouse':
        hc = lathe([(.06, .5), (.066, .5), (.062, .6), (.056, .6)], loop=True, seg=18)
        ruffle = joinall([box((0, .2 + i * .1, .125 + .01 * (i % 2)), (.06, .012, .015)) for i in range(3)])
        pieces += [(SHIRT, hc), (STRIPE, ruffle), (BRASS, joinall(buttons))]
    else:
        pieces += [(SHIRT, joinall(buttons))]
    if kind in ('vest', 'shirt'):
        knot = sheet([ring((0, y, .005), .082 - (y - .5) * .1, .078 - (y - .5) * .1, 0, 2 * PI, 20) for y in (.47, .5, .53)], .008, closed=True)
        tri = prism([(-.09, 0), (.09, 0), (0, -.15)], .012, c=(0, .5, .075), rot=(-.32, 0, 0))
        pieces += [(KERCH, knot), (KERCH, tri)]
    return part({'vest': 'rTorsoVest', 'waist': 'rTorsoWaist', 'blouse': 'rTorsoBlouse', 'shirt': 'rTorsoShirt'}[kind], pieces)

def r_duster(cape=False):
    """the upper half of a long coat over the torso, open at the front, with lapels, collar (and a shoulder cape)."""
    t = torso_core()
    c = shell(t, .028, lambda p: p.y < .5 and not (p.z > .03 and abs(p.x) < .035 + max(0, .46 - p.y) * .16) and not (abs(p.x) > .19 and p.y > .28 and p.y < .4), .014, 'duster')
    pieces = [(COAT, c, 900)]
    for s in (1, -1):
        lap = prism([(0, 0), (.07, .05), (.06, -.22), (.0, -.25)], .01, c=(s * .045, .44, .14), rot=(-.25, s * .55, 0), s=(s, 1, 1))
        pieces.append((CUFF, lap))
    collar = sheet([ring((0, y, -.005), .09 + (y - .47) * .5, .085 + (y - .47) * .4, PI / 2 + .55, PI / 2 + 2 * PI - .55, 18) for y in (.47, .52, .58)], .012)
    pieces.append((COAT, collar))
    if cape:
        cp = sheet([ring((0, .52 - k * .06, -.01), .12 + k * .052, .1 + k * .036, PI / 2 + .42, PI / 2 + 2 * PI - .42, 26,
                         f=lambda p, a: (p[0], p[1] - .02 * abs(math.cos(a)), p[2])) for k in range(5)], .012)
        pieces.append((COAT, cp, 600))
    return part('rDusterCape' if cape else 'rDuster', pieces)

def r_tail(kind):
    """hangs from the hips pivot: the duster's skirt (split at the back, open at the front) or a dress skirt."""
    rows = []
    if kind == 'coat':
        for k in range(8):
            y = .02 - k * .09; f = k / 7
            rx, rz = .215 + f * .1, .15 + f * .08
            rows.append(ring((0, y, -.01), rx, rz, PI / 2 + .24 + f * .18, PI / 2 + 2 * PI - .24 - f * .18, 34,
                             f=lambda p, a, f=f: (p[0], p[1] + .02 * math.sin(a * 5) * f, p[2])))
        sk = sheet(rows, .014)
        vent = box((0, -.5, -.24), (.012, .3, .012))
        return part('rCoatTail', [(COAT, sk, 1100), (COAT, vent)])
    for k in range(9):
        y = .06 - k * .1; f = k / 8
        rows.append(ring((0, y, 0), .2 + f * .22, .15 + f * .2, 0, 2 * PI, 36,
                         f=lambda p, a, f=f: (p[0], p[1] + .025 * math.sin(a * 7) * f * f, p[2])))
    sk = sheet(rows, .012, closed=True)
    hem = sheet([ring((0, -.74 + d, 0), .42 + .004, .35 + .004, 0, 2 * PI, 36) for d in (0, .05)], .01, closed=True)
    deform(hem, lambda p: Vector((p.x, p.y + .025 * math.sin(math.atan2(p.z, p.x) * 7), p.z)))
    sash = sheet([ring((0, y, 0), .205, .155, 0, 2 * PI, 30) for y in (.06, .1)], .01, closed=True)
    return part('rSkirt', [(DRESS, sk, 1200), (STRIPE, hem), (STRIPE, sash)])

def r_poncho():
    rows = []
    for k, (y, rx, rz) in enumerate([(.6, .085, .08), (.55, .2, .15), (.49, .3, .19), (.38, .34, .22), (.2, .36, .235), (.0, .372, .245)]):
        rows.append(ring((0, y, 0), rx, rz, 0, 2 * PI, 34))
    po = sheet(rows, .014, closed=True)
    retag_y = lambda p, s: STRIPE if (.08 < p.y < .13 or .28 < p.y < .32 or .5 < p.y < .53) else s
    fr = [box((math.cos(i / 32 * 2 * PI) * .372, -.035, math.sin(i / 32 * 2 * PI) * .246), (.022, .07, .008), rot=(0, -i / 32 * 2 * PI + PI / 2, 0)) for i in range(32)]
    o = part('rPoncho', [(COAT, po, 900), (STRIPE, joinall(fr))])
    retag(o, lambda p, s: retag_y(p, s) if s == COAT else s)
    return o

def r_arm():
    ua = fuse(path([(0, .0, 0), (0, -.1, .005), (0, -.21, 0), (0, -.31, 0)], [(.066, .06, .07), (.064, .07, .068), (.057, .06, .06), (.052, .04, .055)]), .011, 4, 260)
    part('rUArm', [(SLEEVE, ua)])
    fa = fuse(path([(0, .03, 0), (0, -.1, .006), (0, -.22, 0)], [(.058, .05, .06), (.056, .06, .058), (.045, .04, .046)]), .01, 4, 200)
    cuff = lathe([(.05, -.19), (.058, -.19), (.058, -.245), (.05, -.245)], loop=True, seg=18)
    wrist = cyl((0, -.22, 0), (0, -.27, 0), .033, .036, seg=12)
    palm = fuse([sph((0, -.3, .0), (.024, .05, .042)), sph((.0, -.275, .0), (.03, .03, .038))], .008, 3, 160)
    fingers = []
    for i, z in enumerate((.03, .01, -.01, -.03)):
        L = .07 - abs(i - 1.5) * .008
        fingers.append(cyl((-.004, -.335, z), (-.03, -.335 - L * .7, z), .011, .009, seg=8))
        fingers.append(cyl((-.03, -.335 - L * .7, z), (-.042, -.31 - L * .7, z), .009, .008, seg=8))
    thumb = joinall([cyl((-.005, -.27, .035), (-.03, -.3, .05), .012, .01, seg=8), cyl((-.03, -.3, .05), (-.04, -.33, .045), .01, .009, seg=8)])
    hand = fuse([palm, joinall(fingers), thumb], .007, 2, 320)
    return part('rFArm', [(SLEEVE, fa), (CUFF, cuff), (GLOVE, wrist), (GLOVE, hand)])

def brim(rx, rz, r0, curl=0.0, droop=0.0, y=0.0, n=40, name='brim'):
    rows = []
    for k in range(6):
        f = k / 5
        rows.append(ring((0, y, 0), r0 + (rx - r0) * f, r0 * .93 + (rz - r0 * .93) * f, 0, 2 * PI, n,
                         f=lambda p, a, f=f: (p[0], p[1] + curl * f * f * abs(math.cos(a)) ** 1.6 - droop * f * f * max(0, math.sin(a)) - droop * .5 * f * f * max(0, -math.sin(a)), p[2])))
    return sheet(rows, .016, closed=True, name=name)

def r_hat(kind):
    y0 = .262
    if kind == 'cattle':
        b = brim(.275, .255, .13, curl=.075, droop=.02, y=y0)
        cr = lathe([(.142, 0), (.138, .08), (.128, .15), (.11, .175), (0, .165)], seg=26)
        deform(cr, lambda p: Vector((p.x, p.y - (.04 * math.exp(-(p.x / .045) ** 2) if p.y > .1 else 0) - (.025 * smooth(.05, .12, abs(p.x)) * smooth(.04, .12, p.z) if p.y > .1 else 0), p.z * .93)))
        deform(cr, lambda p: Vector((p.x, p.y + y0, p.z)))
        band = lathe([(.143, y0 + .005), (.147, y0 + .005), (.145, y0 + .04), (.141, y0 + .04)], loop=True, seg=26)
        deform(band, lambda p: Vector((p.x, p.y, p.z * .93)))
        return part('rHatCattle', [(HAT, b, 500), (HAT, cr, 500), (BAND, band)])
    if kind == 'flat':
        b = brim(.27, .26, .13, curl=.012, droop=.012, y=y0)
        cr = lathe([(.138, 0), (.136, .12), (.13, .135), (0, .135)], seg=26)
        deform(cr, lambda p: Vector((p.x, p.y + y0, p.z * .94)))
        band = lathe([(.139, y0 + .005), (.143, y0 + .005), (.141, y0 + .03), (.137, y0 + .03)], loop=True, seg=26)
        deform(band, lambda p: Vector((p.x, p.y, p.z * .94)))
        conchos = [sph((math.cos(a) * .143, y0 + .017, math.sin(a) * .134), (.011, .011, .011), seg=6, rings=4) for a in [i / 8 * 2 * PI for i in range(8)]]
        return part('rHatFlat', [(HAT, b, 500), (HAT, cr, 400), (BAND, band), (BRASS, joinall(conchos))])
    if kind == 'wide':
        b = brim(.4, .39, .13, curl=.11, droop=0, y=y0 + .01)
        cr = lathe([(.14, 0), (.12, .1), (.09, .2), (.05, .235), (0, .24)], seg=24)
        deform(cr, lambda p: Vector((p.x, p.y + y0 + .01, p.z)))
        band = lathe([(.142, y0 + .014), (.146, y0 + .014), (.137, y0 + .055), (.133, y0 + .055)], loop=True, seg=24)
        rim = torus((0, y0 + .01 + .11, 0), .4, .014, seg=40, rseg=6)
        deform(rim, lambda p: Vector((p.x, y0 + .01 + .11 * (abs(p.x) / .4) ** 1.6 * 1.0 + (p.y - (y0 + .01 + .11)), p.z)))
        return part('rHatWide', [(HAT, b, 600), (HAT, cr, 400), (BAND, band), (BAND, rim, 300)])
    # bowler
    b = brim(.19, .18, .13, curl=.04, droop=0, y=y0 + .01)
    cr = lathe([(.136, 0), (.14, .06), (.13, .12), (.09, .16), (0, .172)], seg=26)
    deform(cr, lambda p: Vector((p.x, p.y + y0 + .01, p.z * .95)))
    band = lathe([(.137, y0 + .013), (.141, y0 + .013), (.141, y0 + .04), (.137, y0 + .04)], loop=True, seg=26)
    return part('rHatBowler', [(HAT, b, 400), (HAT, cr, 400), (BAND, band)])

def r_face():
    """neck-space extras: the bandana pulled over the nose, a moustache, the tin star (torso space)."""
    rows = [ring((0, y, .03), .087 + (y - .04) * .2, .1 + (y - .04) * .12, PI / 2 - 1.25, PI / 2 + 1.25, 20) for y in (.03, .07, .11, .15)]
    m = sheet(rows, .008)
    tri = prism([(-.08, 0), (.08, 0), (0, -.11)], .008, c=(0, .035, .125), rot=(-.18, 0, 0))
    part('rMask', [(KERCH, m), (KERCH, tri)])
    st = fuse([sph((s * .028, .128, .098), (.03, .012, .012)) for s in (1, -1)] + [sph((s * .05, .112, .09), (.01, .022, .01)) for s in (1, -1)], .005, 2, 160)
    part('rStache', [(HAIR, st)])
    badge = star(5, .014, .032, .006, c=(.0, .0, .0))
    knobs = [sph((math.cos(PI / 2 + i * 2 * PI / 5) * .034, math.sin(PI / 2 + i * 2 * PI / 5) * .034, 0), .007, seg=6, rings=4) for i in range(5)]
    part('rBadge', [(BRASS, badge), (BRASS, joinall(knobs))])

def riders():
    r_hips(); r_thigh(False); r_thigh(True); r_shin('boot'); r_shin('shoe')
    for k in ('vest', 'waist', 'blouse', 'shirt'): r_torso(k)
    r_duster(False); r_duster(True); r_tail('coat'); r_tail('dress'); r_poncho(); r_arm()
    for k in ('cattle', 'flat', 'wide', 'bowler'): r_hat(k)
    r_face()

# ================================================================ HORSE (trunk space: z forward, y up; trunk origin 1.42 m over the ground)
def h_body():
    obs = [sph((0, -.02, -.02), (.39, .44, .74)), sph((0, .06, -.62), (.37, .42, .42)),
           sph((.13, .0, -.7), (.22, .36, .32)), sph((-.13, .0, -.7), (.22, .36, .32)),
           sph((0, .17, -.9), (.25, .24, .22)), sph((0, -.04, .6), (.33, .44, .37)),
           sph((.14, .02, .56), (.18, .38, .27)), sph((-.14, .02, .56), (.18, .38, .27)),
           sph((0, .3, .5), (.12, .15, .32)), sph((0, -.26, .05), (.35, .28, .6)),
           sph((0, .22, .86), (.2, .3, .24)), sph((0, -.14, .9), (.2, .26, .18))]
    obs += [sph((s * .2, -.28, .68), (.12, .14, .13)) for s in (1, -1)]      # tops of the forearms (elbows)
    obs += [sph((s * .18, -.2, -.6), (.15, .24, .22)) for s in (1, -1)]    # stifles
    b = fuse(obs, .026, 12, 2400, disp=.003, disp_size=.08)
    o = part('hBody', [(H_COAT, b)])
    retag(o, lambda p, s: H_BELLY if p.y < -.38 and abs(p.z) < .55 else s)
    return o

def h_tack(body):
    """blanket and saddle are shells taken off the body so they sit on its contour."""
    bl = wrap(body, [zrow(z, -.05 + .1 * e, PI + .05 - .1 * e, 26) for z, e in [(-.37, 1), (-.34, .35), (-.2, 0), (0, 0), (.2, 0), (.38, .35), (.42, 1)]], .012, .012, name='blanket')
    sd = wrap(body, [zrow(z, .42 + .2 * e, PI - .42 - .2 * e, 22) for z, e in [(-.27, 1), (-.24, .3), (-.1, 0), (.1, 0), (.3, .3), (.34, 1)]], .045, .025, name='saddle')
    seat = fuse([sph((0, .52, -.02), (.16, .05, .2)), sph((0, .56, -.24), (.15, .08, .05)), sph((0, .56, .3), (.13, .08, .06))], .015, 3, 260)
    horn = joinall([cyl((0, .55, .33), (0, .66, .36), .028, .03, seg=10), cyl((0, .66, .36), (0, .675, .37), .05, .05, seg=12)])
    pieces = [(H_BLANK, bl, 500), (H_LEATH, sd, 500), (H_LEATH, seat), (H_LEATH2, horn)]
    for s in (1, -1):
        fender = box((s * .45, .14, .08), (.03, .42, .2), bevel=.012, rot=(0, 0, s * .1))
        stir = torus((s * .47, -.12, .08), .06, .012, rot=(0, 0, PI / 2), s=(1, 1.3, 1), seg=12, rseg=5)
        tread = box((s * .47, -.19, .08), (.1, .016, .1))
        bag = box((s * .4, .22, -.5), (.11, .26, .26), bevel=.04)
        flap = box((s * .46, .3, -.5), (.02, .1, .27), bevel=.01)
        cinch = box((s * .39, -.08, .14), (.02, .5, .09), rot=(0, 0, s * .2))
        ring_ = torus((s * .43, .18, .14), .035, .008, rot=(0, 0, PI / 2), seg=12, rseg=5)
        pieces += [(H_LEATH, fender), (H_METAL, stir), (H_LEATH2, tread), (H_LEATH, bag), (H_LEATH2, flap), (H_LEATH2, cinch), (H_METAL, ring_)]
    breast = sheet([ring((0, .02 + d, .6), .36, .46, PI * .12, PI * .88, 20, f=lambda p, a: (p[0], p[1] - .3 * math.sin(a), p[2] + .3 * math.sin(a) - .3 + .05)) for d in (0, .05)], .012)
    roll = cyl((-.36, .52, -.36), (.36, .52, -.36), .085, seg=16)
    straps = [lathe([(.088, -.012), (.092, -.012), (.092, .012), (.088, .012)], loop=True, seg=16, rot=(0, 0, PI / 2), c=(x, .52, -.36)) for x in (-.2, .2)]
    blank2 = joinall([wrap(body, [zrow(z, a0, a1, 3) for z in (-.33, -.1, .15, .38)], .02, .006, name='stripe') for a0, a1 in ((.06, .12), (PI - .12, PI - .06))])
    pieces += [(H_LEATH2, breast), (H_ROLL, roll), (H_LEATH2, joinall(straps)), (H_BLANK2, blank2)]
    return part('hTack', pieces)

def h_neck():
    pts = [(0, -.18, .0), (0, .1, -.0), (0, .38, -.01), (0, .65, -.02), (0, .86, 0), (0, .97, .01)]
    rad = [(.24, .1, .36), (.19, .1, .3), (.142, .1, .21), (.118, .1, .16), (.108, .1, .14), (.1, .08, .12)]
    nk = fuse(path(pts, rad, sub=3) + [sph((0, .3, .1), (.12, .3, .12))], .022, 6, 900)
    crest = lambda y: (-.36, -.3, -.21, -.16, -.14, -.12)[min(5, max(0, int((y + .18) / .23)))]
    rz = lambda y: .36 + (min(.97, max(-.18, y)) + .18) / 1.15 * (.12 - .36) - .05 * math.sin(max(0, y) * 2.5)
    rows = []
    for i in range(30):
        y = -.12 + i * .036
        z = -rz(y) + .015
        L = .16 + .05 * math.sin(i * 1.7) + .03 * math.sin(i * 3.1) + .06 * (1 - i / 29)
        rows.append([(0, y, z), (.045, y - .02, z + .025), (.085, y - .045, z + .06 + L * .25), (.1, y - .06, z + .07 + L * .6), (.1 + .01 * math.sin(i), y - .07, z + .07 + L)])
    curtain = sheet(rows, .028, name='mane')
    crest = fuse(path([(0, -.12, -rz(-.12) + .02), (0, .3, -rz(.3) + .02), (0, .7, -rz(.7) + .02), (0, .98, -rz(.98) + .03)], [(.04, .05, .04), (.04, .05, .035), (.035, .05, .03), (.03, .03, .03)]), .015, 3, 400)
    mane = joinall([dec(curtain, 700), crest])
    return part('hNeck', [(H_COAT, nk), (H_MANE, mane)])

def h_head():
    sk = fuse([sph((0, .04, .0), (.105, .12, .11)), sph((0, .16, .07), (.118, .15, .125)), sph((0, .3, .0), (.1, .14, .1)),
               sph((0, .45, -.005), (.085, .16, .085)), sph((0, .62, .015), (.084, .1, .092)), sph((0, .7, .03), (.07, .06, .07)),
               sph((.07, .14, -.03), (.05, .06, .05)), sph((-.07, .14, -.03), (.05, .06, .05))], .016, 5, 1100)
    nost = [sph((s * .048, .7, -.03), (.016, .026, .014), seg=8, rings=6) for s in (1, -1)]
    eyes = [sph((s * .102, .15, -.042), (.024, .03, .028), seg=10, rings=8) for s in (1, -1)]
    ears = []
    for s in (1, -1):
        e = BK.skin([([(s * .055, -.02, -.07), (s * .075, -.07, -.14), (s * .085, -.1, -.22)], [(.035, .025), (.03, .02), (.004, .004)], None)], sub=2)
        ears.append(e)
    fl = []
    for i in range(7):
        x = (i - 3) * .02
        fl.append(BK.skin([([(x, -.04, -.1), (x * 1.5, .05, -.13), (x * 2, .14, -.13)], [(.022, .014), (.02, .012), (.006, .006)], None)], sub=1))
    nose = sheet([ring((0, y, .01), .092, .1, 0, 2 * PI, 22) for y in (.48, .51)], .01, closed=True)
    brow = sheet([ring((0, y, -.0), .11, .11, PI + .3, 2 * PI - .3, 16) for y in (-.01, .02)], .01)
    cheek = [box((s * .118, .26, .02), (.01, .45, .02), rot=(-.18, 0, 0)) for s in (1, -1)]
    throat = sheet([ring((0, -.0, .02), .12, .14, 0, 2 * PI, 20, f=lambda p, a: (p[0], p[1] + .06 * math.sin(a), p[2])), ring((0, .025, .02), .12, .14, 0, 2 * PI, 20, f=lambda p, a: (p[0], p[1] + .06 * math.sin(a), p[2]))], .01, closed=True)
    bits = [torus((s * .09, .6, .05), .026, .006, rot=(0, 0, PI / 2), seg=12, rseg=4) for s in (1, -1)]
    o = part('hHead', [(H_COAT, sk), (H_EYE, joinall(nost)), (H_EYE, joinall(eyes)), (H_COAT, joinall(ears), 240), (H_MANE, joinall(fl), 360),
                       (H_LEATH2, nose), (H_LEATH2, brow), (H_LEATH2, joinall(cheek)), (H_LEATH2, throat), (H_METAL, joinall(bits))])
    retag(o, lambda p, s: (H_BLAZE if s == H_COAT and p.z < -.02 and abs(p.x) < .03 + .01 * math.sin(p.y * 20) and .03 < p.y < .6 else
                           H_MUZZ if s == H_COAT and p.y > .6 else s))
    return o

def h_jaw():
    j = fuse([sph((0, .05, .0), (.09, .08, .06)), sph((0, .22, -.0), (.062, .16, .045)), sph((0, .38, -.01), (.05, .08, .04))], .012, 4, 360)
    o = part('hJaw', [(H_COAT, j)])
    retag(o, lambda p, s: H_MUZZ if p.y > .32 else s)
    return o

def h_leg(front):
    if front:
        up = fuse(path([(0, .22, .0), (0, .0, .0), (0, -.22, .01), (0, -.44, .0), (0, -.57, .0)],
                       [(.13, .1, .19), (.12, .1, .15), (.095, .08, .11), (.068, .05, .074), (.075, .05, .082)]) + [sph((0, .12, -.1), (.1, .12, .1))], .014, 4, 600)
        o = part('hUpperF', [(H_COAT, up)])
        retag(o, lambda p, s: H_LEG if p.y < -.36 else s)
        lo = fuse(path([(0, .0, .0), (0, -.06, .0), (0, -.2, -.005), (0, -.36, -.004), (0, -.43, .0)],
                       [(.07, .06, .076), (.06, .05, .062), (.05, .06, .055), (.05, .05, .056), (.066, .04, .072)]), .011, 4, 360)
        part('hLowerF', [(H_LEG, lo)])
    else:
        up = fuse(path([(0, .3, .02), (0, .05, -.02), (0, -.2, -.04), (0, -.42, -.06), (0, -.55, -.07)],
                       [(.16, .12, .24), (.14, .12, .2), (.098, .08, .13), (.066, .05, .088), (.064, .05, .1)]) + [sph((0, -.52, -.12), (.04, .05, .05))], .014, 4, 600)
        o = part('hUpperH', [(H_COAT, up)])
        retag(o, lambda p, s: H_LEG if p.y < -.38 else s)
        lo = fuse(path([(0, .0, .0), (0, -.08, .0), (0, -.24, -.003), (0, -.36, -.004), (0, -.43, .0)],
                       [(.064, .06, .085), (.055, .05, .065), (.05, .06, .056), (.05, .05, .056), (.066, .04, .072)]), .011, 4, 360)
        part('hLowerH', [(H_LEG, lo)])

def h_pastern():
    pa = fuse(path([(0, .0, .0), (0, -.08, .03), (0, -.15, .045)], [(.054, .05, .058), (.048, .05, .05), (.052, .04, .054)]), .01, 3, 200)
    hoof = lathe([(0, -.245), (.074, -.245), (.07, -.2), (.058, -.145), (0, -.145)], seg=16)
    deform(hoof, lambda p: Vector((p.x, p.y + max(0, -p.z) * .25 * (p.y + .145) / -.1 * 0, p.z * 1.08 + .045 + (p.y + .245) * -.25)))
    coronet = lathe([(.06, -.15), (.064, -.15), (.062, -.13), (.056, -.13)], loop=True, seg=14)
    deform(coronet, lambda p: Vector((p.x, p.y, p.z + .045)))
    o = part('hPastern', [(H_SOCK, pa), (H_HOOF, hoof), (H_SOCK, coronet)])
    return o

def h_tail():
    hair = fuse(path([(0, .06, .0), (0, -.1, -.04), (0, -.3, -.09), (0, -.55, -.13), (0, -.78, -.14), (0, -.92, -.12)],
                     [(.07, .06, .07), (.075, .08, .075), (.1, .1, .085), (.118, .1, .095), (.1, .08, .08), (.03, .03, .03)]) +
                [sph((s * .05, -.75, -.12), (.05, .18, .05)) for s in (1, -1)], .016, 4, 900, disp=.035, disp_size=.03)
    deform(hair, lambda p: Vector((p.x * (1 + .25 * math.sin(p.y * 40) * max(0, -p.y - .3)), p.y, p.z)))
    return part('hTail', [(H_MANE, hair)])

def horse():
    b = h_body(); h_tack(b); h_neck(); h_head(); h_jaw(); h_leg(True); h_leg(False); h_pastern(); h_tail()

def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    only = sys.argv[1:]
    riders(); horse()
    obs = [o for o, _ in PARTS.values()]
    for o in obs: o.hide_render = True
    for o in obs:
        o.hide_render = False; K.bake_ao([o], samples=int(os.environ.get('WEST_AO', 24))); o.hide_render = True
    kit = {}; total = 0
    for name, (o, flat) in PARTS.items():
        kit[name] = BK.pack(o, flat); total += tri_count(o)
        print(name, tri_count(o), 'tris', len(o.data.vertices), 'verts')
    print('total', total, 'tris')
    js = ('// Generated by tools/blender/westkit.py in Blender ' + bpy.app.version_string + '. Do not edit by hand.\n'
          '// DUSTWATER riders, outlaws, townsfolk and horses as rigid sculpted parts with pivots at their joints: quantised\n'
          '// positions (p), area-weighted normals (N), baked ambient occlusion (a), palette slot per vertex (s), triangles (i).\n'
          '// Rider slots: skin hat band shirt vest coat pants boot belt kerchief brass metal glove hair sole chaps stripe dress sleeve cuff.\n'
          '// Horse slots: coat mane leg sock hoof eye blaze leather leather2 blanket blanket2 metal bedroll muzzle belly.\n'
          '// Left limbs only; the game mirrors them. Axes: x = the figure\'s left, y = up, z = forward.\n'
          'export const WEST=' + json.dumps(kit, separators=(',', ':')) + ';\n')
    out = os.environ.get('WEST_OUT') or os.path.join(K.ROOT, 'js', 'chars3d', 'west.js')
    with open(out, 'w') as f: f.write(js)
    print(out, len(js) // 1024, 'KB')
    if os.environ.get('WEST_BLEND'): bpy.ops.wm.save_as_mainfile(filepath=os.environ['WEST_BLEND'])

if __name__ == '__main__':
    main()
