# Pixel Arcade BLOCK BEASTS kit, built in Blender (bpy 5.x):  python3 tools/blender/beastblockkit.py  -> js/chars3d/blockbeasts.js
# The original creatures, trainers and props of BLOCK BEASTS (monsters/), modelled as chunky voxel sculptures.
# Every part is a voxel grid filled from simple solids (boxes, ellipsoids, capsules) in the part's own colour slots, carved and
# painted (brick seams, runes, eyes with a catchlight), then turned into a face-culled block mesh in Blender. Each part is
# a rigid piece with its pivot at the joint (neck, hips, shoulders, wing roots, tail base) so the game can swing it.
# Cycles bakes ambient occlusion into the vertex colours of every part on its own (crevices between blocks go dark).
# Each vertex carries a palette slot, so one draw call shows many colours and the game can recolour a rig (trainers share
# one human rig: hats, hair, coats, capes and packs are optional nodes the game switches on per character).
# Evolution lines get finer voxels as they grow: stage 1 is 12 blocks tall, stage 2 is 14 and stage 3 is 16.
# Authoring axes (three.js): x = the creature's left, y = up, z = forward. Left limbs only: right ones are mirrored copies.
#   python3 tools/blender/beastblockkit.py --only b1,b2   builds only those rigs (quick look; writes /tmp/claude-0/s47/monsters)
import bpy, sys, os, math, json, time
from mathutils import Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import charkit as K

BASE, BELLY, ACC, DARK, GLOW, HORN, WHITE, EXTRA = range(8)
ONLY = sys.argv[sys.argv.index('--only') + 1].split(',') if '--only' in sys.argv else None
def B(p): return Vector((p[0], -p[2], p[1]))          # authoring -> blender
def A(p): return Vector((p[0], p[2], -p[1]))          # blender -> authoring

# ---------------------------------------------------------------- voxel grid
class Vox:
    """voxel centres sit on k*v; every voxel holds a palette slot."""
    def __init__(s, v): s.v = v; s.d = {}
    def _fill(s, lo, hi, test, slot, over=True):
        v = s.v
        for i in range(math.floor(lo[0] / v) - 1, math.ceil(hi[0] / v) + 2):
            for j in range(math.floor(lo[1] / v) - 1, math.ceil(hi[1] / v) + 2):
                for k in range(math.floor(lo[2] / v) - 1, math.ceil(hi[2] / v) + 2):
                    p = (i * v, j * v, k * v)
                    if test(p):
                        if slot is None: s.d.pop((i, j, k), None)
                        elif over or (i, j, k) not in s.d: s.d[(i, j, k)] = slot(p) if callable(slot) else slot
        return s
    def box(s, c, size, slot=BASE, over=True):
        h = [x / 2 for x in size]; e = s.v * .01
        return s._fill([c[i] - h[i] for i in range(3)], [c[i] + h[i] for i in range(3)],
                       lambda p: all(abs(p[i] - c[i]) <= h[i] + e for i in range(3)), slot, over)
    def ell(s, c, r, slot=BASE, over=True):
        r = (r, r, r) if isinstance(r, (int, float)) else r
        return s._fill([c[i] - r[i] for i in range(3)], [c[i] + r[i] for i in range(3)],
                       lambda p: sum(((p[i] - c[i]) / r[i]) ** 2 for i in range(3)) <= 1.0, slot, over)
    def cap(s, p0, p1, r, slot=BASE, r1=None, over=True):
        """a capsule (tapered when r1 is given) from p0 to p1."""
        r1 = r if r1 is None else r1; P0, P1 = Vector(p0), Vector(p1); d = P1 - P0; L2 = max(1e-9, d.length_squared)
        def t(p):
            q = Vector(p); u = max(0.0, min(1.0, (q - P0).dot(d) / L2)); rr = r + (r1 - r) * u
            return (q - (P0 + d * u)).length <= rr
        m = max(r, r1)
        return s._fill([min(p0[i], p1[i]) - m for i in range(3)], [max(p0[i], p1[i]) + m for i in range(3)], t, slot, over)
    def carve_box(s, c, size): return s.box(c, size, None)
    def carve_ell(s, c, r): return s.ell(c, r, None)
    def paint(s, fn):
        """fn(p, slot) -> new slot (or None to keep)."""
        for k, sl in list(s.d.items()):
            p = (k[0] * s.v, k[1] * s.v, k[2] * s.v); n = fn(p, sl)
            if n is not None: s.d[k] = n
        return s
    def front(s, x, y):
        """the frontmost voxel key at (x, y)."""
        i, j = round(x / s.v), round(y / s.v)
        ks = [k for k in s.d if k[0] == i and k[1] == j]
        return max(ks, key=lambda k: k[2]) if ks else None
    def eyes(s, x, y, size=1, slot=DARK, shine=True, sides=(1, -1), tall=1, depth=1):
        """paint a pair of eyes onto the front of the grid: size x (size*tall) blocks with a white catchlight."""
        v = s.v
        for sg in sides:
            for a in range(size):
                for b in range(size * tall):
                    k = s.front(sg * (x + a * v * (1 if x >= 0 else -1)), y - b * v)
                    if not k: continue
                    for dd in range(depth):
                        kk = (k[0], k[1], k[2] - dd)
                        if kk in s.d: s.d[kk] = WHITE if (shine and a == 0 and b == 0 and size > 1) else slot
                    if shine and size == 1 and b == 0:
                        up = (k[0], k[1] + 1, k[2])
                        if up in s.d and s.d[up] not in (DARK, GLOW): pass
        return s
    def mesh(s, off):
        """face-culled block mesh; vertices are shared between faces of one slot only (crisp colour edges)."""
        v = s.v; D = s.d; verts = {}; P = []; S = []; F = []
        dirs = [((1, 0, 0), [(1, -1, -1), (1, 1, -1), (1, 1, 1), (1, -1, 1)]), ((-1, 0, 0), [(-1, -1, 1), (-1, 1, 1), (-1, 1, -1), (-1, -1, -1)]),
                ((0, 1, 0), [(-1, 1, -1), (-1, 1, 1), (1, 1, 1), (1, 1, -1)]), ((0, -1, 0), [(-1, -1, 1), (-1, -1, -1), (1, -1, -1), (1, -1, 1)]),
                ((0, 0, 1), [(1, -1, 1), (1, 1, 1), (-1, 1, 1), (-1, -1, 1)]), ((0, 0, -1), [(-1, -1, -1), (-1, 1, -1), (1, 1, -1), (1, -1, -1)])]
        for (i, j, k), sl in D.items():
            for n, cs in dirs:
                if (i + n[0], j + n[1], k + n[2]) in D: continue
                f = []
                for c in cs:
                    key = (2 * i + c[0], 2 * j + c[1], 2 * k + c[2], sl)
                    if key not in verts:
                        verts[key] = len(P); P.append(((2 * i + c[0]) * v / 2 - off[0], (2 * j + c[1]) * v / 2 - off[1], (2 * k + c[2]) * v / 2 - off[2])); S.append(sl)
                    f.append(verts[key])
                F.append(f)
        return P, S, F

