# Pixel Arcade space kit, built in Blender (bpy 5.x):  python3 tools/blender/spacekit.py  -> js/chars3d/space.js
# First used by ORBIT LAB. Two groups of meshes, all with Cycles-baked ambient occlusion:
#   crew      three original astronauts' heads, each sculpted from the charkit skull with its own proportions, plus brows
#             and a fabric comms cap. Every head carries blend shapes (smile, open, frown, browUp, browKnit) computed from
#             analytic face deformations after decimation, and a lip-gap mask so an opening mouth reads dark. Eye centres
#             go in meta. Suit pieces are separate rigid parts posed in three.js (torso, hard rings, life-support pack,
#             upper arm, forearm, glove, thigh, shin, boot, helmet back shell) - metres, joint at the origin, limbs hang -y.
#   rocket    higher-detail parts normalised to unit size so the game can scale them to any stack: an engine bell with
#             regenerative cooling tubes, throat manifold and gimbal block, a turbopump assembly, a crew capsule with
#             recessed windows, RCS quads and a hatch, its ablative heat shield, a landing leg with shock strut and
#             footpad, a fin with an airfoil section, one half of an ogive payload fairing and a launch escape tower.
# Head geometry uses Blender axes (face toward -y) like charkit; the other parts are modelled in three.js axes and
# converted before export, so charkit.pack() turns everything back into three.js axes.
import bpy, bmesh, sys, os, math, json, base64, struct
from mathutils import Vector, Matrix, Euler
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import charkit as K

smooth = K.smooth
PARTS = []

# ---------------------------------------------------------------- helpers (three.js axes in, Blender axes stored)
def to_blender(v): return Vector((v.x, -v.z, v.y))

def mk(bm, name, sm=True):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob)
    for p in me.polygons: p.use_smooth = sm
    return ob

def modifier(ob, kind, **kw):
    m = ob.modifiers.new(kind, kind)
    for k, v in kw.items(): setattr(m, k, v)
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.modifier_apply(modifier=m.name)

def Mx(pos=(0, 0, 0), rot=(0, 0, 0), scl=(1, 1, 1), axis=None):
    R = Vector((0, 1, 0)).rotation_difference(Vector(axis).normalized()).to_matrix().to_4x4() if axis else Euler(rot, 'XYZ').to_matrix().to_4x4()
    return Matrix.Translation(Vector(pos)) @ R @ Matrix.Diagonal(Vector((*scl, 1)))

def place(ob, mat):
    for v in ob.data.vertices: v.co = to_blender(mat @ v.co)
    ob.data.update(); PARTS.append(ob); return ob

def box(size, pos=(0, 0, 0), rot=(0, 0, 0), bev=.01, seg=2):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts: v.co = Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2]))
    ob = mk(bm, 'b', False)
    b = min(bev, min(size) * .45)
    if b > 0: modifier(ob, 'BEVEL', width=b, segments=seg)
    for p in ob.data.polygons: p.use_smooth = True
    return place(ob, Mx(pos, rot))

def cyl(r1, r2, length, pos=(0, 0, 0), rot=(0, 0, 0), seg=16, bev=0.0, caps=True, axis=None):
    """cylinder along local y, centred"""
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=caps, cap_tris=False, segments=seg, radius1=r1, radius2=r2, depth=length)
    for v in bm.verts: v.co = Vector((v.co.x, v.co.z, -v.co.y))
    ob = mk(bm, 'c', True)
    if bev > 0: modifier(ob, 'BEVEL', width=bev, segments=1, limit_method='ANGLE')
    return place(ob, Mx(pos, rot, axis=axis))

def seg_cyl(r, a, b, seg=8):
    a, b = Vector(a), Vector(b)
    return cyl(r, r, (b - a).length, tuple((a + b) / 2), seg=seg, axis=tuple(b - a))

def sphere(r, pos=(0, 0, 0), scl=(1, 1, 1), seg=16, rings=10, rot=(0, 0, 0)):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=rings, radius=r)
    return place(mk(bm, 's'), Mx(pos, rot, scl))

