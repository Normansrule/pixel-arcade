# Pixel Arcade Warden kit, built in Blender (bpy 5.x):  python3 tools/blender/wardenkit.py  -> js/chars3d/wardens.js
# First used by STARWARDEN. Original designs, every piece a rigid part with its pivot at a joint and Cycles-baked AO.
#   Guardians (one shared undersuit: pelvis, abdomen, arms, gauntlets, hands, thighs, shins, boots) in three classes:
#     strider  a lean hunter: a slit-visor helm under a deep hood, a strapped vest, small angular pauldrons and a long
#              tattered two-piece cloak hanging from the shoulders.
#     bulwark  a heavy vanguard: a broad crested helm with a T-visor, a massive cuirass, triple-layered pauldrons, heavy
#              gauntlets and a cloth mark (tabard) hanging from the belt.
#     seer     a robed mystic: a tall smooth helm with a fanned crown and circlet, a slim chest with a high back collar,
#              rounded pauldrons, a long coat (back skirt + two front tails that follow the thighs) and a glowing bond
#              worn on the left forearm.
#   Enemies (tinted per faction in game):
#     ag_*     a hunched three-eyed alien soldier with a swept crest, mandibles, a collared carapace, clawed hands and
#              digitigrade legs (grunts and rushers).
#     cp_*     a shielded captain: a horned helm, a broad breastplate under a shoulder mantle and armoured loin plates.
#     br_*     a hulking brute with a dorsal ridge of spikes, tusks, huge knuckled fists (heavies) and, with bs_crown and
#              bs_spire, the strike boss: a crown of spires over the head and shoulder spires.
#     dr_*     a flying drone: a spindle hull with four fins, a lit eye and a spinning halo ring.
#   Exotic weapons (x_*): SUNSPIRE hand cannon, GALEHEART auto rifle, HALCYON pulse rifle, NIGHTWHISPER sniper,
#     CATACLYSM rocket launcher and RIFTMAW shotgun, gripped at the origin, front -z, with their muzzles in meta.muzzle.
# Each vertex stores three masks: m (1 = armour plate / finish, 0 = undersuit / dark metal), e (1 = a light) and
# c (1 = accent trim or cloth emblem). meta.rig holds joint offsets per body, meta.cloth lists the cloth parts.
# Geometry is modelled in three.js axes (metres, front -z), built 4x size for a stable bake, converted to Blender axes
# and packed with charkit.pack(); each part stores S = .25, the scale back to metres. WARDEN_FAST=1 skips the bake.
import bpy, bmesh, sys, os, math, json
from mathutils import Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import charkit as K

F = 4.0
NA = 26
PI = math.pi
FRONT, BACK, RIGHT, LEFT = PI, 0.0, PI / 2, -PI / 2
UP = 0.0

def g(x, c, w): return math.exp(-((x - c) / w) ** 2)
def ga(a, c, w):
    d = (a - c + PI) % (2 * PI) - PI
    return math.exp(-(d / w) ** 2)
def sides(a, w): return ga(a, RIGHT, w) + ga(a, LEFT, w)
def sm(a, b, x):
    t = max(0.0, min(1.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)
def groove(t, at, w=.01, depth=.035): return 1 - depth * g(t, at, w)
def se(a, n):
    s, c = math.sin(a), math.cos(a)
    return math.copysign(abs(s) ** (2 / n), s), math.copysign(abs(c) ** (2 / n), c)
def dense(*marks, base=26):
    s = {round(j / base, 4) for j in range(base + 1)}
    for m in marks:
        for d in (-.016, 0, .016):
            if 0 < m + d < 1: s.add(round(m + d, 4))
    return sorted(s)
def clamp01(v): return max(0.0, min(1.0, v))

def to_b(p): return Vector((p[0] * F, -p[2] * F, p[1] * F))
def from_b(p): return (p.x / F, p.z / F, -p.y / F)

def new_obj(name, bm, smooth=True):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob)
    for p in me.polygons: p.use_smooth = smooth
    return ob

def apply_mod(ob, kind, **kw):
    m = ob.modifiers.new(kind, kind)
    for k, v in kw.items(): setattr(m, k, v)
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.modifier_apply(modifier=m.name)

def loft(name, prof, ts=None, n=2.6, caps=(.5, .5), tf=None, sub=1, na=NA):
    """prof(t, a) -> (y, w, d, cx, cz, k): a ring in the local xz plane at height y. tf maps local -> three.js axes."""
    tl = ts or [j / 26 for j in range(27)]
    rings = []
    for t in tl:
        ring = []
        for i in range(na):
            a = i / na * 2 * PI
            y, w, d, cx, cz, k = prof(t, a)
            sx, sz = se(a, n)
            ring.append([cx + sx * w * k, y, cz + sz * d * k])
        rings.append(ring)
    pts = [p for r in rings for p in r]
    faces = []
    for j in range(len(rings) - 1):
        for i in range(na):
            faces.append((j * na + i, j * na + (i + 1) % na, (j + 1) * na + (i + 1) % na, (j + 1) * na + i))
    for end, kk in ((0, caps[0]), (len(rings) - 1, caps[1])):
        base = rings[end]; sgn = 1 if end == 0 else -1
        cx = sum(p[0] for p in base) / na; cz = sum(p[2] for p in base) / na; y0 = sum(p[1] for p in base) / na
        rad = max(math.hypot(p[0] - cx, p[2] - cz) for p in base)
        prev = [end * na + i for i in range(na)]
        for s in (1, 2):
            f = math.cos(s / 3 * PI / 2); hh = math.sin(s / 3 * PI / 2)
            idx = []
            for p in base:
                pts.append([cx + (p[0] - cx) * f, y0 + sgn * hh * rad * kk, cz + (p[2] - cz) * f]); idx.append(len(pts) - 1)
            for i in range(na): faces.append((prev[i], prev[(i + 1) % na], idx[(i + 1) % na], idx[i]))
            prev = idx
        pts.append([cx, y0 + sgn * rad * kk, cz]); pole = len(pts) - 1
        for i in range(na): faces.append((prev[i], prev[(i + 1) % na], pole))
    bm = bmesh.new()
    vs = [bm.verts.new(to_b(tf(*p) if tf else p)) for p in pts]
    for fc in faces:
        try: bm.faces.new([vs[i] for i in fc])
        except ValueError: pass
    ob = new_obj(name, bm)
    if sub: apply_mod(ob, 'SUBSURF', levels=sub)
    return ob

def lathe(name, prof, seg=20, tf=None):
    """prof: [(r, y)] revolved about local y"""
    bm = bmesh.new(); rings = []
    for (r, y) in prof:
        row = []
        for i in range(seg):
            p = (math.cos(i / seg * 2 * PI) * r, y, math.sin(i / seg * 2 * PI) * r)
            row.append(bm.verts.new(to_b(tf(*p) if tf else p)))
        rings.append(row)
    for k in range(len(rings) - 1):
        A, B = rings[k], rings[k + 1]
        for i in range(seg):
            try: bm.faces.new((A[i], A[(i + 1) % seg], B[(i + 1) % seg], B[i]))
            except ValueError: pass
    try: bm.faces.new(rings[0]); bm.faces.new(rings[-1][::-1])
    except ValueError: pass
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-6)
    return new_obj(name, bm)

def ellip(name, c, r, seg=14, rings=9):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=rings, radius=1)
    for v in bm.verts: v.co = to_b((c[0] + v.co.x * r[0], c[1] + v.co.z * r[1], c[2] + v.co.y * r[2]))
    return new_obj(name, bm)

