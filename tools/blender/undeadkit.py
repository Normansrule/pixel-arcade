# Pixel Arcade undead kit, built in Blender (bpy 5.x):  python3 tools/blender/undeadkit.py  -> js/chars3d/undead.js
# The walking dead for NIGHTFALL (zombies/): three body types, each split into rigid parts with the pivot at the joint
# (pelvis at the hips, belly, ribcage, neck, skull, hanging jaw, upper arm, forearm, clawed hand, thigh, shin, foot),
# matching the skeleton in zombies/corpse.js so the game can skin them onto one mesh and lurch, crawl and topple them.
#   shambler  a farmhand in a torn work shirt and jeans: a ripped-open flank with bare ribs, one sleeve gone, a gashed
#             shin, one shoe lost
#   runner    starved and fast: a bare, sunken chest with every rib showing, rags of a vest, cut-off trousers, bare feet,
#             a strip of scalp torn back to the skull
#   brute     a swollen labourer in a leather apron with iron straps, a bloated belly split along a seam, huge hands
# Every part is lofted from a radius profile (ragged cloth hems come from a hem line that wanders with the angle, holes
# are cut by noise), its ambient occlusion is baked in Cycles into vertex colours (a), and two more channels go out:
#   m  material id per vertex: 0 skin, 1 shirt, 2 trousers, 3 bone and teeth, 4 raw flesh, 5 leather, 6 hair, 7 iron
#   w  how bloodied the vertex is (wounds, mouth, drips), 0..1
# Blender axes while modelling: +Z up, the body faces -Y, +X is the body's left. Exported in three.js axes (x, z, -y).
import bpy, bmesh, sys, os, math, json, random
from mathutils import Vector, noise
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import charkit as K

SKIN, SHIRT, PANTS, BONE, FLESH, LEATHER, HAIR, IRON = range(8)
R = random.Random(7)

def sm(a, b, x):
    t = max(0.0, min(1.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)

def nz(x, y=0.0, z=0.0, s=1.0):
    return noise.noise(Vector((x * s + 3.1, y * s + 7.7, z * s + 1.3)))

# ---------------------------------------------------------------- mesh helpers
def new_obj(bm, name):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob)
    for p in me.polygons: p.use_smooth = True
    return ob

def loft(name, pt, NA=14, NL=10, tr=None, cap0=False, cap1=False, mid=SKIN, cut=None, axis_pt=None):
    """a tube: pt(t, a) -> (x, y, z) for t in 0..1 along it and a in 0..2pi around (a = 0 at the front, -Y, then toward
    +X). tr(a) -> (t0, t1) lets each angle start and end somewhere else (ragged hems). cut(center) deletes faces (holes).
    Normals are flipped outward from axis_pt(t)."""
    bm = bmesh.new(); rings = []
    for i in range(NL + 1):
        ring = []
        for j in range(NA):
            a = j / NA * 2 * math.pi
            t0, t1 = tr(a) if tr else (0.0, 1.0)
            t = t0 + (t1 - t0) * i / NL
            ring.append(bm.verts.new(Vector(pt(t, a))))
        rings.append(ring)
    for i in range(NL):
        for j in range(NA):
            j2 = (j + 1) % NA
            bm.faces.new((rings[i][j], rings[i][j2], rings[i + 1][j2], rings[i + 1][j]))
    for ring, on in ((rings[0], cap0), (rings[-1], cap1)):
        if on:
            c = Vector((0, 0, 0))
            for v in ring: c += v.co
            c /= len(ring); cv = bm.verts.new(c)
            for j in range(NA):
                bm.faces.new((ring[j], ring[(j + 1) % NA], cv))
    bm.normal_update()
    # orient: compare each face normal with the direction away from the tube's axis
    out = 0
    for f in bm.faces:
        c = f.calc_center_median()
        ax = Vector(axis_pt(c)) if axis_pt else Vector((0, 0, c.z))
        out += f.normal.dot(c - ax)
    if out < 0:
        bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
    if cut:
        dead = [f for f in bm.faces if cut(f.calc_center_median())]
        bmesh.ops.delete(bm, geom=dead, context='FACES')
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
    ob = new_obj(bm, name)
    set_mid(ob, mid)
    return ob

def tube(name, z0, z1, rad, NA=12, NL=8, cx=0.0, cy=0.0, **kw):
    """vertical tube from z0 to z1 with radius rad(t, a) -> (rx, ry), centred on (cx, cy) (numbers or functions of t)."""
    f = lambda v, t: v(t) if callable(v) else v
    def pt(t, a):
        rx, ry = rad(max(0.0, min(1.0, t)), a)
        return (f(cx, t) + rx * math.sin(a), f(cy, t) - ry * math.cos(a), z0 + (z1 - z0) * t)
    def axis(c):
        t = max(0, min(1, (c.z - z0) / (z1 - z0 or 1)))
        return (f(cx, t), f(cy, t), c.z)
    return loft(name, pt, NA, NL, axis_pt=axis, **kw)

