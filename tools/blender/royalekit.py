# Pixel Arcade STORM ROYALE hero kit, built in Blender (bpy 5.x):  python3 tools/blender/royalekit.py  -> js/chars3d/royale.js
# Six original drop-in heroes for STORM ROYALE (royale/), chunky and readable from a third-person camera at 40 m:
#   astro  COMET RANGER   - a space ranger in a padded suit, open bubble helmet, chest console and a twin-tank jetpack
#   knight SIR PEBBLE     - a round little knight: plate cuirass, starred tabard, plumed open-face helm, shield on the back
#   berry  BERRY BUDDY    - a strawberry mascot: seeded fruit head with a leaf crown, overall costume, cartoon gloves, leaf satchel
#   tag    SPRAYCAN SKYE  - a street artist: hoodie, beanie, bandana, paint-splashed cargo pants, a pack full of spray cans
#   bot    UNIT KILO      - a boxy service robot with a screen face, aerial, ribbed joints and a battery backpack
#   scout  JUNO TRAIL     - an explorer: wide-brim hat, ponytail, pocket vest, rolled sleeves, tall boots and a bedroll pack
# plus a hang glider (sail and A-frame) that every hero flies with their own colours.
# Every hero is rigid parts with the pivot at the joint (hips, torso, head, upper arm, forearm + hand, thigh, shin + foot,
# backpack), the same anatomy helpers and packing as the PLATFORM BRAWL kit (brawlkit.py is imported, not changed).
# Each piece carries a palette slot (suit, trim, skin, glow, hair, glove, boot, white, dark, accent) so the game can
# recolour heroes per player; ambient occlusion is baked in Cycles into vertex colours. Left limbs only: the game mirrors.
# Authoring axes: x = the hero's left, y = up, z = forward (three.js axes).
#   python3 tools/blender/royalekit.py astro bot   builds just those into $ROYALE_OUT (a scratch preview file).
import bpy, sys, os, math, json
from mathutils import Vector, Euler
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import charkit as K
import brawlkit as BK
from brawlkit import (sph, box, cyl, torus, lathe, prism, star, skin, fuse, deform, fin, both, joinall, part, cut, spikes,
                      torso_blob, neck, head_blob, arm_upper, forearm, fist, thigh, shin, boot, sole, pelvis, dec, Dims, ribbed)

SUIT, TRIM, SKIN, GLOW, HAIR, GLOVE, BOOT, WHITE, DARK, ACC = range(10)
PI = math.pi
PARTS, META = BK.PARTS, BK.META
H0 = 2.0

def dims(**kw):
    D = Dims(H0, hr=H0 * .135, **kw)
    return D

def finish(id, D, eye=(.36, .1, 1.0), mouth=-.46, face='face', **kw):
    BK.finish(id, D, eye=eye, mouth=mouth, face=face, **kw)

def dots(pts, r, seg=6, rings=4):
    return joinall([sph(p, r, seg=seg, rings=rings) for p in pts])

def blob(c, s, rot=None):
    """a flattened paint splat."""
    return sph(c, s, rot=rot, seg=8, rings=5)

