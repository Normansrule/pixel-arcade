# Pixel Arcade siege kit, built in Blender (bpy 5.x):  python3 tools/blender/siegekit.py  -> js/chars3d/siegers.js
# The ten specialists of FORTRESS BREACH (siege/) plus their gadgets, a civilian hostage, and third-person weapons.
# Rigid parts whose origin is the joint pivot of the bone they ride on (same skeleton as tools/blender/opkit.py):
#   hips   pelvis, belt and pouches (bone at .95 m)     thigh/shin/boot  leg chain (pivots: hip, knee, ankle)
#   torso  waist to shoulders + back gear (hips + .05)   armU/armF        upper arm / forearm + gloved fist
#   head   neck + head + headgear (torso + .50)
# Specialists (original designs), each wearing their gadget so a silhouette tells you who is coming:
#   ATTACKERS  VOLT   hard breacher: leather welding jacket, flip-up welding visor, thermal-lance gas bottle on the back
#              FORGE  demolitions: ear-defender helmet, chest rig of strapped breach bricks, det cord coil
#              STATIC anti-gadget: backwards cap + headset with whip antenna, radio pack, EMP cans on the belt
#              LARK   intel medic: hood + monocular goggles, medic cross pouch, pulse scanner slung on the chest
#              TALON  ram: full-face ballistic helmet, shoulder plates, hydraulic breaching ram across the back
#   DEFENDERS  BASTION anchor: riot helmet with the face shield up, heavy collar plate, folded shield on the back
#              THORN  area denial: wide-brim boonie hat + scarf, cut-proof gauntlets, barbed-wire coil on the hip
#              SPARK  trapper: hard hat with headlamp, tool belt, shock plates on the chest, long rubber gloves
#              HUSH   anti-intel: beret, throat mic, chest jammer with twin antennas
#              WARDEN surveillance: ball cap with a flip-down monocle display, camera pods on the vest, thigh tablet
# Props (origin on the floor / wall face): pCharge (frame breach charge), pCutter (thermal lance), pRam (hydraulic ram),
# pDrone (two-wheel recon drone), pShield (deployable shield), pCam (dome camera + bracket), pTrap (shock plate),
# pJammer, pWire (barbed coil), pBarricade (boards, 1 x 1 unit), pRein (steel reinforcement plate with struts, 1 x 1 unit),
# pDefuser (objective device); hostage parts civ*; third-person weapons from the operator kit.
# Palette slots: top pants gear skin hair accent boot metal dark white lip pouch mask lens. Axes: x = left, y = up, z = forward.
#   python3 tools/blender/siegekit.py [--fast] [--preview out.png]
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
UA, LA, TH, SH = OK.UA, OK.LA, OK.TH, OK.SH
HY = OK.HY

def part(name, pieces):
    return BK.part(name, [it for it in pieces if it and it[1] is not None])

def solid(ob, t, off=1):
    so = ob.modifiers.new('so', 'SOLIDIFY'); so.thickness = t; so.offset = off; BK.apply_mods(ob)
    return ob

# ================================================================ torsos
def back_z(ob):
    t = K.bvh_of(ob)
    def f(y, x=0.0):
        hit = t.ray_cast(BK.B((x, y, -1)), BK.B((0, 0, 1)) - BK.B((0, 0, 0)))
        return BK.A(hit[0]).z if hit[0] is not None else -.1
    return f

def torso_volt():
    ch = OK.body(1.04, 1.05)
    zf = OK.front(ch); zb = back_z(ch)
    # heavy leather jacket: a shell with a raised collar and a zip
    jk = OK.shell(ch, .008)
    cut(jk, (0, -.04, 0), (0, -1, 0), fill=False)
    col = lathe([(.074, .45), (.088, .47), (.09, .53), (.08, .54)], seg=18, loop=True)
    zp = box((-.02, .22, zf(.22, -.02) + .012), (.008, .42, .006), .002)
    # gas bottle + regulator on the back, hose over the shoulder
    bz = zb(.25) - .06
    tank = joinall([cyl((.06, .02, bz), (.06, .44, bz), .055, .055, 16, .01), sph((.06, .44, bz), (.055, .035, .055))])
    tank2 = cyl((-.07, .06, bz + .01), (-.07, .38, bz + .01), .042, .042, 14, .008)
    reg = joinall([cyl((.06, .48, bz), (.06, .52, bz), .018, .018, 10), box((.06, .53, bz), (.05, .02, .03), .004)])
    hose = skin([([(.06, .53, bz), (.12, .56, -.04), (.16, .46, .08), (.13, .3, .13), (.08, .18, .14)], [.011] * 5, None)], sub=1)
    harness = joinall([skin([([(s * .1, .44, zf(.44) * .6), (s * .11, .48, 0), (s * .09, .44, bz + .05)], [(.02, .005)] * 3, None)], sub=1) for s in (1, -1)] +
                      [box((0, .12, bz + .06), (.24, .03, .02), .004)])
    gauge = joinall([cyl((.06, .5, bz - .03), (.06, .5, bz - .05), .02, .02, 12)])
    apron = loft([(.02, .17, .14, .0), (.2, .17, .14, .0), (.4, .16, .12, .0)], 20, .6)
    cut(apron, (0, 0, .05), (0, 0, -1), fill=True)
    part('voltTorso', [(TOP, jk, 520), (TOP, col), (METAL, zp), (ACCENT, tank, 200), (GEAR, tank2, 140), (METAL, reg), (DARK, hose), (DARK, harness), (LENS, gauge), (POUCH, apron, 200)])

def torso_forge():
    ch = OK.body(1.05, 1.05)
    zf = OK.front(ch); zb = back_z(ch)
    pl = OK.carrier(.08, .42, .175, .145, .13)
    zp = OK.front(pl)
    st = OK.straps_over(.13, .12)
    # four breach bricks strapped across the chest with yellow-black tape, det cord coil on the shoulder
    bricks = joinall([box((x, y, zp(y, x) + .025), (.07, .055, .045), .006) for x in (-.08, .0, .08) for y in (.18, .27)])
    tape = joinall([box((x, .225, zp(.225, x) + .05), (.016, .15, .006), .002) for x in (-.08, .0, .08)])
    det = box((.13, .33, zp(.33, .1) + .02), (.04, .06, .03), .005)
    led = ball((.13, .35, zp(.33, .1) + .037), .007, 8, 5)
    coil = torus((-.15, .44, .0), .07, .012, rot=(0, 0, PI / 2 - .3), seg=18, rseg=5)
    pack = joinall([box((0, .28, zb(.28) - .07), (.26, .3, .12), .02), box((0, .43, zb(.28) - .07), (.24, .04, .11), .015)])
    spool = cyl((-.1, .2, zb(.2) - .13), (.1, .2, zb(.2) - .13), .04, .04, 14, .006)
    part('forgeTorso', [(TOP, ch, 480), (GEAR, pl, 280), (GEAR, st), (PANTS, bricks, 220), (ACCENT, tape), (DARK, det), (LENS, led), (ACCENT, coil),
                        (POUCH, pack, 200), (DARK, spool)])