# ---------------------------------------------------------------- blender objects, bake, pack
PARTS = {}; RIGS = {}; SLOTS = {}

def make_obj(name, P, S, F):
    me = bpy.data.meshes.new(name)
    # faces wind counter-clockwise seen from outside; B() is a proper rotation so the winding survives
    me.from_pydata([B(p) for p in P], [], F); me.update()
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob)
    at = me.attributes.new('slot', 'INT', 'POINT')
    for i, d in enumerate(at.data): d.value = S[i]
    PARTS[name] = ob
    return ob

def bake(ob, dist, samples):
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = samples
    if not sc.world: sc.world = bpy.data.worlds.new('w')
    sc.world.light_settings.distance = dist
    me = ob.data
    if 'ao' not in me.color_attributes: me.color_attributes.new('ao', 'FLOAT_COLOR', 'POINT')
    me.color_attributes.active_color = me.color_attributes['ao']
    if not me.materials: me.materials.append(bpy.data.materials.new('m_' + ob.name))
    bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); bpy.context.view_layer.objects.active = ob
    bpy.ops.object.bake(type='AO', target='VERTEX_COLORS')

def pack(ob):
    me = ob.data; me.calc_loop_triangles()
    P = [A(v.co) for v in me.vertices]
    ao = [c.color[0] for c in me.color_attributes['ao'].data]
    sl = [d.value for d in me.attributes['slot'].data]
    I = [i for t in me.loop_triangles for i in t.vertices]
    lo = [min(p[i] for p in P) for i in range(3)]; hi = [max(p[i] for p in P) for i in range(3)]
    q = [int(round((p[i] - lo[i]) / max(1e-6, hi[i] - lo[i]) * 65535)) - 32768 for p in P for i in range(3)]
    return {'n': len(P), 'lo': [round(v, 4) for v in lo], 'hi': [round(v, 4) for v in hi], 'p': K.b64('h', q),
            'a': K.b64('B', [max(0, min(255, int(a * 255))) for a in ao]), 's': K.b64('B', sl), 'i': K.b64('H', I)}

class Rig:
    def __init__(s, name, pal, v, kind='beast', **meta):
        s.name = name; s.pal = pal; s.v = v; s.nodes = []; s.piv = {}; s.kind = kind; s.meta = meta; s.top = 0; s.rad = 0
        RIGS[name] = s
    def part(s, id, parent, pivot, role, build, mirror=False, v=None, opt=None, rot=(0, 0, 0), dist=None):
        g = Vox(v or s.v); build(g)
        if not g.d: return
        P, S, F = g.mesh(pivot)
        gname = s.name + '_' + id
        make_obj(gname, P, S, F); SLOTS[gname] = dist or s.meta.get('ao', .18)
        par = s.piv[parent] if parent else (0, 0, 0)
        at = [round(pivot[i] - par[i], 4) for i in range(3)]
        n = {'id': id, 'g': gname, 'p': parent, 'at': at, 'r': role, 'rot': list(rot)}
        if opt: n['o'] = opt
        s.nodes.append(n); s.piv[id] = pivot
        for p in P:
            s.top = max(s.top, p[1] + pivot[1]); s.rad = max(s.rad, math.hypot(p[0] + pivot[0], p[2] + pivot[2]))
        if mirror:
            m = dict(n, id=id + 'R', at=[-at[0], at[1], at[2]], m=1)
            if parent and parent + 'R' in s.piv and parent != 'body': m['p'] = parent + 'R'
            s.nodes.append(m); s.piv[id + 'R'] = (-pivot[0], pivot[1], pivot[2])
    def out(s):
        o = {'nodes': s.nodes, 'pal': s.pal, 'h': round(s.top, 3), 'r': round(s.rad, 3), 'v': s.v, 'k': s.kind}
        o.update({k: v for k, v in s.meta.items() if k != 'ao'})
        return o

def pal(base, belly, acc, dark=0x1c1620, glow=0xffd860, horn=0xf0e8d8, white=0xffffff, extra=None):
    return [base, belly, acc, dark, glow, horn, white, extra if extra is not None else acc]

# ---------------------------------------------------------------- body plans (all in absolute rig coordinates, height ~1)
def legs4(R, bw, bl, L, th, by, fx=None, slot=BASE, foot=DARK, paw=1):
    """four legs: pivots at the hips/shoulders; left ones mirrored."""
    v = R.v; fx = fx if fx is not None else bw / 2 - th / 2
    for nm, z in (('legF', bl / 2 - th * .8), ('legB', -bl / 2 + th * .8)):
        def b(g, z=z):
            g.box((fx, L / 2 + v * .5, z), (th, L + v, th), slot)
            if paw: g.box((fx, v * .5, z + v * .5), (th + v * .01, v, th + v), foot)
        R.part(nm, 'body', (fx, L, z), nm, b, mirror=True)

def head_block(R, c, size, slot=BASE, snout=None, sslot=BELLY, nose=True, eye=(None, None), esz=1, eslot=DARK, mouth=False, pivot=None, parent='body', extra=None, cheeks=None):
    v = R.v
    def b(g):
        g.box(c, size, slot)
        g.paint(lambda p, sl: None)
        if snout:
            sc = (c[0], c[1] - size[1] / 2 + snout[1] / 2 + v * .5, c[2] + size[2] / 2 + snout[2] / 2 - v * .01)
            g.box(sc, snout, sslot)
            if nose: g.box((c[0], sc[1] + snout[1] / 2 - v * .5, sc[2] + snout[2] / 2 - v * .5), (v, v, v), DARK)
            if mouth: g.box((c[0], sc[1] - snout[1] / 2 + v * .5, sc[2] + snout[2] / 2 - v * .5), (snout[0] - 2 * v, v * .9, v), DARK)
        if cheeks: g.box((c[0], c[1] - size[1] / 2 + v, c[2] + size[2] / 2 - v * .5), (size[0] + v * .1, v * 2, v), cheeks, over=True)
        ex, ey = eye
        if ex is not None:
            g.eyes(ex, ey, esz, eslot, shine=esz > 1 or eslot != GLOW)
            if esz == 1 and eslot != GLOW:
                for sg in (1, -1):
                    k = g.front(sg * ex, ey + v)
                    if k and g.d.get(k) not in (DARK,): pass
        if extra: extra(g)
    R.part('head', parent, pivot or (c[0], c[1] - size[1] * .3, c[2] - size[2] * .35), 'head', b)

