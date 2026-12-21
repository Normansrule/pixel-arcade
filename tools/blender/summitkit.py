# Pixel Arcade snow kit, built in Blender (bpy 5.x):  python3 tools/blender/summitkit.py  -> js/chars3d/summit.js
# The riders and hardware of SUMMIT RUSH (summit/): four original snowboarders sculpted as rigid parts with the pivot at
# each joint (hips, abdomen, chest, neck, head, upper arm, forearm, hand, thigh, shin, foot) so the game can carve, tuck,
# grab, spin, flip, tumble and celebrate them. Everyone wears proper mountain kit: a helmet (round shell with vents, a
# peaked freeride lid, or a race helmet with a wrap visor), goggles with a mirrored lens and a strap, a neck gaiter, a
# puffer / shell / anorak / race jacket over baggy, bib or fitted pants, gauntlet gloves and chunky boots with a dial.
# Bodies are unions of ellipsoids and Skin-modifier limbs fused by a voxel remesh, then painted per vertex into palette
# slots (skin, jacket, pants, trim, hair, dark, white, helmet, lens). Hardware: two snowboards lofted from a sidecut
# planform with camber and rocker (a twin-tip park board and a directional freeride board with a swallow tail), both with
# bindings (baseplate, highback, two straps) set at a duck stance; a four-seat chairlift chair; a lift-tower head with its
# sheave trains; and two snow-laden pines. Ambient occlusion is baked in Cycles into vertex colours.
# Left limbs only: the game mirrors them. Authoring axes: x = the rider's left, y = up, z = forward (three.js axes).
#   python3 tools/blender/summitkit.py rhea gear   builds just those into $SUMMIT_OUT (a scratch preview file).
import bpy, bmesh, sys, os, math, json, random
from mathutils import Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import charkit as K
import brawlkit as BK
from brawlkit import sph, cyl, torus, box, lathe, prism, fin, skin, fuse, deform, cut, dec, joinall, both, ico

SKIN_, JACKET, PANTS, TRIM, HAIR, DARK, WHITE, HELM, LENS = range(9)
PI = math.pi
PARTS = {}
META = {}

# skeleton (rest pose, metres): x = rider's left, y = up, z = forward
REST = {'root': (0, .93, 0), 'spine': (0, 1.03, 0), 'chest': (0, 1.22, -.01), 'neck': (0, 1.5, -.01), 'head': (0, 1.57, 0),
        'shL': (.2, 1.44, -.01), 'elL': (.225, 1.15, -.01), 'haL': (.235, .89, 0), 'hipL': (.098, .92, 0), 'knL': (.105, .49, .01), 'ftL': (.105, .09, -.02)}
def rel(a, b): return tuple(REST[a][i] - REST[b][i] for i in range(3))

def paint(ob, rule):
    at = ob.data.attributes.get('slot') or ob.data.attributes.new('slot', 'INT', 'POINT')
    for v, d in zip(ob.data.vertices, at.data):
        d.value = rule(BK.A(v.co)) if callable(rule) else rule
    return ob

def part(name, pieces, flat=False, dy=0.0):
    obs = []
    for it in pieces:
        if dy:
            for v in it[1].data.vertices: v.co.z += dy
        rule, ob = it[0], it[1]
        if len(it) > 2 and it[2]: dec(ob, it[2])
        paint(ob, rule); obs.append(ob)
    o = joinall(obs); o.name = name
    PARTS[name] = (o, flat)
    return o

def hem(ob, thr, up, lo):
    if up == lo: return [(up, ob)]
    o2 = K.copy_obj(ob, ob.name + 'h')
    cut(ob, (0, thr, 0), (0, -1, 0)); cut(o2, (0, thr, 0), (0, 1, 0))
    return [(up, ob), (lo, o2)]

