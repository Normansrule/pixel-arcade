# Pixel Arcade freerunner kit, built in Blender (bpy 5.x):  python3 tools/blender/runnerkit.py  -> js/chars3d/runners.js
# The people of RUNLINE (parkour/): MIRA the heroine (her arms and legs are the first-person viewmodel, her whole body is
# the third-person and replay model), three rival runners (KESTREL in a vest and bike shorts, VANTA in a hoodie with the
# hood up, ZERO in a tech shell with a visor mask) and the rooftop SECURITY chasers (cap or riot helmet, tactical vest,
# radio, cargo pants and boots). Each body is a set of rigid sculpted parts with the pivot at its joint (hips, abdomen,
# chest, neck, head, upper arm, forearm, hand, thigh, shin, foot) so the game can sprint, vault, slide, wall-run, swing
# and zip-line them. Bodies are unions of ellipsoids and Skin-modifier limbs fused by a voxel remesh, then painted per
# vertex into palette slots (skin top bottom trim hair dark white accent lens) and their ambient occlusion baked in Cycles.
# Runners get proper kit: taped fingerless gloves, wrist wraps, knee sleeves, sneakers with a thick accent midsole.
# Left limbs only: the game mirrors them. Authoring axes: x = the runner's left, y = up, z = forward (three.js axes).
#   python3 tools/blender/runnerkit.py mira    builds just that runner into $RUNNER_OUT (a scratch preview file).
import bpy, bmesh, sys, os, math, json
from mathutils import Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import charkit as K
import brawlkit as BK
from brawlkit import sph, cyl, torus, box, lathe, skin, fuse, deform, cut, dec, joinall

SKIN_, TOP, BOTTOM, TRIM, HAIR, DARK, WHITE, ACC, LENS = range(9)
PI = math.pi
PARTS = {}
META = {}

# skeleton (rest pose, metres): x = runner's left, y = up, z = forward. Athletic, slightly long-legged.
REST = {'root': (0, .95, 0), 'spine': (0, 1.05, 0), 'chest': (0, 1.24, -.01), 'neck': (0, 1.51, -.01), 'head': (0, 1.58, 0),
        'shL': (.19, 1.45, -.01), 'elL': (.21, 1.16, -.015), 'haL': (.22, .9, 0), 'hipL': (.095, .94, 0), 'knL': (.1, .5, .012), 'ftL': (.1, .085, -.02)}
def rel(a, b): return tuple(REST[a][i] - REST[b][i] for i in range(3))

def paint(ob, rule):
    at = ob.data.attributes.get('slot') or ob.data.attributes.new('slot', 'INT', 'POINT')
    for v, d in zip(ob.data.vertices, at.data):
        d.value = rule(BK.A(v.co)) if callable(rule) else rule
    return ob

def part(name, pieces, dy=0.0):
    obs = []
    for it in pieces:
        rule, ob = it[0], it[1]
        if dy:
            for v in ob.data.vertices: v.co.z += dy
        if len(it) > 2 and it[2]: dec(ob, it[2])
        paint(ob, rule); obs.append(ob)
    o = joinall(obs); o.name = name
    PARTS[name] = (o, False)
    return o

# w: top crop | vest | hood | tech | guard ; bottom jogger | shorts | cargo ; head pony | bun | hood | mask | cap | helmet
def bulk(w): return w.get('bulk', 1.0)
def tfit(w): return {'crop': 1.0, 'vest': 1.02, 'hood': 1.12, 'tech': 1.08, 'guard': 1.14}[w['top']] * bulk(w)
def bfit(w): return {'jogger': 1.06, 'shorts': 1.0, 'cargo': 1.14}[w['bottom']] * bulk(w)
def bare_arms(w): return w['top'] == 'vest'

