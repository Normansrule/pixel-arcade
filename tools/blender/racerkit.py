# Pixel Arcade racer kit, built in Blender (bpy 5.x):  python3 tools/blender/racerkit.py  -> js/chars3d/racers.js
# The eight original CRITTER KART drivers (kart/), sculpted for the driving seat: big expressive heads in open-face racing
# helmets, padded race suits, gloved hands that grip the wheel. Every driver is a set of rigid parts with the pivot at the
# joint so the game can lean the torso into turns, swing the head round to look back, wave both arms to celebrate and run
# two-bone IK so the gloves stay on a turning wheel:
#   Hips  (seat origin: pelvis, thighs, shins, boots on the pedals)      Torso (pivot at the waist)
#   Head  (pivot at the neck; skull, muzzle, helmet shell, visor peak)   ArmU / ArmF (shoulder / elbow, left side only)
#   Ear   (optional, pivot at the root, left only; the game mirrors)     Tail (optional, pivot at the root)
# Organic masses are unions of ellipsoids fused by a voxel Remesh and relaxed by Smooth; helmets are cut sphere shells given
# thickness by Solidify; gear stays separate so colour borders are crisp. Each piece carries a palette slot, parts are
# decimated, joined and their ambient occlusion baked in Cycles into vertex colours (same packing as the brawler kit).
# Authoring axes: x = the driver's left, y = up, z = forward (three.js axes). Blender sees (x, -z, y).
#   python3 tools/blender/racerkit.py foxy hoot   builds just those drivers into $RACER_OUT (a scratch preview file).
import bpy, sys, os, math, json
from mathutils import Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import charkit as K
import brawlkit as BK
from brawlkit import sph, cyl, box, torus, lathe, skin, fuse, cut, both, joinall, dec, deform, fin, prism, star, apply_mods, fix_normals, surface_z, tri_count

# palette slots (the game maps them per driver)
SUIT, TRIM, FUR, GLOW, FUR2, GLOVE, BOOT, WHITE, DARK, HELM, BEAK, STRIPE = range(12)
PI = math.pi
PARTS = BK.PARTS
META = {}

def part(name, pieces):
    return BK.part(name, pieces)

# shared proportions (metres at kart scale). Origin = top of the seat cushion under the hips.
TORSO_Y = .1           # waist pivot above the seat
NECK = (0, .36, .02)   # head pivot in torso space
SH = (.2, .29, 0)      # left shoulder in torso space
UPA, FOA = .26, .25    # upper arm, forearm (to the grip centre)

def shell(c, r, cuts, thick, seg=30, rings=18):
    """a helmet shell: a sphere cut open by planes [(point, normal)], thickened inward."""
    o = sph(c, r, seg=seg, rings=rings)
    for pt, n in cuts: cut(o, pt, n, fill=False)
    so = o.modifiers.new('so', 'SOLIDIFY'); so.thickness = thick; so.offset = -1; so.use_rim = True
    apply_mods(o); fix_normals(o)
    for p in o.data.polygons: p.use_smooth = True
    return o

# ---------------------------------------------------------------- body parts shared by every driver
def hips(id, chunky=1.0, legC=SUIT):
    k = chunky
    pel = fuse([sph((0, .07, -.02), (.17 * k, .1, .15 * k)), sph((0, .02, .06), (.16 * k, .07, .12))], .016, 4, 160)
    legs = []
    for s in (1, -1):
        legs.append(skin([([(s * .09, .05, .02), (s * .1, .06, .2), (s * .1, .04, .36), (s * .1, -.12, .46), (s * .1, -.22, .52)],
                           [.075 * k, .07 * k, .062 * k, .055 * k, .05 * k], None)]))
    lg = dec(fuse(legs, .016, 3), 220)
    boots = []
    for s in (1, -1):
        b = fuse([sph((s * .1, -.24, .56), (.068, .06, .1)), sph((s * .1, -.25, .64), (.064, .05, .08))], .012, 2)
        deform(b, lambda p: Vector((p.x, max(p.y, -.29), p.z)))
        boots.append(dec(b, 90))
    soles = joinall([deform(sph((s * .1, -.285, .6), (.07, .018, .12), seg=12, rings=5), lambda p: Vector((p.x, max(p.y, -.3), p.z))) for s in (1, -1)])
    knees = joinall([sph((s * .1, .05, .36), (.064, .058, .058), seg=8, rings=5) for s in (1, -1)])
    belt = torus((0, .1, 0), .17 * k, .016, s=(1, 1.6, .9 * k), seg=14, rseg=4)
    part(id + 'Hips', [(SUIT, pel), (legC, lg), (BOOT, boots[0]), (BOOT, boots[1]), (DARK, soles, 60), (legC, knees), (TRIM, belt)])