def chain(name, pts, r, NA=6, mid=BONE, caps=True):
    """a thin tube through a list of points with radius r(t) (ribs, fingers, teeth roots, straps)."""
    P = [Vector(p) for p in pts]; n = len(P)
    def at(t):
        x = t * (n - 1); i = min(n - 2, int(x)); u = x - i
        return P[i].lerp(P[i + 1], u), (P[i + 1] - P[i]).normalized()
    def pt(t, a):
        c, d = at(t)
        up = Vector((0, 0, 1)) if abs(d.z) < .9 else Vector((1, 0, 0))
        s1 = d.cross(up).normalized(); s2 = d.cross(s1).normalized()
        rr = r(t) if callable(r) else r
        return c + (s1 * math.cos(a) + s2 * math.sin(a)) * rr
    return loft(name, pt, NA, max(2, n - 1), cap0=caps, cap1=caps, mid=mid, axis_pt=lambda c: nearest_axis(P, c))

def nearest_axis(P, c):
    best, bd = P[0], 1e9
    for i in range(len(P) - 1):
        a, b = P[i], P[i + 1]; ab = b - a
        t = max(0, min(1, (c - a).dot(ab) / max(1e-9, ab.length_squared)))
        q = a + ab * t; d = (c - q).length
        if d < bd: bd, best = d, q
    return best

def blob(name, c, r, mid=SKIN, n=6, push=None):
    """a deformed quad sphere: centre c, radii r = (rx, ry, rz); push(unit p) -> extra radius factor."""
    bm = K.quad_sphere(n)
    for v in bm.verts:
        u = v.co.normalized(); k = 1 + (push(u) if push else 0)
        v.co = Vector((c[0] + u.x * r[0] * k, c[1] + u.y * r[1] * k, c[2] + u.z * r[2] * k))
    ob = new_obj(bm, name); set_mid(ob, mid); return ob

def set_mid(ob, mid):
    """material id per vertex; mid is a number or a function of the vertex position."""
    me = ob.data
    if 'mid' not in me.attributes: me.attributes.new('mid', 'FLOAT', 'POINT')
    at = me.attributes['mid']
    for i, v in enumerate(me.vertices):
        at.data[i].value = float(mid(v.co) if callable(mid) else mid)

def solid(ob, th):
    m = ob.modifiers.new('so', 'SOLIDIFY'); m.thickness = th; m.offset = 1; m.use_even_offset = True
    bpy.context.view_layer.objects.active = ob; bpy.ops.object.modifier_apply(modifier='so')
    return ob

def decim(ob, tris):
    n = sum(len(p.vertices) - 2 for p in ob.data.polygons)
    if n <= tris: return
    m = ob.modifiers.new('dec', 'DECIMATE'); m.ratio = tris / n
    bpy.context.view_layer.objects.active = ob; bpy.ops.object.modifier_apply(modifier='dec')

def cloth(name, z0, z1, rad, hem0=None, hem1=None, holes=(), th=.007, mid=SHIRT, NA=16, NL=8, cx=0.0, cy=0.0):
    """a cloth sleeve around a body tube: ragged hems hem0(a)/hem1(a) give the t range per angle, holes are
    (centre, radius) pairs whose ragged edge is drawn by noise; solidified outward."""
    tr = (lambda a: (hem0(a) if hem0 else 0.0, hem1(a) if hem1 else 1.0))
    def cut(c):
        for hc, hr in holes:
            d = (c - Vector(hc)).length
            if d < hr * (1 + .45 * nz(c.x, c.y, c.z, 40)): return True
        return False
    ob = tube(name, z0, z1, rad, NA=NA, NL=NL, tr=tr, cut=cut if holes else None, mid=mid, cx=cx, cy=cy)
    return solid(ob, th)

def rag(a, base, amp, freq=5.0, seed=0.0):
    """a ragged hem line: base t plus torn teeth."""
    return base + amp * (.55 * math.sin(a * freq + seed) + .45 * nz(math.cos(a) * 2, math.sin(a) * 2, seed, 1.7))

def join_all(name, pieces):
    bpy.ops.object.select_all(action='DESELECT')
    for p in pieces: p.select_set(True)
    bpy.context.view_layer.objects.active = pieces[0]
    bpy.ops.object.join()
    ob = pieces[0]; ob.name = name; ob.data.name = name
    return ob

