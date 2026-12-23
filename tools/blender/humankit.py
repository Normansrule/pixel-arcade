"""Realistic skinned humans for the 3D worlds, built from the MakeHuman base mesh.

Source data: the MakeHuman / MPFB2 asset set (base mesh, morph targets and the
"game engine" rig weights). Those assets are released under CC0 1.0 (see
LICENSE.md and LICENSE.ASSETS.md in the MPFB2 repository), so the meshes made
here can ship with the arcade. No MPFB2 program code is used: this script reads
the plain data files itself.

  MPFB_DATA=/path/to/mpfb2-master/src/mpfb/data python3 tools/blender/humankit.py

Writes js/chars3d/human.js. Needs `pip install bpy` (Blender as a module).

What it does
  1. Loads base.obj and blends the macro targets into two adult bodies
     (an athletic man and an athletic woman, mixed ethnicity).
  2. Builds a 19-bone skeleton from the joint helper cubes and folds the
     52-bone game rig weights onto it (fingers into the hand, toes into the foot).
  3. Lowers the arms from MakeHuman's A pose to hang at the sides, so the rest
     pose matches the segment rigs the games already animate.
  4. Makes a full-detail body and a light one (decimated, head kept fine),
     bakes ambient occlusion into vertex colours and writes everything packed.
"""
import bpy, bmesh, math, os, sys, gzip, json, base64, struct
from mathutils import Vector, Matrix, Quaternion

D = os.environ.get('MPFB_DATA', '/tmp/claude-0/refz/mpfb2-master/src/mpfb/data')
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'js', 'chars3d', 'human.js')
QUICK = os.environ.get('QUICK') == '1'

# ---------------------------------------------------------------- data files
def load_obj():
    V, F = [], []
    for ln in open(os.path.join(D, '3dobjs', 'base.obj')):
        if ln.startswith('v '):
            x, y, z = map(float, ln.split()[1:4]); V.append([x, y, z])
        elif ln.startswith('f '):
            F.append([int(t.split('/')[0]) - 1 for t in ln.split()[1:]])
    return V, F

GROUPS = json.load(open(os.path.join(D, 'mesh_metadata', 'basemesh_vertex_groups.json')))
def group(name):
    out = []
    for a, b in GROUPS[name]:
        out.extend(range(a, b + 1))
    return out

def apply_target(V, path, w):
    if w == 0: return
    raw = gzip.open(os.path.join(D, 'targets', path)).read().decode()
    for ln in raw.splitlines():
        p = ln.split()
        if len(p) != 4 or p[0].startswith('#'): continue
        i = int(p[0]); V[i][0] += w * float(p[1]); V[i][1] += w * float(p[2]); V[i][2] += w * float(p[3])

BODIES = {
    # name: (gender, race mix, muscle 0..1 above average, weight -1..1, proportions)
    'm': ('male', {'caucasian': .45, 'african': .3, 'asian': .25}, .3, -.1),
    'f': ('female', {'caucasian': .45, 'african': .25, 'asian': .3}, .35, -.2),
}

def build_body(key):
    g, races, mus, wt = BODIES[key]
    V, F = load_obj()
    for r, w in races.items():
        apply_target(V, 'macrodetails/%s-%s-young.target.gz' % (r, g), w)
    # muscle and weight are blended from the universal young targets
    apply_target(V, 'macrodetails/universal-%s-young-maxmuscle-averageweight.target.gz' % g, mus)
    if wt < 0: apply_target(V, 'macrodetails/universal-%s-young-averagemuscle-minweight.target.gz' % g, -wt)
    apply_target(V, 'macrodetails/proportions/%s-young-averagemuscle-averageweight-idealproportions.target.gz' % g, .8)
    return V, F

# OBJ is Y-up in decimetres; Blender works Z-up in metres
def to_b(v): return Vector((v[0] * .1, -v[2] * .1, v[1] * .1))

