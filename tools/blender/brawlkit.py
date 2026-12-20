# Pixel Arcade brawler kit, built in Blender (bpy 5.x):  python3 tools/blender/brawlkit.py  -> js/chars3d/brawlers.js
# The eight original fighters of PLATFORM BRAWL (brawl/), each sculpted as rigid parts with the pivot at the joint:
# hips, torso, head, upper arm, forearm with the hand, thigh, shin with the foot, plus signature gear (flame hair, trident).
# Organic masses are unions of ellipsoids and Skin-modifier limbs fused by a voxel Remesh and relaxed by a Smooth modifier;
# gear (belts, emblems, plates, fins, hats, jetpacks) is modelled as separate pieces so colour borders stay crisp. Every
# piece carries a palette slot (suit, trim, skin, glow, hair, glove, boot, white, dark, accent); the part is decimated
# piece by piece, joined, and its ambient occlusion baked in Cycles into vertex colours. Left limbs only: the game mirrors.
# Authoring axes used below: x = the fighter's left, y = up, z = forward (three.js axes). Blender sees (x, -z, y).
#   python3 tools/blender/brawlkit.py bolt vex   builds just those fighters into $BRAWL_OUT (a scratch preview file).
import bpy, bmesh, sys, os, math, json, random
from mathutils import Vector, Matrix, Euler
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import charkit as K

SUIT, TRIM, SKIN, GLOW, HAIR, GLOVE, BOOT, WHITE, DARK, ACC = range(10)
PI = math.pi

def B(p): return Vector((p[0], -p[2], p[1]))
def A(p): return Vector((p[0], p[2], -p[1]))
def v3(r): return (r, r, r) if isinstance(r, (int, float)) else tuple(r)

def mk(bm, name='p', c=(0, 0, 0), s=1, rot=None):
    """bmesh in authoring axes -> scaled, rotated (authoring euler XYZ), moved, converted Blender object."""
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

def sph(c, r, rot=None, seg=20, rings=12):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=rings, radius=1)
    for v in bm.verts: v.co = Vector((v.co.x, v.co.z, v.co.y))      # poles along y
    bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
    return mk(bm, 'sph', c, r, rot)

def ico(c, r, sub=1, jit=.0, seed=1, rot=None):
    rnd = random.Random(seed)
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1)
    for v in bm.verts: v.co *= 1 + (rnd.random() - .5) * 2 * jit
    return mk(bm, 'ico', c, r, rot)

def box(c, size, bevel=0.0, rot=None, seg=2):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts: v.co = Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2]))
    if bevel: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, segments=seg, profile=.5, affect='EDGES')
    return mk(bm, 'box', c, 1, rot)

def cyl(p0, p1, r0, r1=None, seg=14, bevel=0.0):
    """a capped cone frustum from p0 to p1 (authoring axes)."""
    r1 = r0 if r1 is None else r1
    p0, p1 = Vector(p0), Vector(p1); d = p1 - p0; L = d.length
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r0, radius2=max(r1, 1e-4), depth=L)
    if bevel: bmesh.ops.bevel(bm, geom=[e for e in bm.edges if abs(e.verts[0].co.z - e.verts[1].co.z) < 1e-5], offset=bevel, segments=2, profile=.5, affect='EDGES')
    q = Vector((0, 0, 1)).rotation_difference(d.normalized()).to_matrix()
    for v in bm.verts: v.co = q @ v.co + (p0 + p1) / 2
    return mk(bm, 'cyl')

def torus(c, R, r, rot=None, s=1, seg=22, rseg=8):
    """a ring lying in the xz plane (axis y) before rot."""
    bm = bmesh.new()
    rings = []
    for i in range(seg):
        a = i / seg * 2 * PI; ring = []
        for k in range(rseg):
            b = k / rseg * 2 * PI
            ring.append(bm.verts.new(((R + r * math.cos(b)) * math.cos(a), r * math.sin(b), (R + r * math.cos(b)) * math.sin(a))))
        rings.append(ring)
    for i in range(seg):
        for k in range(rseg):
            bm.faces.new((rings[i][k], rings[i][(k + 1) % rseg], rings[(i + 1) % seg][(k + 1) % rseg], rings[(i + 1) % seg][k]))
    return mk(bm, 'tor', c, s, rot)

def lathe(prof, c=(0, 0, 0), seg=20, s=1, rot=None, bend=None, loop=False):
    """revolve a profile [(radius, y)] about the y axis; radius 0 closes an end. bend(p) may deform afterwards."""
    bm = bmesh.new(); rows = []
    for (r, y) in prof:
        if r <= 1e-6: rows.append([bm.verts.new((0, y, 0))])
        else: rows.append([bm.verts.new((r * math.cos(i / seg * 2 * PI), y, r * math.sin(i / seg * 2 * PI))) for i in range(seg)])
    for a, b in zip(rows, rows[1:] + (rows[:1] if loop else [])):
        for i in range(seg):
            j = (i + 1) % seg
            if len(a) == 1 and len(b) == 1: continue
            if len(a) == 1: bm.faces.new((a[0], b[j], b[i]))
            elif len(b) == 1: bm.faces.new((a[i], a[j], b[0]))
            else: bm.faces.new((a[i], a[j], b[j], b[i]))
    if bend:
        for v in bm.verts: v.co = Vector(bend(v.co.copy()))
    ob = mk(bm, 'lathe', c, s, rot)
    fix_normals(ob)
    return ob

def fix_normals(ob):
    bm = bmesh.new(); bm.from_mesh(ob.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    if bm.calc_volume(signed=True) < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces[:])     # the heuristic can pick the inside of a bent shape
    bm.to_mesh(ob.data); bm.free()

def prism(poly, depth, c=(0, 0, 0), rot=None, s=1, bevel=0.0):
    """extrude a 2D outline [(x, y)] (counter-clockwise seen from +z) to a slab centred on z."""
    bm = bmesh.new()
    f = [bm.verts.new((x, y, depth / 2)) for x, y in poly]
    b = [bm.verts.new((x, y, -depth / 2)) for x, y in poly]
    n = len(poly)
    bm.faces.new(f); bm.faces.new(list(reversed(b)))
    for i in range(n): bm.faces.new((f[i], b[i], b[(i + 1) % n], f[(i + 1) % n]))
    bmesh.ops.triangulate(bm, faces=[x for x in bm.faces if len(x.verts) > 4])
    ob = mk(bm, 'prism', c, s, rot)
    fix_normals(ob)
    for p in ob.data.polygons: p.use_smooth = True
    return ob

def gear(n, r0, r1, depth, c=(0, 0, 0), rot=None):
    pts = []
    for i in range(n):
        for k, r in ((0, r0), (.18, r1), (.5, r1), (.68, r0)):
            a = (i + k) / n * 2 * PI; pts.append((r * math.cos(a), r * math.sin(a)))
    return prism(pts, depth, c, rot)

def star(n, r0, r1, depth, c=(0, 0, 0), rot=None):
    pts = []
    for i in range(n * 2):
        a = i / (n * 2) * 2 * PI + PI / 2; r = r1 if i % 2 == 0 else r0; pts.append((r * math.cos(a), r * math.sin(a)))
    return prism(pts, depth, c, rot)

def skin(chains, sub=2, name='skin'):
    """chains: [(points, radii, attach)] grown by the Skin modifier, like the beast kit. Points in authoring axes."""
    V, E, Rr = [], [], []
    for pts, rad, at in chains:
        s = len(V)
        V += [B(p) for p in pts]; E += [(s + i, s + i + 1) for i in range(len(pts) - 1)]
        Rr += [v3(r)[:2] if not isinstance(r, (int, float)) else (r, r) for r in rad]
        if at is not None: E.append((at, s))
    me = bpy.data.meshes.new(name); me.from_pydata(V, E, [])
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob)
    sk = ob.modifiers.new('skin', 'SKIN'); sk.use_smooth_shade = True
    for i, r in enumerate(Rr):
        sv = me.skin_vertices[0].data[i]; sv.radius = r; sv.use_root = (i == 0)
    ss = ob.modifiers.new('sub', 'SUBSURF'); ss.levels = sub; ss.render_levels = sub
    apply_mods(ob)
    return ob

def apply_mods(ob):
    bpy.context.view_layer.objects.active = ob
    for m in list(ob.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)

def tri_count(ob): return sum(len(p.vertices) - 2 for p in ob.data.polygons)

def dec(ob, tris):
    n = tri_count(ob)
    if n > tris:
        m = ob.modifiers.new('dec', 'DECIMATE'); m.ratio = tris / n
        apply_mods(ob)
    return ob

def joinall(obs):
    a = obs[0]
    for b in obs[1:]: K.join(a, b)
    return a

def fuse(obs, voxel=.02, smooth=6, tris=None, disp=0.0, disp_size=.2):
    """union the pieces into one skin: voxel remesh, relax, optional noise displacement, decimate."""
    a = joinall(list(obs))
    m = a.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = voxel; m.use_smooth_shade = True
    if smooth:
        s = a.modifiers.new('s', 'SMOOTH'); s.factor = .5; s.iterations = smooth
    if disp:
        tex = bpy.data.textures.new('n', 'CLOUDS'); tex.noise_scale = disp_size; tex.noise_depth = 2
        d = a.modifiers.new('d', 'DISPLACE'); d.texture = tex; d.strength = disp; d.mid_level = .5
    apply_mods(a)
    for p in a.data.polygons: p.use_smooth = True
    if tris: dec(a, tris)
    return a

def deform(ob, fn):
    for v in ob.data.vertices: v.co = B(fn(A(v.co)))
    return ob

def fin(outline, thick, sub=0):
    """a thin membrane from a 3D outline (authoring axes)."""
    me = bpy.data.meshes.new('fin'); me.from_pydata([B(p) for p in outline], [], [list(range(len(outline)))])
    ob = bpy.data.objects.new('fin', me); bpy.context.scene.collection.objects.link(ob)
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.triangulate(bm, faces=bm.faces[:])
    if sub: bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=sub, use_grid_fill=True)
    bm.to_mesh(me); bm.free()
    so = ob.modifiers.new('so', 'SOLIDIFY'); so.thickness = thick; so.offset = 0
    apply_mods(ob); fix_normals(ob)
    for p in me.polygons: p.use_smooth = True
    return ob

def mirror(ob):
    """a copy mirrored across x (for paired details on a centre part)."""
    o2 = K.copy_obj(ob, ob.name + 'm')
    for v in o2.data.vertices: v.co.x = -v.co.x
    bm = bmesh.new(); bm.from_mesh(o2.data); bmesh.ops.reverse_faces(bm, faces=bm.faces[:]); bm.to_mesh(o2.data); bm.free()
    return o2

