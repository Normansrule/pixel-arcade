# Pixel Arcade character kit, built in Blender (bpy 5.x):
#   python3 tools/blender/charkit.py            -> writes js/chars3d/kit.js
#   python3 tools/blender/charkit.py --render D -> also renders clay and colour turntables of every hairstyle into folder D
# The head is sculpted from a dense quad sphere by layered, symmetric form brushes (skull, jaw, brow ridge, eye sockets, nose,
# lips, chin, cheekbones), ears are modelled separately, then Blender's Decimate keeps the detail where the curvature is and
# Cycles bakes ambient occlusion into vertex colours. Hair is swept clumps (lens-shaped cross-sections along guided flow
# lines) in six styles, plus brows. Everything is exported as compact quantised arrays for three.js; no runtime loader needed.
import bpy, bmesh, math, sys, os, base64, struct, json, random
from mathutils import Vector
from mathutils.bvhtree import BVHTree

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
RENDER = sys.argv[sys.argv.index('--render') + 1] if '--render' in sys.argv else None

def smooth(a, b, x):
    t = max(0.0, min(1.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)

# ---------------------------------------------------------------- head sculpt
# Blender axes: +Z up, the face looks toward -Y, +X is the character's left. Head half-height = 1.
def skull(v):
    x, y, z = v
    X, Y, Z = x * .80, y * .90, z * (1.0 if z > 0 else .88)
    if y > 0: Y *= 1 + .10 * max(0, z + .2)            # occipital bulge
    t = smooth(.15, -1.0, z)                            # jaw taper toward the chin
    X *= 1 - .16 * t ** 1.7
    Y *= (1 - .50 * t) if y > 0 else (1 - .10 * t)
    if z > .55: X *= 1 - .08 * (z - .55)                # narrower crown
    return Vector((X, Y, Z))

# form brushes: (cx, cz, sx, sz, amount) pushing the surface forward (-Y) on the front of the face
FORMS = [
    (.34, .10, .17, .12, -.085), (-.34, .10, .17, .12, -.085),     # eye sockets
    (.33, .31, .22, .055, .032), (-.33, .31, .22, .055, .032),     # brow ridge
    (0, .25, .08, .08, .012),                                      # glabella
    (0, .04, .05, .16, .05),                                       # nose bridge
    (0, -.16, .075, .07, .14), (0, -.225, .055, .045, .04),        # nose tip and ball
    (.093, -.235, .045, .04, .045), (-.093, -.235, .045, .04, .045),  # alar wings
    (.045, -.285, .025, .018, -.025), (-.045, -.285, .025, .018, -.025),  # nostrils
    (0, -.37, .03, .04, -.012),                                    # philtrum
    (0, -.44, .13, .035, .02),                                    # upper lip
    (.14, -.465, .028, .028, -.016), (-.14, -.465, .028, .028, -.016), # mouth corners
    (0, -.55, .1, .04, .024),                                     # lower lip
    (0, -.63, .1, .028, -.018),                                    # mentolabial fold
    (0, -.78, .2, .1, .045),                                      # chin
    (.47, -.06, .17, .13, .045), (-.47, -.06, .17, .13, .045),     # cheekbones
    (.52, -.42, .14, .14, -.018), (-.52, -.42, .14, .14, -.018),   # cheek hollows
]

def head_point(v):
    p = skull(v)
    f = -v.normalized().y
    wf = smooth(.30, .80, f)
    if wf > 0:
        d = 0.0
        for cx, cz, sx, sz, a in FORMS:
            d += a * math.exp(-(((p.x - cx) / sx) ** 2 + ((p.z - cz) / sz) ** 2) / 2)
        p.y -= d * wf
        p.y += .05 * wf * smooth(.2, .9, f)             # flatten the face plane a touch
        mz = -.5 + 1.6 * p.x * p.x                      # smiling mouth line: corners turn up
        p.y += .022 * wf * math.exp(-((p.z - mz) / .014) ** 2 / 2) * math.exp(-(abs(p.x) / .15) ** 4)
    return p

def quad_sphere(n):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=2)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=n - 1, use_grid_fill=True)
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-5)
    for v in bm.verts:
        v.co = v.co.normalized()
    return bm