def hips_part(w):
    k, p = tfit(w), bfit(w)
    obs = [sph((0, -.02, -.005), (.14 * p, .115, .1 * p)), sph((0, .08, 0), (.13 * k, .085, .095 * k))]
    for s in (1, -1):
        obs += [sph((s * .095, -.05, 0), (.088 * p, .085, .09 * p)), sph((s * .065, -.05, -.06), (.078 * p, .085, .072 * p))]
    body = fuse(obs, .011, 8, 480)
    hemY = {'crop': .1, 'vest': .06, 'hood': -.03, 'tech': -.01, 'guard': .02}[w['top']]
    under = SKIN_ if w['top'] == 'crop' else TOP
    def rule(q):
        if q.y > hemY: return TOP if w['top'] != 'crop' else (SKIN_ if q.y < .13 else TOP)
        return BOTTOM
    pieces = [(rule, body)]
    pieces.append((TRIM if w['top'] != 'crop' else ACC, torus((0, min(hemY, .06) - .005, 0), .142 * p, .011, s=(1, 1, .74), seg=26, rseg=5)))   # waistband
    if w['bottom'] == 'cargo':
        for s in (1, -1): pieces.append((DARK, box((s * .135 * p, -.05, .02), (.012, .045, .04), rot=(0, 0, s * .1), seg=1)))
    if w.get('belt'):
        pieces.append((DARK, torus((0, .0, 0), .148 * p, .016, s=(1, 1, .74), seg=28, rseg=4)))
        pieces.append((WHITE, box((0, .0, .108 * p), (.03, .018, .01), seg=1)))
    return part(w['id'] + 'Hips', pieces)

def spine_part(w):
    k = tfit(w)
    obs = [sph((0, .09, 0), (.13 * k, .135, .095 * k)), sph((0, .02, 0), (.128 * k, .08, .09 * k))]
    body = fuse(obs, .011, 10, 400)
    if w['top'] == 'crop':
        pieces = [(lambda q: TOP if q.y > .17 else SKIN_, body)]
        pieces.append((ACC, torus((0, .17, -.004), .128, .008, s=(1, 1, .74), seg=26, rseg=4)))
    else:
        pieces = [(TOP, body)]
    if w['top'] in ('hood', 'tech'):
        pieces.append((TRIM, box((0, .04, .095 * k), (.1, .06, .012), bevel=.006, seg=1)))           # pouch pocket
    if w['top'] == 'guard':
        pieces.append((DARK, box((0, .1, .1 * k), (.12, .1, .02), bevel=.01, seg=1)))                  # vest panel
        for s in (1, -1): pieces.append((TRIM, box((s * .06, .07, .12 * k), (.035, .04, .015), bevel=.006, seg=1)))
    return part(w['id'] + 'Spine', pieces)