def both(fn):
    a = fn(); return [a, mirror(a)]

PARTS = {}      # name -> (object, flat)
META = {}

def part(name, pieces, flat=False):
    """pieces: [(slot, object, tris or None)] -> one joined object with a per-vertex 'slot' attribute."""
    obs = []
    for it in pieces:
        slot, ob = it[0], it[1]
        if len(it) > 2 and it[2]: dec(ob, it[2])
        at = ob.data.attributes.new('slot', 'INT', 'POINT')
        for d in at.data: d.value = slot
        obs.append(ob)
    o = joinall(obs); o.name = name
    PARTS[name] = (o, flat)
    return o

def surface_z(ob, x, y):
    """front surface depth of a part at (x, y) in authoring axes (ray cast from the front)."""
    t = K.bvh_of(ob)
    hit = t.ray_cast(B((x, y, 5)), B((0, 0, -1)) - B((0, 0, 0)))
    return A(hit[0]).z if hit[0] is not None else 0.0

def pack(ob, flat):
    me = ob.data; me.calc_loop_triangles()
    P = [A(v.co) for v in me.vertices]
    N = [Vector() for _ in P]
    for t in me.loop_triangles:                       # area-weighted normals keep bevelled gear crisp
        n = A(t.normal) * t.area
        for i in t.vertices: N[i] += n
    N = [n.normalized() if n.length > 1e-9 else Vector((0, 1, 0)) for n in N]
    ao = [c.color[0] for c in me.color_attributes['ao'].data]
    sl = [d.value for d in me.attributes['slot'].data]
    I = [i for t in me.loop_triangles for i in t.vertices]
    lo = [min(p[i] for p in P) for i in range(3)]; hi = [max(p[i] for p in P) for i in range(3)]
    q = [int(round((p[i] - lo[i]) / max(1e-6, hi[i] - lo[i]) * 65535)) - 32768 for p in P for i in range(3)]
    out = {'n': len(P), 'lo': [round(v, 4) for v in lo], 'hi': [round(v, 4) for v in hi], 'p': K.b64('h', q),
           'N': K.b64('b', [max(-127, min(127, int(round(c * 127)))) for n in N for c in n]),
           'a': K.b64('B', [max(0, min(255, int(a * 255))) for a in ao]), 's': K.b64('B', sl), 'i': K.b64('H', I)}
    if flat: out['f'] = 1
    return out

# ---------------------------------------------------------------- shared anatomy
class Dims:
    def __init__(s, H, build='mid', **kw):
        heavy, slim = build == 'heavy', build == 'slim'
        s.H = H; s.leg = H * .40; s.thigh = s.leg * .5; s.shin = s.leg * .5; s.torsoL = H * .26; s.hr = H * .135
        s.upA = H * .165; s.foA = H * .155
        s.lr = H * (.074 if heavy else .047 if slim else .057); s.ar = H * (.068 if heavy else .041 if slim else .051)
        s.tw = H * (.2 if heavy else .125 if slim else .152); s.td = s.tw * (.86 if heavy else .74)
        s.hipX = s.tw * .56; s.fist = 1.6
        for k, v in kw.items(): setattr(s, k, v)
        s.shX = getattr(s, 'shX', s.tw + s.ar * .55); s.shY = getattr(s, 'shY', s.torsoL * .9); s.headY = getattr(s, 'headY', s.hr * .92)
    def meta(s, **kw):
        m = {k: round(getattr(s, k), 4) for k in ('H', 'leg', 'thigh', 'shin', 'torsoL', 'hr', 'upA', 'foA', 'lr', 'ar', 'tw', 'td', 'hipX', 'shX', 'shY', 'headY')}
        m['hand'] = round(s.foA + s.ar, 4); m['foot'] = round(s.lr * 1.7, 4)
        m.update(kw); return m

def torso_blob(D, chest=1.0, waist=.8, pecs=.0, traps=1.0, belly=0.0, vox=None, tris=700, disp=0.0, disp_size=.2):
    tw, td, tL = D.tw, D.td, D.torsoL
    obs = [sph((0, tL * .64, 0), (tw * chest, tL * .44, td * chest)),
           sph((0, tL * .24, 0), (tw * waist, tL * .36, td * waist * 1.02)),
           sph((0, tL * .02, 0), (tw * waist * 1.02, tL * .2, td * waist))]
    for s in (1, -1):
        obs.append(sph((s * tw * .78, tL * .86, 0), (tw * .44 * traps, tL * .2 * traps, td * .62)))
        if pecs: obs.append(sph((s * tw * .42, tL * .7, td * .52), (tw * .46 * pecs, tL * .2 * pecs, td * .5 * pecs)))
    if belly: obs.append(sph((0, tL * .3, td * .35), (tw * belly, tL * .42, td * belly)))
    return fuse(obs, vox or D.H * .011, 8, tris, disp, disp_size)

def neck(D, r=.42, h=.5):
    return cyl((0, D.torsoL * .9, 0), (0, D.torsoL + D.hr * h, 0), D.hr * r * 1.1, D.hr * r, 12)

def head_blob(D, jaw=1.0, cheek=1.0, nose=1.0, ears=1.0, brow=1.0, chin=1.0, tris=760, extra=()):
    r = D.hr
    obs = [sph((0, r * .08, -r * .04), (r * .98, r * 1.0, r * .98)),
           sph((0, -r * .34, r * .1), (r * .76 * jaw, r * .62, r * .8)),
           sph((0, -r * .74, r * .36), (r * .34 * chin, r * .24 * chin, r * .3 * chin))]
    for s in (1, -1):
        obs.append(sph((s * r * .42, -r * .28, r * .5), r * .36 * cheek))
        if ears: obs.append(sph((s * r * .97, -r * .02, -r * .02), (r * .1 * ears, r * .27 * ears, r * .19 * ears), rot=(0, 0, -s * .15)))
    if nose: obs.append(sph((0, -r * .14, r * .96), (r * .15 * nose, r * .14 * nose, r * .2 * nose)))
    if brow: obs.append(sph((0, r * .34, r * .76), (r * .66, r * .13 * brow, r * .26)))
    obs += list(extra)
    return fuse(obs, r * .04, 5, tris)

def arm_upper(D, k0=1.2, k1=1.22, k2=.9):
    a, L = D.ar, D.upA
    return skin([([(0, a * .2, 0), (0, -L * .3, 0), (0, -L * .68, 0), (0, -L, 0)], [a * k0, a * k1, a * k2 * 1.05, a * k2], None)])

def forearm(D, k0=.9, k1=1.1, k2=.78, L=.8):
    a, F = D.ar, D.foA
    return skin([([(0, a * .1, 0), (0, -F * .3, 0), (0, -F * L, 0)], [a * k0, a * k1, a * k2], None)])

def fist(D, k=None, tris=220):
    a, F = D.ar, D.foA; k = k or D.fist
    obs = [sph((0, -F, 0), (a * k * .92, a * k, a * k * 1.08)),
           sph((-a * k * .1, -F + a * k * .15, a * k * .95), (a * k * .42, a * k * .5, a * k * .5)),      # thumb, wraps forward
           sph((a * k * .2, -F - a * k * .55, a * k * .2), (a * k * .62, a * k * .42, a * k * .9))]         # knuckle ridge
    return fuse(obs, a * .11, 3, tris)

def thigh(D, k0=1.32, k1=1.22, k2=.98):
    l, T = D.lr, D.thigh
    return skin([([(0, l * .25, 0), (0, -T * .35, l * .08), (0, -T, 0)], [l * k0, l * k1, l * k2], None)])

def shin(D, k0=.98, k1=1.08, k2=.82, L=.72):
    l, S = D.lr, D.shin
    return skin([([(0, l * .1, 0), (0, -S * .34, -l * .2), (0, -S * L, 0)], [l * k0, l * k1, l * k2], None)])

def boot(D, k=1.0, toe=1.0, tris=300, top=.5):
    """a chunky boot whose sole sits exactly on y = -shin."""
    l, S = D.lr * k, D.shin
    obs = [cyl((0, -S * top, 0), (0, -S + l * .6, 0), l * 1.16, l * 1.2, 14),
           sph((0, -S + l * .62, l * .1), (l * 1.22, l * .9, l * 1.3)),
           sph((0, -S + l * .5, l * 1.25 * toe), (l * 1.16, l * .74, l * 1.5 * toe)),
           sph((0, -S + l * .55, l * 2.2 * toe), (l * .98, l * .66, l * .9))]
    o = fuse(obs, l * .1, 3)
    deform(o, lambda p: Vector((p.x, max(p.y, -S + l * .02), p.z)))
    return dec(o, tris)

def sole(D, k=1.0, toe=1.0):
    l, S = D.lr * k, D.shin
    o = sph((0, -S + l * .06, l * 1.05 * toe), (l * 1.26, l * .16, l * 2.1 * toe + l * .3), seg=16, rings=6)
    return deform(o, lambda p: Vector((p.x, max(p.y, -S), p.z)))

def pelvis(D, k=1.0, tris=260):
    tw, td = D.tw, D.td
    obs = [sph((0, 0, 0), (tw * .9 * k, tw * .56, td * .96 * k))]
    for s in (1, -1): obs.append(sph((s * D.hipX, -tw * .3, 0), (D.lr * 1.38, D.lr * 1.3, D.lr * 1.4)))
    return fuse(obs, D.H * .012, 5, tris)

def bolt_poly(w, h):
    return [(.1 * w, h * .5), (-.42 * w, -.06 * h), (-.04 * w, -.06 * h), (-.2 * w, -.5 * h), (.42 * w, .1 * h), (.06 * w, .1 * h), (.42 * w, .5 * h)]

def cut(ob, point, normal, fill=True):
    """slice away the side of the part the normal points at (authoring axes)."""
    bm = bmesh.new(); bm.from_mesh(ob.data)
    r = bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=B(point), plane_no=B(normal), clear_outer=True)
    if fill:
        ed = [e for e in r['geom_cut'] if isinstance(e, bmesh.types.BMEdge)]
        if ed: bmesh.ops.holes_fill(bm, edges=ed)
    bm.to_mesh(ob.data); bm.free()
    for p in ob.data.polygons: p.use_smooth = True
    return ob

