# Pixel Arcade surf kit, built in Blender (bpy 5.x):  python3 tools/blender/surfkit.py  -> js/chars3d/surfers.js
# The athletes and craft of SWELL GUARD (surf/): four original surfers sculpted as rigid parts with the pivot at each joint
# (hips, abdomen, chest, neck, head, upper arm, forearm, hand, thigh, shin, foot) so the game can crouch, carve, grab rails
# and tumble them; shaped surfboards (a thruster shortboard, a swallow-tail fish, a red rescue paddleboard) lofted from a
# planform, rocker and rail profile with real fin clusters; and the lifeguard rescue jet ski with its towed rescue sled.
# Bodies are unions of ellipsoids and Skin-modifier limbs fused by a voxel remesh, then painted per vertex into palette
# slots by clothing rules (rash vest, full wetsuit, springsuit, boardshorts) so one sculpt dresses four ways. Hair, lips,
# eyes, sunglasses, waistbands and zips are separate pieces. Ambient occlusion is baked in Cycles into vertex colours.
# Left limbs only: the game mirrors them. Authoring axes: x = the surfer's left, y = up, z = forward (three.js axes).
# The skeleton matches surf/rig.js REST so the game's poses and leg IK drive these parts unchanged.
#   python3 tools/blender/surfkit.py guard kaia   builds just those into $SURF_OUT (a scratch preview file).
import bpy, bmesh, sys, os, math, json, random
from mathutils import Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import charkit as K
import brawlkit as BK
from brawlkit import sph, cyl, torus, box, lathe, prism, fin, skin, fuse, deform, cut, dec, joinall, both, ico

SKIN_, SUIT, SHORTS, TRIM, HAIR, DARK, WHITE, ACC, LIP = range(9)
PI = math.pi
PARTS = {}
META = {}

# skeleton (rest pose, metres): identical to surf/rig.js REST
REST = {'root': (0, .93, 0), 'spine': (0, 1.03, 0), 'chest': (0, 1.22, -.01), 'neck': (0, 1.5, -.01), 'head': (0, 1.57, 0),
        'shL': (.19, 1.44, -.01), 'elL': (.21, 1.15, -.01), 'haL': (.22, .89, 0), 'hipL': (.095, .92, 0), 'knL': (.1, .49, .01), 'ftL': (.1, .07, -.02)}
def rel(a, b): return tuple(REST[a][i] - REST[b][i] for i in range(3))

def paint(ob, rule):
    """per-vertex palette slot from a rule(p) in authoring axes (or a constant)."""
    at = ob.data.attributes.get('slot') or ob.data.attributes.new('slot', 'INT', 'POINT')
    for v, d in zip(ob.data.vertices, at.data):
        d.value = rule(BK.A(v.co)) if callable(rule) else rule
    return ob

def part(name, pieces, flat=False, dy=0.0):
    obs = []
    for it in pieces:
        if dy:
            for v in it[1].data.vertices: v.co.z += dy          # authoring y is Blender z
        rule, ob = it[0], it[1]
        if len(it) > 2 and it[2]: dec(ob, it[2])
        paint(ob, rule); obs.append(ob)
    o = joinall(obs); o.name = name
    PARTS[name] = (o, flat)
    return o

# ---------------------------------------------------------------- clothing rules
# wear: top in none | vest (short-sleeve rash vest) | full (full wetsuit) | spring (short arms + legs)
#       bottom in shorts | full | spring | bikini
def rule_torso(w, part_):
    top = w['top']
    def r(p):
        if top == 'none':
            if w.get('fem') and part_ == 'chest' and .02 < p.y < .16 and p.z > .02: return TRIM      # bikini top band
            return SKIN_
        if top in ('full', 'spring') and part_ == 'chest' and p.y > .19 and p.z > .02 and abs(p.x) < .13: return TRIM   # yoke
        return SUIT
    return r

def rule_hips(w):
    b = w['bottom']
    def r(p):
        if b == 'shorts': return SHORTS
        if b == 'bikini': return SHORTS if p.y < .02 and (abs(p.x) < .13 or p.y < -.06) else SKIN_
        return SUIT
    return r

# limbs get a crisp hem: the fused limb is cut in two at the hem height and each half painted solid
def hem(ob, thr, up, lo):
    if up == lo: return [(up, ob)]
    o2 = K.copy_obj(ob, ob.name + 'h')
    cut(ob, (0, thr, 0), (0, -1, 0)); cut(o2, (0, thr, 0), (0, 1, 0))
    return [(up, ob), (lo, o2)]

