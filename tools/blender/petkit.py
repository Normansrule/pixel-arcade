# Pixel Arcade pet kit, built in Blender (bpy 5.x):  python3 tools/blender/petkit.py  -> js/chars3d/pets.js
# The original chibi pets of PET BRAWL (pets/): sixty-six critters over six tiers plus the nineteen foods of the market.
# Every pet is a set of rigid parts with the pivot at the joint: a bean body, a big round head on a neck pivot, ears,
# stubby legs, tails, wings, fins, claws, antennae, shells and crests. Organic masses are unions of ellipsoids and
# Skin-modifier chains fused by a voxel Remesh and relaxed by a Smooth modifier (wool, quills, scales and spikes are fused
# or added as hard pieces), decimated symmetrically, and their ambient occlusion baked in Cycles into vertex colours.
# Each vertex carries a palette slot (base, belly, accent, dark, glow, horn, blush, extra) so one draw call shows several
# colours; summons reuse a pet's geometry with their own palette. Big glossy chibi eyes are found by ray casting onto the
# sculpted head and exported as sockets; the game adds the eyeballs, lids and blinking.
# Authoring axes (three.js): x = the pet's left, y = up, z = forward (the pet looks down +z). Left limbs only: mirrored.
#   python3 tools/blender/petkit.py --render DIR    also renders a workbench contact sheet of every rig into DIR
#   python3 tools/blender/petkit.py --only a,b      builds only those rigs (quick look; writes PET_OUT or /tmp)
import bpy, bmesh, sys, os, math, json
from mathutils import Vector, Matrix, Euler
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import charkit as K

BASE, BELLY, ACC, DARK, GLOW, HORN, BLUSH, EXTRA = range(8)
PI = math.pi
RENDER = sys.argv[sys.argv.index('--render') + 1] if '--render' in sys.argv else None
ONLY = sys.argv[sys.argv.index('--only') + 1].split(',') if '--only' in sys.argv else None

def B(p): return Vector((p[0], -p[2], p[1]))          # authoring -> blender
def A(p): return Vector((p[0], p[2], -p[1]))          # blender -> authoring
def v3(r): return (r, r, r) if isinstance(r, (int, float)) else tuple(r)
def V(*a): return Vector(a)
def sm(a, b, x):
    t = max(0.0, min(1.0, (x - a) / (b - a))); return t * t * (3 - 2 * t)

# ---------------------------------------------------------------- primitives (authoring axes)
def mk(bm, name='p', c=(0, 0, 0), s=1, rot=None):
    s = v3(s)
    R = Euler(rot, 'XYZ').to_matrix() if rot else Matrix.Identity(3)
    for v in bm.verts:
        p = R @ Vector((v.co.x * s[0], v.co.y * s[1], v.co.z * s[2]))
        v.co = B((p.x + c[0], p.y + c[1], p.z + c[2]))
    if (s[0] * s[1] * s[2]) < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob)
    for p in me.polygons: p.use_smooth = True
    return ob

def fix_normals(ob):
    bm = bmesh.new(); bm.from_mesh(ob.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    if bm.calc_volume(signed=True) < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
    bm.to_mesh(ob.data); bm.free()

def sph(c, r, rot=None, seg=18, rings=10, fn=None):
    """an ellipsoid; fn(p) may reshape the unit sphere (authoring axes) before scaling."""
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=rings, radius=1)
    for v in bm.verts:
        p = Vector((v.co.x, v.co.z, v.co.y))
        v.co = Vector(fn(p)) if fn else p
    bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
    ob = mk(bm, 'sph', c, r, rot); fix_normals(ob); return ob

def cone(p0, d, r, l, seg=8):
    """a pointed cone (claw, spike, quill, beak) from p0 along direction d."""
    d = Vector(d).normalized(); p0 = Vector(p0)
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r * .06, depth=l)
    q = Vector((0, 0, 1)).rotation_difference(d).to_matrix()
    for v in bm.verts: v.co = q @ v.co + p0 + d * l * .5
    ob = mk(bm, 'cone'); fix_normals(ob); return ob

def cyl(p0, p1, r0, r1=None, seg=12):
    r1 = r0 if r1 is None else r1
    p0, p1 = Vector(p0), Vector(p1); d = p1 - p0; L = d.length
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r0, radius2=max(r1, 1e-4), depth=L)
    q = Vector((0, 0, 1)).rotation_difference(d.normalized()).to_matrix()
    for v in bm.verts: v.co = q @ v.co + (p0 + p1) / 2
    ob = mk(bm, 'cyl'); fix_normals(ob); return ob

def box(c, size, rot=None):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts: v.co = Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2]))
    return mk(bm, 'box', c, 1, rot)

def torus(c, R, r, rot=None, seg=24, rseg=8):
    bm = bmesh.new(); rings = []
    for i in range(seg):
        a = i / seg * 2 * PI; ring = []
        for k in range(rseg):
            b = k / rseg * 2 * PI
            ring.append(bm.verts.new(((R + r * math.cos(b)) * math.cos(a), r * math.sin(b), (R + r * math.cos(b)) * math.sin(a))))
        rings.append(ring)
    for i in range(seg):
        for k in range(rseg):
            bm.faces.new((rings[i][k], rings[i][(k + 1) % rseg], rings[(i + 1) % seg][(k + 1) % rseg], rings[(i + 1) % seg][k]))
    ob = mk(bm, 'tor', c, 1, rot); fix_normals(ob); return ob

def prism(c, r, h, n=6, rot=None):
    """an n-sided prism standing on y (honeycomb cells, crystals)."""
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=n, radius1=1, radius2=1, depth=1)
    for v in bm.verts: v.co = Vector((v.co.x, v.co.z, v.co.y))
    return mk(bm, 'prism', c, (r, h, r), rot)

def apply_mods(ob):
    bpy.context.view_layer.objects.active = ob
    for m in list(ob.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)

def skin(chains, sub=2):
    """chains: [(points, radii)] grown by the Skin modifier into smooth tubes."""
    Vv, E, Rr = [], [], []
    for ch in chains:
        pts, rad = ch[0], ch[1]
        s = len(Vv)
        Vv += [B(p) for p in pts]; E += [(s + i, s + i + 1) for i in range(len(pts) - 1)]
        Rr += [(r, r) if isinstance(r, (int, float)) else tuple(r)[:2] for r in rad]
    me = bpy.data.meshes.new('skin'); me.from_pydata(Vv, E, [])
    ob = bpy.data.objects.new('skin', me); bpy.context.scene.collection.objects.link(ob)
    sk = ob.modifiers.new('skin', 'SKIN'); sk.use_smooth_shade = True
    for i, r in enumerate(Rr):
        sv = me.skin_vertices[0].data[i]; sv.radius = r; sv.use_root = (i == 0)
    ss = ob.modifiers.new('sub', 'SUBSURF'); ss.levels = sub; ss.render_levels = sub
    apply_mods(ob); return ob

def tube(pts, rad, sub=2): return skin([(pts, rad)], sub)

def fin(outline, thick, sub=2, bend=None):
    """a thin membrane (wing, fin, leaf, feather, ear flap) from a 3D outline; bend(p) reshapes it before it is made solid."""
    me = bpy.data.meshes.new('fin'); me.from_pydata([B(p) for p in outline], [], [list(range(len(outline)))])
    ob = bpy.data.objects.new('fin', me); bpy.context.scene.collection.objects.link(ob)
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.triangulate(bm, faces=bm.faces[:])
    if sub: bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=sub + 1, use_grid_fill=True)
    if bend:
        for v in bm.verts: v.co = B(bend(A(v.co)))
    bm.to_mesh(me); bm.free()
    so = ob.modifiers.new('so', 'SOLIDIFY'); so.thickness = thick; so.offset = 0
    apply_mods(ob); fix_normals(ob)
    for p in me.polygons: p.use_smooth = True
    return ob

def tri_count(ob): return sum(len(p.vertices) - 2 for p in ob.data.polygons)

def dec(ob, tris, sym=True):
    n = tri_count(ob)
    if n > tris:
        m = ob.modifiers.new('dec', 'DECIMATE'); m.ratio = tris / n
        if sym: m.use_symmetry = True; m.symmetry_axis = 'X'
        apply_mods(ob)
    return ob

def joinall(obs):
    a = obs[0]
    for b in obs[1:]: K.join(a, b)
    return a

def fuse(obs, voxel=.013, smooth=4):
    """union pieces into one seamless skin: voxel remesh then relax."""
    a = joinall(list(obs))
    m = a.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = voxel; m.use_smooth_shade = True
    if smooth:
        s = a.modifiers.new('s', 'SMOOTH'); s.factor = .5; s.iterations = smooth
    apply_mods(a)
    for p in a.data.polygons: p.use_smooth = True
    return a

def deform(ob, fn):
    for v in ob.data.vertices: v.co = B(fn(A(v.co)))
    return ob

def moved(ob, d):
    return deform(ob, lambda p: p + Vector(d))

def mirror_x(ob):
    deform(ob, lambda p: Vector((-p.x, p.y, p.z)))
    bm = bmesh.new(); bm.from_mesh(ob.data); bmesh.ops.reverse_faces(bm, faces=bm.faces[:]); bm.to_mesh(ob.data); bm.free()
    return ob

# fur length (rig units, grown as shells in pets/rig.js) and iris colours. Mammals default to .02 and warm brown.
FUR = {'piglet': .006, 'hippo': 0, 'rhino': 0, 'pangolin': 0, 'dragon': 0, 'bat': .012, 'cow': .01, 'unicorn': .012, 'camel': .014,
       'moose': .016, 'mammoth': .038, 'yak': .04, 'sheep': .03, 'lamb': .03, 'bison': .032, 'polarbear': .03, 'panda': .028, 'sheepdog': .034,
       'capybara': .014, 'otter': .012, 'beaver': .016, 'leopard': .014, 'tiger': .016, 'lion': .02, 'hedgehog': .016, 'ram': .028,
       'skunk': .028, 'redpanda': .028, 'fox': .024, 'wolf': .026, 'kitten': .024, 'bunny': .026, 'squirrel': .024, 'mouse': .014,
       'meerkat': .014, 'badger': .02,
       'duckling': .016, 'owlet': .02, 'snowowl': .02, 'heron': .008, 'parrot': .008, 'toucan': .008, 'penguin': .01, 'gobbler': .012,
       'eagle': .012, 'phoenix': .01, 'bee': .014, 'monkey': .022, 'gorilla': .026}
IRIS = {'kitten': 0x7a9a3a, 'fox': 0xb8782a, 'wolf': 0x9a8a5a, 'leopard': 0xb89a3a, 'tiger': 0xc8902a, 'lion': 0xa8782a, 'owlet': 0xe8a020, 'snowowl': 0xe8b820,
        'eagle': 0xd8a838, 'husky': 0x6a9ac8, 'polarbear': 0x3a2418, 'panda': 0x2a1a14, 'dragon': 0xd8a020, 'unicorn': 0x7a5aa8, 'redpanda': 0x4a2a1a,
        'frog': 0xc8a030, 'gecko': 0xa88a30, 'chameleon': 0xb89a30, 'croc': 0xa8a030, 'python': 0xb8a030, 'axolotl': 0x2a1a1a}

PARTS = {}    # geometry name -> object
RIGS = {}     # rig name -> Rig
SHARED = {}   # cache key -> geometry name (legs, ears and feet shared between species)

def tag(ob, slot, fur=None):
    if 'fur' not in ob.data.attributes:
        fa = ob.data.attributes.new('fur', 'INT', 'POINT')
        for d in fa.data: d.value = 0
    if fur is not None:
        for i, d in enumerate(ob.data.attributes['fur'].data):
            d.value = (1 if fur(A(ob.data.vertices[i].co)) else 0) if callable(fur) else fur
    at = ob.data.attributes.new('slot', 'INT', 'POINT')
    for i, d in enumerate(at.data):
        d.value = slot(A(ob.data.vertices[i].co)) if callable(slot) else slot
    return ob

DETAIL = 2.2   # round 48: every older part keeps 2.2x its old triangle budget (smoother silhouettes, no facets)
def part(name, pieces, tris=400, sym=True):
    """pieces: [(slot, object)]; slot is a palette index or fn(p) -> index evaluated per vertex (authoring axes)."""
    if tris < 1000: tris = int(tris * DETAIL)
    for slot, ob in pieces:           # coarse primitives are subdivided first, so decimating keeps smooth curves
        if len(ob.data.polygons) < 700 and 'fur' not in ob.data.attributes:
            m = ob.modifiers.new('ss', 'SUBSURF'); m.levels = 1; apply_mods(ob)
    obs = [tag(ob, slot) for slot, ob in pieces]
    o = joinall(obs); o.name = name
    dec(o, tris, sym)
    PARTS[name] = o
    return name

def organic(name, pieces, slot, tris=400, voxel=.013, smooth=4, extra=(), sym=True, xt=150):
    """fuse pieces into one organic mass coloured by slot(p); extra [(slot, object)] are hard pieces kept separate
    (all decimated together to tris + at most xt more for the hard pieces)."""
    if tris < 1000: tris, voxel, smooth = int(tris * DETAIL), voxel * .8, smooth + 6
    o = fuse(pieces, voxel, smooth)
    dec(o, tris, sym)
    tag(o, lambda p: 0, fur=1); o.data.attributes.remove(o.data.attributes['slot'])
    return part(name, [(slot, o)] + list(extra), tris=tris + min(xt, sum(tri_count(e[1]) for e in extra)), sym=sym)

def shared(key, build):
    if key not in SHARED: SHARED[key] = build()
    return SHARED[key]

def pack(ob):
    me = ob.data; me.calc_loop_triangles()
    P = [A(v.co) for v in me.vertices]
    ao = [c.color[0] for c in me.color_attributes['ao'].data]
    sl = [d.value for d in me.attributes['slot'].data]
    fu = [d.value for d in me.attributes['fur'].data] if 'fur' in me.attributes else [0] * len(P)
    I = [i for t in me.loop_triangles for i in t.vertices]
    lo = [min(p[i] for p in P) for i in range(3)]; hi = [max(p[i] for p in P) for i in range(3)]
    q = [int(round((p[i] - lo[i]) / max(1e-6, hi[i] - lo[i]) * 65535)) - 32768 for p in P for i in range(3)]
    return {'n': len(P), 'lo': [round(v, 4) for v in lo], 'hi': [round(v, 4) for v in hi], 'p': K.b64('h', q),
            'a': K.b64('B', [max(0, min(255, int(a * 255))) for a in ao]), 's': K.b64('B', sl), 'f': K.b64('B', [255 if f else 0 for f in fu]), 'i': K.b64('H', I)}

# ---------------------------------------------------------------- rigs
class Rig:
    """nodes: id -> {geo, parent, at, role, mirror}; eyes cast onto a node's surface."""
    def __init__(s, name, pal, height, **kw):
        if 'fur' not in kw and name in FUR: kw['fur'] = FUR[name]
        if 'iris' not in kw and name in IRIS: kw['iris'] = IRIS[name]
        s.name = name; s.nodes = []; s.eyes = []; s.pal = pal; s.h = height; s.meta = kw
        RIGS[name] = s
    def node(s, id, geo, parent=None, at=(0, 0, 0), role='', mirror=False, rot=(0, 0, 0)):
        s.nodes.append({'id': id, 'g': geo, 'p': parent, 'at': [round(v, 4) for v in at], 'r': role,
                        'rot': [round(v, 4) for v in rot]})
        if mirror:
            s.nodes.append({'id': id + 'R', 'g': geo, 'p': parent, 'at': [round(-at[0], 4), round(at[1], 4), round(at[2], 4)],
                            'r': role, 'm': 1, 'rot': [round(rot[0], 4), round(-rot[1], 4), round(-rot[2], 4)]})
    def eye(s, node, center, yaw, pitch, r, twin=False):
        """cast from outside toward center along (yaw from +z toward +x, pitch up) and sit the eye in the surface."""
        ob = PARTS[next(n['g'] for n in s.nodes if n['id'] == node)]
        t = K.bvh_of(ob)
        for sgn in ((1,) if twin else (1, -1)):
            y, p = math.radians(yaw) * sgn, math.radians(pitch)
            d = Vector((math.sin(y) * math.cos(p), math.sin(p), math.cos(y) * math.cos(p)))
            c = Vector(center)
            hit = t.ray_cast(B(c + d * 3), B(-d) - B((0, 0, 0)))
            if hit[0] is None:
                print('eye miss', s.name, node); hp, hn = c + d * r, d
            else:
                hp, hn = A(hit[0]), A(hit[1]).normalized()
            n = (hn * .5 + d * .5).normalized()
            e = hp - n * r * .45
            s.eyes.append({'n': node, 'at': [round(v, 4) for v in e], 'd': [round(v, 4) for v in n], 'r': round(r, 4)})
            if twin: s.eyes.append(dict(s.eyes[-1], n=node + 'R'))
    def out(s):
        o = {'nodes': s.nodes, 'eyes': s.eyes, 'pal': s.pal, 'h': s.h}
        o.update(s.meta)
        return o

