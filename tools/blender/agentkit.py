# Pixel Arcade agent kit, built in Blender (bpy 5.x):  python3 tools/blender/agentkit.py  -> js/chars3d/agents.js
# The people of SILENT CONTRACT (shadow/): realistic adult proportions on the game's 18-bone skeleton, every piece a rigid
# part whose origin is its joint pivot (hips, spine, chest, neck, head, upper arm, forearm, hand, thigh, shin, foot), so the
# game can merge a whole outfit into one skinned mesh with one bone per vertex. Outfits:
#   tux     dinner jacket with satin peak lapels, bow tie, pocket square, side-striped trousers (guests, the player, staff
#           suits recoloured: waiter whites, sommelier, security suit)
#   dbl     the host's double-breasted shawl-collar jacket with a fuller build, a cummerbund and a lapel pin
#   chef    double-breasted chef's coat with a mandarin collar, cloth buttons, a long apron and a neckerchief
#   tac     security in tactical gear: plate carrier with magazine pouches and radio, battle belt with holster, cargo
#           trousers with knee pads, gloves and boots
#   gown    evening gown: fitted bodice, bare shoulders and arms, a flowing floor-length skirt with a short train
#   under   undershirt and boxer shorts (a body left after its clothes were taken)
# Heads share two sculpted faces (male, female: cranium, jaw, cheekbones, brow ridge, nose, lips, ears, eyeballs with
# irises, eyebrows) with hair styles (slick, crop, wavy + beard, bald + beard, updo, bob, long) and hats (toque, cap with
# a headset). Pieces carry palette slots so one part serves many colourways; Cycles bakes ambient occlusion into each part.
# Authoring axes: x = the person's left, y = up, z = forward (three.js), metres, relative to the part's bone.
#   python3 tools/blender/agentkit.py --preview out.png   also renders a workbench line-up of every outfit.
import bpy, bmesh, sys, os, math, json
from mathutils import Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import charkit as K
import brawlkit as BK
from brawlkit import sph, box, cyl, torus, lathe, fuse, skin, deform, cut, fin, both, joinall, dec, PARTS

MAIN, SECOND, SHIRT, SKIN, HAIR, TRIM, SHOE, METAL, DARK, WHITE, LIP = range(11)
PI = math.pi
META = {}

# ---------------------------------------------------------------- primitives
def loft(sections, seg=20, p=.75, cap0=True, cap1=True, bend=None):
    """a closed tube along y: sections [(y, half-width, front depth, back depth[, x offset, z offset])], superellipse-ish
    cross-sections (p < 1 squares them off). bend(Vector) may deform the result (authoring axes)."""
    bm = bmesh.new(); rings = []
    for s in sections:
        y, w, zf, zb = s[:4]; ox = s[4] if len(s) > 4 else 0; oz = s[5] if len(s) > 5 else 0
        ring = []
        for i in range(seg):
            a = i / seg * 2 * PI; c, sn = math.cos(a), math.sin(a)
            x = math.copysign(abs(c) ** p, c) * w + ox
            z = math.copysign(abs(sn) ** p, sn) * (zf if sn > 0 else zb) + oz
            v = Vector((x, y, z))
            if bend: v = Vector(bend(v))
            ring.append(bm.verts.new(v))
        rings.append(ring)
    for a, b in zip(rings, rings[1:]):
        for i in range(seg):
            j = (i + 1) % seg
            bm.faces.new((a[i], a[j], b[j], b[i]))
    def capf(ring, y):
        c = Vector((sum(v.co.x for v in ring) / len(ring), sum(v.co.y for v in ring) / len(ring), sum(v.co.z for v in ring) / len(ring)))
        cv = bm.verts.new(c)
        for i in range(seg): bm.faces.new((ring[i], ring[(i + 1) % seg], cv))
    if cap0: capf(rings[0], sections[0][0])
    if cap1: capf(rings[-1], sections[-1][0])
    ob = BK.mk(bm, 'loft')
    BK.fix_normals(ob)
    for f in ob.data.polygons: f.use_smooth = True
    return ob

def tube(y0, y1, r0, r1, seg=14, n=4, zf=1.0, zb=1.0, bulge=0.0, ox=0.0, oz=0.0, p=1.0, caps=True):
    """a limb sleeve from y0 down to y1 with radii r0 -> r1 (front/back depth factors, a mid bulge)."""
    secs = []
    for k in range(n + 1):
        t = k / n; r = r0 + (r1 - r0) * t + bulge * math.sin(t * PI)
        secs.append((y0 + (y1 - y0) * t, r, r * zf, r * zb, ox, oz))
    return loft(secs, seg, p, caps, caps)

def ball(c, r, seg=12, rings=8): return sph(c, r, seg=seg, rings=rings)

def part(name, pieces):
    """pieces: [(slot, object[, tris])]; drops empty pieces."""
    return BK.part(name, [it for it in pieces if it and it[1] is not None])

# ---------------------------------------------------------------- skeleton (matches shadow/actors.js BONES)
UA, LA, TH, SH = .28, .26, .45, .45
CHEST_SH = (.19, .22)          # shoulder pivot in the chest bone
NECK_Y = .28                   # neck bone above chest

# ---------------------------------------------------------------- torsos
def jacket_chest(sc=1.0, bust=0.0, w=1.0, belly=0.0):
    """chest-bone shell from just under the ribs to the collar: square shoulders, a built-in front for lapels."""
    S = [(-.03, .158 * w + belly * .5, .108 + belly, .098), (.04, .166 * w + belly * .3, .118 + bust * .5 + belly * .6, .1), (.11, .176 * w, .124 + bust, .1),
         (.17, .19 * w, .118 + bust * .6, .098), (.21, .2 * w * sc, .102, .09), (.24, .19 * w * sc, .088, .08), (.262, .16 * w, .076, .07), (.28, .11 * w, .066, .062), (.296, .07, .058, .054), (.305, .062, .052, .05)]
    return loft(S, 24, .72)

