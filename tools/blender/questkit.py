# Pixel Arcade quest kit, built in Blender (bpy 5.x):  python3 tools/blender/questkit.py  -> js/chars3d/quest.js
# The cast of WILD QUEST (quest/): a young adventurer (tunic, hooded cloak, swept hair, satchel, bracers, boots), the
# Thornhide brute (a hulking bark-and-moss forest brute with a wooden war mask, used with a hood for its archers), the
# bog slime (a glossy blob with a leaf sprout) and the stone sentinel (a moss-grown walking ruin with rune channels).
# Plus the hero's arsenal: traveler's sword, knight's broadsword, wooden spear, the brute's spiked club, the rune blade
# and a round shield. Every character is split into rigid parts with the pivot at its joint, matching the joint chain
# of quest/rig.js (hips, spine, chest, head, upper arm, forearm with the hand, thigh, shin, foot). Organic masses are
# unions of ellipsoids and Skin-modifier limbs fused by a voxel Remesh; gear is modelled as separate pieces so colour
# borders stay crisp. Each vertex carries a palette slot, and Cycles bakes ambient occlusion into vertex colours.
# Left limbs only: the game mirrors them for the right side. Authoring axes: x = the character's left, y = up,
# z = forward (three.js axes). Glowing pieces that the game pulses (sentinel runes) are exported as separate parts.
#   QUEST_OUT=/tmp/x.js python3 tools/blender/questkit.py hero   builds just the named groups into a scratch file.
import bpy, sys, os, math, json, random
from mathutils import Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import charkit as K
import brawlkit as BK
from brawlkit import sph, ico, box, cyl, torus, lathe, prism, skin, fuse, dec, joinall, deform, fin, cut, spikes, both, rock, shard

PI = math.pi
# palette slots (the game maps each to a colour per character / variant)
MAIN, TRIM, SKIN, GLOW, HAIR, LEATH, BOOT, WHITE, DARK, METAL, CLOTH, MOSS, ALT = range(13)
PARTS = BK.PARTS          # name -> (object, flat); BK.part() registers there
META = {}

def part(name, pieces, flat=False):
    return BK.part(name, pieces, flat)

