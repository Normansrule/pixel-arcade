# Pixel Arcade grand prix kit, built in Blender (bpy 5.x):  python3 tools/blender/gpkit.py  -> js/chars3d/gpdrivers.js
# The eight original KART GRAND PRIX drivers (gp/) and their three kart bodies. Three humans, two robots and three monsters,
# each with a silhouette you can read at a glance from behind the kart: RIO (hair puffs and headphones), VEXA (mohawk and
# shades), BRASS (beard and aviator cap), NOVA (glass-dome robot with an antenna), TORQ (block robot with shoulder stacks),
# GLOOP (one-eyed slime), SKITTER (four-eyed bug with feelers) and MAGMOR (horned lava golem with glowing cracks).
# Every driver is a set of rigid parts with the pivot at the joint, so the game can steer with two-bone IK on the grips,
# lean into turns, spin through tricks off ramps, wind up and throw items and strike a victory pose on the podium:
#   Hips  (origin = top of the seat: pelvis, legs, feet forward)      Torso (pivot at the waist)
#   Head  (pivot at the neck)                                        ArmU / ArmF (shoulder / elbow, left side only)
#   Top   (optional wobbly piece on the head: antenna, feelers, hair puffs, mohawk; pivot at its root)
# Kart bodies (floor at y = 0, nose toward +z): kStd (classic kart), kBike (feet-forward hover cruiser, two wheels) and
# kBuggy (roll-cage off-roader), each with its own steering part (sStd / sBike handlebar / sBuggy) pivoting on the column.
# Organic masses are unions of ellipsoids fused by a voxel Remesh and relaxed by Smooth; gear stays separate so colour
# borders are crisp. Every piece carries a palette slot, parts are decimated, joined and their ambient occlusion is baked in
# Cycles into vertex colours (same packing as the brawler kit). Axes: x = the driver's left, y = up, z = forward.
#   python3 tools/blender/gpkit.py rio nova   builds just those drivers into $GP_OUT (a scratch preview file).
import bpy, sys, os, math, json
from mathutils import Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import charkit as K
import brawlkit as BK
from brawlkit import sph, cyl, box, torus, lathe, skin, fuse, cut, both, joinall, dec, deform, prism, apply_mods, fix_normals, surface_z, tri_count, ico

# palette slots (the game maps them per driver / per kart)
SUIT, TRIM, SKIN, GLOW, HAIR, GLOVE, BOOT, WHITE, DARK, ACC, METAL, STRIPE = range(12)
PI = math.pi
PARTS = BK.PARTS
META = {}
KMETA = {}

def part(name, pieces): return BK.part(name, pieces)
def rd(v): return [round(x, 4) for x in v]

# shared rig proportions (metres at kart scale). Origin = top of the seat under the hips.
TORSO_Y = .1
UPA, FOA = .27, .26

# ---------------------------------------------------------------- shared body parts
def hips(id, k=1.0, legC=SUIT, bootC=BOOT, feet='boot', thin=1.0):
    """pelvis and two legs reaching forward to the pedals (feet at z ~ .62)."""
    pel = fuse([sph((0, .07, -.02), (.18 * k, .1, .15 * k)), sph((0, .03, .06), (.16 * k, .07, .12))], .016, 4, 160)
    legs = []
    for s in (1, -1):
        legs.append(skin([([(s * .1, .05, .02), (s * .11, .06, .22), (s * .11, .04, .38), (s * .11, -.12, .48), (s * .11, -.2, .54)],
                           [.08 * k * thin, .075 * k * thin, .064 * k * thin, .056 * k * thin, .05 * k * thin], None)]))
    lg = dec(fuse(legs, .016, 3), 240)
    pcs = [(SUIT, pel), (legC, lg)]
    for s in (1, -1):
        if feet == 'boot':
            b = fuse([sph((s * .11, -.23, .58), (.07, .065, .1)), sph((s * .11, -.24, .67), (.066, .05, .085))], .012, 2)
            deform(b, lambda p: Vector((p.x, max(p.y, -.29), p.z)))
            pcs.append((bootC, dec(b, 100)))
            pcs.append((DARK, deform(sph((s * .11, -.285, .62), (.074, .02, .13), seg=12, rings=5), lambda p: Vector((p.x, max(p.y, -.3), p.z))), 60))
        elif feet == 'robot':
            pcs.append((bootC, box((s * .11, -.24, .6), (.13, .1, .22), bevel=.02, seg=1)))
            pcs.append((METAL, cyl((s * .11 - .07, -.12, .48), (s * .11 + .07, -.12, .48), .045, .045, 10)))
        elif feet == 'claw':
            for t in (-1, 0, 1):
                pcs.append((bootC, cyl((s * .11 + t * .035, -.22, .54), (s * .11 + t * .05, -.27, .7), .03, .012, 8)))
        elif feet == 'blob':
            pcs.append((legC, fuse([sph((s * .11, -.22, .6), (.09, .07, .11))], .014, 2, 90)))
    knees = joinall([sph((s * .11, .05, .38), (.068, .06, .06), seg=8, rings=5) for s in (1, -1)])
    pcs.append((TRIM, knees))
    part(id + 'Hips', pcs)