def collar(r=.058, h=.05, y=.27, z0=.0):
    o = lathe([(r, y), (r + .006, y + h * .5), (r + .004, y + h), (r - .004, y + h), (r - .004, y)], seg=16, loop=True)
    return o

def lapels(zf, shawl=False, col_y=.27, low=.02, w=.07):
    """two lapel fins lying on the jacket front (zf(y) = front surface depth at y)."""
    out = []
    for s in (1, -1):
        if shawl:
            pts = [(s * .045, col_y + .01), (s * .075, col_y - .02), (s * .095, .17), (s * .085, .09), (s * .03, low), (s * .012, low + .02), (s * .03, .12), (s * .042, .2)]
        else:   # peak lapel: notch and a peak pointing up-out
            pts = [(s * .045, col_y + .012), (s * .07, col_y - .01), (s * .08, .215), (s * .118, .235), (s * .1, .17), (s * .085, .1), (s * .03, low), (s * .012, low + .02), (s * .03, .12), (s * .042, .2)]
        P = [(x, y, zf(y, x) + .003) for x, y in pts]
        out.append(fin(P, .006))
    return out

def front_z(ob):
    t = K.bvh_of(ob)
    def f(y, x=0.0):
        hit = t.ray_cast(BK.B((x, y, 1)), BK.B((0, 0, -1)) - BK.B((0, 0, 0)))
        return BK.A(hit[0]).z if hit[0] is not None else .1
    return f

def buttons(zf, ys, x=0.0, r=.008, slot=DARK):
    return (slot, joinall([ball((x, y, zf(y, x) + .002), (r, r, r * .5), 8, 5) for y in ys]))

def bowtie(z, y=.282):
    pts = lambda s: [(0, .006), (s * .045, .02), (s * .05, -.02), (0, -.006)]
    a = BK.prism([(x, y_) for x, y_ in pts(1)][::1], .018, (0, y, z))
    b = BK.prism([(x, y_) for x, y_ in pts(-1)][::-1], .018, (0, y, z))
    k = ball((0, y, z + .006), (.011, .012, .009), 8, 6)
    return joinall([a, b, k])

def neck_part(name, collar_slot=SHIRT, r=.05):
    n = tube(.1, -.03, r * .92, r, 12, 2)
    pieces = [(SKIN, n)]
    if collar_slot is not None:
        pieces.append((collar_slot, lathe([(r + .004, -.035), (r + .012, -.03), (r + .01, .02), (r + .002, .025)], seg=14, loop=True)))
    part(name, pieces)

def tux():
    ch = jacket_chest()
    zf = front_z(ch)
    lp = lapels(zf)
    shirt = fin([(0, .29, zf(.29) - .01), (.045, .275, zf(.275) + .001), (.03, .14, zf(.14) + .001), (0, .02, zf(.02) + .001), (-.03, .14, zf(.14) + .001), (-.045, .275, zf(.275) + .001)], .004)
    bt = bowtie(zf(.282) + .008)
    studs = buttons(lambda y, x=0: zf(y) + .004, (.2, .15, .1), r=.005, slot=DARK)
    pocket = BK.prism([(-.022, .0), (.022, .0), (.022, .006), (-.022, .006)], .006, (.105, .2, zf(.2, .105) + .002), rot=(0, .25, 0))
    psq = fin([(.088, .205, zf(.2, .1) + .004), (.1, .228, zf(.21, .1) + .004), (.11, .214, zf(.21, .11) + .004), (.12, .226, zf(.21, .12) + .004), (.123, .205, zf(.2, .12) + .004)], .006)
    part('tuxChest', [(MAIN, ch, 520), (TRIM, lp[0]), (TRIM, lp[1]), (SHIRT, shirt), (TRIM, bt), studs, (MAIN, pocket), (WHITE, psq), (SHIRT, collar(.056, .03, .262))])
    # waist: the jacket closes over one button; satin cummerbund peeks through the opening
    wa = loft([(-.03, .152, .104, .1), (.06, .148, .104, .098), (.16, .154, .106, .096), (.25, .15, .1, .09)], 22, .74)
    zw = front_z(wa)
    gap = fin([(0, .245, zw(.245) + .002), (.03, .1, zw(.1) + .002), (.04, -.03, zw(-.03) + .002), (-.04, -.03, zw(-.03) + .002), (-.03, .1, zw(.1) + .002)], .004)
    cmb = fin([(.036, .05, zw(.05) + .003), (.04, -.03, zw(-.03) + .003), (-.04, -.03, zw(-.03) + .003), (-.036, .05, zw(.05) + .003)], .004)
    part('tuxSpine', [(MAIN, wa, 260), (SHIRT, gap), (TRIM, cmb), buttons(lambda y, x=0: zw(y) + .004, (.06,), r=.009, slot=TRIM)])
    hips_part('tux', skirt=True)

def hips_part(id_, skirt=True, apron=False, belt=False, w=1.0, belly=0.0):
    tr = loft([(.1, .15 * w, .1 + belly, .1), (.02, .16 * w, .1 + belly * .6, .11), (-.05, .17 * w, .095, .115), (-.1, .165 * w, .085, .105), (-.135, .13, .07, .08)], 22, .78)
    pieces = [(SECOND, tr, 240)]
    if skirt:
        sk = loft([(.09, .165 * w, .114 + belly, .108), (.0, .174 * w, .114 + belly * .6, .12), (-.08, .177 * w, .11, .124), (-.125, .178 * w, .108, .125)], 22, .76, cap0=True, cap1=False)
        # open front: cut a narrow V so the trousers show between the fronts
        cut(sk, (0, -.14, .2), (0, -.55, .83), fill=False)
        pieces.append((MAIN, sk, 220))
    if belt:
        pieces.append((SHOE, lathe([(.162 * w, .07), (.168 * w, .075), (.168 * w, .105), (.162 * w, .11)], seg=22, s=(1, 1, .68), loop=True)))
        pieces.append((METAL, box((0, .09, .11 + belly), (.04, .03, .01), .002)))
    part(id_ + 'Hips', pieces)