# ================================================================ shared limbs
def leg_geo(L, th, foot=BELLY, toes=0, hoof=False, hind=False):
    """a leg from the hip pivot down to the ground: a full upper leg tapering through the knee to a slim ankle, then a
    rounded paw with four toe pads (or a hoof). Hind legs bend back at the hock like a real animal's."""
    key = ('leg', round(L, 3), round(th, 3), foot, toes, hoof, hind)
    def build():
        name = 'leg%d' % len(SHARED)
        y0 = -L + th * .42
        if hind:
            pts = [(0, 0, 0), (0, -L * .34, th * .55), (0, -L * .62, -th * .55), (0, y0 + th * .25, -th * .05), (0, y0, th * .05)]
            rad = [th * 1.3, th * .95, th * .7, th * .62, th * .6]
        else:
            pts = [(0, 0, 0), (0, -L * .42, -th * .08), (0, -L * .75, th * .02), (0, y0, th * .12)]
            rad = [th * 1.15, th * .82, th * .64, th * .62]
        pieces = [tube(pts, rad, sub=2)]
        if hoof:
            pieces.append(cyl((0, -L + th * .5, th * .1), (0, -L + .004, th * .16), th * .66, th * .78, seg=14))
        else:
            pieces.append(sph((0, -L + th * .4, th * .32), (th * .86, th * .42, th * 1.02)))
            for dx in (-.45, -.15, .15, .45):
                pieces.append(sph((dx * th * 1.25, -L + th * .36, th * (1.0 - abs(dx) * .35)), (th * .3, th * .3, th * .32), seg=10, rings=6))
        ex = []
        if toes:
            ex = [(HORN, cone((dx * th * .55, -L + th * .3, th * 1.2), (0, -.4, 1), th * .22, th * .45, seg=6)) for dx in (-1, 0, 1)]
        slot = (lambda p: foot if p.y < -L + th * (1.0 if hoof else .85) else BASE)
        return organic(name, pieces, slot, tris=260, voxel=max(.004, th * .1), smooth=5, extra=ex)
    return shared(key, build)

def ear_geo(kind, er, inner=BLUSH, tip=None):
    """a left ear on its base pivot, pointing up (+y), facing forward (+z)."""
    key = ('ear', kind, round(er, 3), inner, tip)
    def build():
        name = 'ear%d' % len(SHARED)
        if kind == 'round':
            ob = sph((0, er * .72, 0), (er, er * .92, er * .38))
            sl = lambda p: inner if p.z > er * .1 and (Vector((p.x, p.y - er * .72, 0)).length < er * .62) else BASE
        elif kind == 'point':
            ob = sph((0, er * .8, 0), (er * .72, er * 1.0, er * .3), fn=lambda p: Vector((p.x * (1 - .85 * sm(-1, 1, p.y)), p.y, p.z * (1 - .5 * sm(-1, 1, p.y)))))
            sl = lambda p: (tip if tip is not None and p.y > er * 1.4 else inner if p.z > er * .08 and abs(p.x) < er * .42 * (1 - sm(0, er * 1.7, p.y)) + er * .05 else BASE)
        elif kind == 'long':
            ob = sph((0, er * 1.45, 0), (er * .46, er * 1.55, er * .2), fn=lambda p: Vector((p.x * (1 - .25 * sm(0, 1, p.y)), p.y, p.z)))
            sl = lambda p: (tip if tip is not None and p.y > er * 2.5 else inner if p.z > er * .06 and abs(p.x) < er * .26 and er * .3 < p.y < er * 2.7 else BASE)
        elif kind == 'flop':
            ob = sph((0, -er * .55, .0), (er * .58, er * 1.05, er * .24), fn=lambda p: Vector((p.x * (1 + .2 * sm(0, -1, p.y)), p.y, p.z)))
            sl = lambda p: tip if (tip is not None and p.y < -er * 1.1) else BASE
        elif kind == 'horn':      # little goat-ish ear sticking sideways
            ob = sph((er * .6, 0, 0), (er * .95, er * .38, er * .26))
            sl = lambda p: inner if p.z > er * .05 and p.x > er * .2 and abs(p.y) < er * .25 else BASE
        else:                     # tiny nub
            ob = sph((0, er * .4, 0), (er * .6, er * .55, er * .35))
            sl = lambda p: BASE
        tag(ob, lambda p: 0, fur=lambda p: (sl(p) if callable(sl) else sl) == BASE); ob.data.attributes.remove(ob.data.attributes['slot'])
        return part(name, [(sl, ob)], tris=320)
    return shared(key, build)

# ================================================================ chibi mammals
def tailgeo(name, kind, tl, slot=None, th=1.0):
    s = tl
    if kind == 'long':
        pcs = [tube([(0, 0, 0), (0, .05 * s, -.14 * s), (0, .16 * s, -.24 * s), (.02 * s, .28 * s, -.26 * s), (.04 * s, .34 * s, -.2 * s)],
                    [.04 * th, .032 * th, .026 * th, .02 * th, .014 * th])]
        sl = slot or BASE
    elif kind in ('fluffy', 'ringed'):
        pcs = [tube([(0, 0, 0), (0, .07 * s, -.13 * s), (0, .19 * s, -.22 * s), (0, .31 * s, -.2 * s), (0, .37 * s, -.12 * s)],
                    [.05 * th, .095 * th, .115 * th, .1 * th, .05 * th])]
        if kind == 'ringed':
            sl = slot or (lambda p: ACC if math.sin((p.y * 1.0 - p.z * .9) / s * 26) > .25 else BASE)
        else:
            sl = slot or (lambda p: BELLY if p.y > .3 * s else BASE)
    elif kind == 'bushy':
        pcs = [tube([(0, 0, 0), (0, .12 * s, -.12 * s), (0, .3 * s, -.14 * s), (0, .46 * s, -.06 * s), (0, .5 * s, .04 * s)],
                    [.06, .12, .15, .13, .07])]
        sl = slot or (lambda p: BELLY if p.z > -.02 * s and p.y > .44 * s else BASE)
    elif kind == 'flat':
        pcs = [tube([(0, 0, 0), (0, -.02 * s, -.08 * s)], [.05, .05]), sph((0, -.03 * s, -.2 * s), (.1 * s, .025 * s, .15 * s))]
        sl = slot or (lambda p: DARK if p.z < -.08 * s else BASE)
    elif kind == 'curl':
        pts = [(math.sin(a) * .045 * s, .02 * s + a * .012 * s + math.cos(a) * .03 * s, -.03 * s - a * .02 * s) for a in [i * .55 for i in range(12)]]
        pcs = [tube(pts, [.022 - i * .0012 for i in range(12)])]
        sl = slot or BASE
    elif kind == 'spiral':     # chameleon / seahorse curl
        pts = [(0, .02 * s + (.1 * s) * (1 - math.cos(a)) * (1 - a / 9), -(.13 * s) * math.sin(a) * (1 - a / 9) - a * .012 * s) for a in [i * .5 for i in range(14)]]
        pcs = [tube(pts, [max(.015, .065 - i * .0036) for i in range(14)])]
        sl = slot or (lambda p: BELLY if p.y < .03 * s else BASE)
    elif kind == 'lizard':
        pcs = [tube([(0, 0, 0), (0, -.03 * s, -.2 * s), (0, -.07 * s, -.4 * s), (.04 * s, -.09 * s, -.56 * s), (.08 * s, -.09 * s, -.64 * s)],
                    [.08 * th, .06 * th, .04 * th, .022 * th, .01 * th])]
        sl = slot or BASE
    elif kind == 'tuft':
        pcs = [tube([(0, 0, 0), (0, -.06 * s, -.12 * s), (0, -.16 * s, -.18 * s)], [.022, .018, .016]), sph((0, -.2 * s, -.2 * s), (.05, .07, .05))]
        sl = slot or (lambda p: ACC if p.y < -.15 * s else BASE)
    elif kind == 'thin':        # mouse
        pts = [(math.sin(i * .5) * .05 * s, .03 * s + i * .025 * s, -.05 * s - i * .05 * s) for i in range(8)]
        pcs = [tube(pts, [.024 - i * .002 for i in range(8)])]
        sl = slot or BLUSH
    elif kind == 'fan':          # dragon / spade tip
        pcs = [tube([(0, 0, 0), (0, .02 * s, -.18 * s), (0, .08 * s, -.36 * s), (0, .16 * s, -.48 * s)], [.07, .05, .035, .02])]
        ex = [(ACC, sph((0, .2 * s, -.54 * s), (.1 * s, .03 * s, .11 * s), rot=(.7, 0, 0), fn=lambda p: Vector((p.x * (1 - .9 * sm(-1, 1, p.z)), p.y, p.z))))]
        return organic(name, pcs, BASE, tris=170, voxel=.011, extra=ex)
    else:                        # stub
        pcs = [sph((0, .01, -.03), (.06 * s * 3, .055 * s * 3, .05 * s * 3))]
        sl = slot or BASE
    return organic(name, pcs, sl, tris=120, voxel=.011)