def torso(id, chest=1.0, belly=0.0, panel=WHITE, extra=()):
    c = chest
    obs = [sph((0, .2, -.01), (.19 * c, .15, .15 * c)), sph((0, .07, 0), (.165 * c, .1, .135 * c))]
    for s in (1, -1): obs.append(sph((s * .16 * c, .27, -.01), (.09, .07, .09)))
    if belly: obs.append(sph((0, .1, .07), (.15 * belly, .12, .1 * belly)))
    t = fuse(obs, .013, 6, 420)
    pan = fuse([sph((0, .19, .08 * c + .02), (.12 * c, .11, .08))], .012, 3, 120)
    cut(pan, (0, .19, .085 * c), (0, 0, -1))
    num = cyl((0, .2, .14 * c + .005), (0, .2, .16 * c + .01), .06, .058, 14)
    collar = lathe([(.09, .3), (.12, .33), (.115, .37), (.085, .375), (.075, .34)], c=(0, 0, 0), seg=14)
    zipr = box((0, .1, .145 * c), (.012, .12, .01), seg=1)
    harness = joinall([cyl((s * .09, .33, .06), (s * .075, .06, .14 * c), .014, .014, 6) for s in (1, -1)])
    pads = both(lambda: fuse([sph((.17 * c, .28, -.01), (.085, .055, .09))], .014, 2, 60))
    part(id + 'Torso', [(SUIT, t), (panel, pan), (STRIPE, num), (TRIM, collar), (DARK, zipr), (DARK, harness), (TRIM, pads[0]), (TRIM, pads[1])] + list(extra))

def arms(id, kind='paw', puff=1.0):
    """upper arm along -y from the shoulder, forearm along -y from the elbow ending in a gloved fist at -FOA."""
    if kind == 'wing':
        au = fuse([sph((0, -.04, 0), (.06, .09, .05)), sph((0, -.15, -.01), (.05, .1, .04))], .012, 3, 160)
    else:
        au = skin([([(0, .02, 0), (0, -.12, 0), (0, -UPA, 0)], [.055 * puff, .05 * puff, .045 * puff], None)])
    sp = fuse([sph((0, 0, 0), (.07 * puff, .06, .07 * puff))], .012, 2, 80)
    part(id + 'ArmU', [(SUIT, au, 130), (TRIM, sp)])
    sl = skin([([(0, .02, 0), (0, -.1, 0), (0, -FOA * .62, 0)], [.045, .043, .04], None)])
    cuff = lathe([(.045, -FOA * .56), (.06, -FOA * .58), (.064, -FOA * .7), (.05, -FOA * .74), (.044, -FOA * .72)], seg=10)
    fist = fuse([sph((0, -FOA, 0), (.052, .055, .058)),
                 sph((0, -FOA - .035, .02), (.046, .03, .055)),            # curled fingers
                 sph((-.03, -FOA + .015, .035), (.022, .03, .025))], .009, 3, 160)  # thumb on top
    knuck = joinall([sph((x, -FOA - .05, .03), .013, seg=6, rings=4) for x in (-.025, 0, .025)])
    part(id + 'ArmF', [(SUIT, sl, 90), (GLOVE, cuff), (GLOVE, fist), (TRIM, knuck)])

