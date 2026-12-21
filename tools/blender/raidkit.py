# Pixel Arcade raid kit, built in Blender (bpy 5.x):  python3 tools/blender/raidkit.py  -> js/chars3d/raiders.js
# Characters and loot props for EXFIL (extract/), as rigid parts whose origin is the joint pivot of the bone they ride on,
# so the game parents each part to its joint and animates with plain rotations (no skinning). Same skeleton as the
# operator kit (opkit.py), whose generic sleeves, trousers and boots this kit reuses:
#   hips  pelvis + belt (bone at .95 m)   torso  waist to shoulders (hips + .05)   head  neck + head + headgear (torso + .50)
#   pack  backpack, rides the torso bone   armU/armF  upper arm / forearm + gloved fist   thigh/shin/boot  leg chain
# Original designs:
#   Raiders (contractor-style operators, several loadouts):
#     rdPlate   combat shirt under a plate carrier: shingled magazine pouches, admin pouch, radio, drag handle
#     rdRig     softshell jacket under a chest rig: four rifle pouches, two pistol pouches, crossed back straps
#     rdHeavy   heavy carrier with a ballistic collar, side plates and a groin flap
#     rdPatrol  duty shirt with a soft patrol vest, shoulder radio, ID panel (Halyard security)
#     heads: rdNvg (high-cut helmet, NVG mount with tubes flipped up, battery pack, headset, balaclava),
#            rdHelm (helmet, headset, goggles on the brim, balaclava), rdCap (cap, headset, glasses, balaclava),
#            rdVisor (heavy helmet with a raised face shield, balaclava), rdPatrolCap (cap, headset, bare face)
#   Scavengers (drifters): scvJacket (padded work jacket, scarf, shell bandolier), scvHoodie (hoodie, sling bag strap),
#     scvVest (hoodie under a taped soft armour panel); heads scvBeanie, scvHood (hood up, half-mask respirator),
#     scvCap, scvHelm (old steel pot helmet over a scarf mask)
#   Packs: packAssault (MOLLE assault pack), packHauler (frame pack with a bedroll), packSling, packRuck (canvas rucksack)
#   Loot props (origin on the floor at the centre): pWeaponCase, pSafe, pDuffel, pMedCase, pAmmoCan
# Palette slots: top pants gear skin hair accent boot metal dark white lip pouch mask lens.
# Authoring axes: x = the wearer's left, y = up, z = forward (three.js), metres.
#   python3 tools/blender/raidkit.py --fast   quick low-sample AO bake while iterating
import bpy, sys, os, math, json
from mathutils import Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import charkit as K
import brawlkit as BK
import agentkit as AK
import opkit as OK
from brawlkit import sph, box, cyl, torus, lathe, fuse, skin, deform, cut, fin, joinall, PARTS

TOP, PANTS, GEAR, SKIN, HAIR, ACCENT, BOOT, METAL, DARK, WHITE, LIP, POUCH, MASK, LENS = range(14)
PI = math.pi
loft, tube, ball = AK.loft, AK.tube, AK.ball
part, body, front, carrier, mag_pouches, straps_over = OK.part, OK.body, OK.front, OK.carrier, OK.mag_pouches, OK.straps_over
UA, LA, TH, SH, SHOULDER, NECK_Y, HY = OK.UA, OK.LA, OK.TH, OK.SH, OK.SHOULDER, OK.NECK_Y, OK.HY

def solid(ob, t, off=1):
    so = ob.modifiers.new('so', 'SOLIDIFY'); so.thickness = t; so.offset = off; BK.apply_mods(ob)
    for p in ob.data.polygons: p.use_smooth = True
    return ob

def zipper(zf, y0, y1, x=0.0):
    return box((x, (y0 + y1) / 2, zf((y0 + y1) / 2, x) + .004), (.007, y1 - y0, .004), .001)

# ---------------------------------------------------------------- raider torsos
def torso_rdPlate():
    ch = body(1.03, 1.04)
    zf = front(ch)
    pl = carrier(.09, .42, .178, .15, .134)
    zp = front(pl)
    st = straps_over(.13, .12, w=.05)
    cum = loft([(.02, .176, .14, .132), (.1, .178, .143, .134)], 22, .6)
    mags = joinall([box((x, .16, zp(.16) + .024), (.05, .1, .045), .007) for x in (-.056, 0, .056)])
    bung = joinall([cyl((x, .205, zp(.16) + .024), (x, .225, zp(.16) + .024), .016, .016, 8) for x in (-.056, 0, .056)])
    admin = box((0, .3, zp(.3) + .016), (.13, .07, .03), .008)
    patch = box((0, .36, zp(.36) + .004), (.09, .04, .004), .001)
    radio = joinall([box((.165, .24, .02), (.035, .09, .05), .006), cyl((.168, .29, .03), (.172, .42, .03), .004, .003, 5)])
    ifak = box((-.168, .18, .0), (.035, .08, .07), .008)
    handle = torus((0, .43, -.142), .03, .007, rot=(PI / 2, 0, 0), s=(1.4, 1, 1), seg=12, rseg=4)
    collar = lathe([(.066, .46), (.074, .47), (.072, .505), (.064, .51)], seg=18, loop=True)
    part('rdPlate', [(TOP, ch, 480), (GEAR, pl, 300), (GEAR, st), (GEAR, cum), (POUCH, mags, 180), (DARK, bung), (POUCH, admin), (ACCENT, patch),
                     (DARK, radio), (POUCH, ifak), (DARK, handle), (TOP, collar)])