# ---------------------------------------------------------------- clothing
# w: jacket puffer | shell | anorak | race ; pants baggy | bib | fitted ; helm round | peak | visor ; hair pony | braids | crop | bob
def puff(w): return {'puffer': 1.16, 'anorak': 1.12, 'shell': 1.08, 'race': 1.0}[w['jacket']]
def pfit(w): return {'baggy': 1.18, 'bib': 1.12, 'fitted': 1.0}[w['pants']]

def hips_part(w):
    k, p = puff(w), pfit(w)
    obs = [sph((0, -.02, -.005), (.15 * p, .12, .105 * p)), sph((0, .08, 0), (.14 * k, .09, .1 * k))]
    for s in (1, -1):
        obs += [sph((s * .1, -.05, 0), (.095 * p, .09, .095 * p)), sph((s * .07, -.05, -.06), (.08 * p, .085, .075 * p))]
    body = fuse(obs, .012, 8, 520)
    hemY = .07 if w['jacket'] == 'race' else -.02 if w['jacket'] in ('shell', 'anorak') else .03
    pieces = [(lambda q: JACKET if q.y > hemY else PANTS, body)]
    pieces.append((TRIM, torus((0, hemY + .005, 0), .152 * k if hemY < .05 else .142 * k, .012, s=(1, 1, .74), seg=26, rseg=5)))
    if w['pants'] == 'baggy':
        for s in (1, -1): pieces.append((DARK, box((s * .14 * p, -.05, .02), (.012, .045, .04), rot=(0, 0, s * .1), seg=1)))   # hip pockets
    return part(w['id'] + 'Hips', pieces)

def spine_part(w):
    k = puff(w)
    obs = [sph((0, .09, 0), (.14 * k, .14, .1 * k)), sph((0, .02, 0), (.138 * k, .08, .095 * k))]
    body = fuse(obs, .011, 10, 420)
    pieces = [(JACKET, body)]
    if w['jacket'] == 'puffer':
        for y in (.0, .09, .18): pieces.append((TRIM, torus((0, y, 0), .142 * k, .006, s=(1, 1, .72), seg=26, rseg=4)))
    if w['jacket'] != 'anorak': pieces.append((DARK, box((0, .1, .1 * k + .002), (.007, .14, .006), seg=1)))       # zip
    else: pieces.append((TRIM, box((0, .03, .1 * k), (.09, .06, .012), bevel=.006, seg=1)))                         # kangaroo pocket
    if w['jacket'] == 'race':
        for s in (1, -1): pieces.append((WHITE, box((s * .13, .08, 0), (.006, .14, .06), seg=1)))
    return part(w['id'] + 'Spine', pieces)