def helmet(r, c=(0, 0, 0), face=.28, back=0.0, low=.18, stripe=True, holes=None):
    """open-face helmet shell around a skull of radius r centred at c; returns [(slot, obj)]."""
    cx, cy, cz = c
    R = r * 1.1
    cuts = [((cx, cy - r * face, cz + r * .25), (0, -.62, .78)),     # face opening
            ((cx, cy - r * low * 3.2, cz), (0, -1, 0))]               # neck line
    if back: cuts.append(((cx, cy, cz - r * back), (0, 0, -1)))
    sh = shell((cx, cy + r * .04, cz - r * .04), (R, R * .97, R * 1.02), cuts, r * .08)
    out = [(HELM, sh, 520)]
    peak = fuse([sph((cx, cy + r * .52, cz + r * .86), (r * .62, r * .1, r * .3))], r * .04, 2, 120)
    cut(peak, (cx, cy + r * .5, cz + r * .7), (0, 0, -1))
    out.append((DARK, peak))
    rim = torus((cx, cy + r * .1, cz + r * .5), r * .78, r * .045, rot=(.9, 0, 0), s=(1.02, 1, .9), seg=26, rseg=6)
    cut(rim, (cx, cy - r * .55, cz), (0, -1, 0)); cut(rim, (cx, cy + r * .05, cz - r * .15), (0, 0, -1))
    out.append((TRIM, rim, 120))
    if stripe:
        st = shell((cx, cy + r * .04, cz - r * .04), (R * 1.012, R * .985, R * 1.03), cuts + [((cx + r * .13, 0, 0), (1, 0, 0)), ((cx - r * .13, 0, 0), (-1, 0, 0))], r * .03)
        out.append((STRIPE, st, 140))
    for s in (1, -1):
        out.append((DARK, cyl((cx + s * R * .86, cy - r * .35, cz + r * .05), (cx + s * R * .5, cy - r * .9, cz + r * .35), r * .03, r * .03, 6)))
        out.append((TRIM, cyl((cx + s * R * .95, cy - r * .15, cz), (cx + s * R * 1.02, cy - r * .15, cz), r * .16, r * .14, 14)))
    return out

def finish(id, r, eye, mouth, cranium=(0, 0, 0), **kw):
    hd = PARTS[id + 'Head'][0]
    ex, ey, es = eye
    ez = surface_z(hd, ex, ey)
    m = {'hr': r, 'eye': [round(ex, 4), round(ey, 4), round(ez, 4), es], 'neck': list(NECK), 'torsoY': TORSO_Y, 'sh': list(SH), 'upA': UPA, 'foA': FOA,
         'skull': [round(v, 4) for v in cranium]}
    if mouth is not None: m['mouth'] = [round(mouth[0], 4), round(mouth[1], 4), round(surface_z(hd, 0, mouth[1]) if mouth[2] is None else mouth[2], 4), mouth[3]]
    m.update(kw); META[id] = m

def rd(v): return [round(x, 4) for x in v]

# ---------------------------------------------------------------- FOXY: the all-rounder fox
def foxy():
    id = 'foxy'; r = .3; C = (0, r * .98, .01)
    hips(id); torso(id); arms(id)
    sk = fuse([sph(C, (r, r * .92, r * .95)),
               sph((0, r * .66, r * .55), (r * .5, r * .38, r * .5)),
               sph((0, r * .6, r * 1.0), (r * .24, r * .2, r * .42))] +
              [sph((s * r * .72, r * .58, r * .25), (r * .34, r * .3, r * .3)) for s in (1, -1)], r * .04, 5, 640)
    muz = fuse([sph((0, r * .5, r * .82), (r * .32, r * .18, r * .4))] + [sph((s * r * .78, r * .5, r * .3), (r * .26, r * .2, r * .22)) for s in (1, -1)], r * .04, 3, 260)
    nose = sph((0, r * .66, r * 1.38), (r * .11, r * .085, r * .08), seg=12, rings=8)
    part(id + 'Head', [(FUR, sk), (FUR2, muz), (DARK, nose)] + helmet(r, C, face=.25))
    # tall ear (left), root at the origin, poking out through the helmet
    e = fuse([sph((0, r * .3, 0), (r * .27, r * .36, r * .12)), cyl((0, r * .4, 0), (0, r * .98, 0), r * .2, r * .02, 12)], r * .03, 2, 200)
    ein = sph((0, r * .36, r * .075), (r * .15, r * .3, r * .05), seg=12, rings=8)
    tip = cyl((0, r * .76, 0), (0, r * 1.04, 0), r * .085, r * .006, 10)
    part(id + 'Ear', [(FUR, e), (FUR2, ein), (DARK, tip)])
    t = fuse([sph((0, .04, -.1), (.08, .08, .13)), sph((0, .1, -.24), (.11, .1, .15)), sph((0, .16, -.38), (.09, .09, .11))], .014, 5, 260)
    tt = sph((0, .19, -.47), (.07, .07, .07), seg=14, rings=9)
    part(id + 'Tail', [(FUR, t), (FUR2, tt)])
    finish(id, r, (r * .38, r * 1.0, 1.0), (0, r * .36, None, .9), C,
           ears=[[rd((r * .56, r * 1.82, -r * .08)), [-.12, 0, -.38]]], tail=rd((0, .1, -.16)), tailK='bush')