def torso_rdRig():
    ch = body(1.05, 1.06)
    zf = front(ch)
    rig_ = loft([(.15, .172, .15, .0), (.24, .176, .152, .0), (.3, .172, .148, .0)], 22, .55)
    cut(rig_, (0, 0, .04), (0, 0, -1), fill=True)
    mags = joinall([box((-.09 + i * .06, .22, .175), (.05, .11, .04), .007) for i in range(4)])
    flaps = joinall([box((-.09 + i * .06, .272, .197), (.054, .024, .006), .002) for i in range(4)])
    pist = joinall([box((s * .15, .2, .12), (.03, .08, .035), .006, rot=(0, s * .5, 0)) for s in (1, -1)])
    xstr = joinall([skin([([(s * .14, .3, .1), (s * .15, .43, .02), (0, .36, -.115), (-s * .14, .14, -.1)], [(.022, .005)] * 4, None)], sub=1) for s in (1, -1)])
    zp = zipper(zf, .05, .46)
    collar = lathe([(.07, .44), (.082, .46), (.08, .51), (.07, .515)], seg=18, loop=True)
    hem = loft([(-.07, .158, .114, .11), (-.03, .158, .114, .11)], 24, .72, cap0=False, cap1=False)
    pocket = box((.11, .38, zf(.38, .11) + .006), (.06, .07, .01), .004)
    part('rdRig', [(TOP, ch, 480), (POUCH, rig_, 160), (POUCH, mags, 200), (DARK, flaps), (POUCH, pist), (DARK, xstr), (METAL, zp), (TOP, collar), (TOP, hem), (TOP, pocket)])

def torso_rdHeavy():
    ch = body(1.07, 1.08)
    pl = carrier(.02, .44, .19, .16, .145)
    zp = front(pl)
    st = straps_over(.15, .14, x=.095, w=.065)
    col = lathe([(.1, .43), (.118, .455), (.112, .53), (.09, .54), (.085, .47)], seg=22, loop=True)
    cut(col, (0, .52, .07), (0, .3, 1), fill=False)
    sides = joinall([box((s * .19, .2, 0), (.03, .2, .2), .012) for s in (1, -1)])
    groin = fin([(-.07, .03, zp(.04) + .006), (.07, .03, zp(.04) + .006), (.05, -.13, zp(.04) + .02), (-.05, -.13, zp(.04) + .02)], .022)
    mags = joinall([box((x, .14, zp(.14) + .024), (.05, .1, .045), .007) for x in (-.056, 0, .056)])
    patch = box((0, .33, zp(.33) + .004), (.16, .05, .006), .002)
    lamp = cyl((.14, .37, zp(.37, .12) + .004), (.14, .37, zp(.37, .12) + .045), .016, .016, 10)
    part('rdHeavy', [(TOP, ch, 440), (GEAR, pl, 340), (GEAR, st), (GEAR, col, 220), (GEAR, sides), (GEAR, groin), (POUCH, mags, 180), (ACCENT, patch), (DARK, lamp)])

def torso_rdPatrol():
    ch = body(1.02, 1.03)
    zf = front(ch)
    vest = loft([(.08, .172, .13, .122), (.26, .178, .133, .124), (.41, .17, .114, .11)], 22, .6)
    zv = front(vest)
    panel = box((0, .33, zv(.33) + .004), (.15, .045, .005), .002)
    radio = joinall([box((-.11, .3, zv(.3, -.11) + .016), (.04, .085, .03), .005), cyl((-.115, .34, zv(.3, -.11) + .016), (-.115, .44, zv(.3, -.11) + .016), .004, .003, 5)])
    cable = skin([([(-.11, .35, zv(.35, -.11) + .02), (-.13, .42, .07), (-.12, .44, .03)], [.005] * 3, None)], sub=1)
    mic = box((-.12, .44, .04), (.03, .04, .02), .005)
    pouch = joinall([box((s * .09, .16, zv(.16, s * .09) + .022), (.05, .075, .035), .006) for s in (1, -1)])
    collar = lathe([(.064, .46), (.072, .47), (.07, .5), (.062, .505)], seg=18, loop=True)
    btns = joinall([ball((0, y, zf(y) + .002), (.006, .006, .003), 6, 4) for y in (.04, .44)])
    part('rdPatrol', [(TOP, ch, 480), (GEAR, vest, 260), (WHITE, panel), (DARK, radio), (DARK, cable), (DARK, mic), (POUCH, pouch), (TOP, collar), (DARK, btns)])

# ---------------------------------------------------------------- scavenger torsos
def scarf(y=.46, r=.085):
    return fuse([torus((0, y, 0), r, .03, s=(1, 1, .9), seg=18, rseg=6), sph((.03, y - .05, .07), (.04, .06, .02), rot=(.3, 0, -.2))], .008, 3, 260)