# ---------------------------------------------------------------- the hero: about 1.8 m, joint lengths of quest/rig.js
# hip .92, spine .24, chest .28, neck +.06, shoulder x .2 / y .24, upper arm .3, forearm .27, hip x .1, thigh .44, shin .42
def hero():
    sp, ch, ua, fa, th, sh = .24, .28, .3, .27, .44, .42
    # hips: pelvis, the tunic's flared skirt with a hem band, the belt with a buckle and a satchel on the right hip
    pel = fuse([sph((0, -.02, 0), (.155, .1, .11)), sph((.1, -.07, 0), (.075, .08, .08)), sph((-.1, -.07, 0), (.075, .08, .08))], .012, 4, 200)
    skirt = lathe([(.15, .06), (.165, -.02), (.19, -.12), (.22, -.22), (.235, -.27), (.225, -.275), (.2, -.2), (.17, -.1), (.14, -.02), (.13, .05)],
                  seg=22, s=(1, 1, .78))
    hem = torus((0, -.255, 0), .228, .013, s=(1, 1, .78), seg=24, rseg=5)
    belt = torus((0, .05, 0), .158, .022, s=(1, 1.15, .76), seg=20, rseg=6)
    buckle = box((0, .05, .125), (.06, .05, .018), bevel=.006, seg=1)
    satchel = fuse([box((-.17, -.06, -.02), (.05, .13, .15), bevel=.02, seg=2)], .01, 2, 120)
    flap = box((-.197, -.02, -.02), (.012, .07, .155), bevel=.004, seg=1)
    strapD = cyl((.13, .06, .07), (-.16, .01, -.02), .009, .009, 5)
    part('heroHips', [(ALT, pel), (MAIN, skirt, 300), (TRIM, hem), (LEATH, belt), (METAL, buckle), (LEATH, satchel), (BOOT, flap), (LEATH, strapD)])
    # spine: the waist under the tunic
    waist = fuse([sph((0, .1, 0), (.15, .16, .108)), sph((0, .0, 0), (.152, .07, .108))], .012, 5, 220)
    part('heroSpine', [(MAIN, waist)])
    # chest: tunic torso with stitched panels, a leather chest strap for the shield, the hood bunched behind the neck,
    # cloak clasp and the neck
    chest = fuse([sph((0, .1, 0), (.175, .15, .118)), sph((.12, .2, -.01), (.085, .07, .09)), sph((-.12, .2, -.01), (.085, .07, .09)),
                  sph((0, -.01, 0), (.155, .07, .108))], .012, 6, 360)
    seam = torus((0, .1, .0), .176, .006, rot=(PI / 2, 0, 0), s=(1, 1, .9), seg=20, rseg=4)
    strap = torus((0, .1, 0), .19, .016, rot=(0, 0, .72), s=(1, 1, .7), seg=20, rseg=5)
    stud = sph((.075, .17, .125), .018, seg=8, rings=5)
    hood = fuse([torus((0, .27, -.03), .1, .05, s=(1.15, 1, 1.1), seg=18, rseg=8), sph((0, .22, -.13), (.13, .1, .07))], .012, 3, 260)
    collar = lathe([(.06, .23), (.085, .27), (.08, .3), (.065, .3)], seg=14, s=(1.1, 1, 1))
    clasp = sph((.06, .26, .085), (.025, .025, .012), seg=10, rings=6)
    nk = cyl((0, .22, 0), (0, .36, 0), .05, .046, 12)
    part('heroChest', [(MAIN, chest), (TRIM, seam), (LEATH, strap), (METAL, stud), (CLOTH, hood), (TRIM, collar), (METAL, clasp), (SKIN, nk, 60)])
    # head: a young face, eyes with irises and brows, swept chestnut hair with a fringe, side locks and a tied tail
    r = .118
    h = fuse([sph((0, .12, -.005), (r * .95, r * 1.05, r)), sph((0, .065, .03), (r * .72, r * .6, r * .8)), sph((0, .02, .06), (r * .35, r * .25, r * .3)),
              sph((.045, .07, .075), r * .3), sph((-.045, .07, .075), r * .3),
              sph((r * .93, .1, -.01), (r * .12, r * .26, r * .17), rot=(0, 0, -.2)), sph((-r * .93, .1, -.01), (r * .12, r * .26, r * .17), rot=(0, 0, .2)),
              sph((0, .1, .118), (r * .12, r * .14, r * .16))], .008, 5, 760)
    eyes, iris, brows = [], [], []
    for s in (1, -1):
        eyes.append(sph((s * .042, .126, .093), (.021, .017, .012), seg=12, rings=8))
        iris.append(sph((s * .042, .126, .102), (.011, .013, .006), seg=10, rings=6))
        brows.append(cyl((s * .022, .155, .107), (s * .066, .151, .095), .008, .006, 6))
    mouth = cyl((-.018, .062, .106), (.018, .062, .106), .004, .004, 6)
    cap = cut(sph((0, .135, -.02), (r * 1.06, r * 1.08, r * 1.08)), (0, .14, .06), (0, -.55, .83), fill=False)
    locks = []
    for i in range(7):       # swept fringe clumps falling to the right
        t_ = i / 6 - .5; x = t_ * r * 1.5
        locks.append(([(x, .235, .02), (x - .03, .215, .1), (x - .065, .155, .122)], [(.042, .017), (.034, .014), (.005, .005)]))
    for i in range(9):       # back of the head, sweeping down
        a = (i / 8 - .5) * 2.6
        x, z = math.sin(a) * r * .95, -math.cos(a) * r * .95
        locks.append(([(x * .8, .2, z * .8), (x * 1.05, .14, z * 1.05), (x * 1.0, .06, z * 1.02)], [(.035, .014), (.03, .012), (.006, .005)]))
    for s in (1, -1):        # side locks in front of the ears
        locks.append(([(s * .1, .16, .03), (s * .115, .1, .04), (s * .11, .03, .045)], [(.022, .012), (.02, .01), (.004, .004)]))
    tail = [([(0, .16, -.12), (0, .1, -.17), (.01, .02, -.19), (.03, -.07, -.18)], [(.035, .03), (.04, .035), (.03, .025), (.006, .006)])]
    tie = torus((0, .15, -.125), .03, .01, rot=(PI / 2 - .3, 0, 0), seg=12, rseg=4)
    part('heroHead', [(SKIN, h), (WHITE, joinall(eyes)), (DARK, joinall(iris)), (HAIR, joinall(brows)), (TRIM, mouth),
                      (HAIR, cap, 220), (HAIR, spikes(locks + tail, tris=700)), (TRIM, tie)])
    # upper arm: tunic sleeve with a rolled cuff
    au = skin([([(0, .02, 0), (0, -.12, 0), (0, -.3, 0)], [.062, .058, .05], None)])
    puff = sph((0, -.01, 0), (.075, .07, .072), seg=14, rings=8)
    cuff = torus((0, -.24, 0), .056, .016, seg=14, rseg=5)
    part('heroArmU', [(MAIN, au, 160), (MAIN, puff, 80), (CLOTH, cuff)])
    # left shoulder only: a layered leather pauldron with a brass rim
    pd = fuse([sph((.02, .02, 0), (.1, .075, .1)), sph((.05, -.04, 0), (.08, .05, .09))], .01, 2, 140)
    pd = cut(pd, (0, -.03, 0), (0, -1, 0), fill=True)
    rim = torus((.035, -.025, 0), .095, .009, rot=(0, 0, -.35), seg=18, rseg=4)
    part('heroPauldron', [(LEATH, pd), (METAL, rim)])
    # forearm: bare skin, a laced leather bracer, a gloved fist
    fo = skin([([(0, .01, 0), (0, -.1, 0), (0, -.22, 0)], [.048, .05, .04], None)])
    brac = lathe([(.046, -.08), (.058, -.085), (.06, -.2), (.05, -.215), (.044, -.21)], seg=14)
    lace = joinall([torus((0, y, 0), .059, .005, seg=12, rseg=3) for y in (-.11, -.14, -.17)])
    fist = fuse([sph((0, -.275, .005), (.042, .05, .046)), sph((-.004, -.25, .04), (.016, .022, .022)), sph((.008, -.305, .012), (.034, .022, .04))], .006, 3, 200)
    part('heroArmF', [(SKIN, fo, 120), (LEATH, brac), (METAL, lace), (LEATH, fist)])
    # thigh: trousers; shin: trousers into the boot shaft with a knee guard
    tg = skin([([(0, .04, 0), (0, -.18, .008), (0, -.44, 0)], [.078, .072, .056], None)])
    part('heroThigh', [(ALT, tg, 180)])
    sn = skin([([(0, .01, 0), (0, -.14, -.01), (0, -.42, 0)], [.056, .056, .044], None)])
    shaft = lathe([(.052, -.2), (.068, -.19), (.066, -.24), (.06, -.42), (.052, -.42)], seg=16)
    fold = torus((0, -.2, 0), .066, .016, s=(1, 1, 1.05), seg=16, rseg=5)
    knee = fuse([sph((0, -.005, .045), (.05, .06, .035))], .008, 2, 80)
    part('heroShin', [(ALT, sn, 140), (BOOT, shaft), (BOOT, fold), (LEATH, knee)])
    # foot: the boot itself (pivot at the ankle, sole on y = -0.04)
    bt = fuse([sph((0, -.005, .0), (.05, .045, .055)), sph((0, -.012, .06), (.046, .032, .07)), sph((0, -.012, .12), (.04, .026, .04))], .008, 3, 260)
    deform(bt, lambda p: Vector((p.x, max(p.y, -.034), p.z)))
    sole = box((0, -.036, .045), (.09, .012, .2), bevel=.006, seg=1)
    part('heroFoot', [(BOOT, bt), (DARK, sole)])
    META['hero'] = dict(sp=sp, ch=ch, ua=ua, fa=fa, th=th, sh=sh)