# ---------------------------------------------------------------- CROAK: the frog with the explosive start
def croak():
    id = 'croak'; r = .3; C = (0, r * .82, .02)
    hips(id, 1.0); torso(id, 1.02, belly=1.0, panel=FUR2); arms(id)
    sk = fuse([sph(C, (r * 1.22, r * .76, r * 1.0)), sph((0, r * .5, r * .3), (r * 1.15, r * .45, r * .82))] +
              [sph((s * r * .5, r * 1.36, r * .35), (r * .36, r * .34, r * .34)) for s in (1, -1)], r * .04, 5, 640)
    bel = fuse([sph((0, r * .4, r * .45), (r * .95, r * .3, r * .62))], r * .04, 3, 220)
    cut(bel, (0, r * .52, 0), (0, 1, 0))
    cheeks = joinall([sph((s * r * .82, r * .55, r * .62), (r * .16, r * .1, r * .06), seg=10, rings=6) for s in (1, -1)])
    nost = joinall([sph((s * r * .14, r * .86, r * 1.0), r * .035, seg=6, rings=4) for s in (1, -1)])
    # a cut-down skid lid: the shell sits behind the big eye domes, a visor band runs between them
    hel = shell((0, r * .9, -r * .1), (r * 1.18, r * .85, r * 1.0), [((0, 0, r * .25), (0, 0, 1)), ((0, r * .4, 0), (0, -1, 0))], r * .08)
    band = torus((0, r * 1.05, r * .05), r * 1.12, r * .06, s=(1, .6, .9), rot=(-.25, 0, 0), seg=26, rseg=6)
    cut(band, (0, 0, r * .55), (0, 0, 1))
    st = shell((0, r * .9, -r * .1), (r * 1.2, r * .87, r * 1.02), [((0, 0, r * .25), (0, 0, 1)), ((0, r * .4, 0), (0, -1, 0)), ((r * .12, 0, 0), (1, 0, 0)), ((-r * .12, 0, 0), (-1, 0, 0))], r * .03)
    part(id + 'Head', [(FUR, sk), (FUR2, bel), (BEAK, cheeks), (DARK, nost), (HELM, hel, 420), (STRIPE, st, 120)])
    finish(id, r, (r * .5, r * 1.36, 1.25), (0, r * .52, r * 1.02, 1.6), C, mouthK='wide')

# ---------------------------------------------------------------- WADDLE: the slippery penguin
def waddle():
    id = 'waddle'; r = .3; C = (0, r * .98, 0)
    hips(id, 1.05, legC=SUIT); torso(id, 1.06, belly=1.0, panel=FUR2); arms(id, 'wing')
    sk = fuse([sph(C, (r, r * .96, r * .96)), sph((0, r * .7, r * .15), (r * .9, r * .6, r * .7))], r * .04, 5, 640)
    face = fuse([sph((0, r * .82, r * .6), (r * .74, r * .6, r * .5))], r * .04, 3, 280)
    cut(face, (0, r * .82, r * .55), (0, 0, -1))
    beak = joinall([cyl((0, r * .7, r * .9), (0, r * .64, r * 1.42), r * .18, r * .02, 14), cyl((0, r * .58, r * .88), (0, r * .58, r * 1.25), r * .12, r * .02, 12)])
    part(id + 'Head', [(FUR, sk), (FUR2, face), (BEAK, beak)] + helmet(r, C, face=.3))
    t = fuse([sph((0, .02, -.1), (.1, .04, .1))], .012, 2, 80)
    part(id + 'Tail', [(FUR, t)])
    finish(id, r, (r * .34, r * 1.0, .95), (0, r * .52, None, .7), C, tail=rd((0, .02, -.14)), tailK='stub', beakMouth=1)