def torus(R, r, pos=(0, 0, 0), rot=(0, 0, 0), seg=28, mseg=8, scl=(1, 1, 1), axis=None):
    """ring in the local xz plane (axis = y)"""
    bm = bmesh.new()
    rings = []
    for i in range(seg):
        a = i / seg * 2 * math.pi
        ring = []
        for j in range(mseg):
            b = j / mseg * 2 * math.pi
            rr = R + r * math.cos(b)
            ring.append(bm.verts.new(Vector((math.cos(a) * rr, r * math.sin(b), math.sin(a) * rr))))
        rings.append(ring)
    for i in range(seg):
        for j in range(mseg):
            a, b = rings[i][j], rings[(i + 1) % seg][j]
            c, d = rings[(i + 1) % seg][(j + 1) % mseg], rings[i][(j + 1) % mseg]
            bm.faces.new((a, d, c, b))
    return place(mk(bm, 't'), Mx(pos, rot, scl, axis))

def loft(prof, seg=20, cap0=True, cap1=True, pos=(0, 0, 0), rot=(0, 0, 0), sub=0):
    """prof: list of (y, rx, rz, zoff[, xoff]) elliptical rings along y"""
    bm = bmesh.new(); rings = []
    for p in prof:
        y, rx, rz = p[0], p[1], p[2]; zo = p[3] if len(p) > 3 else 0; xo = p[4] if len(p) > 4 else 0
        rings.append([bm.verts.new(Vector((xo + math.cos(i / seg * 2 * math.pi) * rx, y, zo + math.sin(i / seg * 2 * math.pi) * rz))) for i in range(seg)])
    for k in range(len(rings) - 1):
        A, B = rings[k], rings[k + 1]
        for i in range(seg):
            bm.faces.new((A[i], A[(i + 1) % seg], B[(i + 1) % seg], B[i]))
    if cap0: bm.faces.new(rings[0][::-1] if prof[0][0] < prof[-1][0] else rings[0])
    if cap1: bm.faces.new(rings[-1] if prof[0][0] < prof[-1][0] else rings[-1][::-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    ob = mk(bm, 'l')
    if sub: modifier(ob, 'SUBSURF', levels=sub)
    return place(ob, Mx(pos, rot))

def lathe(pts, seg=48, pos=(0, 0, 0), disp=None):
    """pts: [(r, y)] profile revolved about y; disp(r, y, a) -> r for surface detail"""
    bm = bmesh.new(); rings = []
    for (r, y) in pts:
        ring = []
        for i in range(seg):
            a = i / seg * 2 * math.pi
            rr = disp(r, y, a) if disp else r
            ring.append(bm.verts.new(Vector((math.cos(a) * rr, y, math.sin(a) * rr))))
        rings.append(ring)
    for k in range(len(rings) - 1):
        A, B = rings[k], rings[k + 1]
        for i in range(seg):
            try: bm.faces.new((A[i], B[i], B[(i + 1) % seg], A[(i + 1) % seg]))
            except ValueError: pass
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-6)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    return place(mk(bm, 'lt'), Mx(pos))

def merge(name):
    global PARTS
    a = PARTS[0]
    for b in PARTS[1:]: K.join(a, b)
    a.name = name; a.data.name = name
    PARTS = []
    return a

def tris(ob): return sum(len(p.vertices) - 2 for p in ob.data.polygons)

def dec(ob, ratio, sym=True):
    m = ob.modifiers.new('dec', 'DECIMATE'); m.ratio = ratio
    if sym: m.use_symmetry = True; m.symmetry_axis = 'X'
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.modifier_apply(modifier='dec')

# ---------------------------------------------------------------- crew heads (Blender axes, head half-height 1)
CREW = {
    # w: width, len: face length, jaw: <1 rounder, >1 squarer, nose, lips, cheek, brow: brow ridge, chin
    'vega':  dict(w=1.04, len=1.0, jaw=1.18, nose=1.05, lips=.9, cheek=1.15, brow=1.35, chin=1.3),
    'juno':  dict(w=1.0, len=.96, jaw=.78, nose=.82, lips=1.25, cheek=1.35, brow=.8, chin=.8),
    'oskar': dict(w=.92, len=1.08, jaw=1.0, nose=1.3, lips=.95, cheek=.8, brow=1.05, chin=1.1),
}
NOSE_I = set(range(5, 11)); LIP_I = {13, 15}; CHEEK_I = {19, 20}; BROW_I = {2, 3}; CHIN_I = {17}

def head_point(v, c):
    x, y, z = v
    p = K.skull(Vector((x, y, z)))
    t = smooth(.15, -1.0, p.z)
    p.x *= c['w'] * (1 + (c['jaw'] - 1) * .35 * t)
    if p.z < 0: p.z *= c['len']
    f = -v.normalized().y
    wf = smooth(.30, .80, f)
    if wf > 0:
        d = 0.0
        for i, (cx, cz, sx, sz, a) in enumerate(K.FORMS):
            k = c['nose'] if i in NOSE_I else c['lips'] if i in LIP_I else c['cheek'] if i in CHEEK_I else c['brow'] if i in BROW_I else c['chin'] if i in CHIN_I else 1
            cz2 = cz * (c['len'] if cz < 0 else 1)
            d += a * k * math.exp(-(((p.x - cx * c['w']) / sx) ** 2 + ((p.z - cz2) / sz) ** 2) / 2)
        p.y -= d * wf
        p.y += .05 * wf * smooth(.2, .9, f)
    return p

def build_head(name, c):
    bm = K.quad_sphere(50)
    for v in bm.verts: v.co = head_point(v.co.copy(), c)
    head = K.to_obj(bm, name)
    for s in (1, -1):
        e = K.to_obj(K.ear(s), 'ear')
        for v in e.data.vertices: v.co.x *= c['w']
        K.join(head, e)
    return head

def comm_cap(head, c):
    """fabric comms cap: an offset shell of the scalp plus ear cups and a boom mic stub"""
    tree = K.bvh_of(head)
    src = K.quad_sphere(13); bm = bmesh.new(); keep = {}
    for v in src.verts:
        d = v.co.normalized()
        az = math.atan2(d.x, -d.y)
        lim = .42 - .25 * smooth(.3, 1.5, abs(az)) - .55 * smooth(1.6, 2.9, abs(az))
        if d.z > lim:
            hit = tree.ray_cast(d * 3, -d)[0]
            if hit is None: continue
            keep[v] = bm.verts.new(hit + d * .045)
    for f in src.faces:
        if all(v in keep for v in f.verts): bm.faces.new([keep[v] for v in f.verts])
    src.free()
    ob = mk(bm, name := 'cap')
    modifier(ob, 'SOLIDIFY', thickness=.03, offset=1)
    PARTS.append(ob)
    for s in (1, -1):   # ear cups (Blender axes directly)
        bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=16, radius1=.2, radius2=.17, depth=.12)
        for v in bm.verts: v.co = Vector((v.co.z * s + s * .86 * c['w'], v.co.y, v.co.x)) + Vector((0, .1, .0))
        e = mk(bm, 'cup'); modifier(e, 'BEVEL', width=.03, segments=2, limit_method='ANGLE'); PARTS.append(e)
    a = PARTS[0]
    for b in PARTS[1:]: K.join(a, b)
    PARTS.clear(); a.name = 'cap'
    return a

