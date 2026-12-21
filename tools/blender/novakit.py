# Pixel Arcade Nova kit, built in Blender (bpy 5.x):  python3 tools/blender/novakit.py  -> js/chars3d/nova.js
# First used by NOVA ARENA. Three original fighter types for a sci-fi arena shooter, every piece a rigid part with its
# pivot at a joint, all with Cycles-baked ambient occlusion:
#   aegis   the AEGIS power-armour suit: a domed helmet with a brow, ear pods, cheek guards and a crest around a recessed
#           wraparound visor (a separate solidified shell the game shades as gold glass), a cuirass with chest plates, a
#           segmented abdomen, a belt with codpiece and hip plates, layered pauldrons, a thruster pack with two lathed
#           nozzles and a spine fin, a bicep plate on a ribbed undersuit sleeve, a gauntlet, a glove, a thigh plate, a
#           greave with a knee cop and a boot.
#   skarn   a hunched, reptilian alien raider: a long snouted skull with brow ridges, four eyes, a swept crest and
#           mandibles; a humped carapace with spinal spikes; a tail; clawed hands; digitigrade legs and three-toed feet.
#   veyl    a tall alien duellist: a crowned, hooded head with four eye slits and petal mandibles, a broad armoured
#           chest with flared shoulder plates and a high collar, a slender waist, long fin-bladed forearms and two-toed feet.
# Each vertex also stores two masks the game reads: m (1 = armour plate / carapace, tinted with the team colour;
# 0 = undersuit or skin) and e (1 = a light: visor trims, suit lamps, thruster throats, alien eyes).
# Animation: every species shares one joint set (root, hips, spine, chest, head, shoulders, elbows, hips, knees, ankles).
# Clips (run, crouch, melee, flare = shield flare, death) are keyframed on Blender empties with Bezier easing and
# sampled at 20 fps into meta.clips; rest offsets per species go in meta.rig. Values use three.js conventions
# (front is -z; +x rotation swings a hanging limb forward and tips an upright one back).
# Geometry is modelled in three.js axes (metres, front -z), built 4x size for a stable bake, converted to Blender axes
# for the bake and packed back with charkit.pack(); each part stores S = .25, the scale back to metres.
import bpy, bmesh, sys, os, math, json
from mathutils import Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import charkit as K

F = 4.0
NA = 28
PI = math.pi
FRONT, BACK, RIGHT, LEFT = PI, 0.0, PI / 2, -PI / 2
UP, DOWN = 0.0, PI   # for lofts laid along z: ring angle 0 points up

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
def dense(*marks, base=30):
    s = {round(j / base, 4) for j in range(base + 1)}
    for m in marks:
        for d in (-.016, -.007, 0, .007, .016):
            if 0 < m + d < 1: s.add(round(m + d, 4))
    return sorted(s)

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
    tl = ts or [j / 30 for j in range(31)]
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
        for s in (1, 2, 3):
            f = math.cos(s / 4 * PI / 2); hh = math.sin(s / 4 * PI / 2)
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
        rings.append([bm.verts.new(to_b(tf(math.cos(i / seg * 2 * PI) * r, y, math.sin(i / seg * 2 * PI) * r) if tf else (math.cos(i / seg * 2 * PI) * r, y, math.sin(i / seg * 2 * PI) * r))) for i in range(seg)])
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

def cone(name, base, tip, r, seg=8):
    """a spike from base point to tip, radius r at the base"""
    b, t = Vector(base), Vector(tip); ax = (t - b); L = ax.length; ax.normalize()
    q = Vector((0, 1, 0)).rotation_difference(ax)
    bm = bmesh.new(); ring = []
    for i in range(seg):
        a = i / seg * 2 * PI
        ring.append(bm.verts.new(to_b(tuple(b + q @ Vector((math.cos(a) * r, 0, math.sin(a) * r))))))
    tipv = bm.verts.new(to_b(tuple(t)))
    for i in range(seg): bm.faces.new((ring[i], ring[(i + 1) % seg], tipv))
    bm.faces.new(ring[::-1])
    return new_obj(name, bm)

def join(a, *bs):
    for b in bs: K.join(a, b)
    return a

def shell(name, c, R, u0, u1, v0, v1, thick, nu=26, nv=12):
    """a wraparound section of an ellipsoid facing -z, solidified inward (the visor)"""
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
    apply_mod(ob, 'SUBSURF', levels=1)
    return ob

ZFWD = lambda x, y, z: (x, z, y)          # loft axis y -> three.js z (t runs back to front when y decreases)