def chest_part(w):
    k = puff(w)
    obs = [sph((0, .08, -.005), (.16 * k, .17, .11 * k)), sph((0, .2, -.02), (.155 * k, .1, .1 * k))]
    for s in (1, -1):
        obs += [sph((s * .095, .26, -.025), (.08 * k, .05, .06)), sph((s * .12, .06, -.02), (.065 * k, .11, .075 * k))]
    if w['jacket'] in ('shell', 'anorak', 'puffer'):
        obs.append(sph((0, .27, -.1), (.1, .06, .06)))                    # stowed hood rolled at the collar
    body = fuse(obs, .011, 10, 640)
    pieces = [(JACKET, body)]
    pieces.append((TRIM, torus((0, .3, -.008), .078, .018, s=(1, 1.3, .92), seg=20, rseg=6)))   # high collar
    if w['jacket'] != 'anorak':
        pieces.append((DARK, box((0, .14, .108 * k + .004), (.007, .17, .006), seg=1)))
    else:
        pieces.append((DARK, box((0, .23, .1 * k + .01), (.007, .07, .006), seg=1)))               # half zip
    if w['jacket'] == 'puffer':
        for y in (-.02, .08, .18): pieces.append((TRIM, torus((0, y, -.005), .158 * k, .006, s=(1, 1, .72), seg=28, rseg=4)))
    if w['jacket'] == 'shell':
        pieces.append((TRIM, box((.07, .15, .105 * k), (.045, .03, .01), rot=(-.25, .25, 0), bevel=.004, seg=1)))   # chest pocket
        pieces.append((WHITE, box((-.08, .17, .103 * k), (.03, .012, .006), rot=(-.25, -.3, 0), seg=1)))
    if w['jacket'] == 'race':
        pieces.append((WHITE, box((0, .1, .112), (.15, .012, .006), seg=1)))
        pieces.append((HELM, box((0, .12, -.118), (.08, .05, .006), seg=1)))                       # bib number panel
    if w.get('pack'):
        pk = fuse([box((0, .1, -.16), (.11, .16, .055), bevel=.04, seg=3)], .012, 4, 300)
        pieces += [(TRIM, pk), (DARK, box((0, .02, -.215), (.08, .06, .012), bevel=.008, seg=1)),
                   (DARK, torus((.085, .14, -.01), .11, .012, s=(.5, 1.4, 1.1), seg=16, rseg=4)), (DARK, torus((-.085, .14, -.01), .11, .012, s=(.5, 1.4, 1.1), seg=16, rseg=4))]
    pieces.append((HELM, box((.09, .2, .1 * k), (.03, .015, .006), rot=(-.3, .3, 0), seg=1)))         # logo
    return part(w['id'] + 'Chest', pieces)

def neck_part(w):
    n = fuse([cyl((0, -.05, -.005), (0, .09, .012), .075, .068, 14), sph((0, -.02, -.01), (.1, .03, .08))], .009, 3, 180)
    return part(w['id'] + 'Neck', [(TRIM, n)])                         # neck gaiter pulled up

def head_part(w):
    obs = [sph((0, .135, -.008), (.093, .112, .104)), sph((0, .07, .028), (.075, .062, .078)), sph((0, .028, .066), (.028, .024, .026)),
           sph((0, .104, .1), (.014, .03, .02)), sph((0, .088, .108), (.018, .012, .013))]
    for s in (1, -1): obs += [sph((s * .045, .084, .064), (.034, .028, .03))]
    h = fuse(obs, .0065, 4, 900)
    pieces = [(SKIN_, h)]
    pieces.append((DARK, sph((0, .05, .088), (.022, .006, .01), seg=10, rings=5)))     # lips (dark tint)
    if w.get('beard'):
        bd = fuse([sph((0, .045, .05), (.07, .055, .06)), sph((0, .02, .07), (.04, .03, .03))], .006, 3, 300)
        cut(bd, (0, .068, 0), (0, 1, 0)); pieces.append((HAIR, bd))
    # helmet shell
    st = w['helm']
    sh = sph((0, .155, -.012), (.128, .132, .14), seg=28, rings=18)
    cut(sh, (0, .085, 0), (0, -1, 0)); cut(sh, (0, .1, .1), (0, -.35, .95))
    pieces.append((HELM, sh))
    pieces.append((DARK, torus((0, .088, -.012), .124, .008, s=(1, 1, 1.1), seg=28, rseg=4)))        # rim
    for s in (1, -1):
        pieces.append((DARK, box((s * .045, .275, .0), (.012, .006, .05), rot=(0, 0, s * .35), seg=1)))   # vents
        pieces.append((DARK, sph((s * .118, .1, -.012), (.02, .04, .045), seg=10, rings=6)))              # ear pads
    pieces.append((DARK, box((0, .29, -.03), (.01, .006, .06), seg=1)))
    if st == 'peak':
        pieces.append((HELM, box((0, .228, .14), (.1, .008, .045), rot=(-.25, 0, 0), bevel=.006, seg=1)))
    # goggles: strap round the helmet, a frame and a mirrored lens
    gy = .175
    if st != 'visor':
        pieces.append((TRIM, torus((0, gy, -.012), .132, .016, s=(1, 1, 1.08), seg=30, rseg=4)))
        fr = fuse([sph((0, gy - .01, .118), (.088, .042, .03)), sph((0, gy - .045, .128), (.03, .02, .02))], .006, 2, 260)
        cut(fr, (0, gy - .06, .128), (0, -.6, .2))
        pieces.append((DARK, fr))
        lens = sph((0, gy - .008, .136), (.08, .034, .018), seg=20, rings=10); cut(lens, (0, gy - .008, .128), (0, 0, -1))
        pieces.append((LENS, lens))
    else:
        v = sph((0, .15, .01), (.132, .1, .145), seg=28, rings=14)
        cut(v, (0, .1, 0), (0, -1, 0)); cut(v, (0, .2, 0), (0, 1, 0)); cut(v, (0, 0, .03), (0, 0, -1))
        pieces.append((LENS, v))
    # hair out of the back of the helmet
    hs = w['hair']
    if hs == 'pony':
        tail = skin([([(0, .12, -.13), (0, .08, -.17), (0, -.0, -.19), (0, -.1, -.18), (0, -.17, -.15)], [.03, .036, .032, .022, .006], None)], sub=2)
        pieces += [(HAIR, dec(tail, 300)), (TRIM, torus((0, .1, -.155), .028, .007, rot=(1.1, 0, 0), seg=12, rseg=4))]
    elif hs == 'braids':
        for s in (1, -1):
            br = skin([([(s * .07, .1, -.1), (s * .09, .03, -.11), (s * .1, -.06, -.09), (s * .1, -.15, -.06)], [.024, .022, .02, .008], None)], sub=2)
            pieces.append((HAIR, dec(br, 240)))
    elif hs == 'bob':
        bb = fuse([sph((0, .1, -.05), (.125, .07, .12))], .008, 3, 360)
        cut(bb, (0, 0, .05), (0, 0, 1)); cut(bb, (0, .03, 0), (0, -1, 0))
        pieces.append((HAIR, bb))
    return part(w['id'] + 'Head', pieces, dy=-.022)