# ---------------------------------------------------------------- BAMBOO: the heavyweight panda
def bamboo():
    id = 'bamboo'; r = .32; C = (0, r * .98, 0)
    hips(id, 1.15, legC=SUIT); torso(id, 1.12, belly=1.1, panel=FUR); arms(id, 'paw', 1.15)
    sk = fuse([sph(C, (r * 1.04, r * .94, r * .96)), sph((0, r * .62, r * .5), (r * .5, r * .36, r * .45))] +
              [sph((s * r * .62, r * .55, r * .3), (r * .34, r * .3, r * .3)) for s in (1, -1)], r * .04, 5, 640)
    patches = joinall([deform(sph((s * r * .36, r * .98, r * .78), (r * .22, r * .28, r * .14), rot=(0, 0, s * .55), seg=14, rings=9), lambda p: p) for s in (1, -1)])
    nose = sph((0, r * .74, r * .98), (r * .12, r * .08, r * .07), seg=10, rings=6)
    part(id + 'Head', [(FUR, sk), (DARK, patches), (DARK, nose)] + helmet(r, C, face=.25))
    e = fuse([sph((0, r * .12, 0), (r * .24, r * .24, r * .14))], r * .03, 2, 120)
    part(id + 'Ear', [(DARK, e)])
    t = sph((0, .05, -.06), .06, seg=10, rings=7)
    part(id + 'Tail', [(FUR, t)])
    finish(id, r, (r * .36, r * .98, .95), (0, r * .5, None, .9), C, ears=[[rd((r * .78, r * 1.78, -r * .05)), [0, 0, -.4]]], tail=rd((0, .06, -.15)), tailK='stub')

# ---------------------------------------------------------------- THUMPER: the featherweight bunny
def thumper():
    id = 'thumper'; r = .29; C = (0, r * .98, 0)
    hips(id, .92); torso(id, .94); arms(id, 'paw', .92)
    sk = fuse([sph(C, (r, r * .95, r * .95)), sph((0, r * .6, r * .5), (r * .45, r * .34, r * .42))] +
              [sph((s * r * .62, r * .5, r * .32), (r * .3, r * .28, r * .28)) for s in (1, -1)], r * .04, 5, 640)
    muz = fuse([sph((s * r * .16, r * .55, r * .82), (r * .2, r * .17, r * .16)) for s in (1, -1)], r * .04, 2, 200)
    nose = sph((0, r * .68, r * .98), (r * .07, r * .055, r * .05), seg=10, rings=6)
    teeth = box((0, r * .37, r * .86), (r * .14, r * .14, r * .04), bevel=r * .02, seg=1)
    part(id + 'Head', [(FUR, sk), (FUR2, muz), (BEAK, nose), (WHITE, teeth)] + helmet(r, C, face=.28))
    e = fuse([sph((0, r * .62, 0), (r * .19, r * .7, r * .1))], r * .03, 3, 200)
    ein = sph((0, r * .62, r * .06), (r * .12, r * .55, r * .05), seg=12, rings=10)
    part(id + 'Ear', [(FUR, e), (BEAK, ein)])
    t = fuse([sph((0, .04, -.05), .075)], .012, 2, 90, .008, .02)
    part(id + 'Tail', [(FUR2, t)])
    finish(id, r, (r * .36, r * 1.0, 1.05), (0, r * .4, None, .7), C, ears=[[rd((r * .38, r * 1.75, -r * .1)), [-.15, 0, -.18]]], tail=rd((0, .06, -.17)), tailK='stub', earK='long')

# ---------------------------------------------------------------- SNAPPER: the top-speed croc
def snapper():
    id = 'snapper'; r = .29; C = (0, r * .9, -r * .1)
    hips(id, 1.05); torso(id, 1.04, belly=.9, panel=FUR2); arms(id)
    sk = fuse([sph(C, (r * .95, r * .8, r * .9)),
               sph((0, r * .62, r * .7), (r * .58, r * .3, r * .7)),
               sph((0, r * .6, r * 1.3), (r * .5, r * .24, r * .5))] +
              [sph((s * r * .42, r * 1.32, r * .5), (r * .3, r * .26, r * .3)) for s in (1, -1)] +
              [sph((s * r * .24, r * .82, r * 1.5), (r * .08, r * .06, r * .08)) for s in (1, -1)], r * .04, 5, 640)
    jaw = fuse([sph((0, r * .4, r * .9), (r * .52, r * .14, r * .78))], r * .035, 3, 260)
    teeth = joinall([cyl((s * r * .44 * (1 - k * .12), r * .5, r * (.45 + k * .22)), (s * r * .44 * (1 - k * .12), r * .38, r * (.47 + k * .22)), r * .05, r * .005, 6)
                     for s in (1, -1) for k in range(6)])
    scutes = joinall([sph((0, r * (1.62 - k * .05), -r * (.1 + k * .32)), (r * .08, r * .08, r * .12), seg=8, rings=5) for k in range(3)])
    hel = shell((0, r * 1.0, -r * .28), (r * 1.02, r * .9, r * .95), [((0, 0, r * .2), (0, 0, 1)), ((0, r * .45, 0), (0, -1, 0))], r * .08)
    st = shell((0, r * 1.0, -r * .28), (r * 1.04, r * .92, r * .97), [((0, 0, r * .2), (0, 0, 1)), ((0, r * .45, 0), (0, -1, 0)), ((r * .12, 0, 0), (1, 0, 0)), ((-r * .12, 0, 0), (-1, 0, 0))], r * .03)
    gog = joinall([torus((s * r * .42, r * 1.34, r * .72), r * .2, r * .05, rot=(PI / 2, 0, 0), seg=16, rseg=6) for s in (1, -1)])
    strap = torus((0, r * 1.25, r * .1), r * .85, r * .035, s=(1, 1, 1.05), rot=(-.12, 0, 0), seg=26, rseg=5)
    cut(strap, (0, 0, r * .72), (0, 0, 1))
    part(id + 'Head', [(FUR, sk), (FUR2, jaw), (WHITE, teeth), (FUR2, scutes), (HELM, hel, 420), (STRIPE, st, 120), (TRIM, gog, 120), (DARK, strap, 80)])
    t = fuse([sph((0, .04, -.12), (.09, .08, .14)), sph((0, .06, -.3), (.07, .06, .14)), sph((0, .07, -.46), (.045, .04, .12))], .013, 5, 300)
    ts = joinall([cyl((0, .1, -.1 - k * .11), (0, .14 - k * .01, -.12 - k * .11), .03, .004, 5) for k in range(4)])
    part(id + 'Tail', [(FUR, t), (FUR2, ts)])
    finish(id, r, (r * .42, r * 1.34, 1.0), (0, r * .48, r * 1.62, 1.0), C, tail=rd((0, .08, -.16)), tailK='croc', mouthK='snout')