def mammal(id, pal, body=(.21, .18, .24), head=.27, leg=.11, lth=.06, snout='muzzle', sn=.09, ears='round', er=.09,
           earEl=58, earAz=0, earTilt=20, tail='long', tl=1.0, pat=(), feat=None, eye=None, eyeYaw=30, eyePitch=8,
           hslot=None, bslot=None, foot=BELLY, upright=0, tslot=None, tth=1.0, inner=BLUSH, etip=None, hoof=False, **meta):
    feat = feat or {}
    bw, bh, bl = body; hr = head * .86; er = er * .92
    if upright: bh, bl = body[2], body[1]
    L = leg * (1.0 if upright else 1.55)
    hipY = -bh * .5
    bodyY = L * .75 + bh
    legLen = bodyY + hipY
    hc = Vector((0, hr * .78, hr * .2))
    # ---------- body
    def bdefault(p):
        u, v, w = p.x / bw, p.y / bh, p.z / bl
        if 'saddle' in pat and abs(u) < .32 and v > .25: return ACC
        if 'stripes' in pat and v > -.2 and math.sin(w * 10 + .6) > .62: return DARK
        if 'spots' in pat and v > -.3 and math.sin(p.x * 34 + 1) * math.sin(p.y * 29 + 2) * math.sin(p.z * 31) > .35: return DARK
        if 'patch' in pat and -.05 < w < .55 and v > -.6: return DARK
        if 'back' in pat and v > .25 and abs(u) < .55: return ACC
        if 'belly' in pat and (v < -.45 or (w > .5 and v < .2 and abs(u) < .6)): return BELLY
        return BASE
    bpcs = []
    if upright:
        bpcs.append(sph((0, 0, 0), (bw, bh, bl), fn=lambda p: Vector((p.x * (1 + .12 * sm(0, -1, p.y)), p.y, p.z * (1 + .1 * sm(0, -1, p.y))))))
    else:
        bpcs += [sph((0, -bh * .02, 0), (bw * .9, bh * .86, bl * .78)),
                 sph((0, bh * .06, bl * .36), (bw * .98, bh * .96, bl * .6)),                 # chest
                 sph((0, bh * .02, -bl * .4), (bw * .96, bh * .9, bl * .58)),                 # rump
                 sph((0, bh * .42, bl * .55), (bw * .66, bh * .55, bl * .42))]                # neck and ruff
        for sg in (1, -1):
            bpcs.append(sph((sg * bw * .5, -bh * .18, bl * .48), (bw * .4, bh * .58, bl * .36)))  # shoulders
            bpcs.append(sph((sg * bw * .52, -bh * .12, -bl * .46), (bw * .46, bh * .68, bl * .44)))  # thighs
    bex = []
    if feat.get('hump'):
        n = feat['hump']
        for k in range(n):
            bpcs.append(sph((0, bh * .78, (-.25 + .5 * k / max(1, n - 1)) * bl * (1 if n > 1 else 0)), (bw * .6, bh * .55, bl * .38)))
    if feat.get('wool'):
        import random
        R = random.Random(hash(id) & 0xffff)
        for k in range(46):
            a = R.random() * 2 * PI; e = R.uniform(-.35, 1.0)
            d = Vector((math.cos(e) * math.sin(a), math.sin(e), math.cos(e) * math.cos(a)))
            if d.x < 0: d.x = -d.x
            for sgn in (1, -1):
                c = Vector((d.x * bw * sgn, d.y * bh, d.z * bl)) * .92
                bpcs.append(sph(c, bw * R.uniform(.26, .36), seg=10, rings=6))
    if feat.get('mane_body'):
        bpcs.append(sph((0, bh * .25, bl * .55), (bw * 1.12, bh * 1.05, bl * .55)))
    if feat.get('quills'):
        import random
        R = random.Random(7)
        for k in range(44):
            a = R.uniform(-1.3, 1.3); e = R.uniform(-.15, 1.3)
            d = Vector((math.sin(a) * math.cos(e), math.sin(e), -abs(math.cos(a) * math.cos(e)) * .9 + .25))
            d.normalize()
            for sgn in ((1, -1) if abs(d.x) > .08 else (1,)):
                dd = Vector((d.x * sgn, d.y, d.z))
                p0 = Vector((dd.x * bw, dd.y * bh, dd.z * bl)) * .82
                bex.append((ACC, cone(p0, (dd + Vector((0, .25, -.6))).normalized(), .045, .2, seg=5)))
    if feat.get('plates'):
        for row in range(5):
            z = bl * (.62 - row * .3)
            for k in range(-2, 3):
                a = k * .42
                d = Vector((math.sin(a), math.cos(a) * .95, 0))
                c = Vector((d.x * bw * 1.0, d.y * bh * 1.0 - .01, z))
                bex.append((HORN if (row + k) % 2 else ACC, sph(c, (.075, .03, .08), rot=(-.35, 0, -a), seg=10, rings=6)))
    if feat.get('spikes'):
        for k in range(5):
            z = bl * (.6 - k * .32)
            bex.append((HORN, cone((0, bh * .92 - abs(z) * .12, z), (0, 1, -.35), .05 - k * .004, .14 - k * .01, seg=6)))
    bname = organic(id + 'Body', bpcs, bslot or bdefault, tris=1100 if not feat.get('wool') else 1400, voxel=.008, smooth=14, extra=bex, xt=260 if feat.get('quills') or feat.get('plates') else 120)
    # ---------- head
    def hdefault(p):
        q = p - hc
        if 'eyepatch' in pat:
            for s in (1, -1):
                e = Vector((s * hr * .5, -hr * .02, hr * .66))
                if ((q - e) * Vector((1, .75, 1))).length < hr * .36: return DARK
        if 'mask' in pat and abs(q.y - hr * .1) < hr * .22 and q.z > hr * .1 and abs(q.x) > hr * .12: return DARK
        if 'blaze' in pat and abs(q.x) < hr * .16 and q.y > -hr * .05 and q.z > -hr * .4: return ACC
        if 'stripesH' in pat and q.y > hr * .35 and math.sin(q.x / hr * 9) > .45: return DARK
        if 'cheeks' in pat and q.y < hr * .05 and abs(q.x) > hr * .45 and q.z > -hr * .1: return BELLY
        if 'brows' in pat and q.y > hr * .2 and q.y < hr * .42 and abs(q.x) > hr * .2 and abs(q.x) < hr * .55 and q.z > hr * .55: return BELLY
        if 'face' in pat and q.z > hr * .45 and q.y < hr * .4 and q.length < hr * 1.1: return BELLY
        if 'muzzle' in pat and q.z > hr * .62 and q.y < -hr * .02: return BELLY
        return BASE
    hpcs = [sph(hc, (hr * 1.06, hr * .96, hr * .98), fn=lambda p: Vector((p.x * (1 + .06 * sm(0, -1, p.y)), p.y, p.z)))]
    hex_ = []
    snz = hc.z + hr * .78; sny = hc.y - hr * .28
    if snout == 'long': sn *= 1.55
    # the skull: a little flatter in front and fuller in the lower cheeks than a ball
    bpy.data.objects.remove(hpcs[0], do_unlink=True)
    hpcs[0] = sph(hc, (hr * 1.04, hr * .94, hr * .92), fn=lambda p: Vector((p.x * (1 + .1 * sm(.2, -1, p.y)), p.y * (1 - .06 * sm(.3, 1, p.z)), p.z * (1 - .1 * sm(.4, 1, p.z)))))
    for sg in (1, -1): hpcs.append(sph((sg * hr * .5, hc.y - hr * .28, hc.z + hr * .32), (hr * .42, hr * .36, hr * .4)))   # cheeks
    pads = snout in ('muzzle', 'button', 'long')
    if pads:   # soft whisker pads and a little chin give the muzzle real structure
        for sg in (1, -1): hpcs.append(sph((sg * hr * .13, sny - hr * .02, snz + (sn * .55 if snout == 'long' else 0)), (hr * .17, hr * .14, hr * .15)))
        hpcs.append(sph((0, sny - hr * .16, snz - hr * .1 + (sn * .4 if snout == 'long' else 0)), (hr * .15, hr * .08, hr * .12)))
    if feat.get('whiskers', snout in ('button', 'long') and FUR.get(id, .02) > 0):
        wz = snz + (sn * .55 if snout == 'long' else 0)
        for sg in (1, -1):
            for k, (dy, dz) in enumerate(((.05, .0), (-.02, .02), (-.09, .0))):
                a = Vector((sg * hr * .2, sny + hr * dy, wz + hr * .02))
                hex_.append((HORN, tube([tuple(a), tuple(a + Vector((sg * hr * .32, hr * (dy * 1.6 + .03), hr * (dz - .08)))),
                                         tuple(a + Vector((sg * hr * .62, hr * (dy * 3.2 + .0), hr * (dz - .22))))], [hr * .012, hr * .009, hr * .005], sub=1)))
    if pads:   # a mouth: a short line down from the nose that parts into two curves
        mz = snz + (sn * .62 if snout == 'long' else sn * .55 if snout == 'muzzle' else hr * .1)
        top = Vector((0, sny + hr * .02, mz + hr * .04)); mid = Vector((0, sny - hr * .07, mz + hr * .05))
        hex_.append((DARK, tube([tuple(top), tuple(mid)], [hr * .016, hr * .014], sub=1)))
        for sg in (1, -1):
            hex_.append((DARK, tube([tuple(mid), tuple(mid + Vector((sg * hr * .07, -hr * .035, -hr * .015))), tuple(mid + Vector((sg * hr * .14, -hr * .005, -hr * .045)))],
                                    [hr * .014, hr * .013, hr * .009], sub=1)))
    if snout == 'muzzle':
        hpcs.append(sph((0, sny, snz), (hr * .4, hr * .28, max(.05, sn))))
        hex_.append((DARK, sph((0, sny + hr * .12, snz + sn * .9), (hr * .13, hr * .09, hr * .08))))
    elif snout == 'button':      # cat / mouse: whisker puffs and a small nose
        for s in (1, -1): hpcs.append(sph((s * hr * .15, sny + hr * .01, snz - hr * .02), (hr * .22, hr * .17, hr * .18)))
        hex_.append((feat.get('nose', BLUSH), sph((0, sny + hr * .15, snz + hr * .06), (hr * .09, hr * .065, hr * .06))))
    elif snout == 'long':        # fox / wolf / croc
        hpcs.append(tube([(0, sny + hr * .12, hc.z + hr * .4), (0, sny + hr * .04, snz + sn * .4), (0, sny + hr * .02, snz + sn)],
                         [hr * .38, hr * .24, hr * .12]))
        hex_.append((DARK, sph((0, sny + hr * .1, snz + sn + hr * .06), (hr * .1, hr * .08, hr * .08))))
    elif snout == 'pig':
        hex_.append((BLUSH, cyl((0, sny + hr * .06, snz - .03), (0, sny + hr * .06, snz + sn), hr * .26, hr * .25, seg=16)))
        for s in (1, -1): hex_.append((DARK, sph((s * hr * .09, sny + hr * .06, snz + sn + .003), (hr * .045, hr * .07, hr * .03))))
    elif snout == 'flat':        # hippo / bear / bison: big soft nose pad
        hpcs.append(sph((0, sny - hr * .05, snz - hr * .05), (hr * .62, hr * .36, max(.06, sn))))
        for s in (1, -1): hex_.append((DARK, sph((s * hr * .2, sny + hr * .05, snz + sn * .78 - hr * .05), (hr * .06, hr * .05, hr * .04))))
    elif snout == 'beak':        # used by platypus-like pets: none for now
        pass
    if feat.get('teeth'):
        for s in (1, -1): hex_.append((HORN, box((s * hr * .055, sny - hr * .2, snz + sn * .72), (hr * .1, hr * .14, hr * .04))))
    if feat.get('fangs'):
        for s in (1, -1): hex_.append((HORN, cone((s * hr * .12, sny - hr * .12, snz + sn * .7), (0, -1, .2), hr * .045, hr * .14, seg=6)))
    if feat.get('blush', True):
        for s in (1, -1): hex_.append((BLUSH, sph((s * hr * .62, hc.y - hr * .22, hc.z + hr * .6), (hr * .14, hr * .08, hr * .05), rot=(0, s * .75, 0), seg=12, rings=6)))
    hz = feat.get('horns')
    if hz == 'ram':
        for s in (1, -1):
            pts = []
            for i in range(11):
                a = i / 10 * 1.7 * PI
                rr = hr * (.32 - .17 * i / 10)
                pts.append((s * (hr * .55 + i * .006), hc.y + hr * .55 + math.sin(a) * rr - rr * .2, hc.z - hr * .05 - (1 - math.cos(a)) * rr * .9 + rr * .3 * (i / 10)))
            hex_.append((HORN, tube(pts, [hr * (.13 - .07 * i / 10) for i in range(11)])))
    elif hz == 'bull':
        for s in (1, -1):
            hex_.append((HORN, tube([(s * hr * .55, hc.y + hr * .55, hc.z), (s * hr * .95, hc.y + hr * .7, hc.z + .02), (s * hr * 1.08, hc.y + hr * .98, hc.z + .04)],
                                    [hr * .11, hr * .08, hr * .03])))
    elif hz == 'nubs':
        for s in (1, -1): hex_.append((HORN, tube([(s * hr * .35, hc.y + hr * .8, hc.z - hr * .05), (s * hr * .42, hc.y + hr * 1.05, hc.z - hr * .1)], [hr * .08, hr * .06])))
    elif hz == 'dragon':
        for s in (1, -1):
            hex_.append((HORN, tube([(s * hr * .38, hc.y + hr * .72, hc.z - hr * .1), (s * hr * .5, hc.y + hr * 1.0, hc.z - hr * .38), (s * hr * .52, hc.y + hr * 1.08, hc.z - hr * .66)],
                                    [hr * .1, hr * .07, hr * .02])))
    elif hz == 'antler':
        for s in (1, -1):
            hex_.append((HORN, tube([(s * hr * .4, hc.y + hr * .75, hc.z - hr * .1), (s * hr * .72, hc.y + hr * 1.0, hc.z - hr * .12)], [hr * .07, hr * .06])))
            hex_.append((HORN, fin([(s * hr * .62, hc.y + hr * .95, hc.z - hr * .15), (s * hr * 1.25, hc.y + hr * 1.0, hc.z - hr * .25), (s * hr * 1.45, hc.y + hr * 1.35, hc.z - hr * .2),
                                    (s * hr * 1.2, hc.y + hr * 1.25, hc.z - hr * .18), (s * hr * 1.12, hc.y + hr * 1.55, hc.z - hr * .15), (s * hr * .95, hc.y + hr * 1.3, hc.z - hr * .15),
                                    (s * hr * .78, hc.y + hr * 1.5, hc.z - hr * .12), (s * hr * .7, hc.y + hr * 1.1, hc.z - hr * .12)], hr * .07, sub=1)))
    h1 = feat.get('horn1')
    if h1 == 'rhino':
        hex_.append((HORN, cone((0, sny + hr * .22, snz - hr * .05), (0, 1, .45), hr * .17, hr * .5, seg=10)))
        hex_.append((HORN, cone((0, sny + hr * .45, snz - hr * .32), (0, 1, .3), hr * .1, hr * .24, seg=8)))
    elif h1 == 'unicorn':
        pts = [(0, hc.y + hr * .82 + i * hr * .09, hc.z + hr * .42 + i * hr * .045) for i in range(8)]
        hex_.append((GLOW, tube(pts, [hr * (.11 - .013 * i) for i in range(8)], sub=1)))
    if feat.get('tusks'):
        for s in (1, -1):
            hex_.append((HORN, tube([(s * hr * .3, sny - hr * .1, snz - hr * .05), (s * hr * .42, sny - hr * .42, snz + hr * .2), (s * hr * .38, sny - hr * .48, snz + hr * .55), (s * hr * .28, sny - hr * .3, snz + hr * .75)],
                                    [hr * .09, hr * .08, hr * .06, hr * .025])))
    if feat.get('trunk'):
        hpcs.append(tube([(0, sny + hr * .1, snz - hr * .15), (0, sny - hr * .2, snz + hr * .18), (0, sny - hr * .62, snz + hr * .22), (0, sny - hr * .85, snz + hr * .38)],
                         [hr * .24, hr * .18, hr * .14, hr * .12]))
    mane = feat.get('mane')
    if mane:
        mc = ACC
        mpcs = []
        for k in range(14):
            a = k / 14 * 2 * PI
            d = Vector((math.cos(a), math.sin(a), 0))
            mpcs.append(sph((d.x * hr * 1.0, hc.y + d.y * hr * .95, hc.z - hr * .32), (hr * .34, hr * .34, hr * .3), seg=12, rings=8))
        if mane == 'crest':      # unicorn / yak: a forelock and a ridge instead of a ring
            mpcs = [sph((0, hc.y + hr * .9, hc.z + hr * .2), (hr * .3, hr * .2, hr * .32)), sph((0, hc.y + hr * .75, hc.z - hr * .3), (hr * .26, hr * .28, hr * .4)),
                    sph((0, hc.y + hr * .35, hc.z - hr * .78), (hr * .22, hr * .3, hr * .3))]
        mo = fuse(mpcs, .008, 5)
        dec(mo, 900); tag(mo, lambda p: 0, fur=1); mo.data.attributes.remove(mo.data.attributes['slot'])
        hex_.append((mc, mo))
    if feat.get('fluff'):        # cheek fluff / ruff (lion cub, red panda)
        for s in (1, -1): hpcs.append(sph((s * hr * .78, hc.y - hr * .3, hc.z + hr * .05), (hr * .3, hr * .24, hr * .26)))
    if feat.get('crestH'):      # chameleon casque
        hpcs.append(sph((0, hc.y + hr * .62, hc.z - hr * .38), (hr * .25, hr * .55, hr * .55)))
    if feat.get('hquills'):
        for k in range(9):
            a = (k - 4) * .32
            d = Vector((math.sin(a) * .8, .75, -.55)).normalized()
            p0 = hc + Vector((d.x * hr * .8, d.y * hr * .82, d.z * hr * .8))
            hex_.append((ACC, cone(p0, (d + Vector((0, .1, -.7))).normalized(), hr * .16, hr * .65, seg=5)))
    if feat.get('topknot'):
        hpcs.append(sph((0, hc.y + hr * .95, hc.z + hr * .1), (hr * .18, hr * .2, hr * .18)))
    hname = organic(id + 'Head', hpcs, hslot or hdefault, tris=2200, voxel=.007, smooth=16, extra=hex_, xt=1600 if mane else 1300 if (hz or feat.get('tusks')) else 1100)
    # ---------- assemble
    h = meta.pop('height', None) or (bodyY + bh * .55 + hr * 1.75)
    meta.setdefault('fur', FUR.get(id, .02)); meta.setdefault('iris', IRIS.get(id, 0x6a4026))
    r = Rig(id, pal, round(h, 3), **meta)
    r.node('body', bname, None, (0, bodyY, 0), 'body')
    neck = (0, bh * .58, bl * .5) if not upright else (0, bh * .78, bl * .1)
    r.node('head', hname, 'body', neck, 'head')
    if ears and ears != 'none':
        el, az = math.radians(earEl), math.radians(earAz)
        d = Vector((math.cos(el), math.sin(el), -math.sin(az)))
        at = hc + Vector((d.x * hr * .92, d.y * hr * .9, d.z * hr * .9))
        if ears == 'flop': at = hc + Vector((hr * .88, hr * .45, -hr * .05))
        if ears == 'horn': at = hc + Vector((hr * .82, hr * .25, -hr * .1))
        r.node('ear', ear_geo(ears, er, inner, etip), 'head', tuple(at), 'ear', mirror=True,
               rot=(0, 0, -math.radians(earTilt)) if ears not in ('flop', 'horn') else (0, 0, math.radians(earTilt * .5)))
    lg = leg_geo(legLen, lth, foot, hoof=hoof)
    lgB = leg_geo(legLen, lth, foot, hoof=hoof, hind=True) if not upright else lg
    if upright:
        r.node('leg', lg, 'body', (bw * .45, hipY, bl * .1), 'leg', mirror=True)
        arm = shared(('arm', round(lth, 3), foot), lambda: organic('arm%d' % len(SHARED), [tube([(0, 0, 0), (.02, -.08, .05), (.02, -.14, .08)], [lth * .85, lth * .75, lth * .8])],
                                                                 lambda p: foot if p.y < -.11 else BASE, tris=100, voxel=.008))
        r.node('arm', arm, 'body', (bw * .72, bh * .25, bl * .55), 'arm', mirror=True)
    else:
        r.node('legF', lg, 'body', (bw * .55, hipY, bl * .5), 'legF', mirror=True)
        r.node('legB', lgB, 'body', (bw * .55, hipY, -bl * .5), 'legB', mirror=True)
    if tail and tail != 'none':
        tg = tailgeo(id + 'Tail', tail, tl, tslot, tth)
        r.node('tail', tg, 'body', (0, bh * (.05 if tail not in ('lizard', 'flat') else -.2), -bl * .9), 'tail')
    if feat.get('wings'):
        wk = feat['wings']
        wg = wing_geo(id + 'Wing', wk, bw)
        r.node('wing', wg, 'body', (bw * .55, bh * .55, bl * .05), 'wing', mirror=True)
    ey = (eye * .86 if eye else hr * .215)
    r.eye('head', tuple(hc), eyeYaw, eyePitch, ey)
    return r

def wing_geo(name, kind, bw):
    if kind == 'bat':
        out = [(0, 0, 0), (.12, .08, .02), (.26, .14, 0), (.36, .1, -.04), (.33, .0, -.06), (.27, .03, -.07), (.22, -.06, -.07), (.15, -.02, -.06), (.09, -.08, -.05), (.03, -.03, -.03)]
        return part(name, [(lambda p: ACC if p.x < .06 else BASE, fin(out, .02, sub=2, bend=lambda p: Vector((p.x, p.y + .2 * p.x * p.x, p.z - .3 * p.x * p.x))))], tris=180)
    if kind == 'dragon':
        out = [(0, 0, 0), (.15, .15, -.02), (.32, .3, -.08), (.46, .26, -.14), (.42, .14, -.16), (.36, .17, -.16), (.31, .05, -.17), (.24, .09, -.15), (.18, -.02, -.12), (.08, 0, -.07)]
        return part(name, [(lambda p: BASE if (p.y > .24 and p.x > .2) or p.x < .05 else ACC, fin(out, .022, sub=2, bend=lambda p: Vector((p.x, p.y, p.z - .25 * p.x * p.x))))], tris=200)
    # feathered bird wing
    out = [(0, 0, .04), (.05, .02, .06), (.11, -.01, .02), (.14, -.07, -.06), (.13, -.12, -.15), (.09, -.13, -.2), (.06, -.1, -.14), (.02, -.06, -.06)]
    return part(name, [(lambda p: ACC if p.y < -.08 else BASE, fin(out, .03, sub=2, bend=lambda p: Vector((p.x, p.y, p.z))))], tris=160)