def arms(id, kind='glove', puff=1.0, armC=SUIT, handC=GLOVE):
    """upper arm along -y from the shoulder, forearm along -y from the elbow ending in a hand at -FOA."""
    p = puff
    if kind == 'robot':
        au = joinall([cyl((0, 0, 0), (0, -UPA, 0), .045 * p, .04 * p, 12), sph((0, -UPA, 0), .05 * p, seg=12, rings=8)])
        sp = sph((0, 0, 0), (.075 * p, .07 * p, .075 * p), seg=14, rings=9)
        part(id + 'ArmU', [(METAL, au), (armC, sp)])
        fa = joinall([cyl((0, 0, 0), (0, -FOA * .7, 0), .055 * p, .05 * p, 12)])
        hand = joinall([box((0, -FOA, 0), (.08 * p, .07, .085 * p), bevel=.015, seg=1)] + [cyl((x, -FOA - .03, .03), (x, -FOA - .06, .045), .014, .012, 6) for x in (-.025, 0, .025)])
        part(id + 'ArmF', [(armC, fa), (handC, hand)])
        return
    if kind == 'rock':
        au = fuse([ico((0, -.06, 0), .085 * p, 1, .15, 3), ico((0, -.18, 0), .075 * p, 1, .15, 5)], .016, 2, 220)
        sp = ico((0, 0, 0), .1 * p, 1, .2, 7)
        part(id + 'ArmU', [(SKIN, au), (DARK, sp)])
        fa = fuse([ico((0, -.08, 0), .075 * p, 1, .15, 8), ico((0, -FOA, 0), .1 * p, 1, .18, 9)], .016, 2, 260)
        cr = joinall([cyl((.03, -.05, .06), (.05, -.2, .06), .012, .008, 5), cyl((-.04, -.12, .065), (-.02, -.22, .06), .01, .008, 5)])
        part(id + 'ArmF', [(SKIN, fa), (GLOW, cr)])
        return
    if kind == 'slime':
        au = skin([([(0, .02, 0), (0, -.12, 0), (0, -UPA, 0)], [.06 * p, .055 * p, .05 * p], None)])
        part(id + 'ArmU', [(SKIN, au, 140)])
        fa = fuse([cyl((0, 0, 0), (0, -FOA * .8, 0), .05 * p, .045 * p, 10), sph((0, -FOA, 0), (.065, .06, .065))] +
                  [sph((x, -FOA - .045, .03), .022, seg=8, rings=5) for x in (-.03, 0, .03)], .012, 3, 220)
        part(id + 'ArmF', [(SKIN, fa)])
        return
    if kind == 'bug':
        au = joinall([cyl((0, 0, 0), (0, -UPA, 0), .035, .03, 8), sph((0, -UPA, 0), .038, seg=10, rings=6)])
        sp = sph((0, -.02, 0), (.06, .07, .06), seg=12, rings=8)
        part(id + 'ArmU', [(SKIN, au), (SUIT, sp)])
        fa = joinall([cyl((0, 0, 0), (0, -FOA * .75, 0), .033, .028, 8), sph((0, -FOA * .8, 0), .04, seg=10, rings=6)])
        cl = joinall([cyl((s * .02, -FOA * .8, 0), (s * .035, -FOA - .03, .04), .02, .006, 6) for s in (1, -1)])
        part(id + 'ArmF', [(SKIN, fa), (handC, cl)])
        return
    au = skin([([(0, .02, 0), (0, -.12, 0), (0, -UPA, 0)], [.06 * p, .055 * p, .048 * p], None)])
    sp = fuse([sph((0, 0, 0), (.075 * p, .065, .075 * p))], .012, 2, 80)
    part(id + 'ArmU', [(armC, au, 130), (TRIM, sp)])
    sl = skin([([(0, .02, 0), (0, -.1, 0), (0, -FOA * .62, 0)], [.048 * p, .045 * p, .042 * p], None)])
    cuff = lathe([(.047 * p, -FOA * .56), (.064 * p, -FOA * .58), (.068 * p, -FOA * .7), (.054 * p, -FOA * .74), (.046 * p, -FOA * .72)], seg=10)
    fist = fuse([sph((0, -FOA, 0), (.055, .058, .06)), sph((0, -FOA - .037, .02), (.048, .032, .056)), sph((-.032, -FOA + .016, .036), (.022, .03, .025))], .009, 3, 160)
    part(id + 'ArmF', [(armC, sl, 90), (handC, cuff), (handC, fist)])

def jacket(id, w=1.0, belly=0.0, d=1.0, panel=STRIPE, extra=(), collar=True, num=True):
    obs = [sph((0, .22, -.01), (.2 * w, .16, .15 * d)), sph((0, .08, 0), (.17 * w, .1, .14 * d))]
    for s in (1, -1): obs.append(sph((s * .17 * w, .3, -.01), (.095, .075, .095)))
    if belly: obs.append(sph((0, .11, .07), (.16 * belly, .12, .11 * belly)))
    t = fuse(obs, .013, 6, 440)
    pcs = [(SUIT, t)]
    if num:
        pan = fuse([sph((0, .2, .08 * d + .02), (.12 * w, .11, .08))], .012, 3, 120)
        cut(pan, (0, .2, .085 * d), (0, 0, -1))
        pcs += [(panel, pan), (WHITE, cyl((0, .21, .14 * d + .005), (0, .21, .16 * d + .012), .06, .058, 14))]
    if collar: pcs.append((TRIM, lathe([(.09, .31), (.125, .34), (.12, .38), (.088, .385), (.078, .35)], seg=14)))
    pcs.append((DARK, box((0, .1, .145 * d + .01), (.012, .12, .01), seg=1)))
    part(id + 'Torso', pcs + list(extra))

def finish(id, hr, neck, sh, eyes=None, top=None, **kw):
    m = {'hr': hr, 'neck': rd(neck), 'torsoY': TORSO_Y, 'sh': rd(sh), 'upA': UPA, 'foA': FOA}
    if eyes:
        hd = PARTS[id + 'Head'][0]
        out = []
        for (ex, ey, es, ez) in eyes:
            z = surface_z(hd, ex, ey) if ez is None else ez
            out.append([round(ex, 4), round(ey, 4), round(z, 4), es])
        m['eyes'] = out
    if top: m['top'] = rd(top)
    m.update(kw); META[id] = m