def torso_scvJacket():
    ch = body(1.08, 1.1, belly=.012)
    jk = OK.shell(ch, .012)
    cut(jk, (0, -.075, 0), (0, -1, 0), fill=False)
    jk = solid(jk, .006)
    zf = front(jk)
    pk = joinall([box((s * .085, .32, zf(.32, s * .085) + .006), (.07, .075, .012), .004) for s in (1, -1)])
    low = joinall([box((s * .1, .07, zf(.07, s * .1) + .008), (.08, .08, .014), .004) for s in (1, -1)])
    zp = zipper(zf, -.06, .44)
    col = lathe([(.074, .43), (.09, .45), (.094, .49), (.08, .5)], seg=18, loop=True)
    band = skin([([(.15, .42, .05), (.04, .28, zf(.28) + .02), (-.1, .1, zf(.1, -.1) + .02), (-.17, -.03, .02)], [(.024, .006)] * 4, None)], sub=1)
    shells = joinall([cyl((x, y, zf(y, x) + .03), (x, y + .03, zf(y, x) + .03), .009, .009, 6) for x, y in ((.08, .24), (.05, .2), (.02, .16), (-.01, .13), (-.04, .1))])
    patches = box((-.09, .2, zf(.2, -.09) + .004), (.06, .05, .004), .001, rot=(0, 0, .2))
    part('scvJacket', [(TOP, ch, 300), (TOP, jk, 520), (TOP, pk), (TOP, low), (METAL, zp), (TOP, col), (MASK, scarf(), 200), (DARK, band), (ACCENT, shells), (POUCH, patches)])

def torso_scvHoodie():
    ch = body(1.04, 1.06)
    zf = front(ch)
    kanga = fin([(-.12, .04, zf(.04) + .006), (.12, .04, zf(.04) + .006), (.1, .14, zf(.14) + .004), (-.1, .14, zf(.14) + .004)], .008)
    strings = joinall([cyl((s * .03, .46, zf(.42) + .01), (s * .035, .34, zf(.34) + .01), .004, .004, 5) for s in (1, -1)])
    hem = loft([(-.07, .156, .112, .108), (-.03, .156, .112, .108)], 24, .72, cap0=False, cap1=False)
    strap = skin([([(-.15, .43, .03), (-.04, .3, zf(.3) + .012), (.1, .12, zf(.12, .1) + .012), (.17, .0, .03)], [(.02, .005)] * 4, None)], sub=1)
    bag = box((.17, .0, .06), (.05, .12, .14), .02)
    part('scvHoodie', [(TOP, ch, 520), (TOP, kanga), (WHITE, strings), (TOP, hem), (TOP, OK.hood_down()), (DARK, strap), (POUCH, bag)])

def torso_scvVest():
    ch = body(1.04, 1.06)
    zf = front(ch)
    panel = loft([(.08, .17, .14, .13), (.24, .176, .142, .132), (.4, .166, .12, .112)], 20, .6)
    zp = front(panel)
    tape = joinall([box((0, y, zp(y) + .003), (.3, .03, .004), .001) for y in (.14, .3)])
    side = joinall([box((s * .172, .24, 0), (.012, .08, .14), .003) for s in (1, -1)])
    pouch = box((.07, .22, zp(.22, .07) + .02), (.06, .07, .035), .006)
    part('scvVest', [(TOP, ch, 480), (GEAR, panel, 260), (WHITE, tape), (DARK, side), (POUCH, pouch), (TOP, OK.hood_down()), (MASK, scarf(.47, .08), 160)])

# ---------------------------------------------------------------- hips
def hips_rd():
    p = OK.pelvis(1.02)
    belt = OK.belt(w=1.05, wide=True, slot=GEAR)
    hol = joinall([box((-.19, -.03, .02), (.04, .14, .075), .01), box((-.19, .05, .035), (.045, .04, .065), .006)])
    mag = joinall([box((s * .12, .06, .12), (.04, .07, .03), .005) for s in (1, -1)])
    dump = box((.1, .0, -.13), (.11, .09, .05), .012)
    tq = box((.17, .04, -.04), (.035, .07, .03), .005)
    part('rdHips', [(PANTS, p, 240), belt, (DARK, hol), (POUCH, mag), (POUCH, dump), (ACCENT, tq), (METAL, box((0, .07, .127), (.05, .04, .012), .003))])

def hips_scv():
    p = OK.pelvis(1.03)
    belt = OK.belt()
    buckle = box((0, .07, .118), (.045, .03, .01), .002)
    sheath = box((.17, -.02, .04), (.025, .14, .04), .006, rot=(0, 0, -.15))
    bottle = cyl((-.17, -.04, -.03), (-.17, .06, -.03), .035, .035, 10)
    rag = fin([(.1, .05, -.11), (.16, .05, -.09), (.17, -.12, -.1), (.11, -.1, -.12)], .006)
    part('scvHips', [(PANTS, p, 240), belt, (METAL, buckle), (DARK, sheath), (GEAR, bottle), (MASK, rag)])

# ---------------------------------------------------------------- arms (left; the game mirrors) and legs
def arms():
    OK.arms()
    for nm in ('teeU', 'teeF'): PARTS.pop(nm, None)
    # raider: combat shirt sleeve with a shoulder pocket and blank patch, gloved forearm with a watch
    pk = box((.068, -.08, 0), (.012, .07, .06), .004)
    pt = box((.075, -.07, 0), (.004, .04, .05), .001)
    OK.sleeve_up('rdU', .066, .056, extra=[(TOP, pk), (ACCENT, pt)])
    fo = tube(.02, -.22, .059, .049, 14, 4, 1.0, 1.0, .004)
    gl = tube(-.2, -.25, .048, .043, 12, 1)
    watch = box((.0, -.19, .0), (.06, .02, .06), .004)
    part('rdF', [(TOP, fo, 200), (DARK, gl), (DARK, watch)] + OK.fist(DARK))