def torso_static():
    ch = OK.body(1.0, 1.0)
    zf = OK.front(ch); zb = back_z(ch)
    vest = loft([(.08, .172, .135, .125), (.24, .178, .138, .13), (.4, .17, .118, .112)], 22, .6)
    zv = OK.front(vest)
    mags, flaps = OK.mag_pouches(3, -.054, .054, .18, zv(.18) - .004, h=.08)
    # radio pack with a tall whip antenna and a coiled cable to the shoulder
    rz = zb(.3) - .06
    radio = joinall([box((0, .3, rz), (.2, .26, .1), .015), box((-.06, .45, rz), (.05, .04, .05), .006)])
    whip = joinall([cyl((-.06, .47, rz), (-.08, .95, rz - .04), .006, .002, 6), ball((-.08, .95, rz - .04), .008, 6, 4)])
    dial = joinall([cyl((x, .38, rz - .05), (x, .38, rz - .065), .012, .012, 10) for x in (.03, .07)])
    cable = skin([([(.08, .42, rz + .02), (.13, .48, -.02), (.12, .42, .1), (.1, .36, .14)], [.005] * 4, None)], sub=1)
    screen = box((.07, .28, rz - .05), (.07, .05, .004), .002)
    part('staticTorso', [(TOP, ch, 520), (GEAR, vest, 260), (POUCH, mags, 160), (DARK, flaps), (DARK, radio, 160), (METAL, whip), (ACCENT, dial), (DARK, cable), (LENS, screen),
                         (TOP, OK.hood_down())])

def torso_lark():
    ch = OK.body(.98, .98)
    zf = OK.front(ch); zb = back_z(ch)
    vest = loft([(.1, .168, .128, .12), (.26, .172, .13, .122), (.4, .166, .112, .11)], 20, .6)
    zv = OK.front(vest)
    # pulse scanner on a chest mount: a tablet tilted toward the face with a glowing screen
    sc = box((0, .27, zv(.27) + .03), (.17, .11, .02), .006, rot=(-.5, 0, 0))
    scr = box((0, .272, zv(.27) + .043), (.14, .085, .004), .001, rot=(-.5, 0, 0))
    mount = box((0, .22, zv(.22) + .015), (.05, .04, .03), .004)
    medic = joinall([box((-.12, .14, zv(.14, -.12) + .025), (.07, .07, .05), .01)])
    cross = joinall([box((-.12, .14, zv(.14, -.12) + .052), (.04, .012, .004), .001), box((-.12, .14, zv(.14, -.12) + .052), (.012, .04, .004), .001)])
    sling = skin([([(.14, .43, .06), (.02, .3, .14), (-.13, .1, .13), (-.17, -.02, .03)], [(.018, .004)] * 4, None)], sub=1)
    bz = zb(.28) - .05
    pack = joinall([box((0, .26, bz), (.22, .26, .08), .02), cyl((-.11, .1, bz), (.11, .1, bz), .04, .04, 12, .006)])
    part('larkTorso', [(TOP, ch, 520), (GEAR, vest, 240), (DARK, sc), (LENS, scr), (DARK, mount), (WHITE, medic), (ACCENT, cross), (DARK, sling), (POUCH, pack, 160),
                       (TOP, OK.hood_down())])

def torso_talon():
    ch = OK.body(1.08, 1.08)
    zf = OK.front(ch); zb = back_z(ch)
    pl = OK.carrier(.04, .43, .19, .16, .145)
    zp = OK.front(pl)
    st = OK.straps_over(.15, .14, x=.09, w=.06)
    col = lathe([(.095, .44), (.11, .46), (.105, .52), (.085, .53), (.08, .47)], seg=20, loop=True)
    cut(col, (0, .5, .06), (0, 0, 1), fill=False)
    # shoulder plates (sit on the torso so they stay put while the arms swing)
    sp = joinall([solid(cut(sph((s * .2, .44, 0), (.1, .07, .11)), (s * .2, .41, 0), (0, -1, 0), fill=False), .012) for s in (1, -1)])
    mags, flaps = OK.mag_pouches(3, -.054, .054, .16, zp(.16) - .004, h=.08)
    # hydraulic ram slung diagonally across the back: cylinder, piston, flat striking head, grip
    bz = zb(.25) - .09
    a, b = Vector((-.17, .05, bz)), Vector((.17, .5, bz))
    ram = joinall([cyl(tuple(a), tuple(a.lerp(b, .7)), .045, .045, 16, .01), cyl(tuple(a.lerp(b, .7)), tuple(b), .028, .028, 12),
                   cyl(tuple(b), tuple(b + (b - a).normalized() * .05), .07, .07, 16, .01)])
    ramg = joinall([box(tuple(a.lerp(b, .35) + Vector((0, 0, -.06))), (.03, .1, .03), .006), cyl(tuple(a + Vector((0, 0, 0))), tuple(a - (b - a).normalized() * .06), .05, .05, 14, .006)])
    part('talonTorso', [(TOP, ch, 480), (GEAR, pl, 320), (GEAR, st), (GEAR, col, 200), (GEAR, sp, 200), (POUCH, mags, 180), (DARK, flaps), (ACCENT, ram, 260), (DARK, ramg)])

def torso_bastion():
    ch = OK.body(1.07, 1.07)
    zf = OK.front(ch); zb = back_z(ch)
    pl = OK.carrier(.04, .43, .188, .158, .142)
    zp = OK.front(pl)
    st = OK.straps_over(.14, .13, x=.09, w=.06)
    col = lathe([(.1, .44), (.115, .46), (.11, .54), (.09, .55), (.085, .47)], seg=20, loop=True)
    groin = fin([(-.06, .04, zp(.04) + .005), (.06, .04, zp(.04) + .005), (.045, -.1, zp(.04) + .015), (-.045, -.1, zp(.04) + .015)], .02)
    panel = box((0, .33, zp(.33) + .004), (.16, .05, .006), .002)
    # the deployable shield folded flat on the back, legs tucked, viewport strip
    bz = zb(.25) - .06
    shield = box((0, .24, bz), (.36, .44, .04), .01)
    port = box((0, .38, bz - .021), (.18, .04, .004), .001)
    legs = joinall([box((s * .15, .05, bz - .03), (.02, .06, .04), .004) for s in (1, -1)])
    part('bastionTorso', [(TOP, ch, 480), (GEAR, pl, 320), (GEAR, st), (GEAR, col, 200), (GEAR, groin), (WHITE, panel), (DARK, shield, 120), (LENS, port), (METAL, legs)])

def torso_thorn():
    ch = OK.body(1.02, 1.02)
    zf = OK.front(ch); zb = back_z(ch)
    vest = loft([(.06, .172, .135, .125), (.22, .178, .138, .13), (.38, .182, .12, .115), (.43, .16, .1, .1)], 22, .6)
    cut(vest, (0, .2, .136), (0, 0, 1), fill=False)
    solid(vest, .012, -1)
    pouch = joinall([box((s * .1, .14, zf(.14, s * .1) + .04), (.06, .08, .045), .008) for s in (1, -1)])
    # a scarf wrapped around the neck, hanging down the chest
    scarf = fuse([torus((0, .48, 0), .075, .03, seg=20, rseg=6, s=(1, 1, 1.1)), sph((.04, .38, zf(.38, .04) + .02), (.035, .08, .02))], .008, 2, 300)
    # wire cutters + gloves clipped to the vest
    cutters = joinall([skin([([(s * .012 - .12, .32, zf(.32, -.12) + .03), (s * .02 - .12, .25, zf(.25, -.12) + .035)], [.007] * 2, None)], sub=1) for s in (1, -1)])
    bz = zb(.28) - .05
    pack = joinall([box((0, .28, bz), (.24, .3, .09), .02)])
    roll = cyl((-.13, .44, bz), (.13, .44, bz), .045, .045, 14, .008)
    part('thornTorso', [(TOP, ch, 520), (GEAR, vest, 300), (POUCH, pouch, 200), (ACCENT, scarf, 300), (ACCENT, cutters), (POUCH, pack, 120), (TOP, roll)])