# ---------------------------------------------------------------- RIO: human kid, featherweight, hair puffs + headphones
def rio():
    id = 'rio'; r = .29; C = (0, r * .98, .01)
    hips(id, .92, legC=SUIT, feet='boot')
    hood = fuse([sph((0, .33, -.1), (.17, .09, .08))], .014, 3, 120)
    jacket(id, .96, d=1.0, panel=TRIM, extra=[(TRIM, hood)])
    arms(id, 'glove', .95, armC=SUIT, handC=GLOVE)
    sk = fuse([sph(C, (r, r * .96, r * .94)), sph((0, r * .5, r * .3), (r * .66, r * .4, r * .58))] +
              [sph((s * r * .92, r * .92, 0), (r * .16, r * .22, r * .14)) for s in (1, -1)], r * .04, 5, 640)
    hair = fuse([sph((0, r * 1.3, -r * .12), (r * .98, r * .58, r * .9)), sph((0, r * 1.15, r * .6), (r * .78, r * .2, r * .32), rot=(.3, 0, 0))] +
                [sph((s * r * .55, r * 1.12, r * .5), (r * .3, r * .22, r * .2)) for s in (1, -1)], r * .045, 4, 480, disp=.012, disp_size=.05)
    cut(hair, (0, r * .82, 0), (0, -1, 0))
    nose = sph((0, r * .72, r * .95), (r * .1, r * .085, r * .08), seg=10, rings=6)
    band = torus((0, r * 1.0, -r * .02), r * 1.06, r * .06, rot=(0, 0, PI / 2), s=(1, 1.02, .55), seg=28, rseg=6)
    cut(band, (0, r * .55, 0), (0, -1, 0))
    cans = joinall([cyl((s * r * 1.0, r * .9, 0), (s * r * 1.16, r * .9, 0), r * .3, r * .28, 20, bevel=r * .04) for s in (1, -1)])
    pads = joinall([cyl((s * r * 1.16, r * .9, 0), (s * r * 1.19, r * .9, 0), r * .2, r * .18, 16) for s in (1, -1)])
    part(id + 'Head', [(SKIN, sk), (HAIR, hair), (SKIN, nose), (DARK, band), (ACC, cans), (GLOW, pads)])
    # hair puffs bounce on their own pivot
    puffs = fuse([sph((s * r * .62, r * .3, -r * .05), (r * .42, r * .42, r * .4)) for s in (1, -1)], r * .05, 4, 520, disp=.014, disp_size=.04)
    ties = joinall([torus((s * r * .52, r * .02, -r * .04), r * .2, r * .05, rot=(0, 0, s * .5), seg=16, rseg=5) for s in (1, -1)])
    part(id + 'Top', [(HAIR, puffs), (ACC, ties)])
    finish(id, r, (0, .42, .02), (.21, .31, 0), eyes=[(r * .36, r * 1.0, 1.08, None), (-r * .36, r * 1.0, 1.08, None)],
           top=(0, r * 1.62, -r * .05), topK='puff', mouth=[0, r * .44, None, .9])
    m = META[id]; m['mouth'][2] = round(surface_z(PARTS[id + 'Head'][0], 0, r * .44), 4)

# ---------------------------------------------------------------- VEXA: human street racer, middleweight, mohawk + shades
def vexa():
    id = 'vexa'; r = .26; C = (0, r * 1.05, .0)
    hips(id, .95, legC=DARK, bootC=ACC, thin=.92)
    spikes = []
    for s in (1, -1):
        spikes += [cyl((s * .2, .33, -.02), (s * .29, .42, -.06), .03, .005, 8), cyl((s * .17, .35, -.06), (s * .23, .45, -.12), .025, .004, 8)]
    jacket(id, 1.0, d=.96, panel=STRIPE, extra=[(METAL, joinall(spikes))], num=False)
    arms(id, 'glove', .95, armC=SUIT, handC=DARK)
    sk = fuse([sph(C, (r * .9, r, r * .95)), sph((0, r * .48, r * .32), (r * .62, r * .45, r * .55)), sph((0, r * .32, r * .48), (r * .38, r * .2, r * .38))] +
              [sph((s * r * .9, r * .95, 0), (r * .14, r * .2, r * .12)) for s in (1, -1)], r * .04, 5, 600)
    side = fuse([sph((s * r * .62, r * 1.25, -r * .05), (r * .32, r * .32, r * .7)) for s in (1, -1)], r * .04, 3, 220)
    cut(side, (0, r * .95, 0), (0, -1, 0))
    nose = cyl((0, r * 1.0, r * .9), (0, r * .78, r * 1.04), r * .1, r * .07, 10)
    shades = fuse([sph((s * r * .38, r * 1.08, r * .86), (r * .34, r * .17, r * .1)) for s in (1, -1)] + [box((0, r * 1.12, r * .92), (r * .3, r * .06, r * .06))], r * .03, 2, 240)
    arms_ = joinall([cyl((s * r * .66, r * 1.12, r * .78), (s * r * .9, r * 1.08, 0), r * .03, r * .03, 6) for s in (1, -1)])
    hoops = joinall([torus((s * r * .92, r * .66, 0), r * .11, r * .022, rot=(0, 0, PI / 2), seg=14, rseg=5) for s in (1, -1)])
    part(id + 'Head', [(SKIN, sk), (DARK, side), (SKIN, nose), (DARK, shades), (METAL, arms_), (ACC, hoops)])
    hawk = fuse([sph((0, r * .2 + k * .0, -r * (.7 - k * .45)), (r * .12, r * (.4 + .12 * (k % 2)), r * .2)) for k in range(4)] +
                [cyl((0, r * .1, r * (.6 - k * .45)), (0, r * (.85 + .15 * (k % 2)), r * (.5 - k * .45) - r * .2), r * .14, r * .02, 10) for k in range(4)], r * .035, 3, 420)
    part(id + 'Top', [(HAIR, hawk)])
    finish(id, r, (0, .44, .0), (.22, .32, 0), eyes=None, top=(0, r * 1.9, r * .05), topK='hawk', mouth=[0, r * .5, round(r * .78, 4), .75], shades=1)

