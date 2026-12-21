# Pixel Arcade lantern kit, built in Blender (bpy 5.x):  python3 tools/blender/lanternkit.py  -> js/chars3d/lantern.js
# The cast and street props of LANTERN STREET (festival/): two neighbourhood kids (big chibi heads, knit hat or pigtails),
# four homemade cardboard costumes worn over a kid (lighthouse, tin robot, paper dragon, night owl), the four "hero forms"
# those costumes become in battle (tall heroic versions built from the same cardboard ideas), six grown-up neighbours,
# the shadow creatures (Puffkin, Smudge, Lurk, Old Bellows) and the boss, the Grand Snuffer. Street props: iron lantern
# posts with a glass housing, round paper lanterns, carved pumpkins, a porch with steps and a little roof, a picket fence,
# a mailbox, a heavy crate and Pickle the cat.
# Every character is split into rigid parts with the pivot at its joint (hips, head on the neck, arm at the shoulder, leg at
# the hip); left limbs only, the game mirrors them. Organic masses are ellipsoid unions fused by a voxel Remesh; cardboard
# and gear stay hard-edged separate pieces so colour borders are crisp. Each vertex carries a palette slot and Cycles bakes
# ambient occlusion into vertex colours. Authoring axes (three.js): x = the character's left, y = up, z = forward.
# Glowing pieces (lamps, lantern glass, pumpkin faces, creature eyes) use the GLOW slot; the game drives their brightness.
#   LANTERN_OUT=/tmp/x.js python3 tools/blender/lanternkit.py kids props   builds just the named groups into a scratch file.
import bpy, sys, os, math, json, random
from mathutils import Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import charkit as K
import brawlkit as BK
from brawlkit import sph, ico, box, cyl, torus, lathe, prism, skin, fuse, dec, joinall, deform, fin, cut, spikes, star

PI = math.pi
# palette slots (the game maps each to a colour per character / variant)
MAIN, TRIM, SKIN, GLOW, HAIR, CLOTH, BOOT, WHITE, DARK, METAL, CARD, ALT, BLUSH = range(13)
PARTS = BK.PARTS
META = {}

def part(name, pieces, flat=False):
    return BK.part(name, pieces, flat)

def eyes(cx, cy, cz, rx, ry, sep, big=1.0, look=0.0):
    """big glossy chibi eyes on a face whose front is at z = cz: white, iris, pupil, two highlights."""
    W, I, H = [], [], []
    for s in (1, -1):
        x = s * sep
        W.append(sph((x, cy, cz), (rx, ry, rx * .45), seg=14, rings=8))
        I.append(sph((x + look, cy - ry * .08, cz + rx * .28), (rx * .68, ry * .72, rx * .22), seg=12, rings=6))
        H.append(sph((x + rx * .3, cy + ry * .32, cz + rx * .44), (rx * .2, ry * .2, rx * .08), seg=6, rings=4))
        H.append(sph((x - rx * .25, cy - ry * .3, cz + rx * .42), (rx * .1, ry * .1, rx * .05), seg=6, rings=4))
    return joinall(W), joinall(I), joinall(H)

# ================================================================ kids (about 1.25 m): hip joint at y .52
# body origin = hips; neck at y .36; shoulders x .17 y .31. head origin = neck. arm origin = shoulder (length .4).
# leg origin = hip joint (x .075 in the game), foot sole at y -.52.
KID = dict(hip=.52, neck=.36, shX=.17, shY=.31, hipX=.075, arm=.4, leg=.52, headR=.2)

def kids():
    pel = sph((0, .02, 0), (.13, .09, .1))
    tor = sph((0, .19, 0), (.15, .17, .115))
    body = fuse([pel, tor, sph((.11, .29, 0), (.07, .06, .07)), sph((-.11, .29, 0), (.07, .06, .07))], .012, 4, 520)
    hem = torus((0, .02, 0), .14, .02, s=(1, 1, .78), seg=20, rseg=5)
    zipper = box((0, .2, .113), (.016, .3, .012), seg=1)
    pocket = joinall([box((s * .075, .1, .105), (.06, .05, .02), bevel=.006, seg=1) for s in (1, -1)])
    collar = torus((0, .335, 0), .07, .025, s=(1.1, 1, 1), seg=16, rseg=6)
    neck = cyl((0, .3, 0), (0, .4, 0), .045, .042, 10)
    part('kidBody', [(MAIN, body), (TRIM, hem), (METAL, zipper), (TRIM, pocket), (TRIM, collar), (SKIN, neck)])
    # head: a big round face, small nose, ears, big eyes, blush, a little smile
    r = KID['headR']
    hd = fuse([sph((0, .2, 0), (r, r * .96, r * .95)), sph((0, .12, .05), (r * .78, r * .6, r * .8)),
               sph((r * .96, .19, -.01), (.035, .05, .04)), sph((-r * .96, .19, -.01), (.035, .05, .04))], .01, 4, 900)
    nose = sph((0, .16, r * .95), (.022, .018, .016), seg=10, rings=6)
    ew, ei, eh = eyes(0, .2, r * .86, .045, .052, .075)
    blush = joinall([sph((s * .115, .135, r * .8), (.035, .02, .012), seg=10, rings=5) for s in (1, -1)])
    mouth = cut(torus((0, .1, r * .9), .03, .007, rot=(PI / 2 - .25, 0, 0), seg=14, rseg=4), (0, .105, 0), (0, 1, 0), fill=False)
    part('kidHead', [(SKIN, hd), (SKIN, nose), (WHITE, ew), (DARK, ei), (WHITE, eh), (BLUSH, blush), (DARK, mouth)])
    # hair A: tufts under a knit beanie with a pompom (the player)
    tufts = []
    for i in range(9):
        a = (i / 8 - .5) * 2.4
        x, z = math.sin(a) * r * .98, -math.cos(a) * r * .98
        tufts.append(([(x * .9, .27, z * .9), (x * 1.08, .18, z * 1.08), (x * 1.02, .1, z * 1.0)], [.05, .035, .006]))
    for i in range(5):
        x = (i / 4 - .5) * r * 1.2
        tufts.append(([(x, .3, r * .7), (x + .02, .26, r * .95), (x + .035, .21, r * .98)], [.04, .03, .005]))
    beanie = cut(sph((0, .25, -.01), (r * 1.06, r * .92, r * 1.06)), (0, .28, 0), (0, -1, 0), fill=False)
    band = torus((0, .285, -.005), r * 1.02, .03, s=(1, 1, 1.0), rot=(-.08, 0, 0), seg=26, rseg=6)
    pom = ico((0, .45, -.03), .06, 2, .2, 5)
    part('kidHairA', [(HAIR, spikes(tufts, tris=500)), (CLOTH, beanie, 300), (ALT, band), (WHITE, pom)])
    # hair B: a rounded bob with a fringe and two pigtails with bobbles (Juno)
    cap = cut(sph((0, .22, -.02), (r * 1.07, r * 1.06, r * 1.07)), (0, .2, .12), (0, -.5, .85), fill=False)
    fr = [([(x, .36, .1), (x, .31, .17), (x * 1.05, .26, .19)], [.04, .03, .006]) for x in [(i / 5 - .5) * .26 for i in range(6)]]
    tails = [([(s * .19, .26, -.04), (s * .27, .2, -.06), (s * .3, .08, -.05), (s * .29, -.02, -.03)], [.035, .05, .045, .01]) for s in (1, -1)]
    bob = joinall([sph((s * .2, .26, -.04), .03, seg=10, rings=6) for s in (1, -1)])
    part('kidHairB', [(HAIR, cap, 320), (HAIR, spikes(fr + tails, tris=500)), (ALT, bob)])
    # arm: a padded sleeve with a cuff and a mitten
    au = skin([([(0, 0, 0), (0, -.15, .005), (0, -.31, .01)], [.055, .05, .045], None)])
    cuff = torus((0, -.3, .01), .048, .016, seg=14, rseg=5)
    mit = fuse([sph((0, -.36, .015), (.048, .055, .045)), sph((.03, -.34, .04), (.02, .03, .02))], .008, 2, 160)
    part('kidArm', [(MAIN, au, 200), (TRIM, cuff), (CLOTH, mit)])
    # leg: trousers, a rolled hem, a chunky sneaker with a white sole
    lg = skin([([(0, .02, 0), (0, -.2, .005), (0, -.42, 0)], [.068, .058, .05], None)])
    roll = torus((0, -.4, 0), .052, .018, seg=14, rseg=5)
    sh = fuse([sph((0, -.47, .03), (.06, .045, .085)), sph((0, -.46, -.02), (.055, .05, .055))], .008, 3, 220)
    sole = box((0, -.505, .025), (.11, .03, .19), bevel=.01, seg=1)
    lace = joinall([box((0, -.44, .06 + k * .025), (.06, .01, .01), seg=1) for k in range(3)])
    part('kidLeg', [(ALT, lg, 200), (TRIM, roll), (BOOT, sh), (WHITE, sole), (WHITE, lace)])
    META['kid'] = KID