def spikes(list_, sub=1, tris=None):
    """tapering horns/hair spikes: [(points, radii)] each its own Skin-modifier chain, joined."""
    o = joinall([skin([(pts, rad, None)], sub=sub) for pts, rad in list_])
    return dec(o, tris) if tris else o

def finish(id, D, eye=(.36, .1, 1.0), mouth=-.46, face='face', **kw):
    hd = PARTS[id + 'Head'][0]; r = D.hr
    ez = surface_z(hd, r * eye[0], r * eye[1])
    m = D.meta(eye=[eye[0], eye[1], round(ez / r, 3), eye[2]], face=face, **kw)
    if mouth is not None: m['mouth'] = [mouth, round(surface_z(hd, 0, r * mouth) / r, 3)]
    META[id] = m

# ---------------------------------------------------------------- BOLT: the all-rounder, a storm-charged sprinter
def bolt():
    D = Dims(1.95); tw, td, tL, r, a, l, H = D.tw, D.td, D.torsoL, D.hr, D.ar, D.lr, D.H
    # torso: athletic V taper, chest plate with a lightning emblem, high collar, belt
    t = torso_blob(D, chest=1.04, waist=.74, pecs=.9, tris=520)
    plate = fuse([sph((0, tL * .68, td * .3), (tw * .86, tL * .3, td * .86))], H * .012, 3, 140)
    em = prism(bolt_poly(tw * .62, tL * .5), td * .5, (0, tL * .66, td * .92), rot=(-.1, 0, 0))
    collar = lathe([(r * .5, tL * .9), (r * .78, tL * 1.0), (r * .86, tL * 1.14), (r * .74, tL * 1.15), (r * .62, tL * 1.02)], seg=14, s=(1.1, 1, 1))
    belt = torus((0, tL * .05, 0), tw * .82, H * .024, s=(1, 1.3, td / tw * 1.08), seg=16, rseg=6)
    buckle = box((0, tL * .05, td * .9), (tw * .34, H * .06, H * .03), bevel=H * .008, seg=1)
    part('boltTorso', [(SUIT, t), (TRIM, plate), (GLOW, em), (TRIM, collar), (TRIM, belt), (GLOW, buckle), (SKIN, neck(D)),
                       (GLOW, torus((0, tL * .36, 0), tw * .78, H * .008, s=(1, 1, td / tw * 1.02), seg=16, rseg=4))])
    part('boltHips', [(SUIT, pelvis(D, tris=200))])
    # head: swept-back storm hair in separate spikes over a skull cap, a slim visor band with temple fins
    h = head_blob(D, tris=700)
    sp = []
    for i in range(7):
        t_ = i / 6 - .5; ang = t_ * 2.3
        x = math.sin(ang) * r * .66; y = r * .7 + math.cos(ang) * r * .28
        L = r * (1.75 - abs(t_) * 1.3)
        sp.append(([(x, y - r * .25, r * .05), (x * 1.25, y + L * .42, -r * .3), (x * 1.5, y + L * .62, -r * .35 - L * .8)], [r * .4, r * .34, r * .03]))
    for i in range(5):       # a lower row sweeping back over the nape
        t_ = i / 4 - .5; x = t_ * r * 1.5
        sp.append(([(x, r * .2, -r * .55), (x * 1.2, r * .25, -r * 1.15), (x * 1.4, 0, -r * 1.95)], [r * .4, r * .32, r * .03]))
    sp.append(([(0, r * .72, r * .5), (r * .08, r * 1.2, r * .75), (r * .2, r * 1.75, r * .7)], [r * .34, r * .28, r * .03]))   # the forelock
    capm = cut(sph((0, r * .2, -r * .12), (r * 1.04, r * .95, r * 1.03)), (0, r * .52, r * .5), (0, -.75, .66), fill=False)
    visor = torus((0, r * .56, -r * .02), r * 1.0, r * .09, s=(1, 1.2, 1.03), rot=(-.16, 0, 0), seg=22, rseg=6)
    fins = both(lambda: fin([(r * 1.0, r * .4, r * .3), (r * 1.12, r * .72, -r * .1), (r * 1.34, r * 1.2, -r * .95), (r * 1.1, r * .5, -r * .3)], r * .1))
    part('boltHead', [(SKIN, h), (HAIR, spikes(sp, tris=520)), (HAIR, capm, 150), (GLOW, visor), (TRIM, fins[0]), (TRIM, fins[1])])
    # arms: round shoulder guard, bare forearm, big cuffed gloves
    guard = fuse([sph((a * .25, a * .25, 0), (a * 1.75, a * 1.5, a * 1.75))], a * .12, 2, 110)
    part('boltArmU', [(SUIT, arm_upper(D), 130), (TRIM, guard), (GLOW, torus((0, -D.upA * .55, 0), a * 1.12, a * .14, seg=12, rseg=4))])
    cuff = lathe([(a * 1.0, -D.foA * .5), (a * 1.5, -D.foA * .52), (a * 1.62, -D.foA * .7), (a * 1.25, -D.foA * .8), (a * 1.0, -D.foA * .78)], seg=12)
    part('boltArmF', [(SKIN, forearm(D), 100), (GLOVE, fist(D, 1.75)), (GLOVE, cuff), (GLOW, torus((0, -D.foA * .6, 0), a * 1.6, a * .16, seg=12, rseg=4))])
    # legs: lean thighs with a side stripe, winged boots
    stripe = box((l * 1.1, -D.thigh * .5, 0), (l * .2, D.thigh * .7, l * .7), bevel=l * .08, seg=1)
    part('boltThigh', [(SUIT, thigh(D), 130), (GLOW, stripe)])
    bcuff = lathe([(l * 1.2, -D.shin * .5), (l * 1.55, -D.shin * .44), (l * 1.6, -D.shin * .56), (l * 1.25, -D.shin * .62)], seg=12)
    wing = fin([(l * 1.2, -D.shin * .62, -l * .2), (l * 1.5, -D.shin * .3, -l * 1.6), (l * 1.3, -D.shin * .55, -l * 1.0), (l * 1.5, -D.shin * .58, -l * 2.0), (l * 1.2, -D.shin * .78, -l * .9)], l * .14)
    part('boltShin', [(SUIT, shin(D), 100), (BOOT, boot(D, 1.06, tris=240)), (TRIM, bcuff), (WHITE, wing), (DARK, sole(D, 1.06), 50)])
    finish('bolt', D, eye=(.37, .1, 1.12), brow=.42)

# ---------------------------------------------------------------- GRANITE: a walking quarry with a crystal heart
def rock(c, r, sub=1, jit=.14, seed=1, rot=None):
    return ico(c, r, sub + 1, jit * .8, seed, rot)

def shard(p, d, r, L, seg=5):
    d = Vector(d).normalized(); p = Vector(p)
    return joinall([cyl(p, p + d * L * .35, r * .55, r, seg), cyl(p + d * L * .35, p + d * L, r, r * .04, seg)])

def granite():
    H = 2.4
    D = Dims(H, 'heavy', hr=H * .128, torsoL=H * .3, leg=H * .37, upA=H * .15, foA=H * .185)
    D.thigh = D.leg * .48; D.shin = D.leg * .52; D.shX = D.tw * 1.2; D.shY = D.torsoL * .86; D.headY = D.hr * .62
    tw, td, tL, r, a, l = D.tw, D.td, D.torsoL, D.hr, D.ar, D.lr
    body = [rock((0, tL * .62, 0), (tw * 1.12, tL * .52, td * 1.1), 2, .1, 3), rock((0, tL * .16, 0), (tw * .86, tL * .3, td * .88), 1, .12, 4),
            rock((tw * .5, tL * .7, td * .62), (tw * .56, tL * .3, td * .5), 1, .16, 5), rock((-tw * .5, tL * .68, td * .62), (tw * .56, tL * .3, td * .5), 1, .16, 6),
            rock((0, tL * .98, -td * .25), (tw * .8, tL * .26, td * .8), 1, .15, 9)]
    sh = [rock((tw * 1.12, tL * .98, -td * .05), (tw * .66, tL * .36, td * .78), 1, .18, 7), rock((-tw * 1.12, tL * .98, -td * .05), (tw * .66, tL * .36, td * .78), 1, .18, 8)]
    core = sph((0, tL * .5, td * .2), (tw * .58, tL * .3, td * .86), seg=10, rings=6)
    veins = [shard((0, tL * .5, td * .9), (0, .3, 1), tw * .16, tw * .5), shard((tw * .08, tL * .3, td * .8), (.3, -.5, 1), tw * .1, tw * .36)]
    cry = [shard((tw * .5, tL * .95, -td * .7), (.35, 1, -.75), tw * .26, tL * 1.0, 6), shard((-tw * .45, tL * .95, -td * .75), (-.4, 1, -.6), tw * .22, tL * .8, 6),
           shard((0, tL * .9, -td * .85), (.05, .9, -1), tw * .2, tL * .7, 6), shard((tw * .95, tL * 1.1, -td * .3), (.8, 1, -.3), tw * .15, tL * .5, 5), shard((-tw * 1.0, tL * 1.08, -td * .3), (-.9, .9, -.2), tw * .13, tL * .42, 5)]
    moss = [rock((tw * 1.1, tL * 1.24, 0), (tw * .46, tL * .08, td * .5), 1, .2, 20), rock((-tw * 1.05, tL * 1.24, -td * .1), (tw * .4, tL * .07, td * .46), 1, .2, 21)]
    part('graniteTorso', [(SUIT, joinall(body)), (TRIM, joinall(sh)), (GLOW, core), (GLOW, joinall(veins + cry)), (ACC, joinall(moss))], flat=True)
    part('graniteHips', [(TRIM, rock((0, -tw * .05, 0), (tw * .82, tw * .46, td * .84), 1, .12, 11)), (SUIT, rock((0, -tw * .12, td * .6), (tw * .4, tw * .42, td * .3), 1, .15, 12))], flat=True)
    # head: a blunt block sunk between the shoulders, heavy brow, underbite jaw, glowing eyes
    hd = [rock((0, r * .15, 0), (r * 1.08, r * .9, r * 1.0), 1, .1, 13), rock((0, -r * .62, r * .25), (r * .92, r * .42, r * .86), 1, .12, 14)]
    brow = rock((0, r * .5, r * .62), (r * 1.1, r * .26, r * .6), 1, .12, 15)
    sock = sph((0, r * .12, r * .7), (r * .78, r * .22, r * .34), seg=10, rings=6)
    top = [rock((r * .3, r * 1.0, -r * .1), r * .5, 1, .2, 16), rock((-r * .4, r * .92, r * .1), r * .4, 1, .2, 17), shard((0, r * .8, -r * .5), (.1, 1, -.5), r * .3, r * 1.3)]
    teeth = [box((s * r * .42, -r * .34, r * .98), (r * .22, r * .3, r * .16), bevel=r * .04, seg=1) for s in (1, -1)]
    part('graniteHead', [(SUIT, joinall(hd)), (TRIM, brow), (DARK, sock), (HAIR, joinall(top[:2])), (GLOW, top[2]), (WHITE, joinall(teeth)), (ACC, rock((-r * .4, r * 1.26, r * .1), (r * .34, r * .08, r * .34), 1, .2, 22))], flat=True)
    part('graniteArmU', [(SUIT, rock((0, -D.upA * .5, 0), (a * 1.15, D.upA * .62, a * 1.15), 1, .12, 23)), (GLOW, sph((0, -D.upA * .98, 0), a * .8, seg=8, rings=5))], flat=True)
    F = D.foA
    fs = [rock((0, -F * .42, 0), (a * 1.45, F * .52, a * 1.45), 1, .12, 24), rock((0, -F * 1.0, a * .1), (a * 2.15, a * 1.9, a * 2.2), 2, .1, 25)]
    kn = [rock((x * a, -F * 1.0 - a * 1.5, a * (.9 - abs(x) * .2)), a * .7, 1, .16, 26 + i) for i, x in enumerate((-1.2, 0, 1.2))]
    band = torus((0, -F * .62, 0), a * 1.5, a * .2, seg=10, rseg=4)
    part('graniteArmF', [(SUIT, joinall(fs)), (TRIM, joinall(kn)), (GLOW, band), (GLOW, shard((a * 1.3, -F * .5, -a * .3), (1, .5, -.4), a * .4, a * 1.5))], flat=True)
    part('graniteThigh', [(SUIT, rock((0, -D.thigh * .45, 0), (l * 1.35, D.thigh * .62, l * 1.35), 1, .12, 30)), (GLOW, sph((0, -D.thigh, 0), l * .85, seg=8, rings=5))], flat=True)
    S = D.shin
    ft = [rock((0, -S * .42, 0), (l * 1.25, S * .5, l * 1.25), 1, .12, 31), rock((0, -S + l * .75, l * .7), (l * 1.6, l * .8, l * 2.3), 1, .1, 32)]
    toes = [rock((x * l, -S + l * .45, l * 2.7), l * .56, 1, .15, 33 + i) for i, x in enumerate((-.95, 0, .95))]
    o = joinall(ft + toes); deform(o, lambda p: Vector((p.x, max(p.y, -S), p.z)))
    part('graniteShin', [(SUIT, o), (TRIM, rock((0, -S * .1, l * .9), (l * .9, l * .9, l * .5), 1, .15, 36))], flat=True)
    finish('granite', D, eye=(.36, .14, .95), mouth=None, face='glow')
    META['granite']['hand'] = round(F + a * 1.9, 4); META['granite']['foot'] = round(l * 2.6, 4)