# ---------------------------------------------------------------- BRASS: human heavyweight, beard and aviator cap
def brass():
    id = 'brass'; r = .3; C = (0, r * .98, .02)
    hips(id, 1.18, legC=SUIT, bootC=BOOT)
    scarf = torus((0, .36, 0), .15, .05, s=(1.25, 1, 1.1), seg=18, rseg=6)
    tails = fuse([sph((.08, .3, -.16), (.05, .03, .12), rot=(.6, 0, .2))], .012, 2, 80)
    jacket(id, 1.24, belly=1.2, d=1.12, panel=TRIM, extra=[(STRIPE, scarf), (STRIPE, tails)])
    arms(id, 'glove', 1.25, armC=SUIT, handC=GLOVE)
    sk = fuse([sph(C, (r * 1.02, r * .95, r * .96)), sph((0, r * .55, r * .4), (r * .72, r * .4, r * .6))] +
              [sph((s * r * .95, r * .92, 0), (r * .16, r * .22, r * .14)) for s in (1, -1)], r * .04, 5, 620)
    nose = sph((0, r * .86, r * 1.0), (r * .17, r * .15, r * .15), seg=12, rings=8)
    beard = fuse([sph((0, r * .42, r * .6), (r * .78, r * .55, r * .48)), sph((0, r * .08, r * .62), (r * .5, r * .4, r * .36))] +
                 [sph((s * r * .7, r * .7, r * .38), (r * .26, r * .4, r * .3)) for s in (1, -1)], r * .045, 4, 520, disp=.012, disp_size=.04)
    cut(beard, (0, r * .75, r * 1.0), (0, .4, 1))
    mous = fuse([sph((s * r * .26, r * .66, r * .98), (r * .3, r * .1, r * .12), rot=(0, 0, s * -.35)) for s in (1, -1)], r * .03, 2, 160)
    cap = fuse([sph((0, r * 1.05, -r * .05), (r * 1.08, r * .82, r * 1.05))] + [sph((s * r * .95, r * .62, -r * .05), (r * .22, r * .42, r * .36)) for s in (1, -1)], r * .04, 3, 420)
    cut(cap, (0, r * 1.05, r * .55), (0, -.35, 1)); cut(cap, (0, r * .35, 0), (0, -1, 0))
    gog = joinall([torus((s * r * .4, r * 1.45, r * .62), r * .2, r * .07, rot=(PI / 2 - .5, 0, 0), seg=18, rseg=6) for s in (1, -1)])
    lens = joinall([cyl((s * r * .4, r * 1.45, r * .6), (s * r * .4, r * 1.52, r * .72), r * .16, r * .16, 16) for s in (1, -1)])
    strap = torus((0, r * 1.42, 0), r * 1.1, r * .05, rot=(-.35, 0, 0), seg=28, rseg=5)
    cut(strap, (0, 0, r * .4), (0, 0, 1))
    part(id + 'Head', [(SKIN, sk), (SKIN, nose), (HAIR, beard), (HAIR, mous), (ACC, cap), (METAL, gog), (GLOW, lens), (DARK, strap)])
    finish(id, r, (0, .44, .03), (.27, .32, 0), eyes=[(r * .36, r * 1.02, .9, None), (-r * .36, r * 1.02, .9, None)], brows=1)

# ---------------------------------------------------------------- NOVA: featherweight robot, glass dome and antenna
def nova():
    id = 'nova'; r = .28
    hips(id, .85, legC=METAL, bootC=SUIT, feet='robot', thin=.8)
    core = fuse([sph((0, .19, 0), (.17, .2, .14)), sph((0, .05, 0), (.12, .08, .1))], .014, 4, 360)
    ring = torus((0, .19, 0), .17, .025, s=(1, 1, .85), seg=24, rseg=6)
    light = cyl((0, .2, .13), (0, .2, .16), .055, .05, 16)
    vents = joinall([box((s * .1, .12, .12), (.05, .015, .02), seg=1) for s in (1, -1) for _ in (0,)])
    collar = cyl((0, .36, 0), (0, .41, 0), .09, .08, 16)
    pack = box((0, .2, -.15), (.2, .2, .08), bevel=.025, seg=2)
    part(id + 'Torso', [(SUIT, core), (METAL, ring), (GLOW, light), (DARK, vents), (METAL, collar), (TRIM, pack)])
    arms(id, 'robot', .85, armC=SUIT, handC=TRIM)
    C = (0, r * .95, 0)
    shell = fuse([sph(C, (r * 1.05, r * .85, r * .98))], r * .04, 2, 420)
    cut(shell, (0, r * .95, 0), (0, 1, 0))
    dome = sph((0, r * .95, 0), (r * 1.0, r * .95, r * .95), seg=24, rings=14)
    cut(dome, (0, r * .95, 0), (0, -1, 0), fill=False)
    band = torus(C, r * 1.05, r * .06, s=(1, 1, .94), seg=30, rseg=6)
    face = cyl((0, r * .8, r * .72), (0, r * .8, r * 1.0), r * .5, r * .48, 24)
    eye = torus((0, r * .82, r * 1.0), r * .28, r * .07, rot=(PI / 2, 0, 0), seg=22, rseg=6)
    pupil = cyl((0, r * .82, r * .98), (0, r * .82, r * 1.02), r * .14, r * .14, 16)
    ears = joinall([cyl((s * r * 1.0, r * .9, 0), (s * r * 1.18, r * .9, 0), r * .18, r * .12, 16) for s in (1, -1)])
    part(id + 'Head', [(SUIT, shell), (WHITE, dome), (METAL, band), (DARK, face), (GLOW, eye), (GLOW, pupil), (TRIM, ears)])
    ant = joinall([cyl((0, 0, 0), (0, r * 1.1, 0), r * .035, r * .025, 8), sph((0, r * 1.18, 0), r * .12, seg=12, rings=8)])
    part(id + 'Top', [(METAL, ant)])
    finish(id, r, (0, .44, 0), (.2, .3, 0), eyes=None, top=(r * .4, r * 1.75, -r * .2), topK='ant', robot=1, visor=[0, round(r * .82, 4), round(r * 1.02, 4), round(r * .28, 4)])