def chest_part(w):
    k = tfit(w)
    fem = w.get('fem', False)
    obs = [sph((0, .08, -.005), (.15 * k, .165, .1 * k)), sph((0, .2, -.02), (.145 * k, .1, .095 * k))]
    for s in (1, -1):
        obs += [sph((s * .09, .26, -.025), (.075 * k, .05, .058)), sph((s * .115, .06, -.02), (.06 * k, .1, .07 * k))]
        if fem and w['top'] in ('crop', 'vest'): obs.append(sph((s * .05, .14, .06), (.05, .045, .04)))
    if w['top'] == 'hood':
        obs.append(sph((0, .27, -.1), (.11, .07, .07)))
    body = fuse(obs, .011, 10, 600)
    pieces = [(TOP, body)]
    if w['top'] == 'crop':
        pieces.append((ACC, box((0, .2, .1 * k), (.006, .09, .006), seg=1)))                                     # zip pull line
        for s in (1, -1): pieces.append((ACC, box((s * .13 * k, .1, 0), (.006, .17, .05), seg=1)))               # side stripes
    elif w['top'] == 'vest':
        pieces.append((ACC, box((0, .1, .108 * k), (.09, .05, .006), seg=1)))                                     # number bib
        pieces.append((WHITE, box((0, .1, .112 * k), (.05, .02, .004), seg=1)))
    elif w['top'] == 'tech':
        pieces.append((DARK, box((0, .14, .106 * k), (.007, .17, .006), seg=1)))
        pieces.append((ACC, box((.075, .2, .1 * k), (.04, .012, .008), rot=(-.25, .3, 0), seg=1)))
        for s in (1, -1): pieces.append((TRIM, box((s * .1, .02, .07 * k), (.04, .06, .03), bevel=.008, seg=1)))  # hip pockets
    elif w['top'] == 'hood':
        pieces.append((TRIM, torus((0, .29, -.005), .07, .016, s=(1, 1.2, .9), seg=18, rseg=5)))
        for s in (1, -1): pieces.append((WHITE, cyl((s * .03, .27, .1 * k), (s * .035, .14, .11 * k), .005, .005, 6)))   # drawstrings
    elif w['top'] == 'guard':
        vest = fuse([box((0, .12, 0), (.16 * k, .16, .11 * k), bevel=.05, seg=3)], .012, 4, 420)
        cut(vest, (0, .29, 0), (0, 1, 0))
        pieces.append((DARK, vest))
        for x in (-.07, 0, .07): pieces.append((TRIM, box((x, .07, .125 * k), (.028, .04, .018), bevel=.006, seg=1)))   # mag pouches
        pieces.append((WHITE, box((0, .19, -.13 * k), (.1, .03, .005), seg=1)))                                        # SECURITY band on back
        pieces.append((DARK, box((-.09, .2, .12 * k), (.022, .045, .016), bevel=.006, seg=1)))                         # radio
        pieces.append((ACC, sph((-.09, .25, .12 * k), (.008, .008, .008), seg=8, rings=4)))
        pieces.append((ACC, box((.08, .2, .128 * k), (.035, .02, .004), seg=1)))                                       # badge
    if w['top'] != 'hood':
        pieces.append((TRIM, torus((0, .3, -.008), .074, .014, s=(1, 1.2, .92), seg=20, rseg=5)))       # collar
    if w.get('pack'):
        pk = fuse([box((0, .1, -.15), (.09, .13, .045), bevel=.035, seg=3)], .012, 4, 260)
        pieces += [(TRIM, pk), (ACC, box((0, .06, -.198), (.06, .012, .006), seg=1)),
                   (DARK, torus((.08, .14, -.01), .1, .011, s=(.5, 1.4, 1.1), seg=16, rseg=4)), (DARK, torus((-.08, .14, -.01), .1, .011, s=(.5, 1.4, 1.1), seg=16, rseg=4))]
    return part(w['id'] + 'Chest', pieces)

def neck_part(w):
    n = fuse([cyl((0, -.05, -.005), (0, .09, .01), .058, .052, 14), sph((0, -.03, -.01), (.09, .025, .07))], .008, 3, 160)
    slot = TRIM if w['head'] in ('mask', 'hood') else SKIN_
    return part(w['id'] + 'Neck', [(slot, n)])

def face(pieces):
    obs = [sph((0, .135, -.006), (.088, .108, .1)), sph((0, .07, .026), (.07, .06, .074)), sph((0, .03, .062), (.026, .022, .024)),
           sph((0, .1, .096), (.012, .028, .018)), sph((0, .086, .104), (.016, .011, .012))]
    for s in (1, -1): obs += [sph((s * .043, .084, .06), (.032, .026, .028)), sph((s * .09, .11, -.01), (.014, .026, .018))]
    h = fuse(obs, .0062, 4, 860)
    pieces.append((SKIN_, h))
    pieces.append((DARK, sph((0, .048, .084), (.02, .005, .009), seg=10, rings=5)))
    for s in (1, -1):
        pieces.append((WHITE, sph((s * .033, .118, .079), (.014, .009, .007), seg=10, rings=6)))
        pieces.append((DARK, sph((s * .033, .118, .085), (.006, .006, .004), seg=8, rings=4)))
        pieces.append((HAIR, box((s * .035, .141, .086), (.02, .004, .006), rot=(0, 0, s * -.12), seg=1)))   # brows