# ---------------------------------------------------------------- the Thornhide brute: a hunched forest brute (about 1.9 m to the horns)
# hip .72, spine .26, chest .32, neck +.06, shoulder x .3, upper arm .34, forearm .32, hip x .15, thigh .34, shin .34
BARK = dict(disp=.02, disp_size=.05)
def brute():
    hip = fuse([sph((0, -.02, 0), (.27, .15, .2)), sph((.15, -.1, 0), (.13, .12, .13)), sph((-.15, -.1, 0), (.13, .12, .13))], .02, 3, 260)
    belt = torus((0, .02, 0), .29, .03, s=(1, 1.3, .8), seg=18, rseg=5)
    flapF = fin([(-.15, .0, .22), (.15, .0, .22), (.14, -.32, .25), (.0, -.38, .26), (-.14, -.3, .25)], .014, 1)
    flapB = fin([(-.18, .0, -.2), (.18, .0, -.2), (.17, -.34, -.24), (0, -.4, -.25), (-.17, -.32, -.24)], .014, 1)
    bones = joinall([cyl((x, -.02, .24), (x * 1.1, -.12, .27), .012, .02, 6) for x in (-.12, -.04, .05, .13)])
    part('bruteHips', [(MAIN, hip), (LEATH, belt), (LEATH, flapF), (LEATH, flapB), (WHITE, bones)])
    gut = fuse([sph((0, .12, .02), (.29, .2, .24)), sph((0, .1, .12), (.22, .17, .16))], .02, 5, 360, **BARK)
    part('bruteSpine', [(MAIN, gut)])
    # chest: a barrel torso with a hump, bark plates over the back, a moss mantle and thorn spikes along the spine
    body = fuse([sph((0, .16, 0), (.34, .22, .26)), sph((0, .3, -.12), (.3, .17, .2)), sph((.24, .28, 0), (.16, .13, .15)), sph((-.24, .28, 0), (.16, .13, .15)),
                 sph((.1, .16, .17), (.14, .11, .1)), sph((-.1, .16, .17), (.14, .11, .1))], .022, 6, 520, **BARK)
    plates = joinall([ico((x, .36, -.25 + abs(x) * .3), (.12, .05, .1), 1, .2, int(i + 3), rot=(-.6, x * 2, 0)) for i, x in enumerate((-.16, 0, .16))])
    moss = fuse([sph((0, .42, -.06), (.3, .07, .2)), sph((.22, .38, 0), (.14, .06, .14)), sph((-.22, .38, 0), (.14, .06, .14))], .02, 2, 300, .03, .04)
    thorns = joinall([cyl((0, .45 - i * .09, -.2 - i * .06), (0, .56 - i * .1, -.3 - i * .08), .03, .003, 5) for i in range(4)] +
                     [cyl((s * .26, .44, -.05), (s * .36, .55, -.1), .025, .003, 5) for s in (1, -1)])
    nk = cyl((0, .3, .02), (0, .42, .08), .13, .11, 12)
    sling = torus((0, .18, 0), .36, .022, rot=(0, 0, -.6), s=(1, 1, .75), seg=18, rseg=5)
    part('bruteChest', [(MAIN, body), (DARK, plates, 160), (MOSS, moss), (WHITE, thorns), (MAIN, nk, 80), (LEATH, sling)])
    # head: heavy brow, jutting jaw with tusks, pointed ears, a carved wooden war mask with antler horns
    hd = fuse([sph((0, .12, 0), (.17, .16, .17)), sph((0, .05, .09), (.16, .1, .13)), sph((0, .17, .1), (.17, .05, .09)),
               sph((.17, .14, -.02), (.04, .06, .1), rot=(0, .3, 0)), sph((-.17, .14, -.02), (.04, .06, .1), rot=(0, -.3, 0))], .014, 4, 520)
    tusks = joinall([cyl((s * .07, .04, .17), (s * .09, .13, .21), .02, .004, 6) for s in (1, -1)])
    mask = cut(fuse([sph((0, .15, .09), (.15, .12, .11))], .012, 3), (0, 0, .1), (0, 0, -1), True)
    mask = cut(mask, (0, .07, 0), (0, -1, 0), True)
    holes = joinall([sph((s * .055, .16, .2), (.03, .022, .02), seg=10, rings=6) for s in (1, -1)])
    paint = joinall([box((0, .21, .2), (.18, .018, .02), seg=1), box((0, .12, .205), (.02, .1, .02), seg=1)])
    horns = spikes([([(s * .1, .22, .05), (s * .18, .32, -.02), (s * .26, .4, -.06), (s * .3, .48, -.02)], [.03, .026, .018, .003]) for s in (1, -1)] +
                   [([(s * .2, .36, -.04), (s * .27, .36, .04)], [.012, .003]) for s in (1, -1)], tris=300)
    part('bruteHead', [(MAIN, hd), (WHITE, tusks), (TRIM, mask), (DARK, holes), (CLOTH, paint), (WHITE, horns)])
    eyes = joinall([sph((s * .055, .16, .198), (.016, .012, .01), seg=8, rings=5) for s in (1, -1)])
    part('bruteEyes', [(GLOW, eyes)])
    # arms: knotted muscle, a bark shoulder plate (left only), a hide wrap and a big three-clawed hand
    au = fuse([skin([([(0, .04, 0), (0, -.14, 0), (0, -.34, 0)], [.12, .115, .09], None)]), sph((0, .0, 0), (.14, .13, .14))], .018, 2, 300, **BARK)
    part('bruteArmU', [(MAIN, au)])
    spl = fuse([ico((.04, .05, 0), (.17, .1, .17), 2, .18, 11), sph((.08, .1, 0), (.12, .05, .14))], .02, 1, 200)
    part('brutePauldron', [(DARK, spl), (MOSS, fuse([sph((.06, .13, 0), (.12, .04, .12))], .02, 1, 120, .02, .04))])
    fo = fuse([skin([([(0, .02, 0), (0, -.12, .01), (0, -.26, 0)], [.095, .1, .075], None)])], .018, 1, 220, **BARK)
    wrap = lathe([(.08, -.14), (.1, -.145), (.098, -.24), (.078, -.25)], seg=14)
    hand = fuse([sph((0, -.33, .01), (.085, .08, .09)), sph((-.03, -.3, .08), (.035, .04, .04))], .014, 3, 200)
    claws = joinall([cyl((x, -.38, .06), (x * 1.1, -.44, .1), .016, .002, 5) for x in (-.04, 0, .04)])
    part('bruteArmF', [(MAIN, fo), (LEATH, wrap), (MAIN, hand), (WHITE, claws)])
    tg = fuse([skin([([(0, .05, 0), (0, -.15, .02), (0, -.34, 0)], [.13, .12, .09], None)])], .018, 1, 220, **BARK)
    part('bruteThigh', [(MAIN, tg)])
    sn = fuse([skin([([(0, .02, 0), (0, -.14, -.02), (0, -.33, 0)], [.095, .1, .07], None)])], .018, 1, 180, **BARK)
    wrapS = lathe([(.07, -.2), (.095, -.2), (.09, -.3), (.07, -.31)], seg=14)
    part('bruteShin', [(MAIN, sn), (LEATH, wrapS)])
    ft = fuse([sph((0, .0, .04), (.1, .055, .14)), sph((0, .01, -.02), (.08, .06, .07))], .014, 3, 200)
    deform(ft, lambda p: Vector((p.x, max(p.y, -.02), p.z)))
    toe = joinall([cyl((x, -.005, .16), (x * 1.1, -.015, .21), .022, .003, 5) for x in (-.05, 0, .05)])
    part('bruteFoot', [(MAIN, ft), (WHITE, toe)])
    # archer variant: a ragged hood over the mask and a quiver on the back
    hood = fuse([sph((0, .2, -.02), (.2, .2, .2)), sph((0, .3, -.12), (.12, .12, .14)), sph((0, .38, -.2), (.06, .07, .07))], .016, 3, 300)
    hood = cut(hood, (0, .12, .12), (0, -.3, 1), fill=False)
    part('bruteHood', [(CLOTH, hood)])
    qv = joinall([cyl((.12, .08, -.24), (-.1, .48, -.3), .06, .055, 12)])
    fl = joinall([cyl((-.1 + i * .02, .47, -.3), (-.13 + i * .025, .58, -.31), .016, .002, 4) for i in range(4)])
    part('bruteQuiver', [(LEATH, qv), (TRIM, fl)])