def to_obj(bm, name):
    if name.startswith(('hair', 'brows')):
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    for p in me.polygons: p.use_smooth = True
    return ob

def ear(side):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=20, v_segments=14, radius=1)
    for v in bm.verts:
        x, y, z = v.co
        # flattened shell: thin across X, cupped on the outside, rim rolled
        X = x * .07
        if x * side > 0: X -= side * .045 * math.exp(-((y / .5) ** 2 + (z / .55) ** 2))   # concha bowl
        Y = y * .14
        Z = z * .23 * (1 + .25 * max(0, z))
        v.co = Vector((X, Y, Z))
    for v in bm.verts:   # tilt back, lobe forward, sit on the skull
        x, y, z = v.co
        a = -.22
        y, z = y * math.cos(a) - z * math.sin(a), y * math.sin(a) + z * math.cos(a)
        v.co = Vector((x + side * .785, y + .1, z + .02))
    return bm

def build_head():
    bm = quad_sphere(56)
    for v in bm.verts:
        v.co = head_point(v.co.copy())
    head = to_obj(bm, 'head')
    for s in (1, -1):
        e = to_obj(ear(s), 'ear')
        join(head, e)
    return head

def join(a, b):
    bpy.ops.object.select_all(action='DESELECT')
    a.select_set(True); b.select_set(True)
    bpy.context.view_layer.objects.active = a
    bpy.ops.object.join()

def decimate(ob, ratio):
    m = ob.modifiers.new('dec', 'DECIMATE')
    m.ratio = ratio
    m.use_symmetry = True
    m.symmetry_axis = 'X'
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.modifier_apply(modifier='dec')

def copy_obj(ob, name):
    o2 = ob.copy(); o2.data = ob.data.copy(); o2.name = name
    bpy.context.scene.collection.objects.link(o2)
    return o2

def bvh_of(ob):
    bm = bmesh.new(); bm.from_mesh(ob.data)
    t = BVHTree.FromBMesh(bm); bm.free()
    return t

# ---------------------------------------------------------------- hair
def scalp(az, el, k=1.0):
    d = Vector((math.sin(az) * math.cos(el), -math.cos(az) * math.cos(el), math.sin(el)))
    return skull(d) * k

def outside(p, k=1.06):
    # keep strands just outside the skull surface (a little wider over the ears)
    L = p.length
    if L < 1e-6: return p
    d = p / L
    rs = skull(d).length * (k - .02)
    if abs(d.x) > .55 and -.35 < p.z < .35: rs += .07
    return d * rs if L < rs else p

def sweep(bm, path, w0, th=.38, prof=8, taper=.8, bulge=.25, uvs=None, flat_out=None, root=.3):
    """Lens cross-section swept along path; width tapers to a point."""
    n = len(path)
    rings = []
    for i, p in enumerate(path):
        t = i / (n - 1)
        T = (path[min(i + 1, n - 1)] - path[max(i - 1, 0)]).normalized()
        N = (p - Vector((0, .05, .1))).normalized() if flat_out is None else flat_out(p, t)
        N = (N - T * N.dot(T)).normalized()
        B = T.cross(N).normalized()
        w = w0 * (1 - t) ** taper * (1 + bulge * math.sin(math.pi * min(1, t * 1.4))) * (root + (1 - root) * smooth(0, .22, t))
        if i == n - 1: w = 0.0
        ring = []
        for k in range(prof):
            a = k / prof * 2 * math.pi
            cx, cy = math.cos(a), math.sin(a)
            # lens: pointed edges, fuller middle; thickness bias outward so the inner face hugs the head
            yy = cy * (abs(cy) ** .2) * th
            ring.append(bm.verts.new(p + B * (cx * w) + N * (yy * w + w * th * .25)))
            if uvs is not None: uvs.append((k / prof, t))
        rings.append(ring)
    for i in range(n - 1):
        for k in range(prof):
            a, b = rings[i][k], rings[i][(k + 1) % prof]
            c, d = rings[i + 1][(k + 1) % prof], rings[i + 1][k]
            try: bm.faces.new((a, b, c, d))
            except ValueError: pass
    return rings