# ---------------------------------------------------------------- skeleton
BONES = [  # name, parent, head cube, tail cube, merged game-rig bones
    ('hips', None, 'joint-pelvis', 'joint-spine-3', ['Root', 'pelvis']),
    ('spine', 'hips', 'joint-spine-3', 'joint-spine-1', ['spine_01', 'spine_02']),
    ('chest', 'spine', 'joint-spine-1', 'joint-neck', ['spine_03']),
    ('neck', 'chest', 'joint-neck', 'joint-head', ['neck_01']),
    ('head', 'neck', 'joint-head', 'joint-head-2', ['head']),
]
for s, m in (('L', 'l'), ('R', 'r')):
    BONES += [
        ('sh' + s, 'chest', 'joint-%s-clavicle' % m, 'joint-%s-shoulder' % m, ['clavicle_' + m]),
        ('arm' + s, 'sh' + s, 'joint-%s-shoulder' % m, 'joint-%s-elbow' % m, ['upperarm_' + m]),
        ('fore' + s, 'arm' + s, 'joint-%s-elbow' % m, 'joint-%s-hand' % m, ['lowerarm_' + m]),
        ('hand' + s, 'fore' + s, 'joint-%s-hand' % m, 'joint-%s-hand-3' % m,
         ['hand_' + m] + ['%s_0%d_%s' % (f, k, m) for f in ('thumb', 'index', 'middle', 'ring', 'pinky') for k in (1, 2, 3)]),
        ('leg' + s, 'hips', 'joint-%s-upper-leg' % m, 'joint-%s-knee' % m, ['thigh_' + m]),
        ('knee' + s, 'leg' + s, 'joint-%s-knee' % m, 'joint-%s-ankle' % m, ['calf_' + m]),
        ('foot' + s, 'knee' + s, 'joint-%s-ankle' % m, 'joint-%s-foot-1' % m, ['foot_' + m, 'ball_' + m]),
    ]
BI = {b[0]: i for i, b in enumerate(BONES)}

def cube(V, name):
    ids = group(name)
    return sum((to_b(V[i]) for i in ids), Vector()) / len(ids)

def weights(nv):
    W = json.load(open(os.path.join(D, 'rigs', 'standard', 'weights.game_engine.json')))['weights']
    per = [dict() for _ in range(nv)]
    for bi, b in enumerate(BONES):
        for src in b[4]:
            for vi, w in W.get(src, []):
                if vi < nv:
                    per[vi][bi] = per[vi].get(bi, 0) + w
    out = []
    for d in per:
        top = sorted(d.items(), key=lambda kv: -kv[1])[:4]
        s = sum(w for _, w in top) or 1
        out.append([(b, w / s) for b, w in top] or [(BI['hips'], 1.0)])
    return out

# ---------------------------------------------------------------- arms down (linear blend skinning)
def chain(name):
    out = {BI[name]}
    changed = True
    while changed:
        changed = False
        for i, b in enumerate(BONES):
            if b[1] is not None and BI[b[1]] in out and i not in out:
                out.add(i); changed = True
    return out

def lower_arms(P, W, J, extra):
    """Rotate each arm chain about its shoulder so the arm hangs 9 degrees off vertical."""
    for s, sx in (('L', 1), ('R', -1)):
        sh = J['arm' + s][0]
        hand = J['hand' + s][0]
        cur = (hand - sh).normalized()
        tgt = Vector((sx * math.sin(math.radians(9)), .06, -1)).normalized()
        q = cur.rotation_difference(tgt)
        M = Matrix.Translation(sh) @ q.to_matrix().to_4x4() @ Matrix.Translation(-sh)
        moved = chain('arm' + s)
        for i, p in enumerate(P):
            k = sum(w for b, w in W[i] if b in moved)
            if k > 0:
                P[i] = p.lerp(M @ p, k)
        for pts in extra:
            for i, (p, wl) in enumerate(pts):
                k = sum(w for b, w in wl if b in moved)
                if k > 0: pts[i] = (p.lerp(M @ p, k), wl)
        for n in moved:
            h, t = J[BONES[n][0]]
            J[BONES[n][0]] = (M @ h, M @ t)

