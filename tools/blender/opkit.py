# Pixel Arcade operator kit, built in Blender (bpy 5.x):  python3 tools/blender/opkit.py  -> js/chars3d/operators.js
# The two factions of BREACH POINT (breach/), as rigid parts whose origin is the joint pivot of the bone they ride on,
# so the game can parent each part to its joint and animate with plain rotations (no skinning):
#   hips   pelvis, belt and pouches            (bone at .95 m)       thigh  upper leg  (pivot at the hip joint)
#   torso  waist to shoulders, body armour     (hips + .05)          shin   lower leg  (pivot at the knee)
#   head   neck + head + headgear               (torso + .50)         boot   foot       (pivot at the ankle)
#   armU   upper arm (pivot at the shoulder)    armF  forearm + gloved fist gripping (pivot at the elbow)
# Factions (original designs):
#   CINDER CELL (attackers): street clothes under improvised tactical gear, knit balaclavas.
#     cinA  hoodie under a chest rig of magazine pouches, hood down, jeans, high-top trainers
#     cinB  bomber jacket under a slick plate carrier, beanie over the balaclava, cargo trousers, hiking boots
#     cinC  short-sleeve tee and an open tactical vest, goggles pushed up, fingerless gloves, track trousers with knee pads
#   AEGIS UNIT (defenders): police-style tactical kit.
#     aegA  duty shirt and plate carrier with a blank ID panel, high-cut helmet with a night-vision mount, thigh holster
#     aegB  heavy carrier with collar and shoulder guards, helmet, goggles and a respirator, elbow pads
#     aegC  light patrol vest with radio, ball cap with a headset and shooting glasses
# Plus props: the breach charge (explosive bricks, tape, keypad, display, antenna), the defuse kit (pouch with cutters),
# and third-person weapons (rifle, smg, sniper, shotgun, pistol, knife, grenade) authored with the grip at the origin.
# Palette slots: top pants gear skin hair accent boot metal dark white lip pouch mask lens.
# Authoring axes: x = the operator's left, y = up, z = forward (three.js), metres, relative to the part's pivot.
#   python3 tools/blender/opkit.py --preview out.png   also renders a workbench line-up of the six operators.
import bpy, bmesh, sys, os, math, json
from mathutils import Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import charkit as K
import brawlkit as BK
import agentkit as AK
from brawlkit import sph, box, cyl, torus, lathe, fuse, skin, deform, cut, fin, both, joinall, PARTS

TOP, PANTS, GEAR, SKIN, HAIR, ACCENT, BOOT, METAL, DARK, WHITE, LIP, POUCH, MASK, LENS = range(14)
PI = math.pi
loft, tube, ball = AK.loft, AK.tube, AK.ball

def part(name, pieces):
    return BK.part(name, [it for it in pieces if it and it[1] is not None])

def shell(src, grow, thick=.0):
    """a copy of a smooth mesh pushed out along its normals (a garment shrink-wrapped over a body part)."""
    o = K.copy_obj(src, src.name + 'sh')
    me = o.data
    for v in me.vertices: v.co = v.co + v.normal * grow
    if thick:
        so = o.modifiers.new('so', 'SOLIDIFY'); so.thickness = thick; so.offset = 1
        BK.apply_mods(o)
    for p in me.polygons: p.use_smooth = True
    return o

# ---------------------------------------------------------------- skeleton (matches breach/actors.js)
UA, LA, TH, SH = .28, .29, .45, .45
SHOULDER = (.195, .43)      # in the torso bone
NECK_Y = .50                # head pivot above the torso bone

# ---------------------------------------------------------------- torso
def body(w=1.0, d=1.0, belly=0.0):
    S = [(-.06, .148 * w, .1 * d + belly, .098 * d), (.04, .152 * w, .104 * d + belly * .7, .1 * d), (.14, .162 * w, .112 * d + belly * .3, .1 * d),
         (.24, .174 * w, .12 * d, .1 * d), (.33, .186 * w, .116 * d, .098 * d), (.39, .192 * w, .104 * d, .09 * d), (.43, .18 * w, .09 * d, .08 * d),
         (.46, .14 * w, .076, .07), (.48, .09, .064, .06), (.5, .062, .054, .052)]
    return loft(S, 24, .72)

def front(ob):
    f = AK.front_z(ob)
    return f

def carrier(y0, y1, w, zf, zb, cut_top=True):
    """a slab of body armour wrapped around the torso: front and back plates as one squared loft."""
    S = [(y0, w, zf, zb), (y0 + (y1 - y0) * .5, w * 1.02, zf * 1.02, zb), (y1, w * .96, zf * .97, zb * .97)]
    o = loft(S, 20, .55)
    return o

def mag_pouches(n, x0, dx, y, z, h=.09, w=.048, d=.036, flap=True):
    ps = [box((x0 + i * dx, y, z + d / 2), (w, h, d), .006) for i in range(n)]
    fl = [box((x0 + i * dx, y + h / 2 - .008, z + d + .003), (w + .004, .022, .006), .002) for i in range(n)] if flap else []
    return joinall(ps), (joinall(fl) if fl else None)

def straps_over(zf, zb, x=.085, y=.44, w=.045):
    """shoulder straps crossing the trapezius from front to back plate."""
    out = []
    for s in (1, -1):
        out.append(skin([([(s * x, y - .06, zf), (s * x, y + .02, zf * .55), (s * x, y + .03, 0), (s * x, y + .02, -zb * .55), (s * x, y - .06, -zb)], [(w / 2, .006)] * 5, None)], sub=1))
    return joinall(out)

def hood_down():
    """a hood bunched behind the neck."""
    h = fuse([sph((0, .47, -.08), (.12, .06, .06)), sph((0, .51, -.07), (.1, .04, .05)), sph((.09, .47, -.02), (.04, .045, .06)),
              sph((-.09, .47, -.02), (.04, .045, .06))], .008, 3, 360)
    return h