def flip_x(ob):
    """mirror a finished part to the other side (left to right), keeping normals outward."""
    me = ob.data
    for v in me.vertices: v.co.x = -v.co.x
    me.flip_normals(); me.update()
    return ob

def copy(ob, name):
    o2 = ob.copy(); o2.data = ob.data.copy(); o2.name = name; o2.data.name = name
    bpy.context.scene.collection.objects.link(o2)
    return o2

# ---------------------------------------------------------------- body pieces (shared by all three types)
# skeleton offsets (zombies/corpse.js): hips at 0.95 m; spine +0.12; chest +0.20; neck +0.28; head +0.08;
# shoulders (+-0.21, +0.22) off the chest; elbow -0.29; wrist -0.26; hip joints (+-0.10, -0.04); knee -0.43; ankle -0.43.

def torso_r(V, t, a, z):
    """ribcage profile, z from -0.03 (bottom) to 0.31 (base of the neck)."""
    b = V['bulk']; th = V['thin']
    rx = (.122 + .046 * sm(0, .6, t) - .098 * sm(.7, 1, t) ** 1.4) * b
    ry = (.088 + .022 * sm(0, .6, t) - .046 * sm(.74, 1, t) ** 1.4) * (b if V['type'] != 'brute' else b * 1.1)
    front = max(0, -math.cos(a)); back = max(0, math.cos(a)); side = abs(math.sin(a))
    k = 1 + .06 * front * math.exp(-((t - .62) / .14) ** 2) * (1 - th)          # chest
    k += .05 * back * math.exp(-((t - .7) / .15) ** 2) * (abs(math.sin(a)) ** .5)  # shoulder blades
    k -= .12 * th * side * sm(.0, .35, t) * (1 - sm(.5, .7, t))                   # starved waist
    if th > 0:  # ribs pressing through the skin
        k += .035 * th * side ** .7 * max(0, math.sin(t * 22)) * sm(.15, .3, t) * (1 - sm(.68, .8, t))
    return rx * k, ry * k

def chest_part(V, nm):
    pieces = []
    wound = V.get('flank')  # (a0, a1, t0, t1) raw opening on the ribs
    def in_wound(a, t):
        if not wound: return 0
        a0, a1, t0, t1 = wound
        da = (a - (a0 + a1) / 2) / ((a1 - a0) / 2); dt = (t - (t0 + t1) / 2) / ((t1 - t0) / 2)
        return 1 - sm(.6, 1.0, math.hypot(da, dt) + .25 * nz(a, t, 0, 3))
    def rad(t, a):
        rx, ry = torso_r(V, t, a, 0)
        k = 1 - .1 * in_wound(a, t)
        return rx * k, ry * k
    z0, z1 = -.03, .31
    body = tube(nm + '_c', z0, z1, rad, NA=18, NL=10, cap1=True, cap0=True,
                mid=lambda p: FLESH if wound and in_wound(math.atan2(p.x, -p.y) % (2 * math.pi), (p.z - z0) / (z1 - z0)) > .25 else SKIN)
    pieces.append(body)
    # shoulders and the collar
    for s in (1, -1):
        pieces.append(blob(nm + '_sh', (s * .185 * V['bulk'], .005, .2), (.068 * V['bulk'], .066 * V['bulk'], .07), n=4))
    if wound:  # bare ribs arcing over the opening
        a0, a1, t0, t1 = wound
        for k in range(4):
            t = t0 + (t1 - t0) * (k + .5) / 4
            pts = []
            for i in range(7):
                a = a0 - .1 + (a1 - a0 + .2) * i / 6
                rx, ry = torso_r(V, t, a, 0)
                z = z0 + (z1 - z0) * (t - .03 * i / 6)
                pts.append((rx * 1.0 * math.sin(a), -ry * 1.0 * math.cos(a), z))
            pieces.append(chain(nm + '_rib', pts, lambda u: .0105 - .003 * u, NA=6))
    sh = V.get('shirt')
    if sh:
        holes = list(sh.get('holes', ()))
        if wound:
            a0, a1, t0, t1 = wound; am, tm = (a0 + a1) / 2, (t0 + t1) / 2
            rx, ry = torso_r(V, tm, am, 0)
            holes.append(((rx * math.sin(am), -ry * math.cos(am), z0 + (z1 - z0) * tm), .085))
        def srad(t, a):
            rx, ry = torso_r(V, t, a, 0)
            g = .012 + .006 * max(0, -math.cos(a)) * sm(.6, .2, t)
            return rx + g, ry + g
        pieces.append(cloth(nm + '_shirt', z0 - .01, z1 - .03, srad, hem0=None, hem1=None, holes=holes,
                            mid=sh.get('mid', SHIRT), NA=18, NL=7))
    if V['type'] == 'brute':  # iron straps over the shoulders and a chain across the chest
        for s in (1, -1):
            pts = [(s * .07, -.135, .05), (s * .1, -.13, .2), (s * .12, -.06, .31), (s * .12, .06, .31), (s * .1, .12, .2), (s * .08, .12, .05)]
            pieces.append(chain(nm + '_strap', pts, .014, NA=4, mid=LEATHER))
        for s in (1, -1):
            pieces.append(blob(nm + '_rivet', (s * .1, -.15, .2), (.018, .012, .018), mid=IRON, n=2))
    return pieces