def armU_part(w):
    k = puff(w)
    e = rel('elL', 'shL')
    a = skin([([(0, .04, 0), (e[0] * .3, e[1] * .3, 0), (e[0] * .7, e[1] * .72, 0), e], [.092 * k, .086 * k, .076 * k, .068 * k], None)])
    d = sph((.008, -.02, 0), (.064 * k, .072 * k, .064 * k))
    o = fuse([a, d], .009, 4, 360)
    pieces = [(JACKET, o)]
    if w['jacket'] == 'puffer':
        for y in (-.08, -.18): pieces.append((TRIM, torus((e[0] * -y / -e[1], y, 0), .072 * k, .005, seg=16, rseg=4)))
    if w['jacket'] == 'race': pieces.append((WHITE, box((.075, -.12, 0), (.006, .12, .02), seg=1)))
    return part(w['id'] + 'ArmU', pieces)

def armF_part(w):
    k = puff(w)
    h = rel('haL', 'elL')
    o = fuse([skin([([(0, .03, 0), (h[0] * .3, h[1] * .3, .006), (h[0], h[1] + .03, h[2])], [.07 * k, .07 * k, .056 * k], None)]), sph((0, 0, 0), .05 * k)], .008, 3, 280)
    pieces = [(JACKET, o)]
    # glove gauntlet over the cuff
    g = lathe([(.05, h[1] + .085), (.062, h[1] + .06), (.058, h[1] + .02), (.045, h[1] + .005)], c=(h[0], 0, h[2]), seg=16)
    pieces += [(DARK, g), (TRIM, torus((h[0], h[1] + .082, h[2]), .05, .007, seg=16, rseg=4))]
    return part(w['id'] + 'ArmF', pieces)