# ---------------------------------------------------------------- COMET RANGER
def astro():
    D = dims(build='mid'); tw, td, tL, r, a, l, H = D.tw * 1.05, D.td * 1.1, D.torsoL, D.hr, D.ar * 1.1, D.lr * 1.1, D.H
    D.tw, D.td, D.ar, D.lr = tw, td, a, l; D.shX = tw + a * .6
    t = torso_blob(D, chest=1.06, waist=.88, tris=420)
    console = box((0, tL * .62, td * .9), (tw * .9, tL * .34, td * .3), bevel=H * .012, rot=(-.12, 0, 0))
    btns = dots([(x * tw, tL * .66, td * 1.08) for x in (-.28, 0, .28)], H * .018)
    screen = box((0, tL * .5, td * 1.04), (tw * .56, tL * .08, H * .01), bevel=H * .003, seg=1, rot=(-.12, 0, 0))
    ring = torus((0, tL * 1.0, 0), r * .92, H * .03, s=(1, 1.4, 1), seg=20, rseg=6)
    belt = torus((0, tL * .06, 0), tw * .9, H * .028, s=(1, 1.3, td / tw * 1.04), seg=18, rseg=5)
    stripe = joinall(both(lambda: box((tw * .62, tL * .45, td * .55), (tw * .16, tL * .7, H * .02), bevel=H * .006, seg=1, rot=(0, .55, 0))))
    part('astroTorso', [(SUIT, t), (TRIM, console), (GLOW, btns), (GLOW, screen), (TRIM, ring), (TRIM, belt), (ACC, stripe), (SKIN, neck(D, .38))])
    part('astroHips', [(SUIT, pelvis(D, 1.05, tris=200)), (TRIM, box((0, 0, td * .9), (tw * .4, H * .05, H * .03), bevel=H * .008, seg=1))])
    # head: friendly face, short tuft of hair, an open bubble helmet (back shell + face rim) with an aerial
    h = head_blob(D, jaw=.95, nose=.8, tris=640)
    tuft = spikes([([(x * r, r * .7, r * .55), (x * r * 1.2, r * 1.0, r * .6), (x * r * 1.3, r * .95, r * .95)], [r * .28, r * .22, r * .03]) for x in (-.35, 0, .3)], tris=160)
    capm = cut(sph((0, r * .15, -r * .1), (r * 1.02, r * .96, r * 1.02)), (0, r * .55, r * .45), (0, -.7, .7), fill=False)
    shell = cut(sph((0, r * .1, -r * .05), r * 1.42), (0, 0, r * .55), (0, 0, 1), fill=False)
    BK.fix_normals(shell)
    rim = torus((0, r * .1, r * .5), r * 1.3, r * .13, rot=(PI / 2, 0, 0), s=(1, 1, 1), seg=26, rseg=7)
    ear = joinall(both(lambda: cyl((r * 1.32, r * .05, 0), (r * 1.55, r * .05, 0), r * .34, r * .3, 14)))
    aer = cyl((r * .9, r * .9, -r * .3), (r * 1.1, r * 2.1, -r * .5), r * .045, r * .03, 6)
    tip = sph((r * 1.1, r * 2.15, -r * .5), r * .13, seg=10, rings=6)
    part('astroHead', [(SKIN, h), (HAIR, tuft), (HAIR, capm, 140), (WHITE, shell, 360), (TRIM, rim), (TRIM, ear), (DARK, aer), (GLOW, tip)])
    pad = fuse([sph((a * .2, a * .1, 0), (a * 1.7, a * 1.45, a * 1.7))], a * .12, 2, 110)
    part('astroArmU', [(SUIT, arm_upper(D, 1.2, 1.25, 1.0), 120), (TRIM, pad), (ACC, torus((0, -D.upA * .6, 0), a * 1.22, a * .16, seg=12, rseg=4))])
    F = D.foA
    cuff = lathe([(a * 1.0, -F * .48), (a * 1.45, -F * .5), (a * 1.5, -F * .68), (a * 1.2, -F * .74), (a * 1.0, -F * .72)], seg=14)
    part('astroArmF', [(SUIT, forearm(D, 1.1, 1.2, 1.0), 100), (GLOVE, fist(D, 1.45)), (TRIM, cuff), (GLOW, box((a * 1.0, -F * .3, 0), (a * .3, a * 1.0, a * .8), bevel=a * .1, seg=1))])
    part('astroThigh', [(SUIT, thigh(D, 1.3, 1.3, 1.08), 120), (ACC, box((l * 1.15, -D.thigh * .5, 0), (l * .22, D.thigh * .6, l * .8), bevel=l * .08, seg=1))])
    bt = boot(D, 1.25, 1.0, 260, top=.42)
    part('astroShin', [(SUIT, shin(D, 1.1, 1.2, 1.0), 100), (BOOT, bt), (TRIM, lathe([(l * 1.4, -D.shin * .42), (l * 1.65, -D.shin * .38), (l * 1.7, -D.shin * .5), (l * 1.45, -D.shin * .54)], seg=14)), (DARK, sole(D, 1.25), 50)])
    # jetpack: twin rounded tanks, a bridge, nozzles with glowing cores and two fins
    tank = lambda s: joinall([cyl((s * tw * .42, tL * .25, -td * 1.38), (s * tw * .42, tL * .85, -td * 1.38), tw * .3, tw * .3, 14),
                              sph((s * tw * .42, tL * .85, -td * 1.38), tw * .3, seg=14, rings=8)])
    noz = lambda s: cyl((s * tw * .42, tL * .25, -td * 1.38), (s * tw * .42, tL * .06, -td * 1.38), tw * .17, tw * .27, 12)
    core = lambda s: cyl((s * tw * .42, tL * .06, -td * 1.38), (s * tw * .42, tL * .04, -td * 1.38), tw * .22, tw * .2, 12)
    finL = lambda s: fin([(s * tw * .7, tL * .7, -td * 1.38), (s * tw * 1.1, tL * .55, -td * 1.5), (s * tw * 1.05, tL * .2, -td * 1.45), (s * tw * .7, tL * .35, -td * 1.38)], H * .02)
    bridge = box((0, tL * .62, -td * 1.08), (tw * .8, tL * .4, td * .4), bevel=H * .015)
    part('astroPack', [(WHITE, joinall([tank(1), tank(-1)])), (DARK, joinall([noz(1), noz(-1)])), (GLOW, joinall([core(1), core(-1)])), (TRIM, joinall([finL(1), finL(-1)])), (TRIM, bridge),
                       (ACC, torus((0, tL * .62, -td * 1.38), tw * .75, H * .018, s=(1, 1, .5), seg=16, rseg=4))])
    finish('astro', D, eye=(.36, .1, 1.08), mouth=-.47, brow=.44, flame=[[round(s * tw * .42, 4), round(tL * .04, 4), round(-td * 1.38, 4)] for s in (1, -1)])