def belly_part(V, nm):
    b = V['bulk']; br = V['type'] == 'brute'
    def rad(t, a):
        rx = (.122 + .006 * t) * b; ry = (.088 + .004 * t) * b
        k = 1 - .08 * V['thin'] * abs(math.sin(a))
        if br: k += .45 * max(0, -math.cos(a)) ** 1.5 * math.sin(t * math.pi) ** .8   # the swollen gut
        if V['thin']: k -= .1 * max(0, -math.cos(a)) * math.sin(t * math.pi)           # sunken belly
        return rx * k, ry * k
    seam = V.get('seam')
    mid = SKIN
    if seam:  # a split along the belly: raw flesh in a vertical slit
        mid = lambda p: FLESH if abs(p.x - .02 * math.sin(p.z * 30)) < .022 and p.y < -.1 and -.0 < p.z < .17 else SKIN
    pieces = [tube(nm + '_b', -.04, .25, rad, NA=18, NL=8, cap0=True, cap1=True, mid=mid)]
    sh = V.get('shirt')
    if sh:
        def srad(t, a):
            rx, ry = rad(t, a); return rx + .013, ry + .013
        pieces.append(cloth(nm + '_shirtb', -.09, .26, srad, hem0=lambda a: rag(a, .02, .13, 7, 1.1), holes=sh.get('bholes', ()),
                            mid=sh.get('mid', SHIRT), NA=18, NL=7))
    if br:  # a length of rebar driven through the gut
        pieces.append(chain(nm + '_rebar', [(.06, .32, .02), (-.01, 0, .09), (-.07, -.36, .17)], .011, NA=5, mid=IRON, caps=True))
    return pieces

def pelvis_part(V, nm):
    b = V['bulk']
    def rad(t, a):
        rx = (.148 - .02 * sm(.6, 1, 1 - t)) * b; ry = (.1 + .008 * max(0, math.cos(a))) * b
        return rx * (1 - .05 * V['thin']), ry
    pieces = [tube(nm + '_p', -.15, .1, rad, NA=18, NL=6, cap0=True, cap1=True, mid=V.get('pantsMid', PANTS))]
    # belt
    def belt(t, a):
        rx, ry = rad(.85, a); return rx + .012, ry + .012
    pieces.append(cloth(nm + '_belt', .04, .085, belt, th=.006, mid=LEATHER, NA=18, NL=1))
    pieces.append(blob(nm + '_buckle', (0, -.115 * b, .062), (.026, .01, .02), mid=IRON, n=2))
    if V['type'] == 'brute':  # apron skirt over the thighs
        def ap(t, a):
            rx, ry = rad(t, a); return rx + .025 + .05 * (1 - t), ry + .03 + .06 * (1 - t)
        pieces.append(cloth(nm + '_apronp', -.3, .1, ap, hem0=lambda a: rag(a, .08, .1, 9, 2.0) if abs((a + math.pi) % (2 * math.pi) - math.pi) < 1.0 else .92,
                            th=.012, mid=LEATHER, NA=18, NL=6))
    return pieces

def neck_part(V, nm):
    r = .052 * (1.25 if V['type'] == 'brute' else 1) * (1 - .15 * V['thin'])
    def rad(t, a):
        k = 1 + .08 * math.sin(a * 3) * V['thin']  # tendons
        return r * k, r * .95 * k
    return [tube(nm + '_n', -.05, .1, rad, NA=10, NL=4)]