def hand_part(w):
    obs = [sph((0, -.045, 0), (.03, .055, .046)), sph((0, -.005, 0), (.032, .034, .034)), sph((.002, -.1, .006), (.025, .04, .042))]
    th = skin([([(-.008, -.03, .034), (-.016, -.065, .052), (-.016, -.09, .056)], [.022, .019, .015], None)], sub=1)
    o = fuse(obs + [th], .006, 3, 240)
    return part(w['id'] + 'Hand', [(lambda p: TRIM if p.y > -.02 else DARK, o), (WHITE, box((-.032, -.05, 0), (.003, .02, .02), seg=1))])

def thigh_part(w):
    p = pfit(w)
    kn = rel('knL', 'hipL')
    t = skin([([(0, .03, 0), (0, -.15, .012), (kn[0], kn[1] * .75, kn[2]), (kn[0], kn[1] - .025, kn[2])], [.118 * p, .114 * p, .1 * p, .088 * p], None)])
    q = sph((0, -.2, .035), (.065 * p, .13, .06 * p))
    o = fuse([t, q], .01, 4, 380)
    pieces = [(PANTS, o)]
    if w['pants'] == 'baggy':
        pieces.append((TRIM, box((.1 * p, -.22, .0), (.014, .06, .05), bevel=.006, rot=(0, 0, .08), seg=1)))   # cargo pocket
    if w['pants'] == 'fitted':
        pieces.append((WHITE, box((.098, -.2, 0), (.004, .18, .015), rot=(0, 0, .02), seg=1)))
    pieces.append((DARK, box((0, -.3, .1 * p), (.03, .03, .006), rot=(-.1, 0, 0), seg=1)))          # knee pad seam
    return part(w['id'] + 'Thigh', pieces)

def shin_part(w):
    p = pfit(w)
    a = rel('ftL', 'knL')
    s = skin([([(0, .03, 0), (0, -.13, -.022), (a[0], a[1] * .7, a[2] * .8), (a[0], a[1] * .9, a[2])], [.088 * p, .09 * p, .086 * p, .094 * p], None)])
    kj = sph((0, .0, 0), (.06 * p, .065, .064 * p))
    o = fuse([s, kj], .009, 4, 330)
    cut(o, (0, a[1] * .9 + .015, 0), (0, -1, 0))
    pieces = [(PANTS, o), (TRIM, torus((a[0], a[1] * .9 + .02, a[2]), .086 * p, .008, seg=18, rseg=4))]
    return part(w['id'] + 'Shin', pieces)

def foot_part(w):
    # a chunky snowboard boot: padded shaft up the shin, a toe box and a lugged sole, BOA dial and a pull tab
    obs = [sph((0, .02, -.035), (.055, .085, .06)), sph((0, -.04, .045), (.055, .04, .085)), sph((0, -.045, .13), (.05, .03, .045)), cyl((0, .0, -.02), (0, .16, -.02), .062, .06, 14)]
    o = fuse(obs, .007, 3, 420)
    deform(o, lambda p: Vector((p.x, max(p.y, -.07), p.z)))
    sole = box((0, -.072, .04), (.058, .012, .135), bevel=.01, seg=2)
    pieces = [(lambda p: WHITE if p.y > .14 else DARK, o), (TRIM, sole),
              (HELM, cyl((.058, .05, .0), (.07, .05, .0), .022, .022, 12)), (HELM, box((0, .12, .055), (.03, .012, .02), rot=(.5, 0, 0), seg=1))]
    for z in (.03, .07, .11): pieces.append((TRIM, box((0, -.005 + z * .2, z), (.045, .005, .012), rot=(.3, 0, 0), seg=1)))   # lace bars
    return part(w['id'] + 'Foot', pieces)

def rider(w):
    hips_part(w); spine_part(w); chest_part(w); neck_part(w); head_part(w)
    armU_part(w); armF_part(w); hand_part(w); thigh_part(w); shin_part(w); foot_part(w)
    META[w['id']] = {'jacket': w['jacket'], 'pants': w['pants'], 'helm': w['helm'], 'hair': w['hair']}