def flow_path(p0, d0, steps, step, flow, k=1.06):
    pts = [p0.copy()]
    p, d = p0.copy(), d0.normalized()
    for i in range(steps):
        t = (i + 1) / steps
        d = (d + flow(p, t)).normalized()
        q = outside(p + d * step, k)
        d = (q - p).normalized()
        p = q
        pts.append(p.copy())
    return pts

def toward(target, s=1.0):
    return lambda p, t: (target - p).normalized() * s

def hairline(az, front=.5, back=-.4):
    a = abs(az)
    return front - (front - .22) * smooth(.25, 1.3, a) - (.22 - back) * smooth(1.7, 2.9, a)

def cap(bm, uvs, front=.5, back=-.4, k=1.012):
    src = quad_sphere(20)
    keep = {}
    for v in src.verts:
        p = skull(v.co.copy())
        az = math.atan2(v.co.x, -v.co.y)
        if p.z > hairline(az, front, back) + .1 + .06 * smooth(1.2, 0, abs(az)):
            keep[v] = bm.verts.new(p * k)
            uvs.append((0, 0))
    for f in src.faces:
        if all(v in keep for v in f.verts):
            bm.faces.new([keep[v] for v in f.verts])
    src.free()

STYLES = {}
def style(name):
    def deco(f): STYLES[name] = f; return f
    return deco

R = random.Random(7)
def jitter(a): return (R.random() - .5) * 2 * a

def clump(bm, uvs, az, el, flow, steps, length, w, k=1.055, d0=None, th=.38, taper=.8, bulge=.25, lift=0.0):
    p0 = scalp(az, el, .985)
    n0 = (p0 - Vector((0, .04, 0))).normalized()
    d = d0 if d0 is not None else n0 * .6 + flow(p0, 0)
    path = flow_path(p0, d, steps, length / steps, flow, k + lift)
    sweep(bm, path, w * 1.35, th=th + .07, taper=taper, bulge=bulge, uvs=uvs)

@style('swept')   # adventurer: side-swept fringe, tied-back ponytail
def s_swept(bm, uvs, acc):
    # round 43 batch 5: the back and crown are one sculpted shell combed toward the tie (the 48 loose clumps that met
    # there read as lumps); grooves radiate from the tie, the mass swells slightly into it, and a rim tucks it to the skin.
    tie = Vector((0, .93, .36))
    tn = tie.normalized(); e1 = Vector((1, 0, 0)); e2 = tn.cross(e1).normalized()
    src = quad_sphere(44)
    keep = {}
    for v in src.verts:
        d = v.co.normalized(); p = skull(d.copy())
        az = math.atan2(d.x, -d.y)
        hl = hairline(az)
        if p.z < hl + .06: continue
        edge = smooth(hl + .06, hl + .22, p.z)
        top = smooth(.2, .95, p.z)
        near = max(0.0, d.dot(tn))                              # swell into the tie
        thick = (.03 + .045 * top + .035 * near ** 3) * edge
        ph = math.atan2(d.dot(e1), d.dot(e2)) * 11
        gr = .5 + .5 * math.cos(ph)
        r = 1.012 + thick + .007 * gr * edge * (1 - near ** 4)
        keep[v] = bm.verts.new(p * r); uvs.append((0, .25 + .7 * gr))
    for fc in src.faces:
        if all(v in keep for v in fc.verts):
            bm.faces.new([keep[v] for v in fc.verts])
    src.free()
    bm.verts.ensure_lookup_table(); bm.edges.ensure_lookup_table()
    edges = [e for e in bm.edges if len(e.link_faces) == 1]
    # slide the edge vertices onto the hairline itself so the border is a smooth curve, not a staircase of quads
    for v in {v for e in edges for v in e.verts}:
        d = v.co.normalized()
        for _ in range(6):
            az = math.atan2(d.x, -d.y); tgt = hairline(az) + .06
            d.z += (tgt - skull(d.copy()).z) * .8; d.normalize()
        v.co = skull(d.copy()) * 1.012
    inner = {}
    for e in edges:
        for v in e.verts:
            if v not in inner:
                inner[v] = bm.verts.new(skull(v.co.normalized()) * 1.006); uvs.append((0, .2))
    for e in edges:
        a, b = e.verts
        try: bm.faces.new((a, b, inner[b], inner[a]))
        except ValueError: pass
    for i in range(9):                       # fringe sweeping to the character's right
        az = -.75 + 1.5 * i / 8
        clump(bm, uvs, az, 1.05 + jitter(.05), lambda p, t: Vector((-.55, -.25, -.9 * t - .2)), 10, .72 + .12 * math.cos(az * 2), .19,
              d0=Vector((-.3, -.8, .5)))
    for s in (1, -1):                        # side locks over the ears
        for j, el in enumerate((.95, .65)):
            clump(bm, uvs, s * (1.15 + .25 * j), el, lambda p, t: Vector((0, .15, -1)), 9, .75, .17)
    for i in range(7):                       # ponytail
        a = i / 7 * 2 * math.pi
        o = Vector((math.cos(a) * .06, 0, math.sin(a) * .06))
        p0 = tie + o
        path = [p0]
        d = Vector((jitter(.2), 1.0, .25))
        p = p0.copy()
        for k in range(12):
            t = (k + 1) / 12
            d = (d + Vector((jitter(.08) + math.sin(t * 4 + i) * .06, -.12, -.34))).normalized()
            p = outside(p + d * .1, 1.08)
            path.append(p.copy())
        sweep(bm, path, .13, taper=.9, bulge=.35, uvs=uvs, root=.9)
    acc.append(('torus', tie + Vector((0, .02, 0)), .085, .03, (math.pi / 2 - .3, 0, 0)))