# ---------------------------------------------------------------- HOOT: the smooth-handling owl
def hoot():
    id = 'hoot'; r = .31; C = (0, r * .96, 0)
    hips(id); torso(id, 1.04, belly=1.0, panel=FUR2); arms(id, 'wing')
    sk = fuse([sph(C, (r * 1.05, r * .95, r * .95)), sph((0, r * .62, r * .2), (r * .92, r * .55, r * .78))], r * .04, 5, 640)
    disc = fuse([sph((s * r * .36, r * .98, r * .48), (r * .42, r * .44, r * .4)) for s in (1, -1)], r * .04, 3, 320)
    cut(disc, (0, 0, r * .45), (0, 0, -1))
    beak = cyl((0, r * .78, r * .85), (0, r * .52, r * 1.08), r * .1, r * .015, 12)
    brow = joinall([cyl((s * r * .08, r * 1.2, r * .86), (s * r * .62, r * 1.34, r * .62), r * .06, r * .03, 8) for s in (1, -1)])
    part(id + 'Head', [(FUR, sk), (FUR2, disc), (BEAK, beak), (FUR, brow)] + helmet(r, C, face=.22))
    e = fuse([cyl((0, 0, 0), (r * .1, r * .4, -r * .05), r * .1, r * .02, 10)], r * .03, 1, 100)
    part(id + 'Ear', [(FUR, e)])
    t = joinall([fuse([sph((x * .05, .02, -.12), (.035, .015, .1), rot=(0, x * .35, 0))], .01, 1, 60) for x in (-1, 0, 1)])
    part(id + 'Tail', [(FUR, t)])
    finish(id, r, (r * .36, r * .98, 1.18), (0, r * .5, None, .5), C, ears=[[rd((r * .56, r * 1.86, -r * .05)), [-.2, 0, -.35]]], tail=rd((0, .04, -.13)), tailK='fan', beakMouth=1)