def torso_spark():
    ch = OK.body(1.02, 1.04)
    zf = OK.front(ch); zb = back_z(ch)
    # hi-vis work vest with reflective bands
    vest = OK.shell(ch, .012)
    cut(vest, (0, .03, 0), (0, -1, 0), fill=False); cut(vest, (0, .44, 0), (0, 1, 0), fill=False)
    bands = joinall([lathe([(.17, y), (.175, y + .004), (.175, y + .022), (.17, y + .026)], seg=22, s=(1, 1, .72), loop=True) for y in (.12, .26)])
    # three shock plates clipped on the chest, cable spool at the side
    plates = joinall([cyl((x, .34, zf(.34, x) + .012), (x, .34, zf(.34, x) + .04), .038, .04, 16, .004) for x in (-.09, .0, .09)])
    leds = joinall([ball((x, .34, zf(.34, x) + .043), .008, 8, 5) for x in (-.09, .0, .09)])
    spool = cyl((.17, .2, -.02), (.21, .2, -.02), .055, .055, 16, .006)
    pen = joinall([cyl((-.07, .4, zf(.4, -.07) + .012), (-.07, .46, zf(.4, -.07) + .012), .005, .005, 6), cyl((-.05, .4, zf(.4, -.05) + .012), (-.05, .45, zf(.4, -.05) + .012), .006, .006, 6)])
    part('sparkTorso', [(TOP, ch, 480), (ACCENT, vest, 300), (WHITE, bands), (DARK, plates, 200), (LENS, leds), (GEAR, spool), (METAL, pen)])

def torso_hush():
    ch = OK.body(.98, .98)
    zf = OK.front(ch); zb = back_z(ch)
    pl = OK.carrier(.12, .4, .168, .138, .125)
    zp = OK.front(pl)
    st = OK.straps_over(.12, .11)
    # chest jammer: a slim box with a mesh grille, two angled antennas and an LED
    jz = zp(.3) + .03
    jam = box((0, .3, jz), (.16, .1, .05), .008)
    grille = joinall([box((-.03 + i * .015, .3, jz + .026), (.006, .07, .004), .001) for i in range(5)])
    ants = joinall([cyl((s * .06, .35, jz), (s * .14, .62, jz - .02), .005, .003, 6) for s in (1, -1)])
    led = ball((.06, .27, jz + .027), .008, 8, 5)
    mags, flaps = OK.mag_pouches(2, -.03, .06, .17, zp(.17) - .004, h=.07)
    collar = lathe([(.068, .45), (.074, .47), (.072, .52), (.064, .525)], seg=18, loop=True)
    part('hushTorso', [(TOP, ch, 520), (GEAR, pl, 280), (GEAR, st), (DARK, jam), (METAL, grille), (DARK, ants), (ACCENT, led), (POUCH, mags, 140), (DARK, flaps), (TOP, collar)])

def torso_warden():
    ch = OK.body(1.0, 1.0)
    zf = OK.front(ch); zb = back_z(ch)
    vest = loft([(.1, .17, .128, .12), (.26, .176, .13, .122), (.4, .17, .112, .11)], 20, .6)
    zv = OK.front(vest)
    # three spare camera pods (small domes) on the vest, a radio with a coiled cord
    pods = joinall([sph((x, .2, zv(.2, x) + .018), (.032, .032, .03)) for x in (-.09, .0, .09)])
    lens = joinall([ball((x, .2, zv(.2, x) + .046), .012, 8, 5) for x in (-.09, .0, .09)])
    radio = joinall([box((.1, .33, zv(.33, .1) + .015), (.04, .08, .03), .005), cyl((.11, .37, zv(.33, .1) + .015), (.11, .45, zv(.33, .1) + .015), .004, .003, 5)])
    panel = box((-.07, .32, zv(.32, -.07) + .003), (.09, .03, .004), .001)
    collar = lathe([(.064, .46), (.072, .47), (.07, .5), (.062, .505)], seg=18, loop=True)
    part('wardenTorso', [(TOP, ch, 520), (GEAR, vest, 260), (ACCENT, pods, 200), (LENS, lens), (DARK, radio), (WHITE, panel), (TOP, collar)])

def torso_civ():
    ch = OK.body(1.0, 1.02, belly=.01)
    zf = OK.front(ch)
    collar = AK.collar(.058, .05, .46)
    tie = fin([(-.012, .45, zf(.45) + .006), (.012, .45, zf(.45) + .006), (.022, .2, zf(.2) + .008), (0, .17, zf(.17) + .008), (-.022, .2, zf(.2) + .008)], .006)
    btn = joinall([ball((.03, y, zf(y, .03) + .002), (.005, .005, .003), 6, 4) for y in (.1, .2, .3)])
    part('civTorso', [(TOP, ch, 520), (TOP, collar), (ACCENT, tie), (WHITE, btn)])

# ================================================================ hips
def hips(name, extra=(), w=1.02, slot=GEAR):
    p = OK.pelvis(w)
    pieces = [(PANTS, p, 240), OK.belt(w=w + .04, wide=True, slot=slot), (METAL, box((0, .07, .125), (.05, .04, .012), .003))] + list(extra)
    part(name, pieces)

def all_hips():
    pou = lambda: (POUCH, joinall([box((.17, .03, .01), (.035, .07, .07), .008), box((.13, .03, -.1), (.04, .06, .05), .008)]))
    hol = lambda: (DARK, joinall([box((-.18, -.02, .02), (.035, .13, .075), .01), box((-.18, .05, .035), (.04, .04, .065), .006)]))
    hips('hipsA', [pou(), hol()])
    # anti-gadget: three EMP cans on the belt
    hips('hipsEmp', [hol(), (ACCENT, joinall([cyl((x, .0, .12), (x, .09, .12), .022, .022, 12, .004) for x in (.05, .1)] + [cyl((.15, .0, .07), (.15, .09, .07), .022, .022, 12, .004)])),
                     (METAL, joinall([box((x, .1, .12), (.01, .02, .03), .002) for x in (.05, .1)]))])
    # heavy: groin plate + side pouches
    hips('hipsHeavy', [pou(), hol(), (GEAR, fin([(-.07, .06, .14), (.07, .06, .14), (.05, -.11, .15), (-.05, -.11, .15)], .02))], w=1.06)
    # tool belt: pliers, screwdriver, tape roll, pouch
    tools = joinall([box((.15, -.01, .08), (.05, .09, .05), .008), cyl((.12, .03, .11), (.12, -.08, .11), .006, .004, 6), cyl((-.13, .0, .1), (-.13, .0, .14), .035, .035, 14), box((-.16, .0, -.06), (.04, .08, .06), .008)])
    hips('hipsTool', [(POUCH, tools, 220), hol()], slot=DARK)
    # barbed-wire coil clipped to the hip
    coil = joinall([torus((.19, -.02, -.02), .075, .006, rot=(0, 0, PI / 2), seg=20, rseg=4)] + [torus((.2 + i * .012, -.02, -.02), .075, .005, rot=(0, 0, PI / 2), seg=20, rseg=4) for i in (1, 2)])
    barbs = joinall([box((.21, -.02 + .075 * math.sin(a), -.02 + .075 * math.cos(a)), (.03, .006, .006), .0, rot=(a, 0, .5)) for a in [i * PI / 5 for i in range(10)]])
    hips('hipsWire', [pou(), (METAL, coil), (METAL, barbs)])
    # civilian: belt only
    p = OK.pelvis(1.0)
    part('civHips', [(PANTS, p, 240), OK.belt(), (METAL, box((0, .07, .118), (.04, .028, .01), .002))])