# ---------------------------------------------------------------- TORQ: heavyweight robot, block body with shoulder stacks
def torq():
    id = 'torq'; r = .24
    hips(id, 1.2, legC=METAL, bootC=SUIT, feet='robot', thin=1.1)
    chest = box((0, .22, 0), (.46, .32, .32), bevel=.05, seg=2)
    belly = box((0, .06, 0), (.32, .12, .24), bevel=.03, seg=1)
    grill = joinall([box((0, .14 + k * .04, .165), (.2, .012, .02), seg=1) for k in range(4)])
    plate = box((0, .28, .165), (.3, .1, .02), bevel=.01, seg=1)
    stacks = joinall([cyl((s * .14, .2, -.16), (s * .16, .52, -.2), .045, .04, 12) for s in (1, -1)])
    caps = joinall([cyl((s * .16, .52, -.2), (s * .162, .55, -.205), .05, .05, 12) for s in (1, -1)])
    pauld = joinall([box((s * .3, .36, 0), (.2, .12, .26), bevel=.035, seg=2, rot=(0, 0, s * -.25)) for s in (1, -1)])
    rivets = joinall([sph((s * .2, .3 + k * .07, .165), .014, seg=6, rings=4) for s in (1, -1) for k in range(2)])
    part(id + 'Torso', [(SUIT, chest), (DARK, belly), (DARK, grill), (STRIPE, plate), (METAL, stacks), (DARK, caps), (TRIM, pauld), (METAL, rivets)])
    arms(id, 'robot', 1.35, armC=SUIT, handC=DARK)
    head = box((0, r * .7, .02), (r * 1.5, r * 1.2, r * 1.3), bevel=.03, seg=2)
    visor = box((0, r * .78, r * .66 + .02), (r * 1.2, r * .26, r * .06), bevel=.01, seg=1)
    jaw = box((0, r * .28, r * .45), (r * 1.1, r * .2, r * .5), bevel=.015, seg=1)
    bolts = joinall([cyl((s * r * .75, r * .7, .02), (s * r * .9, r * .7, .02), r * .16, r * .12, 12) for s in (1, -1)])
    crest = box((0, r * 1.36, 0), (r * .22, r * .18, r * 1.1), bevel=.01, seg=1)
    part(id + 'Head', [(SUIT, head), (GLOW, visor), (DARK, jaw), (METAL, bolts), (STRIPE, crest)])
    finish(id, r, (0, .42, 0), (.34, .32, 0), eyes=None, robot=1, visor=[0, round(r * .78, 4), round(r * .7 + .02, 4), round(r * .6, 4)])

# ---------------------------------------------------------------- GLOOP: featherweight slime, one great eye
def gloop():
    id = 'gloop'; r = .32
    hips(id, 1.0, legC=SKIN, feet='blob', thin=1.05)
    body = fuse([sph((0, .16, 0), (.2, .2, .17)), sph((0, .32, 0), (.17, .1, .15))] + [sph((s * .14, .04, .1), (.07, .1, .06)) for s in (1, -1)], .016, 6, 420)
    belly = fuse([sph((0, .14, .1), (.12, .12, .08))], .014, 3, 120)
    cut(belly, (0, .14, .08), (0, 0, -1))
    bubbles = joinall([sph((x, y, .16), rr, seg=10, rings=6) for x, y, rr in ((.06, .22, .025), (-.05, .1, .02), (.02, .06, .015))])
    bib = torus((0, .35, 0), .14, .03, s=(1, 1, .9), seg=20, rseg=6)
    part(id + 'Torso', [(SKIN, body), (HAIR, belly), (WHITE, bubbles), (ACC, bib)])
    arms(id, 'slime', 1.0)
    C = (0, r * .85, 0)
    blob = fuse([sph(C, (r * 1.08, r * .95, r * 1.0)), sph((0, r * .3, 0), (r * .9, r * .45, r * .85))] +
                [sph((r * .3 * math.cos(a), r * 1.62, r * .3 * math.sin(a)), (r * .2, r * .3, r * .2)) for a in (.3, 2.4, 4.2)] +
                [sph((s * r * .85, r * .3, r * .35), (r * .14, r * .3, r * .14)) for s in (1, -1)], r * .045, 6, 680)
    socket = torus((0, r * 1.0, r * .82), r * .44, r * .08, rot=(PI / 2 - .15, 0, 0), seg=26, rseg=6)
    mouth = fuse([sph((0, r * .45, r * .88), (r * .42, r * .12, r * .1))], r * .03, 2, 120)
    teeth = joinall([cyl((x * r, r * .54, r * .96), (x * r, r * .42, r * .98), r * .045, r * .005, 6) for x in (-.18, .18)])
    cap = fuse([sph((0, r * 1.75, 0), (r * .6, r * .16, r * .6))], r * .03, 2, 160)
    prop = joinall([cyl((0, r * 1.85, 0), (0, r * 1.98, 0), r * .03, r * .03, 6), box((0, r * 2.0, 0), (r * .9, r * .02, r * .1))])
    part(id + 'Head', [(SKIN, blob), (HAIR, socket), (DARK, mouth), (WHITE, teeth), (ACC, cap), (TRIM, prop)])
    finish(id, r, (0, .38, 0), (.2, .27, 0), eyes=[(0, r * 1.0, 2.3, r * .86)], mouth=None, slime=1)