@style('crop')    # short textured crop, laid back with a lifted quiff
def s_crop(bm, uvs, acc):
    # round 43: a sculpted shell instead of loose clumps. A short cut is one solid mass, so it is built as a thick shell
    # over the skull: fuller on top with a lifted front, tight at the back and sides, with fine comb grooves that fan
    # back from the hairline to the crown, a softly jagged fringe, and a rounded rim where it meets the skin. The groove
    # phase is stored as the strand coordinate, so the hair shader adds light and dark streaks along the grooves.
    src = quad_sphere(44)
    keep = {}
    def place(v):
        d = v.co.normalized(); p = skull(d.copy())
        az = math.atan2(d.x, -d.y); top = smooth(.25, .95, p.z); front = smooth(-.1, .8, -d.y)
        hl = hairline(az, .6, -.42) + .022 * math.sin(az * 23) * smooth(1.2, .2, abs(az))
        if p.z < hl + .06: return None
        edge = smooth(hl + .06, hl + .2, p.z)                 # thins to nothing at the hairline
        thick = (.035 + .075 * top + .05 * top * front + .05 * front * smooth(.45, .75, p.z) * smooth(1.0, .95, p.z)) * edge   # lifted front
        # grooves run from the front hairline back to the crown: their phase is the angle around the crown point
        cx, cy = d.x, d.y - .45
        ph = math.atan2(cx, -cy) * 9 + (.6 * math.sin(p.z * 6) if p.z < .4 else 0)
        gr = .5 + .5 * math.cos(ph * 2 * math.pi / 2)
        r = 1.012 + thick + .008 * gr * edge
        return p * r, gr
    for v in src.verts:
        q = place(v)
        if q:
            keep[v] = bm.verts.new(q[0]); uvs.append((0, .25 + .7 * q[1]))
    for f in src.faces:
        if all(v in keep for v in f.verts):
            bm.faces.new([keep[v] for v in f.verts])
    src.free()
    # rounded rim: an inner layer just above the skin joined to the outer edge
    bm.verts.ensure_lookup_table(); bm.edges.ensure_lookup_table()
    edges = [e for e in bm.edges if len(e.link_faces) == 1]
    inner = {}
    for e in edges:
        for v in e.verts:
            if v not in inner:
                d = v.co.normalized(); inner[v] = bm.verts.new(skull(d) * 1.006); uvs.append((0, .2))
    for e in edges:
        a, b = e.verts
        try: bm.faces.new((a, b, inner[b], inner[a]))
        except ValueError: pass