# ================================================================ costumes worn over a kid (cardboard, tape, foil, paint)
# head pieces: origin = neck (head centre y .2); body pieces: origin = hips; arm pieces: origin = shoulder.
def costumes():
    r = KID['headR']
    # LIGHTHOUSE: a shoebox helm with a jam-jar lamp and a red roof; a striped carpet-tube tower; a cake-tin lid shield
    helm = box((0, .25, 0), (.46, .34, .44), bevel=.012, seg=1)
    win = box((0, .21, .222), (.28, .12, .01), seg=1)
    roof = lathe([(.16, .42), (.2, .43), (.02, .56), (0, .56)], seg=8)
    jar = lathe([(.0, .42), (.09, .42), (.1, .46), (.1, .58), (.08, .6), (0, .6)], seg=16)
    lid = cyl((0, .6, 0), (0, .63, 0), .085, .085, 16)
    tape = joinall([box((s * .2, .25, .2), (.05, .34, .012), rot=(0, 0, 0), seg=1) for s in (1, -1)])
    part('cLightHelm', [(CARD, helm), (DARK, win), (MAIN, roof), (GLOW, jar), (METAL, lid), (WHITE, tape)])
    tube = lathe([(.2, -.05), (.215, -.03), (.215, .33), (.2, .35), (.17, .35), (.17, -.05)], seg=22)
    stripes = joinall([lathe([(.22, y), (.223, y + .005), (.223, y + .065), (.22, y + .07)], seg=22) for y in (.02, .16, .29)])
    door = box((0, .05, .21), (.1, .14, .012), seg=1)
    straps = joinall([box((s * .12, .3, .0), (.025, .12, .44), seg=1) for s in (1, -1)])
    part('cLightBody', [(CARD, tube), (MAIN, stripes), (DARK, door), (WHITE, straps)])
    shield = cyl((0, 0, -.015), (0, 0, .015), .17, .17, 22)
    rim = torus((0, 0, 0), .17, .012, rot=(PI / 2, 0, 0), seg=22, rseg=5)
    emb = star(8, .04, .11, .01, (0, 0, .02))
    part('cLightShield', [(METAL, shield), (DARK, rim), (GLOW, emb)])
    # ROBOT: a cereal-box head with a dryer-hose antenna and bottle-cap eyes; a box chest with dials; tin-can arm sleeves
    hb = box((0, .22, .01), (.44, .4, .42), bevel=.01, seg=1)
    visor = box((0, .24, .215), (.34, .11, .012), seg=1)
    caps = joinall([cyl((s * .09, .24, .215), (s * .09, .24, .232), .035, .035, 12) for s in (1, -1)])
    grill = joinall([box((0, .11 + k * .025, .215), (.18, .008, .01), seg=1) for k in range(3)])
    ant = joinall([cyl((.12, .42, 0), (.15, .58, 0), .01, .008, 6), cyl((-.1, .42, 0), (-.12, .52, 0), .01, .008, 6)])
    bulbs = joinall([sph((.15, .6, 0), .028, seg=8, rings=5), sph((-.12, .54, 0), .022, seg=8, rings=5)])
    ears = joinall([cyl((s * .22, .22, 0), (s * .25, .22, 0), .06, .05, 12) for s in (1, -1)])
    part('cRoboHead', [(CARD, hb), (DARK, visor), (GLOW, caps), (METAL, grill), (METAL, ant), (GLOW, bulbs), (METAL, ears)])
    ch = box((0, .19, 0), (.4, .38, .3), bevel=.01, seg=1)
    panel = box((0, .21, .152), (.26, .2, .01), seg=1)
    dials = joinall([cyl((x, .24, .155), (x, .24, .17), .028, .028, 12) for x in (-.07, .0, .07)])
    btns = joinall([box((x, .15, .157), (.03, .03, .015), seg=1) for x in (-.08, -.03, .03, .08)])
    bolts = joinall([sph((sx * .17, y, .152), .012, seg=6, rings=4) for sx in (1, -1) for y in (.04, .34)])
    part('cRoboBody', [(CARD, ch), (MAIN, panel), (METAL, dials), (GLOW, btns), (METAL, bolts)])
    can = lathe([(.0, -.02), (.065, -.02), (.068, -.01), (.068, -.27), (.065, -.28), (0, -.28)], seg=16)
    ridges = joinall([torus((0, y, 0), .069, .005, seg=16, rseg=3) for y in (-.08, -.14, -.2)])
    part('cRoboArm', [(METAL, can), (DARK, ridges)])
    # DRAGON: a paper-plate jaw head with egg-carton snout bumps, felt horns and teeth; egg-carton back plates and a streamer tail
    dh = fuse([sph((0, .24, .02), (r * 1.12, r * 1.0, r * 1.1)), sph((0, .2, .2), (.14, .09, .12))], .014, 3, 500)
    dh = cut(dh, (0, .0, .15), (0, -.35, .94), fill=False)
    jaw = cyl((0, .05, .14), (0, .07, .14), .17, .17, 20)
    teeth = joinall([cyl((x, .07, .27), (x, .03, .27), .014, .002, 5) for x in (-.1, -.05, 0, .05, .1)] +
                    [cyl((x, .14, .3), (x, .18, .3), .014, .002, 5) for x in (-.08, -.03, .03, .08)])
    bumps = joinall([sph((x, .27, .26), (.03, .025, .03), seg=8, rings=5) for x in (-.05, .05)])
    horns = spikes([([(s * .12, .38, -.02), (s * .18, .48, -.08), (s * .2, .56, -.18)], [.04, .03, .005]) for s in (1, -1)], tris=200)
    deyes = joinall([sph((s * .09, .32, .19), (.035, .03, .02), seg=10, rings=6) for s in (1, -1)])
    part('cDragHead', [(MAIN, dh), (CARD, jaw), (WHITE, teeth), (ALT, bumps), (TRIM, horns), (GLOW, deyes)])
    plates = joinall([prism([(-.06, 0), (.06, 0), (0, .11)], .025, (0, .32 - i * .09, -.14 - i * .01), rot=(-.3, 0, 0)) for i in range(4)])
    bellyb = box((0, .16, .118), (.18, .26, .01), seg=1)
    tail = skin([([(0, .0, -.12), (0, -.05, -.3), (.05, -.12, -.5), (.12, -.2, -.66)], [.06, .05, .035, .008], None)])
    streamers = joinall([fin([(x, .02, -.1), (x + .02, -.08, -.2), (x + .05, -.25, -.28), (x + .03, -.27, -.27), (x, -.1, -.18)], .006) for x in (-.06, 0, .06)])
    part('cDragBody', [(ALT, plates), (CARD, bellyb), (MAIN, tail, 200), (TRIM, streamers)])
    wing = fin([(0, .0, -.06), (.08, .08, -.12), (.26, .12, -.24), (.36, -.02, -.28), (.26, -.06, -.22), (.18, -.2, -.2), (.06, -.22, -.1)], .01, 1)
    ribs = joinall([cyl((0, 0, -.06), p, .008, .005, 5) for p in ((.26, .12, -.24), (.36, -.02, -.28), (.18, -.2, -.2))])
    part('cDragWing', [(TRIM, wing), (MAIN, ribs)])
    # OWL: a shoebox mask with jar-lid eyes, ear tufts and a beak; a feather-duster chest bib; umbrella-cloth wings on the arms
    oh = box((0, .23, .02), (.46, .4, .42), bevel=.04, seg=2)
    disc = joinall([cyl((s * .095, .25, .22), (s * .095, .25, .235), .085, .085, 18) for s in (1, -1)])
    pup = joinall([cyl((s * .095, .25, .235), (s * .095, .25, .245), .045, .045, 14) for s in (1, -1)])
    beak = cyl((0, .17, .23), (0, .11, .3), .04, .004, 6)
    tuft = spikes([([(s * .17, .4, 0), (s * .22, .5, -.02), (s * .26, .58, -.05)], [.05, .04, .006]) for s in (1, -1)], tris=200)
    brow = joinall([box((s * .1, .34, .225), (.16, .025, .02), rot=(0, 0, s * -.25), seg=1) for s in (1, -1)])
    part('cOwlHead', [(CARD, oh), (WHITE, disc), (GLOW, pup), (TRIM, beak), (MAIN, tuft), (MAIN, brow)])
    bib = fuse([sph((0, .18, .06), (.16, .17, .08))], .014, 2, 260)
    feath = joinall([prism([(-.03, 0), (.03, 0), (0, -.07)], .012, (x, y, .135), rot=(-.2, 0, 0)) for y in (.28, .2, .12) for x in (-.07, 0, .07)])
    cape = fin([(-.17, .34, -.1), (.17, .34, -.1), (.22, -.05, -.16), (0, -.12, -.18), (-.22, -.05, -.16)], .012, 1)
    part('cOwlBody', [(ALT, bib), (WHITE, feath), (MAIN, cape)])
    ow = fin([(.03, .0, -.04), (.12, -.04, -.08), (.16, -.2, -.08), (.12, -.36, -.06), (.04, -.32, -.04)], .01, 1)
    ospk = joinall([cyl((.03, -.02, -.05), p, .007, .004, 5) for p in ((.16, -.2, -.08), (.12, -.36, -.06))])
    part('cOwlWing', [(MAIN, ow), (DARK, ospk)])