# ---------------------------------------------------------------- regions for clothing paint
REG = {'skin': 0, 'torso': 1, 'upper': 2, 'fore': 3, 'hips': 4, 'thigh': 5, 'shin': 6, 'foot': 7, 'hand': 8, 'head': 9, 'neck': 10}
def region(wl):
    b = BONES[max(wl, key=lambda x: x[1])[0]][0]
    if b in ('spine', 'chest') or b.startswith('sh'): return REG['torso']
    if b == 'hips': return REG['hips']
    if b.startswith('arm'): return REG['upper']
    if b.startswith('fore'): return REG['fore']
    if b.startswith('hand'): return REG['hand']
    if b.startswith('leg'): return REG['thigh']
    if b.startswith('knee'): return REG['shin']
    if b.startswith('foot'): return REG['foot']
    if b == 'neck': return REG['neck']
    return REG['head']

# ---------------------------------------------------------------- blender helpers
def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def make_obj(name, P, faces, W):
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(p) for p in P], [], faces)
    me.update()
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    for p in me.polygons: p.use_smooth = True
    vg = [ob.vertex_groups.new(name=b[0]) for b in BONES]
    for i, wl in enumerate(W):
        for b, w in wl:
            vg[b].add([i], w, 'REPLACE')
    keep = ob.vertex_groups.new(name='keep')  # head and hands stay detailed when decimating
    for i, wl in enumerate(W):
        b = BONES[max(wl, key=lambda x: x[1])[0]][0]
        keep.add([i], 1.0 if b in ('head', 'neck', 'handL', 'handR') else 0.0, 'REPLACE')
    return ob

def decimate(ob, ratio, keep=True):
    m = ob.modifiers.new('dec', 'DECIMATE')
    m.decimate_type = 'COLLAPSE'; m.ratio = ratio; m.use_collapse_triangulate = True
    if keep:
        m.vertex_group = 'keep'; m.invert_vertex_group = True; m.vertex_group_factor = 3
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.modifier_apply(modifier='dec')

def bake_ao(obs, samples):
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = samples
    if not sc.world: sc.world = bpy.data.worlds.new('w')
    sc.world.light_settings.distance = .25
    for ob in obs:
        me = ob.data
        me.color_attributes.new('ao', 'FLOAT_COLOR', 'POINT')
        me.color_attributes.active_color = me.color_attributes['ao']
        if not me.materials: me.materials.append(bpy.data.materials.new('m_' + ob.name))
        bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True)
        bpy.context.view_layer.objects.active = ob
        bpy.ops.object.bake(type='AO', target='VERTEX_COLORS')

def b64(fmt, arr):
    return base64.b64encode(struct.pack('<%d%s' % (len(arr), fmt), *arr)).decode()

def pack(ob, regions=True):
    me = ob.data
    me.calc_loop_triangles()
    nv = len(me.vertices)
    P3 = [(v.co.x, v.co.z, -v.co.y) for v in me.vertices]
    ao = [c.color[0] for c in me.color_attributes['ao'].data] if 'ao' in me.color_attributes else [1] * nv
    names = [g.name for g in ob.vertex_groups]
    SI, SW, RG = [], [], []
    for v in me.vertices:
        wl = [(BI[names[g.group]], g.weight) for g in v.groups if names[g.group] in BI and g.weight > .002]
        wl = sorted(wl, key=lambda x: -x[1])[:4] or [(0, 1.0)]
        s = sum(w for _, w in wl)
        q = [int(round(w / s * 255)) for _, w in wl]
        q[0] += 255 - sum(q)
        while len(wl) < 4: wl.append((0, 0)); q.append(0)
        SI += [b for b, _ in wl]; SW += q
        RG.append(region([(b, w) for b, w in wl if w > 0]))
    lo = [min(p[i] for p in P3) for i in range(3)]
    hi = [max(p[i] for p in P3) for i in range(3)]
    q = [int(round((p[i] - lo[i]) / max(1e-6, hi[i] - lo[i]) * 65535)) - 32768 for p in P3 for i in range(3)]
    I = [i for t in me.loop_triangles for i in t.vertices]
    out = {'n': nv, 'lo': [round(v, 5) for v in lo], 'hi': [round(v, 5) for v in hi], 'p': b64('h', q),
           'a': b64('B', [max(0, min(255, int(a * 255))) for a in ao]), 'i': b64('H' if nv < 65536 else 'I', I),
           'si': b64('B', SI), 'sw': b64('B', SW)}
    if regions: out['r'] = b64('B', RG)
    return out