@style('bob')     # chin-length bob with straight bangs
def s_bob(bm, uvs, acc):
    cap(bm, uvs)
    for ring, el in enumerate((1.4, 1.15, .85)):
        n = 12 + ring * 5
        for i in range(n):
            az = (i + .5 * ring) / n * 2 * math.pi
            if math.cos(az) > .55 and el < 1.3: continue
            L = 1.25 + .25 * (1 - math.cos(az)) * .5 - (1.4 - el) * .9
            clump(bm, uvs, az + jitter(.04), el, lambda p, t: Vector((0, .05, -1.0)) + Vector((-p.x, -p.y, 0)) * (.6 * t * t), 11, L, .22)
    for i in range(9):
        az = -.7 + 1.4 * i / 8
        clump(bm, uvs, az, 1.18, lambda p, t: Vector((0, -.35, -1)), 9, .82, .2, d0=Vector((0, -1, .3)))

@style('long')    # long side-parted hair falling behind the shoulders
def s_long(bm, uvs, acc):
    cap(bm, uvs)
    for ring, el in enumerate((1.4, 1.1, .8, .5)):
        n = 12 + ring * 4
        for i in range(n):
            az = (i + .5 * ring) / n * 2 * math.pi
            if math.cos(az) > .5 and el < 1.3: continue
            back = -math.cos(az)
            L = 1.7 + .6 * (back + 1) * .5 - (1.4 - el) * .7
            clump(bm, uvs, az + jitter(.05), el, lambda p, t: Vector((0, .5 * smooth(-.2, -1, p.z), -1.0)), 14, L, .22, bulge=.15)
    for i in range(8):
        az = -.55 + 1.2 * i / 7
        clump(bm, uvs, az, 1.12, lambda p, t: Vector((.7, -.15, -.9 * t)), 12, 1.1 - .2 * i / 7, .2, d0=Vector((.4, -.8, .4)))

@style('bun')     # top bun with face-framing strands
def s_bun(bm, uvs, acc):
    cap(bm, uvs)
    bun = Vector((0, .36, 1.02))
    for i in range(28):                      # round 43: slimmer, flatter locks pulled up to the bun (no lumpy rows)
        az = i / 28 * 2 * math.pi
        for el in (.42, .72, 1.0):
            clump(bm, uvs, az + jitter(.03), el + jitter(.03), toward(bun, .55), 9, (scalp(az, el) - bun).length, .15, k=1.035, th=.24, bulge=.08)
    for i in range(14):                      # the bun: smooth locks wound around a ring
        a0 = i / 14 * 2 * math.pi
        path = []
        for k in range(14):
            a = a0 + k / 13 * 2.8
            r = .19 * (1 - .3 * k / 13)
            path.append(bun + Vector((math.cos(a) * r, math.sin(a) * r, .1 + .09 * math.sin(k / 13 * math.pi) + .015 * math.sin(a * 2))))
        sweep(bm, path, .12, th=.3, taper=.6, bulge=.15, uvs=uvs, root=.8, flat_out=lambda p, t: (p - bun - Vector((0, 0, -.05))).normalized())
    for s in (1, -1):                        # wisps
        clump(bm, uvs, s * .62, 1.0, lambda p, t: Vector((0, -.2, -1)), 10, 1.0, .1, bulge=.1)
    for i in range(6):
        az = -.5 + 1.0 * i / 5
        clump(bm, uvs, az, 1.15, lambda p, t: Vector((.5 if az > 0 else -.5, -.2, -.9 * t)), 8, .55, .18, d0=Vector((0, -1, .6)))
    acc.append(('torus', bun + Vector((0, 0, .02)), .21, .035, (0, 0, 0)))

@style('spiky')   # bold swept-back spikes
def s_spiky(bm, uvs, acc):
    cap(bm, uvs)
    for el in (.4, .7, 1.0, 1.3):
        n = max(5, int(14 * math.cos(el)) + 3)
        for i in range(n):
            az = (i + .3 * el) / n * 2 * math.pi
            fr = math.cos(az)
            up = Vector((0, .9, .55)) if fr < .5 or el < .9 else Vector((jitter(.4), -.2, -.4))
            clump(bm, uvs, az + jitter(.05), el, (lambda u: lambda p, t: u * (.4 + t))(up), 7, .55 + .25 * (el > .9) + jitter(.08), .24,
                  th=.42, taper=1.1, bulge=.35, lift=.02)