# ---------------------------------------------------------------- VEX: the speedster, a hooded shade with ribbon tails
def vex():
    H = 1.75
    D = Dims(H, 'slim'); tw, td, tL, r, a, l = D.tw, D.td, D.torsoL, D.hr, D.ar, D.lr
    t = torso_blob(D, chest=1.0, waist=.7, tris=420)
    strap = torus((0, tL * .52, 0), tw * 1.0, H * .016, rot=(0, 0, .62), s=(1.08, 1, td / tw * 1.12), seg=16, rseg=4)
    wrap = fuse([torus((0, tL * 1.0, r * .05), r * .62, r * .3, s=(1.15, 1, 1.15), seg=18, rseg=8), sph((r * .45, tL * .96, r * .5), r * .3)], r * .06, 3, 220)
    sheath = box((-tw * .1, tL * .55, -td * 1.12), (H * .035, tL * 1.25, H * .03), bevel=H * .006, rot=(0, 0, .62), seg=1)
    hilt = box((-tw * .1 - math.sin(.62) * tL * .78, tL * .55 + math.cos(.62) * tL * .78, -td * 1.12), (H * .024, tL * .3, H * .024), bevel=H * .005, rot=(0, 0, .62), seg=1)
    guard = box((-tw * .1 - math.sin(.62) * tL * .63, tL * .55 + math.cos(.62) * tL * .63, -td * 1.12), (H * .075, H * .014, H * .05), bevel=H * .004, rot=(0, 0, .62), seg=1)
    plate = fuse([sph((0, tL * .7, td * .35), (tw * .8, tL * .24, td * .8))], H * .01, 2, 110)
    part('vexTorso', [(SUIT, t), (TRIM, plate), (TRIM, strap), (GLOW, wrap), (DARK, sheath), (ACC, hilt), (ACC, guard),
                      (GLOW, star(4, tw * .08, tw * .24, td * .2, (tw * .28, tL * .74, td * 1.02), rot=(0, .3, .4)))])
    sash = torus((0, tw * .1, 0), tw * .8, H * .02, s=(1, 1.5, td / tw * 1.05), seg=16, rseg=5)
    tails = [fin([(-tw * .25, tw * .1, td * .8), (tw * .2, tw * .1, td * .8), (tw * .28, -D.leg * .42, td * 1.0), (0, -D.leg * .52, td * 1.05), (-tw * .3, -D.leg * .36, td * .95)], H * .012, 1),
             fin([(-tw * .3, tw * .1, -td * .8), (tw * .3, tw * .1, -td * .8), (tw * .34, -D.leg * .46, -td * 1.1), (0, -D.leg * .62, -td * 1.2), (-tw * .34, -D.leg * .46, -td * 1.1)], H * .012, 1)]
    part('vexHips', [(SUIT, pelvis(D, tris=180)), (GLOW, sash), (TRIM, tails[0]), (TRIM, tails[1])])
    # head: a hood drawn to a point, a face cowl, a dark eye band, a blade crest and two long ribbon tails
    peak = skin([([(0, r * .5, -r * .3), (0, r * .85, -r * .95), (0, r * .7, -r * 1.7)], [r * .55, r * .36, r * .04], None)], sub=1)
    h = head_blob(D, ears=0, nose=.55, brow=0, chin=.9, tris=520, extra=[peak])
    cowl = cut(cut(sph((0, -r * .2, r * .08), (r * .86, r * .8, r * .96), seg=16, rings=10), (0, -r * .08, 0), (0, 1, .25), False), (0, 0, r * .1), (0, 0, -1), False)
    band = fuse([sph((0, r * .12, r * .42), (r * .9, r * .26, r * .62))], r * .05, 2, 120)
    crest = fin([(0, r * .7, r * .8), (0, r * 1.25, r * .6), (0, r * 1.7, -r * .1), (0, r * 1.9, -r * 1.0), (0, r * 1.35, -r * .6), (0, r * 1.0, -r * .7), (0, r * .95, r * .1)], r * .12)
    gem = sph((0, r * .5, r * .9), (r * .13, r * .18, r * .1), seg=8, rings=5)
    rib = spikes([([(s * r * .25, r * .35, -r * .9), (s * r * .5, r * .5, -r * 1.5), (s * r * .7, r * .15, -r * 2.2), (s * r * .85, -r * .4, -r * 2.7)], [(r * .2, r * .06), (r * .22, r * .05), (r * .18, r * .04), (r * .03, r * .02)]) for s in (1, -1)], tris=160)
    knot = sph((0, r * .35, -r * .98), (r * .24, r * .2, r * .2), seg=8, rings=5)
    part('vexHead', [(SUIT, h), (TRIM, cowl, 160), (DARK, band), (TRIM, crest), (GLOW, gem), (GLOW, rib), (GLOW, knot)])
    pad = fuse([sph((a * .3, a * .3, 0), (a * 1.7, a * 1.2, a * 1.6)), cyl((a * 1.2, a * .7, 0), (a * 3.0, a * 2.1, 0), a * .6, a * .05, 8)], a * .12, 1, 120)
    part('vexArmU', [(SUIT, arm_upper(D, 1.15, 1.1, .85), 110), (TRIM, pad), (GLOW, torus((0, -D.upA * .7, 0), a * 1.0, a * .12, seg=10, rseg=4))])
    F = D.foA
    bracer = lathe([(a * .9, -F * .12), (a * 1.3, -F * .15), (a * 1.2, -F * .7), (a * .95, -F * .74)], seg=10)
    blade = fin([(a * 1.1, -F * .1, -a * .2), (a * 2.1, F * .5, -a * 1.6), (a * 1.6, -F * .2, -a * .6), (a * 1.25, -F * .7, -a * .1)], a * .16)
    part('vexArmF', [(SUIT, forearm(D), 90), (TRIM, bracer), (WHITE, blade), (DARK, fist(D, 1.45, 160)), (GLOW, torus((0, -F * .76, 0), a * 1.0, a * .13, seg=10, rseg=4))])
    kunai = joinall([box((l * 1.25, -D.thigh * .45, l * .2), (l * .16, D.thigh * .5, l * .5), bevel=l * .05, seg=1), cyl((l * 1.3, -D.thigh * .2, l * .2), (l * 1.3, -D.thigh * .02, l * .2), l * .22, l * .22, 6)])
    part('vexThigh', [(SUIT, thigh(D, 1.25, 1.12, .9), 110), (DARK, torus((0, -D.thigh * .45, l * .05), l * 1.2, l * .14, seg=10, rseg=4)), (WHITE, kunai)])
    S = D.shin
    bt = boot(D, .98, 1.12, 200, top=.62)
    deform(bt, lambda p: Vector((p.x * (1 - .5 * min(1, max(0, (p.z - l * 1.4) / (l * 1.8)))), p.y, p.z + max(0, p.z - l * 1.4) * .25)))
    wr = [torus((0, -S * k, -l * .05), l * 1.08, l * .12, seg=10, rseg=4) for k in (.22, .36, .5)]
    part('vexShin', [(SUIT, shin(D), 90), (TRIM, bt), (DARK, joinall(wr)), (GLOW, torus((0, -S * .64, 0), l * 1.22, l * .1, seg=10, rseg=4)), (DARK, sole(D, .9, 1.15), 40)])
    finish('vex', D, eye=(.36, .12, 1.0), mouth=None, face='mask', scarf=[0, round(-r * .75, 4), round(-r * .7, 4)])