def legs():
    OK.legs()
    for nm in ('trackT', 'trackS'): PARTS.pop(nm, None)
    th = tube(.04, -TH, .094, .07, 16, 5, 1.08, 1.0, .008)
    pk = box((.09, -.22, .01), (.03, .11, .09), .01)
    strap = torus((0, -.28, .0), .084, .006, s=(1, 1, .95), seg=16, rseg=3)
    part('rdT', [(PANTS, th, 220), (PANTS, pk), (DARK, strap)])

# ---------------------------------------------------------------- heads (pivot at the base of the neck)
def headset(y=HY + .085):
    hs = joinall([cyl((.092, y, .005), (.112, y, .005), .04, .036, 14), cyl((-.092, y, .005), (-.112, y, .005), .04, .036, 14)])
    mic = skin([([(.1, y - .02, .03), (.085, y - .05, .075), (.035, y - .06, .1)], [.0045] * 3, None)], sub=1)
    return [(DARK, hs, 200), (DARK, mic)]

def helmet(cut_low=.085, heavy=False):
    hl = sph((0, HY + .13, -.01), (.116 if heavy else .113, .108, .128), seg=28, rings=16)
    cut(hl, (0, HY + cut_low, 0), (0, -1, 0), fill=False)
    cut(hl, (0, HY + .125, .085), (0, -.55, .8), fill=False)
    if not heavy:
        for s in (1, -1): cut(hl, (s * .1, HY + .09, .02), (s * .6, -.8, .2), fill=False)
    hl = solid(hl, .014 if heavy else .012)
    rails = joinall([box((s * .11, HY + .12, .0), (.012, .026, .11), .003) for s in (1, -1)])
    velcro = box((0, HY + .23, -.02), (.08, .006, .07), .002)
    return [(GEAR, hl, 440), (DARK, rails), (GEAR, velcro)]

def nvg():
    shroud = box((0, HY + .19, .12), (.05, .036, .02), .005)
    arm = joinall([box((0, HY + .21, .14), (.03, .025, .035), .004), box((0, HY + .235, .15), (.06, .02, .03), .004)])
    tubes = joinall([cyl((s * .032, HY + .25, .125), (s * .032, HY + .25, .2), .019, .017, 12) for s in (1, -1)])
    lens = joinall([cyl((s * .032, HY + .25, .2), (s * .032, HY + .25, .204), .016, .016, 12) for s in (1, -1)])
    batt = box((0, HY + .17, -.135), (.07, .04, .03), .006)
    cable = skin([([(.0, HY + .19, -.135), (.06, HY + .22, -.07), (.03, HY + .24, .1)], [.004] * 3, None)], sub=1)
    return [(DARK, shroud), (DARK, arm), (DARK, tubes), (LENS, lens), (POUCH, batt), (DARK, cable)]