# ---------------------------------------------------------------- SKITTER: middleweight bug, four eyes and feelers
def skitter():
    id = 'skitter'; r = .25
    hips(id, .9, legC=SKIN, bootC=DARK, feet='claw', thin=.75)
    thor = fuse([sph((0, .2, 0), (.15, .2, .13)), sph((0, .07, 0), (.12, .08, .1))], .014, 4, 360)
    plates = joinall([deform(sph((0, .3 - k * .09, -.03), (.165 - k * .01, .05, .15)), lambda p: p) for k in range(3)])
    cut(plates, (0, 0, .02), (0, 0, 1))
    wings = joinall([fuse([sph((s * .09, .2, -.16), (.08, .2, .03), rot=(.15, 0, s * .2))], .01, 2, 120) for s in (1, -1)])
    vest = fuse([sph((0, .2, .07), (.12, .13, .07))], .012, 2, 120)
    cut(vest, (0, .2, .05), (0, 0, -1))
    part(id + 'Torso', [(SKIN, thor), (SUIT, plates, 500), (GLOW, wings), (STRIPE, vest)])
    arms(id, 'bug', 1.0, handC=DARK)
    C = (0, r * .95, .03)
    hd = fuse([sph(C, (r * .95, r * .85, r * 1.05)), sph((0, r * .55, r * .7), (r * .55, r * .38, r * .45))], r * .04, 5, 520)
    mand = joinall([cyl((s * r * .3, r * .38, r * .9), (s * r * .05, r * .28, r * 1.35), r * .09, r * .015, 8) for s in (1, -1)])
    stripe = fuse([sph((0, r * 1.55, -r * .1), (r * .2, r * .12, r * .9))], r * .03, 2, 140)
    helm = fuse([sph((0, r * 1.1, -r * .1), (r * 1.02, r * .72, r * 1.0))], r * .04, 3, 360)
    cut(helm, (0, r * 1.1, r * .45), (0, -.2, 1)); cut(helm, (0, r * .75, 0), (0, -1, 0))
    part(id + 'Head', [(SKIN, hd), (DARK, mand), (STRIPE, stripe), (SUIT, helm)])
    feel = joinall([skin([([(s * r * .3, 0, 0), (s * r * .55, r * .7, r * .3), (s * r * .85, r * 1.3, r * .2)], [r * .05, r * .035, r * .025], None)]) for s in (1, -1)] +
                   [sph((s * r * .85, r * 1.32, r * .2), r * .1, seg=10, rings=6) for s in (1, -1)])
    part(id + 'Top', [(DARK, feel, 700)])
    finish(id, r, (0, .42, .02), (.19, .31, 0), eyes=[(r * .42, r * 1.0, .95, None), (-r * .42, r * 1.0, .95, None), (r * .3, r * .72, .62, None), (-r * .3, r * .72, .62, None)],
           top=(0, r * 1.55, r * .35), topK='feel', bug=1)

# ---------------------------------------------------------------- MAGMOR: heavyweight lava golem, horns and glowing cracks
def magmor():
    id = 'magmor'; r = .3
    hips(id, 1.25, legC=SKIN, bootC=SKIN, feet='blob', thin=1.15)
    rock = fuse([ico((0, .2, 0), .25, 2, .12, 3), ico((.2, .33, 0), .14, 1, .2, 4), ico((-.2, .33, 0), .14, 1, .2, 5), ico((0, .05, 0), .17, 1, .15, 6)], .02, 2, 520)
    cracks = joinall([cyl(a, b, .016, .01, 6) for a, b in (((.05, .35, .2), (.12, .15, .2)), ((-.1, .3, .19), (-.04, .08, .2)), ((.12, .15, .2), (.02, .02, .17)), ((-.18, .25, .12), (-.2, .1, .1)))])
    core = sph((0, .22, .2), (.06, .06, .03), seg=12, rings=8)
    belt = torus((0, .07, 0), .2, .035, s=(1, 1, .85), seg=20, rseg=5)
    part(id + 'Torso', [(SKIN, rock), (GLOW, cracks), (GLOW, core), (ACC, belt)])
    arms(id, 'rock', 1.35)
    C = (0, r * .8, .02)
    hd = fuse([ico(C, r * .95, 2, .1, 11), ico((0, r * .4, r * .45), r * .55, 1, .15, 12)], r * .05, 2, 520)
    brow = fuse([ico((s * r * .35, r * 1.08, r * .7), r * .26, 1, .2, 13 + (s > 0)) for s in (1, -1)], r * .04, 1, 200)
    horns = joinall([skin([([(s * r * .7, r * 1.2, 0), (s * r * 1.05, r * 1.5, -r * .1), (s * r * 1.15, r * 1.95, -r * .3)], [r * .17, r * .11, r * .03], None)]) for s in (1, -1)])
    maw = fuse([sph((0, r * .35, r * .82), (r * .42, r * .13, r * .12))], r * .03, 2, 140)
    eyeglow = joinall([sph((s * r * .33, r * .9, r * .86), (r * .13, r * .08, r * .06), seg=12, rings=6) for s in (1, -1)])
    crown = joinall([cyl((r * .45 * math.cos(a), r * 1.45, r * .45 * math.sin(a) - r * .1), (r * .5 * math.cos(a), r * 1.75, r * .5 * math.sin(a) - r * .1), r * .08, r * .01, 6) for a in (0.6, 1.57, 2.5)])
    part(id + 'Head', [(SKIN, hd), (DARK, brow), (HAIR, horns), (GLOW, maw), (GLOW, eyeglow), (ACC, crown)])
    finish(id, r, (0, .42, .02), (.32, .3, 0), eyes=None, golem=1)