# ---------------------------------------------------------------- SIR PEBBLE
def knight():
    D = dims(build='heavy'); tw, td, tL, r, a, l, H = D.tw * .95, D.td, D.torsoL, D.hr, D.ar, D.lr, D.H
    D.tw = tw; D.shX = tw + a * .7
    t = torso_blob(D, chest=1.0, waist=.9, belly=.5, tris=380)
    cuir = fuse([sph((0, tL * .62, td * .12), (tw * 1.1, tL * .45, td * 1.08)), sph((0, tL * .3, td * .15), (tw * .98, tL * .32, td * 1.0))], H * .012, 3, 260)
    tabard = lathe([(tw * 1.12, tL * .75), (tw * 1.14, tL * .2), (tw * 1.2, -tL * .12), (tw * 1.18, -tL * .2), (tw * 1.06, tL * .2), (tw * 1.04, tL * .75)], seg=20, s=(1, 1, td / tw * 1.08), loop=True)
    tabard = cut(cut(tabard, (tw * .45, 0, 0), (1, 0, 0)), (-tw * .45, 0, 0), (-1, 0, 0))
    emb = star(5, tw * .12, tw * .3, td * .1, (0, tL * .45, td * 1.12), rot=(-.08, 0, 0))
    gorget = lathe([(r * .55, tL * .88), (r * .95, tL * .95), (r * 1.0, tL * 1.06), (r * .6, tL * 1.08)], seg=16)
    belt = torus((0, tL * .08, 0), tw * 1.05, H * .03, s=(1, 1.2, td / tw * 1.12), seg=18, rseg=5)
    buckle = box((0, tL * .08, td * 1.12), (tw * .26, H * .06, H * .03), bevel=H * .008, seg=1)
    part('knightTorso', [(SUIT, t), (SUIT, cuir), (TRIM, tabard), (GLOW, emb), (SUIT, gorget), (DARK, belt), (ACC, buckle), (SKIN, neck(D, .4))])
    skirt = lathe([(tw * .9, tw * .2), (tw * 1.1, -tw * .3), (tw * 1.25, -tw * .7), (tw * 1.12, -tw * .72), (tw * .9, -tw * .3)], seg=18, s=(1, 1, td / tw * 1.05), loop=True)
    part('knightHips', [(SUIT, pelvis(D, tris=180)), (SUIT, skirt, 200)])
    # head: round cheeks, a bucket helm with a wide face opening, cheek guards and a tall feather plume
    h = head_blob(D, jaw=1.05, cheek=1.15, nose=1.1, tris=620)
    helm = sph((0, r * .2, -r * .02), (r * 1.2, r * 1.18, r * 1.2), seg=26, rings=16)
    helm = cut(helm, (0, -r * .1, r * .62), (0, -.25, 1), fill=False); BK.fix_normals(helm)
    helm = cut(helm, (0, -r * .55, 0), (0, -1, 0), fill=False); BK.fix_normals(helm)
    band = torus((0, r * .55, 0), r * 1.2, r * .1, s=(1, 1, 1), rot=(-.08, 0, 0), seg=24, rseg=6)
    crest = fin([(0, r * 1.2, r * .9), (0, r * 1.55, r * .2), (0, r * 1.5, -r * .7), (0, r * 1.15, -r * 1.1)], r * .16)
    plume = spikes([([(0, r * 1.3, -r * .1), (x * r * .3, r * 2.1, -r * .5), (x * r * .5, r * 2.4, -r * 1.6), (x * r * .4, r * 1.8, -r * 2.4)], [r * .3, r * .38, r * .3, r * .04]) for x in (-.4, 0, .4)], tris=360)
    part('knightHead', [(SKIN, h), (SUIT, helm, 420), (TRIM, band), (ACC, crest), (HAIR, plume)])
    pauld = fuse([sph((a * .4, a * .3, 0), (a * 2.0, a * 1.4, a * 1.9)), sph((a * .5, -a * .4, 0), (a * 1.9, a * 1.0, a * 1.8))], a * .14, 2, 170)
    part('knightArmU', [(DARK, arm_upper(D), 110), (SUIT, pauld), (TRIM, torus((0, -a * .7, 0), a * 2.0, a * .16, s=(1, 1, .95), seg=14, rseg=4))])
    F = D.foA
    gaunt = lathe([(a * 1.0, -F * .3), (a * 1.55, -F * .38), (a * 1.75, -F * .62), (a * 1.35, -F * .72), (a * 1.0, -F * .7)], seg=14)
    part('knightArmF', [(DARK, forearm(D), 90), (SUIT, lathe([(a * 1.15, 0), (a * 1.35, -F * .3), (a * 1.2, -F * .6), (a * 1.0, -F * .62)], seg=12)), (SUIT, gaunt), (GLOVE, fist(D, 1.4))])
    knee = sph((0, -D.thigh, l * .7), (l * .9, l * .8, l * .6), seg=12, rings=8)
    part('knightThigh', [(DARK, thigh(D), 110), (SUIT, lathe([(l * 1.4, -D.thigh * .15), (l * 1.45, -D.thigh * .8), (l * 1.2, -D.thigh * .85), (l * 1.25, -D.thigh * .1)], seg=14, loop=True), 120), (TRIM, knee)])
    greave = lathe([(l * 1.3, -D.shin * .05), (l * 1.42, -D.shin * .3), (l * 1.35, -D.shin * .6), (l * 1.2, -D.shin * .62), (l * 1.15, -D.shin * .05)], seg=14, loop=True)
    part('knightShin', [(DARK, shin(D), 90), (SUIT, greave, 140), (BOOT, boot(D, 1.12, 1.05, 240)), (DARK, sole(D, 1.12), 50)])
    # shield on the back: a rounded kite shield with a rim and the same star
    sh = prism([(0, -tL * .55), (tw * .7, -tL * .2), (tw * .78, tL * .3), (tw * .5, tL * .45), (-tw * .5, tL * .45), (-tw * .78, tL * .3), (-tw * .7, -tL * .2)], td * .18, (0, tL * .5, -td * 1.25), bevel=H * .01)
    rim = prism([(0, -tL * .6), (tw * .76, -tL * .22), (tw * .84, tL * .33), (tw * .54, tL * .5), (-tw * .54, tL * .5), (-tw * .84, tL * .33), (-tw * .76, -tL * .22)], td * .12, (0, tL * .5, -td * 1.32))
    st = star(5, tw * .15, tw * .36, td * .1, (0, tL * .58, -td * 1.12), rot=(0, 0, 0))
    strap = torus((0, tL * .62, -td * .2), tw * 1.1, H * .02, s=(1, 1, td / tw * 1.2), rot=(0, 0, .5), seg=16, rseg=4)
    part('knightPack', [(TRIM, sh), (ACC, rim), (GLOW, st), (DARK, strap)])
    finish('knight', D, eye=(.36, .08, 1.05), mouth=-.5, brow=.42)