# ---------------------------------------------------------------- NOVA: the zoner, a star-reader in a comet hat
def nova():
    H = 1.85
    D = Dims(H, hr=H * .138); tw, td, tL, r, a, l = D.tw * .88, D.td * .88, D.torsoL, D.hr, D.ar * .86, D.lr * .86
    D.tw, D.td, D.ar, D.lr = tw, td, a, l; D.shX = tw + a * .55; D.hipX = tw * .5
    t = torso_blob(D, chest=.95, waist=.66, tris=380)
    cape = lathe([(r * .56, tL * 1.06), (tw * 1.05, tL * .98), (tw * 1.5, tL * .8), (tw * 1.72, tL * .56), (tw * 1.6, tL * .54), (tw * 1.3, tL * .76), (r * .5, tL * .98)], seg=18, s=(1, 1, .82),
                 loop=True, bend=lambda p: (p.x, p.y + .05 * tL * math.sin(math.atan2(p.z, p.x) * 6) * min(1, max(0, (tL - p.y) / (tL * .4))), p.z))
    hem = torus((0, tL * .55, 0), tw * 1.66, H * .012, s=(1, 1, .82), seg=20, rseg=4)
    brooch = star(4, tw * .13, tw * .36, td * .22, (0, tL * .86, td * 1.12), rot=(-.5, 0, 0))
    sash = torus((0, tL * .08, 0), tw * .7, H * .024, s=(1, 1.5, td / tw * 1.02), seg=16, rseg=5)
    part('novaTorso', [(SUIT, t), (TRIM, cape, 300), (GLOW, hem), (GLOW, brooch), (TRIM, sash), (SKIN, neck(D, .36))])
    # hips: a bell skirt with a starred hem
    L = D.leg
    wave = lambda p: (p.x * (1 + .06 * math.sin(math.atan2(p.z, p.x) * 7) * min(1, -p.y / (L * .5))), p.y, p.z * (1 + .06 * math.sin(math.atan2(p.z, p.x) * 7) * min(1, max(0, -p.y) / (L * .5))))
    skirt = lathe([(tw * .74, tw * .2), (tw * .9, -L * .06), (tw * 1.16, -L * .32), (tw * 1.5, -L * .6), (tw * 1.86, -L * .78), (tw * 1.74, -L * .78), (tw * 1.3, -L * .56), (tw * .8, -L * .2)], seg=20, s=(1, 1, .9), loop=True, bend=wave)
    band = lathe([(tw * 1.76, -L * .7), (tw * 1.9, -L * .78), (tw * 1.84, -L * .8), (tw * 1.7, -L * .72)], seg=20, s=(1, 1, .9), loop=True, bend=wave)
    stars = []
    for i in range(6):
        an = i / 6 * 2 * PI + .3; rr = tw * 1.4
        stars.append(star(4, tw * .06, tw * .18, tw * .1, (math.cos(an) * rr, -L * (.5 + .06 * (i % 2)), math.sin(an) * rr * .9), rot=(0, PI / 2 - an, 0)))
    part('novaHips', [(SUIT, skirt, 420), (TRIM, band), (GLOW, joinall(stars)), (GLOW, torus((0, -L * .66, 0), tw * 1.68, H * .008, s=(1, 1, .9), seg=20, rseg=4))])
    # head: soft face, long silver hair, the hat: wide wavy brim, a cone that kinks back, a star on the tip
    h = head_blob(D, jaw=.92, nose=.7, brow=.6, chin=.85, tris=620)
    hair = [([(s * r * .78, r * .5, r * .3), (s * r * 1.0, -r * .2, r * .35), (s * r * .95, -r * 1.0, r * .3), (s * r * .7, -r * 1.7, r * .25)], [(r * .34, r * .2), (r * .34, r * .2), (r * .28, r * .16), (r * .04, r * .03)]) for s in (1, -1)]
    for i in range(5):
        x = (i / 4 - .5) * r * 1.7
        hair.append(([(x * .8, r * .4, -r * .7), (x, -r * .4, -r * 1.0), (x * 1.1, -r * 1.3, -r * .95), (x * 1.0, -r * 2.0 - abs(x) * .3, -r * .8)], [r * .42, r * .42, r * .34, r * .04]))
    hair.append(([(-r * .5, r * .6, r * .75), (-r * .1, r * .42, r * .98), (r * .5, r * .2, r * .92), (r * .9, -r * .15, r * .7)], [(r * .3, r * .16), (r * .3, r * .15), (r * .24, r * .12), (r * .04, r * .03)]))
    kink = lambda p: (p.x, p.y - .09 * r * (math.hypot(p.x, p.z) / r) ** 2 * (1 if p.y < r * .9 else 0) + (0 if p.y < r * 1.2 else -(p.y - r * 1.2) ** 2 * .22 / r), p.z - (0 if p.y < r * 1.0 else (p.y - r) ** 2 * .42 / r))
    HY = r * .36
    hat = lathe([(0, r * .86), (r * 1.0, r * .8), (r * 2.2, r * .78), (r * 2.25, r * .84), (r * 1.1, r * .9), (r * 1.0, r * 1.05), (r * .86, r * 1.6), (r * .6, r * 2.3), (r * .34, r * 2.9), (r * .14, r * 3.4), (0, r * 3.6)], seg=20, bend=kink, rot=(-.14, 0, .05), c=(0, HY, 0))
    tp = Euler((-.14, 0, .05), 'XYZ').to_matrix() @ Vector(kink(Vector((0, r * 3.6, 0)))) + Vector((0, HY, 0))
    hb = torus((0, r * 1.0 + HY, -r * .08), r * 1.04, r * .14, s=(1, 1.3, 1), rot=(-.14, 0, .05), seg=20, rseg=5)
    buckle = star(5, r * .14, r * .34, r * .12, (0, r * .98 + HY, r * 1.02), rot=(-.14, 0, 0))
    tipstar = joinall([star(5, r * .15, r * .4, r * .14, (tp.x, tp.y - r * .32, tp.z - r * .05), rot=(0, ry, .2)) for ry in (0, PI / 2)])
    part('novaHead', [(SKIN, h), (HAIR, spikes(hair, tris=460)), (SUIT, hat, 340), (TRIM, hb), (GLOW, buckle), (GLOW, tipstar)])
    puff = fuse([sph((a * .2, -a * .1, 0), (a * 1.6, a * 1.5, a * 1.6))], a * .14, 2, 90)
    part('novaArmU', [(SUIT, arm_upper(D, 1.1, 1.05, .85), 100), (SUIT, puff), (GLOW, torus((0, -a * 1.4, 0), a * 1.25, a * .13, seg=10, rseg=4))])
    F = D.foA
    sleeve = lathe([(a * .95, a * .1), (a * 1.25, -F * .3), (a * 2.3, -F * .86), (a * 2.45, -F * .98), (a * 2.2, -F * .98), (a * 1.6, -F * .74), (a * .7, -F * .5)], seg=12,
                   loop=True, bend=lambda p: (p.x, p.y, p.z - max(0, -p.y - F * .4) * .5))
    part('novaArmF', [(SUIT, sleeve), (TRIM, torus((0, -F * .92, -F * .26), a * 2.3, a * .16, seg=12, rseg=4)), (GLOVE, fist(D, 1.25, 150)), (SKIN, forearm(D, .7, .7, .62), 60)])
    part('novaThigh', [(TRIM, thigh(D, 1.15, 1.05, .9), 90)])
    S = D.shin
    bt = boot(D, .92, 1.0, 180, top=.6)
    deform(bt, lambda p: Vector((p.x * (1 - .4 * min(1, max(0, (p.z - l * 1.2) / (l * 1.8)))), p.y + max(0, p.z - l * 1.6) ** 2 * 3.2, p.z)))
    part('novaShin', [(TRIM, shin(D), 80), (BOOT, bt), (GLOW, sph((0, -S + l * 1.5, l * 3.1), l * .32, seg=8, rings=5)), (SUIT, torus((0, -S * .56, 0), l * 1.25, l * .2, seg=10, rseg=4))])
    finish('nova', D, eye=(.37, .08, 1.15), mouth=-.5, brow=.4, orb=1)

# ---------------------------------------------------------------- RIPTIDE: the spacer, a reef lancer with fins and a tail
def scallop(c, R, h, rot=None, ribs=7, s=1):
    return lathe([(0, h), (R * .45, h * .86), (R * .8, h * .5), (R, 0), (R * .86, -h * .06), (0, h * .5)], c, seg=ribs * 2, rot=rot, s=s,
                 bend=lambda p: (p.x * (1 + .09 * math.cos(math.atan2(p.z, p.x) * ribs)), p.y, p.z * (1 + .09 * math.cos(math.atan2(p.z, p.x) * ribs))))