def heads():
    # raider: helmet with an NVG mount, tubes flipped up, headset, balaclava
    h, f = OK.face_parts(keep=('eyes', 'lids'))
    part('rdNvg', [(SKIN, h, 460)] + f + OK.balaclava(h) + [OK.neck()] + helmet() + nvg() + headset())
    # raider: helmet, goggles resting on the brim, headset, balaclava
    h, f = OK.face_parts(keep=('eyes', 'lids'))
    gog = joinall([ball((s * .036, HY + .2, .1), (.03, .02, .014), 12, 8) for s in (1, -1)])
    gfr = fuse([sph((0, HY + .2, .094), (.074, .028, .026))], .006, 2, 140)
    part('rdHelm', [(SKIN, h, 460)] + f + OK.balaclava(h) + [OK.neck()] + helmet() + headset() + [(DARK, gfr), (LENS, gog)])
    # raider: ball cap over a balaclava, headset, shooting glasses
    h, f = OK.face_parts(keep=('eyes', 'lids'))
    cp = sph((0, HY + .124, -.004), (.1, .092, .11), seg=24, rings=14)
    cut(cp, (0, HY + .105, 0), (0, -1, -.25), fill=True)
    bill = fin([(-.07, HY + .14, .075), (.07, HY + .14, .075), (.06, HY + .125, .16), (0, HY + .122, .175), (-.06, HY + .125, .16)], .006)
    gl = joinall([fin([(s * .006, HY + .108, .105), (s * .056, HY + .112, .09), (s * .059, HY + .09, .088), (s * .01, HY + .088, .102)], .004) for s in (1, -1)])
    part('rdCap', [(SKIN, h, 460)] + f + OK.balaclava(h) + [OK.neck(), (GEAR, cp, 240), (GEAR, bill), (LENS, gl)] + headset(HY + .08))
    # raider: heavy helmet with a raised face shield
    h, f = OK.face_parts(keep=('eyes', 'lids'))
    vis = sph((0, HY + .1, .0), (.13, .13, .145), seg=24, rings=14)
    cut(vis, (0, 0, .03), (0, 0, -1), fill=False)
    cut(vis, (0, HY + .02, 0), (0, -1, 0), fill=False)
    cut(vis, (0, HY + .2, 0), (0, 1, 0), fill=False)
    vis = solid(vis, .008)
    deform(vis, lambda p: Vector((p.x, p.y + max(0, p.z) * .55 + .045, p.z - .01)))
    hinge = joinall([cyl((s * .118, HY + .14, .0), (s * .13, HY + .14, .0), .02, .02, 10) for s in (1, -1)])
    part('rdVisor', [(SKIN, h, 460)] + f + OK.balaclava(h) + [OK.neck()] + helmet(.06, True) + [(LENS, vis, 260), (METAL, hinge)] + headset(HY + .07))
    # Halyard patrol: cap and headset, bare face
    h, f = OK.face_parts()
    cp = sph((0, HY + .118, -.004), (.094, .09, .106), seg=24, rings=14)
    cut(cp, (0, HY + .1, 0), (0, -1, -.25), fill=True)
    bill = fin([(-.07, HY + .135, .07), (.07, HY + .135, .07), (.06, HY + .12, .155), (0, HY + .117, .17), (-.06, HY + .12, .155)], .006)
    hc = AK.hair_cap(.135, .05, 1.012); cut(hc, (0, .125, 0), (0, 1, 0), fill=False); OK.lift(hc)
    part('rdPatrolCap', [(SKIN, h, 560)] + f + [OK.neck(), (HAIR, hc, 240), (GEAR, cp, 240), (GEAR, bill)] + headset(HY + .08))
    # scavenger: beanie, stubble
    h, f = OK.face_parts()
    bn = sph((0, HY + .14, -.008), (.098, .09, .11), seg=24, rings=14)
    cut(bn, (0, HY + .14, 0), (0, -1, -.15), fill=False)
    fold = lathe([(.1, HY + .124), (.104, HY + .132), (.104, HY + .158), (.1, HY + .164)], seg=24, s=(1, 1, 1.1), loop=True)
    deform(fold, lambda p: Vector((p.x, p.y - p.z * .12, p.z - .006)))
    stub = [(sl, OK.lift(o)) for sl, o, *_ in AK.beard(False)][:1]
    part('scvBeanie', [(SKIN, h, 560)] + f + [OK.neck(), (ACCENT, bn, 300), (ACCENT, fold)] + stub)
    # scavenger: hood up and a half-mask respirator
    h, f = OK.face_parts(keep=('eyes', 'lids', 'brows'))
    hood = sph((0, HY + .11, -.02), (.122, .135, .14), seg=24, rings=14)
    cut(hood, (0, HY + .08, .09), (0, .2, 1), fill=False)
    cut(hood, (0, HY - .03, 0), (0, -1, 0), fill=False)
    hood = solid(hood, .012)
    resp = fuse([sph((0, HY + .045, .09), (.052, .045, .04)), sph((0, HY + .03, .118), (.03, .028, .025))], .005, 2, 220)
    cans = joinall([cyl((s * .04, HY + .03, .105), (s * .072, HY + .018, .125), .022, .022, 12) for s in (1, -1)])
    part('scvHood', [(SKIN, h, 520)] + f + [OK.neck(), (TOP, hood, 320), (DARK, resp), (GEAR, cans)])
    # scavenger: worn cap, hair, beard
    h, f = OK.face_parts()
    cp = sph((0, HY + .118, -.004), (.094, .09, .106), seg=24, rings=14)
    cut(cp, (0, HY + .1, 0), (0, -1, -.25), fill=True)
    bill = fin([(-.07, HY + .135, .07), (.07, HY + .135, .07), (.06, HY + .115, .15), (0, HY + .11, .165), (-.06, HY + .115, .15)], .006)
    hc = AK.hair_cap(.135, .03, 1.016); cut(hc, (0, .125, 0), (0, 1, 0), fill=False); OK.lift(hc)
    bd = [(sl, OK.lift(o)) for sl, o, *_ in AK.beard(True)]
    part('scvCap', [(SKIN, h, 560)] + f + [OK.neck(), (HAIR, hc, 240), (ACCENT, cp, 240), (ACCENT, bill)] + bd)
    # scavenger: old steel pot helmet with a brim, scarf over the face
    h, f = OK.face_parts(keep=('eyes', 'lids', 'brows'))
    pot = lathe([(0, HY + .25), (.05, HY + .245), (.095, HY + .21), (.118, HY + .15), (.124, HY + .1), (.15, HY + .085), (.152, HY + .078), (.118, HY + .09)], seg=26, s=(1, 1, 1.08))
    sc = OK.shell(h, .012)
    cut(sc, (0, HY + .085, .05), (0, 1, .1), fill=False)
    sc = solid(sc, .004)
    BK.dec(sc, 500)
    strap = skin([([(.11, HY + .1, .0), (.085, HY + .0, .03), (0, HY - .03, .06), (-.085, HY + .0, .03), (-.11, HY + .1, .0)], [(.005, .002)] * 5, None)], sub=1)
    part('scvHelm', [(SKIN, h, 520)] + f + [OK.neck(), (GEAR, pot, 300), (MASK, sc), (DARK, strap)])

# ---------------------------------------------------------------- backpacks (ride the torso bone)
def molle(x0, x1, y0, y1, z, rows=3):
    return joinall([box(((x0 + x1) / 2, y0 + (y1 - y0) * (i + .5) / rows, z), (x1 - x0, .012, .006), .001) for i in range(rows)])