RIDERS = {
    'rhea': dict(id='rhea', jacket='shell', pants='bib', helm='round', hair='pony'),
    'tomas': dict(id='tomas', jacket='puffer', pants='baggy', helm='peak', hair='crop', beard=True, pack=True),
    'ines': dict(id='ines', jacket='race', pants='fitted', helm='visor', hair='braids'),
    'dax': dict(id='dax', jacket='anorak', pants='baggy', helm='round', hair='bob'),
}

# ---------------------------------------------------------------- snowboards
# lofted along z (nose +z), base down. Slots: JACKET topsheet, PANTS base, TRIM steel edge, HELM graphic stripes,
# WHITE sidewall, DARK bindings, LENS binding straps, HAIR highback accent.
def board_mesh(L, W, T, plan, rock, tail='twin', nu=48, nv=14):
    bm = bmesh.new(); rows = []
    for i in range(nu + 1):
        u = i / nu
        w = max(plan(u) * W / 2, .004); r = rock(u)
        ring = []
        for j in range(nv):
            ph = j / nv * 2 * PI; c, s = math.cos(ph), math.sin(ph)
            x = w * math.copysign(abs(c) ** .25, c)
            y = r + (T * .5 * abs(s) ** .5 if s > 0 else -T * .5 * abs(s) ** .5)
            z = (u - .5) * L
            if tail == 'swallow' and u < .08:
                z += (1 - min(1, abs(x) / (w + 1e-6) * 1.4)) * (.08 - u) * L * .9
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

def binding(z, ang, y0):
    """a binding at z along the board, rotated by ang about y (duck stance). Toes point to -x of the board (rider forward); the highback is on +x."""
    ca, sa = math.cos(ang), math.sin(ang)
    def R(p):  # rotate authoring point about y, then shift to z
        x, y, zz = p; return (x * ca + zz * sa, y + y0, -x * sa + zz * ca + z)
    out = []
    base = box((0, 0, 0), (.13, .008, .07), bevel=.006, seg=1)
    hb = fuse([sph((.1, .12, 0), (.03, .12, .075))], .007, 2, 160)
    cut(hb, (.08, 0, 0), (-1, 0, 0)); cut(hb, (0, .02, 0), (0, -1, 0))
    st1 = torus((.0, .06, 0), .06, .012, s=(.6, 1, 1.1), rot=(0, 0, PI / 2), seg=14, rseg=4)
    st2 = torus((-.1, .035, 0), .05, .01, s=(.5, 1, 1.0), rot=(0, 0, PI / 2), seg=14, rseg=4)
    for ob, slot in ((base, DARK), (hb, HAIR), (st1, LENS), (st2, LENS)):
        for v in ob.data.vertices:
            p = BK.A(v.co); v.co = BK.B(R((p.x, p.y, p.z)))
        out.append((slot, ob))
    return out