# ---------------------------------------------------------------- kart bodies
def kstd():
    tub = fuse([sph((0, .4, .82), (.44, .18, .6)), sph((0, .34, 1.28), (.34, .12, .28)), sph((0, .28, -.05), (.48, .1, 1.0)),
                sph((0, .52, -.88), (.5, .22, .38)), sph((0, .46, -1.1), (.42, .18, .22))], .02, 6, 900)
    cut(tub, (0, .22, 0), (0, -1, 0))
    pods = [dec(p_, 260) for p_ in both(lambda: skin([([(.6, .34, -.5), (.63, .37, -.1), (.62, .37, .28), (.57, .34, .52)], [.1, .14, .14, .08], None)], sub=2))]
    stripe = both(lambda: box((.64, .52, -.05), (.04, .012, .6), bevel=.004, seg=1))
    spine = box((0, .58, .8), (.14, .02, .86), bevel=.006, seg=1, rot=(-.06, 0, 0))
    floor = box((0, .18, 0), (1.2, .05, 2.3), bevel=.02, seg=2)
    fb = joinall([box((0, .24, 1.56), (1.26, .06, .2), bevel=.022, seg=2)] + [box((s * .64, .29, 1.55), (.035, .13, .24), bevel=.01, seg=1) for s in (1, -1)])
    rb = cyl((-.76, .38, -1.36), (.76, .38, -1.36), .055, .055, 10)
    foil = [(-.2, 0), (-.12, .045), (.02, .055), (.2, .01), (.2, -.005), (.02, .0), (-.12, -.02)]
    wing = prism(foil, 1.4)
    for v in wing.data.vertices:
        a = BK.A(v.co); v.co = BK.B((a.z, a.y + 1.1, a.x - 1.22))
    fix_normals(wing)
    plates = []
    for s in (1, -1):
        o = prism([(-.24, -.12), (.2, -.09), (.22, .1), (-.22, .08)], .03)
        for v in o.data.vertices:
            a = BK.A(v.co); v.co = BK.B((s * .72 + a.z, a.y + 1.08, a.x - 1.22))
        fix_normals(o); plates.append(o)
    struts = joinall([cyl((s * .36, .6, -1.12), (s * .4, 1.08, -1.22), .03, .03, 8) for s in (1, -1)])
    seat = fuse([sph((0, .44, -.3), (.26, .06, .26)), sph((0, .72, -.5), (.26, .3, .07), rot=(-.2, 0, 0))] + [sph((s * .25, .54, -.36), (.04, .12, .2)) for s in (1, -1)], .015, 3, 300)
    eng = joinall([box((0, .64, -1.05), (.5, .22, .3), bevel=.03, seg=1)] + [cyl((x, .76, -1.0), (x, .84, -1.0), .05, .05, 8) for x in (-.15, 0, .15)])
    pipes = joinall([cyl((s * .26, .58, -1.15), (s * .28, .58, -1.5), .055, .065, 12) for s in (1, -1)])
    col = cyl((0, .46, .62), (0, .8, .42), .03, .03, 8)
    lamps = joinall([sph((s * .2, .36, 1.5), (.08, .04, .03), seg=10, rings=6) for s in (1, -1)])
    part('kStd', [(SUIT, tub), (SUIT, pods[0]), (SUIT, pods[1]), (STRIPE, stripe[0]), (STRIPE, stripe[1]), (STRIPE, spine), (DARK, floor), (DARK, fb), (METAL, rb),
                  (SUIT, wing), (STRIPE, plates[0]), (STRIPE, plates[1]), (DARK, struts), (DARK, seat), (DARK, eng), (METAL, pipes), (DARK, col), (GLOW, lamps)])
    wheel('sStd', .19)
    KMETA['std'] = {'seat': [0, .5, -.34], 'grip': [0, .86, .38], 'tilt': -.95, 'gripW': .17, 'steer': 'wheel', 'ax': [.8, .98, -.95], 'n': 4, 'exh': [.27, .58, -1.5], 'glider': [0, 2.2, -.35]}

def wheel(name, R):
    rim = torus((0, 0, 0), R, R * .17, rot=(PI / 2, 0, 0), seg=26, rseg=8)
    hub = cyl((0, 0, -.03), (0, 0, .03), R * .3, R * .3, 16)
    spokes = joinall([box((0, 0, 0), (R * 1.8, R * .12, .02))] + [box((0, -R * .45, 0), (R * .12, R * .9, .02))])
    badge = cyl((0, 0, .03), (0, 0, .045), R * .2, R * .2, 14)
    part(name, [(DARK, rim), (METAL, hub), (METAL, spokes), (STRIPE, badge)])

def kbike():
    # a feet-forward hover cruiser: long low tank, front fairing that hides the legs, tail fin and twin glow strips
    tank = fuse([sph((0, .62, .45), (.22, .2, .55)), sph((0, .5, 1.0), (.2, .14, .34)), sph((0, .46, -.4), (.2, .14, .5)), sph((0, .58, -1.0), (.18, .16, .3))], .02, 6, 760)
    fair = fuse([sph((0, .66, 1.18), (.27, .2, .24)), sph((0, .8, 1.04), (.24, .12, .18))], .02, 5, 420)
    cut(fair, (0, .66, .95), (0, 0, -1))
    screen = fuse([sph((0, 1.0, 1.08), (.26, .18, .05), rot=(-.6, 0, 0))], .012, 2, 120)
    fork = joinall([cyl((s * .14, .42, 1.0), (s * .14, .95, 1.2), .03, .03, 8) for s in (1, -1)])
    swing = joinall([cyl((s * .12, .42, -.95), (s * .12, .5, -.3), .04, .04, 8) for s in (1, -1)])
    fin = prism([(-.1, 0), (.25, 0), (.0, .42), (-.18, .38)], .04)
    for v in fin.data.vertices:
        a = BK.A(v.co); v.co = BK.B((a.z, a.y + .66, a.x - 1.05))
    fix_normals(fin)
    seat = fuse([sph((0, .66, -.32), (.24, .06, .3)), sph((0, .86, -.62), (.22, .2, .06), rot=(-.3, 0, 0))], .014, 3, 260)
    strips = both(lambda: box((.215, .52, .2), (.012, .03, 1.2), seg=1))
    pegs = joinall([cyl((s * .1, .32, .72), (s * .3, .3, .72), .025, .025, 8) for s in (1, -1)])
    engine = joinall([cyl((-.24, .34, -.05), (.24, .34, -.05), .15, .15, 18, bevel=.02)] + [cyl((s * .26, .34, -.05), (s * .3, .34, -.05), .1, .1, 16) for s in (1, -1)])
    pipes = joinall([cyl((s * .17, .36, -.3), (s * .2, .4, -1.3), .045, .05, 10) for s in (1, -1)])
    lamp = sph((0, .72, 1.44), (.12, .07, .03), seg=12, rings=6)
    part('kBike', [(SUIT, tank), (SUIT, fair), (GLOW, screen), (METAL, fork), (METAL, swing), (STRIPE, fin), (DARK, seat), (GLOW, strips[0]), (GLOW, strips[1]), (DARK, pegs), (DARK, engine), (METAL, pipes), (GLOW, lamp)])
    # handlebar: pivots about the steering column (origin), grips at x = +-.3
    bar = joinall([cyl((-.32, .02, -.04), (.32, .02, -.04), .022, .022, 10), cyl((0, -.12, .02), (0, .02, -.04), .03, .03, 8)])
    grips = joinall([cyl((s * .24, .02, -.04), (s * .34, .02, -.04), .032, .032, 10) for s in (1, -1)])
    dash = box((0, .02, .04), (.16, .04, .1), bevel=.01, seg=1)
    part('sBike', [(METAL, bar), (DARK, grips), (GLOW, dash)])
    KMETA['bike'] = {'seat': [0, .7, -.32], 'grip': [0, 1.0, .4], 'tilt': 0, 'gripW': .3, 'steer': 'bar', 'ax': [0, 1.0, -.95], 'n': 2, 'exh': [.2, .4, -1.3], 'glider': [0, 2.3, -.4], 'lean': .32}