# blend shapes: analytic deformations in Blender axes, evaluated on the final (decimated) vertices
def g2(p, cx, cz, sx, sz): return math.exp(-(((abs(p.x) - cx) / sx) ** 2 + ((p.z - cz) / sz) ** 2) / 2)
def front(p): return smooth(.25, .75, -p.normalized().y)
def m_smile(p, c):
    L = c['len']; g = g2(p, .15, -.47 * L, .1, .08) * front(p); k = g2(p, .38, -.24 * L, .15, .13) * front(p)
    s = 1 if p.x >= 0 else -1
    return Vector((s * .04 * g, .03 * g - .02 * k, .1 * g + .055 * k))
def m_frown(p, c):
    L = c['len']; g = g2(p, .15, -.48 * L, .1, .08) * front(p); ch = math.exp(-((p.x / .2) ** 2 + ((p.z + .66 * L) / .1) ** 2) / 2) * front(p)
    return Vector((0, -.01 * g - .02 * ch, -.06 * g + .025 * ch))
def m_open(p, c):
    L = c['len']; f = front(p)
    side = math.exp(-(p.x / .55) ** 2)
    jaw = smooth(-.455 * L, -.58 * L, p.z) * side * smooth(-.1, .5, -p.normalized().y)
    up = math.exp(-(((p.z + .42 * L) / .045) ** 2) / 2) * math.exp(-(p.x / .17) ** 2) * f
    return Vector((0, .02 * jaw, -.19 * jaw + .025 * up))