def brows(head):
    bm = bmesh.new(); uvs = []
    tree = bvh_of(head)
    for s in (1, -1):
        for layer in range(2):
            pts = []
            for i in range(7):
                t = i / 6
                x = s * (.15 + .36 * t)
                z = .34 + .07 * math.sin(t * math.pi * .9) - .03 * t + layer * .012
                hit = tree.ray_cast(Vector((x, -3, z)), Vector((0, 1, 0)))
                if hit[0] is None: continue
                pts.append(hit[0] + Vector((0, -.012 - layer * .004, 0)))
            sweep(bm, pts, .065 - layer * .02, th=.3, taper=.9, bulge=.5, uvs=uvs, root=.8, flat_out=lambda p, t: Vector((0, -1, .25)))
    return bm, uvs

# ---------------------------------------------------------------- AO bake and export
def bake_ao(targets, samples=48):
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = samples
    if not sc.world:
        sc.world = bpy.data.worlds.new('w')
    sc.world.light_settings.distance = .6
    for ob in targets:
        me = ob.data
        if 'ao' not in me.color_attributes:
            me.color_attributes.new('ao', 'FLOAT_COLOR', 'POINT')
        me.color_attributes.active_color = me.color_attributes['ao']
        if not me.materials:
            me.materials.append(bpy.data.materials.new('m_' + ob.name))
        bpy.ops.object.select_all(action='DESELECT')
        ob.select_set(True)
        bpy.context.view_layer.objects.active = ob
        bpy.ops.object.bake(type='AO', target='VERTEX_COLORS')

def tri_data(ob, uvs=None, masks=None):
    me = ob.data
    me.calc_loop_triangles()
    P = [v.co.copy() for v in me.vertices]
    Nn = [v.normal.copy() for v in me.vertices]
    ao = [c.color[0] for c in me.color_attributes['ao'].data] if 'ao' in me.color_attributes else [1] * len(P)
    I = [i for t in me.loop_triangles for i in t.vertices]
    return P, Nn, ao, I

def b64(fmt, arr):
    return base64.b64encode(struct.pack('<%d%s' % (len(arr), fmt), *arr)).decode()

def pack(ob, extra=None, uv=None):
    P, Nn, ao, I = tri_data(ob)
    # three.js axes: (x, z, -y)
    P3 = [(p.x, p.z, -p.y) for p in P]
    N3 = [(n.x, n.z, -n.y) for n in Nn]
    lo = [min(p[i] for p in P3) for i in range(3)]
    hi = [max(p[i] for p in P3) for i in range(3)]
    q = []
    for p in P3:
        for i in range(3):
            q.append(int(round((p[i] - lo[i]) / max(1e-6, hi[i] - lo[i]) * 65535)) - 32768)
    out = {'n': len(P3), 'lo': [round(v, 5) for v in lo], 'hi': [round(v, 5) for v in hi],
           'p': b64('h', q), 'N': b64('b', [max(-127, min(127, int(round(c * 127)))) for n in N3 for c in n]),
           'a': b64('B', [max(0, min(255, int(a * 255))) for a in ao]), 'i': b64('H', I)}
    if extra:
        for k, fn in extra.items():
            out[k] = b64('B', [max(0, min(255, int(fn(p) * 255))) for p in P])
    if uv is not None:
        out['t'] = b64('B', [max(0, min(255, int(u[1] * 255))) for u in uv])
    return out

def lip_mask(p):
    f = smooth(.3, .8, -p.normalized().y)
    return f * math.exp(-((p.x / .17) ** 2 + ((p.z + .5) / .075) ** 2) / 2)

def line_mask(p):
    f = smooth(.3, .8, -p.normalized().y)
    mz = -.5 + 1.6 * p.x * p.x
    return f * math.exp(-((p.z - mz) / .02) ** 2 / 2) * math.exp(-(abs(p.x) / .15) ** 4)