def cone(name, base, tip, r, seg=8, r2=0.0):
    b, t = Vector(base), Vector(tip); ax = (t - b); ax.normalize()
    q = Vector((0, 1, 0)).rotation_difference(ax)
    bm = bmesh.new(); ring = []; top = []
    for i in range(seg):
        a = i / seg * 2 * PI
        ring.append(bm.verts.new(to_b(tuple(b + q @ Vector((math.cos(a) * r, 0, math.sin(a) * r))))))
    if r2 > 0:
        L = (t - b).length
        for i in range(seg):
            a = i / seg * 2 * PI
            top.append(bm.verts.new(to_b(tuple(b + q @ Vector((math.cos(a) * r2, L, math.sin(a) * r2))))))
        for i in range(seg): bm.faces.new((ring[i], ring[(i + 1) % seg], top[(i + 1) % seg], top[i]))
        bm.faces.new(top[::-1])
    else:
        tipv = bm.verts.new(to_b(tuple(t)))
        for i in range(seg): bm.faces.new((ring[i], ring[(i + 1) % seg], tipv))
    bm.faces.new(ring[::-1])
    return new_obj(name, bm)

def rod(name, a, b, r, seg=12): return cone(name, a, b, r, seg, r2=r)

def torus(name, c, R, r, axis='z', seg=28, rs=8, squash=1.0):
    """ring of radius R about an axis through c (three.js axes)"""
    bm = bmesh.new(); rows = []
    for i in range(seg):
        u = i / seg * 2 * PI; row = []
        for j in range(rs):
            v = j / rs * 2 * PI
            rr = R + r * math.cos(v); h = r * math.sin(v) * squash
            if axis == 'z': p = (c[0] + rr * math.cos(u), c[1] + rr * math.sin(u), c[2] + h)
            elif axis == 'y': p = (c[0] + rr * math.cos(u), c[1] + h, c[2] + rr * math.sin(u))
            else: p = (c[0] + h, c[1] + rr * math.sin(u), c[2] + rr * math.cos(u))
            row.append(bm.verts.new(to_b(p)))
        rows.append(row)
    for i in range(seg):
        A, B = rows[i], rows[(i + 1) % seg]
        for j in range(rs): bm.faces.new((A[j], A[(j + 1) % rs], B[(j + 1) % rs], B[j]))
    return new_obj(name, bm)

def rbox(name, c, s, bev=.2, rot=None):
    """rounded box: centre c, full size s (three.js axes), bevel as a fraction of the smallest side; rot = (rx, ry, rz)"""
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    from mathutils import Euler
    e = Euler(rot or (0, 0, 0), 'XYZ')
    for v in bm.verts:
        p = Vector((v.co.x * s[0], v.co.y * s[1], v.co.z * s[2]))
        if rot: p.rotate(e)
        v.co = to_b((c[0] + p.x, c[1] + p.y, c[2] + p.z))
    ob = new_obj(name, bm, smooth=True)
    apply_mod(ob, 'BEVEL', width=min(s) * bev * F, segments=2, limit_method='NONE')
    return ob

def sheet(name, P, nu, nv, thick, sub=1):
    """cloth: a grid P(u, v) -> three.js point, solidified"""
    bm = bmesh.new()
    grid = [[bm.verts.new(to_b(P(i / nu, j / nv))) for i in range(nu + 1)] for j in range(nv + 1)]
    for j in range(nv):
        for i in range(nu): bm.faces.new((grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]))
    ob = new_obj(name, bm)
    apply_mod(ob, 'SOLIDIFY', thickness=thick * F, offset=0)
    if sub: apply_mod(ob, 'SUBSURF', levels=sub)
    return ob

def shell(name, c, R, u0, u1, v0, v1, thick, nu=24, nv=12, sub=1):
    """a section of an ellipsoid (u = 0 faces -z), solidified inward"""
    bm = bmesh.new(); grid = []
    for j in range(nv + 1):
        v = v0 + (v1 - v0) * j / nv; row = []
        for i in range(nu + 1):
            u = u0 + (u1 - u0) * i / nu
            row.append(bm.verts.new(to_b((c[0] + R[0] * math.sin(u) * math.cos(v), c[1] + R[1] * math.sin(v), c[2] - R[2] * math.cos(u) * math.cos(v)))))
        grid.append(row)
    for j in range(nv):
        for i in range(nu): bm.faces.new((grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]))
    ob = new_obj(name, bm)
    apply_mod(ob, 'SOLIDIFY', thickness=thick * F, offset=-1)
    if sub: apply_mod(ob, 'SUBSURF', levels=sub)
    return ob

def join(a, *bs):
    for b in bs: K.join(a, b)
    return a

ZFWD = lambda x, y, z: (x, z, y)   # loft axis y -> three.js z
ONE = lambda *p: 1
ZERO = lambda *p: 0

# =============================================================== shared guardian undersuit
def p_pelvis(t, a):
    w = .158 - .042 * sm(.45, 1, t); d = .104 - .02 * sm(.5, 1, t)
    k = 1 + .12 * g(t, .7, .18) * ga(a, FRONT, .45)
    k *= 1 + .1 * g(t, .55, .22) * sides(a, .35)
    k *= 1 + .07 * g(t, .14, .06)
    k *= groove(t, .26, .012, .04)
    return .06 - t * .22, w, d, 0, -.01 * g(t, .7, .2), k

def p_abdo(t, a):
    w = .114 - .012 * g(t, .5, .3); d = .084
    k = 1 + .06 * ga(a, FRONT, .8) * (g(t, .25, .09) + g(t, .55, .09) + g(t, .82, .08))
    k *= groove(t, .4, .012, .05) * groove(t, .68, .012, .05)
    return .2 - t * .26, w, d, 0, 0, k

def p_uarm(t, a):
    w = .07 - .01 * t
    k = 1 + .09 * g(t, .4, .22) * (ga(a, FRONT, .7) + ga(a, RIGHT, .7))
    for at in (.18, .78): k *= groove(t, at, .012, .04)
    return .02 - t * .3, w, w * 1.03, 0, 0, k

def p_farm(t, a, heavy=1.0):
    w = (.06 - .008 * t + .02 * sm(.5, .85, t) - .02 * sm(.88, 1, t)) * heavy
    k = 1 + .06 * ga(a, RIGHT, .45) * g(t, .55, .3)
    k *= 1 + .05 * g(t, .82, .05)
    for at in (.3, .62): k *= groove(t, at, .01, .03)
    return 0.0 - t * .29, w, w * 1.08, 0, 0, k

def p_hand(t, a):
    w = .043 + .008 * g(t, .5, .3); d = .05 - .012 * sm(.6, 1, t)
    k = 1 + .04 * g(t, .7, .06) + .04 * g(t, .86, .05)
    return 0 - t * .12, w, d, 0, -.012 * t, k

def p_thigh(t, a):
    w = .09 - .02 * sm(.1, 1, t)
    k = 1 + .08 * ga(a, FRONT, .7) * g(t, .45, .3) + .05 * ga(a, RIGHT, .6) * g(t, .3, .25)
    k *= groove(t, .5, .01, .03) * groove(t, .12, .01, .03)
    return .02 - t * .44, w, w * 1.04, 0, 0, k

def p_shin(t, a):
    w = .068 - .018 * sm(.2, 1, t) + .006 * g(t, .35, .2)
    k = 1 + .32 * g(t, .06, .07) * ga(a, FRONT, .7)
    k *= 1 + .07 * ga(a, FRONT, .25) * g(t, .55, .35)
    k *= 1 + .05 * g(t, .3, .15) * ga(a, BACK, .8)
    k *= groove(t, .16, .01, .04) * groove(t, .84, .01, .03)
    return .03 - t * .45, w, w * 1.1, 0, 0, k

def p_boot(t, a):
    s = sm(.25, 1, t)
    w = .058 + .014 * s; d = .062 + .085 * s
    k = (1 + .05 * g(t, .15, .08)) * groove(t, .35, .012, .03) * (1 + .04 * ga(a, FRONT, .4) * s)
    return 0 - t * .1, w, d, 0, -.055 * s, k