# ---------------------------------------------------------------- the bog slime (about 1 m across, pivot at the ground)
def slime():
    b = fuse([sph((0, .42, 0), (.55, .42, .5)), sph((0, .18, 0), (.6, .2, .56)), sph((0, .7, -.05), (.3, .2, .28))], .03, 8, 700)
    deform(b, lambda p: Vector((p.x, max(p.y, .0), p.z)))
    eyes = joinall([sph((s * .17, .55, .43), (.09, .11, .06), seg=14, rings=8) for s in (1, -1)])
    pup = joinall([sph((s * .17, .55, .48), (.045, .06, .03), seg=10, rings=6) for s in (1, -1)])
    shine = joinall([sph((s * .19, .58, .505), (.014, .014, .008), seg=6, rings=4) for s in (1, -1)])
    mouth = torus((0, .38, .46), .07, .014, rot=(PI / 2 - .2, 0, 0), s=(1, 1, .6), seg=14, rseg=4)
    stem = cyl((0, .86, -.04), (.03, 1.0, -.05), .018, .012, 6)
    leaf = fin([(.03, .98, -.05), (.12, 1.06, -.02), (.22, 1.05, -.06), (.14, .99, -.07)], .01)
    leaf2 = fin([(.02, .96, -.05), (-.08, 1.04, -.08), (-.16, 1.0, -.03), (-.09, .95, -.04)], .01)
    part('slimeBody', [(MAIN, b)])
    part('slimeFace', [(WHITE, eyes), (DARK, pup), (WHITE, shine), (DARK, mouth), (MOSS, stem), (MOSS, leaf), (MOSS, leaf2)])
    core = fuse([sph((0, .4, 0), (.18, .16, .16))], .02, 2, 120)
    part('slimeCore', [(GLOW, core)])