# =============================================================== AEGIS power armour
def p_helm(t, a):
    dome = math.sqrt(max(0, 1 - max(0, (.45 - t) / .45) ** 2))
    jaw = 1 - .2 * sm(.72, 1, t) * (1 - .6 * ga(a, FRONT, .8))
    w = .148 * (.05 + .95 * dome) * jaw
    d = .165 * (.05 + .95 * dome) * (1 - .08 * sm(.75, 1, t))
    cz = -.02 * sm(.62, 1, t)
    k = 1 + .06 * g(t, .3, .05) * ga(a, FRONT, .9)
    k *= 1 - .14 * g(t, .5, .09) * ga(a, FRONT, .75)
    k *= 1 + .13 * g(t, .55, .08) * sides(a, .3)
    k *= 1 + .05 * g(t, .8, .07) * (ga(a, FRONT - .8, .3) + ga(a, FRONT + .8, .3))
    k *= 1 + .06 * g(t, .1, .12) * (ga(a, FRONT, .1) + ga(a, BACK, .12))
    k *= 1 + .07 * sm(.7, 1, t) * ga(a, BACK, .9)
    k *= groove(t, .2, .008, .02) * groove(t, .86, .008, .025)
    return .29 - t * .32, w, d, 0, cz, k

def p_chest(t, a):
    sh = sm(0, .2, t)
    w = .115 + .15 * sh - .07 * sm(.45, .95, t)
    d = .095 + .055 * sh - .02 * sm(.5, .95, t)
    k = 1 + .18 * g(t, .32, .11) * (ga(a, FRONT - .5, .38) + ga(a, FRONT + .5, .38))
    k *= 1 - .05 * ga(a, FRONT, .09) * g(t, .32, .12)
    k *= 1 + .07 * g(t, .28, .14) * (ga(a, BACK - .6, .4) + ga(a, BACK + .6, .4))
    k *= 1 + .1 * g(t, .05, .04)
    for at in (.12, .5, .62): k *= groove(t, at, .01, .03)
    return .25 - t * .45, w, d, 0, .01 * g(t, .3, .2), k

def p_abdo(t, a):
    w = .118 - .01 * g(t, .5, .3); d = .088
    k = 1 + .05 * ga(a, FRONT, .9) * (g(t, .2, .08) + g(t, .5, .08) + g(t, .8, .08))
    for at in (.35, .65): k *= groove(t, at, .012, .05)
    return .2 - t * .26, w, d, 0, 0, k

def p_pelvis(t, a):
    w = .165 - .045 * sm(.45, 1, t); d = .108 - .02 * sm(.5, 1, t)
    k = 1 + .14 * g(t, .7, .18) * ga(a, FRONT, .4)
    k *= 1 + .12 * g(t, .55, .22) * sides(a, .35)
    k *= 1 + .06 * g(t, .1, .07)
    k *= groove(t, .26, .012, .04)
    return .06 - t * .22, w, d, 0, -.01 * g(t, .7, .2), k

def p_pack(t, a):
    w = .15 - .02 * g(t, 1, .3); d = .068
    k = 1 + .08 * g(t, .3, .15) * ga(a, BACK, .5)
    k *= groove(t, .45, .012, .05)
    return .2 - t * .42, w, d, 0, .25, k

def p_pauld(t, a):
    dome = math.sqrt(max(0, 1 - max(0, (.35 - t) / .35) ** 2))
    w = .135 * (.1 + .9 * dome); d = .125 * (.1 + .9 * dome)
    step = 1 + .05 * sm(.4, .44, t) + .05 * sm(.68, .72, t)
    k = step * (1 + .06 * ga(a, RIGHT, .7) * g(t, .5, .3))
    return .09 - t * .2, w, d, .035, 0, k

def p_uarm(t, a):
    w = .072 - .01 * t
    k = 1 + .1 * g(t, .42, .22) * (ga(a, FRONT, .7) + ga(a, RIGHT, .7))
    for at in (.2, .75, .85): k *= groove(t, at, .012, .04)
    return 0.02 - t * .3, w, w * 1.02, 0, 0, k

def p_farm(t, a):
    w = .066 - .012 * t + .012 * g(t, .1, .08)
    k = 1 + .05 * ga(a, RIGHT, .4) * g(t, .5, .3)
    for at in (.33, .5, .67): k *= groove(t, at, .01, .03)
    return 0.0 - t * .29, w, w * 1.08, 0, 0, k

def p_hand(t, a):
    w = .044 + .008 * g(t, .5, .3); d = .052 - .012 * sm(.6, 1, t)
    k = 1 + .04 * g(t, .7, .06) + .04 * g(t, .85, .05)
    return .0 - t * .12, w, d, 0, -.012 * t, k

def p_thigh(t, a):
    w = .092 - .02 * sm(.1, 1, t)
    k = 1 + .08 * ga(a, FRONT, .7) * g(t, .45, .3) + .05 * ga(a, RIGHT, .6) * g(t, .3, .25)
    k *= groove(t, .5, .01, .03) * groove(t, .12, .01, .03)
    return .02 - t * .44, w, w * 1.04, 0, 0, k

def p_shin(t, a):
    w = .07 - .018 * sm(.2, 1, t) + .006 * g(t, .35, .2)
    k = 1 + .3 * g(t, .06, .07) * ga(a, FRONT, .7)
    k *= 1 + .07 * ga(a, FRONT, .25) * g(t, .55, .35)
    k *= 1 + .05 * g(t, .3, .15) * ga(a, BACK, .8)
    k *= groove(t, .16, .01, .04) * groove(t, .86, .01, .03)
    return .03 - t * .45, w, w * 1.1, 0, 0, k