# ---------------------------------------------------------------- main
def build(key):
    V, F = build_body(key)
    body = group('body')
    nb = len(body)  # body vertices are 0..13379
    P = [to_b(V[i]) for i in range(nb)]
    W = weights(nb)
    J = {b[0]: (cube(V, b[2]), cube(V, b[3])) for b in BONES}
    # helpers kept as separate pieces: eyes, eyelashes and the hair cap
    allW = weights(len(V))
    def piece(gname):
        ids = group(gname)
        return ids, [(to_b(V[i]), allW[i]) for i in ids]
    pieces = {k: piece(g) for k, g in (('eyeL', 'helper-l-eye'), ('eyeR', 'helper-r-eye'), ('hair', 'helper-hair'),
                                         ('lashL', 'helper-l-eyelashes-2'), ('lashR', 'helper-r-eyelashes-2'))}
    # helpers have no game-rig weights: they follow the head
    for k in pieces:
        ids, pts = pieces[k]
        pieces[k] = (ids, [(p, [(BI['head'], 1.0)]) for p, _ in pts])
    lower_arms(P, W, J, [pieces[k][1] for k in pieces])
    # stand on the ground: lowest foot vertex at z = 0
    z0 = min(p.z for p in P)
    sh = Vector((0, 0, -z0))
    P = [p + sh for p in P]
    J = {k: (h + sh, t + sh) for k, (h, t) in J.items()}
    for k in pieces:
        ids, pts = pieces[k]
        pieces[k] = (ids, [(p + sh, w) for p, w in pts])
    bodyF = [f for f in F if all(i < nb for i in f)]
    clear()
    hiO = make_obj('hi_' + key, P, bodyF, W)
    loO = make_obj('lo_' + key, P, bodyF, W)
    decimate(loO, .22, keep=False)
    extra = {}
    for k, (ids, pts) in pieces.items():
        idx = {v: n for n, v in enumerate(ids)}
        fs = [[idx[i] for i in f] for f in F if all(i in idx for i in f)]
        extra[k] = make_obj('%s_%s' % (k, key), [p for p, _ in pts], fs, [w for _, w in pts])
    bake_ao([hiO, loO, extra['hair']], 8 if QUICK else 64)
    skel = []
    for b in BONES:
        h, t = J[b[0]]
        skel.append({'n': b[0], 'p': BI[b[1]] if b[1] else -1, 'h': [round(h.x, 4), round(h.z, 4), round(-h.y, 4)],
                     't': [round(t.x, 4), round(t.z, 4), round(-t.y, 4)]})
    eyes = {}
    for s in ('L', 'R'):
        pts = [p for p, _ in pieces['eye' + s][1]]
        c = sum(pts, Vector()) / len(pts)
        r = sum((p - c).length for p in pts) / len(pts)
        eyes[s] = [round(c.x, 4), round(c.z, 4), round(-c.y, 4), round(r, 4)]
    res = {'bones': skel, 'eyes': eyes, 'hi': pack(hiO), 'lo': pack(loO),
           'hair': pack(extra['hair'], False), 'lashL': pack(extra['lashL'], False), 'lashR': pack(extra['lashR'], False),
           'height': round(max(p.z for p in P), 4)}
    print(key, 'hi', len(hiO.data.vertices), 'lo', len(loO.data.vertices), 'h', res['height'])
    return res

def main():
    data = {k: build(k) for k in BODIES}
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, 'w') as f:
        f.write('// Generated by tools/blender/humankit.py from the MakeHuman base mesh, targets and rig weights (CC0 1.0).\n')
        f.write('// Do not edit by hand.\nexport const REG=' + json.dumps(REG) + ';\nexport const HUMAN=' + json.dumps(data, separators=(',', ':')) + ';\n')
    print('wrote', OUT, os.path.getsize(OUT) // 1024, 'KB')

main()