def packs():
    zb = -.16
    # assault pack: rounded box, front MOLLE rows, compression straps, top grab handle, zipper arc, hydration port
    b = fuse([box((0, .27, zb - .09), (.3, .4, .17), .05), box((0, .17, zb - .18), (.22, .16, .04), .02)], .012, 3, 520)
    mo = molle(-.1, .1, .1, .22, zb - .205)
    comp = joinall([box((s * .15, y, zb - .09), (.012, .02, .18), .002) for s in (1, -1) for y in (.18, .34)])
    hd = torus((0, .48, zb - .09), .035, .008, rot=(0, 0, PI / 2), seg=12, rseg=4)
    zp = torus((0, .3, zb - .175), .13, .004, rot=(PI / 2, 0, 0), s=(1, 1.4, 1), seg=20, rseg=3)
    cut(zp, (0, .25, 0), (0, -1, 0), fill=False)
    straps = joinall([skin([([(s * .09, .44, zb + .01), (s * .1, .46, .02), (s * .12, .4, .12)], [(.025, .006)] * 3, None)], sub=1) for s in (1, -1)])
    part('packAssault', [(POUCH, b, 520), (GEAR, mo), (DARK, comp), (DARK, hd), (METAL, zp), (DARK, straps)])
    # frame hauler: tall pack, lid, bedroll, side bottles, frame bars
    b = fuse([box((0, .26, zb - .12), (.36, .6, .22), .07), box((0, .55, zb - .11), (.33, .08, .2), .04)], .014, 3, 620)
    roll = cyl((-.21, .62, zb - .11), (.21, .62, zb - .11), .075, .075, 14)
    ties = joinall([torus((x, .62, zb - .11), .078, .007, rot=(0, 0, PI / 2), seg=14, rseg=3) for x in (-.13, .13)])
    bot = joinall([cyl((s * .2, .08, zb - .12), (s * .2, .26, zb - .12), .04, .04, 12) for s in (1, -1)])
    frame = joinall([cyl((s * .17, -.06, zb + .0), (s * .17, .58, zb + .0), .009, .009, 6) for s in (1, -1)] + [cyl((-.17, -.06, zb), (.17, -.06, zb), .009, .009, 6)])
    pocket = box((0, .16, zb - .24), (.24, .2, .05), .02)
    straps = joinall([skin([([(s * .09, .46, zb + .01), (s * .1, .47, .02), (s * .12, .4, .12)], [(.028, .007)] * 3, None)], sub=1) for s in (1, -1)])
    part('packHauler', [(POUCH, b, 600), (GEAR, roll), (DARK, ties), (METAL, bot), (DARK, frame), (POUCH, pocket), (DARK, straps)])
    # sling: small one-strap bag high on the back
    b = fuse([box((-.04, .32, zb - .05), (.22, .26, .1), .04)], .012, 3, 300)
    strap = skin([([(-.13, .43, zb + .02), (.0, .46, .05), (.13, .44, .1)], [(.02, .005)] * 3, None)], sub=1)
    part('packSling', [(POUCH, b, 300), (DARK, strap), (METAL, box((-.04, .43, zb - .1), (.18, .006, .006), .001))])
    # canvas rucksack: flap with buckled straps, two side pockets
    b = fuse([sph((0, .25, zb - .1), (.17, .22, .11)), box((0, .2, zb - .1), (.3, .26, .16), .05)], .014, 3, 480)
    flap = fuse([sph((0, .42, zb - .1), (.15, .06, .12))], .01, 2, 160)
    buck = joinall([box((s * .07, .32, zb - .2), (.03, .14, .008), .002) for s in (1, -1)])
    side = joinall([box((s * .17, .14, zb - .1), (.06, .14, .12), .025) for s in (1, -1)])
    straps = joinall([skin([([(s * .09, .44, zb + .01), (s * .1, .46, .02), (s * .12, .4, .12)], [(.022, .005)] * 3, None)], sub=1) for s in (1, -1)])
    part('packRuck', [(POUCH, b, 480), (POUCH, flap), (METAL, buck), (POUCH, side), (DARK, straps)])

