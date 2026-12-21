# Pixel Arcade ship kit, built in Blender (bpy 5.x):  python3 tools/blender/shipkit.py  -> js/chars3d/ships.js
# Original warships for SKY LANCERS (sky/): the fleet carrier CV-07 (flared hull with a bulbous bow and a raked stem,
# overhanging angled flight deck on sponson skirts, island with bridge, flight control, funnel, lattice mast and two
# rotating radars, deck-edge elevators, catapult shuttles, jet blast deflectors, four arresting wires on sheaves, the
# optical landing aid, the landing signal officer's platform, deck tractors and a deck crew in coloured jerseys), an
# escort destroyer (flared hull with a knuckle and sheer, raked stealth superstructure, VLS hatches, funnel, missile
# canisters, boats on davits, two gun houses) and a fast patrol boat (deep-V hull with spray rails, wheelhouse, mast,
# a bow gun and an inflatable at the stern).
# Every ship is split into rigid parts with the pivot where the game turns them: hull (static), deck (the carrier's
# flight deck, mapped by the game's deck-marking texture), radar / radar2 (spin about their mast), ciws (one close-in
# weapon mount, instanced by the game at the META positions) and gun (the destroyer's / patrol boat's gun house).
# Each vertex carries a material class 'k' (see CLASSES) and Cycles bakes ambient occlusion into vertex colours ('a')
# with all of a ship's parts in place, so the island, sponsons, gun houses and deck clutter darken their surroundings.
# Blender axes while modelling: bow +Y, up +Z, starboard +X, metres, waterline z = 0. Exported in three.js axes
# (x, z, -y): bow -Z, up +Y, starboard +X.
import bpy, sys, os, math, json
from mathutils import Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import charkit as K
import planekit as PK

# material classes (colours are chosen per ship / side by the game)
HULL, DECKG, RED, BOOT, DARK, GLASS, WHITE, SOOT, LIGHT, DECK, YEL, METAL, J_Y, J_R, J_G, J_B, J_P, SKIN, PANTS, LAMP = range(20)
CLASSES = ['hull', 'deck grey', 'antifouling', 'boot top', 'dark metal', 'glass', 'white', 'soot', 'light grey', 'flight deck',
           'safety yellow', 'bright metal', 'jersey yellow', 'jersey red', 'jersey green', 'jersey blue', 'jersey purple', 'skin',
           'trousers', 'lamp']
TAU = math.pi * 2
mk, loft, cyl, box, ball, tube, join = PK.mk, PK.loft, PK.cyl, PK.box, PK.ball, PK.tube, PK.join

def lerp(a, b, t): return a + (b - a) * t
def interp(table, y):
    """piecewise-linear lookup in [(y, value), ...] sorted by y"""
    if y <= table[0][0]: return table[0][1]
    for (y0, v0), (y1, v1) in zip(table, table[1:]):
        if y <= y1: return lerp(v0, v1, (y - y0) / (y1 - y0))
    return table[-1][1]

def tbox(name, c, b0, b1, h, k=HULL, split=30):
    """tapered block: bottom half-extents b0=(hx, hy) at z=c.z, top half-extents b1 at z=c.z+h"""
    x, y, z = c
    V = [(x - b0[0], y - b0[1], z), (x + b0[0], y - b0[1], z), (x + b0[0], y + b0[1], z), (x - b0[0], y + b0[1], z),
         (x - b1[0], y - b1[1], z + h), (x + b1[0], y - b1[1], z + h), (x + b1[0], y + b1[1], z + h), (x - b1[0], y + b1[1], z + h)]
    F = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    return mk(name, V, F, k, split)