def hem_armU(w):
    t = w['top']
    return (-.06, SUIT, SUIT) if t == 'full' else (-.13, SUIT, SKIN_) if t in ('spring', 'vest') else (0, SKIN_, SKIN_)
def hem_armF(w): return (-.235, SUIT, SKIN_) if w['top'] == 'full' else (0, SKIN_, SKIN_)
def hem_thigh(w):
    b = w['bottom']
    return (0, SUIT, SUIT) if b == 'full' else (-.27, SUIT, SKIN_) if b == 'spring' else (-.36, SHORTS, SKIN_) if b == 'shorts' else (0, SKIN_, SKIN_)
def hem_shin(w): return (-.37, SUIT, SKIN_) if w['bottom'] == 'full' else (0, SKIN_, SKIN_)

# ---------------------------------------------------------------- anatomy
class Body:
    def __init__(s, fem=False, k=1.0, chest=1.0):
        s.fem = fem; s.k = k; s.chest = chest

def hips_part(B, w):
    f, k = B.fem, B.k
    hw = .152 if f else .14
    obs = [sph((0, -.02, -.005), (hw, .12, .1)), sph((0, .08, 0), (.13, .09, .09))]
    for s in (1, -1):
        obs += [sph((s * .095, -.05, 0), (.088, .09, .09)), sph((s * .07, -.05, -.06), (.085 if f else .075, .085, .07))]
    body = fuse(obs, .012, 10, 520)
    pieces = [(rule_hips(w), body)]
    if w['bottom'] == 'shorts':
        band = torus((0, .055, 0), .136, .012, s=(1, 1.2, .74), seg=24, rseg=5)
        pieces.append((TRIM, band))
        pieces += [(WHITE, cyl((.012, .05, .1), (.02, -.02, .106), .0045, .004, 5)), (WHITE, cyl((-.012, .05, .1), (-.02, -.02, .106), .0045, .004, 5))]
        # board-short leg cuffs flare out of the hips into the thighs (drawn on the thigh part); a logo patch on the leg
    if w['bottom'] in ('full', 'spring'):
        pieces.append((DARK, box((0, .02, -.112), (.012, .14, .006), seg=1)))                          # back zip runs down from the chest
    return part(w['id'] + 'Hips', pieces)

def spine_part(B, w):
    obs = [sph((0, .09, 0), (.128 if not B.fem else .118, .14, .088)), sph((0, .02, 0), (.126, .08, .082))]
    body = fuse(obs, .011, 12, 420)
    pieces = [(rule_torso(w, 'spine'), body)]
    if w['top'] in ('full', 'spring'): pieces.append((DARK, box((0, .1, -.1), (.012, .2, .006), seg=1)))
    return part(w['id'] + 'Spine', pieces)

def chest_part(B, w):
    f = B.fem; c = B.chest
    obs = [sph((0, .08, -.005), (.15 * c if not f else .138, .17, .1)), sph((0, .2, -.02), (.145 * c if not f else .13, .1, .09))]
    for s in (1, -1):
        obs += [sph((s * .09, .26, -.025), (.075 if not f else .065, .045, .058)),                       # traps
                sph((s * .115, .06, -.02), (.06, .11, .07))]                                           # lats
        if f: obs.append(sph((s * .068, .085, .075), (.068, .062, .058)))
        else: obs.append(sph((s * .07, .135, .05), (.072, .05, .032)))                               # pecs
    body = fuse(obs, .011, 12, 620)
    pieces = [(rule_torso(w, 'chest'), body)]
    if w['top'] in ('full', 'spring'):
        pieces.append((TRIM, torus((0, .29, -.005), .07, .011, s=(1, 1, .9), seg=18, rseg=5)))           # neck seal
        pieces.append((DARK, box((0, .12, -.112), (.012, .26, .006), seg=1)))
        pieces.append((ACC, box((.08, .14, .108), (.05, .02, .006), rot=(-.4, .3, 0), seg=1)))          # chest logo
    if w['top'] == 'vest':
        pieces.append((TRIM, torus((0, .285, -.005), .07, .01, s=(1, 1, .9), seg=18, rseg=5)))
        pieces.append((WHITE, box((0, .16, -.118), (.09, .035, .006), rot=(.25, 0, 0), seg=1)))          # GUARD panel on the back
        pieces.append((ACC, prism([(0, .02), (-.016, -.006), (-.006, -.006), (-.006, -.02), (.006, -.02), (.006, -.006), (.016, -.006)], .006, (-.075, .15, .113), rot=(-.35, -.3, 0))))  # cross badge
    if w['top'] == 'none' and f:
        pieces.append((TRIM, cyl((-.05, .13, .1), (.05, .13, .1), .006, .006, 5)))
    return part(w['id'] + 'Chest', pieces)