def dbl():
    """the host: double-breasted shawl-collar jacket, broader and fuller."""
    ch = jacket_chest(w=1.06, belly=.018)
    zf = front_z(ch)
    lp = lapels(zf, shawl=True, low=.03)
    shirt = fin([(0, .29, zf(.29) - .01), (.04, .275, zf(.275) + .001), (.022, .2, zf(.2) + .001), (0, .15, zf(.15) + .001), (-.022, .2, zf(.2) + .001), (-.04, .275, zf(.275) + .001)], .004)
    bt = bowtie(zf(.282) + .008)
    pin = ball((.075, .17, zf(.17, .075) + .009), (.012, .012, .006), 8, 6)
    psq = fin([(.088, .205, zf(.2, .1) + .004), (.098, .232, zf(.21, .1) + .004), (.108, .216, zf(.21, .11) + .004), (.12, .232, zf(.21, .12) + .004), (.123, .205, zf(.2, .12) + .004)], .007)
    bts = buttons(zf, (.07, .01), x=.05, r=.009, slot=METAL)
    bts2 = buttons(zf, (.07, .01), x=-.05, r=.009, slot=METAL)
    part('dblChest', [(MAIN, ch, 520), (TRIM, lp[0]), (TRIM, lp[1]), (SHIRT, shirt), (DARK, bt), (TRIM, pin), (TRIM, psq), bts, bts2, (SHIRT, collar(.058, .03, .262))])
    wa = loft([(-.03, .17, .13, .1), (.06, .168, .132, .098), (.16, .168, .126, .096), (.25, .164, .118, .09)], 22, .74)
    zw = front_z(wa)
    bt3 = buttons(zw, (.08,), x=.05, r=.009, slot=METAL); bt4 = buttons(zw, (.08,), x=-.05, r=.009, slot=METAL)
    edge = fin([(-.02, .25, zw(.25) + .002), (.07, -.03, zw(-.03, .07) + .002), (.064, -.03, zw(-.03, .064) + .002), (-.026, .25, zw(.25) + .002)], .004)
    part('dblSpine', [(MAIN, wa, 260), bt3, bt4, (DARK, edge)])
    hips_part('dbl', skirt=True, w=1.05, belly=.02)

def chef():
    ch = jacket_chest(w=1.02)
    zf = front_z(ch)
    flap = fin([(-.02, .27, zf(.27) + .002), (.11, .24, zf(.24, .1) + .002), (.12, .0, zf(.0, .1) + .002), (-.02, -.03, zf(-.03) + .002)], .006)
    col = lathe([(.06, .255), (.066, .26), (.066, .305), (.06, .31), (.056, .3)], seg=16, loop=True)
    bl = joinall([ball((x, y, zf(y, x) + .008), (.009, .009, .006), 8, 5) for x in (.09, -.01) for y in (.2, .12, .04)])
    kerch = joinall([torus((0, .29, .0), .066, .011, rot=(-.15, 0, 0), seg=16, rseg=5), ball((0, .265, .07), (.02, .022, .014), 8, 6)])
    part('chefChest', [(MAIN, ch, 520), (MAIN, flap), (MAIN, col), (WHITE, bl), (TRIM, kerch)])
    wa = loft([(-.03, .156, .108, .1), (.06, .152, .108, .098), (.16, .156, .11, .096), (.25, .152, .102, .09)], 22, .74)
    zw = front_z(wa)
    bl2 = joinall([ball((x, y, zw(y, x) + .008), (.009, .009, .006), 8, 5) for x in (.09, -.01) for y in (.2, .1)])
    flap2 = fin([(-.02, .26, zw(.26) + .002), (.11, .26, zw(.26, .1) + .002), (.11, -.03, zw(-.03, .1) + .002), (-.02, -.03, zw(-.03) + .002)], .006)
    apr = fin([(-.13, .05, zw(.05) + .012), (.13, .05, zw(.05) + .012), (.13, -.02, zw(-.02) + .012), (-.13, -.02, zw(-.02) + .012)], .006)
    part('chefSpine', [(MAIN, wa, 260), (MAIN, flap2), (WHITE, bl2), (SHIRT, apr)])
    tr = loft([(.1, .15, .1, .1), (.02, .16, .1, .11), (-.05, .17, .095, .115), (-.1, .165, .085, .105), (-.135, .13, .07, .08)], 22, .78)
    coat = loft([(.09, .166, .112, .108), (0, .178, .114, .122), (-.08, .186, .114, .128), (-.12, .19, .112, .13)], 22, .76, cap0=True, cap1=False)
    # long apron to the knees, tied at the back
    def apz(y): return .118 + max(0, -y) * .06
    apron = fin([(-.15, .06, apz(.06)), (.15, .06, apz(.06)), (.17, -.25, apz(-.25)), (.17, -.55, apz(-.55)), (-.17, -.55, apz(-.55)), (-.17, -.25, apz(-.25))], .008, sub=2)
    deform(apron, lambda p: Vector((p.x, p.y, p.z + .02 * math.cos(p.x * 40) * max(0, -p.y) * 2)))
    tie = joinall([torus((0, .05, 0), .175, .006, s=(1, 1, .7), seg=20, rseg=4), ball((0, .04, -.125), (.03, .02, .012), 8, 6)])
    part('chefHips', [(SECOND, tr, 240), (MAIN, coat, 200), (SHIRT, apron), (SHIRT, tie)])