def torso_cinA():
    ch = body(1.04, 1.06)
    zf = front(ch)
    rig_ = loft([(.17, .17, .148, .0), (.26, .174, .15, .0), (.3, .17, .145, .0)], 20, .55)
    cut(rig_, (0, 0, .04), (0, 0, -1), fill=True)          # front only: the chest rig panel
    mags, flaps = mag_pouches(4, -.081, .054, .235, .145)
    xstr = joinall([skin([([(s * .13, .3, .1), (s * .15, .43, .02), (0, .36, -.11), (-s * .14, .12, -.1)], [(.022, .005)] * 4, None)], sub=1) for s in (1, -1)])
    kanga = fin([(-.12, .04, zf(.04) + .006), (.12, .04, zf(.04) + .006), (.1, .13, zf(.13) + .004), (-.1, .13, zf(.13) + .004)], .008)
    strings = joinall([cyl((s * .03, .46, zf(.42) + .01), (s * .035, .36, zf(.36) + .01), .004, .004, 5) for s in (1, -1)])
    hem = loft([(-.07, .156, .112, .108), (-.03, .156, .112, .108)], 24, .72, cap0=False, cap1=False)
    radio = box((-.14, .24, .15), (.04, .07, .03), .005)
    part('cinATorso', [(TOP, ch, 520), (POUCH, rig_, 160), (POUCH, mags, 200), (DARK, flaps), (DARK, xstr), (TOP, kanga), (WHITE, strings), (TOP, hem), (DARK, radio),
                       (TOP, hood_down())])

def torso_cinB():
    ch = body(1.03, 1.03)
    zf = front(ch)
    pl = carrier(.12, .4, .17, .14, .125)
    zp = front(pl)
    st = straps_over(.12, .11)
    cum = loft([(.04, .168, .132, .125), (.11, .17, .135, .128)], 20, .6)
    mags, flaps = mag_pouches(3, -.054, .054, .2, zp(.2) - .005, h=.08)
    patch = box((.075, .33, zp(.33) + .002), (.06, .04, .004), .001)
    collar = lathe([(.07, .44), (.08, .45), (.078, .5), (.068, .505)], seg=18, loop=True)
    zip_ = box((0, .25, zf(.25) + .004), (.006, .4, .004), .001)
    rib = loft([(-.07, .158, .114, .108), (-.03, .156, .112, .106)], 24, .72, cap0=False, cap1=False)
    tq = box((-.12, .32, zp(.32) + .015), (.035, .05, .025), .004)
    part('cinBTorso', [(TOP, ch, 520), (GEAR, pl, 280), (GEAR, st), (GEAR, cum), (POUCH, mags, 180), (DARK, flaps), (ACCENT, patch), (TOP, collar), (METAL, zip_), (DARK, rib), (DARK, tq)])

def torso_cinC():
    ch = body(1.0, 1.0)
    zf = front(ch)
    # an open vest: two front panels with a gap, a back panel
    vest = loft([(.06, .172, .135, .125), (.22, .178, .138, .13), (.38, .182, .12, .115), (.43, .16, .1, .1)], 22, .6)
    cut(vest, (0, .2, .136), (0, 0, 1), fill=False)           # gap down the front
    so = vest.modifiers.new('so', 'SOLIDIFY'); so.thickness = .012; so.offset = -1; BK.apply_mods(vest)
    zv = AK.front_z(ch)
    pouch = joinall([box((s * .1, .14, zf(.14, s * .1) + .04), (.06, .08, .045), .008) for s in (1, -1)] + [box((s * .16, .1, .02), (.035, .07, .07), .008) for s in (1, -1)])
    sling = skin([([(.14, .43, .06), (.02, .3, .14), (-.13, .1, .13), (-.17, -.02, .03)], [(.018, .004)] * 4, None)], sub=1)
    collar = lathe([(.064, .47), (.07, .475), (.066, .495), (.06, .5)], seg=18, loop=True)
    graphic = box((0, .3, zf(.3) + .002), (.09, .07, .003), .001)
    part('cinCTorso', [(TOP, ch, 520), (GEAR, vest, 300), (POUCH, pouch, 220), (DARK, sling), (TOP, collar), (ACCENT, graphic)])

def torso_aegA():
    ch = body(1.03, 1.03)
    zf = front(ch)
    pl = carrier(.08, .42, .172, .145, .13)
    zp = front(pl)
    st = straps_over(.13, .12)
    cum = loft([(.02, .172, .138, .13), (.1, .175, .142, .132)], 20, .6)
    panel = box((0, .33, zp(.33) + .004), (.15, .05, .006), .002)        # blank ID panel (reflective)
    mags, flaps = mag_pouches(3, -.054, .054, .17, zp(.17) - .004, h=.085)
    radio = joinall([box((.135, .3, zp(.3, .1) + .01), (.04, .085, .03), .005), cyl((.145, .34, zp(.3, .1) + .012), (.145, .43, zp(.3, .1) + .012), .004, .003, 5)])
    tq = box((-.13, .3, zp(.3, -.1) + .012), (.035, .07, .025), .004)
    collar = lathe([(.064, .46), (.072, .47), (.07, .5), (.062, .505)], seg=18, loop=True)
    hyd = box((0, .3, -zp(.3) - .02), (.15, .2, .04), .01)
    part('aegATorso', [(TOP, ch, 520), (GEAR, pl, 300), (GEAR, st), (GEAR, cum), (WHITE, panel), (POUCH, mags, 180), (DARK, flaps), (DARK, radio), (DARK, tq), (TOP, collar), (POUCH, hyd)])

def torso_aegB():
    ch = body(1.06, 1.06)
    zf = front(ch)
    pl = carrier(.04, .43, .185, .155, .14)
    zp = front(pl)
    st = straps_over(.14, .13, x=.09, w=.06)
    col = lathe([(.095, .44), (.11, .46), (.105, .52), (.085, .53), (.08, .47)], seg=20, loop=True)
    cut(col, (0, .5, .06), (0, 0, 1), fill=False)
    groin = fin([(-.06, .04, zp(.04) + .005), (.06, .04, zp(.04) + .005), (.045, -.1, zp(.04) + .015), (-.045, -.1, zp(.04) + .015)], .02)
    mags, flaps = mag_pouches(4, -.081, .054, .16, zp(.16) - .004, h=.08)
    panel = box((0, .33, zp(.33) + .004), (.16, .05, .006), .002)
    lamp = joinall([cyl((-.14, .36, zp(.36, -.12) + .005), (-.14, .36, zp(.36, -.12) + .05), .016, .016, 10)])
    part('aegBTorso', [(TOP, ch, 480), (GEAR, pl, 320), (GEAR, st), (GEAR, col, 200), (GEAR, groin), (POUCH, mags, 200), (DARK, flaps), (WHITE, panel), (DARK, lamp)])