def m_browup(p, c):
    f = front(p); g = g2(p, .3, .33, .22, .1); fh = math.exp(-(p.x / .5) ** 2) * math.exp(-((p.z - .55) / .14) ** 2) * f
    return Vector((0, 0, .065 * g * f + .02 * fh))
def m_knit(p, c):
    f = front(p); g = g2(p, .12, .3, .11, .08); s = 1 if p.x >= 0 else -1
    return Vector((-s * .025 * g * f, -.02 * g * f, -.05 * g * f))
MORPHS = [('smile', m_smile), ('open', m_open), ('frown', m_frown), ('browUp', m_browup), ('knit', m_knit)]

def lipmask(c):
    L = c['len']
    return lambda p: smooth(.3, .8, -p.normalized().y) * math.exp(-((p.x / (.17 * c['lips'] ** .3)) ** 2 + ((p.z + .5 * L) / (.075 * c['lips'])) ** 2) / 2)

def lipgap(c):
    L = c['len']
    return lambda p: front(p) * math.exp(-(((p.z + .465 * L) / .03) ** 2) / 2) * math.exp(-(abs(p.x) / .16) ** 4)

def b64(fmt, arr): return base64.b64encode(struct.pack('<%d%s' % (len(arr), fmt), *arr)).decode()

def pack_morph(ob, c, out):
    P = [v.co.copy() for v in ob.data.vertices]
    mt = {}
    for name, fn in MORPHS:
        D = [fn(p, c) for p in P]
        sc = max(1e-6, max(max(abs(d.x), abs(d.y), abs(d.z)) for d in D))
        mt[name] = {'s': round(sc / 127, 7), 'd': b64('b', [max(-127, min(127, int(round(v / sc * 127)))) for d in D for v in (d.x, d.z, -d.y)])}
    out['mt'] = mt
    return out

def eye_centres(head, w=1):
    tree = K.bvh_of(head); out = []
    for s in (1, -1):
        hit = tree.ray_cast(Vector((s * .34 * w, -3, .1)), Vector((0, 1, 0)))[0]
        out.append([round(hit.x, 4), round(hit.z, 4), round(-hit.y, 4)])
    return out

# ---------------------------------------------------------------- suit pieces (three.js axes, metres)
def suit_torso():
    prof = [(-.1, .17, .125, 0), (-.02, .19, .135, 0), (.1, .195, .14, 0), (.22, .19, .145, .005), (.34, .215, .155, .012),
            (.44, .235, .16, .012), (.52, .235, .15, .005), (.58, .2, .135, 0), (.62, .14, .12, 0), (.64, .115, .11, 0)]
    loft(prof, seg=24, sub=1)
    for s in (-1, 1):
        sphere(.095, (s * .225, .53, 0), (1, .9, 1.05), seg=18, rings=12)     # shoulder bulges
        sphere(.1, (s * .1, -.07, .0), (1, 1, 1.1), seg=16, rings=10)          # hips
    for y in (.05, .1):                                                        # waist bellows
        torus(.2, .012, (0, y, 0), scl=(1, 1, .73), seg=32, mseg=6)
    box((.3, .14, .03), (0, .27, .15), (-.15, 0, 0), bev=.012)                 # lower chest pocket panel
    return merge('torso')

def suit_hard():
    torus(.125, .022, (0, .645, 0), seg=32, mseg=8)                            # neck ring
    torus(.118, .012, (0, .62, 0), seg=32, mseg=6)
    box((.2, .1, .075), (0, .4, .185), (-.1, 0, 0), bev=.015, seg=3)          # display & control module
    for i, x in enumerate((-.06, 0, .06)): cyl(.014, .014, .025, (x, .375, .232), (math.pi / 2 - .1, 0, 0), seg=10, bev=.003)
    box((.12, .035, .01), (0, .43, .225), (-.1, 0, 0), bev=.002)              # screen bezel
    for s in (-1, 1):
        cyl(.028, .028, .05, (s * .12, .25, .135), (math.pi / 2, 0, 0), seg=12, bev=.004)  # hose connectors
        torus(.032, .008, (s * .12, .25, .16), (math.pi / 2, 0, 0), seg=14, mseg=6)
    torus(.205, .014, (0, .0, 0), scl=(1, 1, .72), seg=32, mseg=6)            # waist ring
    for s in (-1, 1): box((.05, .03, .02), (s * .16, -.005, .11), bev=.006)    # tether clips
    return merge('hard')