def neck_part(B, w):
    r = .052 if B.fem else .06
    n = fuse([cyl((0, -.05, -.005), (0, .08, .012), r * 1.05, r * .92, 14), sph((0, -.02, -.01), (r * 1.6, .03, r * 1.3))], .009, 3, 160)
    return part(w['id'] + 'Neck', [((lambda p: SUIT if p.y < .03 else SKIN_) if w['top'] == 'full' else SKIN_, n)])

def head_part(B, w):
    f = B.fem
    obs = [sph((0, .135, -.008), (.093, .112, .104)),                       # cranium
           sph((0, .07, .028), (.072 if f else .078, .062, .078)),          # jaw
           sph((0, .028, .066), (.028, .024, .026)),                        # chin
           sph((0, .11, .098), (.014, .026, .02)), sph((0, .094, .108), (.018, .011, .012))]   # nose bridge + tip
    for s in (1, -1):
        obs += [sph((s * .045, .088, .064), (.034, .028, .03)),             # cheeks
                sph((s * .093, .118, -.005), (.012, .03, .021)),           # ears
                sph((s * .035, .158, .083), (.034, .011, .016))]           # brow
    h = fuse(obs, .0065, 4, 1100)
    pieces = [(SKIN_, h)]
    # eyes: whites, irises with a dark pupil, set into the sockets; lips; brows from hair colour
    for s in (1, -1):
        pieces += [(WHITE, sph((s * .034, .134, .083), (.015, .011, .008), seg=10, rings=6)),
                   (DARK, sph((s * .034, .134, .09), (.0075, .0085, .004), seg=8, rings=5)),
                   (HAIR, box((s * .036, .155, .094), (.022, .0045, .007), rot=(0, s * .25, s * .05), seg=1))]
    pieces.append((LIP, sph((0, .052, .088), (.022, .007, .01), seg=10, rings=5)))
    if w.get('shades'):
        for s in (1, -1): pieces.append((DARK, sph((s * .036, .136, .1), (.028, .019, .009), seg=12, rings=6)))
        pieces += [(DARK, box((0, .144, .104), (.025, .006, .006), seg=1)),
                   (DARK, cyl((.062, .142, .09), (.095, .14, .0), .004, .004, 5)), (DARK, cyl((-.062, .142, .09), (-.095, .14, .0), .004, .004, 5))]
    pieces += hair(w['hair'], f)
    return part(w['id'] + 'Head', pieces, dy=-.022)

def scalp_cap(k=1.0, front=.0, low=.07):
    """a solid cap of hair over the cranium: an ellipsoid cut at the forehead and above the ears."""
    c = sph((0, .142, -.016), (.1 * k, .122 * k, .114 * k), seg=26, rings=18)
    cut(c, (0, .185 - front, .075), (0, -.32, .95))
    cut(c, (0, low + .03, 0), (0, -1, 0))
    cut(c, (0, low + .06, .05), (0, -.7, .7))
    return c