# ================================================================ arms (left; the game mirrors)
def sleeve_up(name, r0=.064, r1=.054, slot=TOP, extra=()):
    up = fuse([ball((0, -.03, 0), (r0 + .004, r0 * .8, r0 + .006), 14, 10), tube(-.02, -UA, r0, r1, 14, 4)], .008, 3, 260)
    part(name, [(slot, up)] + list(extra))

def all_arms():
    patch = lambda: (ACCENT, box((.07, -.07, 0), (.006, .05, .06), .002))
    sleeve_up('slvU', .066, .056, extra=[patch()])
    part('slvF', [(TOP, tube(.02, -.22, .058, .048, 14, 4, 1.0, 1.0, .004), 200), (DARK, tube(-.2, -.25, .047, .042, 12, 1))] + OK.fist(DARK))
    # leather: thicker sleeve with a stitched cuff gauntlet (welder)
    sleeve_up('lthU', .072, .062, extra=[(DARK, tube(-.12, -.135, .07, .068, 14, 1))])
    part('lthF', [(TOP, tube(.02, -.18, .064, .056, 14, 4), 200), (POUCH, tube(-.15, -.25, .066, .052, 14, 2), 120)] + OK.fist(POUCH))
    # armoured: shoulder cap + elbow pad + forearm guard
    pad = fuse([sph((0, -.005, -.045), (.05, .055, .03))], .006, 2, 80)
    sleeve_up('armU', .068, .058, extra=[patch()])
    part('armF', [(TOP, tube(.02, -.22, .06, .05, 14, 4), 200), (GEAR, pad), (GEAR, solid(cut(tube(-.06, -.2, .066, .058, 14, 3), (0, -.1, -.01), (0, 0, -1), fill=False), .008)),
                  (DARK, tube(-.2, -.25, .048, .043, 12, 1))] + OK.fist(DARK))
    # rolled sleeve over a bare forearm with a watch (technician)
    su = fuse([ball((0, -.03, 0), (.066, .052, .068), 14, 10), tube(-.02, -.16, .064, .06, 14, 2), tube(-.13, -.17, .066, .064, 14, 1)], .008, 3, 220)
    part('rollU', [(TOP, su), (SKIN, tube(-.12, -UA, .052, .046, 12, 3))])
    part('rollF', [(SKIN, tube(.02, -.235, .046, .036, 12, 3, 1.0, 1.0, .005), 160), (DARK, tube(-.15, -.17, .04, .04, 12, 1)), (LENS, box((0, -.16, .04), (.02, .02, .006), .002))] + OK.fist(DARK))
    # long rubber lineman gloves (electrician)
    part('rubF', [(TOP, tube(.02, -.1, .058, .054, 14, 2), 120), (ACCENT, tube(-.08, -.25, .064, .05, 14, 3), 160)] + OK.fist(ACCENT))
    # cut-proof gauntlet (wire specialist)
    part('gauntF', [(TOP, tube(.02, -.12, .058, .052, 14, 2), 120), (GEAR, tube(-.1, -.25, .062, .05, 14, 3), 160),
                    (METAL, joinall([torus((0, y, 0), .063 - (y + .1) * .06, .004, seg=14, rseg=3) for y in (-.13, -.17, -.21)]))] + OK.fist(GEAR))
    # civilian shirt sleeves + bare hands
    sleeve_up('civU', .062, .052)
    part('civF', [(TOP, tube(.02, -.22, .054, .044, 14, 4), 180), (WHITE, tube(-.2, -.235, .046, .045, 12, 1))] + OK.fist(SKIN))

# ================================================================ legs
def all_legs():
    th = tube(.04, -TH, .094, .07, 16, 5, 1.08, 1.0, .008)
    pk = box((.088, -.22, .01), (.03, .11, .09), .01)
    part('cargoT', [(PANTS, th, 220), (PANTS, pk), (DARK, box((.104, -.18, .01), (.006, .02, .06), .002))])
    part('cargoS', [(PANTS, tube(.03, -.38, .07, .062, 16, 4), 170)])
    part('padS', [(PANTS, tube(.03, -.38, .07, .062, 16, 4), 170)] + OK.kneepad())
    # armoured thigh plate + shin guard
    tp = solid(cut(tube(-.05, -.3, .1, .09, 16, 3), (0, -.2, .02), (0, 0, -1), fill=False), .01)
    part('plateT', [(PANTS, tube(.04, -TH, .096, .072, 16, 5, 1.08, 1.0, .008), 220), (GEAR, tp, 160)])
    sg = solid(cut(tube(-.02, -.36, .078, .068, 16, 3), (0, -.2, .01), (0, 0, -1), fill=False), .01)
    part('guardS', [(PANTS, tube(.03, -.38, .07, .062, 16, 4), 170), (GEAR, sg, 160)] + OK.kneepad(.07, GEAR))
    # drop-leg tablet pouch (surveillance)
    tab = joinall([box((.1, -.2, .02), (.03, .16, .12), .01), box((.115, -.2, .02), (.004, .13, .1), .001)])
    part('tabT', [(PANTS, tube(.04, -TH, .094, .07, 16, 5, 1.08, 1.0, .008), 220), (DARK, tab), (DARK, joinall([torus((0, y, .0), .1 - (y + .1) * .04, .006, s=(1, 1, .95), seg=16, rseg=3) for y in (-.12, -.26)]))])
    # civilian slacks
    part('civT', [(PANTS, tube(.04, -TH, .09, .068, 16, 5, 1.06, 1.0, .006), 220)])
    part('civS', [(PANTS, tube(.03, -.42, .066, .062, 16, 4), 170)])

def all_boots():
    OK.boots()                                  # 'trainer', 'bootT'
    F = -.05
    obs = [cyl((0, .14, -.005), (0, F + .05, 0), .056, .058, 14), sph((0, F + .048, .0), (.056, .052, .066)), sph((0, F + .04, .078), (.056, .04, .08)), sph((0, F + .036, .136), (.05, .032, .046))]
    bt = fuse(obs, .006, 3, 320)
    deform(bt, lambda p: Vector((p.x, max(p.y, F + .02), p.z)))
    toe = solid(cut(sph((0, F + .045, .11), (.058, .045, .07)), (0, F + .04, .08), (0, 0, -1), fill=False), .006)
    part('bootH', [(BOOT, bt), (DARK, box((0, F + .012, .05), (.11, .026, .28), .006)), (METAL, toe), (DARK, joinall([torus((0, y, 0), .058, .006, seg=14, rseg=3) for y in (.06, .11)]))])
    sh = fuse([sph((0, F + .04, .02), (.046, .04, .07)), sph((0, F + .032, .1), (.044, .03, .05))], .005, 3, 220)
    part('shoe', [(BOOT, sh), (DARK, box((0, F + .008, .04), (.094, .016, .22), .004))])