# ================================================================ hero forms (about 2.4 m): hip joint at y 1.05
# body origin = hips (neck y .78, shoulders x .36 y .66); head origin = neck; arm origin = shoulder (length .95);
# leg origin = hip joint (x .16), sole at y -1.05. The prop part hangs on the right hand (origin = the grip).
HERO = dict(hip=1.05, neck=.78, shX=.36, shY=.66, hipX=.16, arm=.95, leg=1.05)

def hero_core(chest=1.0, waist=.8, belly=0.0):
    t = [sph((0, .5, 0), (.3 * chest, .26, .2)), sph((0, .25, 0), (.24 * waist, .2, .17)), sph((0, .05, 0), (.25, .14, .17)),
         sph((.25, .6, 0), (.13, .12, .13)), sph((-.25, .6, 0), (.13, .12, .13))]
    if belly: t.append(sph((0, .28, .08), (.22 * belly, .18, .16)))
    return fuse(t, .02, 5, 700)

def hero_arm(r0=.1, r1=.085, fist=1.0):
    a = skin([([(0, 0, 0), (0, -.42, .01), (0, -.8, .04)], [r0, r1 * 1.05, r1 * .85], None)])
    f = fuse([sph((0, -.88, .05), (.08 * fist, .09 * fist, .085 * fist)), sph((.05, -.84, .1), (.03, .045, .035))], .014, 2, 220)
    return a, f

def hero_leg(r0=.13, r1=.1):
    l = skin([([(0, .02, 0), (0, -.48, .02), (0, -.92, 0)], [r0, r1 * 1.08, r1 * .8], None)])
    boot = fuse([sph((0, -.96, .06), (.12, .08, .17)), sph((0, -.9, -.02), (.11, .1, .1))], .016, 3, 260)
    deform(boot, lambda p: Vector((p.x, max(p.y, -1.03), p.z)))
    sole = box((0, -1.035, .04), (.22, .03, .36), bevel=.012, seg=1)
    return l, boot, sole