def head_part(w):
    pieces = []
    hs = w['head']
    if hs != 'helmet': face(pieces)
    cap = sph((0, .15, -.012), (.096, .1, .106), seg=26, rings=16)
    if hs in ('pony', 'bun'):
        cut(cap, (0, .1, .07), (0, -.5, .8)); cut(cap, (0, .105, 0), (0, -1, 0))
        pieces.append((HAIR, cap))
        pieces.append((ACC, torus((0, .17, -.01), .099, .011, s=(1, .5, 1.08), rot=(-.18, 0, 0), seg=28, rseg=4)))   # headband
        if hs == 'pony':
            tail = skin([([(0, .2, -.09), (0, .18, -.14), (0, .1, -.17), (0, .0, -.18), (0, -.09, -.17)], [.03, .036, .032, .024, .008], None)], sub=2)
            pieces += [(HAIR, dec(tail, 300)), (ACC, torus((0, .19, -.1), .026, .008, rot=(1.2, 0, 0), seg=12, rseg=4))]
        else:
            pieces.append((HAIR, sph((0, .22, -.08), (.045, .04, .045), seg=14, rings=8)))
    elif hs == 'hood':
        h = sph((0, .14, -.02), (.118, .135, .13), seg=28, rings=18)
        cut(h, (0, .08, .085), (0, -.3, 1))
        pieces.append((TOP, h))
        pieces.append((TRIM, torus((0, .11, .08), .085, .012, s=(.95, 1.15, 1), rot=(PI / 2 - .3, 0, 0), seg=24, rseg=4)))
        m = sph((0, .06, .04), (.08, .05, .075), seg=20, rings=10); cut(m, (0, .09, 0), (0, 1, 0))
        pieces.append((DARK, m))   # face mask
    elif hs == 'mask':
        cut(cap, (0, .12, .07), (0, -.5, .8))
        pieces.append((HAIR, cap))
        v = sph((0, .12, .02), (.098, .06, .1), seg=24, rings=10); cut(v, (0, 0, .02), (0, 0, -1))
        pieces.append((LENS, v))
        m = sph((0, .055, .035), (.082, .05, .078), seg=20, rings=10); cut(m, (0, .085, 0), (0, 1, 0))
        pieces.append((TRIM, m))
        for s in (1, -1): pieces.append((ACC, box((s * .088, .1, .03), (.006, .012, .04), seg=1)))
    elif hs == 'cap':
        cut(cap, (0, .1, .07), (0, -.5, .8))
        pieces.append((HAIR, cap))
        c2 = sph((0, .16, -.01), (.1, .075, .108), seg=24, rings=12); cut(c2, (0, .15, 0), (0, -1, 0))
        pieces.append((TOP, c2))
        pieces.append((DARK, box((0, .152, .13), (.085, .006, .045), rot=(-.12, 0, 0), bevel=.004, seg=1)))      # peak
        pieces.append((ACC, box((0, .19, .1), (.03, .018, .004), rot=(-.6, 0, 0), seg=1)))                       # badge
        pieces.append((DARK, torus((0, .155, -.01), .1, .006, s=(1, 1, 1.08), seg=26, rseg=4)))
    elif hs == 'helmet':
        h = sph((0, .14, -.005), (.122, .135, .135), seg=28, rings=18); cut(h, (0, .03, 0), (0, -1, 0))
        pieces.append((TOP, h))
        v = sph((0, .1, .02), (.118, .085, .13), seg=26, rings=12); cut(v, (0, 0, .03), (0, 0, -1)); cut(v, (0, .02, 0), (0, -1, 0))
        pieces.append((LENS, v))
        pieces.append((DARK, torus((0, .035, 0), .12, .012, s=(1, 1, 1.1), seg=28, rseg=4)))
        for s in (1, -1): pieces.append((DARK, box((s * .12, .12, -.01), (.012, .03, .03), bevel=.006, seg=1)))
        pieces.append((ACC, box((0, .23, .08), (.04, .01, .02), rot=(-.6, 0, 0), seg=1)))
    return part(w['id'] + 'Head', pieces, dy=-.02)