def board(id, L, W, T, kind, stance=.27):
    if kind == 'twin':
        plan = lambda u: (1.0 - .16 * math.sin(PI * min(1, max(0, (u - .1) / .8)))) * (min(1, (u / .06)) ** .35 if u < .06 else min(1, ((1 - u) / .06)) ** .35 if u > .94 else 1)
        rock = lambda u: .07 * (max(u - .86, 0) / .14) ** 2 + .07 * (max(.14 - u, 0) / .14) ** 2 - .008 * math.sin(PI * u)
        ob = board_mesh(L, W, T, plan, rock)
        stripes = [(.2, .24), (.76, .8)]
    else:
        plan = lambda u: (1.0 - .14 * math.sin(PI * min(1, max(0, (u - .06) / .78)))) * (min(1, (u / .04)) ** .3 if u < .04 else min(1, ((1 - u) / .1)) ** .45 if u > .9 else 1) * (1.06 if u > .7 else 1)
        rock = lambda u: .12 * (max(u - .8, 0) / .2) ** 2 + .03 * (max(.08 - u, 0) / .08) ** 2 - .006 * math.sin(PI * u)
        ob = board_mesh(L, W, T, plan, rock, tail='swallow')
        stripes = [(.62, .7)]
    def r(p):
        u = p.z / L + .5
        if p.y < -T * .25 + (rock(min(1, max(0, u))) if 0 <= u <= 1 else 0): return PANTS
        if abs(abs(p.x) - W * .5 * plan(min(1, max(0, u)))) < .004 and p.y < T * .1 + rock(min(1, max(0, u))): return TRIM
        for a, b in stripes:
            if a < u < b: return HELM
        if abs(p.x) > W * .5 * plan(min(1, max(0, u))) - .012: return WHITE
        return JACKET
    pieces = [(r, ob)]
    y0 = T * .5 + .006
    pieces += binding(stance, .26, y0) + binding(-stance, -.1, y0)
    part(id, pieces)
    META[id] = {'L': L, 'W': W, 'T': T, 'stance': stance, 'ang': [.26, -.1], 'y': round(y0 + .01, 4)}

# ---------------------------------------------------------------- lift hardware and trees
def chair():
    # a four-seat chair: the grip and hanger arm, a seat and back with a padded cushion, armrests and a safety bar with footrest
    hanger = [cyl((0, 2.3, 0), (0, 1.7, 0), .03, .03, 8), cyl((0, 1.7, 0), (0, 1.3, -.25), .03, .03, 8), cyl((0, 1.3, -.25), (0, .55, -.3), .03, .03, 8)]
    grip = box((0, 2.35, 0), (.08, .07, .14), bevel=.02, seg=2)
    seat = box((0, .45, 0), (.95, .04, .25), bevel=.02, seg=2)
    back = box((0, .8, -.25), (.95, .3, .03), bevel=.02, seg=2, rot=(-.15, 0, 0))
    cush = box((0, .5, .0), (.92, .025, .23), bevel=.02, seg=2)
    pieces = [(DARK, h) for h in hanger] + [(DARK, grip), (JACKET, seat), (JACKET, back), (PANTS, cush)]
    for s in (1, -1):
        pieces.append((DARK, cyl((s * .97, .45, .2), (s * .97, .75, .2), .02, .02, 6)))
        pieces.append((DARK, cyl((s * .97, .75, .2), (s * .97, .75, -.2), .02, .02, 6)))
    bar = [cyl((-.97, 1.2, -.2), (-.97, 1.2, .45), .02, .02, 6), cyl((-.97, 1.2, .45), (.97, 1.2, .45), .02, .02, 6), cyl((0, 1.2, .45), (0, .2, .55), .02, .02, 6), box((0, .2, .55), (.6, .015, .08), seg=1)]
    pieces += [(HELM, b) for b in bar]
    part('chair', pieces)

def towerHead():
    # the crossarm on top of a lift tower with sheave trains on both sides and a maintenance catwalk
    pieces = [(HELM, box((0, 0, 0), (3.0, .12, .12), bevel=.02, seg=1)), (HELM, box((0, -.25, 0), (.18, .3, .18), seg=1))]
    for s in (1, -1):
        pieces.append((DARK, box((s * 2.5, -.18, 0), (.05, .06, .8), seg=1)))
        for z in (-.6, -.2, .2, .6): pieces.append((WHITE, cyl((s * 2.5 - .06, -.25, z), (s * 2.5 + .06, -.25, z), .12, .12, 12)))
        pieces.append((DARK, box((s * 2.5, .12, 0), (.5, .02, .25), seg=1)))
    part('towerHead', pieces)