# ---------------------------------------------------------------- TRUFFLE: the sturdy pig
def truffle():
    id = 'truffle'; r = .31; C = (0, r * .96, 0)
    hips(id, 1.12); torso(id, 1.1, belly=1.15); arms(id, 'paw', 1.08)
    sk = fuse([sph(C, (r * 1.04, r * .92, r * .96))] + [sph((s * r * .6, r * .52, r * .38), (r * .36, r * .32, r * .32)) for s in (1, -1)] +
              [sph((0, r * .5, r * .5), (r * .6, r * .36, r * .5))], r * .04, 5, 640)
    snout = joinall([cyl((0, r * .62, r * .78), (0, r * .62, r * 1.12), r * .27, r * .24, 20)])
    nost = joinall([sph((s * r * .09, r * .63, r * 1.12), (r * .05, r * .07, r * .03), seg=8, rings=5) for s in (1, -1)])
    cheeks = joinall([sph((s * r * .62, r * .62, r * .6), (r * .14, r * .09, r * .06), seg=10, rings=6) for s in (1, -1)])
    part(id + 'Head', [(FUR, sk), (FUR2, snout), (DARK, nost), (BEAK, cheeks)] + helmet(r, C, face=.25))
    e = fuse([sph((0, r * .1, r * .1), (r * .24, r * .1, r * .3), rot=(-.6, 0, 0))], r * .03, 2, 140)
    ein = sph((0, r * .13, r * .12), (r * .16, r * .04, r * .22), rot=(-.6, 0, 0), seg=10, rings=6)
    part(id + 'Ear', [(FUR, e), (FUR2, ein)])
    t = torus((0, .05, -.06), .04, .014, rot=(0, 0, PI / 2), seg=14, rseg=6)
    part(id + 'Tail', [(FUR, t)])
    finish(id, r, (r * .38, r * 1.04, .95), (0, r * .3, None, .8), C, ears=[[rd((r * .72, r * 1.72, r * .05)), [.25, 0, -.75]]], tail=rd((0, .07, -.16)), tailK='curl', earK='flop')

# ---------------------------------------------------------------- the kart: one sculpted chassis shared by every driver
# (palette per driver: paint = suit slot, accent = stripe, trim, dark, chrome). Floor at y = 0, nose toward +z. Wheels,
# the steering wheel and the number plate stay procedural in the game so they can spin, turn and carry the name.
CHROME = 12
def kart():
    # nose fairing (hides the driver's legs) and the rear engine cover, joined by a low floor hull
    tub = fuse([sph((0, .42, .78), (.42, .2, .62)), sph((0, .38, 1.22), (.32, .14, .3)), sph((0, .3, 1.46), (.24, .08, .12)),
                sph((0, .3, -.05), (.44, .1, 1.05)), sph((0, .56, -.9), (.46, .24, .4)), sph((0, .5, -1.12), (.4, .2, .22))], .02, 6, 900)
    cut(tub, (0, .24, 0), (0, -1, 0))
    pods = both(lambda: skin([([(.57, .38, -.5), (.6, .41, -.1), (.59, .41, .25), (.55, .38, .5)], [.13, .19, .19, .12], None)], sub=2))
    pods = [dec(p_, 300) for p_ in pods]
    stripe = both(lambda: box((.6, .6, -.05), (.05, .012, .62), bevel=.004, seg=1))
    spine = box((0, .62, .78), (.12, .02, .9), bevel=.006, seg=1, rot=(-.08, 0, 0))
    intakes = both(lambda: torus((.55, .38, .55), .085, .025, rot=(PI / 2, 0, 0), seg=14, rseg=5))
    roundel = both(lambda: cyl((.77, .43, -.06), (.79, .43, -.06), .14, .14, 18))
    floor = box((0, .2, 0), (1.18, .05, 2.3), bevel=.02, seg=2)
    fb = joinall([box((0, .25, 1.56), (1.22, .06, .2), bevel=.022, seg=2)] + [box((s * .62, .29, 1.55), (.035, .13, .24), bevel=.01, seg=1) for s in (1, -1)])
    rb = cyl((-.74, .4, -1.36), (.74, .4, -1.36), .055, .055, 10)
    rbs = joinall([cyl((s * .55, .4, -1.36), (s * .5, .38, -1.05), .04, .04, 8) for s in (1, -1)])
    # rear wing: an airfoil slab on two struts, end plates in the paint
    foil = [(-.2, 0), (-.12, .045), (.02, .055), (.2, .01), (.2, -.005), (.02, .0), (-.12, -.02)]
    wing = prism([(z, y) for z, y in foil], 1.36, (0, 0, 0))
    wing.rotation_euler = (0, 0, 0)
    for v in wing.data.vertices:          # prism is extruded along z: re-map to x = span, (y, z) = profile
        a = BK.A(v.co); v.co = BK.B((a.z, a.y + 1.14, a.x - 1.2))
    fix_normals(wing)
    plates = joinall([prism([(-.24, -.14), (.22, -.1), (.24, .12), (-.22, .1)], .035, (0, 0, 0)) for s in (1,)])
    pl = []
    for s in (1, -1):
        o = prism([(-.24, -.12), (.2, -.09), (.22, .1), (-.22, .08)], .03, (0, 0, 0))
        for v in o.data.vertices:
            a = BK.A(v.co); v.co = BK.B((s * .7 + a.z, a.y + 1.12, a.x - 1.2))
        fix_normals(o); pl.append(o)
    bpy.data.objects.remove(plates)
    struts = joinall([cyl((s * .36, .62, -1.1), (s * .4, 1.12, -1.2), .03, .03, 8) for s in (1, -1)])
    # seat shell, headrest, engine and exhausts
    seat = fuse([sph((0, .46, -.3), (.25, .06, .25)), sph((0, .72, -.5), (.25, .3, .07), rot=(-.2, 0, 0))] + [sph((s * .24, .55, -.36), (.04, .12, .2)) for s in (1, -1)], .015, 3, 300)
    head = fuse([sph((0, 1.02, -.56), (.2, .09, .07), rot=(-.2, 0, 0))], .015, 2, 80)
    eng = joinall([box((0, .66, -1.06), (.5, .22, .3), bevel=.03, seg=1)] + [cyl((x, .78, -1.0), (x, .84, -1.0), .05, .05, 8) for x in (-.15, 0, .15)])
    pipes = joinall([cyl((s * .26, .6, -1.15), (s * .28, .6, -1.46), .055, .065, 12) for s in (1, -1)])
    tips = joinall([cyl((s * .28, .6, -1.46), (s * .28, .6, -1.49), .066, .06, 12) for s in (1, -1)])
    axles = joinall([cyl((-.72, .3, .85), (.72, .3, .85), .045, .045, 8), cyl((-.78, .38, -.75), (.78, .38, -.75), .055, .055, 8)])
    col = cyl((0, .5, .55), (0, .82, .35), .03, .03, 8)
    nose = sph((0, .33, 1.57), (.12, .05, .03), seg=12, rings=6)
    ntip = fuse([sph((0, .31, 1.47), (.25, .085, .13))], .015, 2, 120)
    cut(ntip, (0, .31, 1.38), (0, 0, -1))
    part('kartBody', [(SUIT, tub), (SUIT, pods[0]), (SUIT, pods[1]), (STRIPE, ntip), (DARK, intakes[0]), (DARK, intakes[1]),
                      (WHITE, roundel[0]), (WHITE, roundel[1]), (DARK, floor), (DARK, fb), (CHROME, rb), (CHROME, rbs), (SUIT, wing), (STRIPE, pl[0]), (STRIPE, pl[1]), (DARK, struts),
                      (DARK, seat), (STRIPE, head), (DARK, eng), (CHROME, pipes), (DARK, tips), (CHROME, axles), (DARK, col), (DARK, nose)])