def kbuggy():
    hull = fuse([sph((0, .5, .7), (.5, .16, .55)), sph((0, .42, 0), (.56, .12, 1.0)), sph((0, .56, -.9), (.52, .2, .36))], .02, 6, 800)
    cut(hull, (0, .3, 0), (0, -1, 0))
    skid = box((0, .32, .2), (.9, .04, 1.9), bevel=.02, seg=1)
    cage = []
    for s in (1, -1):
        cage += [cyl((s * .48, .5, .55), (s * .42, 1.45, -.05), .04, .04, 8), cyl((s * .48, .52, -.75), (s * .42, 1.45, -.4), .04, .04, 8),
                 cyl((s * .42, 1.45, -.05), (s * .42, 1.45, -.4), .04, .04, 8), cyl((s * .55, .55, .9), (s * .55, .55, -.9), .035, .035, 8)]
    cage += [cyl((.42, 1.45, -.05), (-.42, 1.45, -.05), .04, .04, 8), cyl((.42, 1.45, -.4), (-.42, 1.45, -.4), .04, .04, 8)]
    roof = box((0, 1.5, -.22), (.86, .03, .4), bevel=.01, seg=1)
    lights = joinall([cyl((x, 1.56, -.05), (x, 1.56, .02), .07, .07, 12) for x in (-.27, -.09, .09, .27)])
    bump = joinall([cyl((-.62, .42, 1.3), (.62, .42, 1.3), .05, .05, 10)] + [cyl((s * .4, .42, 1.3), (s * .35, .5, .95), .04, .04, 8) for s in (1, -1)])
    guards = [torus((s * .88, .42, z), .56, .045, rot=(0, 0, PI / 2), s=(1, 3.2, 1), seg=24, rseg=6) for s in (1, -1) for z in (1.0, -.95)]
    for g in guards: cut(g, (0, .5, 0), (0, -1, 0))
    seat = fuse([sph((0, .5, -.3), (.26, .06, .26)), sph((0, .78, -.5), (.26, .3, .07), rot=(-.2, 0, 0))], .015, 3, 280)
    eng = joinall([box((0, .72, -1.08), (.56, .3, .34), bevel=.03, seg=1)] + [cyl((x, .9, -1.08), (x, 1.05, -1.1), .045, .04, 8) for x in (-.18, 0, .18)])
    snork = cyl((.3, .9, -1.2), (.3, 1.3, -1.25), .05, .05, 10)
    col = cyl((0, .55, .62), (0, .86, .42), .03, .03, 8)
    spare = torus((0, .78, -1.35), .26, .09, rot=(PI / 2, 0, 0), seg=20, rseg=7)
    part('kBuggy', [(SUIT, hull), (DARK, skid), (METAL, joinall(cage)), (STRIPE, roof), (GLOW, lights), (METAL, bump)] + [(SUIT, g) for g in guards] +
         [(DARK, seat), (DARK, eng), (METAL, snork), (DARK, col), (DARK, spare)])
    wheel('sBuggy', .2)
    KMETA['buggy'] = {'seat': [0, .56, -.34], 'grip': [0, .92, .38], 'tilt': -.95, 'gripW': .18, 'steer': 'wheel', 'ax': [.88, 1.0, -.95], 'n': 4, 'exh': [.3, 1.3, -1.25], 'stack': 1, 'glider': [0, 2.4, -.35]}

DRIVERS = {'rio': rio, 'vexa': vexa, 'brass': brass, 'nova': nova, 'torq': torq, 'gloop': gloop, 'skitter': skitter, 'magmor': magmor}

def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    names = [a for a in sys.argv[1:] if a in DRIVERS] or list(DRIVERS)
    for n in names: DRIVERS[n]()
    if 'nokart' not in sys.argv: kstd(); kbike(); kbuggy()
    obs = [o for o, _ in PARTS.values()]
    for o in obs: o.hide_render = True
    for o in obs:
        o.hide_render = False; K.bake_ao([o], samples=int(os.environ.get('GP_AO', 24))); o.hide_render = True
    kit = {}; total = 0
    for name, (o, flat) in PARTS.items():
        kit[name] = BK.pack(o, flat); total += tri_count(o)
        print(name, tri_count(o), 'tris')
    print('total', total, 'tris')
    js = ('// Generated by tools/blender/gpkit.py in Blender ' + bpy.app.version_string + '. Do not edit by hand.\n'
          '// The KART GRAND PRIX drivers and kart bodies as rigid sculpted parts with pivots at their joints (hips, torso, head,\n'
          '// arms, top piece; kart body + steering): quantised positions (p), area-weighted normals (N), baked ambient occlusion (a),\n'
          '// palette slot per vertex (s), triangles (i). Left arm only; the game mirrors it. Axes: x = left, y = up, z = forward.\n'
          'export const GPPARTS=' + json.dumps(kit, separators=(',', ':')) + ';\n'
          'export const GPDRIVER_META=' + json.dumps(META, separators=(',', ':')) + ';\n'
          'export const GPKART_META=' + json.dumps(KMETA, separators=(',', ':')) + ';\n')
    out = os.environ.get('GP_OUT') or os.path.join(K.ROOT, 'js', 'chars3d', 'gpdrivers.js')
    with open(out, 'w') as f: f.write(js)
    print(out, len(js) // 1024, 'KB')

if __name__ == '__main__':
    main()