def torso_aegC():
    ch = body(1.0, 1.0)
    zf = front(ch)
    vest = loft([(.1, .17, .128, .12), (.26, .176, .13, .122), (.4, .17, .112, .11)], 20, .6)
    zv = front(vest)
    radio = joinall([box((.1, .33, zv(.33, .1) + .015), (.04, .08, .03), .005), cyl((.11, .37, zv(.33, .1) + .015), (.11, .45, zv(.33, .1) + .015), .004, .003, 5)])
    mic = skin([([(.1, .37, zv(.37, .1) + .01), (.07, .42, .1), (.04, .45, .07)], [.005] * 3, None)], sub=1)
    pen = cyl((-.08, .32, zv(.32, -.08) + .006), (-.08, .38, zv(.32, -.08) + .006), .005, .005, 6)
    panel = box((-.07, .25, zv(.25, -.07) + .003), (.09, .03, .004), .001)
    pouch = joinall([box((s * .1, .17, zv(.17, s * .1) + .02), (.05, .07, .035), .006) for s in (1, -1)])
    collar = lathe([(.064, .46), (.072, .47), (.07, .5), (.062, .505)], seg=18, loop=True)
    btns = joinall([ball((0, y, zf(y) + .002), (.006, .006, .003), 6, 4) for y in (.1, .18, .44)])
    part('aegCTorso', [(TOP, ch, 520), (GEAR, vest, 260), (DARK, radio), (DARK, mic), (METAL, pen), (WHITE, panel), (POUCH, pouch), (TOP, collar), (DARK, btns)])

# ---------------------------------------------------------------- hips
def pelvis(w=1.0):
    return loft([(.1, .15 * w, .1, .1), (.02, .158 * w, .102, .11), (-.05, .168 * w, .098, .115), (-.1, .164 * w, .088, .105), (-.14, .13, .07, .08)], 22, .78)

def belt(y=.07, w=1.0, wide=False, slot=DARK):
    h = .045 if wide else .028
    return (slot, lathe([(.158 * w, y - h / 2), (.166 * w, y - h / 2 + .004), (.166 * w, y + h / 2 - .004), (.158 * w, y + h / 2)], seg=22, s=(1, 1, .68), loop=True))

def hips_cinA():
    p = pelvis()
    buckle = box((0, .07, .118), (.04, .028, .01), .002)
    hem = loft([(.13, .158, .112, .108), (.09, .156, .11, .106)], 24, .72, cap0=False, cap1=False)    # hoodie hem over the belt
    chain = torus((.13, -.02, .06), .04, .003, rot=(0, 0, PI / 2), seg=12, rseg=3)
    part('cinAHips', [(PANTS, p, 240), belt(), (METAL, buckle), (TOP, hem), (METAL, chain)])

def hips_cinB():
    p = pelvis(1.02)
    pouch = joinall([box((s * .16, .03, .02), (.04, .08, .08), .008) for s in (1, -1)])
    dump = box((0, .02, -.13), (.12, .08, .04), .01)
    part('cinBHips', [(PANTS, p, 240), belt(w=1.04, wide=True, slot=GEAR), (POUCH, pouch), (POUCH, dump), (METAL, box((0, .07, .122), (.045, .035, .01), .002))])

def hips_cinC():
    p = pelvis()
    stripe = joinall([box((s * .162, -.03, 0), (.006, .2, .02), .002) for s in (1, -1)])
    holster = joinall([box((-.18, -.05, .01), (.035, .14, .07), .01), box((-.18, .03, .025), (.04, .04, .06), .006)])
    part('cinCHips', [(PANTS, p, 240), belt(slot=GEAR), (ACCENT, stripe), (DARK, holster)])

def hips_aeg(id_, holster=True, w=1.02):
    p = pelvis(w)
    pieces = [(PANTS, p, 240), belt(w=w + .04, wide=True, slot=GEAR), (METAL, box((0, .07, .125), (.05, .04, .012), .003))]
    if holster:
        pieces.append((DARK, joinall([box((-.18, -.02, .02), (.035, .13, .075), .01), box((-.18, .05, .035), (.04, .04, .065), .006)])))
    pieces.append((POUCH, joinall([box((.17, .03, .01), (.035, .07, .07), .008), box((.13, .03, -.1), (.04, .06, .05), .008)])))
    pieces.append((DARK, box((-.13, .04, -.1), (.04, .06, .04), .006)))     # cuff case
    part(id_, pieces)

# ---------------------------------------------------------------- arms (left; the game mirrors)
def sleeve_up(name, r0=.064, r1=.054, slot=TOP, extra=()):
    up = fuse([ball((0, -.03, 0), (r0 + .004, r0 * .8, r0 + .006), 14, 10), tube(-.02, -UA, r0, r1, 14, 4)], .008, 3, 260)
    part(name, [(slot, up)] + list(extra))

def fist(slot=DARK, bare_fingers=False):
    """a gloved hand closed around a grip below the wrist (palm faces -x, knuckles forward)."""
    y = -LA
    obs = [sph((0, y + .005, 0), (.024, .045, .045)),                      # palm
           sph((-.012, y - .015, .022), (.024, .03, .028)),                 # curled fingers
           sph((-.022, y - .005, .028), (.012, .036, .014)),                # finger rolls
           sph((-.018, y + .02, .03), (.012, .026, .012), rot=(.6, 0, -.3))]  # thumb over the grip
    f = fuse(obs, .0045, 3, 240)
    pieces = [(slot, f)]
    if bare_fingers:
        tips = fuse([sph((-.028, y - .01, .03), (.01, .03, .012))], .004, 2, 60)
        pieces.append((SKIN, tips))
    return pieces