def ears(R, kind, at, size, slot=BASE, inner=BELLY, parent='head', tilt=0):
    v = R.v; x, y, z = at; w, h = size
    def b(g):
        if kind == 'tri':
            for j in range(int(round(h / v))):
                ww = max(v, w * (1 - j / max(1, h / v)))
                g.box((x, y + j * v + v / 2, z), (ww, v, v * 2), slot)
            g.box((x, y + v * 1.5, z + v * .6), (max(v, w - 2 * v), v * 2, v * .9), inner, over=True)
        elif kind == 'long':
            g.box((x, y + h / 2, z), (w, h, v * 2), slot); g.box((x, y + h / 2, z + v * .6), (max(v, w - v * 2), h - v * 2, v * .9), inner)
        elif kind == 'round':
            g.ell((x, y + h / 2, z), (w / 2, h / 2, v * 1.2), slot); g.box((x, y + h / 2, z + v), (v, v, v), inner)
        elif kind == 'ice':
            g.box((x, y + h / 2, z), (w, h, v * 2), HORN); g.box((x, y + h / 2, z), (max(v, w - 2 * v), h - v, v * 2.2), WHITE)
    R.part('ear', parent, (x, y, z), 'ear', b, mirror=True, rot=(0, 0, -tilt))

def tail(R, kind, root, L, th, slot=BASE, tip=None, parent='body'):
    v = R.v; x, y, z = root
    def b(g):
        if kind == 'stub': g.box((0, y, z - L / 2), (th, th, L), slot)
        elif kind == 'long':
            g.cap((0, y, z), (0, y + L * .35, z - L), th / 2, slot, r1=th / 3)
            if tip: g.ell((0, y + L * .35, z - L), th * .7, tip)
        elif kind == 'flame':
            g.cap((0, y, z), (0, y + L * .3, z - L * .6), th / 2, slot)
            g.ell((0, y + L * .45, z - L * .75), (th * .9, th * 1.3, th * .9), GLOW); g.ell((0, y + L * .75, z - L * .8), (th * .5, th * .8, th * .5), WHITE)
        elif kind == 'zig':
            pts = [(0, y, z), (th, y + L * .25, z - L * .3), (-th, y + L * .5, z - L * .55), (th, y + L * .8, z - L * .8), (0, y + L * 1.05, z - L)]
            for a, b2 in zip(pts, pts[1:]): g.cap(a, b2, th / 2, slot)
            g.ell(pts[-1], th * .8, tip or GLOW)
        elif kind == 'flat': g.box((0, y - th * .3, z - L / 2), (th * 2.2, th * .6, L), slot)
        elif kind == 'fluffy':
            g.ell((0, y + L * .3, z - L * .5), (th * .9, th * 1.1, L * .55), slot); g.ell((0, y + L * .45, z - L * .9), th * .7, tip or BELLY)
        elif kind == 'fin':
            g.box((0, y, z - L / 2), (v, th * 2, L), slot); g.box((0, y, z - L * .85), (v, th * 3, L * .3), tip or ACC)
        elif kind == 'puff':
            g.ell((0, y, z - L * .35), (th, th, L * .45), slot)
    R.part('tail', parent, (0, y, z), 'tail', b)

def quad(name, pal_, stage, body, L, th, head, hsize, snout=None, eye=None, esz=1, ears_=None, tail_=None, belly=True, extra=None, **meta):
    v = 1 / (10 + stage * 2)
    R = Rig(name, pal_, v, 'quad', **meta)
    bw, bh, bl = body; by = L + bh / 2
    def b(g):
        g.box((0, by, 0), (bw, bh, bl), BASE)
        if belly: g.box((0, by - bh / 2 + v * .5, 0), (bw - 2 * v, v, bl - 2 * v), BELLY, over=True)
        if extra and 'body' in extra: extra['body'](g, R, by)
    R.part('body', None, (0, by, 0), 'body', b)
    legs4(R, bw, bl, L, th, by)
    hc = (0, by + bh / 2 + hsize[1] / 2 - v * (1 if stage < 3 else 2) + head[0], bl / 2 + head[1])
    head_block(R, hc, hsize, snout=snout, eye=(eye[0], hc[1] + eye[1]) if eye else (None, None), esz=esz,
               pivot=(0, by + bh * .25, bl / 2 - v), extra=(lambda g: extra['head'](g, R, hc)) if extra and 'head' in extra else None,
               eslot=meta.get('eslot', DARK))
    if ears_: ears(R, ears_[0], (hsize[0] / 2 - ears_[1][0] / 2, hc[1] + hsize[1] / 2 - v * .5, hc[2] - hsize[2] * .15), ears_[1], tilt=ears_[2] if len(ears_) > 2 else 0)
    if tail_: tail(R, tail_[0], (0, by + bh * .3, -bl / 2 + v * .5), tail_[1], tail_[2], tip=tail_[3] if len(tail_) > 3 else None)
    if extra and 'parts' in extra: extra['parts'](R, by, hc)
    return R

def biped(name, pal_, stage, body, L, th, head, hsize, arm, eye=None, esz=1, extra=None, snout=None, **meta):
    v = 1 / (10 + stage * 2)
    R = Rig(name, pal_, v, 'biped', **meta)
    bw, bh, bd = body; by = L + bh / 2
    def b(g):
        g.box((0, by, 0), (bw, bh, bd), BASE)
        g.box((0, by - v, bd / 2 - v * .5), (bw - 4 * v, bh - 4 * v, v), BELLY, over=True)
        if extra and 'body' in extra: extra['body'](g, R, by)
    R.part('body', None, (0, by, 0), 'body', b)
    for_ = bw / 2 - th / 2 - v
    def lb(g):
        g.box((for_, L / 2, 0), (th, L, th + v * 2), BASE); g.box((for_, v * .5, v), (th, v, th + v * 2), DARK)
    R.part('leg', 'body', (for_, L, 0), 'leg', lb, mirror=True)
    aw, al = arm; ax = bw / 2 + aw / 2
    def ab(g):
        g.box((ax, by + bh / 2 - al / 2 - v, 0), (aw, al, aw), BASE)
        g.box((ax, by + bh / 2 - al - v * .5, v * .5), (aw + v * 2, v * 3, aw + v * 2), meta.get('fist', HORN))
    R.part('arm', 'body', (ax - aw / 2, by + bh / 2 - v * 2, 0), 'arm', ab, mirror=True)
    hc = (0, by + bh / 2 + hsize[1] / 2 - v + head[0], head[1])
    head_block(R, hc, hsize, snout=snout, eye=(eye[0], hc[1] + eye[1]) if eye else (None, None), esz=esz, pivot=(0, by + bh / 2, 0),
               extra=(lambda g: extra['head'](g, R, hc)) if extra and 'head' in extra else None, eslot=meta.get('eslot', DARK))
    if extra and 'parts' in extra: extra['parts'](R, by, hc)
    return R