def tac():
    """security: a compression shirt under a plate carrier, pouches, radio; battle belt, holster, cargo trousers."""
    ch = jacket_chest(w=1.04)
    zf = front_z(ch)
    plate = loft([(-.03, .17, .15, .135), (.06, .175, .155, .14), (.16, .182, .155, .14), (.22, .17, .14, .13), (.24, .14, .13, .12)], 20, .6)
    cut(plate, (0, .25, 0), (0, 1, 0), fill=True)
    straps = joinall([box((s * .085, .25, z), (.045, .07, .012), .003, rot=(0, 0, s * .1)) for s in (1, -1) for z in (.098, -.082)])
    pz = .158
    mags = joinall([box((x, .0, pz + .025), (.05, .085, .04), .006) for x in (-.11, -.055, 0, .055, .11)])
    flaps = joinall([box((x, .045, pz + .046), (.052, .02, .006), .002) for x in (-.11, -.055, 0, .055, .11)])
    radio = joinall([box((.12, .14, pz + .02), (.04, .08, .03), .005), cyl((.135, .18, pz + .02), (.135, .27, pz + .02), .004, .003, 5)])
    cable = skin([([(.12, .19, pz + .01), (.08, .24, .13), (.06, .29, .08)], [.005, .005, .005], None)], sub=1)
    patch = box((-.08, .14, pz + .003), (.07, .035, .004), .001)
    shirt_col = lathe([(.058, .26), (.064, .265), (.064, .3), (.058, .305)], seg=16, loop=True)
    part('tacChest', [(MAIN, ch, 420), (TRIM, plate, 300), (TRIM, straps), (DARK, mags, 260), (TRIM, flaps), (DARK, radio), (DARK, cable, 60), (METAL, patch), (MAIN, shirt_col)])
    wa = loft([(-.03, .152, .108, .1), (.06, .15, .106, .098), (.16, .156, .108, .096), (.25, .152, .102, .09)], 22, .74)
    cumb = loft([(-.02, .17, .13, .125), (.06, .172, .135, .128), (.14, .176, .14, .13)], 20, .62)
    side = both(lambda: box((.17, .05, .02), (.04, .08, .09), .008))
    part('tacSpine', [(MAIN, wa, 240), (TRIM, cumb, 200), (DARK, side[0]), (DARK, side[1])])
    tr = loft([(.1, .155, .104, .102), (.02, .165, .104, .112), (-.05, .175, .1, .118), (-.1, .17, .09, .108), (-.135, .135, .072, .082)], 22, .78)
    belt = lathe([(.172, .05), (.182, .055), (.182, .1), (.172, .105)], seg=22, s=(1, 1, .66), loop=True)
    buckle = box((0, .078, .125), (.05, .04, .012), .003)
    hol = joinall([box((-.19, -.02, .01), (.03, .14, .07), .01), box((-.19, .055, .025), (.035, .04, .06), .006)])
    pouch = box((.19, .02, -.03), (.035, .07, .07), .008)
    dump = box((0, .0, -.13), (.12, .09, .04), .01)
    part('tacHips', [(SECOND, tr, 240), (SHOE, belt), (METAL, buckle), (DARK, hol), (DARK, pouch), (TRIM, dump)])

def gown():
    """fitted bodice with bare shoulders; a flowing skirt with folds and a train (hips bone)."""
    bod = loft([(-.03, .135, .095, .09), (.05, .14, .105, .09), (.12, .15, .125, .09), (.17, .155, .12, .088), (.2, .15, .1, .085)], 22, .8)
    neckl = loft([(.19, .145, .085, .08), (.23, .175, .08, .075), (.26, .16, .07, .068), (.285, .11, .06, .055), (.305, .06, .05, .048)], 22, .8)
    zf = front_z(bod)
    edge = loft([(.185, .157, .122, .09), (.205, .153, .104, .087)], 22, .8, cap0=False, cap1=False)
    lace = joinall([torus((0, .29, .02), .062, .004, rot=(.35, 0, 0), seg=18, rseg=4)] + [ball((math.sin(a) * .07, .265 - math.cos(a) * .03, .06 + math.cos(a) * .02), .006, 6, 4) for a in (-.8, -.4, 0, .4, .8)])
    part('gownChest', [(MAIN, bod, 360), (SKIN, neckl, 300), (MAIN, edge), (METAL, lace)])
    wa = loft([(-.03, .125, .085, .085), (.08, .118, .082, .08), (.16, .126, .09, .082), (.25, .135, .098, .088)], 22, .8)
    sash = loft([(-.0, .128, .088, .088), (.05, .124, .086, .085)], 22, .8, cap0=False, cap1=False)
    part('gownSpine', [(MAIN, wa, 220), (TRIM, sash)])
    def folds(p):
        a = math.atan2(p.z, p.x); d = max(0, -p.y - .1)
        k = 1 + .07 * math.sin(a * 9) * min(1, d / .4)
        z = p.z * k - (d ** 2 * .22 if p.z < 0 else 0)          # train sweeps back
        return (p.x * k, p.y, z)
    sk = lathe([(.0, .11), (.13, .11), (.155, .04), (.175, -.08), (.2, -.25), (.24, -.45), (.29, -.65), (.33, -.82), (.35, -.92), (.3, -.935), (0, -.935)], seg=28, s=(1, 1, .88), bend=folds)
    part('gownHips', [(MAIN, sk, 900)])

def under():
    tee = jacket_chest(w=.94)
    part('underChest', [(SHIRT, tee, 360), (SHIRT, collar(.055, .012, .275))])
    wa = loft([(-.03, .148, .1, .096), (.06, .144, .1, .095), (.16, .148, .102, .094), (.25, .146, .098, .088)], 22, .74)
    part('underSpine', [(SHIRT, wa, 200)])
    bx = loft([(.1, .15, .1, .1), (.02, .158, .1, .11), (-.05, .168, .095, .115), (-.1, .16, .085, .105)], 22, .78)
    part('underHips', [(SECOND, bx, 200), (SHIRT, lathe([(.15, .085), (.156, .09), (.156, .11), (.15, .115)], seg=22, s=(1, 1, .68), loop=True))])