def p_boot(t, a):
    s = sm(.25, 1, t)
    w = .058 + .014 * s; d = .062 + .085 * s
    k = (1 + .05 * g(t, .15, .08)) * groove(t, .35, .012, .03) * (1 + .04 * ga(a, FRONT, .4) * s)
    return .0 - t * .1, w, d, 0, -.055 * s, k

def aegis():
    P = {}
    P['helm'] = (loft('helm', p_helm, dense(.2, .86), 2.4, (.2, .5)),
                 lambda x, y, z: 1, lambda x, y, z: g(y, .03, .006) * (1 if z < -.08 else 0) + (g(y, .14, .01) if abs(x) > .155 and z > -.02 and z < .06 else 0))
    P['visor'] = (shell('visor', (0, .13, 0), (.132, .078, .158), -1.05, 1.05, -.6, .62, .007), lambda *p: 0, lambda *p: 0)
    P['chest'] = (loft('chest', p_chest, dense(.12, .5, .62), 3.0, (.35, .5)),
                  lambda x, y, z: (0 if y > .21 else 1) * (1 - sm(.06, .02, abs(abs(x) - .03)) * 0) * (0 if (abs(x) > .2 and y < -.04) else 1),
                  lambda x, y, z: (1 if (z < -.1 and abs(y - .06) < .012 and .07 < abs(x) < .13) else 0))
    P['abdo'] = (loft('abdo', p_abdo, dense(.35, .65), 3.2, (.4, .4)), lambda x, y, z: 1 if z < -.03 else 0, lambda *p: 0)
    P['pelvis'] = (loft('pelvis', p_pelvis, dense(.26), 3.0, (.4, .5)), lambda x, y, z: 0 if y > -.005 else 1,
                   lambda x, y, z: 1 if (z < -.1 and abs(x) < .03 and abs(y - .03) < .012) else 0)
    pk = loft('pack', p_pack, dense(.45), 3.4, (.4, .4))
    noz = [lathe('nz', [(.035, -.2), (.05, -.24), (.066, -.33), (.06, -.335), (.03, -.3)], 18,
                 tf=(lambda s: (lambda x, y, z: (x + s * .085, y, z + .265)))(s)) for s in (-1, 1)]
    fin = loft('fin', lambda t, a: (.24 - t * .36, .012, .05 - .03 * t, 0, .33, 1), None, 2.2, (.3, .3), sub=0)
    P['pack'] = (join(pk, *noz, fin), lambda x, y, z: 0 if y < -.21 else 1, lambda x, y, z: 1 if y < -.31 else (g(y, .0, .01) if z > .31 else 0))
    P['pauld'] = (loft('pauld', p_pauld, dense(.42, .7), 2.6, (.2, .3)), lambda *p: 1, lambda x, y, z: 1 if (x > .14 and abs(y + .02) < .008) else 0)
    P['uarm'] = (loft('uarm', p_uarm, dense(.2, .75, .85), 2.8, (.4, .4)),
                 lambda x, y, z: 1 if (-.24 < y < -.05 and (z < -.02 or x > .03)) else 0, lambda *p: 0)
    P['farm'] = (loft('farm', p_farm, dense(.33, .5, .67), 3.0, (.4, .4)), lambda x, y, z: 0 if y < -.26 else 1,
                 lambda x, y, z: 1 if (x > .058 and -.19 < y < -.08 and abs(z) < .012) else 0)
    P['hand'] = (loft('hand', p_hand, None, 3.2, (.4, .5)), lambda *p: 0, lambda *p: 0)
    P['thigh'] = (loft('thigh', p_thigh, dense(.12, .5), 2.6, (.5, .5)), lambda x, y, z: 1 if (-.38 < y < -.03 and (z < 0 or x > .04)) else 0, lambda *p: 0)
    P['shin'] = (loft('shin', p_shin, dense(.16, .86), 2.8, (.6, .4)), lambda *p: 1,
                 lambda x, y, z: 1 if (z < -.07 and abs(y + .28) < .01) else 0)
    P['boot'] = (loft('boot', p_boot, dense(.35), 3.0, (.3, .25)), lambda x, y, z: 0 if y < -.085 else 1, lambda *p: 0)
    return P

# =============================================================== SKARN raider
def p_sk_head(t, a):
    # laid along z: t=0 back of the cranium -> t=1 snout tip; ring angle 0 = up
    cran = math.sqrt(max(0, 1 - max(0, (.3 - t) / .3) ** 2))
    w = (.095 * (1 - .55 * sm(.35, 1, t)) + .01) * (.1 + .9 * cran)
    d = (.1 * (1 - .5 * sm(.3, 1, t)) + .01) * (.1 + .9 * cran)
    cz = .035 * (1 - sm(.1, .6, t)) - .02 * sm(.5, 1, t)
    k = 1 + .2 * g(t, .45, .07) * (ga(a, UP - .7, .35) + ga(a, UP + .7, .35))   # brow ridges
    k *= 1 + .1 * g(t, .15, .15) * ga(a, UP, .4)                                # crest base
    k *= 1 - .08 * g(t, .7, .2) * (ga(a, PI / 2 + .4, .3) + ga(a, -PI / 2 - .4, .3))   # cheek hollows
    k *= 1 + .06 * g(t, .95, .05)
    return .12 - t * .36, w, d, 0, cz, k