def heroes():
    # ---- LIGHTHOUSE KNIGHT: a tower breastplate with red bands, a lantern-room helm with a glowing lens, a lid shield, a lamp mace
    core = hero_core(1.08)
    plate = lathe([(.33, .1), (.36, .2), (.36, .62), (.3, .74), (.2, .78), (.2, .72), (.28, .64), (.3, .2), (.28, .1)], seg=24, s=(1, 1, .72))
    bands = joinall([lathe([(.365, y), (.37, y + .01), (.37, y + .09), (.365, y + .1)], seg=24, s=(1, 1, .73)) for y in (.22, .45)])
    belt = torus((0, .07, 0), .27, .035, s=(1, 1, .72), seg=22, rseg=6)
    skirt = lathe([(.27, .06), (.31, -.05), (.34, -.2), (.31, -.21), (.27, -.08)], seg=22, s=(1, 1, .75))
    gem = sph((0, .55, .27), (.06, .06, .03), seg=12, rings=6)
    pauld = joinall([sph((s * .34, .68, 0), (.15, .11, .15)) for s in (1, -1)])
    part('hLightBody', [(CARD, core), (WHITE, plate), (MAIN, bands), (DARK, belt), (MAIN, skirt), (GLOW, gem), (MAIN, pauld)])
    h = fuse([sph((0, .2, 0), (.2, .2, .2))], .014, 2, 400)
    gal = cyl((0, .28, 0), (0, .3, 0), .27, .27, 16)
    lens = lathe([(.0, .28), (.17, .28), (.19, .32), (.19, .44), (.17, .46), (0, .46)], seg=18)
    bars = joinall([cyl((math.sin(a) * .2, .28, math.cos(a) * .2), (math.sin(a) * .2, .47, math.cos(a) * .2), .012, .012, 5) for a in [k / 8 * 2 * PI for k in range(8)]])
    cap = lathe([(.24, .46), (.25, .48), (.04, .66), (0, .67)], seg=16)
    visor = box((0, .17, .17), (.3, .06, .08), bevel=.01, seg=1)
    part('hLightHead', [(WHITE, h), (DARK, gal), (GLOW, lens), (DARK, bars), (MAIN, cap), (DARK, visor)])
    a, f = hero_arm()
    gaunt = lathe([(.09, -.55), (.12, -.57), (.12, -.78), (.1, -.8)], seg=14)
    part('hLightArm', [(WHITE, a, 300), (DARK, f), (MAIN, gaunt)])
    l, b, s = hero_leg()
    greave = lathe([(.11, -.5), (.135, -.52), (.13, -.86), (.11, -.88)], seg=14)
    part('hLightLeg', [(DARK, l, 300), (WHITE, greave), (MAIN, b), (DARK, s)])
    shaft = cyl((0, -.1, 0), (0, .9, 0), .03, .03, 10)
    head = lathe([(0, .85), (.12, .88), (.15, .95), (.15, 1.15), (.12, 1.2), (0, 1.22)], seg=16)
    cage = joinall([cyl((math.sin(a) * .155, .9, math.cos(a) * .155), (math.sin(a) * .155, 1.18, math.cos(a) * .155), .012, .012, 5) for a in [k / 6 * 2 * PI for k in range(6)]])
    part('hLightProp', [(DARK, shaft), (GLOW, head), (METAL, cage)])
    shd = lathe([(0, -.03), (.42, -.03), (.44, 0), (.42, .03), (0, .06)], seg=28, rot=(PI / 2, 0, 0))
    semb = star(8, .08, .22, .02, (0, 0, .07))
    srim = torus((0, 0, .01), .43, .02, rot=(PI / 2, 0, 0), seg=28, rseg=5)
    part('hLightShield', [(METAL, shd), (GLOW, semb), (MAIN, srim)])
    # ---- TIN TITAN: a boxy robot of cans and cartons, rivets, a chest reactor and a piston fist
    core = hero_core(1.15, .9)
    ch = box((0, .48, .02), (.68, .48, .44), bevel=.03, seg=2)
    ab = box((0, .16, 0), (.46, .22, .34), bevel=.02, seg=1)
    reac = cyl((0, .5, .24), (0, .5, .27), .1, .1, 18)
    ring = torus((0, .5, .255), .1, .018, rot=(PI / 2, 0, 0), seg=18, rseg=5)
    riv = joinall([sph((x, y, .245), .018, seg=6, rings=4) for x in (-.28, .28) for y in (.3, .66)])
    vents = joinall([box((0, .14 + k * .05, .175), (.3, .015, .02), seg=1) for k in range(3)])
    sh2 = joinall([box((s * .38, .66, 0), (.22, .16, .3), bevel=.03, seg=1) for s in (1, -1)])
    part('hRoboBody', [(METAL, core, 200), (CARD, ch), (METAL, ab), (GLOW, reac), (DARK, ring), (METAL, riv), (DARK, vents), (MAIN, sh2)])
    hb = box((0, .2, .02), (.42, .34, .38), bevel=.03, seg=1)
    vis = box((0, .22, .205), (.32, .09, .02), seg=1)
    ant = joinall([cyl((s * .18, .3, 0), (s * .26, .55, 0), .015, .01, 6) for s in (1, -1)])
    ab2 = joinall([sph((s * .26, .56, 0), .035, seg=8, rings=5) for s in (1, -1)])
    jaw = box((0, .05, .1), (.3, .08, .2), bevel=.015, seg=1)
    part('hRoboHead', [(CARD, hb), (GLOW, vis), (METAL, ant), (GLOW, ab2), (METAL, jaw)])
    can = lathe([(.0, .02), (.12, .02), (.13, 0), (.13, -.4), (.11, -.42), (.1, -.44), (.1, -.52), (.12, -.54), (.12, -.8), (0, -.8)], seg=16)
    rid = joinall([torus((0, y, 0), .132, .008, seg=16, rseg=3) for y in (-.12, -.24, -.64)])
    fist = box((0, -.9, .03), (.2, .2, .2), bevel=.03, seg=1)
    part('hRoboArm', [(METAL, can), (DARK, rid), (CARD, fist)])
    leg = lathe([(.0, .04), (.14, .04), (.15, 0), (.15, -.46), (.12, -.5), (.12, -.56), (.15, -.6), (.15, -.92), (0, -.92)], seg=16)
    ft = box((0, -.98, .06), (.26, .12, .38), bevel=.03, seg=1)
    part('hRoboLeg', [(METAL, leg), (CARD, ft)])
    blaster = joinall([cyl((0, 0, -.1), (0, 0, .45), .07, .06, 12), cyl((0, 0, .45), (0, 0, .5), .08, .08, 12)])
    coil = joinall([torus((0, 0, z), .075, .012, rot=(PI / 2, 0, 0), seg=12, rseg=3) for z in (.1, .2, .3)])
    tip = sph((0, 0, .52), (.06, .06, .03), seg=10, rings=6)
    part('hRoboProp', [(METAL, blaster), (GLOW, coil), (GLOW, tip)])
    # ---- EMBER DRAGON: a scaly paper dragon with a horned snout, a crest of plates, broad wings and a long tail
    core = hero_core(1.05, .85, .9)
    bellyp = joinall([box((0, .1 + k * .12, .2 + (.03 if k in (1, 2) else 0)), (.26 - k * .02, .09, .04), bevel=.02, seg=1) for k in range(5)])
    plates = joinall([prism([(-.08, 0), (.08, 0), (0, .2)], .04, (0, .7 - i * .17, -.2 - i * .01), rot=(-.4, 0, 0)) for i in range(5)])
    tail = skin([([(0, .05, -.15), (0, -.1, -.6), (.1, -.35, -1.0), (.25, -.6, -1.3), (.4, -.8, -1.5)], [.16, .13, .1, .06, .02], None)])
    tip = prism([(-.12, 0), (.12, 0), (0, .25)], .04, (.42, -.82, -1.55), rot=(-1.6, 0, .3))
    part('hDragBody', [(MAIN, core), (CARD, bellyp), (ALT, plates), (MAIN, tail, 320), (ALT, tip)])
    dh = fuse([sph((0, .2, .04), (.21, .19, .22)), sph((0, .15, .26), (.15, .11, .16)), sph((0, .27, .1), (.18, .07, .14))], .016, 4, 600)
    jaw2 = fuse([sph((0, .05, .22), (.13, .05, .14))], .014, 2, 160)
    teeth = joinall([cyl((x, .1, .37), (x, .06, .37), .016, .002, 5) for x in (-.07, -.025, .025, .07)])
    horns = spikes([([(s * .12, .32, -.02), (s * .2, .42, -.14), (s * .24, .48, -.32)], [.05, .035, .005]) for s in (1, -1)] +
                   [([(s * .16, .2, -.1), (s * .26, .2, -.18)], [.025, .004]) for s in (1, -1)], tris=300)
    deye = joinall([sph((s * .1, .27, .2), (.045, .035, .025), seg=10, rings=6) for s in (1, -1)])
    nost = joinall([sph((s * .05, .2, .41), .018, seg=6, rings=4) for s in (1, -1)])
    part('hDragHead', [(MAIN, dh), (MAIN, jaw2), (WHITE, teeth), (TRIM, horns), (GLOW, deye), (DARK, nost)])
    a, f = hero_arm(.11, .09, 1.1)
    claws = joinall([cyl((x, -.95, .1), (x * 1.1, -1.02, .16), .02, .003, 5) for x in (-.04, 0, .04)])
    scl = joinall([box((.0, -.3 - k * .14, .09), (.12, .08, .03), rot=(-.3, 0, 0), seg=1) for k in range(3)])
    part('hDragArm', [(MAIN, a, 300), (MAIN, f), (WHITE, claws), (CARD, scl)])
    l, b, s = hero_leg(.15, .11)
    kneep = sph((0, -.48, .1), (.09, .1, .06), seg=10, rings=6)
    part('hDragLeg', [(MAIN, l, 300), (MAIN, b), (CARD, kneep), (DARK, s)])
    wing = fin([(0, 0, 0), (.15, .2, -.05), (.6, .45, -.15), (1.05, .5, -.3), (1.0, .1, -.3), (.85, -.2, -.25), (.55, -.15, -.2), (.3, -.25, -.1)], .02, 1)
    wr = joinall([cyl((0, 0, 0), p, .03, .012, 6) for p in ((.6, .45, -.15), (1.05, .5, -.3), (1.0, .1, -.3), (.85, -.2, -.25))])
    part('hDragWing', [(TRIM, wing), (MAIN, wr)])
    # ---- MOON OWL: a feathered sage with a disc face, a starry cloak and a crescent staff
    core = hero_core(1.0, .9, .8)
    cloak = lathe([(.3, .78), (.42, .6), (.48, .2), (.52, -.2), (.56, -.6), (.5, -.62), (.4, -.2), (.36, .2), (.3, .6), (.22, .74)], seg=24, s=(1, 1, .85))
    cloak = cut(cloak, (0, 0, .12), (0, 0, 1), fill=False)
    breast = fuse([sph((0, .4, .1), (.27, .3, .15))], .016, 2, 300)
    feath = joinall([prism([(-.05, 0), (.05, 0), (0, -.1)], .02, (x, y, .24), rot=(-.25, 0, 0)) for y in (.6, .48, .36, .24) for x in (-.1, 0, .1)])
    stars = joinall([star(5, .02, .05, .01, (math.sin(a) * .5, y, math.cos(a) * .5 * .85), rot=(0, a, 0)) for a, y in ((2.4, .3), (3.0, -.1), (3.6, .45), (2.8, -.45), (3.4, .1))])
    part('hOwlBody', [(MAIN, core), (DARK, cloak), (ALT, breast), (WHITE, feath), (GLOW, stars)])
    oh = fuse([sph((0, .22, 0), (.24, .23, .22))], .016, 3, 500)
    discs = joinall([cyl((s * .1, .24, .16), (s * .1, .24, .2), .1, .1, 18) for s in (1, -1)])
    oey = joinall([cyl((s * .1, .24, .2), (s * .1, .24, .215), .055, .055, 14) for s in (1, -1)])
    obk = cyl((0, .16, .2), (0, .08, .28), .045, .004, 6)
    tufts = spikes([([(s * .18, .4, 0), (s * .26, .52, -.03), (s * .32, .64, -.08)], [.07, .05, .006]) for s in (1, -1)], tris=220)
    hood = cut(sph((0, .25, -.03), (.28, .28, .27)), (0, .25, .05), (0, -.15, 1), fill=False)
    part('hOwlHead', [(ALT, oh), (WHITE, discs), (GLOW, oey), (TRIM, obk), (MAIN, tufts), (DARK, hood, 300)])
    a, f = hero_arm(.1, .08)
    wing = fin([(.05, 0, -.05), (.2, -.1, -.12), (.32, -.5, -.14), (.26, -.9, -.12), (.08, -.85, -.08)], .015, 1)
    part('hOwlArm', [(DARK, a, 300), (ALT, f), (MAIN, wing)])
    l, b, s = hero_leg(.12, .09)
    tal = joinall([cyl((x, -1.0, .2), (x * 1.2, -1.03, .28), .02, .003, 5) for x in (-.06, 0, .06)])
    part('hOwlLeg', [(DARK, l, 300), (ALT, b), (TRIM, tal), (DARK, s)])
    st = cyl((0, -.6, 0), (0, 1.1, 0), .025, .025, 8)
    cres = fin([(-.18, 1.05, 0), (-.05, 1.35, 0), (.15, 1.42, 0), (.02, 1.3, 0), (-.06, 1.12, 0)], .03)
    orb = sph((0, 1.18, 0), .06, seg=12, rings=8)
    part('hOwlProp', [(TRIM, st), (METAL, cres), (GLOW, orb)])
    META['hero'] = HERO