# ---------------------------------------------------------------- BERRY BUDDY
def berry():
    D = dims(build='heavy'); tw, td, tL, r, a, l, H = D.tw, D.td * 1.05, D.torsoL * .92, D.hr * 1.32, D.ar * .95, D.lr, D.H
    D.td, D.torsoL, D.hr = td, tL, r; D.headY = r * .8; D.shX = tw + a * .5; D.shY = tL * .82
    # body: a round costume belly in overalls with a heart pocket and buttons
    t = torso_blob(D, chest=1.0, waist=1.05, belly=.9, tris=420)
    bib = box((0, tL * .55, td * .88), (tw * .9, tL * .5, td * .3), bevel=H * .03, seg=3)
    deform(bib, lambda p: Vector((p.x, p.y, p.z + .0 * p.x)))
    pocket = prism([(0, -1), (.9, .1), (.7, .8), (.3, .85), (0, .5), (-.3, .85), (-.7, .8), (-.9, .1)], td * .1, (0, tL * .55, td * 1.08), s=(tw * .2, tw * .2, 1))
    straps = joinall(both(lambda: box((tw * .42, tL * .82, td * .55), (tw * .2, tL * .4, td * .9), bevel=H * .012, seg=1, rot=(0, 0, .1))))
    btns = dots([(s * tw * .4, tL * .78, td * 1.02) for s in (1, -1)], H * .022)
    part('berryTorso', [(WHITE, t), (SUIT, bib), (GLOW, pocket), (SUIT, straps), (ACC, btns)])
    shorts = fuse([sph((0, -tw * .1, 0), (tw * 1.08, tw * .62, td * 1.05))], H * .014, 3, 220)
    part('berryHips', [(SUIT, shorts)])
    # head: the strawberry, wide at the top and tapering to a soft point under the chin, seeds, a leaf crown and stem
    prof = [(0, -r * 1.25), (r * .42, -r * 1.12), (r * .8, -r * .8), (r * 1.06, -r * .3), (r * 1.16, r * .2), (r * 1.1, r * .62), (r * .9, r * .9), (r * .5, r * 1.05), (0, r * 1.08)]
    fruit = lathe(prof, seg=28, s=(1, 1, .96))
    sk = fuse([fruit], r * .045, 3, 800)
    seeds = []
    for i in range(46):
        y = -r * .95 + (i * .61803 % 1) * r * 1.85
        an = i * 2.39996
        # radius at height y from the profile
        for k in range(len(prof) - 1):
            (r0, y0), (r1, y1) = prof[k], prof[k + 1]
            if y0 <= y <= y1: rad = r0 + (r1 - r0) * (y - y0) / max(1e-6, y1 - y0); break
        else: rad = r * .5
        z = math.sin(an) * rad * .96
        if z < -rad * .2 and abs(math.cos(an)) < .7: continue
        seeds.append(sph((math.cos(an) * rad * 1.0, y, z * 1.0), (r * .05, r * .08, r * .05), seg=6, rings=4))
    leaves = []
    for i in range(6):
        an = i / 6 * 2 * PI + .2; c, s_ = math.cos(an), math.sin(an)
        leaves.append(fin([(c * r * .25, r * 1.02, s_ * r * .25), (c * r * .7 + -s_ * r * .3, r * 1.12, s_ * r * .7 + c * r * .3), (c * r * 1.15, r * .9, s_ * r * 1.15),
                           (c * r * .7 + s_ * r * .3, r * 1.12, s_ * r * .7 - c * r * .3)], r * .07))
    stem = cyl((0, r * 1.0, 0), (r * .1, r * 1.5, -r * .05), r * .1, r * .07, 8)
    part('berryHead', [(SKIN, sk), (ACC, joinall(seeds)), (TRIM, joinall(leaves)), (TRIM, stem)])
    part('berryArmU', [(WHITE, arm_upper(D, 1.15, 1.2, 1.0), 110), (SUIT, torus((0, -a * .2, 0), a * 1.15, a * .25, seg=12, rseg=5))])
    F = D.foA
    cuff = lathe([(a * 1.0, -F * .55), (a * 1.5, -F * .58), (a * 1.6, -F * .72), (a * 1.25, -F * .78), (a * 1.0, -F * .76)], seg=14)
    part('berryArmF', [(WHITE, forearm(D, 1.0, 1.05, .95), 90), (GLOVE, fist(D, 1.65)), (GLOVE, cuff)])
    part('berryThigh', [(WHITE, thigh(D, 1.25, 1.2, 1.0), 110)])
    bt = boot(D, 1.4, 1.15, 260, top=.55)
    part('berryShin', [(WHITE, shin(D), 90), (BOOT, bt), (ACC, torus((0, -D.shin * .62, 0), l * 1.45, l * .25, seg=14, rseg=5)), (DARK, sole(D, 1.4, 1.15), 50)])
    # satchel: a round leaf bag on a strap
    bag = fuse([sph((0, tL * .4, -td * 1.12), (tw * .62, tL * .4, td * .42))], H * .014, 3, 220)
    flap = fin([(-tw * .6, tL * .62, -td * 1.5), (tw * .6, tL * .62, -td * 1.5), (tw * .3, tL * .3, -td * 1.58), (0, tL * .18, -td * 1.6), (-tw * .3, tL * .3, -td * 1.58)], H * .015)
    strap = torus((0, tL * .55, -td * .1), tw * 1.05, H * .018, s=(1, 1, td / tw * 1.3), rot=(0, 0, -.6), seg=16, rseg=4)
    part('berryPack', [(TRIM, bag), (ACC, flap), (DARK, strap), (GLOW, sph((0, tL * .3, -td * 1.62), H * .025, seg=8, rings=5))])
    finish('berry', D, eye=(.34, .02, 1.3), mouth=-.42, brow=.36)