def skarn():
    P = {}
    hd = loft('sk_head', p_sk_head, None, 2.2, (.6, .4), tf=ZFWD)
    eyes = [ellip('eye', (s * xo, .055 + yo, -.09 - zo), (.016, .013, .016), 10, 7) for s in (-1, 1) for (xo, yo, zo) in ((.055, 0, 0), (.05, -.025, .03))]
    crest = [cone('cr', (0, .1 - i * .012, .08 - i * .05), (0, .17 - i * .02, .16 - i * .045), .028 - i * .005, 8) for i in range(4)]
    mand = [loft('md', lambda t, a, s=s: (0 - t * .13, .018 * (1 - .6 * t), .014, 0, 0, 1), None, 2.4, (.4, .2), sub=0,
                 tf=(lambda s: (lambda x, y, z: (s * .05 + x + s * .02 * (y / -.13), -.035 + y * .35, -.06 + y * .9)))(s)) for s in (-1, 1)]
    P['sk_head'] = (join(hd, *eyes, *crest, *mand), lambda x, y, z: 1 if (y > .06 or z > .05) else 0,
                    lambda x, y, z: 1 if (abs(abs(x) - .053) < .02 and -.14 < z < -.05 and .02 < y < .08) else 0)
    def p_tor(t, a):
        w = .17 + .04 * g(t, .3, .25) - .06 * sm(.6, 1, t); d = .13 + .03 * g(t, .3, .3)
        k = 1 + .22 * g(t, .35, .25) * ga(a, BACK, .9)          # hump
        k *= 1 + .08 * g(t, .3, .2) * (ga(a, FRONT - .6, .4) + ga(a, FRONT + .6, .4))
        for at in (.25, .45, .65): k *= 1 - .04 * g(t, at, .015) * ga(a, BACK, 1.2)
        return .22 - t * .42, w, d, 0, .02, k
    tor = loft('sk_torso', p_tor, dense(.25, .45, .65), 2.4, (.5, .5))
    spikes = [cone('sp', (0, .16 - i * .09, .2 - i * .01), (0, .24 - i * .09, .3 - i * .02), .03, 7) for i in range(4)]
    P['sk_torso'] = (join(tor, *spikes), lambda x, y, z: 1 if z > .02 or y > .16 else 0, lambda *p: 0)
    pel = loft('sk_pelvis', lambda t, a: (.05 - t * .16, .13 - .03 * t, .095, 0, 0, 1 + .08 * g(t, .5, .3) * sides(a, .5)), None, 2.4, (.4, .5))
    tail = loft('tail', lambda t, a: (0 - t * .55, .055 * (1 - .85 * t), .05 * (1 - .85 * t), 0, 0, 1 + .15 * ga(a, UP, .4) * (math.sin(t * 30) > .3)), None, 2.2, (.3, .3), sub=0,
                tf=lambda x, y, z: (x, -.05 + z + y * .45, .08 - y * .85))
    P['sk_pelvis'] = (join(pel, tail), lambda x, y, z: 1 if z > .05 else 0, lambda *p: 0)
    P['sk_uarm'] = (join(loft('sk_uarm', lambda t, a: (.02 - t * .26, .055 - .012 * t, .055, 0, 0, 1 + .07 * g(t, .45, .2)), None, 2.3, (.5, .4)),
                         ellip('knob', (.03, .0, .0), (.07, .06, .07))), lambda x, y, z: 1 if y > -.06 else 0, lambda *p: 0)
    farm = loft('sk_farm', lambda t, a: (0 - t * .26, .048 - .008 * t, .05, 0, 0, 1 + .06 * g(t, .2, .1)), None, 2.4, (.4, .4))
    claws = [cone('cl', (s * .02, -.25, -.01 + (s * s - 1) * .0), (s * .035, -.36, -.05), .016, 6) for s in (-1, 0, 1)]
    P['sk_farm'] = (join(farm, *claws), lambda x, y, z: 1 if (y > -.15 and z > 0) else 0, lambda *p: 0)
    P['sk_thigh'] = (loft('sk_thigh', lambda t, a: (.02 - t * .36, .088 - .025 * t, .095 - .02 * t, 0, 0, 1 + .08 * ga(a, RIGHT, .6) * g(t, .35, .3)), None, 2.4, (.5, .5)),
                     lambda x, y, z: 1 if x > .02 else 0, lambda *p: 0)
    P['sk_shin'] = (loft('sk_shin', lambda t, a: (.02 - t * .4, .05 - .014 * t, .055 - .012 * t, 0, 0, 1 + .15 * g(t, .05, .08) * ga(a, BACK, .6)), None, 2.4, (.6, .4)),
                    lambda x, y, z: 1 if z > .02 else 0, lambda *p: 0)
    toes = [cone('toe', (s * .028, -.03, -.01), (s * .05, -.05, -.16), .026, 7) for s in (-1, 0, 1)]
    ft = ellip('heel', (0, -.03, .0), (.05, .035, .06))
    spur = cone('spur', (0, -.02, .04), (0, -.05, .1), .02, 6)
    P['sk_foot'] = (join(ft, *toes, spur), lambda *p: 0, lambda *p: 0)
    return P