def suit():
    P = {}
    P['w_pelvis'] = (loft('w_pelvis', p_pelvis, dense(.26), 3.0, (.4, .5)), lambda x, y, z: 0 if y > -.005 else 1,
                     lambda x, y, z: 1 if (z < -.1 and abs(x) < .028 and abs(y - .03) < .012) else 0, lambda x, y, z: 1 if abs(y - .03) < .02 else 0)
    P['w_abdo'] = (loft('w_abdo', p_abdo, dense(.4, .68), 3.2, (.4, .4)), lambda x, y, z: 1 if z < -.03 else 0, ZERO, ZERO)
    P['w_uarm'] = (loft('w_uarm', p_uarm, dense(.18, .78), 2.8, (.4, .4)), lambda x, y, z: 1 if (-.24 < y < -.05 and (z < -.02 or x > .03)) else 0, ZERO, ZERO)
    P['w_farm'] = (loft('w_farm', p_farm, dense(.3, .62), 3.0, (.4, .4)), lambda x, y, z: 1 if y > -.27 else 0,
                   lambda x, y, z: 1 if (x > .055 and -.2 < y < -.1 and abs(z) < .012) else 0, lambda x, y, z: 1 if abs(y + .24) < .012 else 0)
    P['bw_farm'] = (loft('bw_farm', lambda t, a: p_farm(t, a, 1.28), dense(.3, .62), 3.6, (.4, .4)), lambda x, y, z: 1 if y > -.27 else 0,
                    lambda x, y, z: 1 if (x > .07 and -.2 < y < -.1 and abs(z) < .014) else 0, lambda x, y, z: 1 if abs(y + .24) < .014 else 0)
    P['w_hand'] = (loft('w_hand', p_hand, None, 3.2, (.4, .5)), ZERO, ZERO, ZERO)
    P['w_thigh'] = (loft('w_thigh', p_thigh, dense(.12, .5), 2.6, (.5, .5)), lambda x, y, z: 1 if (-.38 < y < -.03 and (z < 0 or x > .04)) else 0, ZERO, ZERO)
    P['w_shin'] = (loft('w_shin', p_shin, dense(.16, .84), 2.8, (.6, .4)), ONE, lambda x, y, z: 1 if (z < -.07 and abs(y + .28) < .01) else 0, lambda x, y, z: 1 if (z < -.06 and abs(y + .05) < .015) else 0)
    P['w_boot'] = (loft('w_boot', p_boot, dense(.35), 3.0, (.3, .25)), lambda x, y, z: 0 if y < -.085 else 1, ZERO, ZERO)
    return P

# =============================================================== class pieces
def p_chest(kind):
    def f(t, a):
        sh = sm(0, .22, t)
        if kind == 'st':
            w = .11 + .14 * sh - .075 * sm(.45, .95, t); d = .09 + .05 * sh - .025 * sm(.5, .95, t)
            k = 1 + .12 * g(t, .33, .1) * (ga(a, FRONT - .45, .35) + ga(a, FRONT + .45, .35))
            k *= 1 + .18 * g(t, .05, .05)
            k *= 1 + .05 * ga(a, FRONT + (t - .4) * 2.4, .12) * g(t, .4, .25)
            for at in (.18, .6): k *= groove(t, at, .01, .03)
        elif kind == 'bw':
            w = .13 + .17 * sh - .07 * sm(.45, .95, t); d = .1 + .07 * sh - .02 * sm(.5, .95, t)
            k = 1 + .2 * g(t, .34, .12) * (ga(a, FRONT - .5, .4) + ga(a, FRONT + .5, .4))
            k *= 1 - .06 * ga(a, FRONT, .08) * g(t, .34, .14)
            k *= 1 + .1 * g(t, .28, .16) * (ga(a, BACK - .6, .45) + ga(a, BACK + .6, .45))
            k *= 1 + .12 * g(t, .06, .05)
            for at in (.14, .52, .64, .76): k *= groove(t, at, .01, .035)
        else:
            w = .105 + .13 * sh - .07 * sm(.4, .95, t); d = .088 + .045 * sh - .02 * sm(.5, .95, t)
            k = 1 + .1 * g(t, .3, .12) * ga(a, FRONT, .7)
            k *= 1 + .08 * g(t, .55, .2) * ga(a, FRONT, .25)
            for at in (.2, .46, .7): k *= groove(t, at, .01, .03)
        return .25 - t * .45, w, d, 0, .01 * g(t, .3, .2), k
    return f

def p_pauld(kind):
    def f(t, a):
        dome = math.sqrt(max(0, 1 - max(0, (.35 - t) / .35) ** 2))
        if kind == 'st':
            w = .11 * (.1 + .9 * dome); d = .1 * (.1 + .9 * dome); k = 1 + .08 * ga(a, RIGHT, .5) * g(t, .5, .25); return .08 - t * .15, w, d, .03, 0, k
        if kind == 'bw':
            w = .165 * (.1 + .9 * dome); d = .15 * (.1 + .9 * dome)
            k = (1 + .06 * sm(.3, .34, t) + .06 * sm(.55, .59, t) + .06 * sm(.8, .84, t)) * (1 + .08 * ga(a, RIGHT, .7) * g(t, .5, .3))
            return .11 - t * .26, w, d, .045, 0, k
        w = .13 * (.1 + .9 * dome); d = .12 * (.1 + .9 * dome); k = 1 + .1 * ga(a, RIGHT, 1.0) * sm(.4, 1, t)
        return .09 - t * .22, w, d, .035, 0, k
    return f

def p_helm(kind):
    def f(t, a):
        dome = math.sqrt(max(0, 1 - max(0, (.45 - t) / .45) ** 2))
        if kind == 'st':
            w = .132 * (.05 + .95 * dome) * (1 - .22 * sm(.72, 1, t))
            d = .16 * (.05 + .95 * dome) * (1 - .1 * sm(.75, 1, t))
            k = 1 + .1 * g(t, .5, .07) * ga(a, FRONT, .55)          # visor ridge
            k *= 1 - .12 * g(t, .62, .08) * ga(a, FRONT, .6)
            k *= 1 + .12 * sm(.65, .95, t) * ga(a, FRONT, .5)       # snout plate
            k *= groove(t, .3, .008, .02)
            return .28 - t * .31, w, d, 0, -.015 * sm(.6, 1, t), k
        if kind == 'bw':
            w = .158 * (.05 + .95 * dome) * (1 - .1 * sm(.75, 1, t))
            d = .168 * (.05 + .95 * dome)
            k = 1 + .08 * g(t, .5, .1) * ga(a, FRONT, .9)
            k *= 1 + .14 * g(t, .62, .1) * sides(a, .45)              # cheek guards
            k *= 1 + .06 * g(t, .9, .06)
            for at in (.22, .82): k *= groove(t, at, .008, .025)
            return .29 - t * .33, w, d, 0, 0, k
        w = .128 * (.05 + .95 * dome) * (1 - .18 * sm(.7, 1, t)); d = .15 * (.05 + .95 * dome)
        k = 1 + .05 * g(t, .45, .1) * ga(a, FRONT, .8)
        k *= 1 + .06 * g(t, .2, .2) * ga(a, BACK, .9)
        return .31 - t * .34, w, d, 0, .01 * (1 - t), k
    return f