# ================================================================ heads (pivot at the base of the neck)
def helmet_shell(hc=.13, cutb=.085, brim=True, ears=True):
    hl = sph((0, HY + hc, -.01), (.114, .107, .127), seg=28, rings=16)
    cut(hl, (0, HY + cutb, 0), (0, -1, 0), fill=False)
    if brim: cut(hl, (0, HY + .125, .08), (0, -.55, .8), fill=False)
    if ears:
        for s in (1, -1): cut(hl, (s * .1, HY + .09, .02), (s * .6, -.8, .2), fill=False)
    return solid(hl, .012)

def chin_strap():
    return (DARK, skin([([(.095, HY + .09, .0), (.07, HY + .0, .02), (0, HY - .025, .055), (-.07, HY + .0, .02), (-.095, HY + .09, .0)], [(.006, .002)] * 5, None)], sub=1))

def all_heads():
    # VOLT: balaclava, helmet with a welding visor flipped up
    h, f = OK.face_parts(keep=('eyes', 'lids'))
    vis = solid(cut(sph((0, HY + .2, .07), (.1, .06, .07)), (0, HY + .2, .07), (0, 0, -1), fill=False), .008)
    win = box((0, HY + .22, .135), (.09, .028, .006), .002, rot=(-.9, 0, 0))
    hinge = joinall([cyl((s * .108, HY + .16, .02), (s * .12, HY + .16, .02), .018, .018, 10) for s in (1, -1)])
    part('voltHead', [(SKIN, h, 500)] + f + OK.balaclava(h) + [OK.neck(), (GEAR, helmet_shell(), 400), (ACCENT, vis, 200), (LENS, win), (METAL, hinge), chin_strap()])
    # FORGE: helmet with ear defenders, goggles on the brim, short beard
    h, f = OK.face_parts()
    muffs = joinall([cyl((s * .1, HY + .09, .0), (s * .135, HY + .09, .0), .045, .042, 16, .008) for s in (1, -1)])
    band = torus((0, HY + .14, 0), .12, .008, rot=(0, 0, PI / 2), s=(1, 1.1, .5), seg=20, rseg=4)
    cut(band, (0, HY + .09, 0), (0, -1, 0), fill=False)
    gog = joinall([ball((s * .04, HY + .19, .09), (.03, .02, .014), 12, 8) for s in (1, -1)])
    beard = AK.beard(True)
    for it in beard: OK.lift(it[1])
    part('forgeHead', [(SKIN, h, 600)] + f + [OK.neck(), (GEAR, helmet_shell(brim=False, ears=False), 400), (ACCENT, muffs), (DARK, band), (LENS, gog), chin_strap()] + beard)
    # STATIC: cap worn backwards, headset with a boom mic, stubble hair
    h, f = OK.face_parts()
    cp = sph((0, HY + .118, -.004), (.094, .09, .106), seg=24, rings=14)
    cut(cp, (0, HY + .1, 0), (0, -1, -.25), fill=True)
    bill = fin([(-.07, HY + .135, -.07), (.07, HY + .135, -.07), (.06, HY + .12, -.155), (0, HY + .117, -.17), (-.06, HY + .12, -.155)], .006)
    hs = joinall([cyl((s * .092, HY + .085, 0), (s * .11, HY + .085, 0), .036, .034, 14) for s in (1, -1)])
    mic = skin([([(.1, HY + .08, .02), (.09, HY + .05, .07), (.035, HY + .042, .1)], [.004] * 3, None)], sub=1)
    ant = cyl((.11, HY + .1, -.01), (.12, HY + .26, -.03), .004, .002, 6)
    part('staticHead', [(SKIN, h, 600)] + f + [OK.neck(), (ACCENT, cp, 240), (ACCENT, bill), (DARK, hs), (DARK, mic), (METAL, ant)])
    # LARK: balaclava, hood up, monocular night optic over one eye
    h, f = OK.face_parts(keep=('eyes', 'lids'))
    hood = sph((0, HY + .11, -.02), (.122, .125, .13), seg=24, rings=14)
    cut(hood, (0, HY + .1, .07), (0, -.2, 1), fill=False)
    cut(hood, (0, HY - .02, 0), (0, -1, 0), fill=False)
    solid(hood, .01)
    mono = joinall([cyl((.035, HY + .1, .09), (.035, HY + .1, .15), .022, .02, 14, .004), box((.035, HY + .15, .08), (.02, .06, .02), .004)])
    mlens = cyl((.035, HY + .1, .15), (.035, HY + .1, .153), .018, .018, 12)
    part('larkHead', [(SKIN, h, 500)] + f + OK.balaclava(h) + [OK.neck(), (TOP, hood, 360), (DARK, mono), (LENS, mlens)])
    # TALON: full-face ballistic helmet with a dark visor and side rails
    h, f = OK.face_parts(keep=('eyes',))
    hl = helmet_shell(.12, .02, brim=False, ears=False)
    visor = solid(cut(cut(sph((0, HY + .1, .02), (.112, .1, .118)), (0, HY + .1, .07), (0, 0, -1), fill=False), (0, HY + .02, 0), (0, -1, 0), fill=False), .006)
    rails = joinall([box((s * .118, HY + .12, .0), (.012, .025, .1), .003) for s in (1, -1)])
    light = cyl((-.125, HY + .13, .03), (-.125, HY + .13, .09), .014, .014, 10)
    part('talonHead', [(SKIN, h, 300)] + f + [OK.neck(.056, MASK), (GEAR, hl, 420), (LENS, visor, 300), (DARK, rails), (DARK, light)])
    # BASTION: riot helmet with a clear face shield raised, neck guard
    h, f = OK.face_parts()
    hl = helmet_shell(.13, .06, brim=False, ears=False)
    face_sh = solid(cut(cut(sph((0, HY + .15, .03), (.125, .11, .135)), (0, HY + .13, .05), (0, 0, -1), fill=False), (0, HY + .2, 0), (0, -1, 0), fill=False), .005)
    nguard = solid(cut(cut(sph((0, HY + .06, -.03), (.12, .08, .12)), (0, HY + .06, -.02), (0, 0, 1), fill=False), (0, HY + .12, 0), (0, 1, 0), fill=False), .008)
    part('bastionHead', [(SKIN, h, 600)] + f + [OK.neck(), (GEAR, hl, 400), (LENS, face_sh, 200), (DARK, nguard), chin_strap(), (HAIR, OK.lift(AK.hair_cap(.13, .05, 1.012)), 200)])
    # THORN: boonie hat with a wide floppy brim, shemagh over the mouth
    h, f = OK.face_parts(keep=('eyes', 'lids', 'brows'))
    crown = sph((0, HY + .15, -.005), (.098, .08, .108), seg=24, rings=12)
    cut(crown, (0, HY + .13, 0), (0, -1, 0), fill=False)
    brim = lathe([(.098, HY + .135), (.17, HY + .12), (.172, HY + .112), (.098, HY + .128)], seg=26, loop=True, s=(1, 1, 1.08))
    deform(brim, lambda p: Vector((p.x, p.y - max(0, -p.z) * .08 + max(0, p.z) * .05, p.z)))
    hband = lathe([(.1, HY + .135), (.101, HY + .145), (.1, HY + .155)], seg=24, s=(1, 1, 1.08))
    sh = OK.shell(h, .01)
    cut(sh, (0, HY + .075, .05), (0, 1, .25), fill=False)
    solid(sh, .006)
    BK.dec(sh, 500)
    part('thornHead', [(SKIN, h, 600)] + f + [OK.neck(), (TOP, crown, 220), (TOP, brim, 260), (DARK, hband), (ACCENT, sh)])
    # SPARK: hard hat with a headlamp, safety glasses
    h, f = OK.face_parts()
    hat = sph((0, HY + .14, -.005), (.11, .1, .12), seg=26, rings=14)
    cut(hat, (0, HY + .13, 0), (0, -1, 0), fill=False)
    solid(hat, .01)
    rim = lathe([(.112, HY + .128), (.13, HY + .124), (.13, HY + .132), (.112, HY + .136)], seg=26, loop=True, s=(1, 1, 1.12))
    ridge = box((0, HY + .235, -.005), (.02, .02, .2), .006)
    lamp = joinall([cyl((0, HY + .17, .12), (0, HY + .17, .15), .022, .02, 12, .004)])
    lampL = cyl((0, HY + .17, .15), (0, HY + .17, .153), .018, .018, 12)
    gl = joinall([fin([(s * .006, HY + .108, .1), (s * .055, HY + .112, .086), (s * .058, HY + .09, .084), (s * .01, HY + .088, .098)], .004) for s in (1, -1)])
    part('sparkHead', [(SKIN, h, 600)] + f + [OK.neck(), (ACCENT, hat, 300), (ACCENT, rim), (ACCENT, ridge), (DARK, lamp), (WHITE, lampL), (LENS, gl), (HAIR, OK.lift(AK.hair_cap(.13, .05, 1.012)), 200)])
    # HUSH: beret, throat mic, earpiece
    h, f = OK.face_parts()
    ber = sph((-.015, HY + .17, -.01), (.11, .045, .115), seg=24, rings=12)
    bband = lathe([(.095, HY + .135), (.098, HY + .14), (.098, HY + .152), (.095, HY + .156)], seg=24, s=(1, 1, 1.1), loop=True)
    thr = joinall([torus((0, .02, .0), .058, .006, seg=18, rseg=4, s=(1, 1, 1.05)), box((0, .02, .06), (.03, .02, .012), .004)])
    ear = cyl((.088, HY + .09, .0), (.1, HY + .09, .0), .014, .014, 10)
    part('hushHead', [(SKIN, h, 600)] + f + [OK.neck(), (ACCENT, ber, 240), (DARK, bband), (DARK, thr), (DARK, ear), (HAIR, OK.lift(AK.hair_cap(.12, .04, 1.01)), 220)])
    # WARDEN: ball cap, headset, flip-down monocle display over the right eye
    h, f = OK.face_parts()
    cp = sph((0, HY + .118, -.004), (.094, .09, .106), seg=24, rings=14)
    cut(cp, (0, HY + .1, 0), (0, -1, -.25), fill=True)
    bill = fin([(-.07, HY + .135, .07), (.07, HY + .135, .07), (.06, HY + .12, .155), (0, HY + .117, .17), (-.06, HY + .12, .155)], .006)
    hs = joinall([torus((0, HY + .1, 0), .096, .006, rot=(0, 0, PI / 2), s=(1, 1.05, .9), seg=18, rseg=4), cyl((-.092, HY + .085, 0), (-.108, HY + .085, 0), .034, .032, 14)])
    cut(hs, (0, HY + .055, 0), (0, -1, 0), fill=False)
    arm = skin([([(-.105, HY + .1, .0), (-.09, HY + .115, .06), (-.04, HY + .105, .1)], [.005] * 3, None)], sub=1)
    disp = box((-.034, HY + .1, .1), (.03, .022, .006), .002)
    hc = AK.hair_cap(.135, .05, 1.012)
    cut(hc, (0, .125, 0), (0, 1, 0), fill=False)
    OK.lift(hc)
    part('wardenHead', [(SKIN, h, 600)] + f + [OK.neck(), (HAIR, hc, 260), (ACCENT, cp, 240), (ACCENT, bill), (DARK, hs, 200), (DARK, arm), (LENS, disp)])
    # hostage: bare head, short hair, a gag
    h, f = OK.face_parts()
    gag = torus((0, HY + .05, .01), .09, .012, seg=22, rseg=5, s=(1, 1, 1.12))
    part('civHead', [(SKIN, h, 600)] + f + [OK.neck(), (HAIR, OK.lift(AK.hair_cap(.14, .03, 1.02, top=.004)), 260), (WHITE, gag)])