def bird(name, pal_, stage, body, L, head, hsize, wing, beak=(.12, .08), eye=None, crest=None, tail_=None, extra=None, **meta):
    v = 1 / (10 + stage * 2)
    R = Rig(name, pal_, v, 'bird', fly=1, **meta)
    bw, bh, bl = body; by = L + bh / 2
    def b(g):
        g.ell((0, by, 0), (bw / 2, bh / 2, bl / 2), BASE)
        g.ell((0, by - bh * .12, bl * .18), (bw / 2 - v, bh / 2 - v * 1.5, bl / 2 - v), BELLY, over=False)
        g.paint(lambda p, sl: BELLY if p[2] > bl * .2 and p[1] < by and sl == BASE else None)
        if extra and 'body' in extra: extra['body'](g, R, by)
    R.part('body', None, (0, by, 0), 'body', b)
    def lb(g):
        g.box((bw * .22, L / 2, 0), (v, L, v), HORN); g.box((bw * .22, v * .5, v * .5), (v, v, v * 2), HORN)
    R.part('leg', 'body', (bw * .22, L, 0), 'leg', lb, mirror=True)
    hc = (0, by + bh / 2 + hsize[1] * .2 + head[0], bl * .3 + head[1])
    def hx(g):
        g.box((0, hc[1] - v, hc[2] + hsize[2] / 2 + beak[1] / 2), (v, v, beak[1]), HORN)
        g.box((0, hc[1] - v * 2, hc[2] + hsize[2] / 2 + v / 2), (v, v, v), HORN)
        if crest:
            for i in range(crest[0]): g.box((0, hc[1] + hsize[1] / 2 + v * (i + .5), hc[2] - v * i), (v, v, v * 2), ACC)
        if extra and 'head' in extra: extra['head'](g, R, hc)
    head_block(R, hc, hsize, eye=(eye[0], hc[1] + eye[1]) if eye else (None, None), pivot=(0, by + bh * .3, bl * .3), extra=hx)
    ww, wl = wing
    def wb(g):
        for i in range(int(round(ww / v))):
            x = bw / 2 + i * v + v / 2; ll = wl * (1 - .45 * i / max(1, ww / v))
            g.box((x, by + bh * .15, -v * .5 - (wl - ll) * .5), (v, v, ll), BASE if i < ww / v * .6 else ACC)
        g.box((bw / 2 + ww * .4, by + bh * .15 + v * .6, -wl * .1), (ww * .7, v * .2, wl * .3), BASE, over=False)
    R.part('wing', 'body', (bw / 2, by + bh * .15, 0), 'wing', wb, mirror=True)
    if tail_:
        def tb(g):
            for i in range(tail_[0]): g.box((0 + (i - (tail_[0] - 1) / 2) * v, by - bh * .05 + i % 2 * v * .5, -bl / 2 - tail_[1] / 2), (v, v, tail_[1] - abs(i - (tail_[0] - 1) / 2) * v), ACC if i % 2 else BASE)
        R.part('tail', 'body', (0, by - bh * .05, -bl / 2 + v), 'tail', tb)
    if extra and 'parts' in extra: extra['parts'](R, by, hc)
    return R