# ================================================================ grown-up neighbours (1.6 - 1.9 m): hip joint at y .9
# body origin = hips (neck at y .62, shoulders x .2 y .56); head origin = neck; arm .62 long; leg .9.
ADULT = dict(hip=.9, neck=.62, shX=.21, shY=.56, hipX=.1, arm=.62, leg=.9)

def adult_body(w=1.0, belly=0.0, dress=0.0, coat=0.0):
    t = [sph((0, .04, 0), (.17 * w, .12, .13)), sph((0, .28, 0), (.17 * w, .2, .13)), sph((0, .48, 0), (.2 * w, .14, .14)),
         sph((.15, .54, 0), (.08, .07, .08)), sph((-.15, .54, 0), (.08, .07, .08))]
    if belly: t.append(sph((0, .26, .06), (.19 * w * belly, .18, .14 * belly)))
    b = fuse(t, .016, 5, 600)
    neck = cyl((0, .54, 0), (0, .66, 0), .055, .05, 10)
    extra = []
    if dress: extra.append((CLOTH, lathe([(.17 * w, .1), (.21 * w, -.1), (.28 * w, -.45), (.3 * w, -.6), (.27 * w, -.6), (.2 * w, -.3), (.16 * w, .08)], seg=22, s=(1, 1, .82)), 300))
    if coat: extra.append((CLOTH, lathe([(.2 * w, .5), (.21 * w, .2), (.22 * w, -.1), (.25 * w, -.45), (.22 * w, -.45), (.2 * w, -.1), (.18 * w, .2), (.17 * w, .5)], seg=22, s=(1, 1, .8)), 300))
    return b, neck, extra

def adult_head(r=.13, jaw=1.0, nose=1.0):
    h = fuse([sph((0, .14, 0), (r, r * 1.08, r)), sph((0, .07, .03), (r * .8 * jaw, r * .7, r * .82)),
              sph((0, .12, r * .95), (r * .16 * nose, r * .2 * nose, r * .2 * nose)),
              sph((r * .97, .13, -.01), (.022, .035, .025)), sph((-r * .97, .13, -.01), (.022, .035, .025))], .009, 4, 700)
    ew, ei, eh = eyes(0, .15, r * .86, .024, .028, .045)
    mouth = cut(torus((0, .06, r * .88), .022, .005, rot=(PI / 2 - .25, 0, 0), seg=12, rseg=3), (0, .065, 0), (0, 1, 0), fill=False)
    return h, ew, ei, eh, mouth