def hair(style, fem):
    out = []
    if style == 'crop':
        out += [(HAIR, scalp_cap(1.0)), (HAIR, sph((0, .225, .03), (.075, .045, .07), seg=14, rings=8))]
    elif style == 'pony':
        c = scalp_cap(1.04, low=.05)
        tail = skin([([(0, .19, -.1), (0, .16, -.15), (0, .07, -.17), (0, -.04, -.16), (0, -.12, -.13)], [.034, .042, .038, .026, .008], None)], sub=2)
        fringe = skin([([(-.06, .2, .07), (-.02, .19, .1), (.04, .17, .1), (.08, .13, .085)], [.02, .022, .018, .008], None)], sub=1)
        out += [(HAIR, c), (HAIR, dec(tail, 300)), (HAIR, fringe), (ACC, torus((0, .165, -.14), .03, .008, rot=(1.2, 0, 0), seg=12, rseg=4))]
    elif style == 'shag':
        c = scalp_cap(1.08, front=-.01, low=.05)
        rnd = random.Random(4); strands = []
        for i in range(14):
            a = -2.4 + i / 13 * 4.8
            x0, z0 = math.sin(a) * .1, math.cos(a) * .1 - .01
            if z0 > .06 and abs(x0) < .04: continue
            L = .09 + rnd.random() * .05
            strands.append(([(x0 * .8, .2, z0 * .8), (x0 * 1.15, .13, z0 * 1.12), (x0 * 1.2, .13 - L, z0 * 1.15 + (.02 if z0 > 0 else -.01))], [.03, .022, .006], None))
        for x in (-.05, -.01, .035, .07):
            strands.append(([(x * .6, .21, .05), (x, .19, .1), (x * 1.3 + .02, .15, .11)], [.024, .018, .005], None))
        out += [(HAIR, c), (HAIR, dec(skin(strands, sub=1), 700))]
    elif style == 'curls':
        c = fuse([scalp_cap(1.04, low=.065), sph((0, .14, -.016), (.1, .12, .112))] + [sph((math.sin(a) * .085 * rr, .2 + math.cos(a * 1.7) * .02 + (1 - rr) * .04, math.cos(a) * .085 * rr - .01), .03)
                                               for rr in (1.0, .6) for a in [i / (11 if rr == 1 else 6) * 2 * PI for i in range(11 if rr == 1 else 6)]], .007, 2, 700, .01, .012)
        cut(c, (0, .185, .075), (0, -.32, .95)); cut(c, (0, .095, 0), (0, -1, 0))
        out.append((HAIR, c))
    return out

def armU_part(B, w):
    k = .9 if B.fem else 1.0
    e = rel('elL', 'shL')
    a = skin([([(0, .04, 0), (e[0] * .3, e[1] * .3, 0), (e[0] * .7, e[1] * .72, 0), e], [.085 * k, .08 * k, .068 * k, .06 * k], None)])
    d = sph((.008, -.02, 0), (.054 * k, .066 * k, .054 * k))
    b = sph((.01, -.15, .02), (.04 * k, .07 * k, .04 * k))
    o = fuse([a, d, b], .008, 4, 360)
    pieces = hem(o, *hem_armU(w))
    if w['top'] in ('vest', 'spring'): pieces.append((TRIM, torus((.016, -.128, 0), .046 * k, .006, seg=14, rseg=4)))
    return part(w['id'] + 'ArmU', pieces)

def armF_part(B, w):
    k = .88 if B.fem else 1.0
    h = rel('haL', 'elL')
    o = fuse([skin([([(0, .03, 0), (h[0] * .3, h[1] * .3, .006), (h[0], h[1] - .02, h[2])], [.064 * k, .066 * k, .046 * k], None)]), sph((0, 0, 0), .04 * k)], .007, 3, 260)
    pieces = hem(o, *hem_armF(w))
    if w.get('watch'): pieces.append((DARK, torus((h[0], h[1] * .88, h[2]), .03, .008, seg=14, rseg=4)))
    if w['top'] == 'full': pieces.append((TRIM, torus((h[0], h[1] * .9, h[2]), .029, .005, seg=14, rseg=4)))
    return part(w['id'] + 'ArmF', pieces)

def hand_part(B, w):
    k = .9 if B.fem else 1.0
    obs = [sph((0, -.045, 0), (.02 * k, .048 * k, .04 * k)), sph((0, -.005, 0), (.022 * k, .03 * k, .028 * k)), sph((.002, -.098, .004), (.016 * k, .035 * k, .036 * k))]
    th = skin([([(-.006, -.03, .028), (-.012, -.06, .045), (-.012, -.085, .05)], [.019 * k, .016 * k, .012 * k], None)], sub=1)
    o = fuse(obs + [th], .005, 3, 220)
    return part(w['id'] + 'Hand', [(SKIN_, o)])