def classes():
    P = {}
    # ---- strider
    helm = loft('st_helm', p_helm('st'), dense(.3, .5, .62), 2.5, (.25, .5))
    hood = shell('hood', (0, .12, .015), (.19, .215, .205), .85, 2 * PI - .85, -.55, 1.5, .012)
    fin = cone('fin', (.12, .18, .04), (.14, .3, .14), .016, 6)
    P['st_helm'] = (join(helm, hood, fin), lambda x, y, z: 1 if math.hypot(x, z - .015) < .175 else 0,
                    lambda x, y, z: 1 if (z < -.12 and abs(y - .13) < .012) else 0,
                    lambda x, y, z: 1 if math.hypot(x, z - .015) > .18 else 0)
    P['st_chest'] = (loft('st_chest', p_chest('st'), dense(.18, .6), 3.0, (.35, .5)), lambda x, y, z: 0 if (y > .2 or (abs(x) > .19 and y < -.04)) else 1,
                     lambda x, y, z: 1 if (z < -.1 and abs(y - .06) < .01 and .06 < abs(x) < .12) else 0,
                     lambda x, y, z: 1 if abs(x + (y - .02) * .8) < .025 and z < 0 else 0)
    P['st_pauld'] = (loft('st_pauld', p_pauld('st'), dense(.4), 4.0, (.2, .3)), ONE, lambda x, y, z: 1 if (x > .11 and abs(y + .01) < .008) else 0, ZERO)
    def cloak(top, L, hem):
        def P_(u, v):
            x = (u - .5) * (.44 + .14 * (top + v * L) / .9)
            y = -v * L
            if hem: y -= .1 * abs(math.sin(u * PI * 3.5)) * v
            z = .07 * (1 - ((u - .5) * 2) ** 2) + .014 * math.sin(u * PI * 7) * (top + v * L) + .03 * (top + v * L)
            return (x, y, z)
        return P_
    P['st_cloak'] = (sheet('st_cloak', cloak(0, .5, False), 14, 6, .012), ZERO, ZERO, lambda x, y, z: 1 if y > -.04 else 0)
    P['st_cloak2'] = (sheet('st_cloak2', cloak(.5, .52, True), 14, 6, .012), ZERO, ZERO, lambda x, y, z: 1 if abs(y + .38 + .1 * abs(math.sin((x / .58 + .5) * PI * 3.5))) < .03 else 0)
    # ---- bulwark
    helm = loft('bw_helm', p_helm('bw'), dense(.22, .5, .82), 3.4, (.3, .5))
    crest = loft('crest', lambda t, a: (.15 - t * .36, .018 * (1 - .4 * t), .035 + .02 * g(t, .3, .3), 0, .3, 1), None, 3.0, (.4, .4), sub=0,
                 tf=lambda x, y, z: (x, .3 - .1 * ((y + .06) / .2) ** 2 + z - .3, y))
    P['bw_helm'] = (join(helm, crest), ONE,
                    lambda x, y, z: 1 if (z < -.14 and (abs(y - .135) < .014 and abs(x) < .1 or abs(x) < .013 and .03 < y < .135)) else 0,
                    lambda x, y, z: 1 if y > .3 else 0)
    P['bw_chest'] = (loft('bw_chest', p_chest('bw'), dense(.14, .52, .64, .76), 3.2, (.35, .5)), lambda x, y, z: 0 if y > .21 else 1,
                     lambda x, y, z: 1 if (z < -.14 and abs(x) < .02 and -.05 < y < .12) else 0,
                     lambda x, y, z: 1 if abs(y - .19) < .015 else 0)
    P['bw_pauld'] = (loft('bw_pauld', p_pauld('bw'), dense(.32, .57, .82), 3.0, (.2, .3)), ONE, lambda x, y, z: 1 if (x > .19 and abs(y + .02) < .008) else 0,
                     lambda x, y, z: 1 if abs(y + .045) < .01 or abs(y + .11) < .01 else 0)
    def mark(u, v):
        return ((u - .5) * (.2 + .05 * v), -v * .5 - .04 * abs(math.sin(u * PI)) * v, -.012 * math.sin(u * PI) - .02 * v)
    P['bw_mark'] = (sheet('bw_mark', mark, 8, 8, .012), ZERO, ZERO,
                    lambda x, y, z: 1 if (abs(x) < .04 - abs(y + .22) * .35 and -.36 < y < -.08) or abs(y + .45) < .02 else 0)
    # ---- seer
    helm = loft('se_helm', p_helm('se'), dense(.45), 2.3, (.2, .5))
    crown = [cone('cr', (math.sin(a) * .1, .24, .04 + math.cos(a) * .09), (math.sin(a) * .2, .44 - abs(a) * .06, .1 + math.cos(a) * .2), .016, 6) for a in (-1.2, -.6, 0, .6, 1.2)]
    circ = torus('circ', (0, .2, .005), .14, .009, 'y', 30, 6)
    P['se_helm'] = (join(helm, *crown, circ), lambda x, y, z: 1 if y < .22 else 0,
                    lambda x, y, z: 1 if (z < -.12 and abs(y - .11) < .01 and abs(x) < .08) or y > .36 else 0,
                    lambda x, y, z: 1 if abs(y - .2) < .02 and math.hypot(x, z) > .12 else 0)
    ch = loft('se_chest', p_chest('se'), dense(.2, .46, .7), 2.9, (.35, .5))
    collar = shell('collar', (0, .24, .02), (.16, .13, .14), 1.05, 2 * PI - 1.05, -.25, .9, .012, 18, 8)
    P['se_chest'] = (join(ch, collar), lambda x, y, z: 0 if y < -.1 else 1, lambda x, y, z: 1 if (z < -.1 and abs(x) < .015 and -.1 < y < .14) else 0,
                     lambda x, y, z: 1 if y > .26 else 0)
    P['se_pauld'] = (loft('se_pauld', p_pauld('se'), None, 2.2, (.2, .3)), ONE, ZERO, lambda x, y, z: 1 if y < -.1 else 0)
    def coat(u, v):
        th = (u - .5) * (PI + .8); r = .165 + .16 * v
        return (math.sin(th) * r * 1.08, -v * .78 - .05 * abs(math.sin(u * PI * 4)) * v, math.cos(th) * r * .82 + .01)
    P['se_coat'] = (sheet('se_coat', coat, 16, 8, .012), ZERO, ZERO, lambda x, y, z: 1 if y < -.7 or y > -.04 else 0)
    def flap(u, v):
        return (.01 + u * .14 + .03 * v, -.02 - v * .6, -.1 - .03 * v - .02 * math.sin(u * PI))
    P['se_flap'] = (sheet('se_flap', flap, 6, 8, .012), ZERO, ZERO, lambda x, y, z: 1 if y < -.56 else 0)
    ring = torus('bond', (0, -.06, 0), .078, .014, 'y', 26, 6)
    glyph = loft('glyph', lambda t, a: (.03 - t * .12, .008, .03 * (1 - abs(t - .5) * 1.6), 0, 0, 1), None, 2.2, (.3, .3), sub=0,
                 tf=lambda x, y, z: (-.09 + x, y - .04, z))
    P['se_bond'] = (join(ring, glyph), ONE, lambda x, y, z: 1 if x < -.085 else 0, lambda x, y, z: 1 if abs(y + .06) < .006 else 0)
    return P