def suit_pack():
    box((.42, .52, .17), (0, .36, -.25), bev=.04, seg=3)                       # main pack
    box((.38, .1, .05), (0, .55, -.15), bev=.02)                               # top hump
    box((.36, .14, .04), (0, .2, -.345), bev=.015)                             # lower access panel
    for s in (-1, 1):
        cyl(.03, .03, .1, (s * .2, .5, -.22), (0, 0, math.pi / 2), seg=12, bev=.006)   # side valves
        box((.03, .3, .05), (s * .215, .32, -.25), bev=.01)                    # side rails
        cyl(.012, .012, .2, (s * .1, .66, -.22), seg=8)                        # antenna stubs
    for k in range(4): box((.3, .012, .01), (0, .16 + k * .03, -.366), bev=.003)  # vent slats
    return merge('pack')

def limb(L, r0, r1, bellows=(), name='limb', top_ring=None):
    loft([(0, r0 * .92, r0 * .92), (-.02, r0, r0), (-L * .5, (r0 + r1) / 2 * 1.04, (r0 + r1) / 2), (-L + .01, r1, r1), (-L, r1 * .9, r1 * .9)], seg=18, sub=1)
    for y in bellows: torus(r1 * 1.02 + (r0 - r1) * (y / L), .009, (0, -y, 0), seg=24, mseg=6)
    if top_ring: torus(top_ring[0], top_ring[1], (0, -.005, 0), seg=24, mseg=6)
    return merge(name)

def glove():
    box((.085, .1, .04), (0, -.055, 0), bev=.016, seg=3)                       # palm
    for i in range(4):                                                         # fingers, slightly curled
        x = -.03 + i * .02
        cyl(.0095, .009, .045, (x, -.125, .004), (.25, 0, 0), seg=8, bev=.003)
        cyl(.009, .008, .035, (x, -.163, .018), (.7, 0, 0), seg=8, bev=.003)
    cyl(.011, .01, .05, (.05, -.06, .012), (0, 0, .7), seg=8, bev=.003)       # thumb
    torus(.045, .01, (0, -.003, 0), seg=20, mseg=6)                            # cuff
    loft([(.0, .046, .046), (.03, .052, .052), (.06, .05, .05)], seg=16)      # gauntlet
    return merge('glove')

def boot():
    box((.12, .11, .27), (0, -.06, .05), bev=.035, seg=3)
    box((.13, .03, .29), (0, -.12, .05), bev=.012)                             # sole
    for k in range(5): box((.13, .008, .015), (0, -.138, -.06 + k * .05), bev=.002)
    loft([(-.02, .062, .062), (.04, .066, .066)], seg=16)
    torus(.066, .01, (0, .04, 0), seg=20, mseg=6)
    return merge('boot')

HEL_C = .02
def helmet():
    """hard back shell of a bubble helmet (the clear front is drawn in the game), lamps and a camera"""
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=48, v_segments=28, radius=.19)
    for v in bm.verts: v.co = Vector((v.co.x, v.co.z, -v.co.y))     # poles on y (three axes)
    n = Vector((0, -.35, 1)).normalized()
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], dist=1e-5, plane_co=n * HEL_C, plane_no=n, clear_outer=True)
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], dist=1e-5, plane_co=(0, -.13, 0), plane_no=(0, -1, 0), clear_outer=True)
    ob = mk(bm, 'shell')
    modifier(ob, 'SOLIDIFY', thickness=.012, offset=1)
    place(ob, Mx())
    n = Vector((0, -.35, 1)).normalized()
    torus(math.sqrt(.19 ** 2 - HEL_C ** 2) + .004, .011, tuple(n * HEL_C), axis=tuple(n), seg=40, mseg=6)   # visor seal rim
    for s in (-1, 1):
        box((.05, .045, .08), (s * .19, .03, .03), bev=.012)                 # lamp housings
        cyl(.017, .017, .012, (s * .19, .03, .074), (math.pi / 2, 0, 0), seg=12)
    box((.04, .03, .03), (.13, .14, .03), bev=.008)                           # camera
    return merge('helmet')