# ================================================================ props
def props():
    # breach charge: a rectangular frame of explosive strips with a control box, LED and cord (origin at its centre, facing +z)
    frame = joinall([box((0, .15, .02), (.48, .05, .035), .008), box((0, -.15, .02), (.48, .05, .035), .008), box((.215, 0, .02), (.05, .26, .035), .008), box((-.215, 0, .02), (.05, .26, .035), .008)])
    tape = joinall([box((x, 0, .04), (.02, .36, .006), .002) for x in (-.12, .0, .12)])
    ctl = box((.13, -.06, .055), (.1, .08, .04), .006)
    lcd = box((.13, -.05, .076), (.06, .03, .004), .001)
    led = ball((.17, -.09, .077), .008, 8, 5)
    cord = skin([([(.08, -.06, .05), (.02, -.1, .05), (-.08, -.12, .045), (-.2, -.13, .04)], [.005] * 4, None)], sub=1)
    part('pCharge', [(PANTS, frame, 200), (DARK, tape), (GEAR, ctl), (LENS, lcd), (ACCENT, led), (ACCENT, cord)])
    # thermal lance: a round cutting ring on the wall fed by a tank (origin on the wall, facing +z)
    ring = torus((0, 0, .04), .17, .03, rot=(PI / 2, 0, 0), seg=26, rseg=8)
    body = joinall([box((0, 0, .06), (.22, .3, .08), .02), cyl((0, -.22, .08), (0, .2, .08), .05, .05, 16, .01)])
    nozz = joinall([cyl((x, y, .04), (x, y, .0), .012, .01, 8) for x, y in ((.15, 0), (-.15, 0), (0, .15), (0, -.15))])
    led2 = ball((0, .14, .13), .012, 8, 5)
    part('pCutter', [(ACCENT, ring, 200), (GEAR, body, 220), (METAL, nozz), (LENS, led2)])
    # hydraulic ram (held two-handed; origin at the rear grip, striking head toward +z)
    rb = joinall([cyl((0, 0, -.05), (0, 0, .4), .05, .05, 16, .01), cyl((0, 0, .4), (0, 0, .62), .03, .03, 12), cyl((0, 0, .62), (0, 0, .68), .085, .085, 18, .012)])
    gr = joinall([box((0, -.06, .0), (.035, .1, .04), .006), box((0, .07, .22), (.03, .06, .16), .006), cyl((0, 0, -.05), (0, 0, -.1), .055, .055, 14, .006)])
    hose = skin([([(0, -.04, .05), (.05, -.08, .1), (.06, -.06, .25), (.04, -.04, .35)], [.008] * 4, None)], sub=1)
    part('pRam', [(ACCENT, rb, 260), (DARK, gr), (DARK, hose), (METAL, cyl((0, 0, .68), (0, 0, .69), .08, .08, 18))])
    # recon drone: two big treaded wheels, body with a camera eye and an aerial (origin on the floor)
    wh = joinall([lathe([(.0, -.03), (.07, -.03), (.08, -.02), (.08, .02), (.07, .03), (.0, .03)], seg=20, rot=(0, 0, PI / 2), c=(s * .11, .08, 0)) for s in (1, -1)])
    tread = joinall([box((s * .11, .08 + .081 * math.sin(a), .081 * math.cos(a)), (.06, .012, .016), .002, rot=(-a, 0, 0)) for s in (1, -1) for a in [i * PI / 6 for i in range(12)]])
    bd = joinall([box((0, .09, 0), (.13, .07, .18), .02), cyl((-.11, .08, 0), (.11, .08, 0), .018, .018, 10)])
    eye = joinall([cyl((0, .1, -.08), (0, .1, -.1), .025, .022, 14)])
    lensd = cyl((0, .1, -.1), (0, .1, -.103), .017, .017, 12)
    aer = cyl((.04, .12, .06), (.05, .28, .09), .003, .002, 6)
    part('pDrone', [(DARK, wh, 200), (DARK, tread), (GEAR, bd, 160), (DARK, eye), (LENS, lensd), (METAL, aer)])
    # deployable shield: curved plate, viewport, folding legs (origin on the floor, protects toward +z)
    pl = loft([(.0, .55, .06, .02), (.5, .56, .065, .02), (.98, .5, .06, .02)], 20, .4)
    cut(pl, (0, .5, -.005), (0, 0, -1), fill=True)
    port = box((0, .82, .07), (.48, .07, .01), .003)
    legs = joinall([cyl((s * .42, .3, -.0), (s * .42, .0, -.32), .02, .02, 8) for s in (1, -1)] + [box((s * .42, .01, -.32), (.06, .02, .1), .004) for s in (1, -1)])
    stripes = joinall([box((x, .15, .072), (.06, .1, .004), .001, rot=(0, 0, .6)) for x in (-.3, -.15, 0, .15, .3)])
    part('pShield', [(GEAR, pl, 200), (LENS, port), (METAL, legs), (ACCENT, stripes)])
    # dome security camera on a wall bracket (origin at the camera centre, looking toward -z like a three.js camera)
    dome = sph((0, 0, 0), (.11, .08, .11), seg=20, rings=10)
    cut(dome, (0, .01, 0), (0, 1, 0), fill=True)
    housing = joinall([cyl((0, .01, 0), (0, .05, 0), .12, .12, 20, .006), box((0, .09, .1), (.04, .08, .2), .006)])
    lensc = joinall([cyl((0, -.03, -.07), (0, -.04, -.1), .03, .028, 14)])
    glass = cyl((0, -.04, -.1), (0, -.041, -.103), .025, .025, 12)
    part('pCam', [(WHITE, dome, 200), (GEAR, housing), (DARK, lensc), (LENS, glass)])
    # shock trap: a disc plate with contact studs and a status LED (origin on the floor)
    disc = lathe([(.0, .0), (.18, .0), (.19, .01), (.17, .04), (.0, .045)], seg=24)
    studs = joinall([cyl((.12 * math.cos(a), .04, .12 * math.sin(a)), (.12 * math.cos(a), .055, .12 * math.sin(a)), .012, .008, 8) for a in [i * PI / 3 for i in range(6)]])
    part('pTrap', [(DARK, disc, 160), (METAL, studs), (LENS, ball((0, .05, 0), .02, 8, 5))])
    # signal jammer (origin on the floor)
    jb = box((0, .08, 0), (.3, .16, .22), .015)
    fins = joinall([box((-.1 + i * .04, .08, .112), (.012, .12, .006), .002) for i in range(6)])
    ants = joinall([cyl((s * .1, .16, 0), (s * .18, .55, 0), .008, .004, 6) for s in (1, -1)])
    part('pJammer', [(GEAR, jb, 140), (DARK, fins), (DARK, ants), (LENS, ball((0, .17, .09), .018, 8, 5))])
    # barbed wire: three overlapping coils with barbs (origin on the floor, 1.4 m long along x)
    co = []
    for i in range(3):
        cx = (i - 1) * .45
        for k in range(5):
            co.append(torus((cx + (k - 2) * .07, .2, 0), .2, .005, rot=(0, 0, PI / 2 + (k - 2) * .1), seg=18, rseg=3))
    coil = joinall(co)
    stakes = joinall([cyl((x, 0, 0), (x, .42, 0), .012, .01, 6) for x in (-.68, .0, .68)])
    barbs = joinall([box(((i % 7 - 3) * .2, .2 + .2 * math.sin(i * 1.7), .2 * math.cos(i * 1.7)), (.04, .006, .006), .0, rot=(i, i * .7, 0)) for i in range(26)])
    part('pWire', [(METAL, coil), (DARK, stakes), (METAL, barbs)])
    # barricade: three rough boards nailed across a 1 x 1 opening (origin at the bottom centre, wall plane z = 0)
    bd = []
    rnd = [.03, -.04, .02, -.02, .05]
    for i, y in enumerate((.14, .38, .62, .86)):
        bd.append(box((rnd[i] * .5, y, 0), (1.06, .17, .03), .006, rot=(0, 0, rnd[i])))
    xb = box((0, .5, .03), (1.25, .12, .025), .006, rot=(0, 0, .72))
    nails = joinall([ball((s * .47, y, .018), .01, 6, 4) for s in (1, -1) for y in (.14, .38, .62, .86)])
    part('pBarricade', [(TOP, joinall(bd), 200), (PANTS, xb), (METAL, nails)])
    # reinforcement: a ribbed steel plate on a 1 x 1 unit with hydraulic braces to the floor (origin bottom centre, room side +z)
    plate = box((0, .5, .015), (.98, 1.0, .03), .006)
    ribs = joinall([box((0, y, .04), (.94, .04, .025), .004) for y in (.1, .35, .65, .9)] + [box((x, .5, .045), (.04, .96, .03), .004) for x in (-.42, .42)])
    bolts = joinall([ball((x, y, .06), .012, 6, 4) for x in (-.42, .42) for y in (.1, .35, .65, .9)])
    brace = joinall([cyl((s * .3, .55, .06), (s * .3, .0, .28), .022, .022, 10, .004) for s in (1, -1)] + [box((s * .3, .01, .28), (.08, .02, .1), .004) for s in (1, -1)])
    piston = joinall([cyl((s * .3, .3, .17), (s * .3, .12, .23), .03, .03, 10) for s in (1, -1)])
    part('pRein', [(METAL, plate, 120), (GEAR, ribs), (DARK, bolts), (DARK, brace), (ACCENT, piston)])
    # objective device ("defuser"): a suitcase unit with an antenna, display and a cable reel (origin on the floor)
    case = box((0, .12, 0), (.42, .22, .28), .02)
    lid = box((0, .245, 0), (.42, .03, .28), .01)
    disp = box((-.06, .262, .02), (.18, .006, .1), .002)
    keys = joinall([box((.1 + (i % 3) * .03, .262, -.04 + (i // 3) * .03), (.02, .006, .02), .002) for i in range(9)])
    ant = joinall([cyl((.16, .26, .1), (.17, .62, .11), .006, .003, 6), ball((.17, .62, .11), .012, 8, 5)])
    handles = joinall([box((s * .23, .14, 0), (.02, .04, .16), .006) for s in (1, -1)])
    part('pDefuser', [(GEAR, case, 160), (DARK, lid), (LENS, disp), (DARK, keys), (ACCENT, ant), (METAL, handles)])

# ================================================================ fits + preview
FITS = {
    'volt':    dict(torso='voltTorso', hips='hipsA', head='voltHead', armU='lthU', armF='lthF', thigh='cargoT', shin='padS', boot='bootT'),
    'forge':   dict(torso='forgeTorso', hips='hipsHeavy', head='forgeHead', armU='slvU', armF='slvF', thigh='plateT', shin='padS', boot='bootH'),
    'static':  dict(torso='staticTorso', hips='hipsEmp', head='staticHead', armU='rollU', armF='rollF', thigh='cargoT', shin='cargoS', boot='trainer'),
    'lark':    dict(torso='larkTorso', hips='hipsA', head='larkHead', armU='slvU', armF='slvF', thigh='cargoT', shin='padS', boot='bootT'),
    'talon':   dict(torso='talonTorso', hips='hipsHeavy', head='talonHead', armU='armU', armF='armF', thigh='plateT', shin='guardS', boot='bootH'),
    'bastion': dict(torso='bastionTorso', hips='hipsHeavy', head='bastionHead', armU='armU', armF='armF', thigh='plateT', shin='guardS', boot='bootH'),
    'thorn':   dict(torso='thornTorso', hips='hipsWire', head='thornHead', armU='slvU', armF='gauntF', thigh='cargoT', shin='padS', boot='bootT'),
    'spark':   dict(torso='sparkTorso', hips='hipsTool', head='sparkHead', armU='rollU', armF='rubF', thigh='cargoT', shin='cargoS', boot='bootT'),
    'hush':    dict(torso='hushTorso', hips='hipsA', head='hushHead', armU='slvU', armF='slvF', thigh='cargoT', shin='padS', boot='trainer'),
    'warden':  dict(torso='wardenTorso', hips='hipsA', head='wardenHead', armU='slvU', armF='slvF', thigh='tabT', shin='cargoS', boot='bootT'),
    'hostage': dict(torso='civTorso', hips='civHips', head='civHead', armU='civU', armF='civF', thigh='civT', shin='civS', boot='shoe'),
}
BONEPOS = OK.BONEPOS

def preview(path):
    PAL = [(.3, .3, .3), (.25, .26, .3), (.18, .19, .2), (.62, .44, .32), (.1, .07, .05), (.9, .4, .1), (.1, .1, .1), (.5, .5, .5), (.05, .05, .05), (.9, .9, .88), (.5, .3, .3), (.3, .28, .22), (.06, .06, .06), (.2, .3, .35)]
    obs = []
    def place(nm, x, y, z, mirror, tag):
        src = PARTS[nm][0]
        o = K.copy_obj(src, nm + tag)
        if mirror:
            for v in o.data.vertices: v.co.x = -v.co.x
        o.location = BK.B((x, y, z))
        me = o.data
        col = me.color_attributes.new('pv', 'FLOAT_COLOR', 'POINT')
        sl = me.attributes['slot'].data
        ao = me.color_attributes['ao'].data if 'ao' in me.color_attributes else None
        for i, d in enumerate(col.data):
            c = PAL[sl[i].value]; a = ao[i].color[0] if ao else 1
            d.color = (c[0] * a, c[1] * a, c[2] * a, 1)
        me.color_attributes.active_color = col
        obs.append(o)
    for k, (oid, fit) in enumerate(FITS.items()):
        ox = (k - len(FITS) / 2 + .5) * .7
        for key, nm in fit.items():
            bp = BONEPOS[key]
            for mirror in ((False, True) if key in ('armU', 'armF', 'thigh', 'shin', 'boot') else (False,)):
                x = -bp[0] if mirror else bp[0]
                place(nm, ox + x, bp[1], bp[2], mirror, oid + str(mirror))
    for i, g in enumerate(('pCharge', 'pCutter', 'pRam', 'pDrone', 'pShield', 'pCam', 'pTrap', 'pJammer', 'pWire', 'pBarricade', 'pRein', 'pDefuser')):
        place(g, -3.6 + i * .65, .0, 1.2, False, 'p')
    for nm, (o, _) in PARTS.items(): o.hide_render = True
    cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); bpy.context.scene.collection.objects.link(co)
    co.location = (0, -8.5, 1.3); co.rotation_euler = (math.radians(85), 0, 0); cam.lens = 40; bpy.context.scene.camera = co
    mat = bpy.data.materials.new('pv'); mat.use_nodes = True
    nt = mat.node_tree; bs = nt.nodes['Principled BSDF']; at = nt.nodes.new('ShaderNodeVertexColor'); at.layer_name = 'pv'
    nt.links.new(at.outputs['Color'], bs.inputs['Base Color']); bs.inputs['Roughness'].default_value = .6
    for o in obs: o.data.materials.clear(); o.data.materials.append(mat); o.hide_render = False
    sun = bpy.data.lights.new('s', 'SUN'); sun.energy = 3.5; so = bpy.data.objects.new('s', sun); bpy.context.scene.collection.objects.link(so); so.rotation_euler = (math.radians(50), math.radians(10), math.radians(-30))
    scn = bpy.context.scene
    scn.world.color = (.4, .4, .45)
    scn.render.engine = 'CYCLES'; scn.cycles.samples = 12; scn.cycles.use_denoising = False
    scn.render.resolution_x = 1800; scn.render.resolution_y = 800; scn.render.filepath = path
    bpy.ops.render.render(write_still=True)

def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    torso_volt(); torso_forge(); torso_static(); torso_lark(); torso_talon()
    torso_bastion(); torso_thorn(); torso_spark(); torso_hush(); torso_warden(); torso_civ()
    all_hips(); all_arms(); all_legs(); all_boots(); all_heads(); props(); OK.guns()
    obs = [o for o, _ in PARTS.values()]
    keep = {o.name for o in obs}
    for o in list(bpy.data.objects):            # helper leftovers (unused face features, base bodies under shells) must not occlude the bake
        if o.name not in keep: bpy.data.objects.remove(o, do_unlink=True)
    for o in obs: o.hide_render = True
    fast = '--fast' in sys.argv
    for o in obs:
        o.hide_render = False; K.bake_ao([o], samples=4 if fast else 20); o.hide_render = True
        bpy.context.scene.world.light_settings.distance = .12
    kit = {}; total = 0
    for name, (o, flat) in PARTS.items():
        kit[name] = BK.pack(o, flat); n = BK.tri_count(o); total += n
        print(name, n, 'tris')
    print('total', total, 'tris')
    js = ('// Generated by tools/blender/siegekit.py in Blender ' + bpy.app.version_string + '. Do not edit by hand.\n'
          '// FORTRESS BREACH specialists (five attackers, five defenders), a civilian hostage, gadget props and third-person\n'
          '// weapons as rigid parts with pivots at their joints: quantised positions (p), area-weighted normals (N), baked ambient\n'
          '// occlusion (a), palette slot per vertex (s), triangles (i). Left limbs only; the game mirrors.\n'
          '// Slots: top pants gear skin hair accent boot metal dark white lip pouch mask lens. Axes: x = left, y = up, z = forward.\n'
          'export const SG=' + json.dumps(kit, separators=(',', ':')) + ';\n'
          'export const SG_FITS=' + json.dumps(FITS, separators=(',', ':')) + ';\n'
          'export const SG_SKEL=' + json.dumps({'UA': UA, 'LA': LA, 'TH': TH, 'SH': SH, 'shoulder': OK.SHOULDER, 'neck': OK.NECK_Y}, separators=(',', ':')) + ';\n')
    out = os.environ.get('SG_OUT') or os.path.join(K.ROOT, 'js', 'chars3d', 'siegers.js')
    with open(out, 'w') as f: f.write(js)
    print(out, len(js) // 1024, 'KB')
    if '--preview' in sys.argv: preview(sys.argv[sys.argv.index('--preview') + 1])

if __name__ == '__main__':
    main()