# ---------------------------------------------------------------- limbs (left side; the game mirrors)
def arms():
    # sleeve: upper with a shoulder cap, forearm with shirt cuff and cufflink
    up = fuse([ball((0, -.03, 0), (.064, .05, .066), 14, 10), tube(-.02, -.27, .062, .054, 14, 4, 1.05, 1.0)], .008, 3, 260)
    part('sleeveU', [(MAIN, up)])
    fo = tube(.02, -.215, .054, .046, 14, 4, 1.0, 1.0, .004)
    cuff = tube(-.2, -.232, .044, .042, 14, 1)
    link = ball((-.02, -.218, .035), (.006, .006, .004), 6, 4)
    wrist = tube(-.225, -.262, .034, .03, 10, 1)
    part('sleeveF', [(MAIN, fo, 200), (SHIRT, cuff), (METAL, link), (SKIN, wrist)])
    # chef: rolled-up sleeve over a bare forearm
    fo2 = tube(.02, -.08, .055, .052, 14, 2)
    roll = tube(-.06, -.1, .058, .056, 14, 1)
    fa = tube(-.08, -.262, .045, .031, 12, 3, 1.0, 1.0, .004)
    part('rolledF', [(MAIN, fo2), (MAIN, roll), (SKIN, fa)])
    # tactical: shirt sleeve with a flag patch, forearm into a glove
    up3 = fuse([ball((0, -.03, 0), (.068, .052, .07), 14, 10), tube(-.02, -.27, .066, .056, 14, 4)], .008, 3, 260)
    patch = box((.066, -.07, 0), (.006, .045, .06), .002)
    part('tacU', [(MAIN, up3), (TRIM, patch)])
    fo3 = tube(.02, -.2, .056, .048, 14, 3, 1.0, 1.0, .004)
    gl = tube(-.19, -.262, .046, .036, 12, 2)
    watch = tube(-.205, -.225, .05, .049, 12, 1)
    part('tacF', [(MAIN, fo3), (DARK, gl), (DARK, watch)])
    # bare arms (gown, undershirt): shoulder, upper arm, forearm
    bu = fuse([ball((0, -.03, 0), (.056, .046, .058), 12, 8), tube(-.02, -.27, .05, .04, 12, 4, 1.0, 1.0, .004)], .008, 3, 220)
    part('bareU', [(SKIN, bu)])
    bf = tube(.02, -.262, .04, .028, 12, 4, 1.0, 1.0, .004)
    bang = torus((0, -.22, 0), .033, .005, seg=14, rseg=4)
    part('bareF', [(SKIN, bf, 160), (METAL, bang)])
    # undershirt: short sleeve over the bare arm
    su = fuse([ball((0, -.03, 0), (.064, .05, .066), 14, 10), tube(-.02, -.1, .062, .06, 14, 2)], .008, 3, 200)
    ua = tube(-.08, -.27, .05, .04, 12, 3)
    part('teeU', [(SHIRT, su), (SKIN, ua)])

def hand(name, k=1.0, slot=SKIN, nails=False):
    """relaxed hand hanging from the wrist: palm toward the body (-x), fingers loosely curled, thumb forward."""
    s = k
    obs = [sph((0, -.05 * s, .0), (.018 * s, .048 * s, .042 * s)),                          # palm
           sph((-.004 * s, -.098 * s, .004 * s), (.016 * s, .03 * s, .038 * s)),             # fingers block
           sph((-.012 * s, -.118 * s, .0), (.012 * s, .016 * s, .032 * s)),                  # fingertips curling in
           sph((-.014 * s, -.04 * s, .038 * s), (.012 * s, .03 * s, .013 * s), rot=(-.5, 0, .3)),   # thumb
           sph((-.016 * s, -.062 * s, .046 * s), (.01 * s, .018 * s, .01 * s), rot=(-.3, 0, 0))]
    h = fuse(obs, .0045 * s, 3, 260)
    # finger grooves: shallow ridges across the fingers block
    pieces = [(slot, h)]
    part(name, pieces)

def legs():
    # trousers: thigh and shin, a satin side stripe (tux) as its own pieces
    th = tube(.04, -.45, .088, .064, 16, 5, 1.08, 1.0, .006)
    part('trouserT', [(SECOND, th, 220)])
    part('trouserTs', [(SECOND, tube(.04, -.45, .088, .064, 16, 5, 1.08, 1.0, .006), 220), (TRIM, box((.09, -.2, 0), (.006, .5, .016), .002, rot=(0, 0, .055)))])
    sh = tube(.03, -.41, .064, .06, 16, 4, 1.0, 1.0, .0)
    part('trouserS', [(SECOND, sh, 180)])
    part('trouserSs', [(SECOND, tube(.03, -.41, .064, .06, 16, 4), 180), (TRIM, box((.063, -.19, 0), (.006, .44, .016), .002))])
    # cargo trousers with a thigh pocket and knee pad
    th2 = tube(.04, -.45, .094, .07, 16, 5, 1.08, 1.0, .008)
    pk = box((.085, -.24, .01), (.03, .11, .085), .01)
    part('cargoT', [(SECOND, th2, 220), (SECOND, pk)])
    sh2 = tube(.03, -.36, .07, .064, 16, 4)
    pad = fuse([sph((0, -.02, .058), (.05, .06, .03))], .006, 2, 80)
    part('cargoS', [(SECOND, sh2, 170), (DARK, pad)])
    # bare legs (boxers / under the gown) and the boxer cuff
    part('bareT', [(SKIN, tube(.04, -.45, .078, .052, 14, 4, 1.05, 1.0, .004), 180), (SECOND, tube(.04, -.14, .09, .086, 16, 2))])
    part('bareS', [(SKIN, tube(.03, -.43, .055, .036, 14, 4, 1.0, 1.0, .01), 160), (SHIRT, tube(-.36, -.43, .04, .038, 12, 1))])
    # apron-covered thigh for the chef reuses trouserT