def armU_part(w):
    k = 1.0 if bare_arms(w) else tfit(w) * .98
    e = rel('elL', 'shL')
    a = skin([([(0, .035, 0), (e[0] * .3, e[1] * .3, 0), (e[0] * .7, e[1] * .72, 0), e], [.074 * k, .07 * k, .06 * k, .054 * k], None)])
    d = sph((.008, -.02, 0), (.058 * k, .066 * k, .058 * k))
    o = fuse([a, d], .008, 4, 340)
    if bare_arms(w):
        pieces = [(lambda q: TOP if q.y > -.01 else SKIN_, o)]
        pieces.append((ACC, torus((e[0] * .55, e[1] * .55, 0), .062, .006, seg=16, rseg=4)))   # arm band
    else:
        pieces = [(TOP, o)]
        if w['top'] == 'crop': pieces.append((ACC, box((.07, -.12, 0), (.005, .12, .02), seg=1)))
        if w['top'] == 'guard': pieces.append((ACC, box((.065, -.06, .0), (.004, .035, .035), seg=1)))   # shoulder patch
    return part(w['id'] + 'ArmU', pieces)

def armF_part(w):
    k = 1.0 if bare_arms(w) else tfit(w) * .96
    h = rel('haL', 'elL')
    o = fuse([skin([([(0, .03, 0), (h[0] * .3, h[1] * .3, .006), (h[0], h[1] + .03, h[2])], [.056 * k, .056 * k, .04 * k], None)]), sph((0, 0, 0), .045 * k)], .007, 3, 280)
    roll = w['top'] == 'crop'
    if bare_arms(w): pieces = [(SKIN_, o)]
    elif roll: pieces = [(lambda q: TOP if q.y > h[1] * .55 else SKIN_, o)]       # sleeves pushed up
    else: pieces = [(TOP, o)]
    if roll: pieces.append((TOP, torus((h[0] * .55, h[1] * .55, h[2] * .5), .05, .012, seg=16, rseg=5)))
    # wrist wrap / glove cuff
    pieces.append((ACC if w['kind'] == 'runner' else DARK, lathe([(.042, h[1] + .07), (.046, h[1] + .05), (.044, h[1] + .015), (.04, h[1] + .005)], c=(h[0], 0, h[2]), seg=16)))
    if w['top'] == 'tech': pieces.append((LENS, box((h[0] + .0, h[1] + .1, h[2] + .044), (.02, .028, .006), seg=1)))   # wrist display
    return part(w['id'] + 'ArmF', pieces)

def hand_part(w):
    # fingerless runner glove (palm DARK, fingers SKIN) or a full tactical glove for security
    palm = fuse([sph((0, -.045, 0), (.026, .05, .042)), sph((0, -.008, 0), (.028, .03, .03))], .005, 3, 200)
    pieces = [(DARK, palm)]
    fs = SKIN_ if w['kind'] == 'runner' else DARK
    for i, z in enumerate((.03, .011, -.009, -.027)):
        L = (.052, .058, .055, .044)[i]
        f = skin([([(.002, -.085, z), (.004, -.085 - L * .5, z + .004), (.003, -.085 - L, z + .006)], [.0105, .0095, .008], None)], sub=1)
        pieces.append((fs, f))
        pieces.append((TRIM, box((.0, -.088, z), (.03, .007, .009), seg=1)))       # knuckle tape
    th = skin([([(-.012, -.03, .032), (-.022, -.06, .048), (-.024, -.085, .052)], [.013, .011, .009], None)], sub=1)
    pieces.append((fs, th))
    pieces.append((ACC if w['kind'] == 'runner' else TRIM, box((.027, -.045, 0), (.003, .02, .022), seg=1)))   # back-of-hand logo
    return part(w['id'] + 'Hand', pieces)