def thigh_part(B, w):
    k = 1.04 if B.fem else 1.0
    kn = rel('knL', 'hipL')
    t = skin([([(0, .03, 0), (0, -.15, .012), (kn[0], kn[1] * .75, kn[2]), (kn[0], kn[1] - .025, kn[2])], [.112 * k, .11 * k, .092 * k, .078 * k], None)])
    q = sph((0, -.2, .035), (.06 * k, .13, .055)), sph((.03, -.18, -.02), (.05 * k, .12, .05))
    o = fuse([t, *q], .009, 4, 380)
    pieces = hem(o, *hem_thigh(w))
    if w['bottom'] == 'shorts':
        cuff = lathe([(.084 * k, -.27), (.094 * k, -.33), (.09 * k, -.365), (.07 * k, -.36)], seg=18)
        pieces.append((SHORTS, cuff))
        pieces.append((TRIM, box((.07, -.2, 0), (.006, .08, .03), rot=(0, 0, .12), seg=1)))
    if w['bottom'] == 'spring': pieces.append((TRIM, torus((0, -.27, .005), .07 * k, .007, seg=16, rseg=4)))
    return part(w['id'] + 'Thigh', pieces)

def shin_part(B, w):
    a = rel('ftL', 'knL')
    s = skin([([(0, .03, 0), (0, -.13, -.022), (a[0], a[1] * .75, a[2] * .8), (a[0], a[1] + .02, a[2])], [.08, .086, .058, .048], None)])
    kc = sph((0, -.01, .035), (.035, .04, .025)); kj = sph((0, .0, 0), (.052, .06, .056))
    o = fuse([s, kc, kj], .008, 4, 320)
    pieces = hem(o, *hem_shin(w))
    if w['bottom'] == 'full': pieces.append((TRIM, torus((a[0], a[1] * .88, a[2] * .88), .036, .005, seg=14, rseg=4)))
    return part(w['id'] + 'Shin', pieces)

def foot_part(B, w):
    k = .92 if B.fem else 1.0
    obs = [sph((0, -.03, -.035), (.033 * k, .038, .045)), sph((0, -.04, .05), (.042 * k, .03, .085)), sph((.004, -.052, .138), (.04 * k, .018, .035))]
    for x in (-.025, -.008, .009, .025): obs.append(sph((x * k, -.05, .17), (.011, .012, .014)))
    obs.append(sph((0, .0, -.01), (.032, .04, .036)))
    o = fuse(obs, .0055, 3, 300)
    deform(o, lambda p: Vector((p.x, max(p.y, -.07), p.z)))
    return part(w['id'] + 'Foot', [(SKIN_, o)])

def surfer(w):
    B = Body(w.get('fem', False), chest=w.get('chest', 1.0))
    hips_part(B, w); spine_part(B, w); chest_part(B, w); neck_part(B, w); head_part(B, w)
    armU_part(B, w); armF_part(B, w); hand_part(B, w); thigh_part(B, w); shin_part(B, w); foot_part(B, w)
    META[w['id']] = {'fem': int(B.fem), 'wear': [w['top'], w['bottom']], 'hair': w['hair']}

SURFERS = {
    'guard': dict(id='guard', top='vest', bottom='shorts', hair='crop', shades=True, watch=True, chest=1.04),
    'kaia': dict(id='kaia', top='full', bottom='full', hair='pony', fem=True),
    'moss': dict(id='moss', top='none', bottom='shorts', hair='shag', chest=.98),
    'renzo': dict(id='renzo', top='spring', bottom='spring', hair='curls', chest=1.06, watch=True),
}

# ---------------------------------------------------------------- surfboards
# a board is lofted along z (nose +z), deck up. Slots: SUIT deck, SHORTS bottom, TRIM rail band, ACC nose/rail stripes,
# WHITE stringer, DARK fins, tail pad and leash plug.
def board_mesh(L, W, T, plan, rock, tail="squash", nu=40, nv=16):
    bm = bmesh.new(); rows = []
    for i in range(nu + 1):
        u = i / nu
        w = max(plan(u) * W / 2, .004); r = rock(u); t = T * (.3 + .7 * math.sin(PI * min(.985, max(.02, u))) ** .5)
        ring = []
        for j in range(nv):
            ph = j / nv * 2 * PI; c, s = math.cos(ph), math.sin(ph)
            x = w * math.copysign(abs(c) ** .5, c)
            y = r + (t * .55 * (abs(s) ** .85) if s > 0 else -t * .4 * (abs(s) ** .45))
            z = (u - .5) * L
            if tail == 'swallow' and u < .1:                         # swallow tail: pull the centre forward
                z += (1 - min(1, abs(x) / (w + 1e-6) * 1.6)) * (.1 - u) * L * .9
            ring.append(bm.verts.new(BK.B((x, y, z))))
        rows.append(ring)
    for a, b in zip(rows, rows[1:]):
        for j in range(nv):
            k = (j + 1) % nv
            bm.faces.new((a[j], a[k], b[k], b[j]))
    for ring in (rows[0], rows[-1]):
        c = bm.verts.new(sum((v.co for v in ring), Vector()) / len(ring))
        for j in range(nv): bm.faces.new((ring[j], ring[(j + 1) % nv], c))
    me = bpy.data.meshes.new('board'); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new('board', me); bpy.context.scene.collection.objects.link(ob)
    BK.fix_normals(ob)
    for p in me.polygons: p.use_smooth = True
    return ob