def riptide():
    H = 2.0
    D = Dims(H); tw, td, tL, r, a, l = D.tw * .95, D.td, D.torsoL, D.hr, D.ar, D.lr
    D.tw = tw
    t = torso_blob(D, chest=1.0, waist=.7, pecs=.7, tris=460)
    plate = fuse([sph((0, tL * .7, td * .34), (tw * .9, tL * .26, td * .82))], H * .012, 3, 130)
    scales = [torus((0, tL * k, 0), tw * w, H * .014, s=(1, 1.4, td / tw * 1.08), seg=14, rseg=4) for k, w in ((.44, .86), (.3, .8), (.16, .82))]
    pearls = joinall([sph((math.sin(i / 8 * 2 * PI) * r * .7, tL * .96 + math.cos(i / 8 * 2 * PI) * 0, math.cos(i / 8 * 2 * PI) * r * .7), r * .13, seg=6, rings=4) for i in range(8)])
    gem = sph((0, tL * .74, td * 1.14), (tw * .2, tL * .12, td * .14), seg=8, rings=6)
    dorsal = fin([(0, tL * .95, -td * .8), (0, tL * 1.0, -td * 1.9), (0, tL * .55, -td * 1.5), (0, tL * .2, -td * .9)], H * .014)
    part('riptideTorso', [(SUIT, t), (TRIM, plate), (TRIM, joinall(scales)), (WHITE, pearls), (GLOW, gem), (HAIR, dorsal), (SKIN, neck(D, .4))])
    tass = both(lambda: scallop((tw * .8, -tw * .12, 0), tw * .5, tw * .22, rot=(0, 0, -1.75), s=(1, 1, 1.1)))
    part('riptideHips', [(SUIT, pelvis(D, tris=180)), (TRIM, tass[0], 90), (TRIM, tass[1], 90), (ACC, torus((0, tw * .1, 0), tw * .78, H * .018, s=(1, 1.3, td / tw * 1.03), seg=16, rseg=4)),
                         (GLOW, sph((0, tw * .1, td * .8), (tw * .16, tw * .2, tw * .1), seg=8, rings=5))])
    # tail: its own part on a pivot at the back of the hips so the game can sway it
    tl = skin([([(0, 0, 0), (0, -H * .06, -H * .09), (0, -H * .15, -H * .15), (0, -H * .23, -H * .22), (0, -H * .25, -H * .31)], [(tw * .42, tw * .42), (tw * .34, tw * .36), (tw * .22, tw * .26), (tw * .1, tw * .14), (tw * .05, tw * .06)], None)], sub=2)
    fluke = fin([(0, -H * .235, -H * .28), (0, -H * .07, -H * .45), (0, -H * .225, -H * .365), (0, -H * .33, -H * .43), (0, -H * .275, -H * .28)], H * .016)
    ridge = fin([(0, -H * .0, -H * .05), (0, -H * .02, -H * .17), (0, -H * .14, -H * .24), (0, -H * .14, -H * .14)], H * .012)
    part('riptideTail', [(SUIT, tl, 200), (HAIR, fluke), (HAIR, ridge)])
    # head: a sleek brow, a tall crest fin, fan ears, a gold circlet
    h = head_blob(D, ears=0, nose=.55, brow=.5, jaw=.94, tris=600)
    cr = [(0, r * .62, r * .82)] + [(0, r * (1.0 + 1.0 * math.sin(k / 7 * PI) ** .8 + (.12 if k % 2 else 0)), r * (.8 - k / 7 * 2.0)) for k in range(1, 7)] + [(0, r * .55, -r * 1.05), (0, r * .9, -r * .3)]
    crest = fin(cr, r * .1)
    ears = both(lambda: fin([(r * .88, -r * .05, r * .05), (r * 1.45, r * .7, -r * .45), (r * 1.3, r * .3, -r * .5), (r * 1.8, r * .15, -r * .95), (r * 1.4, -r * .12, -r * .7), (r * 1.55, -r * .55, -r * .95), (r * .9, -r * .4, -r * .1)], r * .09))
    circ = torus((0, r * .52, 0), r * .99, r * .07, s=(1, 1.3, 1.02), rot=(-.2, 0, 0), seg=20, rseg=4)
    cg = sph((0, r * .62, r * .93), (r * .15, r * .2, r * .1), seg=8, rings=5)
    cheeks = both(lambda: sph((r * .78, -r * .3, r * .35), (r * .06, r * .2, r * .22), seg=6, rings=4))
    part('riptideHead', [(SKIN, h), (HAIR, crest), (HAIR, ears[0]), (HAIR, ears[1]), (ACC, circ), (GLOW, cg), (SUIT, cheeks[0]), (SUIT, cheeks[1])])
    shell = scallop((a * .35, a * .55, 0), a * 2.3, a * 1.5, rot=(0, 0, -.5))
    part('riptideArmU', [(SKIN, arm_upper(D), 120), (TRIM, shell, 140), (ACC, torus((0, -D.upA * .62, 0), a * 1.1, a * .13, seg=10, rseg=4))])
    F = D.foA
    bracer = lathe([(a * .95, -F * .2), (a * 1.3, -F * .24), (a * 1.25, -F * .7), (a * .9, -F * .74)], seg=10)
    afin = fin([(a * .9, -F * .15, -a * .4), (a * 1.4, F * .25, -a * 2.6), (a * 1.2, -F * .25, -a * 1.6), (a * 1.3, -F * .5, -a * 2.2), (a * 1.0, -F * .72, -a * .5)], a * .13)
    part('riptideArmF', [(SKIN, forearm(D), 90), (TRIM, bracer), (HAIR, afin), (GLOVE, fist(D, 1.5, 170)), (GLOW, torus((0, -F * .46, 0), a * 1.34, a * .12, seg=10, rseg=4))])
    part('riptideThigh', [(SUIT, thigh(D), 120), (TRIM, scallop((l * .9, -D.thigh * .3, 0), l * 1.3, l * .5, rot=(0, 0, -1.6)), 70)])
    S = D.shin
    bt = boot(D, 1.0, 1.0, 190, top=.6)
    web = fin([(-l * 1.0, -S + l * .5, l * 1.6), (-l * 1.9, -S + l * .12, l * 3.6), (-l * .6, -S + l * .25, l * 3.2), (0, -S + l * .12, l * 4.1), (l * .6, -S + l * .25, l * 3.2), (l * 1.9, -S + l * .12, l * 3.6), (l * 1.0, -S + l * .5, l * 1.6)], l * .22)
    cfin = fin([(0, -S * .12, -l * .8), (0, -S * .2, -l * 2.6), (0, -S * .45, -l * 1.7), (0, -S * .55, -l * 2.3), (0, -S * .7, -l * .7)], l * .13)
    part('riptideShin', [(SUIT, shin(D), 90), (BOOT, bt), (HAIR, web), (HAIR, cfin), (ACC, torus((0, -S * .58, 0), l * 1.2, l * .12, seg=10, rseg=4))])
    # the trident: shaft along z through the right hand
    L0, L1 = -H * .42, H * .62
    shaft = cyl((0, 0, L0), (0, 0, L1), H * .016, H * .016, 8)
    prongs = spikes([([(0, 0, L1 - H * .02), (0, 0, L1 + H * .12), (0, 0, L1 + H * .3)], [H * .022, H * .026, H * .003]),
                     ([(0, 0, L1), (H * .085, 0, L1 + H * .04), (H * .095, 0, L1 + H * .13), (H * .075, 0, L1 + H * .24)], [H * .02, H * .02, H * .02, H * .003]),
                     ([(0, 0, L1), (-H * .085, 0, L1 + H * .04), (-H * .095, 0, L1 + H * .13), (-H * .075, 0, L1 + H * .24)], [H * .02, H * .02, H * .02, H * .003])], sub=1, tris=260)
    rings = joinall([torus((0, 0, z), H * .024, H * .01, rot=(PI / 2, 0, 0), seg=8, rseg=4) for z in (L1 - H * .05, -H * .06, H * .06)])
    butt = joinall([cyl((0, 0, L0), (0, 0, L0 - H * .08), H * .024, H * .002, 6)])
    part('riptideTrident', [(ACC, shaft), (GLOW, prongs), (TRIM, rings), (GLOW, butt)])
    finish('riptide', D, eye=(.38, .1, 1.12), mouth=-.48, brow=.4,
           extra=[{'part': 'Tail', 'bone': 'hips', 'at': [0, round(-tw * .1, 4), round(-td * .7, 4)], 'fx': 'tail'},
                  {'part': 'Trident', 'bone': 'elR', 'at': [0, round(-F - a * .2, 4), 0]}])