def head_part(V, nm):
    """the Blender-sculpted head from charkit, rotted: deeper sockets, sunken cheeks, a broken nose, the chin removed
    for the separate jaw, a mouth cavity, upper teeth, and per type a scalp tear or hair."""
    hk = .124 * (1.05 if V['type'] == 'brute' else 1)
    bm = K.quad_sphere(30)
    rot = V.get('scalp')
    for v in bm.verts:
        u = v.co.normalized()
        p = K.head_point(u.copy())
        f = -u.y
        # deeper eye sockets and gaunt cheeks
        for cx in (.34, -.34):
            p.y += .09 * sm(.3, .8, f) * math.exp(-(((p.x - cx) / .16) ** 2 + ((p.z - .1) / .12) ** 2) / 2)
        for cx in (.48, -.48):
            p.y += (.05 + .05 * V['thin']) * sm(.2, .7, f) * math.exp(-(((p.x - cx) / .15) ** 2 + ((p.z + .3) / .17) ** 2) / 2)
        # broken nose: flatten the tip
        p.y += .09 * sm(.5, .9, f) * math.exp(-((p.x / .09) ** 2 + ((p.z + .17) / .09) ** 2) / 2)
        # rot lumps
        p *= 1 + .02 * nz(p.x, p.y, p.z, 6)
        if V['type'] == 'brute': p.x *= 1.08; p.z *= .96
        v.co = Vector((p.x * hk * .96, p.y * hk, p.z * hk * 1.04 + .085))
    # take away the chin and lower lip: the jaw part replaces them
    dead = [f for f in bm.faces if (lambda c: c.z < .085 + (-.47) * hk * 1.04 and c.y < .2 * hk)(f.calc_center_median())]
    bmesh.ops.delete(bm, geom=dead, context='FACES')
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
    def hmid(p):
        u = Vector(((p.x) / hk, p.y / hk, (p.z - .085) / hk))
        if rot and u.z > .2 and u.x * rot > .05 and u.y > -.5 and (u.z - .2) + abs(u.x) * .3 + .15 * nz(u.x, u.y, u.z, 4) > .35:
            return BONE
        if V.get('hair') and u.z > .15 - .3 * max(0, u.y) and u.y > -.55 + .2 * nz(u.x, 0, u.z, 3) and not (rot and u.x * rot > 0):
            return HAIR
        return SKIN
    head = new_obj(bm, nm + '_h')
    decim(head, 640)
    set_mid(head, hmid)  # after the decimation, so ids never blend
    pieces = [head]
    # dark mouth cavity and the upper teeth
    pieces.append(blob(nm + '_mouth', (0, -.055, .03), (.05, .045, .03), mid=FLESH, n=3))
    for i in range(-3, 4):
        if R.random() < .2: continue
        x = i * .013
        y = -.098 + .012 * abs(i) ** 1.3 / 3
        pieces.append(blob(nm + '_tooth', (x, y, .022), (.006, .005, .011 + .004 * R.random()), mid=BONE, n=1))
    for s in (1, -1):  # sunken eyeballs (the game lights them from inside)
        pieces.append(blob(nm + '_eye', (s * .042, -.082, .097), (.017, .014, .015), mid=BONE, n=2))
    return pieces

def jaw_part(V, nm):
    b = 1.06 if V['type'] == 'brute' else 1
    def push(u):
        return -.25 * max(0, u.y) - .15 * max(0, u.z)
    pieces = [blob(nm + '_j', (0, -.045 * b, -.045), (.06 * b, .062 * b, .03), n=4, push=push,
                   mid=lambda p: BONE if V.get('jawbone') and p.x > .015 else SKIN)]
    for i in range(-3, 4):
        if R.random() < .25: continue
        x = i * .012
        pieces.append(blob(nm + '_lt', (x, -.088 + .01 * abs(i) ** 1.3 / 3, -.016), (.0055, .005, .01), mid=BONE, n=1))
    return pieces

def uarm_part(V, nm, side):
    b = V['bulk'] * V.get('arm', 1); r0 = .052 * b * (1 - .3 * V['thin'])
    def rad(t, a):
        r = r0 * (1 - .22 * t) * (1 + .12 * math.exp(-((t - .25) / .2) ** 2)) * (.35 + .65 * sm(-.05, .22, t) ** .5)
        return r, r * .92
    pieces = [tube(nm + '_ua', .06, -.3, rad, NA=10, NL=7, cap0=True, cap1=True)]
    sl = V.get('sleeve', {}).get(side)
    if sl is not None:
        def srad(t, a):
            r, _ = rad(t, a); g = (.009 + .004 * t) * sm(-.1, .2, t)
            return r + g, r * .92 + g
        pieces.append(cloth(nm + '_sl', .07, -.3, srad, hem1=lambda a: min(1.0, rag(a, sl, .12, 5, side * 2.3)), mid=V['shirt'].get('mid', SHIRT), NA=10, NL=6))
    if V['type'] == 'brute' and side > 0:
        pieces.append(cloth(nm + '_band', -.12, -.17, lambda t, a: (r0 * .97 + .01, r0 * .9 + .01), th=.008, mid=IRON, NA=12, NL=1))
    return pieces