def arms():
    # CINDER A: hoodie sleeves, baggy, ribbed cuffs over gloves
    sleeve_up('hoodU', .07, .06)
    fo = tube(.02, -.23, .062, .052, 14, 4, 1.0, 1.0, .006)
    cuff = tube(-.215, -.25, .046, .044, 14, 1)
    part('hoodF', [(TOP, fo, 220), (TOP, cuff)] + fist(DARK))
    # CINDER B: bomber sleeves with a pocket and knit cuff
    pk = box((.068, -.1, .0), (.008, .06, .05), .002, rot=(0, 0, .05))
    zp = box((.07, -.07, .0), (.006, .02, .04), .001)
    sleeve_up('bombU', .068, .058, extra=[(TOP, pk), (METAL, zp)])
    fo = tube(.02, -.22, .06, .05, 14, 4, 1.0, 1.0, .004)
    cuff = tube(-.2, -.24, .046, .046, 14, 1)
    part('bombF', [(TOP, fo, 200), (DARK, cuff)] + fist(DARK))
    # CINDER C: tee sleeve over a bare arm, fingerless gloves, a wrist band
    su = fuse([ball((0, -.03, 0), (.066, .052, .068), 14, 10), tube(-.02, -.11, .064, .062, 14, 2)], .008, 3, 200)
    ua = tube(-.08, -UA, .052, .044, 12, 3)
    part('teeU', [(TOP, su), (SKIN, ua)])
    fa = tube(.02, -.235, .046, .034, 12, 3, 1.0, 1.0, .005)
    band = tube(-.2, -.226, .038, .037, 12, 1)
    part('teeF', [(SKIN, fa, 160), (ACCENT, band)] + fist(DARK, bare_fingers=True))
    # AEGIS: duty sleeves with a flag-free shoulder patch, gloves; elbow pads for the heavy kit
    patch = box((.07, -.07, 0), (.006, .05, .06), .002)
    sleeve_up('dutyU', .066, .056, extra=[(ACCENT, patch)])
    sh = fuse([sph((0, -.02, 0), (.09, .06, .085))], .008, 2, 160)
    cut(sh, (0, -.035, 0), (0, -1, 0), fill=False)
    so = sh.modifiers.new('so', 'SOLIDIFY'); so.thickness = .012; so.offset = 1; BK.apply_mods(sh)
    sleeve_up('guardU', .068, .058, extra=[(GEAR, sh, 140), (ACCENT, box((.074, -.12, 0), (.006, .05, .06), .002))])
    fo = tube(.02, -.22, .058, .048, 14, 4, 1.0, 1.0, .004)
    gl = tube(-.2, -.25, .047, .042, 12, 1)
    part('dutyF', [(TOP, fo, 200), (DARK, gl)] + fist(DARK))
    pad = fuse([sph((0, -.005, -.045), (.05, .055, .03))], .006, 2, 80)
    part('padF', [(TOP, tube(.02, -.22, .06, .05, 14, 4), 200), (GEAR, pad), (DARK, tube(-.2, -.25, .048, .043, 12, 1))] + fist(DARK))

# ---------------------------------------------------------------- legs
def kneepad(z=.058, slot=GEAR):
    p = fuse([sph((0, -.01, z), (.055, .065, .03))], .006, 2, 90)
    strap = torus((0, -.01, .0), .066, .005, s=(1, 1, .95), seg=16, rseg=3)
    return [(slot, p), (DARK, strap)]

def legs():
    # jeans: straight, a little loose, seams
    part('jeansT', [(PANTS, tube(.04, -TH, .09, .068, 16, 5, 1.08, 1.0, .006), 220), (PANTS, box((.06, -.02, .07), (.04, .05, .01), .003, rot=(0, .4, 0)))])
    part('jeansS', [(PANTS, tube(.03, -.42, .068, .064, 16, 4), 180)])
    # cargo trousers: thigh pocket
    th = tube(.04, -TH, .094, .07, 16, 5, 1.08, 1.0, .008)
    pk = box((.088, -.22, .01), (.03, .11, .09), .01)
    part('cargoT', [(PANTS, th, 220), (PANTS, pk), (DARK, box((.104, -.18, .01), (.006, .02, .06), .002))])
    part('cargoS', [(PANTS, tube(.03, -.38, .07, .062, 16, 4), 170)])
    part('cargoSP', [(PANTS, tube(.03, -.38, .07, .062, 16, 4), 170)] + kneepad())
    # track trousers: stripes, knee pads
    part('trackT', [(PANTS, tube(.04, -TH, .088, .066, 16, 5, 1.06, 1.0, .006), 220), (ACCENT, box((.09, -.2, 0), (.008, .46, .02), .002, rot=(0, 0, .05)))])
    part('trackS', [(PANTS, tube(.03, -.4, .066, .056, 16, 4), 170), (ACCENT, box((.063, -.2, 0), (.008, .42, .02), .002))] + kneepad(.06, DARK))
    # duty trousers with a drop-leg holster (left leg = authored side; the mirrored right copies it)
    th = tube(.04, -TH, .094, .07, 16, 5, 1.08, 1.0, .008)
    hol = joinall([box((.1, -.17, .0), (.04, .18, .08), .012), box((.1, -.06, .01), (.045, .05, .07), .006)])
    straps = joinall([torus((0, y, .0), .1 - (y + .1) * .04, .006, s=(1, 1, .95), seg=16, rseg=3) for y in (-.12, -.22)])
    part('dutyTH', [(PANTS, th, 220), (DARK, hol), (DARK, straps)])

def boots():
    F = -.05
    # high-top trainers: white sole, coloured panels
    obs = [cyl((0, .07, -.005), (0, F + .05, 0), .05, .052, 14), sph((0, F + .045, .0), (.05, .046, .06)), sph((0, F + .036, .075), (.05, .034, .075)), sph((0, F + .032, .13), (.044, .028, .042))]
    tr = fuse(obs, .006, 3, 280)
    deform(tr, lambda p: Vector((p.x, max(p.y, F + .02), p.z)))
    sole = box((0, F + .012, .05), (.1, .024, .26), .008)
    sw = box((.05, F + .05, .06), (.006, .03, .09), .002, rot=(0, 0, 0))
    lace = joinall([box((0, .04 - i * .026, .045 + i * .012), (.036, .005, .008), .001) for i in range(4)])
    part('trainer', [(BOOT, tr), (WHITE, sole), (ACCENT, sw), (WHITE, lace)])
    # tactical / hiking boot
    obs = [cyl((0, .1, -.005), (0, F + .05, 0), .052, .054, 14), sph((0, F + .045, .0), (.052, .048, .062)), sph((0, F + .038, .075), (.052, .036, .077)), sph((0, F + .035, .132), (.046, .03, .044))]
    bt = fuse(obs, .006, 3, 300)
    deform(bt, lambda p: Vector((p.x, max(p.y, F + .018), p.z)))
    sole = box((0, F + .011, .05), (.104, .022, .27), .006)
    lugs = joinall([box((0, F + .002, z), (.098, .006, .02), .001) for z in (-.06, -.02, .04, .08, .12)])
    lace = joinall([box((0, .07 - i * .026, .05 + max(0, i - 2) * .02), (.04, .005, .008), .001) for i in range(5)])
    part('bootT', [(BOOT, bt), (DARK, sole), (DARK, lugs), (DARK, lace)])