# ---------------------------------------------------------------- SPRAYCAN SKYE
def tag():
    D = dims(build='slim'); tw, td, tL, r, a, l, H = D.tw * 1.08, D.td * 1.12, D.torsoL, D.hr, D.ar * 1.15, D.lr * 1.15, D.H
    D.tw, D.td, D.ar, D.lr = tw, td, a, l; D.shX = tw + a * .55
    t = torso_blob(D, chest=1.0, waist=.92, tris=420)
    hood = fuse([torus((0, tL * .98, -td * .2), r * .95, r * .38, s=(1, 1, 1.1), seg=18, rseg=8), sph((0, tL * .95, -td * .9), (r * .8, r * .5, r * .5))], H * .016, 4, 300)
    pouch = box((0, tL * .3, td * .9), (tw * 1.05, tL * .28, td * .2), bevel=H * .02, seg=2)
    strings = joinall([cyl((x * tw, tL * .95, td * .8), (x * tw * 1.1, tL * .62, td * 1.0), H * .008, H * .008, 5) for x in (-.25, .25)])
    band = torus((0, tL * .04, 0), tw * .92, H * .03, s=(1, 1.3, td / tw * 1.02), seg=18, rseg=5)
    splat = joinall([blob((tw * .5, tL * .66, td * .84), (tw * .16, tw * .12, H * .012), rot=(.3, .5, .2)), blob((-tw * .2, tL * .45, td * .95), (tw * .1, tw * .08, H * .012), rot=(.1, -.2, 0))])
    part('tagTorso', [(SUIT, t), (SUIT, hood), (TRIM, pouch), (WHITE, strings), (TRIM, band), (GLOW, splat), (SKIN, neck(D, .36))])
    part('tagHips', [(TRIM, pelvis(D, 1.05, tris=200)), (ACC, joinall(both(lambda: box((tw * .5, -tw * .05, td * .7), (tw * .3, tw * .3, H * .02), bevel=H * .005, seg=1))))])
    # head: smirking face, a slouchy beanie with a pompom, hair tufts poking out at the sides, bandana at the neck
    h = head_blob(D, jaw=.92, nose=.9, tris=620)
    bean = lathe([(r * 1.08, r * .2), (r * 1.12, r * .5), (r * 1.05, r * .9), (r * .8, r * 1.22), (r * .4, r * 1.36), (0, r * 1.38)], seg=22, rot=(-.32, 0, 0), c=(0, 0, -r * .08))
    cuffb = torus((0, r * .3, -r * .04), r * 1.1, r * .16, rot=(-.32, 0, 0), seg=22, rseg=6)
    pom = sph((0, r * 1.32, -r * .62), r * .3, seg=12, rings=8)
    tufts = spikes([([(s * r * .9, r * .2, r * .45), (s * r * 1.1, -r * .1, r * .55), (s * r * 1.05, -r * .35, r * .7)], [r * .25, r * .2, r * .03]) for s in (1, -1)] +
                   [([(x * r, r * .3, r * .9), (x * r * 1.1, r * .1, r * 1.05), (x * r * 1.2, -r * .1, r * 1.05)], [r * .22, r * .18, r * .03]) for x in (-.5, -.1, .3)], tris=200)
    bandana = lathe([(r * .55, -r * 1.15), (r * .75, -r * 1.0), (r * .7, -r * .85), (r * .5, -r * .9)], seg=16, loop=True)
    knot = fin([(0, -r * .95, r * .6), (r * .3, -r * 1.5, r * .75), (-r * .3, -r * 1.5, r * .75)], r * .08)
    part('tagHead', [(SKIN, h), (ACC, bean, 300), (ACC, cuffb), (WHITE, pom), (HAIR, tufts), (GLOW, bandana), (GLOW, knot)])
    part('tagArmU', [(SUIT, arm_upper(D, 1.15, 1.2, 1.05), 110), (GLOW, blob((a * 1.0, -D.upA * .4, 0), (a * .2, a * .5, a * .5)))])
    F = D.foA
    cuff = lathe([(a * 1.0, -F * .2), (a * 1.25, -F * .22), (a * 1.25, -F * .55), (a * 1.0, -F * .58)], seg=12, loop=True)
    part('tagArmF', [(SUIT, forearm(D, 1.05, 1.1, .95), 90), (TRIM, cuff), (SKIN, cyl((0, -F * .55, 0), (0, -F * .82, 0), a * .82, a * .78, 10)), (GLOVE, fist(D, 1.4))])
    cargo = box((l * 1.05, -D.thigh * .55, l * .1), (l * .5, D.thigh * .38, l * .9), bevel=l * .12)
    part('tagThigh', [(TRIM, thigh(D, 1.3, 1.25, 1.1), 110), (TRIM, cargo), (GLOW, blob((-l * .5, -D.thigh * .4, l * 1.1), (l * .5, l * .4, l * .2)))])
    S = D.shin
    bt = boot(D, 1.18, 1.1, 260, top=.6)
    part('tagShin', [(TRIM, shin(D, 1.15, 1.25, 1.1), 90), (WHITE, bt), (BOOT, torus((0, -S + l * .5, l * .2), l * 1.3, l * .22, s=(1, 1, 1.5), seg=14, rseg=4)), (DARK, sole(D, 1.18, 1.1), 50),
                      (ACC, blob((l * 1.2, -S + l * .8, l * .9), (l * .12, l * .3, l * .4)))])
    # pack: a small backpack with three spray cans standing in the top pocket
    bag = box((0, tL * .52, -td * 1.15), (tw * 1.2, tL * .62, td * .55), bevel=H * .04, seg=3)
    cans = []
    for i, x in enumerate((-.32, 0, .32)):
        cx, cz = x * tw, -td * 1.15
        cans.append((ACC if i != 1 else GLOW, joinall([cyl((cx, tL * .75, cz), (cx, tL * 1.06, cz), H * .036, H * .036, 10), sph((cx, tL * 1.06, cz), H * .036, seg=10, rings=5)])))
        cans.append((WHITE, cyl((cx, tL * 1.08, cz), (cx, tL * 1.13, cz), H * .014, H * .014, 6)))
    straps = joinall(both(lambda: box((tw * .5, tL * .6, -td * .3), (tw * .14, tL * .7, td * .9), bevel=H * .01, seg=1)))
    part('tagPack', [(TRIM, bag), (DARK, straps), (GLOW, blob((tw * .3, tL * .4, -td * 1.44), (tw * .18, tw * .14, H * .012)))] + cans)
    finish('tag', D, eye=(.36, .1, 1.06), mouth=-.46, brow=.42)