def pine(id, h, seed):
    rnd = random.Random(seed)
    trunk = cyl((0, 0, 0), (0, h * .9, 0), h * .035, h * .012, 8)
    tiers, snow = [], []
    n = 5
    for i in range(n):
        t = i / (n - 1)
        y = h * (.18 + .7 * t); r = h * (.34 - .26 * t) * (1 + (rnd.random() - .5) * .15); th = h * .24 * (1 - .4 * t)
        prof = [(r * .05, y + th), (r * .5, y + th * .55), (r, y + th * .05), (r * .92, y), (r * .3, y + th * .12), (0.001, y + th * .1)]
        cone = lathe(prof, seg=9)
        deform(cone, lambda p, rr=r, y0=y: Vector((p.x, p.y + (math.hypot(p.x, p.z) / max(rr, 1e-3)) ** 2 * -.05 * h * (1 - t) + .02 * h * math.sin(math.atan2(p.x, p.z) * 5 + seed), p.z)))
        tiers.append(cone)
        cap = lathe([(r * .04, y + th * 1.04), (r * .5, y + th * .62), (r * .85, y + th * .2), (r * .78, y + th * .14), (r * .3, y + th * .5), (0.001, y + th * .9)], seg=9)
        deform(cap, lambda p, rr=r, y0=y: Vector((p.x, p.y + (math.hypot(p.x, p.z) / max(rr, 1e-3)) ** 2 * -.05 * h * (1 - t) + .02 * h * math.sin(math.atan2(p.x, p.z) * 5 + seed) + .01, p.z)))
        snow.append(cap)
    pieces = [(DARK, trunk)] + [(JACKET, c) for c in tiers] + [(WHITE, c) for c in snow]
    part(id, pieces)
    META[id] = {'h': h}

def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    want = [a for a in sys.argv[1:] if not a.startswith('-')]
    for n, w in RIDERS.items():
        if not want or n in want: rider(w)
    if not want or 'gear' in want:
        board('boardTwin', 1.54, .27, .018, 'twin')
        board('boardFree', 1.62, .28, .018, 'free')
        chair(); towerHead()
        pine('pineA', 10.0, 3); pine('pineB', 8.0, 11)
    obs = [o for o, _ in PARTS.values()]
    for o in obs: o.hide_render = True
    for o in obs:
        o.hide_render = False; K.bake_ao([o], samples=int(os.environ.get('SUMMIT_AO', 16))); o.hide_render = True
    kit = {}; total = 0
    for name, (o, flat) in PARTS.items():
        kit[name] = BK.pack(o, flat); total += BK.tri_count(o)
        print(name, BK.tri_count(o), 'tris')
    print('total', total, 'tris')
    META['_rest'] = {k: [round(c, 4) for c in v] for k, v in REST.items()}
    js = ('// Generated by tools/blender/summitkit.py in Blender ' + bpy.app.version_string + '. Do not edit by hand.\n'
          '// SUMMIT RUSH snowboarders as rigid sculpted parts with pivots at their joints, plus snowboards with bindings, a\n'
          '// chairlift chair, a lift-tower head and snowy pines: quantised positions (p), area-weighted normals (N), baked ambient\n'
          '// occlusion (a), palette slot per vertex (s: skin jacket pants trim hair dark white helmet lens), triangles (i).\n'
          '// Left limbs only; mirror for the right. Axes: x = the rider\'s left, y = up, z = forward. Boards: nose +z, base down.\n'
          'export const SUMMITKIT=' + json.dumps(kit, separators=(',', ':')) + ';\n'
          'export const SUMMIT_META=' + json.dumps(META, separators=(',', ':')) + ';\n')
    out = os.environ.get('SUMMIT_OUT') or os.path.join(K.ROOT, 'js', 'chars3d', 'summit.js')
    with open(out, 'w') as f: f.write(js)
    print(out, len(js) // 1024, 'KB')
    if os.environ.get('SUMMIT_BLEND'): bpy.ops.wm.save_as_mainfile(filepath=os.environ['SUMMIT_BLEND'])

if __name__ == '__main__':
    main()