# ---------------------------------------------------------------- rocket parts (normalised)
def engine_bell():
    """exit radius 1 at y=0, throat at y≈.78, top of the gimbal block at y=1"""
    prof = [(1.0, 0), (.985, .02), (.9, .14), (.76, .32), (.6, .5), (.45, .66), (.34, .76), (.31, .8), (.35, .86), (.37, .9)]
    tubes = lambda r, y, a: r * (1 + .012 * abs(math.sin(a * 60)) * smooth(.0, .1, y) * smooth(.8, .6, y))
    lathe(prof, seg=120, disp=tubes)
    lathe([(.995, -.002), (1.03, -.002), (1.03, .03), (.98, .03)], seg=96)    # exit stiffener ring
    torus(.34, .045, (0, .79, 0), seg=40, mseg=8)                              # throat manifold
    cyl(.38, .3, .08, (0, .92, 0), seg=40)                                    # injector dome
    box((.42, .1, .42), (0, 1.0, 0), bev=.03)                                 # gimbal block
    for k in range(6):                                                         # coolant return lines down the bell
        a = k / 6 * 2 * math.pi + .3
        c, s_ = math.cos(a), math.sin(a)
        seg_cyl(.022, (c * .4, .74, s_ * .4), (c * .73, .36, s_ * .73)); seg_cyl(.022, (c * .73, .36, s_ * .73), (c * 1.04, .03, s_ * 1.04))
    return merge('bell')

def turbopump():
    cyl(.16, .16, .32, (0, .5, 0), seg=24, bev=.02)                           # pump body
    cyl(.1, .1, .16, (0, .74, 0), seg=20, bev=.01)
    torus(.17, .03, (0, .5, 0), seg=28, mseg=6)
    seg_cyl(.06, (.12, .42, 0), (.42, .02, 0), seg=12)                         # turbine exhaust duct
    torus(.065, .012, (.42, .02, 0), axis=(.3, -.4, 0), seg=14, mseg=5)
    for s in (-1, 1): seg_cyl(.035, (0, .62, s * .12), (0, .98, s * .4))       # feed lines
    box((.1, .1, .1), (-.18, .62, 0), bev=.02)                                # valve block
    return merge('pump')

def capsule():
    """base radius 1 at y=0, top radius ~.5 at y=1"""
    prof = [(.0, .02), (.96, .02), (1.0, .05), (.97, .12), (.62, .86), (.5, .93), (.47, 1.0), (.0, 1.0)]
    lathe(prof, seg=72)
    for k in range(4):                                                         # RCS quads
        a = k / 4 * 2 * math.pi + math.pi / 4
        r = .66
        box((.12, .14, .1), (math.cos(a) * r, .8, math.sin(a) * r), (0, -a, 0), bev=.02)
        o, t = Vector((math.cos(a), 0, math.sin(a))), Vector((-math.sin(a), 0, math.cos(a)))
        for d in (Vector((0, 1, 0)), Vector((0, -1, 0)), t, -t):
            c = o * (r + .04) + Vector((0, .8, 0)) + d * .07
            cyl(.012, .022, .04, tuple(c), seg=8, axis=tuple(d))
    box((.36, .42, .03), (0, .45, .82), (.44, 0, 0), bev=.015)                # hatch (front, +z)
    torus(.06, .012, (0, .46, .845), axis=(0, .43, .9), seg=16, mseg=6)       # hatch handle wheel
    cyl(.26, .3, .12, (0, 1.06, 0), seg=40, bev=.01)                           # docking tunnel
    torus(.28, .02, (0, 1.12, 0), seg=40, mseg=6)
    return merge('capsule')

def window_frames():
    """two recessed side windows, centres in WINDOWS (unit capsule space)"""
    for a in WINDOW_A:
        n = Vector((math.cos(a) * .9, .43, math.sin(a) * .9)).normalized()
        c = Vector((math.cos(a) * .79, .55, math.sin(a) * .79))
        torus(.1, .022, tuple(c), axis=tuple(n), seg=24, mseg=6)
        torus(.075, .01, tuple(c - n * .012), axis=tuple(n), seg=20, mseg=5)
    return merge('frames')
WINDOW_A = (math.pi / 2 - .5, math.pi / 2 + .5)   # either side of the hatch (front = +z = angle pi/2)

def heat_shield():
    lathe([(0, .0), (.6, -.03), (.92, -.01), (1.01, .02), (1.0, .05), (.0, .05)], seg=72,
          disp=lambda r, y, a: r * (1 + .004 * math.sin(a * 36)))
    return merge('shield')