def blush_mask(p):
    f = smooth(.3, .8, -p.normalized().y)
    return f * max(math.exp(-(((p.x - s * .44) / .14) ** 2 + ((p.z + .2) / .1) ** 2) / 2) for s in (1, -1))

def vert_uvs(bm_uvs, ob):
    return bm_uvs if len(bm_uvs) == len(ob.data.vertices) else None

def eyes(head):
    tree = bvh_of(head)
    out = []
    for s in (1, -1):
        hit = tree.ray_cast(Vector((s * .34, -3, .1)), Vector((0, 1, 0)))[0]
        out.append(hit)
    return out

def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    head = build_head()
    lo = copy_obj(head, 'headLo')
    eyeL, eyeR = eyes(head)
    bm, buv = brows(head); br = to_obj(bm, 'brows')
    hairs = {}
    for name, fn in STYLES.items():
        R.seed(hash(name) % 1000)
        bm = bmesh.new(); uvs = []; acc = []
        fn(bm, uvs, acc)
        ob = to_obj(bm, 'hair_' + name)
        accs = []
        for kind, c, r1, r2, rot in acc:
            bpy.ops.mesh.primitive_torus_add(major_radius=r1, minor_radius=r2, major_segments=20, minor_segments=8, location=c, rotation=rot)
            t = bpy.context.active_object
            t['style'] = name
            for p in t.data.polygons: p.use_smooth = True
            accs.append(t)
        hairs[name] = (ob, uvs, accs)
    decimate(head, .12)
    decimate(lo, .028)
    print('head tris', sum(len(p.vertices) - 2 for p in head.data.polygons), 'lo', sum(len(p.vertices) - 2 for p in lo.data.polygons))
    # AO: head alone (hair varies per character), each hairstyle with the head in place
    for name, (ob, uvs, accs) in hairs.items(): ob.hide_render = True; [a.__setattr__('hide_render', True) for a in accs]
    lo.hide_render = True; br.hide_render = False
    bake_ao([head, br])
    lo.hide_render = False; head.hide_render = True
    bake_ao([lo]); head.hide_render = False; lo.hide_render = True
    for name, (ob, uvs, accs) in hairs.items():
        ob.hide_render = False
        for a in accs: a.hide_render = False
        bake_ao([ob] + accs, 32)
        ob.hide_render = True
        for a in accs: a.hide_render = True
    kit = {'meta': {'eyeL': [eyeL.x, eyeL.z, -eyeL.y], 'eyeR': [eyeR.x, eyeR.z, -eyeR.y]},
           'head': pack(head, {'m': lip_mask, 'b': blush_mask, 'k': line_mask}), 'headLo': pack(lo, {'m': lip_mask, 'b': blush_mask, 'k': line_mask}),
           'brows': pack(br, uv=vert_uvs(buv, br)), 'hair': {}}
    for name, (ob, uvs, accs) in hairs.items():
        kit['hair'][name] = {'m': pack(ob, uv=vert_uvs(uvs, ob)), 'acc': [pack(a) for a in accs]}
        print(name, len(ob.data.vertices), 'verts')
    only = [x for x in os.environ.get('HAIR_ONLY', '').split(',') if x]
    if only:   # keep the shipped head, brows and other hairstyles; replace just these
        src = open(os.path.join(ROOT, 'js', 'chars3d', 'kit.js')).read()
        old = json.loads(src[src.index('KIT=') + 4:src.rindex(';')])
        for name in only: old['hair'][name] = kit['hair'][name]
        kit = old
    os.makedirs(os.path.join(ROOT, 'js', 'chars3d'), exist_ok=True)
    js = ('// Generated by tools/blender/charkit.py in Blender ' + bpy.app.version_string + '. Do not edit by hand.\n'
          '// Sculpted head (+low LOD), brows and six hairstyles as quantised arrays with baked ambient occlusion.\n'
          'export const KIT=' + json.dumps(kit, separators=(',', ':')) + ';\n')
    with open(os.path.join(ROOT, 'js', 'chars3d', 'kit.js'), 'w') as f: f.write(js)
    print('kit.js', len(js) // 1024, 'KB')
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(RENDER or '/tmp', 'charkit.blend'))

if __name__ == "__main__":
    main()