# =============================================================== alien soldiers (grunts + captains)
def aliens():
    P = {}
    def p_head(t, a):
        cran = math.sqrt(max(0, 1 - max(0, (.4 - t) / .4) ** 2))
        w = .085 * (.08 + .92 * cran) * (1 - .3 * sm(.6, 1, t))
        d = .11 * (.08 + .92 * cran) * (1 - .25 * sm(.6, 1, t))
        cz = .07 * (1 - sm(0, .55, t)) - .03 * sm(.5, 1, t)
        k = 1 + .18 * g(t, .55, .06) * (ga(a, FRONT - .7, .35) + ga(a, FRONT + .7, .35))
        k *= 1 - .1 * g(t, .78, .12) * sides(a, .4)
        return .3 - t * .34, w, d, 0, cz, k
    hd = loft('ag_head', p_head, dense(.55), 2.2, (.3, .4))
    eyes = [ellip('eye', (x, .1 + yy, -.105), (.017, .014, .014), 10, 7) for (x, yy) in ((-.045, 0), (.045, 0), (0, .035))]
    crest = [cone('cr', (0, .24 - i * .03, .08 + i * .03), (0, .3 - i * .05, .2 + i * .05), .02, 6) for i in range(3)]
    mand = [cone('md', (s * .04, .0, -.07), (s * .025, -.1, -.11), .02, 6) for s in (-1, 1)]
    P['ag_head'] = (join(hd, *eyes, *crest, *mand), lambda x, y, z: 1 if (y > .14 or z > .05) else 0,
                    lambda x, y, z: 1 if (z < -.09 and .085 < y < .15 and abs(x) < .065) else 0, ZERO)
    def p_tor(t, a):
        w = .16 + .04 * g(t, .3, .25) - .06 * sm(.6, 1, t); d = .12 + .03 * g(t, .3, .3)
        k = 1 + .2 * g(t, .3, .25) * ga(a, BACK, .9)
        k *= 1 + .1 * g(t, .3, .2) * (ga(a, FRONT - .6, .4) + ga(a, FRONT + .6, .4))
        k *= 1 + .15 * g(t, .05, .06)
        for at in (.22, .42, .62): k *= 1 - .05 * g(t, at, .015) * ga(a, BACK, 1.2)
        return .24 - t * .44, w, d, 0, .015, k
    tor = loft('ag_torso', p_tor, dense(.22, .42, .62), 2.4, (.5, .5))
    vent = [ellip('vt', (s * .07, .04, -.13), (.03, .05, .015), 8, 6) for s in (-1, 1)]
    P['ag_torso'] = (join(tor, *vent), lambda x, y, z: 1 if (z > .0 or y > .18 or abs(x) > .12) else 0,
                     lambda x, y, z: 1 if (z < -.12 and abs(abs(x) - .07) < .02 and abs(y - .04) < .04) else 0, lambda x, y, z: 1 if y > .2 else 0)
    pel = loft('ag_pelvis', lambda t, a: (.05 - t * .16, .125 - .03 * t, .09, 0, 0, 1 + .08 * g(t, .5, .3) * sides(a, .5)), None, 2.4, (.4, .5))
    loin = sheet('loin', lambda u, v: ((u - .5) * .14, -.06 - v * .3, -.095 - .02 * v), 4, 5, .01, sub=0)
    P['ag_pelvis'] = (join(pel, loin), lambda x, y, z: 1 if z > .05 else 0, ZERO, lambda x, y, z: 1 if y < -.08 else 0)
    P['ag_uarm'] = (join(loft('ag_uarm', lambda t, a: (.02 - t * .26, .054 - .012 * t, .054, 0, 0, 1 + .07 * g(t, .45, .2)), None, 2.3, (.5, .4)),
                         ellip('knob', (.03, 0, 0), (.068, .058, .068))), lambda x, y, z: 1 if y > -.06 else 0, ZERO, ZERO)
    farm = loft('ag_farm', lambda t, a: (0 - t * .26, .047 - .008 * t, .05, 0, 0, 1 + .06 * g(t, .2, .1)), None, 2.4, (.4, .4))
    claws = [cone('cl', (s * .02, -.25, -.01), (s * .035, -.36, -.05), .016, 6) for s in (-1, 0, 1)]
    P['ag_farm'] = (join(farm, *claws), lambda x, y, z: 1 if (y > -.15 and z > 0) else 0, ZERO, ZERO)
    P['ag_thigh'] = (loft('ag_thigh', lambda t, a: (.02 - t * .36, .086 - .025 * t, .094 - .02 * t, 0, 0, 1 + .08 * ga(a, RIGHT, .6) * g(t, .35, .3)), None, 2.4, (.5, .5)),
                     lambda x, y, z: 1 if x > .02 else 0, ZERO, ZERO)
    P['ag_shin'] = (loft('ag_shin', lambda t, a: (.02 - t * .4, .05 - .014 * t, .055 - .012 * t, 0, 0, 1 + .16 * g(t, .05, .08) * ga(a, BACK, .6)), None, 2.4, (.6, .4)),
                    lambda x, y, z: 1 if z > .02 else 0, ZERO, ZERO)
    toes = [cone('toe', (s * .028, -.03, -.01), (s * .05, -.05, -.16), .026, 7) for s in (-1, 0, 1)]
    P['ag_foot'] = (join(ellip('heel', (0, -.03, 0), (.05, .035, .06)), *toes, cone('spur', (0, -.02, .04), (0, -.05, .1), .02, 6)), ZERO, ZERO, ZERO)
    # ---- captain
    def p_cph(t, a):
        dome = math.sqrt(max(0, 1 - max(0, (.4 - t) / .4) ** 2))
        w = .12 * (.06 + .94 * dome) * (1 - .25 * sm(.7, 1, t)); d = .14 * (.06 + .94 * dome)
        k = 1 + .14 * g(t, .5, .06) * ga(a, FRONT, .9)
        k *= 1 + .1 * g(t, .7, .12) * sides(a, .5)
        k *= groove(t, .3, .01, .03)
        return .27 - t * .32, w, d, 0, .02 * (1 - t), k
    hh = loft('cp_head', p_cph, dense(.3, .5), 2.6, (.25, .5))
    horns = [cone('hn', (s * .09, .2, .02), (s * .24, .36, .16), .03, 8) for s in (-1, 1)]
    horns += [cone('hn2', (s * .11, .12, .05), (s * .22, .18, .2), .022, 7) for s in (-1, 1)]
    P['cp_head'] = (join(hh, *horns), lambda x, y, z: 1 if abs(x) < .14 else 0,
                    lambda x, y, z: 1 if (z < -.12 and abs(y - .1) < .014 and .02 < abs(x) < .09) else 0, lambda x, y, z: 1 if abs(x) > .14 else 0)
    def p_cpc(t, a):
        sh = sm(0, .22, t)
        w = .13 + .18 * sh - .08 * sm(.45, .95, t); d = .1 + .06 * sh - .02 * sm(.5, .95, t)
        k = 1 + .16 * g(t, .35, .12) * ga(a, FRONT, .7)
        k *= 1 + .1 * g(t, .3, .2) * ga(a, BACK, .9)
        for at in (.15, .55, .7): k *= groove(t, at, .012, .035)
        return .25 - t * .46, w, d, 0, .01, k
    cc = loft('cp_chest', p_cpc, dense(.15, .55, .7), 2.8, (.35, .5))
    mantle = shell('mantle', (0, .2, .02), (.33, .14, .2), .55, 2 * PI - .55, -.5, .95, .016, 26, 10)
    gem = ellip('gem', (0, .08, -.17), (.035, .045, .02), 10, 8)
    P['cp_chest'] = (join(cc, mantle, gem), ONE, lambda x, y, z: 1 if (z < -.15 and abs(x) < .04 and abs(y - .08) < .05) else 0,
                     lambda x, y, z: 1 if (y > .14 and math.hypot(x, z) > .2) else 0)
    pl = loft('cp_pelvis', lambda t, a: (.05 - t * .17, .135 - .03 * t, .095, 0, 0, 1 + .1 * g(t, .5, .3) * sides(a, .5)), None, 2.8, (.4, .5))
    plates = [sheet('lp', (lambda s: lambda u, v: ((u - .5) * .2, -.05 - v * .42, s * (.1 + .05 * v)))(s), 5, 6, .014, sub=0) for s in (-1, 1)]
    P['cp_pelvis'] = (join(pl, *plates), ONE, ZERO, lambda x, y, z: 1 if abs(y + .3) < .025 else 0)
    return P