# ---------------------------------------------------------------- heads (pivot at the base of the neck)
HY = .07   # the agent kit's head bone sits this far above the neck base

def lift(ob, dy=HY):
    for v in ob.data.vertices: v.co.z += dy          # blender z = authoring y
    return ob

def face_parts(fem=False, keep=('eyes', 'lids', 'brows', 'lips')):
    h, feats = AK.face(fem)
    lift(h)
    out = []
    for i, (slot, o) in enumerate(feats):
        lift(o)
        kind = 'lips' if i == len(feats) - 1 else ('eyes', 'eyes', 'lids', 'brows')[i % 4]
        if kind in keep:
            out.append((LIP if kind == 'lips' else HAIR if kind == 'brows' else slot, o))
    return h, out

def neck(r=.052, slot=SKIN):
    return (slot, tube(.1, -.02, r * .92, r, 12, 2))

def balaclava(h):
    """a knit mask over the whole head with an eye opening: upper cap + lower face, both wrapped over the face mesh."""
    up = shell(h, .007)
    cut(up, (0, HY + .112, .05), (0, -1, .25), fill=False)          # eye opening: lower edge of the cap
    lo = shell(h, .0085)
    cut(lo, (0, HY + .095, .05), (0, 1, .15), fill=False)           # upper edge of the face part, under the eyes
    so1 = up.modifiers.new('so', 'SOLIDIFY'); so1.thickness = .004; so1.offset = 1
    so2 = lo.modifiers.new('so', 'SOLIDIFY'); so2.thickness = .004; so2.offset = 1
    BK.apply_mods(up); BK.apply_mods(lo)
    nk = tube(.1, -.035, .058, .064, 14, 2)        # knit neck down into the collar
    BK.dec(up, 700); BK.dec(lo, 600)
    return [(MASK, up), (MASK, lo), (MASK, nk)]

def heads():
    # CINDER A: balaclava, hood down (on the torso)
    h, f = face_parts(keep=('eyes', 'lids'))
    part('cinAHead', [(SKIN, h, 500)] + f + balaclava(h) + [neck()])
    # CINDER B: balaclava + beanie with a fold-up cuff
    h, f = face_parts(keep=('eyes', 'lids'))
    bn = sph((0, HY + .14, -.008), (.098, .09, .11), seg=24, rings=14)
    cut(bn, (0, HY + .14, 0), (0, -1, -.15), fill=False)
    fold = lathe([(.1, HY + .124), (.104, HY + .132), (.104, HY + .158), (.1, HY + .164)], seg=24, s=(1, 1, 1.1), loop=True)
    deform(fold, lambda p: Vector((p.x, p.y - p.z * .12, p.z - .006)))
    pom = ball((0, HY + .232, -.01), .018, 8, 6)
    part('cinBHead', [(SKIN, h, 500)] + f + balaclava(h) + [neck(), (ACCENT, bn, 300), (ACCENT, fold), (ACCENT, pom)])
    # CINDER C: balaclava, goggles pushed up on the forehead
    h, f = face_parts(keep=('eyes', 'lids'))
    strap = torus((0, HY + .15, -.01), .1, .008, rot=(.35, 0, 0), s=(1, 1, 1.1), seg=24, rseg=4)
    lens = joinall([ball((s * .04, HY + .17, .085), (.032, .022, .016), 12, 8) for s in (1, -1)])
    frame = joinall([torus((s * .04, HY + .17, .082), .03, .006, rot=(PI / 2 - .5, 0, 0), s=(1, 1, .75), seg=16, rseg=4) for s in (1, -1)])
    part('cinCHead', [(SKIN, h, 500)] + f + balaclava(h) + [neck(), (DARK, strap), (LENS, lens), (DARK, frame)])
    # AEGIS helmet: high-cut shell with rails, a night-vision shroud, chin strap
    def helmet(extra_nvg=True):
        hl = sph((0, HY + .13, -.01), (.112, .105, .125), seg=28, rings=16)
        cut(hl, (0, HY + .085, 0), (0, -1, 0), fill=False)
        cut(hl, (0, HY + .125, .08), (0, -.55, .8), fill=False)         # brim line at the brow
        for s in (1, -1): cut(hl, (s * .1, HY + .09, .02), (s * .6, -.8, .2), fill=False)    # high cut over the ears
        so = hl.modifiers.new('so', 'SOLIDIFY'); so.thickness = .012; so.offset = 1; BK.apply_mods(hl)
        rails = joinall([box((s * .108, HY + .12, .0), (.012, .025, .1), .003) for s in (1, -1)])
        pieces = [(GEAR, hl, 420), (DARK, rails)]
        if extra_nvg:
            pieces.append((DARK, joinall([box((0, HY + .19, .115), (.05, .035, .02), .005), box((0, HY + .2, .1), (.03, .02, .03), .003)])))
        pieces.append((DARK, skin([([(.095, HY + .09, .0), (.07, HY + .0, .02), (0, HY - .025, .055), (-.07, HY + .0, .02), (-.095, HY + .09, .0)], [(.006, .002)] * 5, None)], sub=1)))
        pieces.append((DARK, box((0, HY + .16, -.13), (.04, .03, .02), .004)))     # counterweight pouch
        return pieces
    h, f = face_parts()
    part('aegAHead', [(SKIN, h, 600)] + f + [neck()] + helmet(True) + [(HAIR, lift(AK.hair_cap(.13, .05, 1.012)), 220)])
    # AEGIS B: helmet + goggles over the eyes + respirator
    h, f = face_parts(keep=('eyes', 'lids', 'brows'))
    gog = joinall([ball((s * .034, HY + .1, .088), (.03, .022, .014), 12, 8) for s in (1, -1)])
    gfr = fuse([sph((0, HY + .1, .082), (.075, .03, .03))], .006, 2, 160)
    gstrap = torus((0, HY + .1, -.01), .098, .008, s=(1, 1, 1.1), seg=24, rseg=4)
    resp = fuse([sph((0, HY + .045, .09), (.05, .045, .04)), sph((0, HY + .03, .115), (.028, .028, .025))] + [sph((s * .045, HY + .035, .1), (.022, .022, .02)) for s in (1, -1)], .005, 2, 260)
    cans = joinall([cyl((s * .045, HY + .03, .105), (s * .075, HY + .02, .12), .022, .022, 12) for s in (1, -1)])
    part('aegBHead', [(SKIN, h, 600)] + f + [neck()] + helmet(False) + [(DARK, gfr), (LENS, gog), (DARK, gstrap), (DARK, resp), (METAL, cans)])
    # AEGIS C: ball cap, headset, shooting glasses
    h, f = face_parts()
    cp = sph((0, HY + .118, -.004), (.094, .09, .106), seg=24, rings=14)
    cut(cp, (0, HY + .1, 0), (0, -1, -.25), fill=True)
    bill = fin([(-.07, HY + .135, .07), (.07, HY + .135, .07), (.06, HY + .12, .155), (0, HY + .117, .17), (-.06, HY + .12, .155)], .006)
    hs = joinall([torus((0, HY + .1, 0), .096, .006, rot=(0, 0, PI / 2), s=(1, 1.05, .9), seg=18, rseg=4), cyl((.092, HY + .085, 0), (.108, HY + .085, 0), .034, .032, 14), cyl((-.092, HY + .085, 0), (-.108, HY + .085, 0), .034, .032, 14)])
    cut(hs, (0, HY + .055, 0), (0, -1, 0), fill=False)
    mic = skin([([(.1, HY + .08, .02), (.09, HY + .05, .07), (.035, HY + .042, .1)], [.004] * 3, None)], sub=1)
    gl = joinall([fin([(s * .006, HY + .108, .1), (s * .055, HY + .112, .086), (s * .058, HY + .09, .084), (s * .01, HY + .088, .098)], .004) for s in (1, -1)])
    hc = AK.hair_cap(.135, .05, 1.012)
    cut(hc, (0, .125, 0), (0, 1, 0), fill=False)
    lift(hc)
    part('aegCHead', [(SKIN, h, 600)] + f + [neck(), (HAIR, hc, 260), (TOP, cp, 240), (TOP, bill), (DARK, hs, 200), (DARK, mic), (LENS, gl)])