def prism(name, pts, z0, z1, k=HULL, split=30):
    """vertical prism from a convex (x, y) outline"""
    n = len(pts)
    V = [(x, y, z0) for x, y in pts] + [(x, y, z1) for x, y in pts]
    F = [tuple(reversed(range(n))), tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    return mk(name, V, F, k, split)

def rot_obj(ob, ang, about=(0, 0)):
    """rotate an object's vertices about the vertical axis through (x, y)"""
    c, s = math.cos(ang), math.sin(ang)
    for v in ob.data.vertices:
        x, y = v.co.x - about[0], v.co.y - about[1]
        v.co.x, v.co.y = about[0] + x * c - y * s, about[1] + x * s + y * c
    return ob

def move(ob, d):
    for v in ob.data.vertices: v.co += Vector(d)
    return ob

# ---------------------------------------------------------------- hull lofting
def hull_ring(y, bw, bd, D, H, p, rake, n_flare=(.2, .4, .62, .84)):
    """closed transverse section: keel at -D, vertical topsides to just above the waterline, then flaring from the
    waterline half-beam bw to the deck-edge half-beam bd at height H (exponent p: larger = flare starts higher).
    Paired points at -1.5 m and +1.0 m give crisp antifouling / boot-top bands. rake pushes the upper stem forward."""
    D = max(D, 2.6)
    lo = lambda f: -1.6 - (D - 1.6) * f
    half = [(bw * .5, -D), (bw * .84, lo(.95)), (bw * .97, lo(.72)), (bw, lo(.4)), (bw, -1.52), (bw, -1.5), (bw, .98), (bw, 1.0)]
    half += [(bw + (bd - bw) * f ** p, f * H) for f in n_flare] + [(bd, H)]
    ring = [(0, -D)] + half + [(-x, z) for (x, z) in reversed(half)]
    out = []
    for (x, z) in ring:
        f = max(0.0, min(1.0, (z + 2) / (H + 2))) ** 1.2
        out.append(Vector((x, y + rake * f, z)))
    return out

def boot_k(co):
    return RED if co.z < -1.51 else BOOT if co.z < .99 else HULL

def make_hull(name, stations, H, keel, p_flare, rake):
    """stations: [(y, bw, bd)] stern to bow; keel(y) -> draft; rake(y) -> forward shift of the stem top"""
    rings = [hull_ring(y, bw, bd, keel(y), H if not callable(H) else H(y), p_flare if not callable(p_flare) else p_flare(y), rake(y))
             for (y, bw, bd) in stations]
    return loft(name, rings, boot_k, split=48)

# ---------------------------------------------------------------- people + vehicles
def crew(tag, x, y, yaw, jersey, z0):
    """a 1.8 m deck crewman: trousers, coloured jersey + cranial helmet, skin face/hands"""
    parts = []
    for sd in (-1, 1):
        parts.append(tbox(tag + 'leg', (x + sd * .11, y, z0), (.08, .09), (.09, .1), .86, PANTS))
        parts.append(tbox(tag + 'arm', (x + sd * .27, y, z0 + .78), (.055, .06), (.065, .07), .62, jersey))
        parts.append(box(tag + 'hand', (x + sd * .27, y, z0 + .74), .05, .05, .06, SKIN))
    parts.append(tbox(tag + 'tor', (x, y, z0 + .84), (.2, .12), (.24, .13), .58, jersey))
    parts.append(ball(tag + 'hd', (x, y + .01, z0 + 1.6), .12, SKIN, 1, 1.05, 1.15, u=8, vseg=6))
    parts.append(ball(tag + 'hm', (x, y, z0 + 1.63), .135, jersey, 1.02, 1.1, 1.0, top_only=True, u=8, vseg=6))
    ob = join(parts, tag)
    return rot_obj(ob, yaw, (x, y))

def tractor(tag, x, y, yaw, z0):
    p = [tbox(tag + 'b', (x, y, z0 + .35), (1.1, 1.9), (1.0, 1.8), .9, YEL), box(tag + 'c', (x, y - .9, z0 + 1.5), .9, .6, .25, YEL)]
    for sx in (-1, 1):
        for sy in (-1.2, 1.2):
            p.append(cyl(tag + 'w', (x + sx * 1.0, y + sy, z0 + .38), (x + sx * 1.25, y + sy, z0 + .38), .38, .38, 10, DARK))
    return rot_obj(join(p, tag), yaw, (x, y))

# ================================================================ CARRIER
# Deck outline (three.js local x, z with the bow at -z) shared with the game's onDeck() test: port edge and starboard edge.
PORT_EDGE = [(150, -18.48), (40, -22.0), (-20, -30.8), (-90, -22.88), (-150, -13.2)]   # (z3, x)
STBD_EDGE = [(-150, 13.2), (-60, 18.48), (150, 18.48)]
DECK_Y = 19.0
SLAB = 2.7                     # flight deck + gallery deck thickness
ANG = .125                     # angled landing lane, radians to port of the ship's axis
def lane_x(z3): return 2 - (148 - z3) * ANG          # landing lane centreline (three.js local)

def port_x(yb): return interp(sorted(PORT_EDGE), -yb)
def stbd_x(yb): return interp(sorted(STBD_EDGE), -yb)

def carrier():
    obs = []
    # hull: waterline half-beam bw, deck-edge half-beam bd (huge flare toward the bow), draft, stem rake
    st = [(-146, 11.5, 16.6), (-138, 13.2, 17.6), (-125, 14.4, 18.3), (-105, 15.2, 18.8), (-80, 15.6, 19.0), (-40, 15.8, 19.0),
          (0, 15.8, 19.0), (40, 15.5, 18.9), (65, 14.6, 18.4), (85, 13.0, 17.5), (100, 11.0, 16.6), (112, 8.8, 15.6), (122, 6.6, 14.6),
          (130, 4.6, 13.6), (136, 3.0, 12.6), (140, 1.6, 11.6), (143, .4, 10.4)]
    keel = lambda y: interp([(-146, 3.2), (-128, 7.2), (-100, 9), (110, 9), (135, 8), (143, 6.5)], y)
    rake = lambda y: interp([(90, 0), (120, 2.5), (143, 6.8)], y)
    flare = lambda y: interp([(-146, 1.6), (60, 1.8), (110, 2.4), (143, 2.8)], y)
    hull = make_hull('cv_hull', st, 15.6, keel, flare, rake)
    obs.append(hull)
    obs.append(ball('cv_bulb', (0, 140.5, -5.4), 1, RED, 2.5, 7.8, 2.9, u=16, vseg=10))
    # sponson skirt: flares from the hull side at z 10.5 out to the flight-deck edge underside
    ys = sorted(set([-150, -148, 150] + [-z for z, _ in PORT_EDGE + STBD_EDGE] + list(range(-145, 150, 5))))
    zb = DECK_Y - SLAB
    def hull_x(y, z):
        y = max(-146, min(143, y))
        bw = interp([(s[0], s[1]) for s in st], y); bd = interp([(s[0], s[2]) for s in st], y)
        return max(.6, bw + (bd - bw) * (z / 15.6) ** flare(y))
    rings = []
    for y in ys:
        hx = hull_x(y, 10.5) - .4
        rings.append([Vector((port_x(y), y, zb)), Vector((-hx, y, 10.5)), Vector((hx, y, 10.5)), Vector((stbd_x(y), y, zb))])
    obs.append(loft('cv_skirt', rings, HULL, split=40))
    # flight-deck slab sides (gallery band) - open on top, the textured deck part closes it
    rings = [[Vector((port_x(y), y, DECK_Y)), Vector((port_x(y), y, zb)), Vector((stbd_x(y), y, zb)), Vector((stbd_x(y), y, DECK_Y))] for y in ys]
    V, F = [], []
    for r in rings: V += [tuple(p) for p in r]
    for i in range(len(rings) - 1):
        for j in range(3):
            a = i * 4 + j; F.append((a, a + 1, a + 5, a + 4))
    F.append((0, 1, 2, 3)); m = (len(rings) - 1) * 4; F.append((m + 3, m + 2, m + 1, m))
    obs.append(mk('cv_slab', V, F, DECKG, split=30))
    # catwalk ledges just below the deck edge, both sides, with a darker deck
    for side in (-1, 1):
        cw = []
        for y in ys[1:-1]:
            x = port_x(y) if side < 0 else stbd_x(y)
            cw.append([Vector((x, y, DECK_Y - 1.0)), Vector((x + side * 1.3, y, DECK_Y - 1.0)), Vector((x + side * 1.3, y, DECK_Y - 1.25)), Vector((x, y, DECK_Y - 1.25))])
        obs.append(loft('cv_catwalk', cw, DARK, split=40))
    # deck-edge elevators (starboard fore + aft of the island, port aft) with their hull recesses
    for (y0, y1, side) in ((10, 30, 1), (-74, -54, 1), (-128, -110, -1)):
        x0 = (stbd_x((y0 + y1) / 2) if side > 0 else port_x((y0 + y1) / 2))
        xa, xb = sorted((x0, x0 + side * 11))
        obs.append(prism('cv_elev', [(xa, y0), (xb, y0), (xb, y1), (xa, y1)], DECK_Y - .9, DECK_Y - .02, DECKG))
        xw = (xa + xb) / 2 - side * 3.5
        obs.append(tbox('cv_elevw', (xw, (y0 + y1) / 2, 9), (2.5, 8), (2.5, 9.5), DECK_Y - 10, HULL))
        obs.append(box('cv_hdoor', (xw + side * 2.52, (y0 + y1) / 2, 13.2), .06, 7.0, 3.2, DARK))
        for yy in (y0 + 1.5, y1 - 1.5):
            obs.append(cyl('cv_elevs', ((xb if side > 0 else xa) - side * .3, yy, DECK_Y - .9), ((xb if side > 0 else xa) - side * .3, yy, DECK_Y + .9), .05, .05, 5, YEL))
    # CIWS sponsons + their gun tubs, life-raft canister racks, anchor and hawse
    ciws_pos = []
    for (z3, side) in ((-125, -1), (-128, 1), (128, -1), (132, 1)):
        y = -z3
        x = (port_x(y) if side < 0 else stbd_x(y)) + side * 3.4
        obs.append(tbox('cv_sp', (x, y, DECK_Y - 6.5), (2.2, 2.2), (3.4, 3.4), 3.2, HULL))
        obs.append(cyl('cv_tub', (x, y, DECK_Y - 3.3), (x, y, DECK_Y - 2.4), 3.4, 3.4, 16, HULL))
        ciws_pos.append(Vector((x, y, DECK_Y - 2.4)))
    for side in (-1, 1):
        for y in range(-120, 100, 16):
            x = (port_x(y) if side < 0 else stbd_x(y)) + side * .9
            if side > 0 and -50 < y < 0: continue
            obs.append(cyl('cv_raft', (x + side * .45, y - .6, DECK_Y - 2.1), (x + side * .45, y + 3.2, DECK_Y - 2.1), .45, .45, 8, WHITE))
    for side in (-1, 1):
        ax_ = hull_x(118, 10.0)
        obs.append(tbox('cv_anchor', (side * (ax_ + .05), 118, 8.6), (.3, 1.1), (.3, 1.5), 2.2, DARK))
        obs.append(cyl('cv_hawse', (side * (hull_x(120, 12.4) - .5), 120, 12.4), (side * (hull_x(120, 12.4) + .2), 120, 12.4), .9, .9, 10, DARK))
    # stern: transom details, ensign staff, round-down lip
    obs.append(box('cv_trans', (0, -146.2, 12), 10, .2, 1.6, DARK))
    for x in (-6, 0, 6):
        obs.append(box('cv_transw', (x, -146.25, 7), 1.4, .2, 1.0, GLASS))
    # optical landing aid (lens box + datum light bars) on a port sponson + LSO platform aft
    zl = 62; yl = -zl; xl = port_x(yl) - 3.0
    obs.append(tbox('cv_olsp', (xl, yl, DECK_Y - 3.0), (1.8, 2.4), (2.6, 3.0), 2.8, HULL))
    obs.append(box('cv_lens', (xl, yl, DECK_Y + 1.6), .9, 1.0, 1.8, DARK))
    obs.append(box('cv_lensl', (xl, yl + 1.02, DECK_Y + 1.6), .7, .05, 1.4, LAMP))
    obs.append(box('cv_datum', (xl, yl + 1.06, DECK_Y + 1.6), 4.5, .1, .12, LAMP))
    yo = -98; xo = port_x(yo)
    obs.append(prism('cv_lso', [(xo - 4.5, yo - 4), (xo + .2, yo - 4), (xo + .2, yo + 4), (xo - 4.5, yo + 4)], DECK_Y - .5, DECK_Y - .1, DECKG))
    obs.append(box('cv_lsow', (xo - 4.4, yo, DECK_Y + .4), .08, 4, .5, DARK))
    # ---------------- island (starboard, outboard of the landing area)
    ix = 22.4
    def ib(name, yc, b0, b1, z0, h, k=HULL): obs.append(tbox(name, (ix, yc, z0), b0, b1, h, k))
    obs.append(tbox('is_sp', (21.0, -24, 7.0), (1.5, 16.0), (5.4, 18.8), DECK_Y - 7.0, HULL))
    ib('is1', -24, (4.0, 18.5), (3.8, 17.6), DECK_Y, 8.0)
    ib('is2', -22, (3.6, 14.5), (3.4, 13.8), DECK_Y + 8, 6.2)
    ib('isbr', -21, (3.3, 11.0), (4.0, 11.7), DECK_Y + 14.2, 3.0, GLASS)
    ib('isbrr', -21, (4.2, 11.9), (4.0, 11.6), DECK_Y + 17.2, .6, HULL)
    ib('is3', -20, (3.2, 8.6), (3.0, 8.2), DECK_Y + 17.8, 3.4)
    ib('ispf', -27.5, (3.0, 3.6), (3.6, 4.2), DECK_Y + 21.2, 2.2, GLASS)
    ib('ispfr', -27.5, (3.8, 4.4), (3.5, 4.1), DECK_Y + 23.4, .5, HULL)
    for (yy, zz) in ((-34, DECK_Y + 4), (-14, DECK_Y + 4), (-10, DECK_Y + 10), (-32, DECK_Y + 10)):
        obs.append(box('isdr', (ix - 4.0 - .05 if yy > -20 else ix - 3.85, yy, zz), .06, .55, 1.0, DARK))
    for (yy, zz, xx) in ((-22, DECK_Y + 10.6, 1), (-22, DECK_Y + 10.6, -1)):
        obs.append(box('ispa', (ix + xx * 3.5, yy, zz), .1, 2.0, 2.0, DARK))
    obs.append(box('ispa', (ix, -8.1 + .0, DECK_Y + 10.6), 2.0, .1, 2.0, DARK))
    obs.append(box('ispa', (ix, -35.85, DECK_Y + 10.6), 2.0, .1, 2.0, DARK))
    # funnel (raked, soot-black cap)
    fy = -34.5
    fun = tbox('isfun', (ix + .3, fy, DECK_Y + 14.2), (2.6, 2.7), (2.1, 2.2), 8.6, HULL)
    for v in fun.data.vertices: v.co.y -= (v.co.z - DECK_Y - 14.2) * .18
    cap = tbox('isfunc', (ix + .3, fy - 1.55, DECK_Y + 22.8), (2.12, 2.22), (2.0, 2.1), .8, SOOT)
    obs += [fun, cap]
    # lattice mast: tapered tower, platforms, yardarm
    mx, my = ix, -17.0
    for (dx, dy) in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
        obs.append(cyl('ismleg', (mx + dx * 1.6, my + dy * 1.6, DECK_Y + 21.2), (mx + dx * .4, my + dy * .4, DECK_Y + 36), .16, .12, 6, DARK))
    for (z, r) in ((DECK_Y + 25.5, 1.25), (DECK_Y + 30, .85)):
        obs.append(prism('ismp', [(mx - r * 1.6, my - r * 1.6), (mx + r * 1.6, my - r * 1.6), (mx + r * 1.6, my + r * 1.6), (mx - r * 1.6, my + r * 1.6)], z, z + .25, DARK))
    obs.append(cyl('ismy', (mx - 5.5, my, DECK_Y + 31.5), (mx + 5.5, my, DECK_Y + 31.5), .12, .12, 6, DARK))
    obs.append(cyl('ismt', (mx, my, DECK_Y + 36), (mx, my, DECK_Y + 37.2), .5, .5, 10, DARK))
    obs.append(cyl('isant', (mx, my, DECK_Y + 37.2), (mx, my, DECK_Y + 37.4), .2, .2, 6, DARK))
    for d in ((-1, 0), (1, 0)):
        obs.append(cyl('iswhip', (mx + d[0] * 5, my, DECK_Y + 31.5), (mx + d[0] * 5.3, my, DECK_Y + 35.5), .04, .03, 4, DARK))
    obs.append(ball('isdome', (ix + 1.8, -13, DECK_Y + 22.2), 1.25, WHITE, u=14, vseg=8))
    obs.append(cyl('isdomeb', (ix + 1.8, -13, DECK_Y + 21.2), (ix + 1.8, -13, DECK_Y + 21.9), .5, .5, 8, DARK))
    # rotating search radar on the mast top (part 'radar', pivot on the mast axis)
    rp = Vector((mx, my, DECK_Y + 37.4))
    rad = join([box('rd_arr', (mx, my + .25, rp.z + 1.4), 4.8, .16, 1.15, DARK), box('rd_bk', (mx, my - .1, rp.z + 1.4), 4.6, .25, .2, DARK),
                cyl('rd_ped', rp, rp + Vector((0, 0, 1.0)), .35, .3, 8, DARK)] +
               [box('rd_el', (mx + i * 1.15, my + .43, rp.z + 1.4), .5, .03, 1.05, LIGHT) for i in range(-3, 4)], 'cv_radar')
    # secondary radar dish on the flight control roof (part 'radar2')
    r2 = Vector((ix + .5, -27.5, DECK_Y + 23.9))
    dish = []
    rings = []
    for i in range(7):
        f = i / 6
        rr = .05 + 1.9 * math.sin(f * math.pi / 2)
        dz = 1.0 * (1 - math.cos(f * math.pi / 2))
        rings.append([r2 + Vector((math.cos(j / 14 * TAU) * rr, -.6 + dz, 1.9 + math.sin(j / 14 * TAU) * rr * .55)) for j in range(14)])
    dish.append(loft('rd2_dish', rings, LIGHT, cap0=False, cap1=False, split=70))
    dish.append(cyl('rd2_ped', r2, r2 + Vector((0, 0, 1.5)), .3, .25, 8, DARK))
    dish.append(cyl('rd2_arm', r2 + Vector((0, 0, 1.6)), r2 + Vector((0, -1.0, 1.9)), .12, .08, 6, DARK))
    rad2 = join(dish, 'cv_radar2')
    # ---------------- flight-deck furniture (geometry rides 4-12 cm over the deck plane)
    dk = []
    # catapults: bow 1 + 2 run fore-aft, waist 3 on the angled deck; shuttle + jet blast deflector at each start
    cats = [((-6.5, -45), (-6.5, -147)), ((7.0, -40), (7.0, -147)), ((-14.5, -8), (-25.0, -88))]
    META_CATS = []
    for (a, b) in cats:
        (x0, z0), (x1, z1) = a, b
        ang = math.atan2(x1 - x0, -(z1 - z0))       # rotation about +Z in blender space
        L = math.hypot(x1 - x0, z1 - z0)
        mid = ((x0 + x1) / 2, -(z0 + z1) / 2)
        s = box('cat_slot', (mid[0], mid[1], DECK_Y + .015), .14, L / 2, .03, DARK); rot_obj(s, -ang, mid); dk.append(s)
        for sd in (-1, 1):
            e = box('cat_edge', (mid[0] + sd * .26, mid[1], DECK_Y + .02), .08, L / 2, .03, METAL); rot_obj(e, -ang, mid); dk.append(e)
        sh = tbox('cat_shut', (x0, -z0 + 1.0, DECK_Y), (.25, .7), (.18, .5), .32, METAL); rot_obj(sh, -ang, (x0, -z0)); dk.append(sh)
        jb = box('cat_jbd', (x0, -z0 - 9.0, DECK_Y + .09), 5.2, 2.2, .09, DARK); rot_obj(jb, -ang, (x0, -z0)); dk.append(jb)
        for i in range(-4, 5):
            r = box('cat_jbdr', (x0 + i * 1.15, -z0 - 9.0, DECK_Y + .19), .06, 2.1, .03, METAL); rot_obj(r, -ang, (x0, -z0)); dk.append(r)
        META_CATS.append([x0, z0, x1, z1])
    # arresting wires across the landing lane on deck-edge sheaves
    wires = []
    perp = Vector((math.cos(ANG), math.sin(ANG), 0))        # blender: across the lane
    for z3 in (68, 80, 92, 104):
        c = Vector((lane_x(z3), -z3, DECK_Y + .14))
        a, b = c - perp * 11.5, c + perp * 11.5
        dk.append(cyl('wire', a, b, .055, .055, 6, METAL))
        for e in (a, b):
            dk.append(box('sheave', (e.x, e.y, DECK_Y + .1), .45, .45, .12, DARK))
        for i in range(1, 6):
            p = a.lerp(b, i / 6)
            dk.append(box('wsup', (p.x, p.y, DECK_Y + .06), .18, .08, .07, DARK))
        wires.append([round(a.x, 3), -z3])
    # deck tie-down tractors near the island + a fuel cart, and the deck crew
    for (x3, z3, yaw) in ((10.0, -6, .4), (13.5, 52, -.3)):
        dk.append(tractor('tug', x3, -z3, yaw, DECK_Y))
    dk.append(tbox('cart', (14.5, 2, DECK_Y + .3), (.9, 1.6), (.8, 1.5), 1.3, WHITE))
    crew_spots = [(13, -14, 2.0, J_Y), (14.5, -33, -1.2, J_B), (11, -46, .5, J_B), (3.5, -100, 3.0, J_Y), (-2.5, -122, .3, J_G),
                  (12.5, -139, -2.6, J_P), (-11, -132, 1.0, J_G), (16, -70, 1.6, J_Y), (4.5, 28, 2.4, J_R), (6, 46, -1.0, J_B),
                  (-22.2, 96, 1.7, WHITE), (-23.0, 99.5, 1.4, WHITE), (14.8, 64, 0.0, J_R), (-17, -95, -.8, J_G), (8.5, -60, .9, J_Y)]
    for i, (x3, z3, yaw, j) in enumerate(crew_spots):
        dk.append(crew('crew%d' % i, x3, -z3, yaw, j, DECK_Y if not (x3 < -21 and z3 > 90) else DECK_Y - .1))
    obs += dk
    # ---------------- flight deck top: a ruled grid from port edge to starboard edge (textured by the game)
    rows = sorted(set([-150.0, 150.0] + [-z for z, _ in PORT_EDGE + STBD_EDGE] + [y * 2.5 for y in range(-59, 60)]))
    NX = 26
    V, F = [], []
    for y in rows:
        xp, xs = port_x(y), stbd_x(y)
        V += [(lerp(xp, xs, j / (NX - 1)), y, DECK_Y) for j in range(NX)]
    for i in range(len(rows) - 1):
        for j in range(NX - 1):
            a = i * NX + j; F.append((a, a + 1, a + NX + 1, a + NX))
    deck = mk('cv_deck', V, F, DECK, split=0, smooth=False)
    # ---------------- close-in weapon mount (part 'ciws', built at the first sponson)
    c0 = ciws_pos[0]
    cw = [cyl('cw_base', c0, c0 + Vector((0, 0, .9)), 1.35, 1.25, 12, LIGHT),
          cyl('cw_yoke', c0 + Vector((-.9, 0, .9)), c0 + Vector((.9, 0, .9)), .3, .3, 8, LIGHT),
          tube('cw_dome', [c0 + Vector((0, -1.3, 2.0)), c0 + Vector((0, -.6, 2.15)), c0 + Vector((0, .5, 2.15)), c0 + Vector((0, 1.0, 2.05))], [.55, .9, .9, .55], 12, WHITE),
          ball('cw_top', c0 + Vector((0, -.2, 2.9)), .62, WHITE, 1, 1.1, 1.2, u=12, vseg=8),
          cyl('cw_brl', c0 + Vector((0, 1.0, 2.05)), c0 + Vector((0, 3.4, 2.05)), .22, .17, 10, DARK),
          box('cw_mag', c0 + Vector((0, -1.0, 1.4)), .55, .5, .45, LIGHT)]
    ciws = join(cw, 'cv_ciws')
    hull_all = join(obs, 'cv_hullall')
    parts = {'hull': (hull_all, Vector((0, 0, 0)), None), 'deck': (deck, Vector((0, 0, 0)), None),
             'radar': (rad, rp, Vector((0, 0, 1))), 'radar2': (rad2, r2, Vector((0, 0, 1))), 'ciws': (ciws, c0, Vector((0, 0, 1)))}
    meta = {'ciws': [PK.T3(p) for p in ciws_pos], 'cats': META_CATS, 'wires': [w[1] for w in wires], 'lane': [ANG, 2, 148],
            'L': 300, 'B': 44, 'deckY': DECK_Y}
    return parts, meta

# ================================================================ ESCORT DESTROYER
def destroyer():
    obs = []
    st = [(-60, 5.6, 6.3), (-50, 6.4, 7.0), (-30, 6.9, 7.5), (0, 7.0, 7.6), (20, 6.8, 7.5), (32, 6.0, 7.0), (42, 4.6, 6.1),
          (50, 3.0, 4.6), (55, 1.6, 3.0), (58.5, .3, 1.1)]
    keel = lambda y: interp([(-60, 2.6), (-45, 4.3), (40, 4.5), (58, 3.4)], y)
    rake = lambda y: interp([(35, 0), (50, 1.4), (58.5, 3.4)], y)
    sheer = lambda y: interp([(-60, 6.6), (10, 6.6), (40, 7.6), (58.5, 9.2)], y)
    hull = make_hull('dd_hull', st, sheer, keel, lambda y: interp([(-60, 1.5), (30, 1.7), (58, 2.4)], y), rake)
    obs.append(hull)
    obs.append(ball('dd_bulb', (0, 57, -2.6), 1, RED, 1.0, 3.4, 1.3, u=12, vseg=8))
    # weather deck (raised a hair above the hull top) following the sheer
    ys = [-59.5 + i * 2.5 for i in range(48)]
    def edge(y):
        y2 = min(58, y)
        bd = interp([(s[0], s[2]) for s in st], y2) - .15
        return bd, sheer(y2) + .05 + rake(y2) * 0
    V, F = [], []
    for y in ys:
        bd, z = edge(y)
        V += [(-bd, y, z), (0, y, z + .12), (bd, y, z)]
    for i in range(len(ys) - 1):
        a = i * 3; F += [(a, a + 1, a + 4, a + 3), (a + 1, a + 2, a + 5, a + 4)]
    obs.append(mk('dd_deck', V, F, DECKG, split=20, smooth=False))
    # superstructure: bridge block, mid deckhouse, hangar - raked faces
    z0 = 6.6
    obs.append(tbox('dd_br', (0, 20, z0), (5.4, 7.5), (4.4, 6.4), 6.2, LIGHT))
    obs.append(tbox('dd_brw', (0, 21.5, z0 + 6.2), (4.4, 5.0), (4.9, 5.5), 1.5, GLASS))
    obs.append(tbox('dd_brr', (0, 21.5, z0 + 7.7), (5.0, 5.6), (4.6, 5.2), .5, LIGHT))
    for sd in (-1, 1):
        obs.append(tbox('dd_wing', (sd * 5.6, 25.4, z0 + 6.2), (1.0, 1.0), (1.1, 1.1), 1.4, LIGHT))
    obs.append(tbox('dd_mid', (0, 2, z0), (5.0, 8.8), (4.2, 8.0), 5.0, LIGHT))
    obs.append(tbox('dd_hang', (0, -18, z0), (5.3, 9.0), (4.9, 8.8), 5.6, LIGHT))
    obs.append(box('dd_hdoor', (0, -27.05, z0 + 2.4), 3.6, .1, 2.3, DARK))
    # helicopter deck marks: a white circle + centre line (thin raised strips)
    hc = Vector((0, -40, sheer(-40) + .2))
    ring = []
    for j in range(24):
        a0 = j / 24 * TAU
        ring.append(box('dd_hr', (hc.x + math.cos(a0) * 4.2, hc.y + math.sin(a0) * 4.2, hc.z), .12, .55, .02, WHITE))
        rot_obj(ring[-1], a0, (hc.x + math.cos(a0) * 4.2, hc.y + math.sin(a0) * 4.2))
    obs += ring
    obs.append(box('dd_hl', (0, -46, hc.z), .12, 8, .02, WHITE))
    # VLS hatch grid ahead of the bridge
    for i in range(4):
        for j in range(3):
            obs.append(box('dd_vls', (-2.3 + j * 2.3, 30.3 + i * 1.6, sheer(33) + .32), 1.0, .7, .08, DARK))
    obs.append(box('dd_vlsb', (0, 32.7, sheer(33) + .12), 3.7, 3.3, .14, LIGHT))
    # funnel, mast, radar mast platform, domes
    obs.append(tbox('dd_fun', (0, 3, z0 + 5.0), (2.0, 3.0), (1.6, 2.4), 5.2, LIGHT))
    obs.append(tbox('dd_func', (0, 2.8, z0 + 10.2), (1.62, 2.42), (1.55, 2.3), .5, SOOT))
    mb = Vector((0, 17.5, z0 + 8.2))
    obs.append(tbox('dd_mast', (0, 17.5, z0 + 8.2), (1.4, 1.4), (.45, .45), 9.0, LIGHT))
    obs.append(cyl('dd_yard', (-3.2, 17.5, z0 + 14), (3.2, 17.5, z0 + 14), .08, .08, 6, DARK))
    obs.append(cyl('dd_top', (0, 17.5, z0 + 17.2), (0, 17.5, z0 + 21), .12, .06, 6, DARK))
    obs.append(ball('dd_dome', (0, 16.2, z0 + 10.6), .9, WHITE, u=12, vseg=8))
    for sd in (-1, 1):
        obs.append(ball('dd_ciws', (sd * 3.2, -11.5, z0 + 5.6 + .5), .7, WHITE, 1, 1, 1.3, u=10, vseg=8))
        obs.append(cyl('dd_ciwsb', (sd * 3.2, -11.5, z0 + 5.6), (sd * 3.2, -11.5, z0 + 6.0), .8, .8, 10, LIGHT))
    # missile canisters amidships, boats on davits
    for sd in (-1, 1):
        for i in range(2):
            c = box('dd_can', (sd * 1.4, -6.5 + i * 1.6, z0 + 5.6 + .7), 1.1, .6, .6, DARK)
            obs.append(c)
        for (y, ) in ((-5.0, ), ):
            bx = sd * 5.9
            boat = PK.body('dd_boat', [(y + f * 7.0 - 3.5, .95 * w, .5 * w, .55 * w, z0 + 3.6, 2.4) for (f, w) in ((0, .7), (.2, 1), (.75, 1), (.95, .55), (1, .15))], WHITE, 12, bx)
            obs.append(boat)
            for yy in (y - 2.5, y + 2.5):
                obs.append(tube('dd_dav', [(sd * 4.9, yy, z0 + 5.0), (sd * 5.6, yy, z0 + 5.6), (bx, yy, z0 + 4.6)], [.1, .1, .08], 5, DARK))
    # anchors, hull ports
    for sd in (-1, 1):
        obs.append(tbox('dd_anc', (sd * 3.6, 48.5, 4.6), (.12, .5), (.12, .7), 1.1, DARK))
    # rotating air-search radar (part 'radar') on the mast top
    rp = Vector((0, 17.5, z0 + 17.2))
    rad = join([box('ddr_a', (0, 17.6, rp.z + .8), 2.4, .1, .45, DARK), cyl('ddr_p', rp, rp + Vector((0, 0, .6)), .2, .18, 6, DARK)], 'dd_radar')
    # gun house (part 'gun'): faceted stealth turret + barrel, built at the forward mount
    g0 = Vector((0, 40, sheer(40) + .05))
    gun = join([tbox('ddg_h', (g0.x, g0.y + .3, g0.z), (1.9, 2.6), (1.2, 1.6), 1.9, LIGHT),
                cyl('ddg_r', g0, g0 + Vector((0, 0, .3)), 2.2, 2.2, 14, LIGHT),
                cyl('ddg_b', g0 + Vector((0, 1.6, 1.0)), g0 + Vector((0, 7.8, 1.0)), .19, .14, 10, DARK),
                cyl('ddg_m', g0 + Vector((0, 7.4, 1.0)), g0 + Vector((0, 7.9, 1.0)), .22, .22, 10, DARK)], 'dd_gun')
    g1 = Vector((0, -32.5, sheer(-32.5) + .05))
    meta = {'guns': [PK.T3(g0), PK.T3(g1)], 'L': 120, 'B': 14}
    parts = {'hull': (join(obs, 'dd_all'), Vector((0, 0, 0)), None), 'radar': (rad, rp, Vector((0, 0, 1))), 'gun': (gun, g0, Vector((0, 0, 1)))}
    return parts, meta

# ================================================================ PATROL BOAT
def patrol():
    obs = []
    st = [(-20, 3.0, 3.5), (-14, 3.3, 3.8), (-4, 3.4, 3.9), (6, 3.2, 3.8), (12, 2.4, 3.3), (16, 1.4, 2.6), (19, .4, 1.6), (20.5, .1, 1.0)]
    keel = lambda y: interp([(-20, 1.0), (-10, 1.6), (8, 1.9), (20.5, 1.2)], y)
    rake = lambda y: interp([(10, 0), (20.5, 2.2)], y)
    sheer = lambda y: interp([(-20, 2.8), (4, 2.9), (14, 3.5), (20.5, 4.7)], y)
    # deep-V: the generic section with a low bilge reads as a planing hull once the draft is shallow
    def ring(y, bw, bd):
        D = keel(y); H = sheer(y); rk = rake(y)
        pts = [(0, -D), (bw * .45, -D * .62), (bw * .85, -.35), (bw * .9, -.33), (bw, .5), (bw, .52), (bw + (bd - bw) * .5, H * .6), (bd, H)]
        full = pts + [(-x, z) for (x, z) in reversed(pts[1:])]
        return [Vector((x, y + rk * max(0, (z + D) / (H + D)) ** 1.2, z)) for (x, z) in full]
    rings = [ring(*s) for s in st]
    obs.append(loft('pb_hull', rings, lambda co: RED if co.z < -.34 else BOOT if co.z < .51 else HULL, split=40))
    for sd in (-1, 1):   # spray rails
        obs.append(tube('pb_rail', [(sd * 3.2, -16, .1), (sd * 3.3, 0, .15), (sd * 2.4, 13, .5)], [.09, .09, .06], 5, HULL))
    ys = [-19.8 + i * 2 for i in range(20)]
    V, F = [], []
    for y in ys:
        bd = interp([(s[0], s[2]) for s in st], y) - .1; z = sheer(y) + .03
        V += [(-bd, y, z), (bd, y, z)]
    for i in range(len(ys) - 1):
        a = i * 2; F.append((a, a + 1, a + 3, a + 2))
    obs.append(mk('pb_deck', V, F, DECKG, split=20, smooth=False))
    obs.append(tbox('pb_dh', (0, -4, 2.85), (2.7, 6.5), (2.5, 6.2), 1.5, LIGHT))
    obs.append(tbox('pb_wh', (0, 2, 2.9), (2.7, 4.2), (2.3, 3.5), 2.4, LIGHT))
    obs.append(tbox('pb_whw', (0, 2.4, 5.3), (2.3, 3.1), (2.55, 3.4), 1.0, GLASS))
    obs.append(tbox('pb_whr', (0, 2.2, 6.3), (2.7, 3.7), (2.5, 3.5), .25, LIGHT))
    obs.append(box('pb_fbw', (0, 0.2, 6.9), 1.8, 1.8, .35, LIGHT))
    for sd in (-1, 1):
        obs.append(box('pb_sw', (sd * 2.62, -.2, 4.4), .05, 1.6, .5, GLASS))
    obs.append(tbox('pb_mast', (0, 0.5, 6.55), (.35, .35), (.12, .12), 4.0, DARK))
    obs.append(cyl('pb_yd', (-1.6, .5, 9), (1.6, .5, 9), .05, .05, 5, DARK))
    obs.append(ball('pb_dome', (0, 3.6, 6.9), .45, WHITE, u=10, vseg=6))
    # inflatable + outboard at the stern, mg mount aft
    obs.append(PK.body('pb_rhib', [(-17 + f * 4.6, w * .95, w * .4, w * .4, 3.3, 3) for (f, w) in ((0, .8), (.2, 1), (.8, 1), (1, .3))], J_R, 10, 0))
    obs.append(cyl('pb_mg', (0, -10, 2.9), (0, -10, 4.0), .15, .15, 6, DARK))
    obs.append(cyl('pb_mgb', (0, -10, 4.0), (0, -12.2, 4.1), .06, .06, 5, DARK))
    rp = Vector((0, .5, 10.5))
    rad = join([box('pbr_a', (0, .6, rp.z + .2), 1.0, .06, .12, DARK), cyl('pbr_p', rp, rp + Vector((0, 0, .15)), .1, .1, 6, DARK)], 'pb_radar')
    g0 = Vector((0, 12.5, sheer(12.5) + .03))
    obs.append(cyl('pb_tub', g0 + Vector((0, 0, -.3)), g0 + Vector((0, 0, .25)), 1.3, 1.3, 14, LIGHT))
    g0 = g0 + Vector((0, 0, .25))
    gun = join([cyl('pbg_r', g0, g0 + Vector((0, 0, .5)), .7, .6, 10, LIGHT), tbox('pbg_h', (0, g0.y, g0.z + .5), (.6, .8), (.4, .55), .7, LIGHT),
                cyl('pbg_b', g0 + Vector((0, .5, .85)), g0 + Vector((0, 3.0, .85)), .08, .06, 6, DARK)], 'pb_gun')
    meta = {'guns': [PK.T3(g0)], 'L': 42, 'B': 7}
    parts = {'hull': (join(obs, 'pb_all'), Vector((0, 0, 0)), None), 'radar': (rad, rp, Vector((0, 0, 1))), 'gun': (gun, g0, Vector((0, 0, 1)))}
    return parts, meta

SHIPS = [('carrier', carrier, 6.0), ('destroyer', destroyer, 2.5), ('patrol', patrol, 1.2)]

def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    only = os.environ.get('SHIP_ONLY')
    samples = int(os.environ.get('SHIP_AO', 32))
    kit, META = {}, {}
    for key, fn, dist in SHIPS:
        if only and key not in only.split(','): continue
        for ob in list(bpy.context.scene.objects): ob.hide_render = True
        parts, meta = fn()
        obs = [ob for (ob, pv, ax) in parts.values()]
        for ob in obs: ob.hide_render = False
        tri = sum(len(f.vertices) - 2 for o in obs for f in o.data.polygons)
        print(key, tri, 'tris', sum(len(o.data.vertices) for o in obs), 'verts', flush=True)
        if samples > 0: PK.bake(obs, samples, dist)
        for ob in obs: ob.hide_render = True
        pm = {}
        for name, (ob, pv, ax) in parts.items():
            kit[key + '.' + name] = PK.pack(ob, pv)
            pm[name] = {'pv': PK.T3(pv), 'ax': PK.T3(ax) if ax is not None else None}
        META[key] = dict(meta, parts=pm)
    js = ('// Generated by tools/blender/shipkit.py in Blender ' + bpy.app.version_string + '. Do not edit by hand.\n'
          '// Original warships for SKY LANCERS: the fleet carrier CV-07, an escort destroyer and a patrol boat. SHIPS["<ship>.<part>"]\n'
          '// holds quantised positions (p, lo..hi), normals (N), baked ambient occlusion (a), a material class per vertex (k, see\n'
          '// SHIP_CLASSES) and triangles (i); positions are relative to the part pivot. SHIP_META gives each part\'s pivot (pv) plus\n'
          '// the CIWS mounts, gun mounts, catapults, arresting wires and the landing lane. three.js axes: bow -Z, up +Y, starboard +X, metres.\n'
          'export const SHIP_CLASSES=' + json.dumps(CLASSES) + ';\n'
          'export const SHIPS=' + json.dumps(kit, separators=(',', ':')) + ';\n'
          'export const SHIP_META=' + json.dumps(META, separators=(',', ':')) + ';\n')
    path = os.environ.get('SHIP_OUT') or os.path.join(K.ROOT, 'js', 'chars3d', 'ships.js')
    with open(path, 'w') as f: f.write(js)
    print('ships.js', len(js) // 1024, 'KB')

if __name__ == '__main__':
    main()