def neighbours():
    # Granny Fern: round, shawl, apron, grey bun with a pencil, round glasses
    b, n, ex = adult_body(1.2, 1.25, dress=1)
    apron = fin([(-.17, .4, .2), (.17, .4, .2), (.25, .1, .33), (.26, -.2, .34), (.26, -.52, .32), (-.26, -.52, .32), (-.26, -.2, .34), (-.25, .1, .33)], .012, 1)
    shawl = lathe([(.1, .64), (.2, .6), (.28, .48), (.3, .4), (.27, .4), (.24, .48), (.18, .56), (.1, .6)], seg=20, s=(1, 1, .82))
    pocket = box((0, .0, .27), (.14, .1, .015), seg=1)
    part('nFernBody', [(MAIN, b), (SKIN, n)] + ex + [(WHITE, apron), (ALT, shawl), (TRIM, pocket)])
    h, ew, ei, eh, mo = adult_head(.135, 1.05)
    hair = cut(sph((0, .17, -.01), (.145, .15, .145)), (0, .14, .08), (0, -.45, .9), fill=False)
    bun = sph((0, .27, -.1), (.07, .065, .065), seg=14, rings=8)
    glas = joinall([torus((s * .045, .15, .126), .027, .005, rot=(PI / 2, 0, 0), seg=14, rseg=3) for s in (1, -1)] + [cyl((-.02, .155, .128), (.02, .155, .128), .004, .004, 4)])
    pen = cyl((.06, .28, -.12), (-.07, .32, -.06), .006, .006, 5)
    part('nFernHead', [(SKIN, h), (WHITE, ew), (DARK, ei), (WHITE, eh), (DARK, mo), (HAIR, hair, 300), (HAIR, bun), (METAL, glas), (ALT, pen)])
    # Teodor: tall and lanky, a work vest with pockets, a rolled-sleeve shirt, a flat cap and a moustache
    b, n, ex = adult_body(.95)
    vest = lathe([(.19, .54), (.21, .4), (.2, .15), (.19, .0), (.16, .0), (.17, .15), (.18, .4), (.16, .54)], seg=20, s=(1, 1, .8))
    vest = cut(vest, (0, 0, .1), (0, 0, 1), fill=False)
    pockets = joinall([box((s * .1, .3, .14), (.07, .08, .015), seg=1) for s in (1, -1)])
    tools = joinall([cyl((.1, .32, .15), (.1, .42, .15), .006, .006, 5), cyl((.12, .32, .15), (.12, .4, .15), .006, .006, 5)])
    part('nTeoBody', [(MAIN, b), (SKIN, n), (CLOTH, vest), (CLOTH, pockets), (ALT, tools)])
    h, ew, ei, eh, mo = adult_head(.125, 1.1, 1.3)
    capH = fuse([sph((0, .24, -.005), (.14, .06, .14)), sph((0, .23, .12), (.12, .02, .07))], .01, 2, 260)
    mous = spikes([([(0, .09, .13), (s * .04, .08, .13), (s * .07, .06, .12)], [.016, .014, .004]) for s in (1, -1)], tris=120)
    hairT = cut(sph((0, .15, -.03), (.135, .12, .13)), (0, .1, .05), (0, -.3, 1), fill=False)
    part('nTeoHead', [(SKIN, h), (WHITE, ew), (DARK, ei), (WHITE, eh), (DARK, mo), (CLOTH, capH), (HAIR, mous), (HAIR, hairT, 200)])
    # Bertram the postman: a buttoned coat, a satchel across the chest and a peaked cap with a badge
    b, n, ex = adult_body(1.05, 1.05, coat=1)
    satch = box((-.2, .05, .02), (.07, .16, .2), bevel=.015, seg=1)
    strap = torus((0, .3, 0), .24, .016, rot=(0, 0, -.75), s=(1, 1, .72), seg=20, rseg=4)
    btn = joinall([sph((0, y, .155), .012, seg=6, rings=4) for y in (.1, .22, .34, .46)])
    part('nBertBody', [(MAIN, b), (SKIN, n)] + ex + [(ALT, satch), (ALT, strap), (METAL, btn)])
    h, ew, ei, eh, mo = adult_head(.13, 1.15)
    capP = lathe([(.0, .3), (.13, .3), (.145, .25), (.14, .2), (0, .2)], seg=18)
    peak = fuse([sph((0, .2, .12), (.11, .015, .07))], .008, 1, 100)
    badge = sph((0, .26, .14), (.022, .022, .008), seg=8, rings=5)
    beard = fuse([sph((0, .03, .08), (.09, .06, .07))], .01, 2, 140)
    part('nBertHead', [(SKIN, h), (WHITE, ew), (DARK, ei), (WHITE, eh), (DARK, mo), (MAIN, capP), (DARK, peak), (METAL, badge), (HAIR, beard)])
    # Mira the gardener: dungarees, a neckerchief and a wide straw sun hat with a flower
    b, n, ex = adult_body(1.0)
    dung = fin([(-.15, .42, .15), (.15, .42, .15), (.17, .0, .15), (-.17, 0, .15)], .02)
    kerch = lathe([(.06, .62), (.1, .58), (.12, .55), (.06, .57)], seg=14)
    trowel = joinall([cyl((.17, .05, .12), (.17, .2, .12), .01, .01, 5), box((.17, -.03, .12), (.04, .09, .01), seg=1)])
    part('nMiraBody', [(MAIN, b), (SKIN, n), (CLOTH, dung), (ALT, kerch), (METAL, trowel)])
    h, ew, ei, eh, mo = adult_head(.125, .95)
    braid = spikes([([(0, .2, -.1), (.03, .1, -.15), (.05, -.05, -.14), (.06, -.18, -.1)], [.05, .045, .04, .015])], tris=200)
    hairM = cut(sph((0, .16, -.01), (.137, .14, .137)), (0, .14, .08), (0, -.4, .9), fill=False)
    hat = lathe([(0, .29), (.09, .29), (.11, .24), (.24, .22), (.26, .2), (.24, .195), (.11, .21), (0, .21)], seg=24)
    flw = joinall([sph((.1 + math.cos(a) * .025, .26, .05 + math.sin(a) * .025), .018, seg=6, rings=4) for a in [k / 5 * 2 * PI for k in range(5)]])
    part('nMiraHead', [(SKIN, h), (WHITE, ew), (DARK, ei), (WHITE, eh), (DARK, mo), (HAIR, hairM, 260), (HAIR, braid), (CARD, hat), (ALT, flw)])
    # Sol the baker: a big round belly in whites, an apron dusted with flour and a tall puffy hat
    b, n, ex = adult_body(1.15, 1.45)
    ap = fin([(-.18, .42, .2), (.18, .42, .2), (.27, .25, .34), (.3, -.05, .36), (.27, -.45, .3), (-.27, -.45, .3), (-.3, -.05, .36), (-.27, .25, .34)], .012, 1)
    scarf = lathe([(.07, .62), (.12, .58), (.13, .55), (.07, .58)], seg=14)
    part('nSolBody', [(WHITE, b), (SKIN, n), (CLOTH, ap), (ALT, scarf)])
    h, ew, ei, eh, mo = adult_head(.135, 1.1, 1.2)
    toque = fuse([sph((0, .3, 0), (.13, .06, .13)), sph((.05, .37, .03), (.08, .07, .08)), sph((-.05, .37, -.02), (.08, .07, .08)), sph((0, .4, -.05), (.08, .07, .08))], .012, 3, 300)
    band = lathe([(.12, .29), (.135, .27), (.135, .23), (.125, .22)], seg=18)
    mous = spikes([([(0, .09, .14), (s * .05, .085, .135), (s * .085, .1, .12)], [.02, .016, .004]) for s in (1, -1)], tris=120)
    part('nSolHead', [(SKIN, h), (WHITE, ew), (DARK, ei), (WHITE, eh), (DARK, mo), (WHITE, toque), (WHITE, band), (HAIR, mous)])
    # Old Ivo the clockkeeper: a long coat, a scarf, a pocket watch chain, white beard and a tall hat
    b, n, ex = adult_body(.9, 0, coat=1)
    scarf = lathe([(.06, .64), (.12, .6), (.13, .52), (.07, .56)], seg=14)
    tail = box((.06, .38, .12), (.05, .3, .015), rot=(0, 0, .1), seg=1)
    chain = cyl((.0, .22, .14), (.13, .18, .13), .005, .005, 4)
    watch = cyl((.13, .17, .12), (.13, .17, .14), .025, .025, 12)
    part('nIvoBody', [(MAIN, b), (SKIN, n)] + ex + [(ALT, scarf), (ALT, tail), (METAL, chain), (METAL, watch)])
    h, ew, ei, eh, mo = adult_head(.125, .95, 1.3)
    beard = fuse([sph((0, .03, .06), (.1, .1, .08)), sph((0, -.05, .07), (.06, .08, .05))], .01, 2, 220)
    brows = joinall([box((s * .045, .2, .12), (.05, .014, .014), rot=(0, 0, s * .2), seg=1) for s in (1, -1)])
    tophat = joinall([lathe([(0, .38), (.1, .38), (.1, .22), (.17, .22), (.17, .2), (0, .2)], seg=20)])
    hband = lathe([(.103, .22), (.105, .22), (.105, .26), (.103, .26)], seg=20)
    part('nIvoHead', [(SKIN, h), (WHITE, ew), (DARK, ei), (WHITE, eh), (HAIR, beard), (HAIR, brows), (DARK, tophat), (ALT, hband)])
    # shared adult limbs (palette per neighbour)
    au = skin([([(0, 0, 0), (0, -.27, .005), (0, -.5, .01)], [.06, .052, .042], None)])
    cuff = torus((0, -.48, .01), .044, .012, seg=12, rseg=4)
    hand = fuse([sph((0, -.56, .02), (.04, .055, .035)), sph((.03, -.53, .04), (.015, .025, .015))], .007, 2, 140)
    part('adArm', [(MAIN, au, 200), (TRIM, cuff), (SKIN, hand)])
    lg = skin([([(0, .02, 0), (0, -.4, .01), (0, -.82, 0)], [.075, .06, .048], None)])
    sh = fuse([sph((0, -.86, .04), (.055, .04, .1)), sph((0, -.84, -.01), (.05, .05, .05))], .008, 2, 180)
    deform(sh, lambda p: Vector((p.x, max(p.y, -.89), p.z)))
    part('adLeg', [(ALT, lg, 200), (BOOT, sh)])
    META['adult'] = ADULT