# ---------------------------------------------------------------- UNIT KILO
def bot():
    D = dims(build='mid'); tw, td, tL, r, a, l, H = D.tw * 1.1, D.td * 1.15, D.torsoL, D.hr, D.ar, D.lr, D.H
    D.tw, D.td = tw, td; D.shX = tw + a * .9; D.headY = r * 1.08
    chest = box((0, tL * .58, 0), (tw * 2.0, tL * .78, td * 2.0), bevel=H * .04, seg=3)
    waist = ribbed(tL * .05, tL * .22, tw * .62, 3, .2, 12)
    panel = cyl((0, tL * .6, td * .96), (0, tL * .6, td * 1.06), tw * .42, tw * .4, 18)
    lights = cyl((0, tL * .6, td * 1.06), (0, tL * .6, td * 1.09), tw * .28, tw * .26, 18)
    meter = joinall([box((tw * .62, tL * k, td * .98), (tw * .34, tL * .035, H * .012), bevel=H * .003, seg=1) for k in (.4, .48, .56)])
    bolts = dots([(s * tw * .85, tL * k, td * .98) for s in (1, -1) for k in (.3, .88)], H * .016)
    nk = ribbed(tL * .96, tL * 1.0 + r * .25, r * .38, 2, .2, 10)
    part('botTorso', [(SUIT, chest), (DARK, waist), (TRIM, panel), (GLOW, lights), (DARK, meter), (TRIM, bolts), (DARK, nk)])
    part('botHips', [(TRIM, box((0, -tw * .05, 0), (tw * 1.5, tw * .55, td * 1.6), bevel=H * .03, seg=2)), (DARK, joinall(both(lambda: sph((D.hipX, -tw * .3, 0), l * 1.2, seg=10, rings=6))))])
    # head: a rounded box, black screen (the game draws glowing eyes on it), ear lamps, an aerial
    hd = box((0, 0, 0), (r * 2.2, r * 1.85, r * 1.95), bevel=r * .32, seg=3)
    screen = box((0, r * .05, r * .93), (r * 1.8, r * 1.2, r * .16), bevel=r * .1, seg=2)
    ears = joinall(both(lambda: cyl((r * 1.05, 0, 0), (r * 1.3, 0, 0), r * .42, r * .36, 12)))
    lamps = joinall(both(lambda: cyl((r * 1.3, 0, 0), (r * 1.34, 0, 0), r * .24, r * .22, 10)))
    rod = cyl((0, r * .9, -r * .1), (0, r * 1.7, -r * .1), r * .06, r * .05, 6)
    ball = sph((0, r * 1.78, -r * .1), r * .18, seg=10, rings=6)
    part('botHead', [(SUIT, hd), (DARK, screen), (TRIM, ears), (GLOW, lamps), (TRIM, rod), (GLOW, ball)])
    U = D.upA
    part('botArmU', [(TRIM, sph((0, 0, 0), a * 1.6, seg=12, rings=8)), (DARK, ribbed(-a * .7, -U * .95, a * .85, 4, .22, 10))])
    F = D.foA
    fore = lathe([(0, 0), (a * 1.0, 0), (a * 1.2, -F * .1), (a * 1.45, -F * .6), (a * 1.3, -F * .72), (0, -F * .72)], seg=14)
    claw = fuse([sph((0, -F, 0), (a * 1.35, a * 1.4, a * 1.45)), sph((0, -F - a * .9, a * .2), (a * 1.1, a * .7, a * 1.2))], a * .12, 2, 160)
    part('botArmF', [(SUIT, fore), (GLOVE, claw), (GLOW, torus((0, -F * .45, 0), a * 1.38, a * .14, seg=12, rseg=4))])
    T = D.thigh
    part('botThigh', [(DARK, ribbed(-l * .3, -T * .96, l * .95, 4, .22, 10)), (TRIM, sph((0, -T, 0), l * 1.15, seg=10, rings=6))])
    S = D.shin
    leg = lathe([(0, l * .3), (l * .9, l * .3), (l * 1.1, -S * .1), (l * 1.45, -S * .65), (l * 1.3, -S * .72), (0, -S * .72)], seg=14)
    foot = box((0, -S + l * .55, l * .6), (l * 2.6, l * 1.1, l * 3.4), bevel=l * .3, seg=2)
    part('botShin', [(SUIT, leg), (TRIM, foot), (DARK, sole(D, 1.3, 1.0), 40), (GLOW, torus((0, -S * .5, 0), l * 1.36, l * .12, seg=12, rseg=4))])
    # battery backpack: a box with three glowing cells and a coil
    bat = box((0, tL * .55, -td * 1.3), (tw * 1.4, tL * .7, td * .6), bevel=H * .02, seg=2)
    cells = joinall([cyl((x * tw, tL * .3, -td * 1.62), (x * tw, tL * .8, -td * 1.62), H * .045, H * .045, 10) for x in (-.4, 0, .4)])
    caps = joinall([cyl((x * tw, tL * .8, -td * 1.62), (x * tw, tL * .86, -td * 1.62), H * .05, H * .05, 10) for x in (-.4, 0, .4)])
    part('botPack', [(TRIM, bat), (GLOW, cells), (DARK, caps), (ACC, torus((0, tL * .92, -td * 1.3), tw * .3, H * .02, seg=14, rseg=4))])
    finish('bot', D, eye=(.42, .1, 1.0), mouth=None, face='screen')