# ---------------------------------------------------------------- mammal roster
def P8(base, belly, acc, dark=0x2a1e1a, glow=0xffe27a, horn=0xf4ead6, blush=0xff9fae, extra=None):
    return [base, belly, acc, dark, glow, horn, blush, extra if extra is not None else base]

MAMMALS = [
 # tier 1
 lambda: mammal('mouse', P8(0xc9b8a6, 0xf6ece0, 0xffc6cf), body=(.17, .15, .19), head=.25, leg=.07, lth=.045, snout='button', ears='round', er=.12, earEl=62, earTilt=25,
                tail='thin', tl=1.1, pat=('belly',), foot=BLUSH),
 lambda: mammal('bunny', P8(0xece4f2, 0xffffff, 0xffb4c8), body=(.19, .17, .2), head=.27, leg=.07, lth=.05, snout='button', ears='long', er=.11, earEl=72, earTilt=8,
                tail='stub', tl=.8, pat=('belly',), feat={'nose': BLUSH}),
 lambda: mammal('piglet', P8(0xffb3c2, 0xffd2dc, 0xff8aa6), body=(.21, .18, .23), head=.27, leg=.08, lth=.055, snout='pig', sn=.06, ears='flop', er=.1, earTilt=30,
                tail='curl', foot=DARK, hoof=True, pat=()),
 lambda: mammal('kitten', P8(0xffa24c, 0xfff1e2, 0xffd2b0, dark=0xc8662a), body=(.18, .16, .21), head=.27, leg=.08, lth=.05, snout='button', ears='point', er=.11, earEl=66, earTilt=14,
                tail='long', tl=1.15, pat=('stripes', 'stripesH', 'belly'), foot=BELLY, inner=BLUSH),
 # tier 2
 lambda: mammal('otter', P8(0x8a5a3a, 0xead0a8, 0x6a4028), body=(.19, .16, .28), head=.25, leg=.07, lth=.05, snout='muzzle', sn=.07, ears='tiny', er=.06, earEl=40,
                tail='lizard', tl=.75, pat=('belly', 'face'), foot=DARK, feat={'fluff': 1}),
 lambda: mammal('hedgehog', P8(0xe6cfaa, 0xf6e6cc, 0x6e4c34, dark=0x2a1a14), body=(.2, .17, .22), head=.25, leg=.06, lth=.045, snout='long', sn=.07, ears='round', er=.06, earEl=55,
                tail='none', foot=BELLY, feat={'quills': 1, 'hquills': 1},
                hslot=lambda p: BASE if p.z > .02 else ACC, bslot=lambda p: BELLY if p.y < -.04 and p.z > -.05 else ACC),
 lambda: mammal('ram', P8(0xf3eddd, 0x8a7a64, 0xfff8ea, dark=0x3a3028, horn=0xd8b880), body=(.22, .19, .24), head=.25, leg=.1, lth=.05, snout='muzzle', sn=.07, ears='horn', er=.08, earTilt=10,
                tail='stub', tl=.9, foot=DARK, hoof=True, feat={'wool': 1, 'horns': 'ram'}, hslot=lambda p: BELLY if p.z > .2 else BASE, bslot=lambda p: BASE),
 lambda: mammal('bat', P8(0x5a4a6e, 0xc8a8dc, 0x3e3050, blush=0xff9fd0), body=(.16, .15, .17), head=.26, leg=.05, lth=.04, snout='button', ears='point', er=.15, earEl=60, earTilt=22,
                tail='none', pat=('belly',), foot=DARK, feat={'wings': 'bat', 'fangs': 1}, fly=.35),
 lambda: mammal('squirrel', P8(0xd0743a, 0xffe6c8, 0xb25a2a), body=(.17, .17, .2), head=.25, leg=.07, lth=.045, snout='button', ears='point', er=.09, earEl=70, earTilt=6,
                tail='bushy', tl=1.0, pat=('belly', 'face'), foot=BELLY, etip=ACC),
 lambda: mammal('redpanda', P8(0xd2582a, 0xfff2e4, 0x7a2e16, dark=0x2a1612), body=(.19, .17, .23), head=.27, leg=.08, lth=.055, snout='muzzle', sn=.07, ears='point', er=.1, earEl=55, earTilt=25,
                tail='ringed', tl=1.0, pat=('cheeks', 'brows', 'muzzle'), foot=DARK, inner=BELLY,
                bslot=lambda p: DARK if p.y < -.05 else BASE, tslot=lambda p: ACC if math.sin((p.y - p.z * .9) * 26) > .25 else BASE),
 lambda: mammal('lamb', P8(0xfffaf0, 0xffe8e6, 0xfffaf0, dark=0x2a2a2a), body=(.19, .16, .21), head=.24, leg=.09, lth=.045, snout='muzzle', sn=.06, ears='flop', er=.08, earTilt=50,
                tail='stub', tl=.8, foot=DARK, hoof=True, feat={'wool': 1, 'topknot': 1}, hslot=lambda p: BELLY if p.z > .12 and p.y < .3 else BASE, bslot=lambda p: BASE),
 # tier 3
 lambda: mammal('fox', P8(0xff7a2a, 0xfff2e4, 0x2a1a14, dark=0x2a1a14), body=(.19, .17, .24), head=.27, leg=.1, lth=.05, snout='long', sn=.12, ears='point', er=.13, earEl=62, earTilt=12,
                tail='fluffy', tl=1.1, pat=('belly', 'cheeks', 'muzzle'), foot=DARK, inner=BELLY, etip=DARK),
 lambda: mammal('beaver', P8(0x8a5a2a, 0xead09e, 0x4a3a2e), body=(.22, .19, .24), head=.27, leg=.07, lth=.055, snout='muzzle', sn=.08, ears='tiny', er=.06, earEl=45,
                tail='flat', tl=1.2, pat=('belly', 'muzzle'), foot=DARK, feat={'teeth': 1}, tslot=lambda p: ACC if p.z < -.08 else BASE),
 lambda: mammal('badger', P8(0x3a3a40, 0xe6e6e6, 0xf4f4f4, dark=0x1a1a1e), body=(.22, .17, .25), head=.26, leg=.07, lth=.055, snout='long', sn=.08, ears='round', er=.06, earEl=40,
                tail='stub', tl=.8, pat=('saddle', 'blaze'), foot=DARK),
 lambda: mammal('sheepdog', P8(0x2e2e32, 0xffffff, 0xffffff, dark=0x141418), body=(.21, .18, .25), head=.27, leg=.1, lth=.055, snout='muzzle', sn=.09, ears='flop', er=.1, earTilt=30,
                tail='fluffy', tl=1.0, pat=('blaze', 'muzzle', 'belly'), foot=BELLY, feat={'fluff': 1},
                bslot=lambda p: BELLY if p.z > .1 and p.y < .14 else BASE, tslot=lambda p: BELLY if p.y > .28 else BASE),
 lambda: mammal('sheep', P8(0xfffaf0, 0xfff0ee, 0xfffaf0, dark=0x3a3a3a), body=(.25, .21, .27), head=.25, leg=.1, lth=.05, snout='muzzle', sn=.07, ears='horn', er=.09, earTilt=-10,
                tail='stub', tl=.9, foot=DARK, hoof=True, feat={'wool': 1, 'topknot': 1}, hslot=lambda p: DARK if p.z > .1 and p.y < .32 else BASE, bslot=lambda p: BASE),
 lambda: mammal('camel', P8(0xd8a860, 0xf0d6a8, 0xa87840), body=(.22, .18, .27), head=.24, leg=.17, lth=.05, snout='muzzle', sn=.1, ears='tiny', er=.06, earEl=50,
                tail='tuft', tl=1.0, pat=('muzzle',), foot=ACC, hoof=True, feat={'hump': 2}),
 lambda: mammal('skunk', P8(0x1e1e26, 0xf4f4f4, 0xffffff, dark=0x101014), body=(.2, .17, .23), head=.26, leg=.07, lth=.05, snout='muzzle', sn=.07, ears='round', er=.07, earEl=60,
                tail='bushy', tl=1.1, pat=('saddle', 'blaze'), foot=DARK, tslot=lambda p: ACC if abs(p.x) < .05 or p.y > .42 else BASE),
 lambda: mammal('meerkat', P8(0xd8b080, 0xf2dcbc, 0x5a4030, dark=0x3a2a20), body=(.16, .14, .24), head=.24, leg=.08, lth=.05, snout='muzzle', sn=.08, ears='tiny', er=.06, earEl=30,
                tail='long', tl=1.2, pat=('mask', 'belly'), foot=DARK, upright=1, tth=1.3, tslot=lambda p: DARK if p.y > .26 else BASE),
 # tier 4
 lambda: mammal('hippo', P8(0x9a8aae, 0xffc0cc, 0x7a6a8e), body=(.3, .24, .32), head=.31, leg=.08, lth=.08, snout='flat', sn=.14, ears='round', er=.06, earEl=60,
                tail='stub', tl=.7, pat=('belly',), foot=ACC, hslot=lambda p: BELLY if p.z > .3 and p.y < .14 else BASE),
 lambda: mammal('bison', P8(0x6a4428, 0x3a2414, 0x3e2616, dark=0x1e120a, horn=0xe8dcc8), body=(.28, .23, .3), head=.28, leg=.1, lth=.07, snout='flat', sn=.09, ears='horn', er=.07,
                tail='tuft', tl=1.0, foot=DARK, hoof=True, feat={'horns': 'bull', 'hump': 1, 'mane': 'crest'},
                bslot=lambda p: ACC if p.z > .05 or p.y > .2 else BASE),
 lambda: mammal('capybara', P8(0xa8784e, 0xc89a6e, 0x7a5434, dark=0x2a1a12), body=(.25, .2, .3), head=.27, leg=.08, lth=.06, snout='flat', sn=.12, ears='tiny', er=.07, earEl=55,
                tail='none', pat=('belly',), foot=DARK, feat={'blush': True}),
 lambda: mammal('wolf', P8(0x7a8090, 0xe6eaf0, 0x4a5060, dark=0x22262e), body=(.21, .18, .26), head=.27, leg=.11, lth=.055, snout='long', sn=.12, ears='point', er=.12, earEl=64, earTilt=10,
                tail='fluffy', tl=1.1, pat=('belly', 'cheeks', 'muzzle', 'back'), foot=ACC, inner=BELLY),
 lambda: mammal('pangolin', P8(0xc89a62, 0xf2d6b4, 0x9a6a3c, dark=0x3a2a1e, horn=0xb48450), body=(.21, .19, .27), head=.22, leg=.07, lth=.05, snout='long', sn=.11, ears='tiny', er=.04, earEl=40,
                tail='lizard', tl=.8, tth=1.4, foot=DARK, feat={'plates': 1}, bslot=lambda p: BELLY if p.y < -.06 else BASE,
                tslot=lambda p: HORN if math.sin(p.z * 40) > 0 else ACC),
 lambda: mammal('moose', P8(0x6a4a2a, 0xd8c0a0, 0x4a3018, horn=0xe4d0a8), body=(.26, .21, .29), head=.27, leg=.15, lth=.06, snout='flat', sn=.13, ears='point', er=.1, earEl=20, earTilt=60,
                tail='stub', tl=.7, foot=DARK, hoof=True, feat={'horns': 'antler'}, hslot=lambda p: BELLY if p.z > .38 and p.y < .2 else BASE),
 # tier 5
 lambda: mammal('rhino', P8(0x8a8a96, 0xb8b8c4, 0x6a6a76, horn=0xf0e6d4), body=(.31, .24, .33), head=.28, leg=.09, lth=.08, snout='flat', sn=.12, ears='point', er=.08, earEl=55,
                tail='tuft', tl=.9, foot=ACC, feat={'horn1': 'rhino'}),
 lambda: mammal('leopard', P8(0xeceaf4, 0xffffff, 0x9a9aac, dark=0x4a4a5a), body=(.21, .18, .26), head=.27, leg=.1, lth=.055, snout='button', ears='round', er=.08, earEl=55,
                tail='fluffy', tl=1.25, pat=('spots', 'belly'), foot=BELLY, feat={'nose': BLUSH, 'fluff': 1},
                tslot=lambda p: DARK if math.sin(p.z * 30 + p.y * 30) > .5 else BASE),
 lambda: mammal('cow', P8(0xffffff, 0xffd2dc, 0xffffff, dark=0x2a2a2a, horn=0xf0e2c0), body=(.27, .22, .3), head=.28, leg=.11, lth=.065, snout='flat', sn=.12, ears='horn', er=.09,
                tail='tuft', tl=1.1, foot=DARK, hoof=True, feat={'horns': 'nubs'}, pat=('spots',),
                hslot=lambda p: BELLY if p.z > .34 and p.y < .14 else DARK if math.sin(p.x * 20 + 1) * math.sin(p.y * 18) > .55 else BASE,
                tslot=lambda p: DARK if p.y < -.15 else BASE),
 lambda: mammal('polarbear', P8(0xf8f8f2, 0xffffff, 0xe4e4dc, dark=0x22222a), body=(.29, .24, .31), head=.3, leg=.1, lth=.08, snout='muzzle', sn=.11, ears='round', er=.08, earEl=55,
                tail='stub', tl=.8, foot=BASE),
 # tier 6
 lambda: mammal('dragon', P8(0xd83a2a, 0xffc04a, 0xff8a3a, dark=0x3a0e08, horn=0xfff0d0, glow=0xffb030), body=(.27, .22, .3), head=.3, leg=.11, lth=.075, snout='long', sn=.12, ears='point', er=.09, earEl=30, earTilt=55,
                tail='fan', tl=1.3, foot=BASE, feat={'horns': 'dragon', 'wings': 'dragon', 'spikes': 1, 'fangs': 1}, pat=('belly',), inner=BELLY, glow=.6),
 lambda: mammal('tiger', P8(0xff8a2a, 0xfff4e6, 0xffffff, dark=0x1a1a1a), body=(.26, .21, .3), head=.3, leg=.11, lth=.07, snout='button', ears='round', er=.09, earEl=55,
                tail='long', tl=1.4, tth=1.5, pat=('stripes', 'stripesH', 'belly', 'cheeks'), foot=BELLY, feat={'nose': BLUSH, 'fluff': 1},
                tslot=lambda p: DARK if math.sin((p.y - p.z) * 40) > .4 else BASE),
 lambda: mammal('mammoth', P8(0x7a5236, 0x5a3a24, 0x5e3c26, dark=0x2a1a10, horn=0xfff8e8), body=(.33, .27, .34), head=.31, leg=.12, lth=.09, snout='none', ears='flop', er=.13, earTilt=20,
                tail='tuft', tl=.9, foot=DARK, feat={'trunk': 1, 'tusks': 1, 'wool': 1, 'blush': False}, bslot=lambda p: BASE),
 lambda: mammal('lion', P8(0xe8aa4c, 0xfff0d2, 0x9a4a1a, dark=0x3a1a0a), body=(.26, .21, .3), head=.29, leg=.11, lth=.07, snout='button', ears='round', er=.08, earEl=60,
                tail='tuft', tl=1.4, pat=('belly',), foot=BELLY, feat={'mane': 'ring', 'nose': DARK}, tslot=lambda p: ACC if p.y < -.15 else BASE),
 lambda: mammal('unicorn', P8(0xffffff, 0xfff0fa, 0xff9ae8, dark=0x6a3a8a, glow=0xffd6f6, horn=0xffe8a0), body=(.23, .19, .28), head=.27, leg=.14, lth=.055, snout='muzzle', sn=.09, ears='point', er=.1, earEl=65,
                tail='fluffy', tl=1.2, foot=HORN, hoof=True, feat={'horn1': 'unicorn', 'mane': 'crest'}, tslot=lambda p: ACC, glow=.5, inner=BLUSH),
 lambda: mammal('panda', P8(0xf6f6f2, 0xffffff, 0x1a1a1e, dark=0x1a1a1e), body=(.28, .24, .3), head=.31, leg=.1, lth=.08, snout='muzzle', sn=.08, ears='round', er=.09, earEl=55,
                tail='stub', tl=.7, pat=('eyepatch', 'patch'), foot=DARK, inner=DARK, bslot=lambda p: DARK if -.02 < p.z < .16 or p.y < -.12 else BASE),
 lambda: mammal('yak', P8(0x4a3a2a, 0xd8c8b0, 0x2e2218, dark=0x1a120c, horn=0xe8dcc8), body=(.3, .24, .32), head=.27, leg=.1, lth=.08, snout='flat', sn=.09, ears='horn', er=.07,
                tail='tuft', tl=1.0, foot=DARK, hoof=True, feat={'horns': 'bull', 'wool': 1, 'mane': 'crest'}, hslot=lambda p: BELLY if p.z > .32 and p.y < .14 else BASE, bslot=lambda p: BASE),
]