def farm_part(V, nm, side):
    b = V['bulk'] * V.get('arm', 1); r0 = .045 * b * (1 - .3 * V['thin'])
    gash = V.get('armgash') == side
    def rad(t, a):
        r = r0 * (1 - .32 * t) * (1 + .1 * math.exp(-((t - .2) / .2) ** 2))
        if gash and -.6 < ((a + math.pi) % (2 * math.pi) - math.pi) < .9 and .25 < t < .75: r *= .82
        return r, r * .88
    mid = SKIN
    if gash: mid = lambda p: FLESH if p.y < -.01 and -.21 < p.z < -.06 else SKIN
    pieces = [tube(nm + '_fa', .02, -.27, rad, NA=12, NL=6, cap0=True, cap1=True, mid=mid)]
    if gash:  # the ulna showing through
        pieces.append(chain(nm + '_ulna', [(.004, -.034, -.04), (.0, -.038, -.14), (-.004, -.03, -.23)], .009, NA=5))
    sl = V.get('sleeve2', {}).get(side)
    if sl is not None:
        def srad(t, a):
            r, _ = rad(t, a); g = .011
            return r + g, r * .88 + g
        pieces.append(cloth(nm + '_sl2', .04, -.27, srad, hem1=lambda a: min(1.0, rag(a, sl, .14, 4, side)), mid=V['shirt'].get('mid', SHIRT), NA=12, NL=5))
    return pieces

def hand_part(V, nm, side):
    k = V['bulk'] * (1.25 if V['type'] == 'brute' else 1)
    pieces = [blob(nm + '_palm', (0, -.008, -.05), (.04 * k, .019 * k, .052 * k), n=2)]
    for i in range(4):
        x = (-.027 + i * .018) * k
        L = (.055 + .012 * (1 - abs(i - 1.5) / 1.5)) * k
        curl = .9 if V['type'] != 'runner' else 1.2
        pts = [(x, -.008, -.095 * k)]
        a = 0
        for s in range(3):
            a += curl / 3
            p = pts[-1]
            pts.append((x, p[1] - math.sin(a) * L / 3, p[2] - math.cos(a) * L / 3))
        pieces.append(chain(nm + '_fi', pts, lambda u: (.0095 - .003 * u) * k, NA=4, mid=SKIN))
        pieces.append(blob(nm + '_nail', (x, pts[-1][1] - .004, pts[-1][2] + .002), (.006 * k, .005 * k, .006 * k), mid=BONE, n=1))
    pts = [(-.03 * k, -.022, -.035 * k), (-.04 * k, -.045, -.062 * k), (-.035 * k, -.06, -.085 * k)]
    pieces.append(chain(nm + '_th', pts, lambda u: (.011 - .003 * u) * k, NA=4, mid=SKIN))
    return pieces

def thigh_part(V, nm, side):
    b = V['bulk']; r0 = .082 * b * (1 - .28 * V['thin'])
    def rad(t, a):
        r = r0 * (1 - .3 * t) * (1 + .05 * max(0, -math.cos(a)))
        return r, r * .95
    pieces = [tube(nm + '_th', .06, -.45, rad, NA=12, NL=6, cap0=True, cap1=True)]
    pt = V['pants']
    def prad(t, a):
        r, _ = rad(t, a); g = .016 + .01 * t
        return r + g, r * .95 + g
    hem = pt.get('thigh', {}).get(side, 1.0)
    holes = pt.get('thighHoles', {}).get(side, ())
    pieces.append(cloth(nm + '_pt', .07, -.45, prad, hem1=lambda a: min(1.0, rag(a, hem, .1, 6, side * 3)), holes=holes, mid=V.get('pantsMid', PANTS), NA=10, NL=5))
    return pieces