# ---------------------------------------------------------------- JUNO TRAIL
def scout():
    D = dims(build='slim'); tw, td, tL, r, a, l, H = D.tw * 1.02, D.td * 1.05, D.torsoL, D.hr, D.ar * 1.05, D.lr * 1.05, D.H
    D.tw, D.td, D.ar, D.lr = tw, td, a, l; D.shX = tw + a * .55
    t = torso_blob(D, chest=.98, waist=.78, tris=400)
    vest = lathe([(tw * .95, tL * .9), (tw * 1.12, tL * .6), (tw * 1.06, tL * .2), (tw * 1.02, tL * .1), (tw * .92, tL * .12), (tw * .96, tL * .6), (tw * .85, tL * .9)], seg=20, s=(1, 1, td / tw * 1.08), loop=True)
    vest = cut(vest, (0, 0, td * .7), (0, 0, 1)); BK.fix_normals(vest)
    pockets = joinall(both(lambda: box((tw * .5, tL * .4, td * .78), (tw * .38, tL * .2, td * .2), bevel=H * .01, seg=1, rot=(0, .35, 0))))
    flaps = joinall(both(lambda: box((tw * .5, tL * .5, td * .84), (tw * .4, tL * .06, td * .2), bevel=H * .006, seg=1, rot=(0, .35, 0))))
    collar = lathe([(r * .5, tL * .92), (r * .9, tL * .98), (r * .85, tL * 1.06), (r * .55, tL * 1.02)], seg=14)
    belt = torus((0, tL * .05, 0), tw * .82, H * .028, s=(1, 1.3, td / tw * 1.05), seg=18, rseg=5)
    part('scoutTorso', [(SUIT, t), (TRIM, vest), (TRIM, pockets), (ACC, flaps), (SUIT, collar), (DARK, belt), (ACC, box((0, tL * .05, td * .86), (tw * .22, H * .05, H * .03), bevel=H * .006, seg=1)), (SKIN, neck(D, .36))])
    part('scoutHips', [(TRIM, pelvis(D, tris=200))])
    # head: freckled grin (the game draws it), side-swept fringe, a ponytail and a wide-brim explorer hat with a band
    h = head_blob(D, jaw=.9, nose=.85, chin=.9, tris=620)
    capm = cut(sph((0, r * .18, -r * .1), (r * 1.04, r * .96, r * 1.04)), (0, r * .5, r * .5), (0, -.75, .66), fill=False)
    fringe = spikes([([(x * r, r * .75, r * .6), (x * r + r * .25, r * .55, r * .92), (x * r + r * .5, r * .3, r * .95)], [r * .3, r * .24, r * .03]) for x in (-.6, -.25, .1)], tris=180)
    pony = spikes([([(0, r * .3, -r * 1.0), (0, r * .1, -r * 1.35), (0, -r * .5, -r * 1.45), (0, -r * 1.2, -r * 1.3)], [r * .3, r * .38, r * .3, r * .05])], tris=160)
    tie = torus((0, r * .22, -r * 1.12), r * .2, r * .07, rot=(PI / 2 - .4, 0, 0), seg=12, rseg=4)
    HY = r * .58
    hat = lathe([(0, r * .62), (r * 1.0, r * .6), (r * 1.85, r * .5), (r * 1.95, r * .44), (r * 1.88, r * .4), (r * 1.0, r * .46), (r * 1.0, r * .62), (r * .96, r * 1.05), (r * .8, r * 1.2), (r * .3, r * 1.18), (0, r * 1.1)], seg=24, c=(0, HY - r * .45, -r * .05), rot=(-.1, 0, 0))
    hband = torus((0, HY + r * .27, -r * .1), r * 1.0, r * .1, s=(1, 1.4, 1), rot=(-.1, 0, 0), seg=22, rseg=5)
    part('scoutHead', [(SKIN, h), (HAIR, capm, 140), (HAIR, fringe), (HAIR, pony), (ACC, tie), (TRIM, hat, 360), (DARK, hband)])
    part('scoutArmU', [(SUIT, arm_upper(D, 1.15, 1.15, 1.0), 110), (SUIT, torus((0, -D.upA * .88, 0), a * 1.15, a * .3, s=(1, 1.3, 1), seg=12, rseg=5))])
    F = D.foA
    part('scoutArmF', [(SKIN, forearm(D), 90), (GLOVE, fist(D, 1.35)), (DARK, torus((0, -F * .72, 0), a * 1.05, a * .2, seg=12, rseg=4))])
    part('scoutThigh', [(TRIM, thigh(D, 1.35, 1.3, 1.15), 110), (TRIM, box((l * 1.1, -D.thigh * .5, 0), (l * .45, D.thigh * .3, l * .8), bevel=l * .1))])
    S = D.shin
    bt = boot(D, 1.12, 1.0, 260, top=.2)
    lace = joinall([box((0, -S * k, l * 1.12), (l * .9, l * .1, l * .1), bevel=l * .03, seg=1) for k in (.3, .45, .6)])
    part('scoutShin', [(SKIN, shin(D), 90), (BOOT, bt), (ACC, lace), (BOOT, torus((0, -S * .2, 0), l * 1.2, l * .2, seg=14, rseg=5)), (DARK, sole(D, 1.12), 50)])
    # hiking pack: tall body, top lid, side bottle, bedroll strapped across the top
    body = box((0, tL * .52, -td * 1.32), (tw * 1.35, tL * .95, td * .75), bevel=H * .05, seg=3)
    lid = box((0, tL * .98, -td * 1.3), (tw * 1.3, tL * .14, td * .8), bevel=H * .04, seg=2)
    roll = cyl((-tw * .95, tL * 1.12, -td * 1.3), (tw * .95, tL * 1.12, -td * 1.3), tw * .26, tw * .26, 16)
    rstr = joinall([torus((x * tw, tL * 1.12, -td * 1.3), tw * .27, H * .01, rot=(0, 0, PI / 2), seg=12, rseg=4) for x in (-.5, .5)])
    bottle = cyl((tw * .78, tL * .25, -td * 1.32), (tw * .78, tL * .62, -td * 1.32), tw * .14, tw * .14, 10)
    pk = box((0, tL * .35, -td * 1.72), (tw * .8, tL * .3, td * .12), bevel=H * .02, seg=2)
    part('scoutPack', [(SUIT, body), (ACC, lid), (GLOW, roll), (DARK, rstr), (WHITE, bottle), (TRIM, pk)])
    finish('scout', D, eye=(.36, .08, 1.05), mouth=-.47, brow=.42)