def board_rule(L, W, T, stripes=(), rescue=False):
    def r(p):
        u = p.z / L + .5
        if p.y < -T * .05: return SHORTS
        for a, b in stripes:
            if a < u < b: return ACC
        if abs(p.x) < .006 and p.y > 0: return WHITE
        return SUIT
    return r

def fin_piece(x, z, h, base, rake=.35, toe=0.0, cant=0.0, thick=.008):
    """a raked surf fin hanging under the board at (x, z)."""
    pts = [(0, 0, base * .5), (0, 0, -base * .5), (0, -h * .9, -base * .5 - h * rake), (0, -h, -base * .4 - h * rake * 1.05), (0, -h * .55, base * .05)]
    o = fin([(px, py, pz) for px, py, pz in pts], thick)
    for v in o.data.vertices:
        p = BK.A(v.co)
        # cant (tilt outwards) and toe (angle in toward the nose)
        x0 = p.x * math.cos(cant) - p.y * math.sin(cant); y0 = p.x * math.sin(cant) + p.y * math.cos(cant)
        xz = x0 * math.cos(toe) + p.z * math.sin(toe); zz = -x0 * math.sin(toe) + p.z * math.cos(toe)
        v.co = BK.B((xz + x, y0, zz + z))
    return o

def board(id, L, W, T, kind):
    if kind == 'short':
        plan = lambda u: (.42 + .58 * math.sin(min(1, u / .45) * PI / 2) ** .7) if u < .45 else max(0, math.cos((u - .45) / .55 * PI / 2)) ** .58
        rock = lambda u: .14 * (max(u - .6, 0) / .4) ** 2 + .04 * (max(.2 - u, 0) / .2) ** 2
        ob = board_mesh(L, W, T, plan, rock)
        fins = [fin_piece(0, -L * .44, .11, .1), fin_piece(.16 * W / .5, -L * .38, .115, .105, toe=-.06, cant=-.1), fin_piece(-.16 * W / .5, -L * .38, .115, .105, toe=.06, cant=.1)]
        stripes = [(.8, .83), (.86, .875)]
    elif kind == 'fish':
        plan = lambda u: (.62 + .38 * math.sin(min(1, u / .4) * PI / 2) ** .6) if u < .4 else max(0, math.cos((u - .4) / .6 * PI / 2)) ** .5
        rock = lambda u: .09 * (max(u - .62, 0) / .38) ** 2 + .025 * (max(.2 - u, 0) / .2) ** 2
        ob = board_mesh(L, W, T, plan, rock, tail='swallow')
        fins = [fin_piece(.17 * W / .5, -L * .4, .12, .17, rake=.18, toe=-.05, cant=-.08), fin_piece(-.17 * W / .5, -L * .4, .12, .17, rake=.18, toe=.05, cant=.08)]
        stripes = [(.55, .6)]
    else:  # rescue paddleboard: long, thick, round nose, single big fin and grab handles along the rails
        plan = lambda u: (.55 + .45 * math.sin(min(1, u / .3) * PI / 2) ** .6) if u < .3 else (1 if u < .6 else max(0, math.cos((u - .6) / .4 * PI / 2)) ** .45)
        rock = lambda u: .2 * (max(u - .72, 0) / .28) ** 2 + .03 * (max(.15 - u, 0) / .15) ** 2
        ob = board_mesh(L, W, T, plan, rock)
        fins = [fin_piece(0, -L * .42, .16, .16, rake=.3, thick=.012)]
        stripes = [(.42, .5)]
    pieces = [(board_rule(L, W, T, stripes), ob)]
    for f in fins: pieces.append((DARK, f))
    # traction pad on the tail with a kick, and the leash plug
    if kind != 'rescue':
        pad = box((0, T * .55, -L * .38), (W * .3, .006, L * .1), bevel=.004, seg=1)
        kick = box((0, T * .55 + .015, -L * .44), (W * .26, .018, .02), bevel=.008, seg=2)
        pieces += [(DARK, pad), (DARK, kick), (DARK, cyl((0, T * .5, -L * .475), (0, T * .62, -L * .475), .012, .012, 8))]
    else:
        for s in (1, -1):
            for z in (-.12, .12):
                pieces.append((ACC, torus((s * (W * .5 + .02), T * .2, z * L), .05, .01, s=(.6, 1, 1.8), seg=12, rseg=4)))
        pieces.append((DARK, box((0, T * .56, -L * .05), (W * .36, .006, L * .32), bevel=.004, seg=1)))      # deck pad for kneeling
    part(id, pieces)
    META[id] = {'L': L, 'W': W, 'T': T}