# ================================================================ birds
def bird_leg(L):
    def build():
        name = 'bleg%d' % len(SHARED)
        pcs = [(HORN, tube([(0, 0, 0), (0, -L * .5, -.005), (0, -L + .012, .0)], [.022, .016, .016]))]
        for a in (-.55, 0, .55):
            pcs.append((HORN, tube([(0, -L + .01, 0), (math.sin(a) * .05, -L + .008, math.cos(a) * .055)], [.014, .01])))
        pcs.append((HORN, tube([(0, -L + .01, 0), (0, -L + .01, -.035)], [.012, .008])))
        return part(name, pcs, tris=110)
    return shared(('bleg', round(L, 3)), build)

def bird(id, pal, body=(.2, .2, .22), head=.24, beak='cone', bk=.1, legL=.1, wing='bird', ws=1.0, tail='short', crest=None, neck=0.0,
         upright=0, owl=False, eyeYaw=34, eyePitch=10, eye=None, hslot=None, bslot=None, tufts=False, wattle=False, **meta):
    bw, bh, bl = body; hr = head
    bodyY = legL + bh * .8
    hc = Vector((0, hr * .72, hr * .12))
    def bdef(p):
        if p.z > bl * .25 and p.y < bh * .45 and abs(p.x) < bw * .75: return BELLY
        return BASE
    bpcs = [sph((0, 0, 0), (bw, bh, bl), fn=lambda p: Vector((p.x, p.y, p.z * (1 + .18 * sm(0, -1, p.z) * (1 - abs(p.y))))))]
    bex = []
    if neck:
        bpcs.append(tube([(0, bh * .4, bl * .45), (0, bh * .4 + neck * .55, bl * .62), (0, bh * .4 + neck, bl * .55)], [bw * .42, bw * .3, bw * .28]))
    bname = organic(id + 'Body', bpcs, bslot or bdef, tris=320, voxel=.012, extra=bex)
    def hdef(p):
        q = p - hc
        if owl and q.z > hr * .25 and q.length < hr * 1.2 and q.y < hr * .55: return BELLY
        return BASE
    hpcs = [sph(hc, (hr * 1.04, hr * .98, hr * 1.0))]
    hex_ = []
    bz = hc.z + hr * .9; by = hc.y - hr * .12
    if beak == 'cone':
        hex_.append((HORN, cone((0, by, bz - .03), (0, -.15, 1), hr * .2, bk + .03, seg=10)))
    elif beak == 'duck':
        hex_.append((HORN, sph((0, by - hr * .05, bz + bk * .35), (hr * .32, hr * .09, bk * .75), fn=lambda p: Vector((p.x * (1 - .25 * sm(-1, 1, p.z)), p.y, p.z)))))
    elif beak == 'long':
        hex_.append((HORN, cone((0, by, bz - .04), (0, -.08, 1), hr * .14, bk + .04, seg=10)))
    elif beak == 'hook':
        hex_.append((HORN, tube([(0, by + hr * .08, bz - .05), (0, by + hr * .06, bz + bk * .45), (0, by - hr * .05, bz + bk * .75), (0, by - hr * .2, bz + bk * .65)],
                                [hr * .2, hr * .15, hr * .08, hr * .03])))
    elif beak == 'big':      # toucan banana bill with a dark tip
        hex_.append((lambda p: DARK if p.z > bz + bk * .8 else HORN if p.y > by - hr * .02 else ACC,
                     sph((0, by - hr * .05, bz + bk * .45), (hr * .26, hr * .3, bk * .65), fn=lambda p: Vector((p.x * (1 - .4 * sm(-1, 1, p.z)), p.y * (1 - .35 * sm(-1, 1, p.z)) - .25 * sm(0, 1, p.z) ** 2, p.z)))))
    elif beak == 'parrot':
        hex_.append((HORN, tube([(0, by + hr * .12, bz - .06), (0, by + hr * .12, bz + bk * .35), (0, by - hr * .08, bz + bk * .6), (0, by - hr * .3, bz + bk * .45)],
                                [hr * .26, hr * .2, hr * .1, hr * .03])))
    if tufts:
        for sg in (1, -1):
            hex_.append((ACC, cone((sg * hr * .55, hc.y + hr * .7, hc.z - hr * .05), (sg * .45, 1, -.1), hr * .2, hr * .45, seg=6)))
    if wattle:
        hex_.append((BLUSH, sph((0, by - hr * .32, bz - hr * .02), (hr * .1, hr * .25, hr * .09))))
    if crest == 'tuft':
        for k, a in enumerate((-.35, 0, .35)):
            hex_.append((ACC, fin([(0, 0, 0), (.03, .1, -.02), (0, .26 - abs(a) * .2, -.08), (-.03, .1, -.02)], .02, sub=1,
                                  bend=lambda p, a=a: Vector((p.x, p.y, p.z)) @ Matrix.Rotation(a, 3, 'X') + hc + Vector((0, hr * .85, -hr * .1)))))
    elif crest == 'flame':
        for k, a in enumerate((-.6, -.25, .1)):
            hex_.append((GLOW if k == 1 else ACC, fin([(0, 0, 0), (.04, .12, -.03), (0, .34 - k * .05, -.12), (-.04, .12, -.03)], .025, sub=1,
                                  bend=lambda p, a=a: Vector((p.x, p.y, p.z)) @ Matrix.Rotation(a, 3, 'X') + hc + Vector((0, hr * .85, -hr * .1)))))
    hname = organic(id + 'Head', hpcs, hslot or hdef, tris=380, voxel=.011, extra=hex_, xt=200)
    h = meta.pop('height', None) or (bodyY + bh + neck + hr * 1.6)
    r = Rig(id, pal, round(h, 3), **meta)
    r.node('body', bname, None, (0, bodyY, 0), 'body', rot=(-.25 if upright else 0, 0, 0))
    r.node('head', hname, 'body', (0, bh * .55 + neck, bl * (.5 if neck else .3)), 'head', rot=(.25 if upright else 0, 0, 0))
    r.node('leg', bird_leg(legL + bh * .2), 'body', (bw * .45, -bh * .75, bl * .05), 'leg', mirror=True)
    if wing == 'flipper':
        wg = part(id + 'Wing', [(lambda p: BELLY if p.z > .015 else BASE, sph((.02, -.12, 0), (.03, .14, .07), rot=(0, 0, .15)))], tris=120)
        r.node('wing', wg, 'body', (bw * .95, bh * .35, 0), 'wing', mirror=True)
    elif wing:
        sc = ws
        out = [(0, .02, .04 * sc), (0, .04 * sc, -.04 * sc), (0, .02 * sc, -.14 * sc), (0, -.04 * sc, -.24 * sc), (0, -.1 * sc, -.27 * sc),
               (0, -.13 * sc, -.2 * sc), (0, -.12 * sc, -.08 * sc), (0, -.07 * sc, .03 * sc)]
        def wbend(p, sc=sc):
            return Vector((.035 * sc * (1 - (p.z / (.27 * sc)) ** 2) + .02 * math.sin(-p.y * 30) * 0 + .06 * sc * max(0, -p.z) / .27, p.y, p.z))
        wg = part(id + 'Wing', [(lambda p: ACC if p.z < -.15 * sc or p.y < -.1 * sc else BASE, fin(out, .035, sub=2, bend=wbend))], tris=150)
        r.node('wing', wg, 'body', (bw * .9, bh * .3, bl * .1), 'wing', mirror=True)
    if tail == 'short':
        tg = part(id + 'Tail', [(ACC, fin([(0, 0, 0), (.05, .03, -.12), (0, .06, -.17), (-.05, .03, -.12)], .03, sub=1))], tris=80)
        r.node('tail', tg, 'body', (0, bh * .15, -bl * .85), 'tail', rot=(-.4, 0, 0))
    elif tail == 'fan':
        pcs = []
        for k in range(7):
            a = (k - 3) * .32
            pcs.append(((ACC if k % 2 else BASE), fin([(0, 0, 0), (.06, .18, -.02), (0, .4, -.05), (-.06, .18, -.02)], .025, sub=1,
                                                      bend=lambda p, a=a: Matrix.Rotation(-a, 3, 'Z') @ Vector((p.x, p.y, p.z)))))
        tg = part(id + 'Tail', pcs, tris=260)
        r.node('tail', tg, 'body', (0, bh * .2, -bl * .8), 'tail', rot=(-.35, 0, 0))
    elif tail == 'plume':
        pcs = []
        for k, a in enumerate((-.3, 0, .3)):
            pcs.append((GLOW if k == 1 else ACC, fin([(0, 0, 0), (.05, .06, -.12), (.03, .02, -.42), (0, -.04, -.5), (-.03, .02, -.42), (-.05, .06, -.12)], .025, sub=2,
                                                      bend=lambda p, a=a: Matrix.Rotation(a, 3, 'Y') @ Vector((p.x, p.y - .3 * p.z * p.z, p.z)))))
        tg = part(id + 'Tail', pcs, tris=260)
        r.node('tail', tg, 'body', (0, bh * .1, -bl * .8), 'tail', rot=(.2, 0, 0))
    elif tail == 'stub':
        tg = part(id + 'Tail', [(BASE, sph((0, 0, -.04), (.06, .03, .06)))], tris=60)
        r.node('tail', tg, 'body', (0, -bh * .4, -bl * .8), 'tail')
    r.eye('head', tuple(hc), eyeYaw, eyePitch, eye or hr * .24)
    return r

BIRDS = [
 ('duckling', lambda: bird('duckling', P8(0xffe04a, 0xfff2a0, 0xffc82a, horn=0xff9a2a), body=(.18, .17, .2), head=.24, beak='duck', bk=.09, legL=.06, tail='short', crest='tuft')),
 ('heron', lambda: bird('heron', P8(0xb8c8d8, 0xf4f8ff, 0x6a7a90, horn=0xffcc40), body=(.17, .16, .22), head=.2, beak='long', bk=.24, legL=.2, neck=.18, tail='short', crest='tuft')),
 ('owlet', lambda: bird('owlet', P8(0xb8946a, 0xf4e6c8, 0x8a6a48, horn=0xffb840), body=(.2, .2, .2), head=.27, beak='cone', bk=.04, legL=.05, tail='short', owl=True, tufts=True, eyeYaw=28, eyePitch=12, eye=.08)),
 ('snowowl', lambda: bird('snowowl', P8(0xf8faff, 0xffffff, 0xd8dce8, dark=0x2a2a3a, horn=0x3a3a3a), body=(.22, .22, .22), head=.29, beak='cone', bk=.04, legL=.05, tail='short', owl=True, tufts=True, eyeYaw=28, eyePitch=12, eye=.085,
                          bslot=lambda p: DARK if math.sin(p.x * 40) * math.sin(p.y * 37 + 1) * math.sin(p.z * 33) > .5 and p.z < .1 else BASE)),
 ('parrot', lambda: bird('parrot', P8(0x2ad84a, 0xffe04a, 0xff3a3a, horn=0x3a3a40), body=(.18, .19, .2), head=.24, beak='parrot', bk=.1, legL=.07, tail='plume', crest='tuft', ws=1.1, upright=1)),
 ('toucan', lambda: bird('toucan', P8(0x1e1e24, 0xfff4d0, 0xff4a2a, dark=0x1a1a1a, horn=0xffa81a), body=(.18, .19, .21), head=.23, beak='big', bk=.24, legL=.07, tail='short', upright=1,
                          hslot=lambda p: BELLY if p.z > .1 and p.y < .2 else BASE)),
 ('penguin', lambda: bird('penguin', P8(0x22263a, 0xffffff, 0xffb02a, horn=0xff9a2a), body=(.2, .24, .19), head=.24, beak='cone', bk=.07, legL=.04, wing='flipper', tail='stub', upright=1,
                          hslot=lambda p: BELLY if p.z > .1 and p.y < .22 and abs(p.x) < .17 else ACC if abs(p.x) > .17 and p.y < .1 and p.z > -.05 else BASE)),
 ('gobbler', lambda: bird('gobbler', P8(0x7a4a2a, 0xa86a3a, 0xe8a050, horn=0xffcc40, blush=0xff3a3a, extra=0x9ab8ff), body=(.24, .22, .24), head=.21, beak='cone', bk=.06, legL=.09, tail='fan', wattle=True,
                          hslot=lambda p: EXTRA)),
 ('eagle', lambda: bird('eagle', P8(0x6a4a2a, 0x8a6440, 0xffffff, horn=0xffcc30), body=(.21, .22, .23), head=.24, beak='hook', bk=.12, legL=.08, tail='short', ws=1.35,
                         hslot=lambda p: ACC)),
 ('phoenix', lambda: bird('phoenix', P8(0xff5a1a, 0xffd04a, 0xff9a2a, horn=0xffe8a0, glow=0xffe04a), body=(.2, .2, .22), head=.24, beak='hook', bk=.09, legL=.08, tail='plume', crest='flame', ws=1.4,
                           glow=1.2, fly=.15, bslot=lambda p: GLOW if p.z > .08 and p.y < .1 else BASE)),
]


# ================================================================ bugs
def bug_leg(L, th=.022, kind='thin'):
    def build():
        name = 'gleg%d' % len(SHARED)
        if kind == 'hop':       # a cricket's big folded jumping leg
            pcs = [tube([(0, 0, 0), (.06, .1, -.08), (.09, .02, -.2), (.1, -L + .01, -.16)], [th * 1.6, th * 1.4, th, th * .8])]
        else:
            pcs = [tube([(0, 0, 0), (L * .45, L * .25, 0), (L * .62, -L + .03, .02)], [th * 1.5, th * 1.25, th * 1.0]),
                   sph((L * .45, L * .25, 0), th * 1.45), sph((L * .64, -L + .02, .035), (th * 1.3, th * .8, th * 1.6))]
        return part(name, [(DARK, fuse(pcs, .005, 6))], tris=90)
    return shared(('gleg', round(L, 3), round(th, 3), kind), build)