def landing_leg():
    """pivot at origin, leg hangs -y, footpad at y≈-2.2 (metres, as the game's previous leg)"""
    box((.22, .3, .16), (0, -.05, 0), bev=.03)                                # hinge fairing
    cyl(.06, .075, 1.5, (0, -.85, 0), seg=14, bev=.01)                        # main strut (outer)
    cyl(.045, .045, .7, (0, -1.85, 0), seg=12, bev=.006)                      # shock piston
    torus(.07, .014, (0, -1.55, 0), seg=16, mseg=6)                           # seal
    cyl(.025, .025, 1.35, (0, -1.0, -.22), (.17, 0, 0), seg=8)                # rear brace
    cyl(.03, .03, .1, (0, -1.6, -.12), (math.pi / 2, 0, 0), seg=8)
    lathe([(0, -2.28), (.26, -2.26), (.3, -2.2), (.24, -2.15), (.06, -2.12), (0, -2.12)], seg=28)   # footpad
    sphere(.07, (0, -2.16, 0), seg=12, rings=8)                               # ball joint
    return merge('leg')

def fin():
    """root chord along y at x=0, span +x (unit s = .625 m in the game), thickness in z"""
    sh = [(0, 0), (1.05, -.2), (1.05, .25), (0, 1.6)]
    bm = bmesh.new(); N = 14; rows = []
    # sweep an airfoil section across the span: chord from leading edge (top) to trailing edge
    for j in range(N + 1):
        s = j / N
        x = 1.05 * s
        yt = 1.6 + (.25 - 1.6) * s       # leading edge
        yb = 0 + (-.2 - 0) * s           # trailing edge
        ring = []
        for k in range(12):
            u = k / 12 * 2 * math.pi
            c = (1 - math.cos(u)) / 2      # 0..1 along chord
            th = .055 * (1 - .5 * s) * math.sin(u) * (1 - c) ** .25 * (c ** .5) * 2.2
            y = yt + (yb - yt) * c
            ring.append(bm.verts.new(Vector((x, y, th))))
        rows.append(ring)
    for j in range(N):
        for k in range(12):
            bm.faces.new((rows[j][k], rows[j][(k + 1) % 12], rows[j + 1][(k + 1) % 12], rows[j + 1][k]))
    bm.faces.new(rows[-1]); bm.faces.new(rows[0][::-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    place(mk(bm, 'fin'), Mx())
    box((.08, 1.5, .1), (0, .72, 0), bev=.03)                                 # root fillet / mount
    return merge('fin')

def fairing_half():
    """x >= 0 half of an ogive fairing: base radius 1 at y=0, height 2.2"""
    bm = bmesh.new(); NA, NY = 24, 22; rows = []
    for j in range(NY + 1):
        t = j / NY; y = t * 2.2
        r = 1.0 if y < .7 else max(.0, math.sqrt(max(0, 1 - ((y - .7) / 1.55) ** 2)) * 1.0)
        r = max(r, .03 if j < NY else 0)
        rows.append([bm.verts.new(Vector((math.sin(k / NA * math.pi) * r, y, math.cos(k / NA * math.pi) * r))) for k in range(NA + 1)])
    for j in range(NY):
        for k in range(NA):
            try: bm.faces.new((rows[j][k], rows[j + 1][k], rows[j + 1][k + 1], rows[j][k + 1]))
            except ValueError: pass
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    ob = mk(bm, 'fairing'); modifier(ob, 'SOLIDIFY', thickness=.03, offset=-1)
    place(ob, Mx())
    for y in (.02, .69): lathe([(1.0, y), (1.02, y), (1.02, y + .04), (1.0, y + .04)], seg=24)
    PARTS[-1].data.update()
    # keep only x>=0 of the rings
    for ob in PARTS[-2:]:
        bm = bmesh.new(); bm.from_mesh(ob.data)
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.x < -.001], context='VERTS')
        bm.to_mesh(ob.data); bm.free()
    return merge('fairing')