# ---------------------------------------------------------------- EMBER: the rushdown, a fire dancer with living-flame hair
def ember():
    H = 1.9
    D = Dims(H); tw, td, tL, r, a, l = D.tw * .94, D.td, D.torsoL, D.hr, D.ar, D.lr
    D.tw = tw
    t = torso_blob(D, chest=1.0, waist=.72, pecs=.75, tris=440)
    jacket = fuse([sph((0, tL * .72, 0), (tw * 1.08, tL * .36, td * 1.1))], H * .012, 2)
    cut(jacket, (0, tL * .5, 0), (0, -1, .12), False)
    deform(jacket, lambda p: p if not (p.z > 0 and abs(p.x) < tw * .2 + tw * .5 * max(0, (p.y - tL * .5) / (tL * .5))) else Vector((p.x, p.y, td * .2)))
    dec(jacket, 240)
    collar = lathe([(r * .56, tL * .92), (r * .82, tL * .98), (r * .98, tL * 1.14), (r * .9, tL * 1.16), (r * .68, tL * 1.0)], seg=14, loop=True)
    cut(collar, (0, 0, r * .05), (0, -.1, 1), False)
    trimr = torus((0, tL * .5, td * .02), tw * 1.04, H * .012, rot=(-.12, 0, 0), s=(1, 1.4, td / tw * 1.08), seg=16, rseg=4)
    pend = prism([(0, tw * .2), (-tw * .13, tw * .04), (-tw * .08, -tw * .16), (0, -tw * .08), (tw * .08, -tw * .16), (tw * .13, tw * .04)], td * .2, (0, tL * .7, td * .98))
    chain = torus((0, tL * .86, td * .3), tw * .4, H * .006, rot=(1.1, 0, 0), seg=12, rseg=3)
    part('emberTorso', [(SKIN, t), (SUIT, jacket), (TRIM, collar, 120), (GLOW, trimr), (GLOW, pend), (ACC, chain), (SKIN, neck(D))])
    sash = torus((0, tw * .12, 0), tw * .82, H * .03, s=(1, 1.5, td / tw * 1.04), seg=16, rseg=6)
    knot = cyl((tw * .5, tw * .12, td * .7), (tw * .62, tw * .12, td * .98), tw * .24, tw * .2, 8)
    ends = [fin([(tw * .5, tw * .1, td * .85), (tw * .75, tw * .1, td * .8), (tw * .95, -D.leg * .5, td * .8), (tw * .6, -D.leg * .42, td * .9)], H * .014),
            fin([(tw * .45, tw * .1, td * .9), (tw * .62, tw * .1, td * .92), (tw * .5, -D.leg * .34, td * 1.05), (tw * .26, -D.leg * .3, td * 1.0)], H * .014)]
    part('emberHips', [(SUIT, pelvis(D, 1.08, tris=200)), (TRIM, sash), (ACC, knot), (GLOW, ends[0]), (TRIM, ends[1])])
    # head: sharp grin-ready face, a headband, flame-root hair; the flame itself is a separate part that flickers
    h = head_blob(D, tris=640)
    capm = cut(sph((0, r * .2, -r * .12), (r * 1.04, r * .95, r * 1.03)), (0, r * .55, r * .5), (0, -.75, .66), fill=False)
    circ = torus((0, r * .56, -r * .02), r * 1.0, r * .06, s=(1, 1.2, 1.03), rot=(-.2, 0, 0), seg=20, rseg=4)
    cg = prism([(0, r * .26), (-r * .15, 0), (0, -r * .2), (r * .15, 0)], r * .12, (0, r * .7, r * .9), rot=(-.3, 0, 0))
    burns = both(lambda: spikes([([(r * .92, r * .3, r * .1), (r * 1.0, -r * .2, r * .2), (r * .9, -r * .7, r * .35)], [(r * .2, r * .1), (r * .18, r * .09), (r * .03, r * .02)])], tris=40))
    part('emberHead', [(SKIN, h), (HAIR, capm, 140), (ACC, circ), (GLOW, cg), (HAIR, burns[0]), (HAIR, burns[1])])
    fl = []
    rnd = random.Random(11)
    for i in range(11):
        row = 0 if i < 6 else 1; j = i - 6 if row else i; n = 5 if row else 6
        an = (j / (n - 1) - .5) * (1.9 if row else 2.5)
        x = math.sin(an) * r * .62; z0 = -r * .4 if row else r * .2
        Lh = r * (2.3 if row else 1.7) * (1 - abs(an) * .2) * (.85 + rnd.random() * .3)
        wv = (rnd.random() - .5) * r * .5
        fl.append(([(x, 0, z0), (x * 1.3 + wv * .5, Lh * .35, z0 - Lh * .12), (x * 1.2 - wv, Lh * .7, z0 - Lh * .36), (x * .9 + wv, Lh, z0 - Lh * .5)], [r * .36, r * .4, r * .24, r * .02]))
    part('emberFlame', [(HAIR, spikes(fl, tris=620))])
    band = torus((0, -D.upA * .4, 0), a * 1.22, a * .14, seg=10, rseg=4)
    fpad = spikes([([(a * .3, a * .2, z * a), (a * 1.6, a * 1.2, z * a * 1.2), (a * 2.3 - abs(z) * a * .5, a * (2.9 - abs(z) * .9), z * a * 1.3)], [a * .7, a * .6, a * .05]) for z in (-.9, 0, .9)], tris=150)
    part('emberArmU', [(SKIN, arm_upper(D, 1.25, 1.28, .92), 140), (GLOW, band), (SUIT, sph((a * .2, a * .2, 0), (a * 1.6, a * 1.3, a * 1.6), seg=10, rings=7)), (TRIM, fpad)])
    F = D.foA
    wraps = joinall([torus((0, -F * k, 0), a * (1.02 + .1 * (i % 2)), a * .2, rot=(.15 * (-1) ** i, 0, .2 * (-1) ** i), seg=10, rseg=4) for i, k in enumerate((.3, .45, .6, .74))])
    kn = joinall([sph((a * (.2 + x), -F - a * 1.25, a * .3), a * .34, seg=6, rings=4) for x in (-.8, 0, .8)])
    part('emberArmF', [(SKIN, forearm(D), 90), (GLOVE, wraps), (GLOVE, fist(D, 1.55, 180)), (GLOW, kn)])
    part('emberThigh', [(SUIT, thigh(D, 1.6, 1.75, 1.5), 130)])
    S = D.shin
    pant = skin([([(0, l * .1, 0), (0, -S * .3, -l * .1), (0, -S * .56, 0), (0, -S * .66, 0)], [l * 1.5, l * 1.72, l * 1.5, l * .9], None)])
    foot = fuse([sph((0, -S + l * .55, l * .1), (l * .95, l * .8, l * 1.1)), sph((0, -S + l * .4, l * 1.3), (l * 1.05, l * .55, l * 1.5)), cyl((0, -S * .6, 0), (0, -S + l * .5, 0), l * .78, l * .8, 10)] +
                [sph((x * l, -S + l * .3, l * 2.6 - abs(x) * l * .3), l * .32) for x in (-.7, 0, .7)], l * .09, 2)
    deform(foot, lambda p: Vector((p.x, max(p.y, -S + l * .02), p.z))); dec(foot, 200)
    part('emberShin', [(SUIT, pant, 130), (SKIN, foot), (TRIM, torus((0, -S * .62, 0), l * 1.0, l * .2, seg=10, rseg=4)), (GLOW, torus((0, -S * .78, 0), l * .92, l * .15, seg=10, rseg=4))])
    finish('ember', D, eye=(.37, .1, 1.12), mouth=-.46, brow=.42,
           extra=[{'part': 'Flame', 'bone': 'head', 'at': [0, round(r * .5, 4), round(-r * .05, 4)], 'fx': 'flames', 'shadow': 0}])

# ---------------------------------------------------------------- KODIAK: the grappler, a champion bear in a title belt
def kodiak():
    H = 2.25
    D = Dims(H, 'heavy', hr=H * .132); tw, td, tL, r, a, l = D.tw, D.td, D.torsoL, D.hr, D.ar, D.lr
    FUR = dict(disp=H * .018, disp_size=.035)
    t = torso_blob(D, chest=1.02, waist=1.0, belly=.98, traps=1.25, tris=640, **FUR)
    patch = fuse([sph((0, tL * .6, td * .62), (tw * .6, tL * .34, td * .52))], H * .012, 2, 110, H * .012, .035)
    sing = fuse([sph((0, tL * .16, td * .08), (tw * 1.04, tL * .36, td * 1.14))], H * .012, 2, 200)
    strap = torus((0, tL * .6, 0), tw * 1.0, H * .022, rot=(0, 0, -.7), s=(1.1, 2.2, td / tw * 1.16), seg=16, rseg=4)
    part('kodiakTorso', [(SUIT, t), (WHITE, patch), (GLOVE, sing), (GLOVE, strap)])
    belt = torus((0, tw * .2, 0), tw * 1.02, H * .034, s=(1, 1.7, td / tw * 1.3), seg=18, rseg=5)
    plate = joinall([cyl((0, tw * .2, td * 1.22), (0, tw * .2, td * 1.42), tw * .44, tw * .4, 12), cyl((0, tw * .2, td * 1.4), (0, tw * .2, td * 1.48), tw * .31, tw * .27, 12)])
    sides = both(lambda: box((tw * .7, tw * .2, td * 1.06), (tw * .3, tw * .34, H * .02), bevel=H * .006, rot=(0, .62, 0), seg=1))
    gem = star(5, tw * .09, tw * .22, td * .1, (0, tw * .2, td * 1.5))
    tail = fuse([sph((0, 0, -td * 1.0), tw * .26)], H * .012, 1, 50, H * .012, .035)
    part('kodiakHips', [(GLOVE, pelvis(D, 1.06, tris=220)), (ACC, belt), (ACC, plate), (ACC, sides[0]), (ACC, sides[1]), (GLOW, gem), (SUIT, tail)])
    # head: a broad bear skull with a cream muzzle, a dark nose, cheek ruffs and round ears
    obs = [sph((0, r * .08, -r * .05), (r * 1.1, r * .96, r * 1.0)), sph((0, -r * .32, r * .1), (r * .98, r * .66, r * .86))]
    for s in (1, -1): obs += [sph((s * r * .82, -r * .42, r * .2), (r * .42, r * .36, r * .4)), sph((s * r * .4, r * .32, r * .66), (r * .3, r * .15, r * .22))]
    h = fuse(obs, r * .04, 4, 640, r * .07, .035)
    muz = fuse([sph((0, -r * .34, r * .82), (r * .52, r * .4, r * .46)), sph((0, -r * .5, r * .7), (r * .44, r * .3, r * .4))], r * .04, 3, 200)
    nose = sph((0, -r * .16, r * 1.22), (r * .2, r * .14, r * .14), seg=10, rings=6)
    ears = both(lambda: fuse([sph((r * .82, r * .82, -r * .05), (r * .42, r * .42, r * .22))], r * .05, 2, 90, r * .05, .035))
    inner = both(lambda: sph((r * .82, r * .8, r * .1), (r * .24, r * .24, r * .1), seg=8, rings=5))
    part('kodiakHead', [(SUIT, h), (WHITE, muz), (DARK, nose), (SUIT, ears[0]), (SUIT, ears[1]), (TRIM, inner[0]), (TRIM, inner[1])])
    au = fuse([arm_upper(D, 1.3, 1.3, 1.0), sph((a * .2, a * .2, 0), (a * 1.6, a * 1.4, a * 1.6))], H * .012, 2, 190, **FUR)
    part('kodiakArmU', [(SUIT, au)])
    F = D.foA
    fa = fuse([forearm(D, 1.0, 1.25, 1.0)], H * .012, 1, 120, **FUR)
    tape = lathe([(a * 1.05, -F * .48), (a * 1.22, -F * .5), (a * 1.26, -F * .74), (a * 1.05, -F * .78)], seg=10)
    paw = fuse([sph((0, -F, 0), (a * 1.6, a * 1.5, a * 1.75)), sph((-a * .2, -F + a * .2, a * 1.4), a * .7)], a * .12, 2, 150, H * .01, .035)
    claws = joinall([cyl((x * a, -F - a * 1.2, a * (1.0 - abs(x) * .2)), (x * a * 1.1, -F - a * 1.75, a * 1.6), a * .26, a * .03, 5) for x in (-.9, 0, .9)])
    pad = sph((-a * .1, -F - a * .2, a * 1.5), (a * .8, a * .6, a * .4), seg=8, rings=5)
    part('kodiakArmF', [(SUIT, fa), (GLOVE, tape), (SUIT, paw), (WHITE, claws), (TRIM, pad)])
    th = fuse([thigh(D, 1.4, 1.34, 1.08)], H * .012, 1, 140, **FUR)
    part('kodiakThigh', [(SUIT, th), (GLOVE, torus((0, -D.thigh * .16, 0), l * 1.38, l * .22, seg=10, rseg=4))])
    S = D.shin
    sn = fuse([shin(D, 1.08, 1.16, .95)], H * .012, 1, 100, **FUR)
    kpad = fuse([sph((0, -S * .02, l * .75), (l * .95, l * 1.0, l * .6))], l * .12, 1, 60)
    bt = boot(D, 1.08, .95, 230, top=.46)
    laces = joinall([cyl((-l * .6, -S * k, l * 1.12), (l * .6, -S * (k + .05), l * 1.12), l * .09, l * .09, 5) for k in (.52, .62, .72)])
    bclaws = joinall([cyl((x * l, -S + l * .45, l * 2.9), (x * l * 1.1, -S + l * .2, l * 3.6), l * .26, l * .03, 5) for x in (-.7, 0, .7)])
    part('kodiakShin', [(SUIT, sn), (GLOVE, kpad), (BOOT, bt), (WHITE, laces), (WHITE, bclaws), (ACC, lathe([(l * 1.22, -S * .44), (l * 1.42, -S * .43), (l * 1.42, -S * .5), (l * 1.22, -S * .51)], seg=10)), (DARK, sole(D, 1.08, .95), 40)])
    finish('kodiak', D, eye=(.4, .12, .8), mouth=-.6, face='bead', brow=.4)