def bug(id, pal, body=(.16, .14, .22), head=.21, wings='clear', stripes=False, glow=False, mand=False, hop=False, shell=False, sting=False, legL=.12, fly=0.0, **meta):
    bw, bh, bl = body; hr = head
    bodyY = legL + bh * .55
    hc = Vector((0, hr * .55, hr * .3))
    def bslot(p):
        if glow and p.z < -bl * .15: return GLOW
        if stripes and p.z < bl * .2 and math.sin(p.z * 34) > .2: return DARK
        if p.y < -bh * .45: return BELLY
        return BASE
    bpcs = [sph((0, 0, -bl * .25), (bw, bh, bl * .75)), sph((0, bh * .05, bl * .5), (bw * .75, bh * .75, bl * .38))]
    bex = []
    if sting: bex.append((DARK, cone((0, -bh * .1, -bl * .95), (0, -.2, -1), .035, .1, seg=6)))
    bname = organic(id + 'Body', bpcs, bslot, tris=300, voxel=.011, extra=bex)
    hpcs = [sph(hc, (hr * 1.05, hr * .95, hr))]
    hex_ = [(DARK, tube([(s * hr * .3, hc.y + hr * .7, hc.z + hr * .3), (s * hr * .5, hc.y + hr * 1.3, hc.z + hr * .45), (s * hr * .75, hc.y + hr * 1.6, hc.z + hr * .3)], [.014, .012, .01])) for s in (1, -1)]
    hex_ += [(GLOW if glow else DARK, sph((s * hr * .75, hc.y + hr * 1.62, hc.z + hr * .28), .035)) for s in (1, -1)]
    if mand:
        for s in (1, -1):
            hex_.append((HORN, tube([(s * hr * .35, hc.y - hr * .2, hc.z + hr * .7), (s * hr * .55, hc.y - hr * .1, hc.z + hr * 1.4), (s * hr * .25, hc.y, hc.z + hr * 2.0), (s * hr * .05, hc.y + hr * .05, hc.z + hr * 1.9)],
                                    [hr * .14, hr * .12, hr * .09, hr * .04])))
    else:
        hex_.append((BLUSH, sph((0, hc.y - hr * .35, hc.z + hr * .85), (hr * .18, hr * .1, hr * .1))))
    hname = organic(id + 'Head', hpcs, BASE, tris=320, voxel=.01, extra=hex_, xt=220)
    if glow: meta.setdefault('glow', 1.6)
    r = Rig(id, pal, round(bodyY + bh + hr * 2.2, 3), fly=fly, **meta)
    r.node('body', bname, None, (0, bodyY, 0), 'body')
    if shell:
        sh = organic(id + 'Shell', [sph((0, 0, 0), (bw * 1.08, bh * .85, bl * .8), fn=lambda p: Vector((p.x, max(p.y, -.25), p.z)))],
                     lambda p: DARK if abs(p.x) < .01 else ACC, tris=240, voxel=.01)
        r.node('shell', sh, 'body', (0, bh * .3, -bl * .25), 'shell')
    r.node('head', hname, 'body', (0, bh * .2, bl * .75), 'head')
    if wings:
        out = [(0, 0, 0), (.06, .02, -.04), (.14, .03, -.16), (.13, .02, -.26), (.07, .01, -.24), (.02, 0, -.1)]
        wg = part(id + 'Wing', [(EXTRA if wings == 'clear' else ACC, fin(out, .012, sub=1, bend=lambda p: Vector((p.x, p.y + p.x * .6, p.z))))], tris=80)
        r.node('wing', wg, 'body', (bw * .3, bh * .8, bl * .25), 'wing', mirror=True, rot=(0, 0, .2))
    ll = bug_leg(legL + bh * .3)
    r.node('legF', ll, 'body', (bw * .7, -bh * .5, bl * .45), 'legF', mirror=True, rot=(0, -.5, 0))
    r.node('legM', ll, 'body', (bw * .75, -bh * .55, bl * .1), 'legM', mirror=True, rot=(0, 0, 0))
    r.node('legB', bug_leg(legL + bh * .3, .028, 'hop') if hop else ll, 'body', (bw * .7, -bh * .5, -bl * .2), 'legB', mirror=True, rot=(0, .45 if not hop else 0, 0))
    r.eye('head', tuple(hc), 38, 12, hr * .3)
    return r

BUGS = [
 ('bee', lambda: bug('bee', P8(0xffcf2a, 0xffe680, 0x2a2a2a, dark=0x2a2420, extra=0xe8f4ff), body=(.15, .14, .19), head=.2, stripes=True, sting=True, fly=.35)),
 ('cricket', lambda: bug('cricket', P8(0x7aa83a, 0xc8e080, 0x4a7a22, dark=0x2a3a14, extra=0x9ac85a), body=(.14, .12, .23), head=.19, wings='solid', hop=True, legL=.1)),
 ('firefly', lambda: bug('firefly', P8(0x3a3a4a, 0x5a5a6a, 0x2a2a34, dark=0x1a1a22, glow=0xd8ff4a, extra=0xd8e8ff), body=(.13, .12, .19), head=.18, glow=True, fly=.35)),
 ('stag', lambda: bug('stag', P8(0x3a2a5a, 0x5a4a7a, 0x5e3ec8, dark=0x1a1228, horn=0xb89aff), body=(.18, .14, .24), head=.21, wings=None, mand=True, shell=True, legL=.11)),
]

# ================================================================ reptiles, amphibians and other critters
def lizard(id, pal, body=(.18, .12, .3), head=.22, snout=.08, legL=.09, tail='lizard', tl=1.0, frills=False, casque=False, teeth=False, toes=True, pat=(),
           eyeYaw=40, eyePitch=18, eye=None, hslot=None, tslot=None, tth=1.0, plates=False, **meta):
    bw, bh, bl = body; hr = head
    bodyY = legL + bh * .7
    hc = Vector((0, hr * .45, hr * .35))
    def bdef(p):
        if 'spots' in pat and p.y > -.02 and math.sin(p.x * 40) * math.sin(p.z * 37 + 1) > .45: return ACC
        if 'bands' in pat and p.y > -.02 and math.sin(p.z * 22) > .5: return ACC
        if p.y < -bh * .35: return BELLY
        return BASE
    bpcs = [sph((0, 0, 0), (bw, bh, bl), fn=lambda p: Vector((p.x, p.y * (1 - .15 * abs(p.z)), p.z)))]
    bex = []
    if plates:
        for k in range(6):
            z = bl * (.55 - k * .22)
            for sx in (-1, 0, 1):
                bex.append((ACC, sph((sx * bw * .45, bh * .85 - abs(sx) * .03, z), (.05, .03, .05), seg=8, rings=5)))
    bname = organic(id + 'Body', bpcs, bdef, tris=300, voxel=.012, extra=bex)
    hpcs = [sph(hc, (hr * 1.0, hr * .8, hr * .95)), sph((0, hc.y - hr * .12, hc.z + hr * .6 + snout * .5), (hr * .7, hr * .48, hr * .45 + snout))]
    hex_ = [(DARK, sph((s * hr * .2, hc.y + hr * .1, hc.z + hr * 1.0 + snout * 1.4), (hr * .05, hr * .04, hr * .03))) for s in (1, -1)]
    if casque: hpcs.append(sph((0, hc.y + hr * .55, hc.z - hr * .3), (hr * .22, hr * .55, hr * .6)))
    if teeth:
        for s in (1, -1):
            for k in range(3):
                hex_.append((HORN, cone((s * hr * .45, hc.y - hr * .3, hc.z + hr * .4 + k * snout * .45), (0, -1, 0), hr * .06, hr * .14, seg=5)))
    if frills:      # axolotl gill fronds are their own nodes; here the smile
        pass
    hex_.append((BLUSH, sph((hr * .55, hc.y - hr * .2, hc.z + hr * .45), (hr * .12, hr * .07, hr * .06), rot=(0, .8, 0))))
    hex_.append((BLUSH, sph((-hr * .55, hc.y - hr * .2, hc.z + hr * .45), (hr * .12, hr * .07, hr * .06), rot=(0, -.8, 0))))
    def hdef(p):
        if p.y < hc.y - hr * .3: return BELLY
        return BASE
    hname = organic(id + 'Head', hpcs, hslot or hdef, tris=340, voxel=.011, extra=hex_)
    r = Rig(id, pal, round(bodyY + bh + hr * 1.4, 3), **meta)
    r.node('body', bname, None, (0, bodyY, 0), 'body')
    r.node('head', hname, 'body', (0, bh * .25, bl * .85), 'head')
    def sprawl():
        name = 'sleg%d' % len(SHARED)
        L = legL + bh * .3
        pcs = [tube([(0, 0, 0), (.08, -.02, .01), (.11, -L + .02, .03)], [.045, .04, .038])]
        ex = []
        if toes:
            for a in (-.6, 0, .6):
                ex.append((BELLY, sph((.11 + math.sin(a) * .03, -L + .014, .035 + math.cos(a) * .025), (.026, .016, .03), seg=8, rings=5)))
        return organic(name, pcs, BASE, tris=100, voxel=.009, extra=ex, xt=60)
    lg = shared(('sprawl', round(legL, 3), round(bh, 3), toes), sprawl)
    r.node('legF', lg, 'body', (bw * .75, -bh * .3, bl * .5), 'legF', mirror=True)
    r.node('legB', lg, 'body', (bw * .75, -bh * .3, -bl * .45), 'legB', mirror=True)
    tg = tailgeo(id + 'Tail', tail, tl, tslot, tth)
    r.node('tail', tg, 'body', (0, -bh * .05, -bl * .85), 'tail')
    r.eye('head', tuple(hc), eyeYaw, eyePitch, eye or hr * .27)
    return r

def frog():
    pal = P8(0x5ad04a, 0xf0f0a0, 0x3a9a2a, dark=0x1e3a14)
    body = organic('frogBody', [sph((0, 0, 0), (.24, .17, .22), fn=lambda p: Vector((p.x * (1 + .15 * sm(0, -1, p.y)), p.y, p.z)))],
                   lambda p: BELLY if p.y < -.04 and p.z > -.05 else ACC if math.sin(p.x * 30) * math.sin(p.z * 28) > .55 and p.y > .05 else BASE, tris=300)
    head = organic('frogHead', [sph((0, .1, .12), (.27, .19, .22)), sph((.15, .24, .12), (.1, .1, .1)), sph((-.15, .24, .12), (.1, .1, .1))],
                   lambda p: BELLY if p.y < .04 else BASE, tris=360,
                   extra=[(BLUSH, sph((s * .2, .05, .3), (.05, .03, .03), rot=(0, s * .6, 0))) for s in (1, -1)] + [(DARK, torus((0, .01, .3), .08, .008, rot=(1.3, 0, 0), seg=16, rseg=5))])
    legF = organic('frogArm', [tube([(0, 0, 0), (.03, -.06, .04), (.04, -.11, .06)], [.04, .035, .03]), sph((.05, -.12, .08), (.045, .015, .045))], lambda p: BASE, tris=100)
    legB = organic('frogLeg', [tube([(0, 0, 0), (.1, -.03, .06), (.12, -.08, -.05), (.12, -.12, .04)], [.07, .06, .045, .035]), sph((.12, -.125, .08), (.06, .015, .07))], lambda p: BASE, tris=140)
    r = Rig('frog', pal, .62)
    r.node('body', body, None, (0, .17, 0), 'body')
    r.node('head', head, 'body', (0, .06, .12), 'head')
    r.node('legF', legF, 'body', (.13, -.04, .14), 'legF', mirror=True)
    r.node('legB', legB, 'body', (.17, -.05, -.08), 'legB', mirror=True)
    r.eye('head', (.15, .24, .12), 25, 25, .075, twin=False)

def crab():
    pal = P8(0xff6a4a, 0xffd0b0, 0xff8a6a, dark=0x5a1a10)
    body = organic('crabBody', [sph((0, 0, 0), (.3, .15, .24), fn=lambda p: Vector((p.x, p.y * (1 - .3 * sm(0, -1, p.y)), p.z)))],
                   lambda p: BELLY if p.y < -.03 else ACC if math.sin(p.x * 40) * math.sin(p.z * 40) > .6 else BASE, tris=300,
                   extra=[(BLUSH, sph((s * .17, -.0, .2), (.05, .03, .02), rot=(0, s * .4, 0))) for s in (1, -1)] + [(DARK, torus((0, -.02, .23), .05, .007, rot=(1.4, 0, 0), seg=14, rseg=5))])
    stalk = organic('crabStalk', [tube([(0, 0, 0), (.01, .1, .01), (.01, .14, .01)], [.025, .02, .02]), sph((.01, .17, .02), .055)], lambda p: BASE, tris=120)
    claw = organic('crabClaw', [tube([(0, 0, 0), (.1, .02, .06), (.16, .04, .14)], [.05, .045, .05]), sph((.19, .06, .24), (.1, .08, .12))], lambda p: ACC if p.z > .26 else BASE, tris=200,
                   extra=[(BASE, cone((.16, .03, .3), (.2, -.1, 1), .045, .13, seg=8))])
    leg = organic('crabLeg', [tube([(0, 0, 0), (.1, .05, 0), (.17, -.08, 0)], [.028, .024, .015])], lambda p: BASE, tris=90)
    r = Rig('crab', pal, .55)
    r.node('body', body, None, (0, .2, 0), 'body')
    r.node('stalk', stalk, 'body', (.08, .1, .14), 'stalk', mirror=True)
    r.node('claw', claw, 'body', (.22, -.02, .12), 'claw', mirror=True)
    for k, z in enumerate((.02, -.08, -.17)):
        r.node('leg%d' % k, leg, 'body', (.26, -.05, z), ('legF', 'legM', 'legB')[k], mirror=True, rot=(0, -.3 + k * .3, 0))
    r.eyes.append({'n': 'stalk', 'at': [.01, .19, .055], 'd': [.1, .2, 1], 'r': .045}); r.eyes.append({'n': 'stalkR', 'at': [.01, .19, .055], 'd': [-.1, .2, 1], 'r': .045})

def snail():
    pal = P8(0xd8c098, 0xf0e2c4, 0x7ab84a, dark=0x5a3a1e, extra=0xc87a4a)
    body = organic('snailBody', [tube([(0, 0, -.28), (0, .02, -.05), (0, .05, .15), (0, .16, .25)], [(.11, .06), .12, .12, .13])],
                   lambda p: BELLY if p.y < -.02 else BASE, tris=300, extra=[(BLUSH, sph((s * .1, .14, .34), (.035, .02, .02), rot=(0, s * .5, 0))) for s in (1, -1)])
    pts = []
    for i in range(30):
        a = i * .42; rr = .2 * math.exp(-a * .12)
        pts.append((0, .2 + math.sin(a) * rr, -.02 + math.cos(a) * rr * -1))
    shell = organic('snailShell', [tube(pts, [max(.03, .14 * math.exp(-i * .42 * .12)) for i in range(30)])],
                    lambda p: EXTRA if math.sin(math.atan2(p.y - .2, p.z + .02) * 3 + (p - Vector((0, .2, -.02))).length * 40) > .3 else ACC, tris=420, voxel=.011)
    stalk = organic('snailStalk', [tube([(0, 0, 0), (.02, .09, .02), (.03, .14, .03)], [.02, .017, .015]), sph((.03, .16, .035), .04)], lambda p: BASE, tris=90)
    r = Rig('snail', pal, .6)
    r.node('body', body, None, (0, .07, 0), 'body')
    r.node('shell', shell, 'body', (0, -.02, -.08), 'shell')
    r.node('stalk', stalk, 'body', (.05, .22, .24), 'stalk', mirror=True)
    r.eyes.append({'n': 'stalk', 'at': [.03, .17, .06], 'd': [.15, .2, 1], 'r': .035}); r.eyes.append({'n': 'stalkR', 'at': [.03, .17, .06], 'd': [-.15, .2, 1], 'r': .035})