# ---------------------------------------------------------------- props
def charge():
    """the breach charge: four taped explosive bricks, a control box with keypad and display, wires, antenna.
    Origin on the floor at its centre; long side along x."""
    bricks = joinall([box((x, .04, z), (.11, .07, .085), .006) for x in (-.06, .06) for z in (-.046, .046)])
    tape = joinall([box((x, .04, 0), (.024, .076, .2), .003) for x in (-.09, .0, .09)])
    ctl = box((0, .1, 0), (.15, .05, .1), .008)
    lcd = box((.03, .127, -.01), (.06, .004, .03), .001)
    keys = joinall([box((-.05 + i * .018, .127, .012 + j * .016), (.012, .006, .011), .002) for i in range(3) for j in range(3)])
    led = ball((.065, .13, .03), .007, 8, 5)
    wires = joinall([skin([([(-.07, .1, .04), (-.12, .09, .05), (-.13, .05, .06), (-.11, .03, .1)], [.005] * 4, None)], sub=1),
                     skin([([(-.07, .1, .02), (-.13, .11, .0), (-.15, .06, -.03), (-.12, .04, -.1)], [.005] * 4, None)], sub=1)])
    wire2 = skin([([(.075, .1, -.03), (.13, .08, -.05), (.14, .05, -.09), (.1, .03, -.11)], [.005] * 4, None)], sub=1)
    ant = joinall([cyl((.06, .12, -.04), (.07, .26, -.05), .004, .002, 6), ball((.07, .262, -.05), .006, 6, 4)])
    part('charge', [(PANTS, bricks, 200), (DARK, tape), (GEAR, ctl), (LENS, lcd), (DARK, keys), (ACCENT, led), (ACCENT, wires), (TOP, wire2), (METAL, ant)])

def defuse_kit():
    """a zipped pouch with a carry strap and wire-cutter handles; origin at its back face centre."""
    p = box((0, 0, .025), (.12, .09, .05), .012)
    zip_ = box((0, .046, .025), (.1, .004, .006), .001)
    cut_ = joinall([skin([([(s * .015, .04, .015), (s * .02, .1, .02), (s * .025, .13, .02)], [.006] * 3, None)], sub=1) for s in (1, -1)])
    jaw = cyl((0, .03, .015), (0, .06, .015), .006, .004, 6)
    cross = joinall([box((0, -.005, .051), (.05, .014, .003), .001), box((0, -.005, .051), (.014, .05, .003), .001)])
    part('kit', [(GEAR, p, 120), (METAL, zip_), (ACCENT, cut_), (METAL, jaw), (WHITE, cross)])