def thigh_part(w):
    p = bfit(w)
    kn = rel('knL', 'hipL')
    t = skin([([(0, .03, 0), (0, -.15, .012), (kn[0], kn[1] * .75, kn[2]), (kn[0], kn[1] - .025, kn[2])], [.105 * p, .1 * p, .085 * p, .074 * p], None)])
    q = sph((0, -.2, .03), (.06 * p, .12, .055 * p))
    o = fuse([t, q], .009, 4, 360)
    if w['bottom'] == 'shorts':
        pieces = [(lambda q2: BOTTOM if q2.y > -.2 else SKIN_, o), (TRIM, torus((kn[0] * .45, -.2, kn[2] * .3), .085, .007, seg=18, rseg=4))]
    else:
        pieces = [(BOTTOM, o)]
    if w['bottom'] == 'cargo':
        pieces.append((TRIM, box((.09 * p, -.21, 0), (.014, .06, .05), bevel=.006, rot=(0, 0, .08), seg=1)))
    if w['bottom'] == 'jogger':
        pieces.append((ACC, box((.088 * p, -.2, 0), (.004, .19, .014), rot=(0, 0, .02), seg=1)))   # side stripe
    return part(w['id'] + 'Thigh', pieces)

def shin_part(w):
    p = bfit(w)
    a = rel('ftL', 'knL')
    s = skin([([(0, .03, 0), (0, -.13, -.02), (a[0], a[1] * .7, a[2] * .8), (a[0], a[1] * .9, a[2])], [.074 * p, .072 * p, .058 * p, .05 * p], None)])
    kj = sph((0, .0, 0), (.055 * p, .06, .058 * p))
    o = fuse([s, kj], .008, 4, 320)
    cut(o, (0, a[1] * .9 + .01, 0), (0, -1, 0))
    if w['bottom'] == 'shorts':
        pieces = [(SKIN_, o), (DARK, torus((0, -.01, .005), .062, .02, s=(1, 1.4, 1), seg=18, rseg=6))]      # knee sleeve
    else:
        pieces = [(BOTTOM, o)]
        cuff = TRIM if w['bottom'] == 'jogger' else DARK
        pieces.append((cuff, lathe([(.048, a[1] * .9 + .07), (.054, a[1] * .9 + .045), (.05, a[1] * .9 + .015)], c=(a[0], 0, a[2]), seg=16)))
    return part(w['id'] + 'Shin', pieces)

def foot_part(w):
    if w['kind'] == 'runner':
        # a light trail sneaker: knit upper, a thick accent midsole with a heel counter, laces and a pull tab
        obs = [sph((0, .0, -.04), (.045, .055, .05)), sph((0, -.02, .05), (.046, .035, .085)), sph((0, -.025, .12), (.04, .026, .04))]
        o = fuse(obs, .006, 3, 380)
        deform(o, lambda p: Vector((p.x, max(p.y, -.045), p.z)))
        mid = fuse([box((0, -.058, .035), (.05, .018, .125), bevel=.014, seg=2)], .006, 2, 240)
        pieces = [(WHITE if w['id'] == 'mira' else TOP, o), (ACC, mid), (DARK, box((0, -.077, .035), (.049, .004, .12), bevel=.003, seg=1)),
                  (ACC, box((0, .045, -.088), (.012, .02, .006), seg=1))]
        for z in (.03, .06, .09): pieces.append((TRIM, box((0, .002 + (.1 - z) * .2, z), (.03, .004, .008), rot=(.35, 0, 0), seg=1)))
        pieces.append((TRIM, box((.046, -.02, .03), (.003, .02, .05), rot=(0, 0, .2), seg=1)))   # side swoosh
    else:
        obs = [sph((0, .02, -.035), (.05, .075, .055)), sph((0, -.035, .045), (.05, .036, .08)), sph((0, -.04, .12), (.046, .028, .04)), cyl((0, .0, -.02), (0, .13, -.02), .055, .052, 14)]
        o = fuse(obs, .007, 3, 380)
        deform(o, lambda p: Vector((p.x, max(p.y, -.06), p.z)))
        pieces = [(DARK, o), (TRIM, box((0, -.068, .035), (.053, .012, .125), bevel=.01, seg=2))]
        for z in (.02, .06, .1): pieces.append((TRIM, box((0, .0 + (.1 - z) * .25, z), (.04, .004, .008), rot=(.3, 0, 0), seg=1)))
    return part(w['id'] + 'Foot', pieces)