# =============================================================== brutes, boss pieces, drones
def brutes():
    P = {}
    def p_bh(t, a):
        cran = math.sqrt(max(0, 1 - max(0, (.4 - t) / .4) ** 2))
        w = .1 * (.1 + .9 * cran) + .03 * sm(.5, 1, t); d = .11 * (.1 + .9 * cran)
        k = 1 + .22 * g(t, .45, .07) * ga(a, FRONT, .9)
        k *= 1 + .12 * g(t, .85, .12) * ga(a, FRONT, .7)
        return .2 - t * .26, w, d, 0, -.02 * t, k
    hd = loft('br_head', p_bh, dense(.45), 2.6, (.3, .5))
    tusks = [cone('tk', (s * .07, -.03, -.09), (s * .12, .08, -.17), .022, 7) for s in (-1, 1)]
    eyes = [ellip('ey', (s * .045, .085, -.105), (.018, .012, .01), 8, 6) for s in (-1, 1)]
    P['br_head'] = (join(hd, *tusks, *eyes), lambda x, y, z: 1 if y > .1 else 0, lambda x, y, z: 1 if (z < -.095 and abs(y - .085) < .02 and abs(abs(x) - .045) < .025) else 0,
                    lambda x, y, z: 1 if (abs(x) > .08 and z < -.08) else 0)
    def p_bt(t, a):
        w = .27 + .08 * g(t, .3, .25) - .1 * sm(.6, 1, t); d = .2 + .06 * g(t, .3, .3)
        k = 1 + .3 * g(t, .25, .22) * ga(a, BACK, 1.0)
        k *= 1 + .14 * g(t, .35, .2) * (ga(a, FRONT - .6, .45) + ga(a, FRONT + .6, .45))
        k *= 1 + .1 * g(t, .1, .1) * sides(a, .5)
        for at in (.45, .6, .75): k *= groove(t, at, .012, .04)
        return .32 - t * .56, w, d, 0, .02, k
    tor = loft('br_torso', p_bt, dense(.45, .6, .75), 2.5, (.5, .5))
    spikes = [cone('sp', (0, .24 - i * .1, .24 - i * .01), (0, .36 - i * .1, .38 - i * .02), .04, 7) for i in range(4)]
    core = ellip('core', (0, .02, -.2), (.06, .06, .03), 12, 8)
    P['br_torso'] = (join(tor, *spikes, core), lambda x, y, z: 1 if (z > .05 or y > .15 or abs(x) > .17) else 0,
                     lambda x, y, z: 1 if (z < -.19 and abs(x) < .06 and abs(y - .02) < .06) or (z > .3 and y > .1) else 0, ZERO)
    P['br_pelvis'] = (loft('br_pelvis', lambda t, a: (.06 - t * .2, .17 - .04 * t, .12, 0, 0, 1 + .1 * g(t, .5, .3) * sides(a, .5)), None, 2.8, (.4, .5)),
                      lambda x, y, z: 1 if y > -.02 else 0, ZERO, ZERO)
    P['br_uarm'] = (join(loft('br_uarm', lambda t, a: (.02 - t * .32, .085 - .015 * t, .085, 0, 0, 1 + .1 * g(t, .4, .2)), None, 2.4, (.5, .4)),
                         ellip('pd', (.04, .02, 0), (.12, .1, .12))), lambda x, y, z: 1 if y > -.06 else 0, ZERO, ZERO)
    farm = loft('br_farm', lambda t, a: (0 - t * .3, .075 + .03 * sm(.5, 1, t), .08 + .03 * sm(.5, 1, t), 0, 0, 1 + .08 * g(t, .3, .1)), None, 3.0, (.4, .4))
    fist = rbox('fist', (0, -.38, -.01), (.2, .16, .2), .3)
    knuck = [cone('kn', (x, -.42, -.09), (x, -.44, -.17), .022, 6) for x in (-.06, 0, .06)]
    P['br_farm'] = (join(farm, fist, *knuck), lambda x, y, z: 1 if (y > -.2 or z < -.08) else 0, lambda x, y, z: 1 if abs(y + .17) < .02 and z < 0 else 0, ZERO)
    P['br_thigh'] = (loft('br_thigh', lambda t, a: (.02 - t * .34, .14 - .035 * t, .145 - .035 * t, 0, 0, 1 + .08 * ga(a, RIGHT, .6) * g(t, .35, .3)), None, 2.6, (.5, .5)),
                     lambda x, y, z: 1 if x > .04 or z < -.06 else 0, ZERO, ZERO)
    P['br_shin'] = (loft('br_shin', lambda t, a: (.02 - t * .36, .1 - .015 * t, .105 - .015 * t, 0, 0, 1 + .25 * g(t, .06, .08) * ga(a, FRONT, .6)), None, 2.8, (.6, .4)),
                    lambda x, y, z: 1 if z < 0 else 0, ZERO, ZERO)
    P['br_foot'] = (join(rbox('ft', (0, -.04, -.05), (.17, .09, .26), .35), *[cone('cl', (x, -.04, -.17), (x, -.07, -.26), .025, 6) for x in (-.05, .05)]), lambda x, y, z: 1 if y > -.02 else 0, ZERO, ZERO)
    # ---- boss: crown of spires and shoulder spires
    crown = [cone('cs', (math.sin(a) * .1, .16, math.cos(a) * .1 + .02), (math.sin(a) * .2, .42 + .08 * math.cos(a * 2), math.cos(a) * .2 + .06), .028, 7) for a in [i / 7 * 2 * PI for i in range(7)]]
    band = torus('band', (0, .16, .02), .12, .02, 'y', 28, 6)
    P['bs_crown'] = (join(band, *crown), ONE, lambda x, y, z: 1 if y > .36 else 0, lambda x, y, z: 1 if y < .2 else 0)
    spire = [cone('sp', (0, 0, 0), (.06, .34, .04), .05, 8), cone('sp2', (-.04, 0, .03), (-.06, .22, .1), .035, 7), cone('sp3', (.03, 0, -.04), (.1, .18, -.1), .03, 7)]
    P['bs_spire'] = (join(*spire), ONE, lambda x, y, z: 1 if y > .28 else 0, ZERO)
    # ---- drone
    hull = lathe('dr_body', [(.001, .2), (.08, .17), (.15, .09), (.19, .0), (.17, -.07), (.1, -.15), (.04, -.2), (.001, -.22)], 24)
    fins = [loft('df', lambda t, a: (0 - t * .26, .012, .07 * (1 - t) + .01, 0, 0, 1), None, 2.0, (.3, .3), sub=0,
                 tf=(lambda ang: lambda x, y, z: (math.cos(ang) * (.17 - y) - math.sin(ang) * x, -.02 + y * .25, math.sin(ang) * (.17 - y) + math.cos(ang) * x + z * 0))(ang)) for ang in (PI / 4, 3 * PI / 4, 5 * PI / 4, 7 * PI / 4)]
    eye = ellip('eye', (0, -.01, -.175), (.06, .06, .03), 14, 9)
    emitter = rod('em', (0, -.18, 0), (0, -.3, 0), .025, 10)
    P['dr_body'] = (join(hull, *fins, eye, emitter), lambda x, y, z: 1 if abs(y) > .05 or math.hypot(x, z) > .2 else 0,
                    lambda x, y, z: 1 if (z < -.16 and math.hypot(x, y + .01) < .05) or y < -.28 else 0, lambda x, y, z: 1 if abs(y) < .015 else 0)
    P['dr_ring'] = (torus('dr_ring', (0, 0, 0), .27, .014, 'y', 36, 6), ONE, lambda x, y, z: 1 if abs(math.atan2(z, x) % (PI / 3) - PI / 6) < .12 else 0, ZERO)
    return P