# ---------------------------------------------------------------- the 24 beasts
def b1():  # EMBRIK: brick pup with a flame tuft
    def body(g, R, by):
        v = R.v; g.paint(lambda p, sl: BELLY if sl == BASE and (round(p[1] / v) % 3 == 0 or (round(p[2] / v) + (round(p[1] / v) // 3) * 2) % 4 == 0) and abs(p[0]) > .1 else None)
    quad('b1', pal(0xc8542a, 0xe8b890, 0xffb030, glow=0xffa020), 1, (.34, .26, .46), .16, .1, (0, .02), (.34, .3, .3),
         snout=(.18, .12, .1), eye=(.1, .02), ears_=('tri', (.1, .14), .15), tail_=('flame', .3, .12), extra={'body': body})

def b2():  # SCORCHOUND: hound with a ring of flame around its neck
    def parts(R, by, hc):
        v = R.v
        def mane(g):
            for a in range(14):
                t = a / 14 * math.tau; r = .24
                g.box((math.cos(t) * r, by + .22 + math.sin(t) * r * .9, .2), (v * 2, v * 2, v * 2), GLOW if a % 2 else ACC)
            g.ell((0, by + .22, .17), (.18, .18, .05), ACC, over=False)
        R.part('mane', 'body', (0, by + .2, .18), 'fx', mane)
    quad('b2', pal(0xb8401e, 0xf0c090, 0xff7a1a, glow=0xffc040), 2, (.38, .3, .62), .28, .11, (.02, .02), (.3, .28, .3),
         snout=(.18, .12, .14), eye=(.09, .03), ears_=('tri', (.09, .14), .2), tail_=('flame', .34, .1), extra={'parts': parts})

def b3():  # PYRELORD: molten giant with glowing back seams and horns
    def body(g, R, by):
        v = R.v
        for z in (-.24, -.08, .08, .24): g.box((0, by + .2, z), (.08, .1, v * 2), GLOW)
        g.paint(lambda p, sl: DARK if sl == BASE and p[1] < by - .05 and abs(p[0]) > .2 else None)
    def head(g, R, hc):
        v = R.v
        for sg in (1, -1): g.cap((sg * .13, hc[1] + .1, hc[2] - .05), (sg * .24, hc[1] + .26, hc[2] - .15), v * .9, HORN, r1=v * .5)
    quad('b3', pal(0x5a2418, 0x8a4a30, 0xff5a10, glow=0xff8a20, horn=0x2a1a16), 3, (.56, .38, .74), .3, .16, (0, 0), (.34, .3, .32),
         snout=(.24, .14, .14), eye=(.1, .04), eslot=GLOW, tail_=('long', .4, .14, GLOW), extra={'body': body, 'head': head})

def b4():  # PUDDLOP: cube tadpole
    R = Rig('b4', pal(0x3d8ff0, 0xbfe6ff, 0x1a58b8), 1 / 12, 'blob')
    v = R.v
    def body(g):
        g.box((0, .25, 0), (.5, .42, .46), BASE); g.box((0, .08, .02), (.42, v, .38), BELLY, over=True)
        g.eyes(.12, .36, 2, DARK)
        g.box((0, .17, .235), (.16, v, v), DARK)
        g.paint(lambda p, sl: ACC if sl == BASE and p[1] > .42 and (round(p[0] / v) + round(p[2] / v)) % 3 == 0 else None)
    R.part('body', None, (0, .25, 0), 'body', body)
    def tl(g): g.box((0, .25, -.38), (v, .3, .32), ACC); g.box((0, .25, -.3), (v * 2, .14, .16), BASE)
    R.part('tail', 'body', (0, .25, -.23), 'tail', tl)
    def fl(g): g.box((.27, .06, .08), (v * 2, v, v * 2), BASE)
    R.part('leg', 'body', (.25, .1, .08), 'leg', fl, mirror=True)

def b5():  # BROOKETTE: sleek river otter with a paddle tail
    quad('b5', pal(0x2a7ad8, 0xd8f0ff, 0x8ac8ff), 2, (.3, .24, .66), .14, .1, (.04, .02), (.28, .24, .26),
         snout=(.16, .1, .1), eye=(.08, .03), ears_=('round', (.08, .07)), tail_=('flat', .42, .1))

def b6():  # TSUNAMAW: coral-shelled tide bear
    def body(g, R, by):
        v = R.v
        g.ell((0, by + .16, -.02), (.36, .22, .42), EXTRA, over=True)
        for (x, z) in ((.18, .1), (-.14, -.12), (.04, .22), (-.2, .16), (.16, -.24), (0, -.02)):
            g.cap((x, by + .3, z), (x * 1.2, by + .46 + abs(x) * .3, z * 1.1), v * 1.1, ACC)
    quad('b6', pal(0x1d5fb0, 0xbfe0ff, 0xff7a8a, extra=0x2a8a8a), 3, (.66, .4, .78), .26, .18, (-.04, .02), (.36, .32, .3),
         snout=(.22, .14, .12), eye=(.1, .04), ears_=('round', (.1, .1)), tail_=('stub', .12, .14), extra={'body': body})

def shellback(name, pal_, stage, size, top):
    def body(g, R, by):
        v = R.v; s = size
        g.ell((0, by + s * .12, 0), (s * .62, s * .42, s * .74), EXTRA, over=True)
        g.paint(lambda p, sl: ACC if sl == EXTRA and (round(p[0] / v) % 3 == 0 or round(p[2] / v) % 3 == 0) and p[1] > by + s * .1 else None)
        top(g, R, by + s * .5)
    return quad(name, pal_, stage, (size * 1.1, size * .5, size * 1.3), size * .28, size * .26, (-size * .14, size * .05), (size * .5, size * .44, size * .42),
                snout=(size * .3, size * .16, size * .1), eye=(size * .13, size * .05), tail_=('stub', size * .14, size * .14), extra={'body': body})

def b7():
    def top(g, R, y):
        v = R.v; g.box((0, y + .03, 0), (v, .1, v), 0)
        g.box((.05, y + .1, 0), (.1, v, .06), ACC); g.box((-.05, y + .14, 0), (.1, v, .06), ACC)
    shellback('b7', pal(0x6ab84a, 0xd8e8a0, 0x9ae860, extra=0x8a6a3a), 1, .42, top)

def b8():
    def top(g, R, y):
        g.ell((0, y + .06, 0), (.3, .16, .36), ACC); g.ell((.1, y + .14, .1), (.12, .1, .12), ACC)
        g.paint(lambda p, sl: GLOW if sl == ACC and p[1] > y + .14 and (round(p[0] * 40) + round(p[2] * 40)) % 7 == 0 else None)
    shellback('b8', pal(0x4a9a3a, 0xc8d890, 0x3a8a2a, glow=0xff8ab0, extra=0x7a5a32), 2, .56, top)

def b9():
    def top(g, R, y):
        v = R.v
        g.box((0, y + .2, 0), (v * 3, .36, v * 3), EXTRA)
        g.ell((0, y + .46, 0), (.38, .22, .38), ACC); g.ell((.12, y + .58, -.06), (.2, .14, .2), ACC)
        g.paint(lambda p, sl: GLOW if sl == ACC and (round(p[0] / v) * 7 + round(p[1] / v) * 3 + round(p[2] / v) * 5) % 11 == 0 else None)
    shellback('b9', pal(0x3a7a32, 0xb8c880, 0x2f8a2a, glow=0xffe070, extra=0x6a4a2a), 3, .64, top)

def b10():  # ZAPPIP: round critter with glowing antenna bulbs
    R = Rig('b10', pal(0xffd23a, 0xfff2b0, 0x2a2a2a, glow=0xfff27a), 1 / 12, 'blob')
    v = R.v
    def body(g):
        g.ell((0, .26, 0), (.24, .22, .24), BASE); g.ell((0, .2, .12), (.15, .12, .14), BELLY, over=True)
        g.eyes(.08, .32, 1, DARK); g.box((.13, .24, .2), (v, v, v), GLOW)
        g.box((-.13, .24, .2), (v, v, v), GLOW)
    R.part('body', None, (0, .26, 0), 'body', body)
    def ant(g): g.cap((.1, .46, 0), (.17, .62, 0), v * .45, ACC); g.box((.18, .66, 0), (v * 1.2, v * 1.2, v * 1.2), GLOW)
    R.part('ear', 'body', (.1, .46, 0), 'ear', ant, mirror=True)
    def lg(g): g.box((.1, .03, .02), (v * 2, v * 1, v * 2), ACC)
    R.part('leg', 'body', (.1, .06, .02), 'leg', lg, mirror=True)
    tail(R, 'zig', (0, .26, -.2), .24, .06)

def b11():
    quad('b11', pal(0xf0b020, 0xfff4c8, 0x3a2a1a, glow=0xfff27a), 2, (.28, .24, .56), .22, .08, (.04, .03), (.26, .24, .26),
         snout=(.12, .08, .12), eye=(.07, .03), ears_=('tri', (.1, .18), .2), tail_=('zig', .4, .08, GLOW))

def b12():  # THUNDRAKE: lightning drake with spine plates and wings
    def body(g, R, by):
        v = R.v
        for i, z in enumerate((-.24, -.08, .08, .24)): g.box((0, by + .2 + v * (i % 2), z), (v, v * 3, v * 2), GLOW)
    def parts(R, by, hc):
        v = R.v
        def wb(g):
            for i in range(6):
                x = .2 + i * v; g.box((x, by + .2 + i * v * .6, -.02 - i * v * .5), (v, v, .4 - i * .04), ACC if i % 2 else 0)
        R.part('wing', 'body', (.2, by + .2, 0), 'wing', wb, mirror=True)
    quad('b12', pal(0x2a3a6a, 0xffe070, 0x4a6ab8, glow=0xfff070), 3, (.42, .34, .72), .3, .13, (.02, .03), (.3, .26, .32),
         snout=(.2, .12, .16), eye=(.09, .03), eslot=GLOW, ears_=('tri', (.06, .16), .4), tail_=('zig', .5, .1, GLOW), extra={'body': body, 'parts': parts})

def b13():  # PEBBLET: mossy stone with stubby legs
    R = Rig('b13', pal(0x8a8478, 0xa8a090, 0x5aa84a, horn=0x6a645a), 1 / 12, 'blob')
    v = R.v
    def body(g):
        g.ell((0, .27, 0), (.3, .24, .28), BASE)
        g.paint(lambda p, sl: ACC if p[1] > .4 and (round(p[0] / v) * 3 + round(p[2] / v)) % 4 != 0 else HORN if (round(p[0] / v) + round(p[1] / v) * 2) % 5 == 0 else None)
        g.eyes(.1, .3, 1, DARK); g.box((0, .2, .27), (.1, v, v), DARK)
    R.part('body', None, (0, .27, 0), 'body', body)
    def lg(g): g.box((.16, .04, .03), (v * 2, v * 2, v * 3), HORN)
    R.part('leg', 'body', (.16, .08, 0), 'leg', lg, mirror=True)

def b14():  # BOULDRUM: rock golem with drum fists
    def body(g, R, by):
        v = R.v; g.paint(lambda p, sl: HORN if sl == BASE and (round(p[0] / v) * 2 + round(p[1] / v)) % 5 == 0 else None)
        g.box((0, by + .17, -.04), (.3, v * 2, .2), ACC)
    biped('b14', pal(0x8a6a48, 0xb89a70, 0x5aa84a, horn=0x6a5038), 2, (.5, .42, .34), .22, .14, (-.06, .04), (.3, .26, .26), (.16, .44),
          eye=(.08, .02), extra={'body': body}, fist=HORN)

def b15():  # MONOLITH: walking pillar with a crystal heart
    def body(g, R, by):
        v = R.v; g.box((0, by + .04, .2), (.14, .18, v * 2), GLOW); g.box((0, by + .04, .21), (v, v * 2, v * 2.2), WHITE)
        g.paint(lambda p, sl: HORN if sl == BASE and round(p[1] / v) % 4 == 0 else None)
    def head(g, R, hc):
        v = R.v; g.box((0, hc[1] + .17, hc[2]), (.14, .1, .14), GLOW)
    biped('b15', pal(0x6a6a78, 0x8a8a98, 0x8af0ff, glow=0x8af0ff, horn=0x4a4a58), 3, (.46, .66, .34), .26, .16, (-.02, 0), (.28, .3, .28), (.15, .5),
          eye=(.07, .02), eslot=GLOW, extra={'body': body, 'head': head}, fist=HORN)

def b16():  # FROSTBUN: snow cube bunny with ice ears
    R = Rig('b16', pal(0xf4f8ff, 0xd8e8f8, 0x8be6ff, horn=0x8be6ff, white=0xffffff), 1 / 12, 'hop')
    v = R.v
    def body(g):
        g.box((0, .24, 0), (.4, .36, .42), BASE); g.box((0, .18, .2), (.24, .2, v), BELLY, over=True)
        g.eyes(.1, .32, 1, DARK)
        g.box((0, .25, .215), (v, v, v), ACC)
    R.part('body', None, (0, .24, 0), 'body', body)
    ears(R, 'ice', (.09, .42, -.04), (.1, .26), parent='body', tilt=.1)
    def lg(g): g.box((.12, .03, .1), (v * 2, v, v * 3), BELLY)
    R.part('leg', 'body', (.12, .06, .08), 'leg', lg, mirror=True)
    tail(R, 'puff', (0, .22, -.2), .12, .08, slot=WHITE)

def b17():  # GLACIARA: frost stag with crystal antlers
    def parts(R, by, hc):
        v = R.v
        def ant(g):
            x0, y0, z0 = .08, hc[1] + .14, hc[2] - .04
            g.cap((x0, y0, z0), (x0 + .14, y0 + .28, z0 - .06), v * .7, HORN)
            g.cap((x0 + .07, y0 + .14, z0 - .03), (x0 + .2, y0 + .2, z0 + .06), v * .6, HORN)
            g.cap((x0 + .12, y0 + .24, z0 - .05), (x0 + .24, y0 + .4, z0 - .02), v * .6, WHITE)
        R.part('antler', 'head', (.08, hc[1] + .14, hc[2] - .04), 'crest', ant, mirror=True)
    quad('b17', pal(0xc8e8f8, 0xffffff, 0x6ab8e0, horn=0x8be6ff), 3, (.34, .3, .6), .46, .09, (.08, .04), (.24, .24, .26),
         snout=(.14, .1, .12), eye=(.07, .03), ears_=('tri', (.07, .1), .9), tail_=('puff', .1, .07), extra={'parts': parts})

def b18():
    bird('b18', pal(0xd8e8ff, 0xffffff, 0x8aa8e0, horn=0xffb040), 1, (.44, .42, .44), .08, (-.06, .02), (.3, .26, .26), (.16, .22),
         eye=(.08, .02), tail_=(3, .12))

def b19():
    bird('b19', pal(0x9ab8e8, 0xf0f4ff, 0x3a5aa8, horn=0xffc040), 2, (.38, .4, .56), .16, (.04, .04), (.24, .22, .26), (.3, .34),
         eye=(.07, .02), crest=(4,), tail_=(5, .26))

def b20():
    bird('b20', pal(0x6a7aa8, 0xe8eef8, 0x2a3a6a, horn=0xffb020), 3, (.44, .5, .7), .2, (.06, .06), (.26, .24, .3), (.46, .46),
         beak=(.1, .12), eye=(.07, .02), crest=(5,), tail_=(5, .36))

def b21():  # DUSKIT: shadow kitten with lantern eyes
    quad('b21', pal(0x3a2a5a, 0x5a4a7a, 0xa274ff, glow=0xffe060), 1, (.28, .22, .42), .14, .08, (.02, .02), (.3, .26, .26),
         eye=(.08, .03), eslot=GLOW, ears_=('tri', (.1, .14), .1), tail_=('long', .36, .08, ACC))

def b22():  # NOCTURROW: night panther with violet runes
    def body(g, R, by):
        v = R.v; g.paint(lambda p, sl: GLOW if sl == BASE and p[1] > by and (round(p[2] / v) % 4 == 0) and abs(p[0]) < v * 2 else None)
    quad('b22', pal(0x241838, 0x3a2a54, 0xa274ff, glow=0xb88aff), 2, (.32, .26, .7), .24, .09, (.04, .02), (.28, .22, .28),
         snout=(.14, .08, .1), eye=(.08, .03), eslot=GLOW, ears_=('tri', (.08, .1), .2), tail_=('long', .5, .08, GLOW), extra={'body': body})

def b23():  # SUNSCUTTLE: crab with a sunstone shell
    R = Rig('b23', pal(0xd8582a, 0xf0b080, 0xffd060, glow=0xffc040, horn=0xa83a1a), 1 / 14, 'crab')
    v = R.v
    def body(g):
        g.box((0, .22, 0), (.56, .2, .42), BASE); g.ell((0, .32, -.02), (.22, .12, .16), GLOW, over=True)
        g.box((0, .14, .06), (.4, v, .3), BELLY, over=True)
        g.box((.1, .38, .2), (v, .12, v), HORN); g.box((-.1, .38, .2), (v, .12, v), HORN)
        g.box((.1, .45, .2), (v * 2, v * 2, v * 2), 3); g.box((-.1, .45, .2), (v * 2, v * 2, v * 2), 3)
    R.part('body', None, (0, .22, 0), 'body', body)
    def claw(g): g.box((.34, .2, .26), (.14, .12, .16), BASE); g.box((.34, .24, .36), (.12, v, .08), HORN)
    R.part('arm', 'body', (.26, .2, .18), 'claw', claw, mirror=True)
    for i, z in enumerate((.08, -.06)):
        def lg(g, z=z): g.box((.32, .08, z), (.14, v, v), HORN); g.box((.38, .04, z), (v, .08, v), HORN)
        R.part('leg' + str(i), 'body', (.26, .14, z), 'legF' if i == 0 else 'legB', lg, mirror=True)

def b24():  # LUMOTH: lantern moth with glowing eye-spot wings and a lantern abdomen
    R = Rig('b24', pal(0x6a5040, 0xf4e8c8, 0xe89a3a, glow=0xfff0a0, horn=0x3a2a1a, extra=0xb86a2a), 1 / 14, 'moth', fly=1)
    v = R.v
    def body(g):
        g.ell((0, .5, .12), (.1, .1, .1), BELLY); g.cap((0, .48, .04), (0, .42, -.22), .08, BASE, r1=.06)
        g.ell((0, .4, -.24), (.07, .08, .08), GLOW)
        g.eyes(.05, .52, 1, DARK, shine=False)
        g.box((0, .6, .12), (.16, v, .12), BELLY)
    R.part('body', None, (0, .48, 0), 'body', body)
    def wing(g):
        g.ell((.28, .58, .08), (.22, v * .6, .18), ACC); g.ell((.22, .5, -.14), (.15, v * .6, .13), EXTRA)
        g.paint(lambda p, sl: GLOW if (p[0] - .3) ** 2 + (p[2] - .1) ** 2 < .0045 else DARK if (p[0] - .3) ** 2 + (p[2] - .1) ** 2 < .009 else BELLY if p[0] > .44 else None)
    R.part('wing', 'body', (.08, .54, 0), 'wing', wing, mirror=True)
    def ant(g): g.cap((.03, .58, .18), (.1, .74, .3), v * .45, HORN); g.box((.1, .75, .31), (v, v, v), BELLY)
    R.part('ear', 'body', (.03, .58, .18), 'ear', ant, mirror=True)

# ---------------------------------------------------------------- humans: one rig, optional accessories
# human slots: 0 skin, 1 shirt, 2 pants, 3 dark (eyes, belt), 4 glow (gems), 5 hair, 6 white, 7 hat/cape, 8 shoes, 9 pack/coat
SKIN, SHIRT, PANTS, HDARK, HGLOW, HAIR, HWHITE, HAT, SHOE, PACK = range(10)
def human():
    v = 1 / 16
    R = Rig('human', [0xe8b890, 0x3a6ab0, 0x2a2f3a, 0x1a1418, 0xffd860, 0x3a2a1a, 0xffffff, 0x2a8a7a, 0x2a1e18, 0x7a5a3a], v, 'human', ao=.16)
    hip = .9
    def torso(g):
        g.box((0, hip + .3, 0), (.44, .6, .25), SHIRT); g.box((0, hip + .03, 0), (.44 + .01, v, .26), HDARK, over=True)
        g.box((0, hip + .56, 0), (.2, v, .27), SKIN, over=True)
    R.part('body', None, (0, hip, 0), 'body', torso)
    def head(g):
        g.box((0, hip + .83, 0), (.42, .42, .4), SKIN)
        g.box((0, hip + 1.0, -.03), (.44, .14, .42), HAIR, over=True); g.box((0, hip + .88, -.19), (.44, .3, .06), HAIR, over=True)
        g.box((.1, hip + .82, .2), (v, v * 2, v), HDARK); g.box((-.1, hip + .82, .2), (v, v * 2, v), HDARK)
        g.box((.1 + v, hip + .82, .2), (v, v, v), HWHITE); g.box((-.1 - v, hip + .82, .2), (v, v, v), HWHITE)
        g.box((0, hip + .69, .205), (.1, v * .6, v), HDARK)
    R.part('head', 'body', (0, hip + .6, 0), 'head', head)
    def arm(g):
        g.box((.29, hip + .3, 0), (.14, .5, .16), SHIRT); g.box((.29, hip + .03, 0), (.14, .1, .16), SKIN)
    R.part('arm', 'body', (.29, hip + .52, 0), 'arm', arm, mirror=True)
    def leg(g):
        g.box((.11, hip / 2 + .05, 0), (.18, hip - .1, .2), PANTS); g.box((.11, .05, .02), (.18, .1, .24), SHOE)
    R.part('leg', 'body', (.11, hip, 0), 'leg', leg, mirror=True)
    # accessories (o = option name the game switches on)
    hp = (0, hip + .6, 0)
    def acc(nm, fn, parent='head', piv=None, role='acc', mirror=False):
        R.part(nm, parent, piv or (hp if parent == 'head' else (0, hip, 0)), role, fn, opt=nm, mirror=mirror)
    acc('cap', lambda g: (g.box((0, hip + 1.08, 0), (.54, .12, .52), HAT), g.box((0, hip + 1.03, .3), (.42, v, .14), HAT)))
    acc('wide', lambda g: (g.box((0, hip + 1.06, 0), (.8, v, .8), HAT), g.box((0, hip + 1.15, 0), (.54, .14, .52), HAT), g.box((0, hip + 1.1, 0), (.54, v, .52), HGLOW, over=True)))
    acc('beanie', lambda g: (g.box((0, hip + 1.08, 0), (.54, .16, .52), HAT), g.box((0, hip + 1.2, 0), (.12, v, .12), HWHITE)))
    acc('crown', lambda g: (g.box((0, hip + 1.1, 0), (.54, .08, .52), HAT), g.carve_box((0, hip + 1.1, 0), (.4, .2, .38)), [g.box((x, hip + 1.19, z), (v, .1, v), HAT) for x in (-.25, 0, .25) for z in (-.25, .25)],
                            g.box((0, hip + 1.1, .25), (v, v, v), HGLOW)))
    acc('hood', lambda g: (g.box((0, hip + .9, -.02), (.56, .54, .54), HAT), g.carve_box((0, hip + .82, .25), (.4, .4, .14)), g.carve_box((0, hip + .85, 0), (.44, .5, .44))))
    acc('band', lambda g: (g.box((0, hip + 1.0, 0), (.54, v, .52), HAT), g.carve_box((0, hip + 1.0, 0), (.42, .1, .4)), g.box((0, hip + 1.0, -.29), (v, v * 2, v), HAT)))
    acc('long', lambda g: g.box((0, hip + .74, -.25), (.42, .5, v), HAIR))
    acc('beard', lambda g: (g.box((0, hip + .68, .25), (.38, .14, v), HAIR), g.box((0, hip + .58, .25), (.24, .1, v), HAIR)))
    acc('glasses', lambda g: (g.box((.12, hip + .83, .25), (.14, .1, v), HDARK), g.box((-.12, hip + .83, .25), (.14, .1, v), HDARK), g.box((0, hip + .85, .25), (v, v, v), HDARK)))
    acc('pack', lambda g: (g.box((0, hip + .3, -.25), (.36, .42, .12), PACK), g.box((0, hip + .5, -.25), (.38, .08, .14), HAT, over=True)), parent='body')
    acc('cape', lambda g: (g.box((0, hip + .14, -.19), (.5, .84, v), HAT), g.box((.22, hip + .52, -.19), (v, v, v), HGLOW), g.box((-.22, hip + .52, -.19), (v, v, v), HGLOW)), parent='body', role='cape', piv=(0, hip + .56, -.19))
    acc('coat', lambda g: (g.box((0, hip + .26, 0), (.56, .6, .37), PACK), g.carve_box((0, hip + .32, .19), (.12, .5, .06)), g.carve_box((0, hip + .27, 0), (.44, .7, .25)),
                           g.box((0, hip - .14, -.02), (.56, .3, .3), PACK), g.carve_box((0, hip - .14, 0), (.44, .4, .2))), parent='body')
    acc('sleeve', lambda g: (g.box((.31, hip + .32, 0), (.2, .44, .28), PACK), g.carve_box((.29, hip + .32, 0), (.14, .5, .16))), parent='arm', piv=(.29, hip + .52, 0), mirror=True)

# ---------------------------------------------------------------- props: capture cubes and badges
def props():
    def cube(nm, top, band, gem, shape='cube'):
        v = 1 / 20
        R = Rig(nm, [top, band, band, 0x1a1a22, gem, 0x8a8a98, 0xffffff, top], v, 'prop', ao=.08)
        def b(g):
            if shape == 'prism':
                g.box((0, .15, 0), (.3, .3, .3), 0); g.box((0, .075, 0), (.3, .15, .3), 1)
                for sx in (-1, 1):
                    for sy in (-1, 1):
                        for sz in (-1, 1): g.carve_box((sx * .125, .15 + sy * .125, sz * .125), (v * 1.1, v * 1.1, v * 1.1))
                g.box((0, .15, 0), (.32, v, .32), 4, over=True); g.box((0, .15, .16), (v * 2, v * 2, v), 6)
                g.paint(lambda p, sl: 4 if sl == 0 and p[1] > .26 and abs(p[0]) < .06 and abs(p[2]) < .06 else None)
            else:
                g.box((0, .15, 0), (.3, .3, .3), 0); g.box((0, .075, 0), (.3, .15, .3), 1)
                g.box((0, .15, 0), (.31, v, .31), 4, over=True); g.box((0, .15, .155), (v * 2, v * 2, v), 6)
                if shape == 'great': [g.box((x, .26, z), (v, v, v), 2) for x in (-.1, .1) for z in (-.1, .1)]
        R.part('body', None, (0, .15, 0), 'body', b)
    cube('cube', 0x22b8ac, 0x2a3040, 0xbffcff)
    cube('great', 0x7a4ad8, 0xffd23a, 0xfff2a0, 'great')
    cube('prism', 0xff4dc8, 0x2a1a3a, 0x8af0ff, 'prism')
    def badge(nm, col, gem, shape):
        v = 1 / 24
        R = Rig(nm, [col, 0xf0d070, 0xffffff, 0x2a2018, gem, 0xb89040, 0xffffff, col], v, 'prop', ao=.06)
        def b(g):
            if shape == 'leaf':
                g.ell((0, .2, 0), (.12, .18, .03), 0); g.box((0, .2, .02), (v, .3, v), 1)
            elif shape == 'flame':
                g.ell((0, .16, 0), (.14, .14, .03), 0); g.ell((0, .3, 0), (.07, .1, .03), 4)
            elif shape == 'snow':
                for a in range(3): g.cap((-.15 * math.cos(a * math.pi / 3), .2 - .15 * math.sin(a * math.pi / 3), 0), (.15 * math.cos(a * math.pi / 3), .2 + .15 * math.sin(a * math.pi / 3), 0), v * .8, 0)
            else:
                g.box((0, .18, 0), (.3, .2, .04), 1); [g.box((x, .32, 0), (v * 1.5, .1, .04), 1) for x in (-.12, 0, .12)]
            g.box((0, .2, .03), (v * 2, v * 2, v), 4)
        R.part('body', None, (0, .2, 0), 'body', b)
    badge('badge_verdant', 0x58c94a, 0xd8ff8a, 'leaf'); badge('badge_kiln', 0xff6a2a, 0xffe070, 'flame')
    badge('badge_rime', 0x8be6ff, 0xffffff, 'snow'); badge('badge_crown', 0xffd23a, 0xff4dc8, 'crown')

BUILDERS = [b1, b2, b3, b4, b5, b6, b7, b8, b9, b10, b11, b12, b13, b14, b15, b16, b17, b18, b19, b20, b21, b22, b23, b24, human, props]

def main():
    t0 = time.time()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for f in BUILDERS:
        if ONLY and f.__name__ not in ONLY: continue
        f()
    obs = list(PARTS.values())
    print('built', len(RIGS), 'rigs', len(obs), 'parts in', round(time.time() - t0, 1), 's')
    for o in obs: o.hide_render = True
    samples = int(os.environ.get('BB_AO', 16))
    for name, o in PARTS.items():
        o.hide_render = False; bake(o, SLOTS.get(name, .18), samples); o.hide_render = True
    print('baked in', round(time.time() - t0, 1), 's')
    geo = {}; tris = 0
    for name, o in PARTS.items():
        geo[name] = pack(o); tris += len(geo[name]['i']) * 3 // 4 // 6
    rigs = {k: r.out() for k, r in RIGS.items()}
    js = ('// Generated by tools/blender/beastblockkit.py in Blender ' + bpy.app.version_string + '. Do not edit by hand.\n'
          '// BLOCK BEASTS creatures (b1..b24), the shared trainer rig (human, with optional hats, hair, coats, capes and packs),\n'
          '// capture cubes and badges, as chunky voxel parts with pivots at their joints: quantised positions (p), baked ambient\n'
          '// occlusion (a), palette slot per vertex (s), triangles (i). BB_RIGS: node tree (geometry, parent, joint offset, role,\n'
          '// mirrored copies, option), palette, height (h), radius (r), voxel size (v), body plan (k). Axes: x left, y up, z forward.\n'
          'export const BB_GEO=' + json.dumps(geo, separators=(',', ':')) + ';\n'
          'export const BB_RIGS=' + json.dumps(rigs, separators=(',', ':')) + ';\n')
    out = os.path.join(K.ROOT, 'js', 'chars3d', 'blockbeasts.js') if not ONLY else '/tmp/claude-0/s47/monsters/blockbeasts_only.js'
    with open(out, 'w') as f: f.write(js)
    print(out, len(js) // 1024, 'KB', round(time.time() - t0, 1), 's')

if __name__ == '__main__':
    main()