RACERS = {'foxy': foxy, 'croak': croak, 'waddle': waddle, 'bamboo': bamboo, 'thumper': thumper, 'snapper': snapper, 'hoot': hoot, 'truffle': truffle}

def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    names = [a for a in sys.argv[1:] if a in RACERS] or list(RACERS)
    for n in names: RACERS[n]()
    if 'nokart' not in sys.argv: kart()
    obs = [o for o, _ in PARTS.values()]
    for o in obs: o.hide_render = True
    for o in obs:
        o.hide_render = False; K.bake_ao([o], samples=int(os.environ.get('RACER_AO', 24))); o.hide_render = True
    kit = {}; total = 0
    for name, (o, flat) in PARTS.items():
        kit[name] = BK.pack(o, flat); total += tri_count(o)
        print(name, tri_count(o), 'tris')
    print('total', total, 'tris')
    js = ('// Generated by tools/blender/racerkit.py in Blender ' + bpy.app.version_string + '. Do not edit by hand.\n'
          '// The CRITTER KART drivers as rigid sculpted parts with pivots at their joints (hips, torso, head, arms, ears, tail):\n'
          '// quantised positions (p), area-weighted normals (N), baked ambient occlusion (a), palette slot per vertex (s), triangles (i).\n'
          '// Left arm and ear only; the game mirrors them. Axes: x = the driver\'s left, y = up, z = forward; origin = the seat.\n'
          'export const RACERS=' + json.dumps(kit, separators=(',', ':')) + ';\n'
          'export const RACER_META=' + json.dumps(META, separators=(',', ':')) + ';\n')
    out = os.environ.get('RACER_OUT') or os.path.join(K.ROOT, 'js', 'chars3d', 'racers.js')
    with open(out, 'w') as f: f.write(js)
    print(out, len(js) // 1024, 'KB')
    if os.environ.get('RACER_BLEND'): bpy.ops.wm.save_as_mainfile(filepath=os.environ['RACER_BLEND'])

if __name__ == '__main__':
    main()