# =============================================================== exotic weapons (grip at origin, front -z)
MUZZLE = {}
def exotics():
    P = {}
    dark = lambda x, y, z: 0
    # SUNSPIRE hand cannon
    fr = rbox('x_sunspire', (0, .03, -.1), (.075, .12, .3), .25)
    cyl = lathe('cyl', [(.0, -.06), (.055, -.06), (.06, -.04), (.06, .04), (.055, .06), (.0, .06)], 16, tf=lambda x, y, z: (x, z + .03, y - .02))
    bar = rod('bar', (0, .055, -.15), (0, .055, -.42), .026, 14)
    grip = rbox('grip', (0, -.1, .06), (.06, .2, .08), .3, rot=(.32, 0, 0))
    rays = [cone('ray', (0, .1, -.1 + i * .06), (math.sin(a) * .09, .18 + .05 * math.cos(a), -.06 + i * .06), .012, 5) for i, a in enumerate((-.9, -.45, 0, .45, .9))]
    P['x_sunspire'] = (join(fr, cyl, bar, grip, *rays), lambda x, y, z: 1 if (y > -.02 and abs(z + .02) > .065) or y > .1 else 0,
                       lambda x, y, z: 1 if y > .14 or (abs(y - .03) < .006 and abs(x) > .036) else 0, lambda x, y, z: 1 if (abs(z + .02) < .065 and y > -.05 and y < .1) else 0)
    MUZZLE['x_sunspire'] = [0, .055, -.44]
    # GALEHEART auto rifle
    rec = rbox('x_galeheart', (0, 0, -.12), (.1, .14, .58), .2)
    brl = rod('brl', (0, .015, -.4), (0, .015, -.78), .028, 14)
    coils = [torus('coil', (0, .015, -.48 - i * .09), .05 - i * .006, .011, 'x', 20, 6) for i in range(3)]
    mag = rbox('mag', (0, -.15, -.2), (.07, .22, .11), .25, rot=(-.2, 0, 0))
    grip = rbox('grip', (0, -.13, .05), (.07, .19, .09), .3, rot=(.28, 0, 0))
    stock = rbox('stock', (0, .0, .28), (.07, .12, .24), .25)
    finv = loft('fin', lambda t, a: (.08 - t * .5, .008, .03 + .03 * g(t, .3, .2), 0, 0, 1), None, 2.0, (.3, .3), sub=0, tf=lambda x, y, z: (x, .09 + z, y - .12))
    P['x_galeheart'] = (join(rec, brl, *coils, mag, grip, stock, finv), lambda x, y, z: 1 if (y > -.03 and z > -.42 and abs(z - .28) > .13) else 0,
                        lambda x, y, z: 1 if (z < -.42 and math.hypot(x, y - .015) > .04) or y > .1 else 0, lambda x, y, z: 1 if abs(x) > .046 and y > -.02 and z < .1 else 0)
    MUZZLE['x_galeheart'] = [0, .015, -.8]
    # HALCYON pulse rifle (ivory)
    def p_hal(t, a):
        w = .05 + .012 * g(t, .5, .3) - .02 * sm(.85, 1, t); d = .07 + .02 * g(t, .35, .25)
        return .3 - t * 1.0, w, d, 0, -.01 * g(t, .2, .1), 1 + .1 * g(t, .3, .08) * ga(a, FRONT, .6)
    body = loft('x_halcyon', p_hal, dense(.3), 2.8, (.5, .5), tf=ZFWD)
    halo = torus('halo', (0, .02, -.36), .085, .01, 'x', 32, 6)
    brl = rod('brl', (0, .02, -.6), (0, .02, -.86), .024, 14)
    grip = rbox('grip', (0, -.12, .08), (.06, .18, .08), .3, rot=(.3, 0, 0))
    sight = rod('sg', (0, .1, -.02), (0, .1, -.2), .03, 14)
    P['x_halcyon'] = (join(body, halo, brl, grip, sight), lambda x, y, z: 1 if (z > -.62 and y > -.06) else 0,
                      lambda x, y, z: 1 if (abs(z + .36) < .02 and math.hypot(x, y - .02) > .07) or (abs(z + .21) < .01 and y > .08) else 0, lambda x, y, z: 1 if abs(z + .05) < .015 or abs(z + .55) < .012 else 0)
    MUZZLE['x_halcyon'] = [0, .02, -.88]
    # NIGHTWHISPER sniper
    def p_wh(t, a):
        w = .045 + .01 * g(t, .45, .3); d = .065 + .015 * g(t, .4, .3) - .03 * sm(.7, 1, t)
        return .38 - t * 1.0, w, d, 0, 0, 1
    body = loft('x_whisper', p_wh, None, 3.2, (.5, .5), tf=ZFWD)
    brl = rod('brl', (0, .02, -.6), (0, .02, -1.16), .022, 14)
    scope = lathe('sc', [(.001, .14), (.04, .13), (.034, .06), (.03, -.08), (.042, -.15), (.001, -.16)], 16, tf=lambda x, y, z: (x, z + .12, y - .1))
    blades = [loft('bl', lambda t, a: (0 - t * .42, .006, .02 + .035 * math.sin(t * PI), 0, 0, 1), None, 2.0, (.3, .3), sub=0,
                   tf=(lambda s: lambda x, y, z: (s * .03 + x, -.05 - z * .9, y - .5))(s)) for s in (-1, 1)]
    grip = rbox('grip', (0, -.12, .1), (.06, .18, .08), .3, rot=(.3, 0, 0))
    P['x_whisper'] = (join(body, brl, scope, *blades, grip), lambda x, y, z: 1 if (y > -.04 and z > -.62 and y < .08) else 0,
                      lambda x, y, z: 1 if (y < -.06 and z < -.5) or (abs(z + .26) < .02 and y > .14) else 0, lambda x, y, z: 1 if abs(z + .62) < .02 else 0)
    MUZZLE['x_whisper'] = [0, .02, -1.18]
    # CATACLYSM rocket launcher
    tubes = [lathe('tb', [(.001, .3), (.05, .3), (.058, .26), (.058, -.5), (.066, -.54), (.066, -.58), (.001, -.58)], 16,
                   tf=(lambda ox, oy: lambda x, y, z: (x + ox, -z + oy, y - .12))(ox, oy)) for (ox, oy) in ((-.06, .05), (.06, .05), (0, -.05))]
    shroud = rbox('x_cataclysm', (0, .0, -.1), (.24, .2, .4), .25)
    grip = rbox('grip', (0, -.17, .02), (.07, .2, .09), .3, rot=(.25, 0, 0))
    grip2 = rbox('grip2', (0, -.17, -.34), (.06, .17, .08), .3)
    vents = [rbox('vt', (s * .125, .0, -.1 + i * .08), (.012, .1, .03), .3) for s in (-1, 1) for i in (-1, 0, 1)]
    P['x_cataclysm'] = (join(shroud, *tubes, grip, grip2, *vents), lambda x, y, z: 1 if (abs(x) > .1 or y > .09) and z > -.32 else 0,
                        lambda x, y, z: 1 if abs(abs(x) - .125) < .012 or z < -.68 else 0, lambda x, y, z: 1 if abs(z + .3) < .02 or abs(z - .1) < .02 else 0)
    MUZZLE['x_cataclysm'] = [0, 0, -.72]
    # RIFTMAW shotgun
    body = rbox('x_riftmaw', (0, 0, -.12), (.15, .15, .58), .22)
    brl = [rod('br', (s * .036, .02, -.38), (s * .036, .02, -.7), .034, 12) for s in (-1, 1)]
    jaws = [cone('jw', (x, s * .09, -.36), (x * .6, s * .03, -.82), .03, 6) for s in (-1, 1) for x in (-.05, .05)]
    grip = rbox('grip', (0, -.14, .07), (.08, .2, .1), .3, rot=(.3, 0, 0))
    stock = rbox('stock', (0, -.01, .28), (.12, .13, .2), .25)
    P['x_riftmaw'] = (join(body, *brl, *jaws, grip, stock), lambda x, y, z: 1 if (abs(y) > .06 and z < -.3) or (y > .05 and z > -.4) else 0,
                      lambda x, y, z: 1 if (abs(y) < .02 and abs(x) > .074) or (z < -.68 and abs(y - .02) < .04 and abs(abs(x) - .036) < .02) else 0,
                      lambda x, y, z: 1 if abs(z + .4) < .02 else 0)
    MUZZLE['x_riftmaw'] = [0, .02, -.74]
    return P