# ---------------------------------------------------------------- third-person weapons (grip at origin, barrel +z)
def guns():
    # rifle: receiver, handguard with rail, barrel, curved magazine, stock, optic
    rc = box((0, .035, .1), (.05, .07, .32), .006)
    hg = box((0, .04, .36), (.052, .056, .22), .008)
    rail = box((0, .074, .2), (.016, .01, .5), .002)
    br = cyl((0, .042, .46), (0, .042, .64), .011, .011, 10)
    fh = cyl((0, .042, .6), (0, .042, .66), .017, .015, 10)
    mag = skin([([(0, .0, .15), (0, -.08, .17), (0, -.15, .2)], [(.016, .034)] * 3, None)], sub=1)
    grip = box((0, -.04, .0), (.035, .09, .04), .006, rot=(-.3, 0, 0))
    stock = joinall([box((0, .02, -.17), (.04, .06, .2), .008), box((0, -.005, -.27), (.045, .11, .03), .006)])
    opt = joinall([cyl((0, .1, .12), (0, .1, .26), .02, .02, 12), box((0, .08, .19), (.02, .02, .06), .003)])
    lensF = cyl((0, .1, .262), (0, .1, .266), .017, .017, 12)
    part('gRifle', [(DARK, rc, 160), (DARK, hg), (METAL, rail), (DARK, br), (DARK, fh), (POUCH, mag), (DARK, grip), (POUCH, stock), (DARK, opt), (LENS, lensF)])
    # smg: compact receiver, straight magazine, folding stock, short barrel
    rc = box((0, .03, .1), (.045, .065, .26), .006)
    br = cyl((0, .04, .23), (0, .04, .38), .012, .012, 10)
    mag = box((0, -.08, .1), (.03, .14, .03), .004, rot=(.12, 0, 0))
    grip = box((0, -.04, .0), (.034, .085, .04), .006, rot=(-.25, 0, 0))
    stock = joinall([box((0, .04, -.12), (.03, .012, .16), .003), box((0, .0, -.12), (.03, .012, .16), .003), box((0, .02, -.2), (.035, .07, .02), .004)])
    sight = box((0, .072, .06), (.014, .016, .03), .002)
    part('gSmg', [(DARK, rc, 140), (DARK, br), (DARK, mag), (DARK, grip), (METAL, stock), (DARK, sight)])
    # sniper: long fluted barrel, big scope, thumbhole stock, bipod
    rc = box((0, .035, .08), (.05, .06, .3), .006)
    br = cyl((0, .045, .2), (0, .045, .8), .014, .012, 10)
    mb = cyl((0, .045, .78), (0, .045, .84), .02, .02, 10)
    sc = joinall([cyl((0, .12, -.04), (0, .12, .3), .022, .022, 14), cyl((0, .12, .24), (0, .12, .34), .022, .032, 14), cyl((0, .12, -.08), (0, .12, -.02), .028, .022, 14), cyl((0, .095, .13), (0, .145, .13), .01, .01, 8)])
    lensF = cyl((0, .12, .34), (0, .12, .345), .029, .029, 14)
    stock = joinall([box((0, .0, -.18), (.045, .1, .26), .01), box((0, .07, -.2), (.03, .03, .2), .006)])
    grip = box((0, -.05, .0), (.035, .09, .04), .006, rot=(-.35, 0, 0))
    mag = box((0, -.04, .1), (.03, .06, .08), .004)
    bip = joinall([cyl((s * .01, .02, .5), (s * .04, -.1, .54), .006, .005, 6) for s in (1, -1)])
    part('gSniper', [(GEAR, rc, 160), (DARK, br), (DARK, mb), (DARK, sc, 200), (LENS, lensF), (GEAR, stock), (DARK, grip), (DARK, mag), (METAL, bip)])
    # shotgun: tube magazine under the barrel, pump, stock
    rc = box((0, .03, .06), (.05, .07, .24), .006)
    br = cyl((0, .05, .15), (0, .05, .62), .016, .016, 10)
    tm = cyl((0, .015, .15), (0, .015, .56), .014, .014, 10)
    pump = box((0, .02, .36), (.05, .05, .14), .012)
    stock = box((0, .0, -.17), (.045, .09, .26), .012, rot=(.1, 0, 0))
    grip = box((0, -.035, .0), (.035, .08, .04), .006, rot=(-.3, 0, 0))
    part('gShotgun', [(DARK, rc, 120), (DARK, br), (DARK, tm), (POUCH, pump), (POUCH, stock), (DARK, grip)])
    # pistol
    sl = box((0, .035, .06), (.03, .03, .17), .004)
    fr = box((0, .015, .05), (.028, .02, .14), .004)
    grip = box((0, -.035, .0), (.028, .09, .04), .006, rot=(-.25, 0, 0))
    tg = torus((0, -.0, .035), .016, .003, rot=(0, 0, PI / 2), seg=10, rseg=3)
    part('gPistol', [(DARK, sl), (DARK, fr), (DARK, grip), (DARK, tg)])
    # knife: clip point blade, guard, grip
    bl = BK.prism([(0, -.012), (.17, -.008), (.2, .01), (.16, .014), (0, .014)], .004, (0, 0, .02), rot=(0, -PI / 2, 0))
    gd = box((0, .0, .015), (.01, .045, .012), .002)
    hd = box((0, .0, -.04), (.02, .026, .1), .008)
    part('gKnife', [(METAL, bl), (DARK, gd), (DARK, hd)])
    # grenade (generic body; the game tints per type)
    bd = lathe([(0, -.05), (.026, -.046), (.034, -.02), (.034, .03), (.026, .046), (0, .05)], seg=14)
    sp = box((.02, .055, .0), (.012, .04, .012), .002, rot=(0, 0, -.3))
    rg = torus((-.012, .062, 0), .01, .002, rot=(PI / 2, 0, 0), seg=10, rseg=3)
    part('gNade', [(GEAR, bd, 120), (METAL, sp), (METAL, rg)])

# ---------------------------------------------------------------- preview
BONEPOS = {'hips': (0, .95, 0), 'torso': (0, 1.0, 0), 'head': (0, 1.5, 0), 'armU': (.195, 1.43, 0), 'armF': (.195, 1.15, 0), 'thigh': (.1, .95, 0), 'shin': (.1, .5, 0), 'boot': (.1, .05, 0)}
OPS = {
    'cinA': dict(torso='cinATorso', hips='cinAHips', head='cinAHead', armU='hoodU', armF='hoodF', thigh='jeansT', shin='jeansS', boot='trainer'),
    'cinB': dict(torso='cinBTorso', hips='cinBHips', head='cinBHead', armU='bombU', armF='bombF', thigh='cargoT', shin='cargoS', boot='bootT'),
    'cinC': dict(torso='cinCTorso', hips='cinCHips', head='cinCHead', armU='teeU', armF='teeF', thigh='trackT', shin='trackS', boot='trainer'),
    'aegA': dict(torso='aegATorso', hips='aegAHips', head='aegAHead', armU='dutyU', armF='dutyF', thigh='dutyTH', shin='cargoSP', boot='bootT'),
    'aegB': dict(torso='aegBTorso', hips='aegBHips', head='aegBHead', armU='guardU', armF='padF', thigh='cargoT', shin='cargoSP', boot='bootT'),
    'aegC': dict(torso='aegCTorso', hips='aegCHips', head='aegCHead', armU='dutyU', armF='dutyF', thigh='cargoT', shin='cargoS', boot='bootT'),
}
PREV_PAL = {
    'cinA': [(.16, .17, .19), (.14, .2, .32), (.1, .1, .1), (.62, .44, .32), (.1, .07, .05), (.9, .4, .1), (.85, .85, .85), (.5, .5, .5), (.05, .05, .05), (.9, .9, .88), (.5, .3, .3), (.33, .3, .22), (.06, .06, .06), (.2, .3, .35)],
    'cinB': [(.22, .26, .16), (.28, .26, .2), (.2, .2, .18), (.62, .44, .32), (.1, .07, .05), (.8, .3, .1), (.25, .18, .12), (.5, .5, .5), (.05, .05, .05), (.9, .9, .88), (.5, .3, .3), (.3, .28, .2), (.06, .06, .06), (.2, .3, .35)],
    'cinC': [(.5, .12, .1), (.08, .08, .1), (.3, .28, .2), (.45, .3, .2), (.1, .07, .05), (.9, .9, .9), (.1, .1, .1), (.5, .5, .5), (.05, .05, .05), (.9, .9, .88), (.5, .3, .3), (.25, .24, .18), (.1, .1, .1), (.6, .4, .1)],
    'aegA': [(.12, .14, .2), (.14, .15, .18), (.1, .11, .13), (.72, .52, .4), (.12, .08, .05), (.2, .45, .85), (.07, .07, .07), (.5, .5, .5), (.05, .05, .05), (.85, .88, .9), (.6, .35, .33), (.12, .13, .15), (.06, .06, .06), (.15, .2, .3)],
    'aegB': [(.1, .11, .14), (.1, .11, .14), (.16, .17, .19), (.5, .34, .24), (.08, .06, .04), (.2, .45, .85), (.07, .07, .07), (.5, .5, .5), (.05, .05, .05), (.85, .88, .9), (.6, .35, .33), (.14, .15, .17), (.06, .06, .06), (.3, .5, .6)],
    'aegC': [(.2, .24, .32), (.14, .15, .18), (.1, .11, .13), (.82, .62, .5), (.3, .2, .1), (.2, .45, .85), (.07, .07, .07), (.5, .5, .5), (.05, .05, .05), (.85, .88, .9), (.6, .35, .33), (.12, .13, .15), (.06, .06, .06), (.1, .1, .1)],
}