def shin_part(V, nm, side):
    b = V['bulk']; r0 = .062 * b * (1 - .28 * V['thin'])
    gash = V.get('shingash') == side
    def rad(t, a):
        r = r0 * (1 - .38 * t) * (1 + .18 * max(0, math.cos(a)) * math.exp(-((t - .3) / .2) ** 2))  # calf
        if gash and abs(((a + math.pi) % (2 * math.pi) - math.pi)) < .8 and .2 < t < .6: r *= .85
        return r, r * .95
    mid = SKIN
    if gash: mid = lambda p: FLESH if p.y < -.02 and -.27 < p.z < -.08 else SKIN
    pieces = [tube(nm + '_sh', .03, -.45, rad, NA=12, NL=6, cap0=True, cap1=True, mid=mid)]
    if gash:
        pieces.append(chain(nm + '_tib', [(0, -.05, -.06), (0, -.048, -.18), (0, -.04, -.3)], .011, NA=5))
    pt = V['pants']
    sh = pt.get('shin', {}).get(side)
    if sh is not None:
        def prad(t, a):
            r, _ = rad(t, a); g = .02 + .012 * t
            return r + g, r * .95 + g
        pieces.append(cloth(nm + '_pts', .06, -.44, prad, hem1=lambda a: min(1.0, rag(a, sh, .1, 5, side * 1.7)),
                            holes=pt.get('shinHoles', {}).get(side, ()), mid=V.get('pantsMid', PANTS), NA=10, NL=5))
    return pieces

def foot_part(V, nm, side):
    k = V['bulk'] * (1.15 if V['type'] == 'brute' else 1)
    shoe = V.get('shoes', {}).get(side, False)
    pieces = []
    if shoe:
        pieces.append(blob(nm + '_shoe', (0, -.045 * k, -.025), (.052 * k, .125 * k, .045), mid=LEATHER, n=4,
                           push=lambda u: -.25 * max(0, u.z) * max(0, -u.y) - .2 * max(0, -u.z) * 0))
        pieces.append(blob(nm + '_sole', (0, -.045 * k, -.062), (.055 * k, .128 * k, .012), mid=LEATHER, n=3))
        pieces.append(tube(nm + '_ank', .03, -.02, lambda t, a: (.045 * k, .043 * k), NA=10, NL=2, cap0=True))
    else:
        pieces.append(blob(nm + '_ft', (0, -.04 * k, -.03), (.045 * k, .11 * k, .033), n=4, push=lambda u: -.3 * max(0, u.z) * max(0, -u.y)))
        for i in range(5):
            x = (-.026 + i * .013) * k
            pieces.append(blob(nm + '_toe', (x, -.145 * k + .008 * abs(i - 1), -.05), (.008 * k, .013 * k, .009), n=1,
                               mid=SKIN))
    return pieces

# ---------------------------------------------------------------- the three body types
TYPES = {
    'shambler': {'type': 'shambler', 'bulk': 1.0, 'thin': .0, 'flank': (.25, 1.25, .28, .7), 'hair': True, 'jawbone': True,
                 'shirt': {'mid': SHIRT, 'holes': [((-.08, -.11, .05), .03), ((.1, .09, .2), .04)], 'bholes': [((-.09, -.1, .12), .035)]},
                 'sleeve': {1: .95, -1: .2}, 'sleeve2': {1: .55},
                 'pants': {'thigh': {1: 1.0, -1: 1.0}, 'shin': {1: .95, -1: .35}, 'thighHoles': {1: [((-.0, -.1, -.3), .03)]}},
                 'shingash': -1, 'armgash': -1, 'shoes': {1: True, -1: False}},
    'runner': {'type': 'runner', 'bulk': .93, 'thin': 1.0, 'scalp': 1, 'hair': True,
               'shirt': None, 'sleeve': {}, 'sleeve2': {},
               'pants': {'thigh': {1: .9, -1: 1.0}, 'shin': {-1: .25}, 'thighHoles': {1: [((.02, -.08, -.15), .025)]}},
               'armgash': 1, 'shoes': {}},
    'brute': {'type': 'brute', 'bulk': 1.25, 'arm': 1.4, 'thin': .0, 'seam': True, 'hair': False, 'jawbone': False,
              'shirt': {'mid': SHIRT, 'holes': [((.14, -.08, .22), .05)], 'bholes': []},
              'sleeve': {1: .45, -1: .3}, 'sleeve2': {},
              'pants': {'thigh': {1: 1.0, -1: 1.0}, 'shin': {1: 1.0, -1: .9}},
              'shingash': None, 'shoes': {1: True, -1: True}},
}
# the runner wears rags of a vest
TYPES['runner']['shirt'] = {'mid': SHIRT, 'holes': [((0, -.12, .12), .09), ((-.1, -.09, .02), .05), ((.11, .08, .1), .06), ((.0, .11, .24), .05)],
                            'bholes': [((0, -.11, .12), .08), ((.1, .08, .05), .06)]}

BONES = ['hips', 'spine', 'chest', 'neck', 'head', 'jaw', 'shL', 'elL', 'haL', 'shR', 'elR', 'haR', 'thL', 'knL', 'ftL', 'thR', 'knR', 'ftR']