# ---------------------------------------------------------------- loot props (origin on the floor at the centre)
def props():
    # weapon case: long hard case lying flat, ribbed lid, four latches, handle, padlock tabs
    w, d, h = 1.12, .4, .16
    shell_ = box((0, h / 2, 0), (w, h, d), .025)
    ribs = joinall([box((0, h + .003, z), (w - .12, .008, .03), .003) for z in (-.1, 0, .1)])
    seam = box((0, h * .55, 0), (w + .006, .012, d + .006), .003)
    latches = joinall([box((x, h * .55, d / 2 + .012), (.06, .05, .022), .004) for x in (-.4, -.15, .15, .4)])
    hd = box((0, h * .55, d / 2 + .04), (.16, .022, .03), .008)
    feet = joinall([box((x, .006, z), (.06, .012, .06), .003) for x in (-.5, .5) for z in (-.15, .15)])
    part('pWeaponCase', [(GEAR, shell_, 240), (GEAR, ribs), (DARK, seam), (METAL, latches), (DARK, hd), (DARK, feet)])
    # safe: heavy steel box, recessed door, dial, three-spoke handle, hinges, feet
    w, h, d = .62, .78, .56
    bd = box((0, h / 2 + .03, 0), (w, h, d), .02)
    door = box((0, h / 2 + .03, d / 2 + .006), (w - .1, h - .1, .02), .008)
    dial = joinall([cyl((.08, h * .62, d / 2 + .016), (.08, h * .62, d / 2 + .04), .055, .05, 20), cyl((.08, h * .62, d / 2 + .04), (.08, h * .62, d / 2 + .05), .02, .018, 10)])
    hub = cyl((.08, h * .38, d / 2 + .016), (.08, h * .38, d / 2 + .05), .025, .025, 10)
    sp = joinall([cyl((.08, h * .38, d / 2 + .045), (.08 + math.cos(a) * .1, h * .38 + math.sin(a) * .1, d / 2 + .045), .008, .008, 6) for a in (PI / 2, PI / 2 + 2 * PI / 3, PI / 2 + 4 * PI / 3)])
    knobs = joinall([ball((.08 + math.cos(a) * .1, h * .38 + math.sin(a) * .1, d / 2 + .045), .016, 8, 6) for a in (PI / 2, PI / 2 + 2 * PI / 3, PI / 2 + 4 * PI / 3)])
    hinge = joinall([cyl((-w / 2 + .02, y - .05, d / 2 + .01), (-w / 2 + .02, y + .05, d / 2 + .01), .018, .018, 8) for y in (h * .25, h * .8)])
    plate = box((0, h * .85, d / 2 + .018), (.18, .04, .004), .001)
    feet = joinall([box((x, .015, z), (.08, .03, .08), .005) for x in (-.24, .24) for z in (-.2, .2)])
    part('pSafe', [(GEAR, bd, 200), (GEAR, door), (METAL, dial), (METAL, hub), (METAL, sp), (DARK, knobs), (DARK, hinge), (ACCENT, plate), (DARK, feet)])
    # duffel: soft cylinder bag lying along x, end caps, two carry handles, zipper, shoulder strap
    b = fuse([cyl((-.36, .17, 0), (.36, .17, 0), .17, .17, 20), sph((-.36, .17, 0), (.05, .17, .17)), sph((.36, .17, 0), (.05, .17, .17))], .018, 4, 520)
    deform(b, lambda p: Vector((p.x, max(.01, p.y * (.85 + .15 * min(1, p.y / .17))), p.z * (1 + max(0, .1 - p.y) * 1.2))))
    caps = joinall([cyl((s * .4, .17, 0), (s * .42, .17, 0), .14, .13, 18) for s in (1, -1)])
    hd = joinall([torus((x, .33, 0), .05, .01, rot=(PI / 2, 0, 0), s=(1, 1, 1.3), seg=12, rseg=4) for x in (-.1, .1)])
    for o in [hd]: cut(o, (0, .32, 0), (0, -1, 0), fill=False)
    zp = box((0, .335, .03), (.62, .01, .012), .002)
    strap = skin([([(-.38, .2, .17), (-.1, .05, .26), (.15, .04, .25), (.38, .2, .17)], [(.022, .005)] * 4, None)], sub=1)
    part('pDuffel', [(POUCH, b, 520), (DARK, caps), (DARK, hd), (METAL, zp), (DARK, strap)])
    # medical case: white hard case, red cross on the lid, handle, latches
    w, h, d = .52, .3, .34
    bd = box((0, h / 2, 0), (w, h, d), .03)
    lid = box((0, h + .004, 0), (w - .06, .01, d - .06), .004)
    cross = joinall([box((0, h + .012, 0), (.2, .006, .06), .001), box((0, h + .012, 0), (.06, .006, .2), .001)])
    seam = box((0, h * .62, 0), (w + .006, .01, d + .006), .002)
    lat = joinall([box((x, h * .62, d / 2 + .01), (.05, .045, .016), .004) for x in (-.15, .15)])
    hd = box((0, h * .62, d / 2 + .035), (.13, .02, .025), .008)
    side = box((w / 2 + .002, h * .4, 0), (.004, .08, .08), .001)
    part('pMedCase', [(WHITE, bd, 200), (WHITE, lid), (ACCENT, cross), (DARK, seam), (METAL, lat), (DARK, hd), (ACCENT, side)])
    # ammo can: steel box with a lid clamp and handle
    bd = box((0, .095, 0), (.28, .19, .14), .012)
    lid = box((0, .195, 0), (.29, .02, .15), .006)
    clamp = box((.15, .15, 0), (.012, .08, .06), .003)
    hd = torus((0, .21, 0), .05, .007, rot=(0, 0, 0), s=(1.2, 1, .2), seg=12, rseg=4)
    cut(hd, (0, .205, 0), (0, -1, 0), fill=False)
    stencil = box((0, .1, .072), (.18, .04, .003), .001)
    part('pAmmoCan', [(GEAR, bd, 120), (GEAR, lid), (METAL, clamp), (DARK, hd), (ACCENT, stencil)])