# =============================================================== VEYL duellist
def p_vy_head(t, a):
    w = .075 + .02 * g(t, .45, .25) - .035 * sm(.7, 1, t)
    d = .1 + .02 * g(t, .3, .2) - .03 * sm(.6, 1, t)
    cz = .09 * (1 - sm(0, .5, t)) ** 1.5 - .02 * sm(.6, 1, t)   # crown sweeps back
    k = 1 + .12 * g(t, .55, .05) * ga(a, FRONT, .7)           # brow plate
    k *= 1 + .18 * g(t, .2, .2) * sides(a, .3)                # hood flares
    k *= groove(t, .4, .01, .04)
    return .26 - t * .32, w, d, 0, cz, k

def veyl():
    P = {}
    hd = loft('vy_head', p_vy_head, dense(.4), 2.6, (.3, .5))
    petals = [loft('pt', lambda t, a: (0 - t * .12, .016 * (1 - .7 * t), .01, 0, 0, 1), None, 2.4, (.3, .2), sub=0,
                   tf=(lambda sx, sy: (lambda x, y, z: (sx * .035 + x + sx * y * -.3, -.03 + sy * .025 + y * .8, -.075 + y * .4)))(sx, sy)) for sx in (-1, 1) for sy in (-1, 1)]
    P['vy_head'] = (join(hd, *petals), lambda x, y, z: 1 if (y > .1 or z > .04) else 0,
                    lambda x, y, z: 1 if (z < -.06 and (abs(y - .1) < .01 or abs(y - .07) < .008) and .02 < abs(x) < .07) else 0)
    def p_ch(t, a):
        sh = sm(0, .25, t)
        w = .13 + .17 * sh - .1 * sm(.4, 1, t); d = .1 + .05 * sh - .03 * sm(.5, 1, t)
        k = 1 + .3 * g(t, .15, .1) * sides(a, .35)                     # flared shoulder plates
        k *= 1 + .12 * g(t, .4, .15) * ga(a, FRONT, .6)
        k *= 1 + .2 * g(t, .02, .06) * ga(a, BACK, .9)                  # high collar
        for at in (.3, .55): k *= groove(t, at, .01, .04)
        return .26 - t * .44, w, d, 0, .01, k
    P['vy_chest'] = (loft('vy_chest', p_ch, dense(.3, .55), 2.8, (.4, .4)), lambda x, y, z: 0 if (y < -.08 and abs(x) > .12) else 1,
                     lambda x, y, z: 1 if (z < -.12 and abs(y - .02) < .01 and abs(x) < .05) else 0)
    P['vy_abdo'] = (loft('vy_abdo', lambda t, a: (.18 - t * .26, .085 - .01 * g(t, .5, .3), .07, 0, 0, groove(t, .5, .02, .06)), dense(.5), 2.6, (.4, .4)),
                    lambda x, y, z: 0, lambda *p: 0)
    P['vy_pelvis'] = (loft('vy_pelvis', lambda t, a: (.04 - t * .18, .125 - .03 * t, .09, 0, 0, 1 + .25 * g(t, .7, .25) * (ga(a, FRONT, .35) + ga(a, BACK, .35))), None, 2.6, (.4, .3)),
                      lambda x, y, z: 1 if y < -.03 else 0, lambda *p: 0)
    P['vy_uarm'] = (loft('vy_uarm', lambda t, a: (.02 - t * .34, .055 - .01 * t, .058, 0, 0, 1 + .08 * g(t, .3, .2) * ga(a, RIGHT, .6)), None, 2.6, (.4, .4)),
                    lambda x, y, z: 1 if (x > .02 and y > -.2) else 0, lambda *p: 0)
    fa = loft('vy_farm', lambda t, a: (0 - t * .3, .05 - .01 * t, .052, 0, 0, 1), None, 2.6, (.4, .4))
    fin = loft('fin', lambda t, a: (-.02 - t * .36, .008, .035 * (1 - t) + .005, 0, 0, 1), None, 2.0, (.3, .2), sub=0, tf=lambda x, y, z: (x + .055, y, z + .03))
    fingers = [cone('fg', (s * .018, -.29, -.01), (s * .025, -.37, -.03), .014, 6) for s in (-1, 1)]
    P['vy_farm'] = (join(fa, fin, *fingers), lambda x, y, z: 1 if x > .05 else 0, lambda x, y, z: 1 if (x > .058 and abs(y + .2) < .05) else 0)
    P['vy_thigh'] = (loft('vy_thigh', lambda t, a: (.02 - t * .46, .08 - .02 * t, .085 - .02 * t, 0, 0, 1 + .07 * ga(a, FRONT, .6) * g(t, .4, .3)), None, 2.6, (.5, .5)),
                     lambda x, y, z: 1 if z < 0 else 0, lambda *p: 0)
    P['vy_shin'] = (loft('vy_shin', lambda t, a: (.02 - t * .48, .055 - .015 * t, .06 - .015 * t, 0, 0, 1 + .25 * g(t, .05, .07) * ga(a, FRONT, .6)), dense(.1), 2.6, (.6, .4)),
                    lambda x, y, z: 1 if z < 0 else 0, lambda *p: 0)
    toes = [cone('toe', (s * .03, -.03, -.01), (s * .04, -.06, -.17), .03, 7) for s in (-1, 1)]
    P['vy_foot'] = (join(ellip('heel', (0, -.03, 0), (.05, .035, .065)), *toes), lambda *p: 0, lambda *p: 0)
    return P