# ---------------------------------------------------------------- the stone sentinel: a moss-grown walking ruin (about 5 m)
# hip 1.6, spine .6, chest .9, neck +.06, shoulder x 1.05, upper arm .9, forearm .95, hip x .4, thigh .75, shin .8
def sentinel():
    hips = joinall([rock((0, -.05, 0), (.62, .32, .46), 1, .12, 21), rock((0, -.32, .2), (.3, .2, .16), 1, .16, 22)])
    band = box((0, .1, 0), (1.15, .1, .86), bevel=.04, seg=1)
    part('sentHips', [(MAIN, hips), (TRIM, band)], flat=True)
    sp = joinall([rock((0, .3, 0), (.62, .4, .5), 1, .12, 23), rock((0, .55, -.2), (.4, .2, .3), 1, .14, 24)])
    part('sentSpine', [(MAIN, sp)], flat=True)
    chest = joinall([rock((0, .5, 0), (1.05, .62, .78), 2, .1, 25), rock((.62, .82, -.05), (.48, .36, .5), 1, .16, 26), rock((-.62, .82, -.05), (.48, .36, .5), 1, .16, 27),
                     rock((0, .95, -.35), (.65, .3, .45), 1, .14, 28)])
    plate = box((0, .55, .72), (.62, .62, .12), bevel=.05, seg=1, rot=(-.06, 0, 0))
    frame = torus((0, .58, .8), .3, .05, rot=(PI / 2, 0, 0), seg=20, rseg=5)
    moss = fuse([sph((0, 1.12, -.15), (.75, .14, .5)), sph((.6, 1.12, 0), (.36, .1, .36)), sph((-.55, 1.1, -.05), (.3, .1, .3))], .05, 2, 360, .07, .2)
    vines = joinall([cyl((x, 1.1, .55), (x * 1.05, .4, .8), .03, .02, 5) for x in (-.7, .75)])
    part('sentChest', [(MAIN, chest), (TRIM, plate), (DARK, frame), (MOSS, moss), (MOSS, vines)], flat=True)
    rune = joinall([sph((0, .58, .82), (.2, .2, .08), seg=16, rings=8)] + [box((0, .58 + dy, .79), (w, .045, .05), seg=1) for dy, w in ((.32, .5), (-.32, .5))] +
                   [box((x, .58, .79), (.045, .5, .05), seg=1) for x in (-.32, .32)])
    part('sentChestGlow', [(GLOW, rune)])
    hd = joinall([rock((0, .26, 0), (.42, .34, .4), 1, .1, 31), rock((0, .55, -.05), (.32, .12, .3), 1, .14, 32)])
    crest = joinall([shard((s * .25, .45, -.05), (s * .5, 1, -.4), .1, .5) for s in (1, -1)] + [shard((0, .6, -.1), (0, 1, -.5), .09, .45)])
    visor = box((0, .3, .34), (.5, .12, .12), bevel=.03, seg=1)
    part('sentHead', [(MAIN, hd), (TRIM, crest), (DARK, visor)], flat=True)
    part('sentEye', [(GLOW, sph((0, .3, .41), (.12, .07, .05), seg=12, rings=6))])
    au = joinall([rock((.08, .05, 0), (.52, .45, .5), 1, .15, 41), rock((0, -.5, 0), (.36, .5, .36), 1, .12, 42)])
    part('sentArmU', [(MAIN, au), (MOSS, fuse([sph((.1, .4, 0), (.4, .1, .36))], .05, 1, 120, .05, .2))], flat=True)
    fo = joinall([rock((0, -.45, 0), (.4, .55, .4), 1, .12, 43), rock((0, -1.05, .05), (.52, .42, .5), 2, .12, 44)])
    knuck = joinall([rock((x, -1.35, .3), (.16, .13, .14), 1, .14, 45 + i) for i, x in enumerate((-.24, 0, .24))])
    part('sentArmF', [(MAIN, fo), (TRIM, knuck)], flat=True)
    part('sentArmGlow', [(GLOW, joinall([box((.36, -.45, .22), (.06, .5, .06), seg=1), box((.36, -.45, -.22), (.06, .5, .06), seg=1)]))])
    tg = rock((0, -.38, 0), (.4, .52, .4), 1, .12, 51)
    part('sentThigh', [(MAIN, tg)], flat=True)
    sn = joinall([rock((0, -.4, 0), (.38, .5, .4), 1, .12, 52), rock((0, -.02, .25), (.26, .2, .16), 1, .14, 53)])
    part('sentShin', [(MAIN, sn), (MOSS, fuse([sph((0, -.25, .3), (.25, .2, .1))], .04, 1, 80, .04, .2))], flat=True)
    ft = rock((0, -.06, .12), (.46, .2, .62), 1, .1, 54)
    deform(ft, lambda p: Vector((p.x, max(p.y, -.05), p.z)))
    part('sentFoot', [(MAIN, ft)], flat=True)