def shoes():
    # oxford: toe cap, laced vamp, heel; sole in DARK. The ankle bone sits .05 above the floor.
    F = -.05
    obs = [sph((0, F + .045, .0), (.042, .04, .055)), sph((0, F + .035, .07), (.045, .032, .07)), sph((0, F + .03, .125), (.04, .026, .04))]
    sh = fuse(obs, .005, 3, 260)
    deform(sh, lambda p: Vector((p.x, max(p.y, F + .012), p.z)))
    sole = box((0, F + .007, .05), (.088, .014, .25), .004)
    lace = joinall([box((0, F + .065 - i * .008, .035 + i * .018), (.03, .004, .006), .001) for i in range(3)])
    part('shoeOx', [(SHOE, sh), (DARK, sole), (DARK, lace)])
    # pump with a heel for gowns
    obs = [sph((0, F + .05, -.01), (.034, .03, .04)), sph((0, F + .03, .06), (.036, .022, .065)), sph((0, F + .018, .11), (.03, .016, .04))]
    pm = fuse(obs, .005, 3, 200)
    deform(pm, lambda p: Vector((p.x, max(p.y, F + .006 + max(0, .05 - p.z) * .4 * (1 if p.z < .06 else 0)), p.z)))
    heel = cyl((0, F + .045, -.03), (0, F, -.035), .012, .006, 8)
    part('shoePump', [(SHOE, pm), (SHOE, heel)])
    # tactical boot: high shaft, lugged sole
    obs = [cyl((0, .09, -.005), (0, F + .05, 0), .05, .052, 14), sph((0, F + .045, .0), (.05, .046, .06)), sph((0, F + .038, .075), (.05, .036, .075)), sph((0, F + .035, .13), (.044, .03, .042))]
    bt = fuse(obs, .006, 3, 300)
    deform(bt, lambda p: Vector((p.x, max(p.y, F + .016), p.z)))
    sole = box((0, F + .01, .05), (.1, .02, .26), .006)
    lace = joinall([box((0, .05 - i * .028, .05 - max(0, 1 - i) * .0 + (0.0 if i < 3 else .018 * (i - 2))), (.04, .005, .008), .001) for i in range(5)])
    part('bootTac', [(SHOE, bt), (DARK, sole), (DARK, lace)])
    # bare foot in a sock (undressed)
    obs = [sph((0, F + .04, .0), (.038, .036, .05)), sph((0, F + .03, .07), (.04, .026, .065))]
    so = fuse(obs, .005, 3, 160)
    deform(so, lambda p: Vector((p.x, max(p.y, F + .004), p.z)))
    part('sock', [(SHIRT, so)])

# ---------------------------------------------------------------- heads (head bone at the top of the neck)
def face(fem=False):
    k = .94 if fem else 1.0
    obs = [sph((0, .105, -.008), (.083 * k, .098, .1)),                       # cranium
           sph((0, .062, .03), (.066 * k, .082, .074)),                       # face mass
           sph((0, .028, .028), (.06 * k * (.9 if fem else 1), .044, .066)),   # jaw
           sph((0, .004, .068), (.026 * k, .022, .024)),                      # chin
           sph((0, .118, .079), (.058 * k, .016, .024)),                      # brow ridge
           sph((0, .084, .098), (.0105, .026, .016), rot=(.28, 0, 0)),        # nose bridge
           sph((0, .066, .103), (.014, .013, .014)),                          # nose tip
           sph((0, .046, .089), (.022, .012, .014))]                          # lips mass
    for s in (1, -1):
        obs.append(sph((s * .046 * k, .074, .064), (.026, .02, .024)))       # cheekbones
        obs.append(sph((s * .012, .064, .096), (.009, .008, .009)))          # nostril wings
        obs.append(sph((s * .085 * k, .09, -.006), (.011, .028, .019), rot=(0, 0, -s * .12)))   # ears
    h = fuse(obs, .0045, 4, 820)
    # eye sockets: push the surface in around the eyes so the eyeballs sit in shadow
    def sock(p):
        for s in (1, -1):
            dx, dy = p.x - s * .032 * k, p.y - .1
            d = math.hypot(dx / 1.3, dy)
            if p.z > .05 and d < .02: p = Vector((p.x, p.y, p.z - (.02 - d) * .45))
        return p
    deform(h, sock)
    eyes = []
    for s in (1, -1):
        ez = .078
        eyes.append((WHITE, ball((s * .032 * k, .1, ez), (.0125, .0115, .0115), 10, 6)))
        eyes.append((DARK, ball((s * .032 * k, .1, ez + .0095), (.0062, .0062, .0035), 8, 5)))
        lid = fuse([sph((s * .032 * k, .1075, ez + .003), (.0145, .0055, .012))], .0025, 1, 60)
        eyes.append((SKIN, lid))
        brow = skin([([(s * .016, .118, .093), (s * .034 * k, .1215, .092), (s * .05 * k, .118, .084)], [(.004, .0025), (.0042, .0024), (.0025, .0016)], None)], sub=1)
        eyes.append((HAIR, brow))
    lips = [(LIP, fuse([sph((0, .049, .097), (.018 if fem else .017, .0055 if fem else .004, .007)), sph((0, .041, .095), (.016, .006 if fem else .0045, .007))], .0025, 1, 100))]
    return h, eyes + lips

def hair_cap(front=.13, back=.02, k=1.03, thick=1.0, top=0.0, fem=False):
    """a scalp shell trimmed at a hairline: front height at the brow, lower at the nape."""
    kx = .94 if fem else 1.0
    c = sph((0, .108 + top * .3, -.01), (.088 * kx * k * thick, (.104 + top) * k, .106 * k * thick), seg=24, rings=16)
    cut(c, (0, front, .05), (0, -.45, .9), fill=False)            # forehead hairline
    cut(c, (0, back, -.05), (0, -1, -.1), fill=False)              # nape
    for s in (1, -1): cut(c, (s * .07, .07, .03), (s * .55, -.65, .4), fill=False)   # in front of the ears
    so = c.modifiers.new('so', 'SOLIDIFY'); so.thickness = .006; so.offset = 1
    BK.apply_mods(c)
    for f in c.data.polygons: f.use_smooth = True
    return c

def beard(full=True):
    b = sph((0, .045, .022), (.072, .062, .08), seg=24, rings=14)
    cut(b, (0, .04, .09), (0, 1, .35), fill=False)              # jaw line under the mouth
    cut(b, (0, 0, -.01), (0, 0, -1), fill=False)              # behind the jaw
    so = b.modifiers.new('so', 'SOLIDIFY'); so.thickness = .007; so.offset = 1
    BK.apply_mods(b)
    for f in b.data.polygons: f.use_smooth = True
    mous = skin([([(-.024, .053, .099), (0, .056, .104), (.024, .053, .099)], [(.007, .004), (.008, .004), (.007, .004)], None)], sub=1)
    return [(HAIR, b, 260), (HAIR, mous)]