# =============================================================== rigs and clips
J = ['root', 'hips', 'spine', 'chest', 'head', 'shL', 'elL', 'shR', 'elR', 'thL', 'knL', 'ftL', 'thR', 'knR', 'ftR']
RIG = {  # joint offsets from parent (metres) and rest rotation x (radians), per species
 'aegis': {'parts': {'hips': 'pelvis', 'spine': 'abdo', 'chest': 'chest', 'head': 'helm', 'sh': 'uarm', 'el': 'farm', 'th': 'thigh', 'kn': 'shin', 'ft': 'boot'},
           'off': {'hips': [0, .98, 0], 'spine': [0, .08, 0], 'chest': [0, .26, 0], 'head': [0, .33, 0], 'sh': [.31, .12, 0], 'el': [0, -.3, 0], 'hand': [0, -.29, 0], 'th': [.11, -.04, 0], 'kn': [0, -.44, 0], 'ft': [0, -.45, 0]},
           'rest': {}, 'headY': 1.68, 'h': 1.86},
 'skarn': {'parts': {'hips': 'sk_pelvis', 'spine': None, 'chest': 'sk_torso', 'head': 'sk_head', 'sh': 'sk_uarm', 'el': 'sk_farm', 'th': 'sk_thigh', 'kn': 'sk_shin', 'ft': 'sk_foot'},
           'off': {'hips': [0, .86, 0], 'spine': [0, .06, 0], 'chest': [0, .24, 0], 'head': [0, .2, -.12], 'sh': [.25, .1, -.03], 'el': [0, -.26, 0], 'hand': [0, -.3, 0], 'th': [.12, -.03, 0], 'kn': [0, -.36, 0], 'ft': [0, -.4, 0]},
           'rest': {'spine': -.25, 'chest': -.2, 'head': .4, 'th': .55, 'kn': -1.2, 'ft': .62, 'sh': .2, 'el': .35}, 'headY': 1.5, 'h': 1.6},
 'veyl':  {'parts': {'hips': 'vy_pelvis', 'spine': 'vy_abdo', 'chest': 'vy_chest', 'head': 'vy_head', 'sh': 'vy_uarm', 'el': 'vy_farm', 'th': 'vy_thigh', 'kn': 'vy_shin', 'ft': 'vy_foot'},
           'off': {'hips': [0, 1.08, 0], 'spine': [0, .1, 0], 'chest': [0, .28, 0], 'head': [0, .36, -.02], 'sh': [.33, .13, 0], 'el': [0, -.34, 0], 'hand': [0, -.36, 0], 'th': [.12, -.04, 0], 'kn': [0, -.48, 0], 'ft': [0, -.5, 0]},
           'rest': {'th': .25, 'kn': -.55, 'ft': .3}, 'headY': 1.95, 'h': 2.1},
}

# clip keys: {frame: {joint: (rx, ry, rz) or for root/hips ('loc', y, z, rx)}}; a missing joint at a key holds 0
def mirror(d):
    """left/right swap: L gets R's x rotation and negated y/z"""
    out = {}
    for j, v in d.items():
        if j[-1] in 'LR' and j[:2] in ('sh', 'el', 'th', 'kn', 'ft'):
            o = j[:-1] + ('R' if j[-1] == 'L' else 'L'); out[o] = (v[0], -v[1], -v[2])
        else: out[j] = v
    return out

RUN_A = {'thR': (.75, 0, 0), 'knR': (-.25, 0, 0), 'ftR': (-.1, 0, 0), 'thL': (-.55, 0, 0), 'knL': (-1.25, 0, 0), 'ftL': (.35, 0, 0),
         'shR': (-.45, 0, .1), 'elR': (.5, 0, 0), 'shL': (.55, 0, -.1), 'elL': (.9, 0, 0), 'spine': (-.14, -.12, 0), 'chest': (0, .12, 0), 'head': (.08, 0, 0), 'hipsP': (0, -.02, 0)}
RUN_B = {'thR': (.1, 0, 0), 'knR': (-1.5, 0, 0), 'ftR': (.2, 0, 0), 'thL': (.25, 0, 0), 'knL': (-.15, 0, 0), 'ftL': (0, 0, 0),
         'shR': (.05, 0, .1), 'elR': (.6, 0, 0), 'shL': (.05, 0, -.1), 'elL': (.6, 0, 0), 'spine': (-.14, 0, 0), 'head': (.08, 0, 0), 'hipsP': (0, .04, 0)}