# ---------------------------------------------------------------- the arsenal: grip at the origin, the blade along +z
def blade_poly(w, L, tip=.12):
    return [(-w, 0), (w, 0), (w * .92, L - tip), (0, L), (-w * .92, L - tip)]

def weapons():
    # traveler's sword: a plain blade with a fuller, a curved guard and a wrapped grip with a pommel
    def sword(name, w, L, guardW, glow=False):
        bl = prism(blade_poly(w, L), w * .25, (0, 0, 0))
        deform(bl, lambda p: Vector((p.x, p.z * max(.15, 1 - abs(p.x) / w * .8), p.y + .13)))   # lie along +z, thin to an edge
        fl = box((0, 0, .13 + L * .38), (w * .25, w * .32, L * .6), seg=1)
        gd = cyl((-guardW, 0, .12), (guardW, 0, .12), .018, .018, 8)
        ends = joinall([sph((s * guardW, 0, .12), .026, seg=8, rings=5) for s in (1, -1)])
        grip = cyl((0, 0, -.1), (0, 0, .11), .022, .024, 10)
        wraps = joinall([torus((0, 0, z), .025, .006, rot=(PI / 2, 0, 0), seg=10, rseg=3) for z in (-.06, -.01, .04, .09)])
        pom = sph((0, 0, -.12), (.034, .034, .04), seg=10, rings=6)
        pieces = [(WHITE, bl), (DARK if not glow else GLOW, fl), (METAL, gd), (METAL, ends), (LEATH, grip), (TRIM, wraps), (METAL, pom)]
        part(name, pieces)
    sword('wTraveler', .03, .78, .11)
    sword('wBroad', .045, 1.0, .17)
    sword('wRune', .036, .9, .14, glow=True)
    # wooden spear: a long shaft with a leaf head and binding
    shaft = cyl((0, 0, -.55), (0, 0, 1.25), .02, .018, 8)
    head = prism([(-.045, 0), (.045, 0), (.035, .16), (0, .32), (-.035, .16)], .012, (0, 0, 0))
    deform(head, lambda p: Vector((p.x, p.z, p.y + 1.22)))
    bind = joinall([torus((0, 0, z), .024, .007, rot=(PI / 2, 0, 0), seg=10, rseg=3) for z in (1.17, 1.2, 1.23)])
    butt = cyl((0, 0, -.6), (0, 0, -.52), .012, .024, 8)
    part('wSpear', [(LEATH, shaft), (WHITE, head), (TRIM, bind), (METAL, butt)])
    # the brute's club: a knotted branch studded with stone spikes
    club = fuse([skin([([(0, 0, -.12), (0, 0, .3), (0, .01, .62), (0, 0, .82)], [.035, .045, .085, .08], None)]), sph((0, 0, .7), (.1, .1, .14))], .014, 3, 300, .012, .05)
    sp_ = joinall([cyl((math.cos(a) * .07, math.sin(a) * .07, .56 + (i % 3) * .09), (math.cos(a) * .16, math.sin(a) * .16, .58 + (i % 3) * .1), .022, .003, 5)
                   for i, a in enumerate([k * 2.1 for k in range(9)])])
    wrapc = joinall([torus((0, 0, z), .038, .008, rot=(PI / 2, 0, 0), seg=10, rseg=3) for z in (-.08, -.03, .02)])
    part('wClub', [(LEATH, club), (WHITE, sp_), (CLOTH, wrapc)])
    # round shield: planks, an iron rim and boss, rivets; the face looks along +z
    disc = cyl((0, 0, -.025), (0, 0, .025), .3, .3, 28)
    rim = torus((0, 0, 0), .3, .022, rot=(PI / 2, 0, 0), seg=28, rseg=6)
    boss = sph((0, 0, .03), (.075, .075, .05), seg=14, rings=8)
    riv = joinall([sph((math.cos(i / 10 * 2 * PI) * .25, math.sin(i / 10 * 2 * PI) * .25, .028), .012, seg=6, rings=4) for i in range(10)])
    bands = joinall([box((0, y, .028), (.56, .035, .01), seg=1) for y in (-.12, .12)])
    emb = prism([(0, .16), (.06, .02), (.15, .0), (.06, -.04), (0, -.16), (-.06, -.04), (-.15, 0), (-.06, .02)], .01, (0, 0, .03))
    part('wShield', [(LEATH, disc), (METAL, rim), (METAL, boss), (METAL, riv), (DARK, bands), (TRIM, emb)])