# ================================================================ shadow creatures (pivot at the ground unless noted)
def creatures():
    # Puffkin: a round cloud of soot with puffed cheeks, little arms and a curl on top (floats)
    pb = fuse([sph((0, .5, 0), (.42, .38, .4)), sph((.3, .62, -.05), (.18, .18, .18)), sph((-.32, .6, -.02), (.18, .17, .18)),
               sph((0, .82, -.05), (.2, .16, .18)), sph((.15, .3, .15), (.15, .12, .12)), sph((-.15, .3, .15), (.15, .12, .12))], .025, 5, 700)
    cheeks = joinall([sph((s * .2, .48, .32), (.11, .09, .08), seg=12, rings=6) for s in (1, -1)])
    curl = spikes([([(0, .92, -.05), (.05, 1.05, 0), (-.03, 1.1, .05), (-.06, 1.02, .04)], [.05, .04, .03, .006])], tris=120)
    pe = joinall([sph((s * .13, .62, .35), (.07, .085, .04), seg=12, rings=6) for s in (1, -1)])
    pm = sph((0, .44, .385), (.05, .06, .03), seg=10, rings=6)
    part('fPuff', [(MAIN, pb), (ALT, cheeks), (MAIN, curl), (DARK, pm)])
    part('fPuffEyes', [(GLOW, pe)])
    # Smudge: an ink blob that stands on stubby legs, two curved horns, a toothy grin and drippy tendrils
    sb = fuse([sph((0, .55, 0), (.4, .45, .36)), sph((0, .25, 0), (.36, .25, .32)), sph((0, .95, -.05), (.25, .18, .22))] +
              [sph((math.cos(a) * .32, .08, math.sin(a) * .28), (.09, .12, .09)) for a in [k / 7 * 2 * PI for k in range(7)]], .025, 5, 800)
    horns = spikes([([(s * .18, .98, 0), (s * .32, 1.12, -.05), (s * .36, 1.28, -.18)], [.07, .05, .006]) for s in (1, -1)], tris=220)
    grin = fuse([sph((0, .5, .33), (.2, .06, .05))], .012, 1, 120)
    teeth = joinall([cyl((x, .54, .37), (x, .48, .38), .02, .003, 4) for x in (-.12, -.06, 0, .06, .12)])
    se = joinall([sph((s * .13, .75, .3), (.07, .05, .04), rot=(0, 0, s * .3), seg=12, rings=6) for s in (1, -1)])
    part('fSmudge', [(MAIN, sb), (TRIM, horns), (DARK, grin), (WHITE, teeth)])
    part('fSmudgeEyes', [(GLOW, se)])
    sa = skin([([(0, 0, 0), (.1, -.15, .05), (.15, -.35, .1), (.12, -.5, .15)], [.08, .07, .05, .015], None)])
    part('fSmudgeArm', [(MAIN, sa, 200)])
    # Lurk: a long shadow cat with a tall ragged ear pair, a thin body and a curling tail (pivot at the ground, faces +z)
    lb = fuse([sph((0, .55, 0), (.22, .2, .5)), sph((0, .6, .4), (.2, .2, .2)), sph((0, .5, -.4), (.2, .18, .2))], .02, 4, 600)
    lh = fuse([sph((0, .85, .62), (.2, .17, .18)), sph((0, .8, .78), (.1, .08, .1))], .016, 3, 400)
    ears = spikes([([(s * .1, .98, .6), (s * .16, 1.15, .58), (s * .18, 1.3, .55)], [.07, .045, .006]) for s in (1, -1)], tris=200)
    tail = spikes([([(0, .55, -.6), (0, .8, -.9), (.1, 1.1, -1.0), (.2, 1.25, -.85), (.15, 1.2, -.72)], [.07, .06, .045, .03, .006])], tris=250)
    legs = joinall([cyl((sx * .14, .5, sz), (sx * .15, .0, sz + .05), .06, .04, 8) for sx in (1, -1) for sz in (.35, -.4)])
    le = joinall([sph((s * .08, .88, .76), (.045, .035, .03), rot=(0, 0, s * .3), seg=10, rings=6) for s in (1, -1)])
    part('fLurk', [(MAIN, lb), (MAIN, lh), (TRIM, ears), (MAIN, tail), (MAIN, legs)])
    part('fLurkEyes', [(GLOW, le)])
    # Old Bellows: a squat accordion-bodied creature with a long brass nozzle and patched leather cheeks
    bb = fuse([sph((0, .75, 0), (.6, .55, .5)), sph((0, .35, 0), (.55, .3, .45))], .03, 4, 700)
    pleats = joinall([torus((0, .35 + k * .14, 0), .58 - abs(k - 2.5) * .03, .03, s=(1, 1, .85), seg=24, rseg=4) for k in range(6)])
    noz = lathe([(0, 0), (.14, 0), (.11, .3), (.07, .7), (.09, .75), (.0, .75)], seg=16, rot=(PI / 2 - .2, 0, 0), c=(0, .8, .4))
    be = joinall([sph((s * .2, 1.05, .38), (.09, .1, .05), seg=12, rings=6) for s in (1, -1)])
    feet = joinall([sph((s * .3, .06, .1), (.16, .08, .2)) for s in (1, -1)])
    handles = joinall([torus((s * .62, .8, 0), .12, .03, rot=(0, 0, PI / 2), seg=14, rseg=4) for s in (1, -1)])
    part('fBellows', [(MAIN, bb), (ALT, pleats), (METAL, noz), (DARK, feet), (METAL, handles)])
    part('fBellowsEyes', [(GLOW, be)])
    # the Grand Snuffer: a towering hooded shadow in a tattered robe with a candle-snuffer hat, a crown of dark wicks and
    # long arms ending in brass snuffer cups (about 4 m). Parts: robe (pivot ground), head (pivot neck at y 3.0), arm (shoulder).
    robe = lathe([(.0, 3.0), (.35, 2.95), (.6, 2.7), (.7, 2.2), (.8, 1.5), (1.0, .6), (1.25, .05), (1.1, 0), (0, 0)], seg=26)
    robe = deform(robe, lambda p: Vector((p.x * (1 + .08 * math.sin(p.z * 9 + p.y * 3)), p.y, p.z * (1 + .08 * math.sin(p.x * 7)))))
    rags = joinall([fin([(math.sin(a) * 1.05, .7, math.cos(a) * 1.05), (math.sin(a + .25) * 1.1, .7, math.cos(a + .25) * 1.1),
                         (math.sin(a + .12) * 1.25, -.02, math.cos(a + .12) * 1.25)], .02) for a in [k / 9 * 2 * PI for k in range(9)]])
    belt = torus((0, 1.7, 0), .78, .05, seg=26, rseg=5)
    clasp = sph((0, 1.7, .8), (.12, .12, .05), seg=12, rings=6)
    part('bRobe', [(MAIN, robe), (MAIN, rags), (ALT, belt), (GLOW, clasp)])
    hood = cut(sph((0, .35, 0), (.55, .5, .5)), (0, .3, .25), (0, 0, 1), fill=True)
    face = sph((0, .3, .1), (.38, .34, .3), seg=16, rings=10)
    hat = lathe([(0, 1.6), (.08, 1.55), (.3, .95), (.45, .7), (.5, .65), (.47, .62), (0, .62)], seg=20)
    brim = torus((0, .65, 0), .48, .04, seg=24, rseg=5)
    wicks = joinall([cyl((math.sin(a) * .36, .8, math.cos(a) * .36), (math.sin(a) * .42, 1.05, math.cos(a) * .42), .025, .01, 5) for a in [k / 7 * 2 * PI for k in range(7)]])
    beye = joinall([sph((s * .14, .38, .38), (.08, .05, .03), rot=(0, 0, s * -.25), seg=12, rings=6) for s in (1, -1)])
    part('bHead', [(MAIN, hood), (DARK, face), (METAL, hat), (ALT, brim), (TRIM, wicks)])
    part('bEyes', [(GLOW, beye)])
    arm = skin([([(0, 0, 0), (.15, -.6, .1), (.2, -1.2, .25), (.15, -1.7, .35)], [.16, .13, .1, .07], None)])
    sleeve = lathe([(.18, .05), (.26, -.3), (.36, -.8), (.3, -.85), (.2, -.4), (.15, 0)], seg=16, rot=(0, 0, -.12))
    cup = lathe([(0, 0), (.05, 0), (.06, -.05), (.2, -.2), (.24, -.45), (.22, -.47), (0, -.47)], seg=16, c=(.15, -1.75, .38))
    part('bArm', [(MAIN, arm, 300), (MAIN, sleeve), (METAL, cup)])