def escape_tower():
    """sits on the capsule docking ring (y=0), metres for a 1.25 m capsule"""
    for k in range(4):
        a = k / 4 * 2 * math.pi + math.pi / 4
        x0, z0 = math.cos(a) * .32, math.sin(a) * .32
        x1, z1 = math.cos(a) * .12, math.sin(a) * .12
        seg_cyl(.025, (x0, 0, z0), (x1, 1.2, z1), seg=6)                     # truss legs
    for y in (.3, .7): torus(.32 - y * .17, .018, (0, y, 0), seg=4, mseg=4, rot=(0, math.pi / 4, 0))
    cyl(.15, .15, 1.6, (0, 2.0, 0), seg=20, bev=.01)                          # escape motor
    lathe([(.15, 2.8), (.12, 3.05), (.05, 3.25), (0, 3.3)], seg=20)           # nose
    for k in range(4):
        a = k / 4 * 2 * math.pi
        cyl(.06, .035, .14, (math.cos(a) * .17, 1.28, math.sin(a) * .17), seg=10, axis=(math.cos(a) * .5, 1, math.sin(a) * .5))   # canted nozzles
    cyl(.12, .15, .1, (0, 1.17, 0), seg=20)
    return merge('tower')

# ---------------------------------------------------------------- main
def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    out = {'meta': {'crew': {}, 'windows': [[round(math.cos(a) * .79, 4), .55, round(math.sin(a) * .79, 4)] for a in WINDOW_A]}, 'crew': {}, 'suit': {}, 'rocket': {}}
    heads = {}
    for name, c in CREW.items():
        h = build_head('h_' + name, c)
        eyes = eye_centres(h, c['w'])
        bm, buv = K.brows(h); br = K.to_obj(bm, 'brows_' + name)
        cap = comm_cap(h, c)
        dec(h, .115)
        heads[name] = (h, br, cap, eyes, c)
        print(name, 'head tris', tris(h), 'cap', tris(cap))
    suit = {'torso': suit_torso(), 'hard': suit_hard(), 'pack': suit_pack(),
            'upper': limb(.29, .066, .058, (.255, .27), 'upper', (.072, .012)), 'fore': limb(.26, .057, .047, (.02,), 'fore'),
            'thigh': limb(.42, .088, .068, (.37, .39), 'thigh'), 'shin': limb(.4, .068, .058, (), 'shin'),
            'glove': glove(), 'boot': boot(), 'helmet': helmet()}
    rocket = {'bell': engine_bell(), 'pump': turbopump(), 'capsule': capsule(), 'frames': window_frames(), 'shield': heat_shield(),
              'leg': landing_leg(), 'fin': fin(), 'fairing': fairing_half(), 'tower': escape_tower()}
    for k, ob in list(suit.items()) + list(rocket.items()):
        r = {'torso': .5, 'upper': .6, 'fore': .6, 'thigh': .6, 'shin': .6, 'bell': .45, 'capsule': .6, 'frames': .7, 'fairing': .35, 'helmet': .5, 'hard': .55, 'glove': .6, 'boot': .7}.get(k)
        if r: dec(ob, r, sym=k not in ('bell', 'capsule', 'frames'))
        print(k, tris(ob), 'tris')
    every = [o for o in bpy.context.scene.objects]
    for o in every: o.hide_render = True
    def bake(objs, samples=24):
        for o in objs: o.hide_render = False
        K.bake_ao(objs, samples)
        for o in objs: o.hide_render = True
    for name, (h, br, cap, eyes, c) in heads.items():
        bake([h, br], 32); bake([cap], 24)
        out['meta']['crew'][name] = {'eyeL': eyes[0], 'eyeR': eyes[1]}
        out['crew'][name] = {'head': pack_morph(h, c, K.pack(h, {'g': lipgap(c), 'm': lipmask(c), 'b': K.blush_mask})), 'brows': pack_morph(br, c, K.pack(br)), 'cap': K.pack(cap)}
    for k, ob in suit.items(): bake([ob]); out['suit'][k] = K.pack(ob)
    for k, ob in rocket.items(): bake([ob]); out['rocket'][k] = K.pack(ob)
    js = ('// Generated by tools/blender/spacekit.py in Blender ' + bpy.app.version_string + '. Do not edit by hand.\n'
          '// Three astronauts (sculpted heads with blend shapes, brows, comms caps), rigid spacesuit pieces and detailed rocket\n'
          '// parts (engine bell, turbopump, capsule, window frames, heat shield, landing leg, fin, fairing half, escape tower), AO baked.\n'
          'export const SPACE=' + json.dumps(out, separators=(',', ':')) + ';\n')
    with open(os.path.join(K.ROOT, 'js', 'chars3d', 'space.js'), 'w') as f: f.write(js)
    print('space.js', len(js) // 1024, 'KB')

if __name__ == '__main__':
    main()