# ---------------------------------------------------------------- the hang glider: a delta sail, a keel tube, an A-frame
def glider():
    # authored in its own space: hang point (the pilot's hands) at the origin, nose toward +z
    S, NZ, TZ, HY = 2.7, 1.3, -1.0, 1.15
    def sail_pts(k):
        return [(0, HY + .08, NZ), (S * k, HY - .12 * k, TZ + (1 - k) * (NZ - TZ) * .0 - .1 * k), (S * k * .55, HY + .02, TZ - .15), (0, HY + .02, TZ + .1)]
    def wing(side, u0, u1):
        """a strip of the sail between spanwise fractions u0..u1 (0 = keel, 1 = tip) on one side."""
        pts = []
        def le(u): return (side * S * u, HY + .08 - .2 * u, NZ - (NZ - TZ + .05) * u)
        def te(u): return (side * S * u, HY + .06 - .16 * u, TZ + .1 - .32 * math.sin(u * PI) * .6 + (.9 * u if u > .85 else 0) * 0)
        pts = [le(u0), le(u1), te(u1), te(u0)]
        if side < 0: pts = pts[::-1]
        return fin(pts, .03, sub=1)
    panels = []
    for i, (u0, u1) in enumerate(((0, .33), (.33, .66), (.66, 1.0))):
        for s in (1, -1):
            panels.append(((SUIT, TRIM, SUIT)[i], wing(s, u0, u1)))
    keel = cyl((0, HY + .02, NZ + .1), (0, HY + .02, TZ - .1), .035, .03, 8)
    lead = joinall([cyl((0, HY + .1, NZ), (s * S, HY - .12, TZ - .05), .03, .025, 6) for s in (1, -1)])
    xbar = cyl((-S * .55, HY, -.05), (S * .55, HY, -.05), .025, .025, 6)
    afr = joinall([cyl((0, HY, .0), (s * .55, 0, .1), .022, .022, 6) for s in (1, -1)] + [cyl((-.55, 0, .1), (.55, 0, .1), .025, .025, 6)])
    tips = joinall([sph((s * S, HY - .12, TZ - .05), .07, seg=8, rings=5) for s in (1, -1)])
    stripe = joinall([fin([(s * S * .05, HY + .1, NZ - .1), (s * S * .9, HY - .09, TZ + .25), (s * S * .9, HY - .09, TZ + .05), (s * S * .05, HY + .1, NZ - .3)][::(1 if s > 0 else -1)], .035) for s in (1, -1)])
    part('glider', [it for it in panels] + [(ACC, stripe), (DARK, keel), (DARK, lead), (DARK, xbar), (DARK, afr), (GLOW, tips)])
    META['glider'] = {'hang': [0, 0, .1], 'span': S}

HEROES = {'astro': astro, 'knight': knight, 'berry': berry, 'tag': tag, 'bot': bot, 'scout': scout}

def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    names = [a for a in sys.argv[1:] if a in HEROES] or list(HEROES)
    for n in names: HEROES[n]()
    glider()
    obs = [o for o, _ in PARTS.values()]
    for o in obs: o.hide_render = True
    for o in obs:
        o.hide_render = False; K.bake_ao([o], samples=20); o.hide_render = True
    kit = {}; total = 0
    for name, (o, flat) in PARTS.items():
        kit[name] = BK.pack(o, flat); total += BK.tri_count(o)
        print(name, BK.tri_count(o), 'tris')
    print('total', total, 'tris')
    js = ('// Generated by tools/blender/royalekit.py in Blender ' + bpy.app.version_string + '. Do not edit by hand.\n'
          '// The STORM ROYALE heroes, their backpacks and the hang glider as rigid sculpted parts with pivots at their joints:\n'
          '// quantised positions (p), area-weighted normals (N), baked ambient occlusion (a), palette slot per vertex (s), triangles (i).\n'
          '// Left limbs only; the game mirrors them. Axes: x = the hero\'s left, y = up, z = forward.\n'
          'export const ROYALE_KIT=' + json.dumps(kit, separators=(',', ':')) + ';\n'
          'export const ROYALE_META=' + json.dumps(META, separators=(',', ':')) + ';\n')
    out = os.environ.get('ROYALE_OUT') or os.path.join(K.ROOT, 'js', 'chars3d', 'royale.js')
    with open(out, 'w') as f: f.write(js)
    print(out, len(js) // 1024, 'KB')
    if os.environ.get('ROYALE_BLEND'): bpy.ops.wm.save_as_mainfile(filepath=os.environ['ROYALE_BLEND'])

if __name__ == '__main__':
    main()