# ---------------------------------------------------------------- rescue jet ski + sled
def loft(sections, name='loft', close=True):
    """sections: [(z, [(x, y), ...])] closed rings (same count) lofted along z (authoring axes)."""
    bm = bmesh.new(); rows = []
    for z, ring in sections:
        rows.append([bm.verts.new(BK.B((x, y, z))) for x, y in ring])
    n = len(rows[0])
    for a, b in zip(rows, rows[1:]):
        for j in range(n):
            k = (j + 1) % n
            bm.faces.new((a[j], a[k], b[k], b[j]))
    if close:
        for ring in (rows[0], rows[-1]):
            c = bm.verts.new(sum((v.co for v in ring), Vector()) / n)
            for j in range(n): bm.faces.new((ring[j], ring[(j + 1) % n], c))
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob)
    BK.fix_normals(ob)
    for p in me.polygons: p.use_smooth = True
    return ob

def hull_ring(w, h, deck, vee, n=20):
    """a jet-ski hull section: a V bottom, chines, flared sides and a crowned deck."""
    pts = []
    for j in range(n):
        a = j / n * 2 * PI; c, s = math.cos(a), math.sin(a)
        if s >= 0: x = w * math.copysign(abs(c) ** .6, c); y = deck + h * .25 * s ** 2
        else: x = w * math.copysign(abs(c) ** .35, c) * (1 - .25 * abs(s)); y = deck * (1 - abs(s) ** .8) - vee * abs(s) ** 1.6 * (1 - abs(c) * .6)
        pts.append((x, y))
    return pts