CROUCH = {'hipsP': (0, -.36, .03), 'thR': (1.15, 0, .08), 'knR': (-1.85, 0, 0), 'ftR': (.65, 0, 0), 'thL': (.8, 0, -.08), 'knL': (-1.9, 0, 0), 'ftL': (1.0, 0, 0),
          'spine': (-.3, 0, 0), 'chest': (-.1, 0, 0), 'head': (.3, 0, 0)}
def crouch_step(s):
    d = dict(CROUCH); d['thR'] = (1.15 + .35 * s, 0, .08); d['thL'] = (.8 - .35 * s, 0, -.08); d['knR'] = (-1.85 - .2 * max(0, -s), 0, 0); d['knL'] = (-1.9 - .2 * max(0, s), 0, 0)
    return d
CLIPS = {
 'run': {'fps': 20, 'len': 14, 'loop': True, 'keys': {0: RUN_A, 4: RUN_B, 7: mirror(RUN_A), 11: mirror(RUN_B), 14: RUN_A}},
 'crouch': {'fps': 20, 'len': 20, 'loop': True, 'keys': {0: crouch_step(1), 10: crouch_step(-1), 20: crouch_step(1)}},
 'melee': {'fps': 20, 'len': 10, 'loop': False, 'keys': {
     0: {},
     3: {'chest': (.05, -.55, 0), 'spine': (-.05, -.2, 0), 'shR': (.35, 0, .5), 'elR': (1.9, 0, 0), 'shL': (.6, 0, -.2), 'elL': (.8, 0, 0), 'thL': (.4, 0, 0), 'knL': (-.3, 0, 0), 'thR': (-.2, 0, 0)},
     5: {'chest': (-.15, .6, 0), 'spine': (-.3, .25, 0), 'shR': (1.65, -.2, -.1), 'elR': (.15, 0, 0), 'shL': (.2, 0, -.3), 'elL': (1.2, 0, 0), 'head': (.15, 0, 0), 'thL': (.6, 0, 0), 'knL': (-.5, 0, 0), 'thR': (-.35, 0, 0), 'knR': (-.2, 0, 0)},
     7: {'chest': (-.1, .35, 0), 'spine': (-.2, .1, 0), 'shR': (1.2, 0, 0), 'elR': (.5, 0, 0), 'shL': (.3, 0, -.2), 'elL': (1, 0, 0), 'thL': (.4, 0, 0), 'knL': (-.3, 0, 0)},
     10: {}}},
 'flare': {'fps': 20, 'len': 12, 'loop': False, 'keys': {
     0: {},
     3: {'chest': (.3, 0, 0), 'spine': (.15, 0, 0), 'head': (.35, 0, 0), 'shL': (.3, 0, -1.35), 'shR': (.3, 0, 1.35), 'elL': (.3, 0, 0), 'elR': (.3, 0, 0), 'hipsP': (0, -.08, 0), 'knL': (-.35, 0, 0), 'knR': (-.35, 0, 0), 'thL': (.15, 0, -.1), 'thR': (.15, 0, .1)},
     6: {'chest': (.22, 0, 0), 'head': (.2, 0, 0), 'shL': (.5, 0, -1.1), 'shR': (.5, 0, 1.1), 'elL': (.5, 0, 0), 'elR': (.5, 0, 0), 'hipsP': (0, -.05, 0), 'knL': (-.25, 0, 0), 'knR': (-.25, 0, 0)},
     12: {}}},
 'death': {'fps': 20, 'len': 26, 'loop': False, 'keys': {
     0: {},
     3: {'chest': (.45, .2, 0), 'spine': (.2, 0, 0), 'head': (.6, 0, 0), 'shL': (.6, 0, -.9), 'shR': (1.1, 0, .7), 'elL': (.4, 0, 0), 'elR': (.3, 0, 0), 'knL': (-.3, 0, 0)},
     9: {'chest': (.3, .3, .15), 'spine': (-.25, 0, 0), 'head': (.4, .3, 0), 'shL': (.2, 0, -.5), 'shR': (.5, 0, .4), 'elL': (.6, 0, 0), 'elR': (.8, 0, 0),
         'hipsP': (0, -.42, .05), 'thL': (1.1, 0, -.1), 'knL': (-1.7, 0, 0), 'thR': (.7, 0, .15), 'knR': (-1.3, 0, 0), 'ftL': (.5, 0, 0)},
     16: {'rootP': (0, .05, .3, 1.2), 'chest': (.1, .2, .2), 'spine': (.1, 0, 0), 'head': (.2, .4, 0), 'shL': (-.6, 0, -1.0), 'shR': (-.3, 0, .9), 'elL': (.3, 0, 0), 'elR': (.5, 0, 0),
          'hipsP': (0, -.3, .0), 'thL': (.6, 0, -.2), 'knL': (-1.2, 0, 0), 'thR': (.3, 0, .2), 'knR': (-.6, 0, 0)},
     21: {'rootP': (0, .12, .55, 1.62), 'chest': (0, .1, .1), 'head': (-.1, .6, 0), 'shL': (-1.4, 0, -1.2), 'shR': (-1.0, 0, 1.1), 'elL': (.2, 0, 0), 'elR': (.6, 0, 0),
          'hipsP': (0, -.12, 0), 'thL': (.35, 0, -.25), 'knL': (-.7, 0, 0), 'thR': (.15, 0, .25), 'knR': (-.2, 0, 0)},
     26: {'rootP': (0, .1, .55, 1.57), 'chest': (0, .1, .1), 'head': (-.15, .7, 0), 'shL': (-1.5, 0, -1.25), 'shR': (-1.1, 0, 1.15), 'elL': (.15, 0, 0), 'elR': (.5, 0, 0),
          'hipsP': (0, -.1, 0), 'thL': (.3, 0, -.25), 'knL': (-.6, 0, 0), 'thR': (.12, 0, .25), 'knR': (-.15, 0, 0)}}},
}
CH = ['hips', 'spine', 'chest', 'head', 'shL', 'elL', 'shR', 'elR', 'thL', 'knL', 'ftL', 'thR', 'knR', 'ftR']