def tortoise():
    pal = P8(0x8ab85a, 0xd8e8a0, 0x6a8a3a, dark=0x3a2a14, horn=0xb88a4a, extra=0x9a6a3a)
    def hexes(p):
        a = math.atan2(p.x, p.z) * 3; b = p.y * 14
        if p.y < .02: return HORN
        return DARK if (abs(math.sin(a + (b // 1) * .5)) < .12 or abs(math.sin(b * PI)) < .1) else EXTRA
    shell = organic('tortShell', [sph((0, 0, 0), (.3, .22, .32), fn=lambda p: Vector((p.x, max(p.y, -.15), p.z)))], hexes, tris=420, voxel=.012)
    body = organic('tortBody', [sph((0, 0, 0), (.24, .1, .26))], lambda p: BELLY, tris=160)
    head = organic('tortHead', [sph((0, .1, .1), (.17, .15, .17)), tube([(0, -.02, -.05), (0, .04, .05)], [.08, .1])], lambda p: BELLY if p.y < .04 and p.z > .1 else BASE, tris=320,
                   extra=[(BLUSH, sph((s * .1, .06, .24), (.03, .02, .02), rot=(0, s * .6, 0))) for s in (1, -1)])
    leg = leg_geo(.1, .06, BASE)
    tail = organic('tortTail', [tube([(0, 0, 0), (0, -.02, -.08)], [.04, .01])], lambda p: BASE, tris=60)
    r = Rig('tortoise', pal, .65)
    r.node('body', body, None, (0, .14, 0), 'body')
    r.node('shell', shell, 'body', (0, .05, 0), 'shell')
    r.node('head', head, 'body', (0, .02, .3), 'head')
    r.node('legF', leg, 'body', (.17, -.01, .16), 'legF', mirror=True)
    r.node('legB', leg, 'body', (.17, -.01, -.16), 'legB', mirror=True)
    r.node('tail', tail, 'body', (0, 0, -.27), 'tail')
    r.eye('head', (0, .1, .1), 38, 12, .055)

def fish(id, pal, body=(.22, .22, .28), kind='puffer', fly=.18, **meta):
    bw, bh, bl = body
    ex = []
    if kind == 'puffer':
        import random
        R = random.Random(3)
        for k in range(36):
            a = R.uniform(0, 2 * PI); e = R.uniform(-1.2, 1.2)
            d = Vector((math.cos(e) * math.sin(a), math.sin(e), math.cos(e) * math.cos(a)))
            if d.z > .75: continue
            ex.append((HORN, cone(Vector((d.x * bw, d.y * bh, d.z * bl)) * .9, d, .025, .08, seg=5)))
        bpcs = [sph((0, 0, 0), (bw, bh, bl))]
        slot = lambda p: BELLY if p.y < -.05 else ACC if math.sin(p.x * 30) * math.sin(p.z * 30 + 1) > .6 and p.y > .1 else BASE
        ex.append((BLUSH, torus((0, -.03, bl * .97), .045, .02, rot=(1.57, 0, 0), seg=14, rseg=6)))
    elif kind == 'shark':
        bpcs = [sph((0, 0, 0), (bw, bh, bl), fn=lambda p: Vector((p.x * (1 - .35 * sm(-.2, -1, p.z)), p.y * (1 - .3 * sm(-.2, -1, p.z)), p.z)))]
        ex.append((BASE, fin([(0, bh * .7, .05), (0, bh * 1.35, -.1), (0, bh * .85, -.15)], .03, sub=1)))
        slot = lambda p: BELLY if p.y < -.02 * bh * 10 * .1 and p.y < -bh * .1 else BASE
        for k in range(5):
            ex.append((HORN, cone(((k - 2) * .035, -bh * .32, bl * .86), (0, 1, .3), .016, .04, seg=4)))
        ex.append((DARK, torus((0, -bh * .28, bl * .84), .07, .01, rot=(1.2, 0, 0), seg=16, rseg=5)))
    else:                        # whale
        bpcs = [sph((0, 0, 0), (bw, bh, bl), fn=lambda p: Vector((p.x * (1 - .45 * sm(-.1, -1, p.z)), p.y * (1 - .4 * sm(-.1, -1, p.z)) - .1 * sm(-.2, -1, p.z), p.z)))]
        slot = lambda p: (BELLY if math.sin(p.x * 60) > -.2 else ACC) if p.y < -bh * .3 else BASE
        ex.append((BLUSH, sph((bw * .62, -bh * .15, bl * .62), (.04, .025, .03), rot=(0, .8, 0))))
        ex.append((BLUSH, sph((-bw * .62, -bh * .15, bl * .62), (.04, .025, .03), rot=(0, -.8, 0))))
    bname = organic(id + 'Body', bpcs, slot, tris=420, voxel=.013, extra=ex, xt=260)
    finO = [(0, 0, 0), (.08, -.02, -.02), (.16, -.05, -.1), (.1, -.03, -.12), (.02, 0, -.06)]
    fg = part(id + 'Fin', [(ACC if kind != 'whale' else BASE, fin(finO, .025, sub=1, bend=lambda p: Vector((p.x * (1.4 if kind == 'whale' else 1), p.y, p.z))))], tris=80)
    if kind == 'whale':
        tO = [(0, 0, 0), (.1, .02, -.08), (.22, .05, -.12), (.18, .0, -.04), (.06, 0, .0), (-.06, 0, 0), (-.18, 0, -.04), (-.22, .05, -.12), (-.1, .02, -.08)]
        tg = part(id + 'Tail', [(BASE, tube([(0, 0, .1), (0, 0, -.02)], [.08, .05])), (BASE, fin(tO, .03, sub=2))], tris=160)
    else:
        tO = [(0, 0, 0), (0, .12, -.12), (0, .05, -.07), (0, -.05, -.07), (0, -.12, -.12)]
        tg = part(id + 'Tail', [(ACC, fin(tO, .025, sub=2)), (BASE, tube([(0, 0, .06), (0, 0, -.02)], [.06, .03]))], tris=120)
    r = Rig(id, pal, round(bh * 2 + fly + .05, 3), fly=fly, **meta)
    r.node('body', bname, None, (0, bh + .02, 0), 'body')
    r.node('fin', fg, 'body', (bw * .85, -bh * .2, bl * .2), 'fin', mirror=True, rot=(0, 0, -.3))
    r.node('tail', tg, 'body', (0, 0 if kind != 'whale' else bh * .05, -bl * .98), 'tail')
    r.eye('body', (0, 0, 0), 40 if kind != 'whale' else 48, 12 if kind != 'whale' else 4, .075 if kind != 'whale' else .07)
    return r

def axolotl():
    r = lizard('axolotl', P8(0xffb0cc, 0xffd8e4, 0xff6a9a, dark=0x6a2a3a, extra=0xff7aa8), body=(.17, .12, .28), head=.26, snout=.02, legL=.07, tail='lizard', tl=.9, tth=1.2,
               eyeYaw=48, eyePitch=10, toes=True, tslot=lambda p: ACC if p.y > .04 else BASE)
    gill = part('axoGill', [(ACC, tube([(0, 0, 0), (.05, .06, -.02), (.09, .12, -.06)], [.022, .018, .012], sub=1))] +
                [(EXTRA, sph((.05 + k * .015, .06 + k * .02, -.02 - k * .02), (.03, .012, .018), rot=(0, 0, .6), seg=8, rings=5)) for k in range(3)], tris=120)
    for k, a in enumerate((.5, 0, -.5)):
        r.node('gill%d' % k, gill, 'head', (.2, .1 + k * .06, .2 - k * .02), 'crest', mirror=True, rot=(a, 0, -.6 + k * .4))

def ape(id, pal, big=False, **meta):
    s = 1.25 if big else 1.0
    bw, bh, bl = .22 * s, .2 * s, .17 * s
    body = organic(id + 'Body', [sph((0, 0, 0), (bw, bh, bl), fn=lambda p: Vector((p.x * (1 + .15 * sm(0, 1, p.y)), p.y, p.z)))],
                   lambda p: BELLY if p.z > bl * .4 and abs(p.x) < bw * .55 and p.y < bh * .5 else BASE, tris=300)
    hr = .26 * (1.05 if big else 1)
    hc = Vector((0, hr * .7, hr * .1))
    hpcs = [sph(hc, (hr * 1.02, hr * .95, hr * .92)), sph((0, hc.y - hr * .22, hc.z + hr * .65), (hr * .55, hr * .36, hr * .32))]
    if big: hpcs.append(sph((0, hc.y + hr * .45, hc.z + hr * .45), (hr * .7, hr * .18, hr * .25)))
    hex_ = [(BELLY, sph((s2 * hr * .95, hc.y, hc.z - .02), (hr * .2, hr * .22, hr * .1), rot=(0, s2 * 1.2, 0))) for s2 in (1, -1)]
    hex_ += [(DARK, sph((s2 * hr * .1, hc.y - hr * .1, hc.z + hr * .95), (hr * .04, hr * .03, hr * .02))) for s2 in (1, -1)]
    head = organic(id + 'Head', hpcs, lambda p: BELLY if (p - hc).z > hr * .4 and (p - hc).y < hr * .3 and not (big and (p - hc).y > hr * .3) else BASE, tris=380, extra=hex_)
    arm = organic(id + 'Arm', [tube([(0, 0, 0), (.04 * s, -.12 * s, .02), (.05 * s, -.24 * s, .05)], [.07 * s, .06 * s, .055 * s]), sph((.05 * s, -.27 * s, .07), (.07 * s, .05 * s, .07 * s))],
                  lambda p: BELLY if p.y < -.24 * s else BASE, tris=130)
    leg = leg_geo(.12 * s, .065 * s, BELLY)
    r = Rig(id, pal, round(.12 * s + bh * 2 + hr * 1.6, 3), **meta)
    r.node('body', body, None, (0, .12 * s + bh * .8, 0), 'body')
    r.node('head', head, 'body', (0, bh * .75, bl * .15), 'head')
    r.node('arm', arm, 'body', (bw * .95, bh * .45, bl * .1), 'arm', mirror=True)
    r.node('leg', leg, 'body', (bw * .45, -bh * .5 + (.12 * s + bh * .8 - bh * .5 - .12 * s) * 0, 0), 'leg', mirror=True)
    if not big:
        tg = tailgeo(id + 'Tail', 'long', 1.4)
        r.node('tail', tg, 'body', (0, -bh * .4, -bl * .85), 'tail')
    r.eye('head', tuple(hc), 26, 10, hr * .22)
    return r

def scorpion():
    pal = P8(0xd8843a, 0xf0c080, 0xb85a2a, dark=0x3a1a0a, horn=0x4a2a1a)
    body = organic('scorpBody', [sph((0, 0, 0), (.2, .11, .26))], lambda p: BELLY if p.y < -.02 else ACC if math.sin(p.z * 30) > .6 else BASE, tris=280,
                   extra=[(BLUSH, sph((s * .12, .02, .23), (.03, .02, .015), rot=(0, s * .5, 0))) for s in (1, -1)])
    pts = [(0, 0, 0), (0, .08, -.1), (0, .2, -.14), (0, .32, -.08), (0, .38, .04), (0, .36, .12)]
    tail = organic('scorpTail', [sph(p, .07 - i * .006, seg=12, rings=8) for i, p in enumerate(pts)], lambda p: ACC if p.y > .3 else BASE, tris=300,
                   extra=[(HORN, cone((0, .33, .16), (0, -.6, .5), .035, .1, seg=6))])
    claw = organic('scorpClaw', [tube([(0, 0, 0), (.07, .01, .08), (.1, .02, .16)], [.04, .035, .04]), sph((.12, .03, .24), (.075, .05, .09))], lambda p: ACC if p.z > .27 else BASE, tris=180,
                   extra=[(BASE, cone((.1, .02, .28), (.2, -.05, 1), .035, .1, seg=6))])
    leg = bug_leg(.12, .02)
    r = Rig('scorpion', pal, .62)
    r.node('body', body, None, (0, .13, 0), 'body')
    r.node('tail', tail, 'body', (0, .03, -.24), 'sting')
    r.node('claw', claw, 'body', (.13, -.01, .18), 'claw', mirror=True)
    for k, z in enumerate((.08, -.02, -.12)):
        r.node('leg%d' % k, leg, 'body', (.17, -.04, z), ('legF', 'legM', 'legB')[k], mirror=True, rot=(0, -.3 + k * .3, 0))
    r.eye('body', (0, 0, 0), 22, 25, .055)

def python():
    pal = P8(0x6a9a2a, 0xe8d84a, 0x3e6a1a, dark=0x1e3a0e)
    pts = []
    for i in range(26):
        a = i / 25 * 2.4 * PI; rr = .26 - i * .006
        pts.append((math.sin(a) * rr, .07 + i * .006, math.cos(a) * rr - .02))
    pts.append((0, .2, .08)); pts.append((0, .3, .12))
    body = organic('pyBody', [tube(pts, [.07 + .03 * math.sin(i / 27 * PI) for i in range(28)])],
                   lambda p: BELLY if p.y < .05 else ACC if math.sin(p.x * 24) * math.sin(p.z * 24) > .3 else BASE, tris=480, voxel=.012)
    head = organic('pyHead', [sph((0, .05, .06), (.13, .1, .15)), sph((0, .03, .16), (.1, .07, .08))], lambda p: BELLY if p.y < .0 else BASE, tris=280,
                   extra=[(BLUSH, tube([(0, -.01, .22), (0, -.02, .3), (.02, -.03, .34)], [.01, .008, .005], sub=1)), (BLUSH, tube([(0, -.02, .3), (-.02, -.03, .34)], [.008, .005], sub=1))])
    r = Rig('python', pal, .62)
    r.node('body', body, None, (0, 0, 0), 'body')
    r.node('head', head, 'body', (0, .32, .14), 'head')
    r.eye('head', (0, .05, .06), 42, 22, .05)

def kraken():
    pal = P8(0xa83a8a, 0xffb0e0, 0xd86ab8, dark=0x3a0a2a, glow=0xff9ae8)
    head = organic('krakHead', [sph((0, .1, -.05), (.3, .32, .3), fn=lambda p: Vector((p.x, p.y, p.z - .25 * sm(0, 1, p.y))))],
                   lambda p: ACC if math.sin(p.x * 30) * math.sin(p.y * 28) * math.sin(p.z * 26) > .4 else BASE, tris=420,
                   extra=[(BLUSH, sph((s * .2, -.05, .25), (.05, .03, .02), rot=(0, s * .6, 0))) for s in (1, -1)])
    ten = organic('krakTent', [tube([(0, 0, 0), (.0, -.08, .08), (0, -.1, .2), (0, -.05, .3), (0, .03, .32)], [.07, .06, .045, .03, .015])],
                  lambda p: BELLY if p.x < -.01 or p.y < -.09 else BASE, tris=150)
    r = Rig('kraken', pal, 1.0, fly=.12)
    r.node('body', head, None, (0, .42, 0), 'body')
    for k in range(8):
        a = k / 8 * 2 * PI + PI / 8
        r.node('t%d' % k, ten, 'body', (math.sin(a) * .2, -.18, math.cos(a) * .2), 'tendril', rot=(0, a, 0))
    r.eye('body', (0, 0, 0), 26, 0, .085)

OTHERS = [
 ('frog', frog), ('crab', crab), ('snail', snail), ('tortoise', tortoise),
 ('gecko', lambda: lizard('gecko', P8(0x4ad8a0, 0xd8ffe8, 0xffe04a, dark=0x1e5a3a), body=(.15, .1, .24), head=.22, snout=.03, pat=('spots',), eyeYaw=45, eyePitch=15, eye=.07)),
 ('croc', lambda: lizard('croc', P8(0x3a8a3a, 0xd8e8a0, 0x2a6a2a, dark=0x1a3a1a, horn=0xffffff), body=(.21, .12, .34), head=.22, snout=.2, teeth=True, plates=True, tl=1.2, tth=1.2, eyeYaw=30, eyePitch=30)),
 ('chameleon', lambda: lizard('chameleon', P8(0x4ac85a, 0xd8ff9a, 0xff6aa0, dark=0x1e4a22), body=(.15, .15, .22), head=.22, snout=.03, casque=True, tail='spiral', tl=1.2, pat=('bands',), eyeYaw=60, eyePitch=10, eye=.07, legL=.12)),
 ('axolotl', axolotl),
 ('puffer', lambda: fish('puffer', P8(0xf0d070, 0xffffff, 0xc8a040, dark=0x5a4020, horn=0xfff4d8), body=(.24, .23, .25), kind='puffer')),
 ('shark', lambda: fish('shark', P8(0x6a8aa8, 0xf0f4f8, 0x5a7a98, dark=0x2a3040, horn=0xffffff), body=(.2, .19, .36), kind='shark')),
 ('whale', lambda: fish('whale', P8(0x3a5a9a, 0xd8e4f0, 0x9ab4d8, dark=0x1a2a4a), body=(.3, .27, .42), kind='whale', fly=.1)),
 ('gorilla', lambda: ape('gorilla', P8(0x3a3a42, 0x8a8a96, 0x2a2a30, dark=0x141418), big=True)),
 ('monkey', lambda: ape('monkey', P8(0xa86a3a, 0xf0d0a8, 0x7a4a24))),
 ('scorpion', scorpion), ('python', python), ('kraken', kraken),
]


# ================================================================ foods
def food(id, pal, pieces, h=.45, tris=420):
    """a food item: one rigid node standing on the ground; pieces [(slot, object)]."""
    name = part('food_' + id, pieces, tris=tris, sym=False)
    r = Rig('food_' + id, pal, h, food=1)
    r.node('body', name, None, (0, 0, 0), 'food')
    return r

def leaf3(c, r, slot=BASE, n=3, tilt=.25):
    out = []
    for k in range(n):
        a = k / n * 2 * PI
        o = fin([(0, 0, 0), (r * .55, .02, r * .35), (r, .04, 0), (r * .75, .03, -r * .45), (r * .3, .01, -r * .25)], .02, sub=1,
                bend=lambda p, a=a: Matrix.Rotation(a, 3, 'Y') @ Vector((p.x, p.y + tilt * p.x, p.z)) + Vector(c))
        out.append((slot, o))
    return out

def foods():
    F = []
    F.append(food('clover', P8(0x5ad04a, 0x8aee6a, 0x3a8a2a), [(ACC, tube([(0, 0, 0), (.02, .2, 0), (0, .34, .0)], [.02, .018, .016]))] +
             [(lambda p: BELLY if (p - Vector((0, .36, 0))).length < .09 else BASE, o) for _, o in leaf3((0, .35, 0), .17)], h=.45))
    F.append(food('goldclover', P8(0xffd34a, 0xfff0a0, 0xc89a20, glow=0xffe680), [(ACC, tube([(0, 0, 0), (.02, .2, 0), (0, .34, .0)], [.02, .018, .016]))] +
             [(GLOW, o) for _, o in leaf3((0, .35, 0), .17, n=4)], h=.45))
    hon = [(BASE, prism((math.cos(a) * .12 * (k > 0), .16, math.sin(a) * .12 * (k > 0)), .075, .3)) for k, a in enumerate([0, 0, 1.05, 2.1, 3.14, 4.19, 5.24])]
    hon += [(BELLY, sph((.04, .31, .02), (.05, .03, .05))), (BELLY, tube([(.1, .3, .07), (.11, .2, .09), (.11, .12, .09)], [.025, .02, .028]))]
    F.append(food('honey', P8(0xffc43a, 0xffe07a, 0xc87a10, glow=0xffd060), hon, h=.4))
    seeds = []
    import random
    R = random.Random(5)
    for k in range(14):
        a = R.uniform(0, 2 * PI); d = R.uniform(0, .14); y = .04 + R.uniform(0, .12) * (1 - d / .16)
        seeds.append((DARK if k % 3 else BASE, sph((math.cos(a) * d, y, math.sin(a) * d), (.035, .022, .055), rot=(R.uniform(-.5, .5), a, R.uniform(-.4, .4)), seg=8, rings=5)))
    F.append(food('seeds', P8(0xe8d8a0, 0xf6ecc8, 0xc8a860, dark=0x3a2a1a), seeds + [(ACC, cyl((0, 0, 0), (0, .03, 0), .19, .17, seg=16))], h=.3))
    car = []
    for k in (-1, 0, 1):
        x = k * .1
        car.append((BASE, cone((x, .44, k * .02), (k * .15, -1, 0), .07, .42, seg=10)))
        for j in (-.3, 0, .3): car.append((ACC, cone((x, .44, k * .02), (k * .2 + j, 1, j * .5), .025, .16, seg=5)))
    car.append((BELLY, torus((0, .3, 0), .13, .025, seg=16, rseg=6)))
    F.append(food('carrot', P8(0xff8a2a, 0xe84a3a, 0x4ab83a), car, h=.6))
    ck = [(BASE, cyl((0, .03, 0), (0, .1, 0), .22, .21, seg=20))]
    for k in range(6):
        a = k * 1.1; d = .06 + (k % 3) * .045
        ck.append((DARK, sph((math.cos(a) * d, .1, math.sin(a) * d), (.03, .02, .03), seg=8, rings=5)))
    F.append(food('cookie', P8(0xd09050, 0xe8b878, 0xb07030, dark=0x4a2a1a), ck, h=.2))
    F.append(food('tea', P8(0x6ab04a, 0x9ad070, 0x3a7a2a), [(lambda p: BELLY if abs(p.x) < .012 else BASE, fin([(0, 0, -.2), (.08, 0, -.1), (.1, 0, .05), (0, 0, .22), (-.1, 0, .05), (-.08, 0, -.1)], .025, sub=2,
             bend=lambda p: Vector((p.x, .12 + .4 * p.x * p.x + .1 * p.z, p.z))))], h=.25))
    F.append(food('acorn', P8(0xb07a3a, 0xd8a868, 0x8a8a9a, dark=0x3a2a1e), [(BASE, sph((0, .17, 0), (.15, .17, .15), fn=lambda p: Vector((p.x * (1 - .35 * sm(0, -1, p.y)), p.y, p.z * (1 - .35 * sm(0, -1, p.y)))))),
             (ACC, sph((0, .27, 0), (.17, .09, .17), fn=lambda p: Vector((p.x, max(p.y, -.3), p.z)))), (DARK, cyl((0, .33, 0), (.01, .4, 0), .02, .015, seg=6))], h=.45))
    F.append(food('rice', P8(0xf8f8f4, 0xffffff, 0x1a3a2a, blush=0xff8aa0), [(BASE, sph((0, .18, 0), (.2, .18, .12), fn=lambda p: Vector((p.x * (1 - .5 * sm(-.4, 1, p.y)), p.y, p.z)))),
             (ACC, box((0, .07, 0), (.22, .14, .26))), (BLUSH, sph((0, .22, .1), (.035, .035, .02)))], h=.38))
    F.append(food('chili', P8(0xff3a2a, 0xff8a6a, 0x3ab84a), [(BASE, tube([(-.15, .12, 0), (-.05, .15, 0), (.08, .12, 0), (.18, .06, 0), (.22, .03, 0)], [.06, .07, .055, .035, .01])),
             (ACC, tube([(-.13, .12, 0), (-.2, .15, 0), (-.23, .22, 0)], [.035, .022, .015]))], h=.3))
    F.append(food('shroom', P8(0xf0e8ff, 0xffffff, 0x8a6aff, glow=0xb89aff), [(BASE, cyl((0, 0, 0), (0, .22, 0), .07, .06, seg=12)),
             (lambda p: BELLY if math.sin(p.x * 40) * math.sin(p.z * 40) > .7 else GLOW, sph((0, .25, 0), (.22, .14, .22), fn=lambda p: Vector((p.x, max(p.y, -.15), p.z))))], h=.4))
    pl = [(BELLY, cyl((0, .02, 0), (0, .05, 0), .3, .26, seg=24))]
    pl += [(BASE, sph((-.12, .1, .02), .07)), (ACC, sph((.1, .1, .06), .06)), (EXTRA, sph((.03, .1, -.12), .065)), (DARK, sph((.07, .17, -.03), .05))]
    F.append(food('platter', P8(0xff3a4a, 0xf8f8f4, 0xffd04a, dark=0xc88a4a, extra=0x5ad04a), pl, h=.25))
    F.append(food('bun', P8(0xd8904a, 0xf0c080, 0xff5a2a), [(lambda p: BELLY if p.y < .12 else BASE, sph((0, .15, 0), (.21, .14, .2), fn=lambda p: Vector((p.x, max(p.y, -.6), p.z)))),
             (ACC, sph((0, .28, 0), (.06, .03, .06))), (BELLY, sph((.08, .27, .07), (.02, .012, .02))), (BELLY, sph((-.08, .27, -.05), (.02, .012, .02)))], h=.32))
    F.append(food('jar', P8(0xa8d8f0, 0xd8f0ff, 0xc83a3a, dark=0xff8a2a), [(lambda p: BELLY if p.x > .1 and p.z > .05 else BASE, cyl((0, 0, 0), (0, .38, 0), .15, .15, seg=18)),
             (ACC, cyl((0, .38, 0), (0, .45, 0), .16, .16, seg=18)), (DARK, sph((0, .16, 0), (.11, .12, .11)))], h=.5))
    st = []
    for k in range(10):
        a = k / 10 * 2 * PI; rr = .2 if k % 2 == 0 else .09
        st.append((math.cos(a) * rr, math.sin(a) * rr + .25, 0))
    F.append(food('starfruit', P8(0xffe04a, 0xfff4a0, 0xc8a020, glow=0xfff080), [(lambda p: BELLY if abs(p.z) < .035 else BASE, fin(st, .1, sub=2))], h=.45))
    F.append(food('melon', P8(0x4ac85a, 0x2a7a3a, 0x8aee7a, glow=0x9affb0), [(lambda p: BELLY if math.sin(math.atan2(p.x, p.z) * 6) > .6 else BASE, sph((0, .2, 0), (.22, .2, .22), seg=24, rings=14)),
             (ACC, cyl((0, .38, 0), (.02, .44, 0), .02, .015, seg=6))], h=.45))
    F.append(food('truffle', P8(0xc8a040, 0xffe08a, 0x8a6a2a, glow=0xffe680), [(lambda p: GLOW if p.y > .25 and p.x > 0 else BASE, sph((0, .17, 0), (.2, .17, .19), fn=lambda p: Vector((p.x * (1 + .1 * math.sin(p.y * 9)), p.y, p.z * (1 + .1 * math.cos(p.x * 8))))))], h=.36))
    ck2 = [(BASE, cyl((0, 0, 0), (0, .14, 0), .22, .22, seg=20)), (BELLY, cyl((0, .14, 0), (0, .17, 0), .23, .23, seg=20)), (ACC, cyl((0, .17, 0), (0, .29, 0), .16, .16, seg=18)),
           (BELLY, cyl((0, .29, 0), (0, .31, 0), .17, .17, seg=18))]
    ck2.append((GLOW, fin([(-.02, .31, 0), (.05, .42, 0), (.01, .42, 0), (.04, .52, 0), (-.04, .4, 0), (0, .4, 0)], .03, sub=1)))
    F.append(food('cake', P8(0x7ac8ff, 0xffffff, 0xb8e4ff, glow=0xffe04a), ck2, h=.55))
    df = [(BASE, sph((0, .2, 0), (.17, .21, .17), seg=20, rings=12))]
    for k in range(10):
        a = k / 10 * 2 * PI + (k % 2) * .3; y = .12 + (k % 3) * .09
        d = Vector((math.cos(a), .5, math.sin(a))).normalized()
        df.append((ACC, cone((math.cos(a) * .15, y, math.sin(a) * .15), d, .04, .1, seg=5)))
    F.append(food('dragonfruit', P8(0xff4a9a, 0xffffff, 0x7ad84a), df, h=.45))
FOODS_IDS = ['clover', 'goldclover', 'honey', 'seeds', 'carrot', 'cookie', 'tea', 'acorn', 'rice', 'chili', 'shroom', 'platter', 'bun', 'jar', 'starfruit', 'melon', 'truffle', 'cake', 'dragonfruit']

# ================================================================ build
def contact_sheet(out, cols=8):
    """workbench render of every rig, assembled, for a quick look at silhouettes and colours."""
    sc = bpy.context.scene
    sc.render.engine = 'BLENDER_WORKBENCH'; sc.display.shading.light = 'STUDIO'; sc.display.shading.color_type = 'VERTEX'
    sc.display.shading.show_cavity = True
    n = len(RIGS); rows = (n + cols - 1) // cols
    sc.render.resolution_x = 1800; sc.render.resolution_y = max(400, int(1800 / cols * rows * .9))
    for i, (name, rig) in enumerate(RIGS.items()):
        ox, oz = (i % cols) * 1.5, -(i // cols) * 1.5
        world = {}
        for nd in rig.nodes:
            src = PARTS[nd['g']]
            o = src.copy(); o.data = src.data.copy(); sc.collection.objects.link(o); o.hide_render = False
            par = world.get(nd['p'], (Vector((ox, 0, oz)), Matrix.Identity(3)))
            R = par[1] @ Euler(nd['rot'], 'XYZ').to_matrix()
            pos = par[0] + par[1] @ Vector(nd['at'])
            world[nd['id']] = (pos, R)
            S = Matrix.Diagonal((-1 if nd.get('m') else 1, 1, 1))
            M = R @ S
            for v in o.data.vertices:
                p = A(v.co); p = M @ p + pos; v.co = B(p)
            me = o.data
            ca = me.color_attributes.new('col', 'FLOAT_COLOR', 'POINT')
            sl = me.attributes['slot'].data; ao = me.color_attributes['ao'].data
            for k, d in enumerate(ca.data):
                c = rig.pal[sl[k].value]; a = .35 + .65 * ao[k].color[0]
                d.color = (((c >> 16) & 255) / 255 * a, ((c >> 8) & 255) / 255 * a, (c & 255) / 255 * a, 1)
            me.color_attributes.active_color = ca
        mir = {nd['id'] for nd in rig.nodes if nd.get('m')}
        for e in rig.eyes:
            pos, R = world[e['n']]
            at = Vector(e['at'])
            if e['n'] in mir: at.x = -at.x
            p = pos + R @ at
            bpy.ops.mesh.primitive_uv_sphere_add(radius=e['r'], location=B(p))
            ob = bpy.context.object; me = ob.data
            ca = me.color_attributes.new('col', 'FLOAT_COLOR', 'POINT')
            for d in ca.data: d.color = (.02, .02, .03, 1)
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
    cam.data.type = 'ORTHO'; cam.data.ortho_scale = cols * 1.5 + .3
    cx = (cols - 1) * 1.5 / 2; cz = -(rows - 1) * 1.5 / 2
    d = Vector((.45, .55, 1)).normalized() * 30
    cam.location = B((cx + d.x, .5 + d.y, cz + d.z))
    look = B((cx, .45, cz)) - cam.location
    cam.rotation_euler = look.to_track_quat('-Z', 'Y').to_euler()
    sc.render.filepath = os.path.join(out, 'pets_sheet.png'); bpy.ops.render.render(write_still=True)

def main():
    import time
    t0 = time.time()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for f in BUILDERS:
        nm = getattr(f, 'pet', None)
        if ONLY and nm not in ONLY: continue
        f()
    print('built', len(RIGS), 'rigs', len(PARTS), 'parts in', round(time.time() - t0, 1), 's')
    obs = list(PARTS.values())
    for o in obs: o.hide_render = True
    for o in obs:
        o.hide_render = False; K.bake_ao([o], samples=int(os.environ.get('PET_AO', 20))); o.hide_render = True
    print('baked in', round(time.time() - t0, 1), 's')
    kit = {}; total = 0
    for name, o in PARTS.items():
        kit[name] = pack(o); total += tri_count(o)
    print('total', total, 'tris')
    rigs = {k: r.out() for k, r in RIGS.items()}
    js = ('// Generated by tools/blender/petkit.py in Blender ' + bpy.app.version_string + '. Do not edit by hand.\n'
          '// PET BRAWL pets and foods as rigid sculpted parts with pivots at their joints: quantised positions (p), baked\n'
          '// ambient occlusion (a), palette slot per vertex (s), triangles (i); normals are rebuilt at load.\n'
          '// PET_RIGS: per rig the node tree (geometry, parent, joint offset, animation role, mirrored copies), eye sockets,\n'
          '// palette, height. Axes: x = the pet\'s left, y = up, z = forward.\n'
          'export const PET_GEO=' + json.dumps(kit, separators=(',', ':')) + ';\n'
          'export const PET_RIGS=' + json.dumps(rigs, separators=(',', ':')) + ';\n')
    out = os.environ.get('PET_OUT') or (os.path.join(K.ROOT, 'js', 'chars3d', 'pets.js') if not ONLY else '/tmp/claude-0/s47/pets/pets_only.js')
    with open(out, 'w') as f: f.write(js)
    print(out, len(js) // 1024, 'KB', round(time.time() - t0, 1), 's')
    if RENDER:
        os.makedirs(RENDER, exist_ok=True); contact_sheet(RENDER)

def named(fn, nm): fn.pet = nm; return fn
BUILDERS = [named(f, n) for f, n in zip(MAMMALS, ['mouse', 'bunny', 'piglet', 'kitten', 'otter', 'hedgehog', 'ram', 'bat', 'squirrel', 'redpanda', 'lamb',
                                               'fox', 'beaver', 'badger', 'sheepdog', 'sheep', 'camel', 'skunk', 'meerkat', 'hippo', 'bison', 'capybara',
                                               'wolf', 'pangolin', 'moose', 'rhino', 'leopard', 'cow', 'polarbear', 'dragon', 'tiger', 'mammoth', 'lion',
                                               'unicorn', 'panda', 'yak'])] + [named(f, n) for n, f in BIRDS + BUGS + OTHERS] + [named(foods, 'foods')]

if __name__ == '__main__':
    main()