def heads():
    def head(name, fem, extra):
        h, feats = face(fem)
        part(name, [(SKIN, h)] + feats + extra)
    # slick: swept back, glossy, a side part
    hs = hair_cap(.128, .03, 1.03)
    qu = fuse([sph((0, .19, .02), (.07, .03, .07)), sph((0, .18, -.04), (.075, .04, .075))], .006, 2, 120)
    head('headSlick', False, [(HAIR, hs, 400), (HAIR, qu)])
    # crop: short all round
    head('headCrop', False, [(HAIR, hair_cap(.135, .05, 1.015), 360)])
    # wavy silver hair and a trimmed beard (the host)
    hw = hair_cap(.13, .02, 1.05, thick=1.04)
    waves = fuse([sph((s * .06, .17, .02 - i * .04), (.035, .03, .03)) for s in (1, -1) for i in range(3)] + [sph((0, .195, .01), (.05, .03, .06))], .006, 2, 200)
    head('headWavy', False, [(HAIR, hw, 400), (HAIR, waves)] + beard())
    # bald with a full beard
    head('headBald', False, [(HAIR, hair_cap(.06, .04, 1.01), 200)] + beard())
    # updo: a bun on the crown
    hu = hair_cap(.13, .03, 1.04, fem=True)
    bun = fuse([sph((0, .19, -.07), (.04, .036, .04)), sph((0, .16, -.1), (.032, .028, .03))], .005, 2, 160)
    head('headUpdo', True, [(HAIR, hu, 400), (HAIR, bun)])
    # bob: chin-length with a fringe
    hb = hair_cap(.14, .0, 1.08, thick=1.1, fem=True)
    curt = fuse([sph((s * .078, .05, -.01), (.026, .06, .07)) for s in (1, -1)] + [sph((0, .06, -.07), (.075, .07, .04))], .006, 3, 300)
    fringe = fuse([sph((0, .145, .08), (.06, .02, .02))], .005, 2, 80)
    head('headBob', True, [(HAIR, hb, 420), (HAIR, curt), (HAIR, fringe)])
    # long: past the shoulders at the back
    hl = hair_cap(.135, -.02, 1.06, thick=1.06, fem=True)
    back = fuse([sph((0, -.0, -.075), (.08, .11, .04)), sph((0, -.08, -.07), (.075, .07, .03))] + [sph((s * .075, .04, -.03), (.022, .07, .05)) for s in (1, -1)], .006, 3, 300)
    head('headLong', True, [(HAIR, hl, 420), (HAIR, back)])
    # chef: crop under a tall pleated toque
    tq = lathe([(.0, .23), (.09, .23), (.1, .25), (.105, .3), (.1, .36), (.07, .375), (0, .378)], seg=20,
               bend=lambda p: (p.x * (1 + .05 * math.cos(math.atan2(p.z, p.x) * 10) * (1 if p.y > .25 else 0)), p.y, p.z * (1 + .05 * math.cos(math.atan2(p.z, p.x) * 10) * (1 if p.y > .25 else 0))))
    band = lathe([(.092, .155), (.095, .16), (.095, .235), (.09, .24)], seg=20, loop=True)
    deform(band, lambda p: Vector((p.x, p.y - p.z * .12, p.z)))
    head('headToque', False, [(HAIR, hair_cap(.135, .05, 1.015), 300), (SHIRT, tq, 260), (SHIRT, band)])
    # security: crop, a ball cap and a headset with a boom mic
    cp = sph((0, .118, -.004), (.092, .088, .104), seg=24, rings=14)
    cut(cp, (0, .1, 0), (0, -1, -.25), fill=True)
    bill = fin([(-.07, .135, .07), (.07, .135, .07), (.06, .12, .155), (0, .117, .17), (-.06, .12, .155)], .006)
    hs2 = joinall([torus((0, .1, 0), .093, .006, rot=(0, 0, PI / 2), s=(1, 1.05, .9), seg=18, rseg=4), cyl((.09, .09, 0), (.1, .09, 0), .026, .024, 12), cyl((-.09, .09, 0), (-.1, .09, 0), .026, .024, 12)])
    cut(hs2, (0, .07, 0), (0, -1, 0), fill=False)
    mic = skin([([(.1, .085, .01), (.09, .055, .07), (.04, .045, .1)], [.004, .004, .004], None)], sub=1)
    hc = hair_cap(.135, .05, 1.012)
    cut(hc, (0, .125, 0), (0, 1, 0), fill=False)                   # no scalp poking through the crown
    head('headCap', False, [(HAIR, hc, 300), (MAIN, cp, 240), (MAIN, bill), (DARK, hs2, 160), (DARK, mic), (DARK, ball((.035, .045, .1), .007, 8, 5))])

def necks():
    neck_part('neckM', SHIRT, .05)
    neck_part('neckBare', None, .044)
    neck_part('neckTac', MAIN, .052)

# ---------------------------------------------------------------- preview line-up (workbench, rest pose)
BONEPOS = {'hips': (0, .95, 0), 'spine': (0, 1.03, 0), 'chest': (0, 1.25, 0), 'neck': (0, 1.53, 0), 'head': (0, 1.6, 0),
           'armL': (.19, 1.47, 0), 'foreL': (.19, 1.19, 0), 'handL': (.19, .93, 0), 'thighL': (.1, .95, 0), 'shinL': (.1, .5, 0), 'footL': (.1, .05, 0)}