# ================================================================ street props (pivot at the ground)
def props():
    # iron lantern post with a four-sided glass housing (glass is its own part so the game can light each one)
    base = lathe([(0, 0), (.22, 0), (.22, .1), (.16, .16), (.12, .3), (.08, .34), (.07, .4), (0, .4)], seg=12)
    pole = cyl((0, .38, 0), (0, 2.9, 0), .055, .045, 10)
    collar = joinall([torus((0, y, 0), .07, .02, seg=12, rseg=4) for y in (.6, 2.7)])
    arm = joinall([cyl((0, 2.75, 0), (0, 3.0, 0), .05, .05, 8)])
    cap = lathe([(0, 3.62), (.05, 3.6), (.26, 3.42), (.24, 3.38), (.0, 3.38)], seg=4, rot=(0, PI / 4, 0))
    frame = joinall([cyl((sx * .16, 3.0, sz * .16), (sx * .2, 3.4, sz * .2), .015, .015, 4) for sx in (1, -1) for sz in (1, -1)])
    tray = lathe([(0, 2.98), (.18, 2.98), (.18, 3.03), (0, 3.03)], seg=4, rot=(0, PI / 4, 0))
    finial = sph((0, 3.7, 0), .05, seg=8, rings=5)
    part('pPostIron', [(DARK, base), (DARK, pole), (METAL, collar), (DARK, arm), (DARK, cap), (DARK, frame), (DARK, tray), (METAL, finial)])
    glass = lathe([(0, 3.03), (.16, 3.03), (.2, 3.38), (0, 3.38)], seg=4, rot=(0, PI / 4, 0))
    part('pPostGlass', [(GLOW, glass)])
    # round paper lantern with ribs, a top cap and a tassel (hangs from its top at y 0)
    paper = lathe([(.0, -.06), (.12, -.08), (.24, -.2), (.29, -.36), (.27, -.52), (.17, -.64), (.0, -.66)], seg=20)
    part('pPaper', [(GLOW, paper)])
    ribs = joinall([torus((0, y, 0), rr, .006, seg=20, rseg=3) for y, rr in ((-.2, .245), (-.36, .292), (-.52, .272))])
    cap = joinall([cyl((0, -.02, 0), (0, -.09, 0), .1, .12, 12), cyl((0, -.62, 0), (0, -.68, 0), .12, .1, 12)])
    tas = cyl((0, -.68, 0), (0, -.86, 0), .02, .035, 6)
    part('pPaperFrame', [(DARK, ribs), (DARK, cap), (ALT, tas)])
    # carved pumpkin (shell + a glowing face insert) and a plain pumpkin
    def pumpkin_shell(r=.32, h=.26):
        lobes = []
        for k in range(8):
            a = k / 8 * 2 * PI
            lobes.append(sph((math.sin(a) * r * .42, h, math.cos(a) * r * .42), (r * .58, h * .98, r * .58), rot=(0, a, 0), seg=16, rings=10))
        sh = fuse(lobes, .02, 3, 700)
        deform(sh, lambda p: Vector((p.x, max(p.y, .01), p.z)))
        stem = cyl((0, h * 1.8, 0), (.03, h * 2.25, .02), .035, .022, 7)
        return sh, stem
    sh, stem = pumpkin_shell()
    face = joinall([prism([(-.07, -.04), (.07, -.04), (0, .07)], .06, (s * .11, .32, .3), rot=(-.1, 0, 0)) for s in (1, -1)] +
                   [prism([(-.16, .0), (-.08, -.06), (0, -.02), (.08, -.06), (.16, 0), (.1, -.12), (0, -.15), (-.1, -.12)], .06, (0, .2, .3), rot=(-.1, 0, 0))])
    leaf = fin([(.03, .5, .0), (.12, .56, .05), (.2, .52, .0), (.1, .5, -.02)], .01)
    part('pPumpkin', [(MAIN, sh), (TRIM, stem), (TRIM, leaf)])
    part('pPumpkinFace', [(GLOW, face)])
    sh2, stem2 = pumpkin_shell(.22, .17)
    part('pPumpkinSmall', [(MAIN, sh2), (TRIM, stem2)])
    # porch: two steps, a landing, two posts, a rail, a little pitched roof and a door with a knocker (faces +z, x width 2.4)
    st = joinall([box((0, .1, .95), (1.5, .2, .4)), box((0, .3, .65), (1.5, .2, .4)), box((0, .45, .1), (2.4, .1, 1.3))])
    posts = joinall([box((s * 1.1, 1.55, .65), (.12, 2.1, .12), seg=1) for s in (1, -1)])
    rail = joinall([box((s * .95, .95, .65), (.3, .06, .06), seg=1) for s in (1, -1)] + [box((s * 1.1, .95, .2), (.06, .06, .8), seg=1) for s in (1, -1)] +
                   [box((s * x, .7, .65), (.04, .5, .04), seg=1) for s in (1, -1) for x in (.85, 1.0)])
    roof = joinall([box((s * .66, 2.78, .55), (1.45, .08, 1.35), rot=(0, 0, s * -.32), seg=1) for s in (1, -1)])
    trim = box((0, 2.55, 1.2), (2.5, .12, .06), seg=1)
    door = box((0, 1.5, -.52), (1.0, 2.0, .08), bevel=.01, seg=1)
    panels = joinall([box((sx * .22, y, -.47), (.34, .55, .02), seg=1) for sx in (1, -1) for y in (1.0, 1.9)])
    frm = joinall([box((s * .56, 1.5, -.5), (.1, 2.1, .12), seg=1) for s in (1, -1)] + [box((0, 2.56, -.5), (1.22, .1, .12), seg=1)])
    knob = sph((.35, 1.45, -.45), .04, seg=8, rings=5)
    knock = torus((0, 1.75, -.45), .07, .012, rot=(PI / 2, 0, 0), seg=14, rseg=4)
    mat = box((0, .51, .45), (.9, .02, .5), seg=1)
    part('pPorch', [(MAIN, st), (TRIM, posts), (TRIM, rail), (ALT, roof), (TRIM, trim), (CARD, door), (CARD, panels), (TRIM, frm), (METAL, knob), (METAL, knock), (CLOTH, mat)])
    # picket fence section (2 m along x)
    pk = joinall([prism([(-.045, 0), (.045, 0), (.045, .8), (0, .9), (-.045, .8)], .03, (-.9 + i * .2, 0, 0)) for i in range(10)])
    rails = joinall([box((0, y, -.03), (2.0, .06, .025), seg=1) for y in (.2, .62)])
    part('pFence', [(WHITE, pk), (WHITE, rails)])
    # mailbox on a post
    mb = joinall([box((0, .55, 0), (.08, 1.1, .08), seg=1), lathe([(0, 0), (.13, 0), (.13, .25), (0, .25)], seg=14, rot=(PI / 2, 0, 0), c=(0, 1.22, -.2))])
    flag = box((.15, 1.3, -.05), (.02, .2, .05), seg=1)
    part('pMailbox', [(MAIN, mb), (ALT, flag)])
    # heavy crate with iron straps
    cr = box((0, .45, 0), (1.0, .9, 1.0), bevel=.03, seg=1)
    sl = joinall([box((0, y, 0), (1.03, .09, 1.03), seg=1) for y in (.15, .75)] + [box((s * .3, .45, 0), (.08, .92, 1.03), seg=1) for s in (1, -1)])
    part('pCrate', [(CARD, cr), (DARK, sl)])
    # Pickle the cat: sitting, tail curled round, a bell collar
    cb = fuse([sph((0, .14, -.02), (.11, .13, .14)), sph((0, .3, .05), (.1, .09, .09)), sph((0, .27, .12), (.05, .04, .04))], .01, 3, 400)
    cears = spikes([([(s * .05, .36, .05), (s * .07, .43, .05)], [.03, .004]) for s in (1, -1)], tris=60)
    ctail = spikes([([(0, .03, -.14), (.12, .03, -.05), (.14, .03, .08), (.08, .03, .14)], [.03, .028, .022, .005])], tris=120)
    cey = joinall([sph((s * .035, .31, .125), (.017, .017, .01), seg=8, rings=5) for s in (1, -1)])
    bell = sph((0, .2, .12), .017, seg=8, rings=5)
    part('pCat', [(MAIN, cb), (MAIN, cears), (ALT, ctail), (GLOW, cey), (METAL, bell)])
    # treat bag and a cardboard part box (pickups)
    bag = fuse([sph((0, .14, 0), (.13, .14, .12)), sph((0, .27, 0), (.06, .05, .06))], .01, 3, 260)
    tie = torus((0, .25, 0), .055, .012, seg=12, rseg=4)
    part('pTreatBag', [(MAIN, bag), (ALT, tie)])
    candy = joinall([sph((0, 0, 0), (.06, .05, .05), seg=10, rings=6)])
    wrap = joinall([cyl((s * .05, 0, 0), (s * .1, 0, 0), .004, .04, 6) for s in (1, -1)])
    part('pCandy', [(MAIN, candy), (ALT, wrap)])

GROUPS = {'kids': kids, 'costumes': costumes, 'heroes': heroes, 'neighbours': neighbours, 'creatures': creatures, 'props': props}

def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    names = [a for a in sys.argv[1:] if a in GROUPS] or list(GROUPS)
    for n in names: GROUPS[n]()
    obs = [o for o, _ in PARTS.values()]
    for o in obs: o.hide_render = True
    for o in obs:
        o.hide_render = False; K.bake_ao([o], samples=16); o.hide_render = True
    kit = {}; total = 0
    for name, (o, flat) in PARTS.items():
        kit[name] = BK.pack(o, flat); total += BK.tri_count(o)
        print(name, BK.tri_count(o), 'tris')
    print('total', total, 'tris')
    js = ('// Generated by tools/blender/lanternkit.py in Blender ' + bpy.app.version_string + '. Do not edit by hand.\n'
          '// The LANTERN STREET cast (kids, cardboard costumes, hero forms, neighbours, shadow creatures, the Grand Snuffer) and\n'
          '// street props as rigid sculpted parts with pivots at their joints: quantised positions (p), area-weighted normals (N),\n'
          '// baked ambient occlusion (a), palette slot per vertex (s), triangles (i), f = flat shaded. Left limbs only.\n'
          '// Axes: x = the character\'s left, y = up, z = forward.\n'
          'export const LANTERN_KIT=' + json.dumps(kit, separators=(',', ':')) + ';\n'
          'export const LANTERN_META=' + json.dumps(META, separators=(',', ':')) + ';\n')
    out = os.environ.get('LANTERN_OUT') or os.path.join(K.ROOT, 'js', 'chars3d', 'lantern.js')
    with open(out, 'w') as f: f.write(js)
    print(out, len(js) // 1024, 'KB')

if __name__ == '__main__':
    main()