def jetski():
    secs = []
    for i in range(15):
        u = i / 14
        z = -1.4 + u * 2.95
        w = .5 * (.86 + .14 * math.sin(min(1, u / .6) * PI / 2)) if u < .7 else .5 * max(0, math.cos((u - .7) / .3 * PI / 2)) ** .7 + .02
        deck = .42 + .1 * max(0, u - .55) * 2 + .05 * math.sin(u * PI)
        vee = .26 * (.6 + .4 * u) * (1 if u < .92 else (1 - u) / .08 + .2)
        lift = .3 * max(0, u - .78) ** 2 * 6
        secs.append((z, [(x, y + lift) for x, y in hull_ring(max(w, .03), .12, deck, vee)]))
    hull = loft(secs, 'hull')
    def hr(p):
        if p.y < .16: return SHORTS            # red lower hull
        if p.y < .26 and p.z > -1.3: return ACC # yellow rub strip
        return SUIT                            # white deck
    seat = fuse([sph((0, .62, -.45), (.2, .1, .5)), sph((0, .6, -.05), (.18, .09, .25))], .02, 4, 400)
    cowl = fuse([sph((0, .62, .55), (.34, .16, .42)), sph((0, .58, .95), (.3, .1, .35))], .02, 4, 420)
    cut(cowl, (0, .5, 0), (0, -1, 0))
    column = cyl((0, .62, .35), (0, .9, .22), .06, .05, 10)
    glass = fuse([sph((0, .86, .42), (.2, .12, .03))], .012, 2, 120)
    deck = box((0, .52, -1.0), (.46, .03, .52), bevel=.02, seg=2)
    foot = both(lambda: box((.36, .49, -.2), (.12, .03, .9), bevel=.015, seg=1))
    nozzle = cyl((0, .2, -1.45), (0, .2, -1.55), .1, .085, 12)
    lights = both(lambda: sph((.22, .6, 1.08), (.06, .03, .04), seg=8, rings=5))
    tow = cyl((0, .55, -1.38), (0, .62, -1.52), .025, .02, 8)
    rails = both(lambda: cyl((.38, .58, -1.35), (.38, .58, -.7), .018, .018, 6))
    part('jetski', [(hr, hull), (DARK, seat), (SUIT, cowl), (DARK, column), (DARK, glass), (DARK, deck), (DARK, foot[0]), (DARK, foot[1]),
                    (DARK, nozzle), (WHITE, lights[0]), (WHITE, lights[1]), (DARK, tow), (TRIM, rails[0]), (TRIM, rails[1])])
    # handlebar on its own pivot (steering)
    bar = joinall([cyl((-.32, 0, 0), (.32, 0, 0), .018, .018, 8), cyl((.24, 0, 0), (.36, 0, 0), .028, .028, 8), cyl((-.24, 0, 0), (-.36, 0, 0), .028, .028, 8), box((0, .02, 0), (.18, .05, .08), bevel=.015, seg=1)])
    part('jetskiBars', [(DARK, bar)])
    META['jetski'] = {'bars': [0, .92, .2], 'seat': [0, .68, -.35], 'sled': [0, .5, -1.55], 'L': 2.95}
    # rescue sled: a flat foam board with handles, towed behind
    plan = lambda u: (.7 + .3 * math.sin(min(1, u / .3) * PI / 2)) if u < .7 else max(0, math.cos((u - .7) / .3 * PI / 2)) ** .5
    sl = board_mesh(1.6, .95, .09, plan, lambda u: .1 * (max(u - .7, 0) / .3) ** 2, nu=24, nv=14)
    pieces = [(lambda p: ACC if abs(p.z) < .12 and p.y > 0 else (SHORTS if p.y < 0 else SUIT), sl)]
    for s in (1, -1):
        pieces.append((DARK, torus((s * .49, .05, -.1), .3, .016, s=(.22, 1, 1.9), seg=16, rseg=4)))
    pieces.append((DARK, cyl((0, .05, .8), (0, .05, 1.2), .012, .012, 5)))
    part('jetskiSled', pieces)
    META['jetskiSled'] = {'L': 1.6}

def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    want = [a for a in sys.argv[1:] if not a.startswith('-')]
    for n, w in SURFERS.items():
        if not want or n in want: surfer(w)
    if not want or 'craft' in want:
        board('boardShort', 1.86, .5, .062, 'short')
        board('boardFish', 1.66, .54, .065, 'fish')
        board('boardRescue', 3.0, .62, .11, 'rescue')
        jetski()
    obs = [o for o, _ in PARTS.values()]
    for o in obs: o.hide_render = True
    for o in obs:
        o.hide_render = False; K.bake_ao([o], samples=int(os.environ.get('SURF_AO', 20))); o.hide_render = True
    kit = {}; total = 0
    for name, (o, flat) in PARTS.items():
        kit[name] = BK.pack(o, flat); total += BK.tri_count(o)
        print(name, BK.tri_count(o), 'tris')
    print('total', total, 'tris')
    META['_rest'] = {k: [round(c, 4) for c in v] for k, v in REST.items()}
    js = ('// Generated by tools/blender/surfkit.py in Blender ' + bpy.app.version_string + '. Do not edit by hand.\n'
          '// SWELL GUARD surfers as rigid sculpted parts with pivots at their joints, plus surfboards, the rescue board and\n'
          '// the rescue jet ski: quantised positions (p), area-weighted normals (N), baked ambient occlusion (a), palette slot\n'
          '// per vertex (s: skin suit shorts trim hair dark white accent lip), triangles (i). Left limbs only; mirror for the right.\n'
          '// Axes: x = the surfer\'s left, y = up, z = forward. Boards: nose +z, deck up.\n'
          'export const SURFKIT=' + json.dumps(kit, separators=(',', ':')) + ';\n'
          'export const SURF_META=' + json.dumps(META, separators=(',', ':')) + ';\n')
    out = os.environ.get('SURF_OUT') or os.path.join(K.ROOT, 'js', 'chars3d', 'surfers.js')
    with open(out, 'w') as f: f.write(js)
    print(out, len(js) // 1024, 'KB')
    if os.environ.get('SURF_BLEND'): bpy.ops.wm.save_as_mainfile(filepath=os.environ['SURF_BLEND'])

if __name__ == '__main__':
    main()