def bake_clips():
    """keyframe every clip on Blender empties (Bezier, auto-clamped handles) and sample the curves at the clip's fps"""
    sc = bpy.context.scene
    E = {}
    for j in CH + ['root', 'hipsT']:
        e = bpy.data.objects.new('j_' + j, None); sc.collection.objects.link(e); e.rotation_mode = 'XYZ'; E[j] = e
    out = {}
    base = 0
    for name, C in CLIPS.items():
        for fr, pose in C['keys'].items():
            f = base + fr
            for j in CH:
                v = pose.get(j, (0, 0, 0)); E[j].rotation_euler = v; E[j].keyframe_insert('rotation_euler', frame=f)
            hp = pose.get('hipsP', (0, 0, 0)); E['hipsT'].location = (hp[0], hp[1], hp[2]); E['hipsT'].keyframe_insert('location', frame=f)
            rp = pose.get('rootP', (0, 0, 0, 0)); E['root'].location = (rp[0], rp[1], rp[2]); E['root'].rotation_euler = (rp[3], 0, 0)
            E['root'].keyframe_insert('location', frame=f); E['root'].keyframe_insert('rotation_euler', frame=f)
        frames = []
        for fr in range(C['len'] + 1):
            sc.frame_set(base + fr)
            row = []
            for j in CH: row += [round(c, 3) for c in E[j].rotation_euler]
            row += [round(E['hipsT'].location[1], 3), round(E['hipsT'].location[2], 3), round(E['root'].location[1], 3), round(E['root'].location[2], 3), round(E['root'].rotation_euler[0], 3)]
            frames.append(row)
        out[name] = {'fps': C['fps'], 'loop': C['loop'], 'f': frames}
        base += C['len'] + 20
    return out

BUDGET = {'helm': 900, 'chest': 820, 'pack': 700, 'pauld': 520, 'visor': 380, 'hand': 300, 'abdo': 420, 'pelvis': 480, 'boot': 420, 'uarm': 460, 'farm': 520,
          'sk_head': 900, 'sk_torso': 760, 'vy_head': 820, 'vy_chest': 800, 'vy_abdo': 360, 'sk_uarm': 420, 'vy_uarm': 420}

def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sets = {'aegis': aegis(), 'skarn': skarn(), 'veyl': veyl()}
    kit = {}
    for sname, P in sets.items():
        for name, (ob, mfn, efn) in P.items():
            nv = len(ob.data.vertices)
            ratio = min(1, BUDGET.get(name, 560) / max(1, nv))
            if ratio < 1: K.decimate(ob, ratio)
            print(name, len(ob.data.vertices), 'verts')
    obs = [ob for P in sets.values() for (ob, _, _) in P.values()]
    for ob in obs: ob.hide_render = True
    for ob in obs:
        ob.hide_render = False; K.bake_ao([ob], samples=24); ob.hide_render = True
    for sname, P in sets.items():
        for name, (ob, mfn, efn) in P.items():
            kit[name] = dict(K.pack(ob, extra={'m': lambda p, f=mfn: max(0, min(1, f(*from_b(p)))), 'e': lambda p, f=efn: max(0, min(1, f(*from_b(p))))}), S=1 / F)
    meta = {'rig': RIG, 'joints': CH, 'clips': bake_clips()}
    js = ('// Generated by tools/blender/novakit.py in Blender ' + bpy.app.version_string + '. Do not edit by hand.\n'
          '// AEGIS power armour, SKARN and VEYL aliens: rigid parts (pivot at the joint) with baked AO plus plate (m) and light (e)\n'
          '// masks, per-species rigs and keyframed clips (run, crouch, melee, shield flare, death) sampled at 20 fps.\n'
          'export const NOVA=' + json.dumps({'parts': kit, 'meta': meta}, separators=(',', ':')) + ';\n')
    with open(os.path.join(K.ROOT, 'js', 'chars3d', 'nova.js'), 'w') as f: f.write(js)
    print('nova.js', len(js) // 1024, 'KB')
    out = os.environ.get('NOVA_BLEND')
    if out: bpy.ops.wm.save_as_mainfile(filepath=out)

if __name__ == '__main__':
    main()