OUTFITS = {
    'tux': dict(chest='tuxChest', spine='tuxSpine', hips='tuxHips', neck='neckM', head='headSlick', armU='sleeveU', armF='sleeveF', hand='handM', thigh='trouserTs', shin='trouserSs', foot='shoeOx'),
    'host': dict(chest='dblChest', spine='dblSpine', hips='dblHips', neck='neckM', head='headWavy', armU='sleeveU', armF='sleeveF', hand='handM', thigh='trouserT', shin='trouserS', foot='shoeOx'),
    'chef': dict(chest='chefChest', spine='chefSpine', hips='chefHips', neck='neckM', head='headToque', armU='sleeveU', armF='rolledF', hand='handM', thigh='trouserT', shin='trouserS', foot='shoeOx'),
    'tac': dict(chest='tacChest', spine='tacSpine', hips='tacHips', neck='neckTac', head='headCap', armU='tacU', armF='tacF', hand='handG', thigh='cargoT', shin='cargoS', foot='bootTac'),
    'gown': dict(chest='gownChest', spine='gownSpine', hips='gownHips', neck='neckBare', head='headUpdo', armU='bareU', armF='bareF', hand='handF'),
    'under': dict(chest='underChest', spine='underSpine', hips='underHips', neck='neckBare', head='headBald', armU='teeU', armF='bareF', hand='handM', thigh='bareT', shin='bareS', foot='sock'),
}
PALETTE = [(.08, .08, .1), (.06, .06, .07), (.93, .92, .9), (.85, .62, .48), (.15, .1, .07), (.05, .05, .06), (.05, .04, .04), (.85, .7, .3), (.04, .04, .05), (.97, .97, .95), (.6, .3, .3)]

def preview(path):
    import random
    scn = bpy.context.scene
    obs = []
    for k, (oid, fit) in enumerate(OUTFITS.items()):
        ox = (k - len(OUTFITS) / 2) * .8
        slots = [('hips', 'hips'), ('spine', 'spine'), ('chest', 'chest'), ('neck', 'neck'), ('head', 'head'), ('armU', 'armL'), ('armF', 'foreL'), ('hand', 'handL'), ('thigh', 'thighL'), ('shin', 'shinL'), ('foot', 'footL')]
        for key, bone in slots:
            nm = fit.get(key)
            if not nm: continue
            for mirror in ((False, True) if bone.endswith('L') else (False,)):
                src = PARTS[nm][0]
                o = K.copy_obj(src, nm + oid)
                bp = BONEPOS[bone]
                x = -bp[0] if mirror else bp[0]
                if mirror:
                    for v in o.data.vertices: v.co.x = -v.co.x
                o.location = BK.B((ox + x, bp[1], bp[2]))
                me = o.data
                col = me.color_attributes.new('pv', 'FLOAT_COLOR', 'POINT')
                sl = me.attributes['slot'].data
                ao = me.color_attributes['ao'].data if 'ao' in me.color_attributes else None
                for i, d in enumerate(col.data):
                    c = PALETTE[sl[i].value]; a = ao[i].color[0] if ao else 1
                    d.color = (c[0] * a, c[1] * a, c[2] * a, 1)
                me.color_attributes.active_color = col
                obs.append(o)
    for nm, (o, _) in PARTS.items(): o.hide_render = True
    cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); scn.collection.objects.link(co)
    co.location = (-.4, -6.8, 1.0); co.rotation_euler = (math.radians(88), 0, 0); cam.lens = 50; scn.camera = co
    mat = bpy.data.materials.new('pv'); mat.use_nodes = True
    nt = mat.node_tree; bs = nt.nodes['Principled BSDF']; at = nt.nodes.new('ShaderNodeVertexColor'); at.layer_name = 'pv'
    nt.links.new(at.outputs['Color'], bs.inputs['Base Color']); bs.inputs['Roughness'].default_value = .6
    for o in obs: o.data.materials.clear(); o.data.materials.append(mat); o.hide_render = False
    sun = bpy.data.lights.new('s', 'SUN'); sun.energy = 3.5; so = bpy.data.objects.new('s', sun); scn.collection.objects.link(so); so.rotation_euler = (math.radians(50), math.radians(10), math.radians(-30))
    scn.world.color = (.35, .35, .4)
    scn.render.engine = 'CYCLES'; scn.cycles.samples = 12; scn.cycles.use_denoising = False
    scn.render.resolution_x = 1600; scn.render.resolution_y = 700; scn.render.filepath = path
    bpy.ops.render.render(write_still=True)

def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    tux(); dbl(); chef(); tac(); gown(); under(); hips_part('work', skirt=False, belt=True)
    arms(); legs(); shoes(); heads(); necks()
    hand('handM', 1.0); hand('handF', .9); hand('handG', 1.06, DARK)
    obs = [o for o, _ in PARTS.values()]
    for o in obs: o.hide_render = True
    for o in obs:
        o.hide_render = False; K.bake_ao([o], samples=40); o.hide_render = True
        bpy.context.scene.world.light_settings.distance = .12
    kit = {}; total = 0
    for name, (o, flat) in PARTS.items():
        kit[name] = BK.pack(o, flat); total += BK.tri_count(o)
        print(name, BK.tri_count(o), 'tris')
    print('total', total, 'tris')
    js = ('// Generated by tools/blender/agentkit.py in Blender ' + bpy.app.version_string + '. Do not edit by hand.\n'
          '// SILENT CONTRACT people as rigid parts with pivots at their joints: quantised positions (p), area-weighted\n'
          '// normals (N), baked ambient occlusion (a), palette slot per vertex (s), triangles (i). Left limbs only.\n'
          '// Slots: main, second, shirt, skin, hair, trim, shoe, metal, dark, white, lip. Axes: x = left, y = up, z = forward.\n'
          'export const AGENTS=' + json.dumps(kit, separators=(',', ':')) + ';\n'
          'export const AGENT_OUTFITS=' + json.dumps(OUTFITS, separators=(',', ':')) + ';\n')
    out = os.environ.get('AGENT_OUT') or os.path.join(K.ROOT, 'js', 'chars3d', 'agents.js')
    with open(out, 'w') as f: f.write(js)
    print(out, len(js) // 1024, 'KB')
    if '--preview' in sys.argv: preview(sys.argv[sys.argv.index('--preview') + 1])

if __name__ == '__main__':
    main()