def runner(w):
    hips_part(w); spine_part(w); chest_part(w); neck_part(w); head_part(w)
    armU_part(w); armF_part(w); hand_part(w); thigh_part(w); shin_part(w); foot_part(w)
    META[w['id']] = {k: w[k] for k in ('kind', 'top', 'bottom', 'head')}

RUNNERS = {
    'mira': dict(id='mira', kind='runner', top='crop', bottom='jogger', head='pony', fem=True),
    'kes': dict(id='kes', kind='runner', top='vest', bottom='shorts', head='bun', fem=True),
    'vanta': dict(id='vanta', kind='runner', top='hood', bottom='cargo', head='hood', pack=True),
    'zero': dict(id='zero', kind='runner', top='tech', bottom='jogger', head='mask'),
    'warden': dict(id='warden', kind='guard', top='guard', bottom='cargo', head='cap', belt=True, bulk=1.06),
    'riot': dict(id='riot', kind='guard', top='guard', bottom='cargo', head='helmet', belt=True, bulk=1.12),
}

def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    want = [a for a in sys.argv[1:] if not a.startswith('-')]
    for n, w in RUNNERS.items():
        if not want or n in want: runner(w)
    obs = [o for o, _ in PARTS.values()]
    for o in obs: o.hide_render = True
    for o in obs:
        o.hide_render = False; K.bake_ao([o], samples=int(os.environ.get('RUNNER_AO', 12))); o.hide_render = True
    kit = {}; total = 0
    for name, (o, flat) in PARTS.items():
        kit[name] = BK.pack(o, flat); total += BK.tri_count(o)
        print(name, BK.tri_count(o), 'tris')
    print('total', total, 'tris')
    META['_rest'] = {k: [round(c, 4) for c in v] for k, v in REST.items()}
    js = ('// Generated by tools/blender/runnerkit.py in Blender ' + bpy.app.version_string + '. Do not edit by hand.\n'
          '// RUNLINE freerunners and rooftop security as rigid sculpted parts with pivots at their joints: quantised positions (p),\n'
          '// area-weighted normals (N), baked ambient occlusion (a), palette slot per vertex (s: skin top bottom trim hair dark white\n'
          '// accent lens), triangles (i). Left limbs only; mirror for the right. Axes: x = the runner\'s left, y = up, z = forward.\n'
          'export const RUNNERKIT=' + json.dumps(kit, separators=(',', ':')) + ';\n'
          'export const RUNNER_META=' + json.dumps(META, separators=(',', ':')) + ';\n')
    out = os.environ.get('RUNNER_OUT') or os.path.join(K.ROOT, 'js', 'chars3d', 'runners.js')
    with open(out, 'w') as f: f.write(js)
    print(out, len(js) // 1024, 'KB')
    if os.environ.get('RUNNER_BLEND'): bpy.ops.wm.save_as_mainfile(filepath=os.environ['RUNNER_BLEND'])

if __name__ == '__main__':
    main()