# ---------------------------------------------------------------- outfits (the game mixes these by loadout)
FITS = {
    'rdA': dict(torso='rdPlate', hips='rdHips', head='rdNvg', armU='rdU', armF='rdF', thigh='rdT', shin='cargoSP', boot='bootT', pack='packAssault'),
    'rdB': dict(torso='rdRig', hips='rdHips', head='rdCap', armU='bombU', armF='bombF', thigh='cargoT', shin='cargoS', boot='bootT', pack='packSling'),
    'rdC': dict(torso='rdHeavy', hips='rdHips', head='rdVisor', armU='guardU', armF='padF', thigh='rdT', shin='cargoSP', boot='bootT', pack='packHauler'),
    'rdD': dict(torso='rdPlate', hips='rdHips', head='rdHelm', armU='rdU', armF='rdF', thigh='rdT', shin='cargoSP', boot='bootT', pack='packAssault'),
    'ptA': dict(torso='rdPatrol', hips='aegCHips', head='rdPatrolCap', armU='dutyU', armF='dutyF', thigh='dutyTH', shin='cargoS', boot='bootT', pack=None),
    'scA': dict(torso='scvJacket', hips='scvHips', head='scvBeanie', armU='bombU', armF='bombF', thigh='jeansT', shin='jeansS', boot='bootT', pack='packRuck'),
    'scB': dict(torso='scvHoodie', hips='scvHips', head='scvHood', armU='hoodU', armF='hoodF', thigh='cargoT', shin='cargoS', boot='trainer', pack=None),
    'scC': dict(torso='scvVest', hips='scvHips', head='scvHelm', armU='hoodU', armF='hoodF', thigh='jeansT', shin='jeansS', boot='trainer', pack='packSling'),
    'scD': dict(torso='scvJacket', hips='scvHips', head='scvCap', armU='bombU', armF='bombF', thigh='cargoT', shin='cargoS', boot='bootT', pack=None),
}

HEADS = ('rdNvg', 'rdHelm', 'rdCap', 'rdVisor', 'rdPatrolCap', 'scvBeanie', 'scvHood', 'scvCap', 'scvHelm')
TORSOS = ('rdPlate', 'rdRig', 'rdHeavy', 'rdPatrol', 'scvJacket', 'scvHoodie', 'scvVest')

def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    torso_rdPlate(); torso_rdRig(); torso_rdHeavy(); torso_rdPatrol(); torso_scvJacket(); torso_scvHoodie(); torso_scvVest()
    hips_rd(); hips_scv(); OK.hips_aeg('aegCHips', False)
    arms(); legs(); OK.boots(); heads(); packs(); props()
    used = {v for f in FITS.values() for v in f.values() if v} | {'pWeaponCase', 'pSafe', 'pDuffel', 'pMedCase', 'pAmmoCan', 'packRuck', 'packHauler', 'packSling', 'packAssault',
                                                               'rdNvg', 'rdHelm', 'rdCap', 'rdVisor', 'rdPatrolCap', 'scvBeanie', 'scvHood', 'scvCap', 'scvHelm', 'cargoSP', 'cargoS', 'jeansS', 'jeansT', 'cargoT'}
    for nm in list(PARTS):
        if nm not in used:
            o, _ = PARTS.pop(nm); bpy.data.objects.remove(o)
    # keep crowds cheap: cap each part's triangle budget
    for nm, (o, _) in PARTS.items():
        cap = 2300 if nm in HEADS else 1700 if nm in TORSOS else 560 if nm in ('bootT', 'trainer') else 900 if nm.startswith(('pack', 'p')) or 'Hips' in nm else None
        if cap: BK.dec(o, cap)
    obs = [o for o, _ in PARTS.values()]
    for o in obs: o.hide_render = True
    fast = '--fast' in sys.argv
    for o in obs:
        o.hide_render = False; K.bake_ao([o], samples=6 if fast else 24); o.hide_render = True
        bpy.context.scene.world.light_settings.distance = .12
    kit = {}; total = 0
    for name, (o, flat) in PARTS.items():
        kit[name] = BK.pack(o, flat); n = BK.tri_count(o); total += n
        print(name, n, 'tris')
    print('total', total, 'tris')
    js = ('// Generated by tools/blender/raidkit.py in Blender ' + bpy.app.version_string + '. Do not edit by hand.\n'
          '// EXFIL raiders (contractor loadouts), Halyard patrol, scavengers, backpacks and loot props (weapon case, safe,\n'
          '// duffel, med case, ammo can) as rigid parts with pivots at their joints: quantised positions (p), area-weighted\n'
          '// normals (N), baked ambient occlusion (a), palette slot per vertex (s), triangles (i). Left limbs only; the game mirrors.\n'
          '// Slots: top pants gear skin hair accent boot metal dark white lip pouch mask lens. Axes: x = left, y = up, z = forward.\n'
          'export const RAID=' + json.dumps(kit, separators=(',', ':')) + ';\n'
          'export const RAID_FITS=' + json.dumps(FITS, separators=(',', ':')) + ';\n'
          'export const RAID_SKEL=' + json.dumps({'UA': UA, 'LA': LA, 'TH': TH, 'SH': SH, 'shoulder': SHOULDER, 'neck': NECK_Y}, separators=(',', ':')) + ';\n')
    out = os.environ.get('RAID_OUT') or os.path.join(K.ROOT, 'js', 'chars3d', 'raiders.js')
    with open(out, 'w') as f: f.write(js)
    print(out, len(js) // 1024, 'KB')

if __name__ == '__main__':
    main()