# =============================================================== rigs
RIG = {
 'guardian': {'off': {'hips': [0, .98, 0], 'spine': [0, .08, 0], 'chest': [0, .26, 0], 'head': [0, .33, 0], 'sh': [.31, .12, 0], 'el': [0, -.3, 0], 'hand': [0, -.29, 0],
                      'th': [.11, -.04, 0], 'kn': [0, -.44, 0], 'ft': [0, -.45, 0], 'pauld': [.0, .02, 0], 'cloak': [0, .17, .13], 'cloak2': [0, -.5, 0], 'mark': [0, -.03, -.11],
                      'coat': [0, -.02, 0], 'flap': [0, -.02, 0], 'bond': [0, -.1, 0], 'gun': [0, -.1, -.05]},
              'classes': {'strider': {'helm': 'st_helm', 'chest': 'st_chest', 'pauld': 'st_pauld', 'farm': 'w_farm', 'cloak': ['st_cloak', 'st_cloak2']},
                          'bulwark': {'helm': 'bw_helm', 'chest': 'bw_chest', 'pauld': 'bw_pauld', 'farm': 'bw_farm', 'mark': 'bw_mark', 'sh': .335},
                          'seer': {'helm': 'se_helm', 'chest': 'se_chest', 'pauld': 'se_pauld', 'farm': 'w_farm', 'coat': 'se_coat', 'flap': 'se_flap', 'bond': 'se_bond'}},
              'parts': {'hips': 'w_pelvis', 'spine': 'w_abdo', 'sh': 'w_uarm', 'hand': 'w_hand', 'th': 'w_thigh', 'kn': 'w_shin', 'ft': 'w_boot'}, 'headY': 1.75, 'h': 1.95},
 'grunt': {'parts': {'hips': 'ag_pelvis', 'chest': 'ag_torso', 'head': 'ag_head', 'sh': 'ag_uarm', 'el': 'ag_farm', 'th': 'ag_thigh', 'kn': 'ag_shin', 'ft': 'ag_foot'},
           'off': {'hips': [0, .86, 0], 'spine': [0, .06, 0], 'chest': [0, .22, 0], 'head': [0, .22, -.09], 'sh': [.24, .1, -.02], 'el': [0, -.26, 0], 'th': [.11, -.03, 0], 'kn': [0, -.36, 0], 'ft': [0, -.4, 0], 'gun': [0, -.24, -.06]},
           'rest': {'spine': -.22, 'chest': -.14, 'head': .3, 'th': .5, 'kn': -1.1, 'ft': .58}, 'headY': 1.5, 'h': 1.62},
 'captain': {'parts': {'hips': 'cp_pelvis', 'chest': 'cp_chest', 'head': 'cp_head', 'sh': 'ag_uarm', 'el': 'ag_farm', 'th': 'ag_thigh', 'kn': 'ag_shin', 'ft': 'ag_foot'},
             'off': {'hips': [0, .9, 0], 'spine': [0, .08, 0], 'chest': [0, .25, 0], 'head': [0, .3, -.02], 'sh': [.29, .12, 0], 'el': [0, -.26, 0], 'th': [.12, -.04, 0], 'kn': [0, -.36, 0], 'ft': [0, -.4, 0], 'gun': [0, -.24, -.06]},
             'rest': {'th': .3, 'kn': -.65, 'ft': .35, 'spine': -.05}, 'headY': 1.62, 'h': 1.8},
 'brute': {'parts': {'hips': 'br_pelvis', 'chest': 'br_torso', 'head': 'br_head', 'sh': 'br_uarm', 'el': 'br_farm', 'th': 'br_thigh', 'kn': 'br_shin', 'ft': 'br_foot'},
           'off': {'hips': [0, .8, 0], 'spine': [0, .1, 0], 'chest': [0, .32, 0], 'head': [0, .3, -.2], 'sh': [.4, .12, -.02], 'el': [0, -.32, 0], 'th': [.17, -.05, 0], 'kn': [0, -.34, 0], 'ft': [0, -.36, 0],
                   'crown': [0, .0, 0], 'spire': [.04, .1, .0], 'gun': [0, -.3, -.08]},
           'rest': {'spine': -.18, 'chest': -.1, 'head': .22, 'th': .18, 'kn': -.36, 'ft': .18, 'sh': .1}, 'headY': 1.62, 'h': 1.7},
 'drone': {'parts': {'body': 'dr_body', 'ring': 'dr_ring'}, 'off': {}, 'headY': 0, 'h': .5},
}
CLOTH = ['st_cloak', 'st_cloak2', 'bw_mark', 'se_coat', 'se_flap']

BUDGET = {'w_hand': 220, 'ag_foot': 200, 'br_foot': 200, 'w_boot': 320, 'se_flap': 300, 'bw_mark': 320, 'st_helm': 1100, 'bw_helm': 900, 'se_helm': 1000, 'st_chest': 800, 'bw_chest': 900, 'se_chest': 900, 'st_cloak': 500, 'st_cloak2': 500, 'se_coat': 700,
          'ag_head': 800, 'ag_torso': 760, 'cp_head': 800, 'cp_chest': 1000, 'br_torso': 900, 'br_head': 700, 'dr_body': 900, 'bs_crown': 700,
          'x_sunspire': 900, 'x_galeheart': 1100, 'x_halcyon': 900, 'x_whisper': 1000, 'x_cataclysm': 1100, 'x_riftmaw': 1000}

def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    P = {}
    for f in (suit, classes, aliens, brutes, exotics): P.update(f())
    for name, (ob, *_r) in P.items():
        nv = len(ob.data.vertices)
        ratio = min(1, BUDGET.get(name, 440) / max(1, nv))
        if ratio < 1: K.decimate(ob, ratio)
        print(name, len(ob.data.vertices), 'verts', flush=True)
    obs = [ob for (ob, *_r) in P.values()]
    if not os.environ.get('WARDEN_FAST'):
        for ob in obs: ob.hide_render = True
        for i, ob in enumerate(obs):
            ob.hide_render = False; K.bake_ao([ob], samples=int(os.environ.get('WARDEN_SAMPLES', '20'))); ob.hide_render = True
            print('baked', i + 1, '/', len(obs), ob.name, flush=True)
    kit = {}
    for name, (ob, mf, ef, cf) in P.items():
        kit[name] = dict(K.pack(ob, extra={'m': lambda p, f=mf: clamp01(f(*from_b(p))), 'e': lambda p, f=ef: clamp01(f(*from_b(p))), 'c': lambda p, f=cf: clamp01(f(*from_b(p)))}), S=1 / F)
    meta = {'rig': RIG, 'cloth': CLOTH, 'muzzle': MUZZLE}
    js = ('// Generated by tools/blender/wardenkit.py in Blender ' + bpy.app.version_string + '. Do not edit by hand.\n'
          '// STARWARDEN guardians (strider, bulwark, seer), alien soldiers, captains, brutes, the boss crown, drones and six exotic\n'
          '// weapons: rigid parts (pivot at the joint) with baked AO plus plate (m), light (e) and accent (c) masks, and per-body rigs.\n'
          'export const WARDENS=' + json.dumps({'parts': kit, 'meta': meta}, separators=(',', ':')) + ';\n')
    with open(os.path.join(K.ROOT, 'js', 'chars3d', 'wardens.js'), 'w') as f: f.write(js)
    print('wardens.js', len(js) // 1024, 'KB', len(kit), 'parts')

if __name__ == '__main__':
    main()