GROUPS = {'hero': hero, 'brute': brute, 'slime': slime, 'sentinel': sentinel, 'weapons': weapons}

def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    names = [a for a in sys.argv[1:] if a in GROUPS] or list(GROUPS)
    for n in names: GROUPS[n]()
    obs = [o for o, _ in PARTS.values()]
    for o in obs: o.hide_render = True
    for o in obs:
        o.hide_render = False; K.bake_ao([o], samples=20); o.hide_render = True
    kit = {}; total = 0
    for name, (o, flat) in PARTS.items():
        kit[name] = BK.pack(o, flat); total += BK.tri_count(o)
        print(name, BK.tri_count(o), 'tris')
    print('total', total, 'tris')
    js = ('// Generated by tools/blender/questkit.py in Blender ' + bpy.app.version_string + '. Do not edit by hand.\n'
          '// The WILD QUEST cast (adventurer, Thornhide brute, bog slime, stone sentinel) and arsenal as rigid sculpted parts\n'
          '// with pivots at their joints: quantised positions (p), area-weighted normals (N), baked ambient occlusion (a),\n'
          '// palette slot per vertex (s), triangles (i), f = flat shaded. Left limbs only; the game mirrors them.\n'
          '// Axes: x = the character\'s left, y = up, z = forward. Weapons: grip at the origin, blade along +z.\n'
          'export const QUEST_KIT=' + json.dumps(kit, separators=(',', ':')) + ';\n'
          'export const QUEST_META=' + json.dumps(META, separators=(',', ':')) + ';\n')
    out = os.environ.get('QUEST_OUT') or os.path.join(K.ROOT, 'js', 'chars3d', 'quest.js')
    with open(out, 'w') as f: f.write(js)
    print(out, len(js) // 1024, 'KB')
    if os.environ.get('QUEST_BLEND'): bpy.ops.wm.save_as_mainfile(filepath=os.environ['QUEST_BLEND'])

if __name__ == '__main__':
    main()