def build_type(key):
    V = TYPES[key]; nm = key
    parts = {}
    parts['hips'] = pelvis_part(V, nm + 'Hips')
    parts['spine'] = belly_part(V, nm + 'Spine')
    parts['chest'] = chest_part(V, nm + 'Chest')
    parts['neck'] = neck_part(V, nm + 'Neck')
    parts['head'] = head_part(V, nm + 'Head')
    parts['jaw'] = jaw_part(V, nm + 'Jaw')
    for sd, s in (('L', 1), ('R', -1)):
        parts['sh' + sd] = uarm_part(V, nm + 'Sh' + sd, s)
        parts['el' + sd] = farm_part(V, nm + 'El' + sd, s)
        parts['ha' + sd] = hand_part(V, nm + 'Ha' + sd, s)
        parts['th' + sd] = thigh_part(V, nm + 'Th' + sd, s)
        parts['kn' + sd] = shin_part(V, nm + 'Kn' + sd, s)
        parts['ft' + sd] = foot_part(V, nm + 'Ft' + sd, s)
    out = {}
    for bone in BONES:
        pcs = parts[bone]
        ob = join_all(key + '_' + bone, pcs) if len(pcs) > 1 else pcs[0]
        ob.name = key + '_' + bone
        for p in ob.data.polygons: p.use_smooth = True
        if bone.endswith('R') and bone[:2] in ('sh', 'el', 'ha', 'th', 'kn', 'ft'):
            for v in ob.data.vertices: v.co.x = -v.co.x
            ob.data.flip_normals(); ob.data.update()
        out[bone] = ob
    return out

# ---------------------------------------------------------------- blood and export
WOUNDS = {}

def blood(key, bone, p, mid):
    """0..1 bloodiness: raw flesh and torn bone edges, the mouth and chin, drips down the shirt front, splashes."""
    w = 0.0
    if mid == FLESH: w = .9
    if bone in ('head', 'jaw'):
        w = max(w, sm(.07, .0, p.z) * sm(.0, -.09, p.y) * .9)
    if bone in ('chest', 'spine') and mid in (SHIRT, SKIN):
        drip = sm(.06, .0, abs(p.x + .02 * math.sin(p.z * 40))) * sm(-.06, -.12, p.y)
        w = max(w, drip * (.55 + .4 * nz(p.x, p.y, p.z, 25)))
    w = max(w, sm(.35, .7, nz(p.x, p.y, p.z, 14) + .3 * nz(p.x, p.y, p.z, 41)) * (.75 if mid in (SHIRT, PANTS, SKIN) else .3))
    if mid in (BONE,): w *= .35
    return max(0.0, min(1.0, w))

def pack_part(key, bone, ob):
    d = K.pack(ob)
    me = ob.data
    mids = [int(round(a.value)) for a in me.attributes['mid'].data]
    d['m'] = K.b64('B', mids)
    d['w'] = K.b64('B', [int(blood(key, bone, v.co, mids[i]) * 255) for i, v in enumerate(me.vertices)])
    return d

def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    kit = {}
    allp = []
    for key in TYPES:
        parts = build_type(key)
        for bone, ob in parts.items():
            allp.append((key, bone, ob)); ob.hide_render = True
    tot = 0
    for key, bone, ob in allp:
        n = sum(len(p.vertices) - 2 for p in ob.data.polygons); tot += n
        if os.environ.get('UNDEAD_LIST'): print(' ', ob.name, n)
        ob.hide_render = False; K.bake_ao([ob], samples=int(os.environ.get('UNDEAD_AO', '24'))); ob.hide_render = True
    print('undead tris', tot)
    for key, bone, ob in allp:
        kit.setdefault(key, {})[bone] = pack_part(key, bone, ob)
    js = ('// Generated by tools/blender/undeadkit.py in Blender ' + bpy.app.version_string + '. Do not edit by hand.\n'
          '// NIGHTFALL undead (shambler, runner, brute) as rigid parts per bone with their pivot at the joint, baked ambient\n'
          '// occlusion (a), a material id per vertex (m: 0 skin, 1 shirt, 2 trousers, 3 bone, 4 flesh, 5 leather, 6 hair, 7 iron)\n'
          '// and a blood weight (w). Faces +z, up +y, metres; bone offsets are listed in zombies/corpse.js.\n'
          'export const UNDEAD=' + json.dumps(kit, separators=(',', ':')) + ';\n')
    with open(os.path.join(K.ROOT, 'js', 'chars3d', 'undead.js'), 'w') as f: f.write(js)
    print('undead.js', len(js) // 1024, 'KB')
    out = os.environ.get('UNDEAD_BLEND')
    if out: bpy.ops.wm.save_as_mainfile(filepath=out)

if __name__ == '__main__':
    main()