def preview(path):
    scn = bpy.context.scene
    obs = []
    def place(nm, x, y, z, mirror, pal, tag):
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
            c = pal[sl[i].value]; a = ao[i].color[0] if ao else 1
            d.color = (c[0] * a, c[1] * a, c[2] * a, 1)
        me.color_attributes.active_color = col
        obs.append(o)
    for k, (oid, fit) in enumerate(OPS.items()):
        ox = (k - len(OPS) / 2 + .5) * .75
        pal = PREV_PAL[oid]
        for key, nm in fit.items():
            bp = BONEPOS[key]
            for mirror in ((False, True) if key in ('armU', 'armF', 'thigh', 'shin', 'boot') else (False,)):
                x = -bp[0] if mirror else bp[0]
                place(nm, ox + x, bp[1], bp[2], mirror, pal, oid + str(mirror))
    for i, g in enumerate(('gRifle', 'gSmg', 'gSniper', 'gShotgun', 'gPistol', 'gKnife', 'gNade', 'charge', 'kit')):
        place(g, -2.4 + i * .6, .3 if g not in ('charge', 'kit') else .0, .6, False, PREV_PAL['cinA'], 'p')
    for nm, (o, _) in PARTS.items(): o.hide_render = True
    cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); scn.collection.objects.link(co)
    co.location = (0, -6.2, 1.1); co.rotation_euler = (math.radians(87), 0, 0); cam.lens = 45; scn.camera = co
    mat = bpy.data.materials.new('pv'); mat.use_nodes = True
    nt = mat.node_tree; bs = nt.nodes['Principled BSDF']; at = nt.nodes.new('ShaderNodeVertexColor'); at.layer_name = 'pv'
    nt.links.new(at.outputs['Color'], bs.inputs['Base Color']); bs.inputs['Roughness'].default_value = .6
    for o in obs: o.data.materials.clear(); o.data.materials.append(mat); o.hide_render = False
    sun = bpy.data.lights.new('s', 'SUN'); sun.energy = 3.5; so = bpy.data.objects.new('s', sun); scn.collection.objects.link(so); so.rotation_euler = (math.radians(50), math.radians(10), math.radians(-30))
    scn.world.color = (.4, .4, .45)
    scn.render.engine = 'CYCLES'; scn.cycles.samples = 16; scn.cycles.use_denoising = False
    scn.render.resolution_x = 1800; scn.render.resolution_y = 900; scn.render.filepath = path
    bpy.ops.render.render(write_still=True)

def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    torso_cinA(); torso_cinB(); torso_cinC(); torso_aegA(); torso_aegB(); torso_aegC()
    hips_cinA(); hips_cinB(); hips_cinC(); hips_aeg('aegAHips', True); hips_aeg('aegBHips', True, 1.05); hips_aeg('aegCHips', False)
    arms(); legs(); boots(); heads(); charge(); defuse_kit(); guns()
    # drop the agent kit's own helpers if any leaked into PARTS (none should)
    obs = [o for o, _ in PARTS.values()]
    for o in obs: o.hide_render = True
    fast = '--fast' in sys.argv
    for o in obs:
        o.hide_render = False; K.bake_ao([o], samples=6 if fast else 32); o.hide_render = True
        bpy.context.scene.world.light_settings.distance = .12
    kit = {}; total = 0
    for name, (o, flat) in PARTS.items():
        kit[name] = BK.pack(o, flat); n = BK.tri_count(o); total += n
        print(name, n, 'tris')
    print('total', total, 'tris')
    js = ('// Generated by tools/blender/opkit.py in Blender ' + bpy.app.version_string + '. Do not edit by hand.\n'
          '// BREACH POINT operators (CINDER CELL attackers, AEGIS UNIT defenders), the breach charge, the defuse kit and\n'
          '// third-person weapons as rigid parts with pivots at their joints: quantised positions (p), area-weighted normals (N),\n'
          '// baked ambient occlusion (a), palette slot per vertex (s), triangles (i). Left limbs only; the game mirrors.\n'
          '// Slots: top pants gear skin hair accent boot metal dark white lip pouch mask lens. Axes: x = left, y = up, z = forward.\n'
          'export const OPS=' + json.dumps(kit, separators=(',', ':')) + ';\n'
          'export const OP_FITS=' + json.dumps(OPS, separators=(',', ':')) + ';\n'
          'export const OP_SKEL=' + json.dumps({'UA': UA, 'LA': LA, 'TH': TH, 'SH': SH, 'shoulder': SHOULDER, 'neck': NECK_Y}, separators=(',', ':')) + ';\n')
    out = os.environ.get('OP_OUT') or os.path.join(K.ROOT, 'js', 'chars3d', 'operators.js')
    with open(out, 'w') as f: f.write(js)
    print(out, len(js) // 1024, 'KB')
    if '--preview' in sys.argv: preview(sys.argv[sys.argv.index('--preview') + 1])

if __name__ == '__main__':
    main()