# ---------------------------------------------------------------- COG: the gadgeteer, a wind-up tin automaton with a jetpack
def ribbed(p0, p1, r, n, k=.22, seg=10):
    """a concertina tube from p0 to p1 (both on the y axis)."""
    y0, y1 = p0, p1; prof = [(r * .7, y0)]
    for i in range(n):
        ya = y0 + (y1 - y0) * (i + .5) / n
        prof += [(r * (1 + k), ya - (y1 - y0) / n * .25), (r * (1 + k), ya + (y1 - y0) / n * .25), (r * (1 - k), y0 + (y1 - y0) * (i + 1) / n)]
    prof[-1] = (r * .7, y1)
    return lathe(prof, seg=seg)

def cog():
    H = 1.95
    D = Dims(H, hr=H * .125); tw, td, tL, r, a, l = D.tw, D.td * 1.12, D.torsoL, D.hr, D.ar, D.lr
    D.td = td; D.headY = r * 1.12
    barrel = lathe([(0, tL * .02), (tw * .78, tL * .02), (tw * 1.0, tL * .14), (tw * 1.08, tL * .5), (tw * 1.02, tL * .84), (tw * .8, tL * .98), (tw * .5, tL * 1.02), (0, tL * 1.02)], seg=18, s=(1, 1, td / tw))
    hoops = joinall([torus((0, tL * k, 0), tw * w, H * .014, s=(1, 1.5, td / tw), seg=18, rseg=4) for k, w in ((.16, 1.03), (.86, 1.02))])
    wheel = gear(10, tw * .34, tw * .46, td * .12, (0, tL * .54, td * 1.06))
    hub = cyl((0, tL * .54, td * 1.02), (0, tL * .54, td * 1.18), tw * .2, tw * .17, 10)
    rivets = joinall([sph((s * tw * .78, tL * k, td * .62), H * .014, seg=6, rings=4) for s in (1, -1) for k in (.3, .52, .74)])
    hatch = box((tw * .52, tL * .26, td * .9), (tw * .4, tL * .16, H * .012), bevel=H * .004, rot=(0, .5, 0), seg=1)
    nk = ribbed(tL * .98, tL * 1.0 + r * .3, r * .42, 2, .2, 10)
    tanks = both(lambda: joinall([cyl((tw * .46, tL * .2, -td * 1.32), (tw * .46, tL * .82, -td * 1.32), tw * .32, tw * .32, 10), sph((tw * .46, tL * .82, -td * 1.32), tw * .32, seg=10, rings=6)]))
    noz = both(lambda: cyl((tw * .46, tL * .2, -td * 1.32), (tw * .46, tL * -.02, -td * 1.32), tw * .2, tw * .32, 10))
    nglow = both(lambda: cyl((tw * .46, tL * -.02, -td * 1.32), (tw * .46, tL * -.04, -td * 1.32), tw * .26, tw * .24, 10))
    bridge = box((0, tL * .55, -td * 1.1), (tw * 1.3, tL * .34, td * .4), bevel=H * .008, seg=1)
    part('cogTorso', [(SUIT, barrel), (TRIM, hoops), (ACC, wheel), (GLOW, hub), (ACC, rivets), (TRIM, hatch), (DARK, nk), (TRIM, joinall(tanks)), (DARK, joinall(noz)), (GLOW, joinall(nglow)), (TRIM, bridge)])
    disc = lathe([(0, tw * .26), (tw * .7, tw * .26), (tw * .86, tw * .08), (tw * .8, -tw * .2), (tw * .4, -tw * .36), (0, -tw * .36)], seg=16, s=(1, 1, td / tw))
    balls = both(lambda: sph((D.hipX, -tw * .2, 0), l * 1.25, seg=10, rings=6))
    part('cogHips', [(TRIM, disc), (DARK, joinall(balls)), (ACC, box((0, 0, td * .84), (tw * .5, tw * .2, H * .012), bevel=H * .004, seg=1))])
    # head: a rounded tin box with a screen face, ear dials, a jaw grille and an aerial; the wind-up key is its own part
    hd = box((0, 0, 0), (r * 2.1, r * 1.8, r * 1.95), bevel=r * .3, seg=3)
    screen = box((0, r * .1, r * .93), (r * 1.72, r * 1.02, r * .16), bevel=r * .07, seg=2)
    dials = both(lambda: joinall([cyl((r * 1.0, 0, 0), (r * 1.26, 0, 0), r * .38, r * .34, 10)]))
    dglow = both(lambda: cyl((r * 1.26, 0, 0), (r * 1.3, 0, 0), r * .2, r * .18, 8))
    grille = joinall([box((x * r, -r * .62, r * .97), (r * .1, r * .3, r * .08), bevel=r * .02, seg=1) for x in (-.45, -.15, .15, .45)])
    rod = cyl((r * .55, r * .85, -r * .1), (r * .62, r * 2.1, -r * .2), r * .05, r * .04, 6)
    ball = sph((r * .62, r * 2.18, -r * .2), r * .17, seg=10, rings=6)
    capd = lathe([(r * .7, r * .9), (r * .62, r * 1.02), (r * .3, r * 1.1), (0, r * 1.1)], seg=12)
    part('cogHead', [(SUIT, hd), (DARK, screen), (TRIM, joinall(dials)), (GLOW, joinall(dglow)), (TRIM, grille), (TRIM, rod), (GLOW, ball), (TRIM, capd)])
    wing = lambda s: prism([(0, r * .1), (s * r * .2, r * .46), (s * r * .7, r * .5), (s * r * .86, r * .1), (s * r * .7, -r * .3), (s * r * .2, -r * .26)][::s], r * .12, (0, 0, -r * .62))
    key = joinall([cyl((0, 0, 0), (0, 0, -r * .7), r * .09, r * .09, 6), wing(1), wing(-1)])
    part('cogKey', [(ACC, key)])
    U = D.upA
    part('cogArmU', [(TRIM, sph((0, 0, 0), a * 1.45, seg=10, rings=7)), (DARK, ribbed(-a * .6, -U * .92, a * .78, 4, .22, 8)), (ACC, torus((0, -a * 1.0, 0), a * 1.0, a * .16, seg=10, rseg=4))])
    F = D.foA
    cuff = lathe([(0, a * .5), (a * .9, a * .5), (a * 1.05, 0), (a * 1.5, -F * .62), (a * 1.6, -F * .78), (a * 1.2, -F * .86), (0, -F * .86)], seg=12)
    claws = spikes([([(math.cos(an) * a * .7, -F * .84, math.sin(an) * a * .7), (math.cos(an) * a * 1.5, -F - a * .7, math.sin(an) * a * 1.5), (math.cos(an) * a * .7, -F - a * 1.7, math.sin(an) * a * .7)], [a * .42, a * .4, a * .12]) for an in (PI / 2, PI / 2 + 2.1, PI / 2 - 2.1)], sub=1, tris=200)
    part('cogArmF', [(TRIM, sph((0, 0, 0), a * 1.0, seg=8, rings=6)), (SUIT, cuff), (TRIM, claws), (GLOW, torus((0, -F * .68, 0), a * 1.6, a * .15, seg=12, rseg=4)), (ACC, sph((a * 1.2, -F * .3, 0), a * .28, seg=6, rings=4))])
    T = D.thigh
    part('cogThigh', [(DARK, ribbed(-l * .3, -T * .96, l * .84, 4, .22, 8)), (TRIM, sph((0, -T, 0), l * 1.1, seg=8, rings=6))])
    S = D.shin
    bell = lathe([(0, l * .3), (l * .85, l * .3), (l * 1.0, -S * .1), (l * 1.5, -S * .62), (l * 1.6, -S * .72), (l * 1.2, -S * .76), (0, -S * .76)], seg=12)
    foot = fuse([sph((0, -S + l * .5, l * .6), (l * 1.5, l * 1.05, l * 2.2))], l * .1, 2)
    deform(foot, lambda p: Vector((p.x, max(p.y, -S + l * .1), p.z))); dec(foot, 170)
    part('cogShin', [(SUIT, bell), (TRIM, foot), (DARK, sole(D, 1.2, 1.0), 40), (GLOW, torus((0, -S * .66, 0), l * 1.56, l * .12, seg=12, rseg=4)), (ACC, joinall([sph((x * l, -S + l * 1.1, l * 1.9), l * .2, seg=6, rings=4) for x in (-.6, .6)]))])
    finish('cog', D, eye=(.42, .14, 1.0), mouth=None, face='visor',
           nozzles=[[round(s * tw * .46, 4), round(-tL * .06, 4), round(-td * 1.32, 4)] for s in (1, -1)],
           extra=[{'part': 'Key', 'bone': 'head', 'at': [0, round(r * .1, 4), round(-r * .95, 4)], 'fx': 'key'}])

FIGHTERS = {'bolt': bolt, 'granite': granite, 'vex': vex, 'nova': nova, 'riptide': riptide, 'ember': ember, 'kodiak': kodiak, 'cog': cog}

def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    names = [a for a in sys.argv[1:] if a in FIGHTERS] or list(FIGHTERS)
    for n in names: FIGHTERS[n]()
    obs = [o for o, _ in PARTS.values()]
    for o in obs: o.hide_render = True
    for o in obs:
        o.hide_render = False; K.bake_ao([o], samples=24); o.hide_render = True
    kit = {}; total = 0
    for name, (o, flat) in PARTS.items():
        kit[name] = pack(o, flat); total += tri_count(o)
        print(name, tri_count(o), 'tris')
    print('total', total, 'tris')
    js = ('// Generated by tools/blender/brawlkit.py in Blender ' + bpy.app.version_string + '. Do not edit by hand.\n'
          '// The PLATFORM BRAWL fighters as rigid sculpted parts with pivots at their joints: quantised positions (p),\n'
          '// area-weighted normals (N), baked ambient occlusion (a), palette slot per vertex (s), triangles (i).\n'
          '// Left limbs only; the game mirrors them. Axes: x = the fighter\'s left, y = up, z = forward.\n'
          'export const BRAWLERS=' + json.dumps(kit, separators=(',', ':')) + ';\n'
          'export const BRAWL_META=' + json.dumps(META, separators=(',', ':')) + ';\n')
    out = os.environ.get('BRAWL_OUT') or os.path.join(K.ROOT, 'js', 'chars3d', 'brawlers.js')
    with open(out, 'w') as f: f.write(js)
    print(out, len(js) // 1024, 'KB')
    if os.environ.get('BRAWL_BLEND'): bpy.ops.wm.save_as_mainfile(filepath=os.environ['BRAWL_BLEND'])

if __name__ == '__main__':
    main()
