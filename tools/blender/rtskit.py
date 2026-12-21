# Pixel Arcade RTS kit, built in Blender (bpy 5.x):  python3 tools/blender/rtskit.py  -> js/chars3d/rts.js
# Units, structures and resource props for SHARDWAR's three original factions:
#   FRONTIER COMPACT  human colonists: riggers, rifle troopers, shield wardens, rail lancers, medics, Bombard walker
#                     mechs, Ironclad tanks with a turret, Hawk rotor gunships; hard-surface prefab colony buildings.
#   THE LATTICE       a crystal psionic choir: floating motes, crystal hounds, spine casters, blinking Glint blades,
#                     carapace brutes, haloed Weavers, geode artillery, glass gliders; temples of faceted crystal.
#   THE BLIGHT        a bio-swarm: grubs, skitters, acid spitters, mauler beasts, bile mortars and leathery wings;
#                     fleshy mounds, sacs and ribbed spires that grow on creep.
# Every model is a set of rigid parts with their own pivots (legs at the hip, turrets on their ring, rotors on the mast,
# wings at the shoulder). Every face carries a palette slot (per model palette in the JSON: '#rrggbb' paint, 'T'/'T0.6'
# team colour at that brightness, '*#rrggbb' unlit glow). Sharp edges are split for crisp low-poly shading and ambient
# occlusion is baked per part in Cycles into the vertex colours, like the other kits.
# Authoring axes are three.js (+y up, +z = the unit's forward); vertices are converted to Blender axes for the bake and
# back by charkit.pack. Units are metres at game scale.
import bpy, bmesh, sys, os, math, json, random
from mathutils import Matrix, Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import charkit as K

RND = random.Random(47)
SPLIT = math.radians(40)
TO_BL = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))   # three (x,y,z) -> blender (x,-z,y)


def rotm(r):
    return (Matrix.Rotation(r[1], 4, 'Y') @ Matrix.Rotation(r[0], 4, 'X') @ Matrix.Rotation(r[2], 4, 'Z')) if r else Matrix.Identity(4)


class Part:
    def __init__(self, name, at=(0, 0, 0), split=SPLIT):
        self.name = name
        self.split = split
        self.at = Vector(at)
        self.bm = bmesh.new()
        self.ml = self.bm.faces.layers.int.new('pm')

    def _new(self, before, mat):
        for f in self.bm.faces:
            if f not in before:
                f[self.ml] = mat

    def _xf(self, verts, M):
        for v in verts:
            v.co = M @ v.co

    def box(self, c, s, mat, taper=(1, 1), shear=(0, 0), r=None, bev=0.0):
        """centre c, size s (x, y height, z depth); taper scales the top (+y) face, shear slides it"""
        before = set(self.bm.faces)
        vs = bmesh.ops.create_cube(self.bm, size=1)['verts']
        for v in vs:
            x, y, z = v.co
            if y > 0:
                x, z = x * taper[0] + shear[0], z * taper[1] + shear[1]
            v.co = Vector((x * s[0], y * s[1], z * s[2]))
        self._xf(vs, Matrix.Translation(Vector(c)) @ rotm(r))
        if bev > 0:
            es = list({e for v in vs for e in v.link_edges})
            bmesh.ops.bevel(self.bm, geom=es, offset=min(bev, min(s) * .3), offset_type='OFFSET', segments=1, profile=.5,
                            affect='EDGES', clamp_overlap=True)
        self._new(before, mat)

    def cyl(self, c, rad, h, mat, axis='y', seg=10, r2=None, r=None):
        before = set(self.bm.faces)
        vs = bmesh.ops.create_cone(self.bm, cap_ends=True, cap_tris=False, segments=seg, radius1=rad,
                                   radius2=rad if r2 is None else r2, depth=h)['verts']
        A = {'z': Matrix.Identity(4), 'y': Matrix.Rotation(-math.pi / 2, 4, 'X'), 'x': Matrix.Rotation(math.pi / 2, 4, 'Y')}[axis]
        self._xf(vs, Matrix.Translation(Vector(c)) @ rotm(r) @ A)
        self._new(before, mat)

    def limb(self, a, b, r1, r2, mat, seg=6):
        a, b = Vector(a), Vector(b)
        d = b - a
        before = set(self.bm.faces)
        vs = bmesh.ops.create_cone(self.bm, cap_ends=True, cap_tris=False, segments=seg, radius1=r1, radius2=r2, depth=d.length)['verts']
        q = Vector((0, 0, 1)).rotation_difference(d.normalized())
        self._xf(vs, Matrix.Translation((a + b) / 2) @ q.to_matrix().to_4x4())
        self._new(before, mat)

    def sph(self, c, s, mat, seg=10, ring=6, jit=0.0, r=None, ico=False):
        before = set(self.bm.faces)
        if ico:
            vs = bmesh.ops.create_icosphere(self.bm, subdivisions=ico, radius=.5)['verts']
        else:
            vs = bmesh.ops.create_uvsphere(self.bm, u_segments=seg, v_segments=ring, radius=.5)['verts']
        for v in vs:
            k = 1 + (RND.random() - .5) * 2 * jit
            v.co = Vector((v.co.x * s[0] * k, v.co.z * s[1] * k, v.co.y * s[2] * k))
        self._xf(vs, Matrix.Translation(Vector(c)) @ rotm(r))
        self._new(before, mat)

    def crystal(self, c, rad, h, mat, r=None, sides=6, tip=.35, base_tip=.12):
        """faceted prism with a pointed top (and a shallow point below), standing on c"""
        before = set(self.bm.faces)
        bm = self.bm
        ring_lo, ring_hi = [], []
        hb = h * (1 - tip)
        for i in range(sides):
            a = i / sides * math.tau
            ring_lo.append(bm.verts.new((math.cos(a) * rad, h * base_tip, math.sin(a) * rad)))
            ring_hi.append(bm.verts.new((math.cos(a) * rad * .92, hb, math.sin(a) * rad * .92)))
        top = bm.verts.new((0, h, 0))
        bot = bm.verts.new((0, 0, 0))
        for i in range(sides):
            j = (i + 1) % sides
            bm.faces.new((ring_lo[i], ring_lo[j], ring_hi[j], ring_hi[i]))
            bm.faces.new((ring_hi[i], ring_hi[j], top))
            bm.faces.new((ring_lo[j], ring_lo[i], bot))
        vs = ring_lo + ring_hi + [top, bot]
        self._xf(vs, Matrix.Translation(Vector(c)) @ rotm(r))
        self._new(before, mat)

    def torus(self, c, R, rr, mat, seg=16, ring=5, r=None):
        bm = self.bm
        before = set(bm.faces)
        grid = []
        for i in range(seg):
            a = i / seg * math.tau
            row = []
            for j in range(ring):
                b = j / ring * math.tau
                d = R + math.cos(b) * rr
                row.append(bm.verts.new((math.cos(a) * d, math.sin(b) * rr, math.sin(a) * d)))
            grid.append(row)
        for i in range(seg):
            for j in range(ring):
                i2, j2 = (i + 1) % seg, (j + 1) % ring
                bm.faces.new((grid[i][j], grid[i][j2], grid[i2][j2], grid[i2][j]))
        self._xf([v for row in grid for v in row], Matrix.Translation(Vector(c)) @ rotm(r))
        self._new(before, mat)

    def finish(self):
        bm = self.bm
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        ml = self.ml
        sharp = []
        for e in bm.edges:
            if not e.is_manifold:
                sharp.append(e)
                continue
            f0, f1 = e.link_faces[0], e.link_faces[1]
            if f0[ml] != f1[ml] or e.calc_face_angle(0) > self.split:
                sharp.append(e)
        bmesh.ops.split_edges(bm, edges=sharp)
        bmesh.ops.triangulate(bm, faces=bm.faces)
        M = TO_BL @ Matrix.Translation(-self.at)
        for v in bm.verts:
            v.co = M @ v.co
        bm.normal_update()
        bm.verts.index_update()
        mats = [0] * len(bm.verts)
        for f in bm.faces:
            for v in f.verts:
                mats[v.index] = f[ml]
        me = bpy.data.meshes.new(self.name)
        bm.to_mesh(me)
        bm.free()
        for p in me.polygons:
            p.use_smooth = True
        ob = bpy.data.objects.new(self.name, me)
        bpy.context.scene.collection.objects.link(ob)
        ob['mats'] = mats
        return ob


class Model:
    def __init__(self, key, pal, scale=1.0, air=False, smooth=False):
        self.key, self.pal, self.scale, self.air = key, pal, scale, air
        self.split = math.radians(78) if smooth else SPLIT
        self.parts = {}

    def part(self, name, at=(0, 0, 0)):
        p = Part(self.key + '_' + name, at, self.split)
        self.parts[name] = p
        return p


MODELS = {}


def model(key, pal, scale=1.0, air=False, smooth=False):
    def deco(fn):
        MODELS[key] = (fn, pal, scale, air, smooth)
        return fn
    return deco


# ---------------------------------------------------------------- palettes
# Frontier Compact
CP = ['T', 'T0.6', '#30343a', '#8e969e', '#d89a2a', '#c89878', '#4c5644', '*#7fe8ff', '*#ffb050', '#d6dad6', '*#70ff90', '*#ff5a40']
cT, cT2, cDK, cST, cHZ, cSK, cCL, cGL, cWM, cWH, cGN, cRD = range(12)
# Lattice
LP = ['T', 'T0.6', '#3c3460', '#b8b0d4', '#d8b65c', '*#f2b8ff', '*#8ff0ff', '#ece6f8', '#16121f']
lT, lT2, lSH, lST, lGD, lGL, lCY, lPL, lVD = range(9)
# Blight
HP = ['T', 'T0.6', '#8a3444', '#2c1c22', '#dccbaa', '*#b6ff3a', '#b0506a', '#3a0c14', '#5c2a66', '*#ffcc33', '#7a9a34']
hT, hT2, hFL, hCH, hBN, hBL, hSN, hMW, hPU, hEY, hBS = range(11)


def legpair(m, x, hip, col, boot, w=.2, name=('legL', 'legR')):
    for s, n in ((-1, name[0]), (1, name[1])):
        p = m.part(n, (s * x, hip, 0))
        p.box((s * x, hip * .72, 0), (w, hip * .55, w * 1.15), col)
        p.box((s * x, hip * .28, .02), (w * .95, hip * .5, w), col)
        p.box((s * x, hip * .5, .07), (w * 1.05, .16, w * .7), boot)       # knee pad
        p.box((s * x, .07, .07), (w * 1.2, .14, w * 1.8), boot)


def insect_legs(m, pairs, y, col, tip, spread=1.0, r=.06, name=('legA', 'legB')):
    """pairs: list of (z, reach). legA gets the left legs of even pairs and right legs of odd pairs (tripod gait)"""
    A, B = m.part(name[0], (0, y, 0)), m.part(name[1], (0, y, 0))
    for k, (z, reach) in enumerate(pairs):
        for s in (-1, 1):
            p = A if (k % 2 == 0) == (s < 0) else B
            hip = Vector((s * .22 * spread, y, z))
            knee = Vector((s * (reach * .62) * spread, y + .32, z + (z * .25)))
            foot = Vector((s * reach * spread, 0.02, z * 1.25))
            p.limb(hip, knee, r * 1.2, r, col)
            p.limb(knee, foot, r, r * .35, tip)


# ================================================================ FRONTIER COMPACT units
@model('rigger', CP)
def rigger(m):
    b = m.part('body', (0, .82, 0))
    b.box((0, 1.12, 0), (.62, .62, .42), cHZ)
    b.box((0, 1.16, .2), (.5, .3, .08), cT)
    b.box((0, 1.1, -.3), (.5, .56, .28), cDK)                         # power pack
    b.cyl((0, 1.5, -.3), .1, .3, cST)
    b.sph((0, 1.64, 0), (.36, .38, .36), cSK, seg=8)
    b.sph((0, 1.72, 0), (.48, .34, .5), cHZ, seg=10, ring=5)            # hard hat
    b.box((0, 1.66, .2), (.3, .07, .05), cGL)
    for s in (-1, 1):
        b.box((s * .4, 1.08, .08), (.15, .48, .16), cCL)
    b.box((.38, .88, .4), (.2, .2, .34), cDK)                           # drill
    b.cyl((.38, .88, .74), .12, .36, cST, axis='z', seg=8, r2=.02)
    b.box((-.38, .88, .26), (.16, .16, .24), cST)
    legpair(m, .16, .82, cCL, cDK)


def soldier(m, armour, helmet, visor=cGL, pads=cT, bulk=1.0):
    b = m.part('body', (0, .86, 0))
    b.box((0, 1.16, 0), (.62 * bulk, .64, .42 * bulk), armour, taper=(1.1, 1))
    b.box((0, 1.2, .14), (.66 * bulk, .38, .22), cT)
    for s in (-1, 1):
        b.box((s * .4 * bulk, 1.42, 0), (.28, .2, .38), pads, taper=(.8, .9))
        b.box((s * .37 * bulk, 1.06, .06), (.15, .44, .16), armour)
    b.box((0, 1.12, -.3), (.46, .5, .2), cDK)
    b.sph((0, 1.68, 0), (.42, .42, .44), helmet, seg=10, ring=6)
    b.box((0, 1.66, .2), (.32, .08, .06), visor)
    b.box((0, .9, 0), (.5, .14, .36), cDK)                              # belt
    return b


@model('trooper', CP)
def trooper(m):
    soldier(m, cCL, cCL)
    g = m.part('gun', (.14, 1.08, .3))
    g.box((.14, 1.08, .52), (.12, .18, .86), cDK)
    g.box((.14, .96, .34), (.08, .22, .12), cDK)
    g.cyl((.14, 1.1, 1.02), .05, .34, cST, axis='z', seg=6)
    g.box((.14, 1.2, .5), (.06, .05, .3), cWM)
    legpair(m, .15, .86, cCL, cDK)


@model('warden', CP, 1.12)
def warden(m):
    b = soldier(m, cST, cST, bulk=1.25, pads=cT)
    b.cyl((0, 1.96, -.04), .06, .3, cT, r2=.02, seg=6)
    a = m.part('arm', (-.5, 1.4, 0))
    a.box((-.62, 1.06, .4), (.14, 1.2, .9), cST, taper=(1, .9))       # tower shield
    a.box((-.7, 1.06, .4), (.05, .9, .6), cT)
    a.box((-.71, 1.06, .4), (.05, .16, .7), cHZ)
    w = m.part('gun', (.46, 1.2, .1))
    w.box((.46, 1.06, .2), (.16, .4, .16), cST)
    w.cyl((.46, 1.0, .6), .06, .9, cDK, axis='z', seg=6)
    w.box((.46, 1.0, 1.06), (.34, .2, .26), cST)                        # maul head
    w.box((.46, 1.0, 1.06), (.36, .06, .28), cWM)
    legpair(m, .19, .9, cST, cDK, w=.24)


@model('lancer', CP)
def lancer(m):
    soldier(m, cCL, cDK, visor=cGL, pads=cT)
    g = m.part('gun', (.16, 1.16, .2))
    g.box((.16, 1.18, .4), (.14, .2, 1.0), cST)
    g.cyl((.16, 1.18, 1.2), .07, .7, cDK, axis='z', seg=6)
    for s in (-1, 1):
        g.box((.16 + s * .09, 1.18, 1.15), (.03, .12, .6), cGL)          # rail coils
    g.box((.16, 1.0, .1), (.22, .24, .3), cT)                            # power cell
    legpair(m, .15, .86, cCL, cDK)


@model('medic', CP)
def medic(m):
    b = soldier(m, cWH, cWH, visor=cGL, pads=cT)
    b.box((0, 1.16, -.36), (.5, .6, .26), cWH)
    b.box((0, 1.2, -.5), (.12, .34, .02), cGN)
    b.box((0, 1.2, -.5), (.34, .12, .02), cGN)
    b.cyl((.2, 1.5, -.36), .07, .3, cGN, seg=6)
    a = m.part('arm', (.38, 1.3, 0))
    a.box((.42, 1.0, .25), (.14, .14, .5), cWH)
    a.cyl((.42, 1.0, .55), .07, .16, cGN, axis='z', seg=6)
    legpair(m, .15, .86, cWH, cDK)


@model('bombard', CP, 1.15)
def bombard(m):
    # Bombard walker: a two-legged artillery mech with a cockpit cab and twin mortar tubes on a turret ring
    h = m.part('body', (0, 2.1, 0))
    h.box((0, 2.35, 0), (1.5, .8, 1.5), cT, taper=(.85, .8), bev=.05)
    h.box((0, 2.0, 0), (1.3, .32, 1.3), cDK)
    h.box((0, 2.55, .72), (.9, .36, .12), cGL, r=(-.4, 0, 0))            # canopy
    h.box((0, 2.42, -.82), (1.0, .5, .3), cST)
    for s in (-1, 1):
        h.box((s * .82, 2.3, 0), (.18, .5, .9), cST)
        h.cyl((s * .62, 2.75, -.6), .08, .4, cDK, seg=6)
        h.box((s * .76, 2.62, .55), (.06, .06, .3), cHZ)
    g = m.part('gun', (0, 2.85, -.1))
    g.box((0, 2.95, -.1), (1.0, .36, .9), cST)
    for s in (-1, 1):
        g.cyl((s * .26, 3.2, .3), .17, 1.2, cDK, axis='z', seg=8, r=(-.55, 0, 0))
        g.cyl((s * .26, 3.52, .82), .2, .14, cST, axis='z', seg=8, r=(-.55, 0, 0))
    for s, n in ((-1, 'legL'), (1, 'legR')):
        L = m.part(n, (s * .62, 2.0, 0))
        L.box((s * .72, 1.82, 0), (.36, .4, .5), cDK)
        L.limb((s * .76, 1.8, 0), (s * .8, 1.0, .35), .2, .17, cT2)
        L.limb((s * .8, 1.0, .35), (s * .8, .2, -.05), .16, .12, cST)
        L.cyl((s * .8, 1.0, .35), .2, .3, cDK, axis='x', seg=8)
        L.box((s * .8, .1, .1), (.5, .2, .9), cDK, taper=(.8, .8))
        L.limb((s * .76, 1.5, -.2), (s * .8, .5, -.12), .05, .05, cST)


@model('ironclad', CP, 1.1)
def ironclad(m):
    # Ironclad tank: tracked hull with side skirts, a turret ring and a long cannon with a muzzle brake
    h = m.part('hull', (0, .5, 0))
    h.box((0, .78, 0), (1.7, .5, 2.6), cT, taper=(.88, .9), bev=.05)
    h.box((0, 1.04, -.3), (1.2, .08, 1.2), cDK)
    h.box((0, .7, 1.28), (1.5, .35, .2), cST, r=(.6, 0, 0))
    for s in (-1, 1):
        h.box((s * .95, .4, 0), (.42, .62, 2.8), cDK, taper=(1, .94))   # tracks
        for k in range(5):
            h.cyl((s * .95, .32, -1.05 + k * .52), .25, .44, cST, axis='x', seg=8)
        h.box((s * .95, .78, 0), (.5, .1, 2.6), cT2)                     # skirt
        h.box((s * .5, .8, -1.32), (.24, .2, .08), cWM)
    h.box((0, .66, -1.34), (1.2, .3, .1), cRD)
    t = m.part('turret', (0, 1.1, -.15))
    t.box((0, 1.34, -.25), (1.2, .5, 1.4), cST, taper=(.82, .8), bev=.04)
    t.box((0, 1.36, .4), (.9, .36, .3), cT, taper=(.8, 1))
    t.cyl((0, 1.34, 1.3), .09, 1.6, cDK, axis='z', seg=8)
    t.box((0, 1.34, 2.12), (.3, .24, .3), cDK)
    t.cyl((.4, 1.68, -.5), .12, .2, cDK, seg=8)
    t.box((-.36, 1.64, -.4), (.24, .14, .3), cGL)


@model('hawk', CP, 1.05, True)
def hawk(m):
    b = m.part('body', (0, 0, 0))
    b.box((0, 0, .2), (.9, .8, 2.2), cT, taper=(.8, .7), bev=.05)
    b.sph((0, .12, 1.25), (.8, .7, 1.0), cGL, seg=10, ring=6)
    b.box((0, .02, -1.4), (.3, .36, 2.0), cST, taper=(.6, 1))
    b.box((0, .42, -2.3), (.08, .8, .5), cT, shear=(0, -.2))
    b.cyl((.12, .5, -2.3), .32, .06, cDK, axis='x', seg=10)
    for s in (-1, 1):
        b.box((s * .9, -.1, .1), (1.1, .12, .6), cT2)
        b.cyl((s * 1.35, -.22, .3), .14, .9, cDK, axis='z', seg=8)
        b.cyl((s * 1.35, -.22, .8), .06, .3, cST, axis='z', seg=6)
        b.box((s * .55, -.5, .2), (.08, .4, .08), cDK)
        b.box((s * .55, -.7, .2), (.08, .08, 1.4), cDK)
    b.cyl((0, .62, 0), .16, .4, cDK, seg=8)
    r = m.part('rotor', (0, .86, 0))
    r.cyl((0, .86, 0), .22, .14, cST, seg=8)
    for k in range(3):
        a = k / 3 * math.tau
        r.box((math.sin(a) * 1.3, .88, math.cos(a) * 1.3), (.22, .04, 2.5), cDK, r=(0, a, 0))


# ================================================================ LATTICE units
@model('mote', LP)
def mote(m):
    c = m.part('core', (0, 1.0, 0))
    c.crystal((0, .55, 0), .32, 1.1, lT)
    c.sph((0, .62, 0), (.36, .36, .36), lGL, ico=1)
    c.crystal((.32, .55, .1), .1, .45, lST, r=(0, 0, -.5))
    c.crystal((-.32, .55, .1), .1, .45, lST, r=(0, 0, .5))
    c.box((0, .9, .26), (.18, .06, .1), lCY)
    r = m.part('ring', (0, 1.1, 0))
    r.torus((0, 1.1, 0), .55, .05, lGD, seg=14, ring=4)
    for k in range(3):
        a = k / 3 * math.tau
        r.crystal((math.cos(a) * .55, 1.02, math.sin(a) * .55), .07, .2, lCY)


@model('shardling', LP, 1.0)
def shardling(m):
    b = m.part('body', (0, .62, 0))
    b.sph((0, .66, -.05), (.6, .46, 1.1), lSH, seg=8, ring=5)
    b.sph((0, .72, .55), (.42, .36, .5), lSH, seg=8, ring=5)
    for k in range(5):
        b.crystal((0, .82, .4 - k * .22), .1, .42 - k * .03, lT, r=(-.5, 0, 0))
    for s in (-1, 1):
        b.crystal((s * .22, .8, .3), .07, .34, lT2, r=(-.4, 0, s * .6))
        b.box((s * .12, .78, .8), (.06, .05, .04), lGL)
    b.crystal((0, .66, .85), .08, .35, lPL, r=(1.5, 0, 0))
    insect_legs(m, [(.35, .62), (-.35, .62)], .6, lSH, lT, r=.07)


@model('spiner', LP)
def spiner(m):
    b = m.part('body', (0, .7, 0))
    b.sph((0, .82, 0), (.86, .7, .9), lSH, seg=8, ring=5)
    b.sph((0, .9, .42), (.36, .3, .32), lST, seg=8, ring=4)
    b.box((0, .92, .6), (.2, .06, .04), lGL)
    for k in range(7):
        a = k / 7 * math.tau
        b.crystal((math.sin(a) * .22, 1.0, -.1 + math.cos(a) * .22), .08, .7, lT if k % 2 else lT2, r=(math.cos(a) * -.5 - .3, 0, math.sin(a) * .5))
    insect_legs(m, [(.3, .7), (-.1, .75), (-.45, .65)], .7, lSH, lST, r=.06)


@model('glint', LP)
def glint(m):
    # Glint: a hovering crystal duellist that phase-steps (blinks) into range; twin blade arms fire light lances
    b = m.part('body', (0, 1.0, 0))
    b.crystal((0, .35, 0), .26, 1.35, lT, sides=5, tip=.25)
    b.box((0, 1.35, 0), (.8, .14, .3), lSH, taper=(.6, .8))
    b.sph((0, 1.62, .02), (.26, .34, .26), lPL, seg=8, ring=5)
    b.box((0, 1.64, .13), (.18, .05, .04), lCY)
    b.crystal((0, 1.78, -.02), .06, .4, lGD)
    for s in (-1, 1):
        b.crystal((s * .5, .7, .25), .07, .95, lCY, r=(.9, 0, s * .15))
        b.box((s * .44, 1.2, 0), (.16, .26, .2), lSH)
        b.crystal((s * .32, 1.48, -.16), .05, .5, lT2, r=(-.6, 0, s * .4))
    c = m.part('core', (0, .4, 0))
    for k in range(3):
        a = k / 3 * math.tau
        c.crystal((math.sin(a) * .34, .1, math.cos(a) * .34), .08, .34, lGL, r=(0, 0, math.pi))


@model('carapace', LP, 1.2)
def carapace(m):
    b = m.part('body', (0, 1.0, 0))
    b.sph((0, 1.15, -.1), (1.4, 1.1, 1.6), lSH, seg=8, ring=5, jit=.04)
    b.sph((0, 1.05, .78), (.7, .56, .6), lST, seg=8, ring=5)
    b.box((0, 1.1, 1.06), (.36, .08, .06), lGL)
    for k in range(6):
        a = (k - 2.5) * .45
        b.crystal((math.sin(a) * .5, 1.5, -.2 + math.cos(a) * .2), .2, 1.0 - abs(k - 2.5) * .12, lT, r=(-.35, 0, -a * .7))
    a = m.part('arm', (0, 1.1, .6))
    for s in (-1, 1):
        a.limb((s * .62, 1.2, .5), (s * .8, .7, 1.1), .16, .12, lSH)
        a.crystal((s * .8, .7, 1.1), .14, .7, lT2, r=(1.9, 0, 0))
    insect_legs(m, [(.4, 1.05), (-.5, 1.05)], .95, lSH, lST, r=.11)


@model('weaver', LP)
def weaver(m):
    b = m.part('body', (0, .3, 0))
    b.cyl((0, .9, 0), .14, 1.1, lSH, r2=.42, seg=7)                     # flowing robe (inverted cone)
    b.box((0, 1.5, 0), (.66, .16, .34), lGD, taper=(.7, .8))
    b.sph((0, 1.78, 0), (.3, .4, .3), lPL, seg=8, ring=5)
    b.box((0, 1.82, .13), (.2, .05, .04), lGL)
    b.crystal((0, 1.95, -.08), .12, .55, lT, r=(-.3, 0, 0))
    for s in (-1, 1):
        b.limb((s * .32, 1.5, 0), (s * .55, 1.15, .3), .07, .05, lSH)
        b.crystal((s * .55, 1.0, .32), .06, .4, lGL)
        b.crystal((s * .3, 1.0, -.1), .1, .6, lT2, r=(0, 0, s * .3))
    r = m.part('ring', (0, 2.05, -.15))
    r.torus((0, 2.05, -.15), .5, .04, lGD, seg=16, ring=4, r=(.3, 0, 0))
    c = m.part('core', (0, 1.1, .7))
    c.sph((0, 1.1, .7), (.26, .26, .26), lGL, ico=1)


@model('lobber', LP, 1.2)
def lobber(m):
    b = m.part('body', (0, .9, 0))
    b.sph((0, .95, 0), (1.3, .8, 1.6), lSH, seg=8, ring=5)
    b.sph((0, 1.6, -.25), (1.1, 1.0, 1.1), lT, ico=1, jit=.08)            # the geode sac
    b.sph((0, 1.75, -.2), (.7, .66, .7), lGL, ico=1, jit=.08)
    b.sph((0, 1.0, .85), (.46, .4, .4), lST, seg=8, ring=4)
    b.box((0, 1.04, 1.05), (.26, .05, .04), lCY)
    for k in range(5):
        a = k / 5 * math.tau
        b.crystal((math.sin(a) * .55, 1.9, -.25 + math.cos(a) * .55), .1, .5, lT2, r=(math.cos(a) * -.6, 0, math.sin(a) * .6))
    insect_legs(m, [(.55, 1.0), (0, 1.1), (-.55, 1.0)], .85, lSH, lST, r=.09)


@model('glider', LP, 1.0, True)
def glider(m):
    b = m.part('body', (0, 0, 0))
    b.crystal((0, 0, -1.0), .3, 2.1, lSH, r=(math.pi / 2, 0, 0), sides=5)
    b.crystal((0, .1, -.2), .18, .9, lT, r=(math.pi / 2, 0, 0), sides=5)
    b.sph((0, .1, .7), (.3, .24, .4), lGL, ico=1)
    b.crystal((0, .06, -1.0), .08, .7, lT2, r=(-math.pi / 2, 0, 0))
    for s, n in ((-1, 'wingL'), (1, 'wingR')):
        w = m.part(n, (s * .2, .05, 0))
        w.box((s * .95, .05, -.1), (1.6, .05, .9), lT, shear=(0, 0), taper=(1, .5))
        w.crystal((s * 1.7, .05, -.4), .07, .9, lCY, r=(math.pi / 2 - .2, 0, 0))
        w.box((s * .8, .08, .2), (1.2, .05, .16), lGD)


# ================================================================ BLIGHT units
@model('drone', HP, smooth=True)
def drone(m):
    b = m.part('body', (0, .5, 0))
    for k in range(4):
        b.sph((0, .55 + k * .04, -.5 + k * .3), (.66 - k * .05, .5, .44), hT if k % 2 else hFL, seg=12, ring=7)
    b.sph((0, .7, .65), (.46, .4, .4), hCH, seg=12, ring=7)
    for s in (-1, 1):
        b.limb((s * .16, .62, .8), (s * .1, .44, 1.12), .06, .02, hBN)
        b.sph((s * .14, .82, .8), (.1, .1, .1), hEY, seg=6, ring=4)
    b.sph((0, .9, -.3), (.3, .3, .3), hBL, seg=6, ring=4)
    insect_legs(m, [(.3, .5), (-.2, .5)], .45, hCH, hBN, r=.05)


@model('skitter', HP, .95, smooth=True)
def skitter(m):
    b = m.part('body', (0, .55, 0))
    b.sph((0, .62, -.2), (.6, .46, .9), hFL, seg=12, ring=7)
    b.sph((0, .74, -.25), (.5, .2, .7), hT, seg=12, ring=6)
    b.sph((0, .64, .4), (.4, .36, .4), hCH, seg=12, ring=7)
    for s in (-1, 1):
        b.limb((s * .18, .9, .1), (s * .5, 1.35, -.2), .07, .02, hBN)        # back scythes
        b.limb((s * .14, .56, .58), (s * .06, .4, .86), .05, .015, hBN)
        b.sph((s * .12, .76, .56), (.08, .08, .08), hEY, seg=6, ring=4)
    b.limb((0, .6, -.6), (0, .5, -1.0), .12, .03, hSN)
    insect_legs(m, [(.3, .6), (-.05, .62), (-.38, .58)], .55, hCH, hBN, r=.05)


@model('spitter', HP, smooth=True)
def spitter(m):
    b = m.part('body', (0, .7, 0))
    b.sph((0, .85, -.25), (.9, .7, 1.1), hFL, seg=12, ring=7)
    b.sph((0, 1.25, -.4), (.7, .62, .74), hBS, seg=12, ring=7)           # acid sac
    for k in range(4):
        b.sph((math.sin(k * 1.7) * .26, 1.42 + (k % 2) * .08, -.4 + math.cos(k * 1.7) * .26), (.12, .12, .12), hBL, seg=6, ring=4)
    b.sph((0, 1.02, -.25), (.95, .34, 1.0), hT, seg=12, ring=6)
    b.limb((0, 1.0, .2), (0, 1.5, .55), .2, .14, hSN)                    # neck
    b.sph((0, 1.55, .7), (.36, .3, .46), hCH, seg=12, ring=7)
    b.cyl((0, 1.5, .98), .1, .16, hBL, axis='z', seg=6)
    for s in (-1, 1):
        b.sph((s * .14, 1.66, .78), (.07, .07, .07), hEY, seg=6, ring=4)
    insect_legs(m, [(.25, .7), (-.35, .72)], .65, hCH, hBN, r=.07)


@model('mauler', HP, 1.2, smooth=True)
def mauler(m):
    b = m.part('body', (0, 1.3, 0))
    b.sph((0, 1.55, -.1), (1.3, 1.1, 1.2), hFL, seg=12, ring=8, jit=.05)
    b.sph((0, 1.85, -.2), (1.2, .7, 1.0), hT, seg=12, ring=7)
    b.sph((0, 1.4, .55), (.6, .5, .5), hCH, seg=12, ring=7)
    b.box((0, 1.25, .8), (.4, .12, .12), hMW)
    for s in (-1, 1):
        b.sph((s * .16, 1.5, .76), (.08, .08, .08), hEY, seg=6, ring=4)
    for k in range(4):
        b.limb((0, 2.1 - k * .05, -.1 - k * .3), (0, 2.55 - k * .1, -.3 - k * .35), .09, .02, hBN)
    a = m.part('arm', (0, 1.6, .3))
    for s in (-1, 1):
        a.limb((s * .6, 1.6, .3), (s * .8, 1.2, .9), .16, .1, hSN)
        a.limb((s * .8, 1.2, .9), (s * .7, .5, 1.3), .1, .02, hBN)
    for s, n in ((-1, 'legL'), (1, 'legR')):
        L = m.part(n, (s * .45, 1.2, 0))
        L.limb((s * .5, 1.2, 0), (s * .62, .7, .25), .22, .16, hFL)
        L.limb((s * .62, .7, .25), (s * .6, .1, -.1), .15, .1, hCH)
        L.sph((s * .6, .08, 0), (.34, .16, .5), hBN, seg=6, ring=4)


@model('mortar', HP, 1.2, smooth=True)
def mortar(m):
    b = m.part('body', (0, .9, 0))
    b.sph((0, .95, 0), (1.4, .8, 1.7), hFL, seg=12, ring=7)
    b.sph((0, 1.65, -.35), (1.25, 1.05, 1.3), hBS, seg=12, ring=8, jit=.04)   # bile reservoir
    for k in range(6):
        b.sph((math.sin(k * 1.1) * .5, 1.9 + (k % 3) * .1, -.35 + math.cos(k * 1.1) * .5), (.16, .16, .16), hBL, seg=6, ring=4)
    for s in (-1, 1):
        b.sph((s * .62, 1.3, -.3), (.3, .7, 1.2), hT, seg=10, ring=6)         # flank plates
    b.limb((0, 1.9, .1), (0, 2.5, .7), .28, .2, hSN, seg=10)                # launch tube
    b.torus((0, 2.52, .72), .2, .07, hBL, seg=10, ring=4, r=(-.8, 0, 0))
    b.sph((0, 1.0, .9), (.5, .4, .4), hCH, seg=12, ring=6)
    for s in (-1, 1):
        b.sph((s * .16, 1.1, 1.06), (.08, .08, .08), hEY, seg=6, ring=4)
    insect_legs(m, [(.6, 1.05), (0, 1.15), (-.6, 1.05)], .85, hCH, hBN, r=.1)


@model('wing', HP, 1.0, True, smooth=True)
def wing(m):
    b = m.part('body', (0, 0, 0))
    b.sph((0, 0, .1), (.6, .5, 1.3), hFL, seg=12, ring=7)
    b.sph((0, .12, .05), (.5, .26, 1.0), hT, seg=12, ring=6)
    b.sph((0, 0, .85), (.36, .3, .4), hCH, seg=12, ring=6)
    b.cyl((0, -.04, 1.08), .1, .18, hBL, axis='z', seg=6)
    for s in (-1, 1):
        b.sph((s * .12, .1, .98), (.07, .07, .07), hEY, seg=6, ring=4)
    b.limb((0, 0, -.5), (0, .1, -1.5), .16, .03, hSN)
    b.limb((0, .1, -1.5), (0, -.1, -1.9), .05, .01, hBN)
    for s, n in ((-1, 'wingL'), (1, 'wingR')):
        w = m.part(n, (s * .25, .1, 0))
        w.limb((s * .25, .1, 0), (s * 1.3, .3, -.1), .07, .05, hBN)
        w.limb((s * 1.3, .3, -.1), (s * 2.1, .1, -.5), .05, .02, hBN)
        w.box((s * 1.1, .12, -.4), (1.7, .04, .8), hSN, taper=(1, .3))
        w.box((s * 1.0, .14, -.3), (1.2, .04, .4), hT2)


# ================================================================ structures
# All structures sit on y=0, centred, with the footprint W = size * 2 m. Parts: 'main', optional 'turret' / 'spin'.
def prefab_floor(p, W, col=cDK, h=.3):
    p.box((0, h / 2, 0), (W * .98, h, W * .98), col, taper=(.97, .97))
    for sx in (-1, 1):
        for sz in (-1, 1):
            p.box((sx * W * .43, h + .02, sz * W * .43), (.3, .04, .3), cHZ)


@model('hall', CP)
def hall(m):
    p = m.part('main')
    W = 8
    p.cyl((0, .3, 0), 3.9, .6, cDK, seg=8)
    p.cyl((0, 1.5, 0), 3.4, 1.9, cST, seg=8, r2=3.0)
    p.cyl((0, 2.6, 0), 3.0, .3, cT, seg=8)
    p.cyl((0, 3.6, 0), 2.0, 1.8, cWH, seg=8, r2=1.6)
    p.cyl((0, 4.6, 0), 1.6, .2, cT, seg=8)
    for k in range(4):
        a = k / 4 * math.tau + math.pi / 4
        p.box((math.sin(a) * 3.3, 1.2, math.cos(a) * 3.3), (1.5, 2.4, 1.3), cST, r=(0, a, 0), bev=.06)
        p.box((math.sin(a) * 3.9, 1.0, math.cos(a) * 3.9), (.9, 1.5, .1), cWM, r=(0, a, 0))
    p.box((0, 1.4, 3.3), (2.2, 2.0, .6), cDK)                            # hangar door
    p.box((0, 1.4, 3.62), (1.9, .12, .05), cHZ)
    for k in range(8):
        a = k / 8 * math.tau
        p.box((math.sin(a) * 2.1, 3.6, math.cos(a) * 2.1), (.6, .3, .05), cGL, r=(0, a, 0))
    p.cyl((1.2, 5.3, -.8), .08, 1.6, cST, seg=6)
    s = m.part('spin', (0, 4.8, 0))
    s.cyl((0, 5.1, 0), .25, .6, cDK, seg=8)
    s.cyl((0, 5.6, .3), .9, .16, cWH, seg=12, r=(1.1, 0, 0))
    s.cyl((0, 5.7, .8), .06, .5, cGL, axis='z', seg=6)


@model('depot', CP)
def depot(m):
    p = m.part('main')
    prefab_floor(p, 4)
    for sx in (-1, 1):
        p.cyl((sx * .85, 1.4, -.5), .7, 2.2, cST, seg=10)
        p.cyl((sx * .85, 2.55, -.5), .5, .2, cT, seg=10)
        p.box((sx * .85, 1.5, .12), (.2, 1.6, .08), cT)
    p.box((0, .8, 1.1), (3.0, 1.0, 1.0), cT2, bev=.05)
    p.box((0, 1.34, 1.1), (3.0, .08, 1.0), cHZ)
    p.box((0, 2.7, -.5), (2.0, .1, .3), cGL)


@model('refinery', CP)
def refinery(m):
    p = m.part('main')
    p.cyl((0, .3, 0), 1.95, .6, cDK, seg=10)
    p.cyl((0, 1.6, 0), 1.3, 2.0, cST, seg=12, r2=1.1)
    p.cyl((0, 2.7, 0), 1.15, .25, cT, seg=12)
    p.cyl((0, 3.2, 0), .5, .8, cDK, seg=10)
    p.cyl((0, 3.7, 0), .6, .15, cGL, seg=10)
    for k in range(3):
        a = k / 3 * math.tau
        p.box((math.sin(a) * 1.5, 1.0, math.cos(a) * 1.5), (.4, 1.4, .4), cT, r=(0, a, 0))
        p.limb((math.sin(a) * 1.5, 1.6, math.cos(a) * 1.5), (math.sin(a) * .6, 3.1, math.cos(a) * .6), .1, .1, cST)


@model('barracks', CP)
def barracks(m):
    p = m.part('main')
    prefab_floor(p, 6)
    p.box((0, 1.5, -.2), (5.0, 2.4, 4.6), cST, taper=(.9, .85), bev=.08)
    p.box((0, 2.8, -.2), (4.4, .3, 3.8), cT)
    p.box((0, 1.3, 2.2), (2.4, 2.0, .4), cDK)
    p.box((0, 2.42, 2.3), (2.6, .2, .3), cHZ)
    for k in range(3):
        p.box((-1.2 + k * 1.2, 3.2, -1.2), (.6, .6, .6), cDK)
        p.box((-1.2 + k * 1.2, 3.52, -1.2), (.5, .06, .5), cGL)
    for s in (-1, 1):
        p.box((s * 2.4, 2.0, 1.2), (.3, .2, 1.0), cGL)
        p.cyl((s * 2.1, 3.4, -1.8), .1, 1.4, cST, seg=6)
    p.box((1.6, 3.15, 1.3), (1.0, .5, .8), cT2)


@model('academy', CP)
def academy(m):
    p = m.part('main')
    prefab_floor(p, 6)
    p.cyl((0, 1.0, 0), 2.6, 1.4, cST, seg=12)
    p.sph((0, 1.7, 0), (4.6, 3.0, 4.6), cWH, seg=14, ring=8)
    p.torus((0, 1.75, 0), 2.32, .1, cT, seg=20, ring=4)
    for k in range(6):
        a = k / 6 * math.tau
        p.box((math.sin(a) * 2.0, 2.5, math.cos(a) * 2.0), (.5, .1, .5), cGL, r=(math.cos(a) * .55, 0, -math.sin(a) * .55))
    p.box((0, 1.0, 2.5), (1.4, 1.4, .6), cDK)
    p.cyl((0, 3.6, 0), .08, 1.4, cST, seg=6)
    p.sph((0, 4.3, 0), (.3, .3, .3), cRD, seg=6, ring=4)


@model('foundry', CP)
def foundry(m):
    p = m.part('main')
    prefab_floor(p, 6)
    p.box((.4, 1.4, 0), (4.6, 2.5, 5.2), cST, bev=.08)
    p.box((.4, 2.7, 0), (4.8, .2, 5.4), cT)
    p.box((.4, 1.2, 2.62), (3.0, 2.2, .12), cDK)
    for k in range(4):
        p.box((.4, .5 + k * .5, 2.7), (3.0, .06, .05), cHZ)
    for k in range(2):
        p.cyl((-1.9, 3.0, -1.6 + k * 1.4), .45, 3.2, cDK, seg=10)
        p.cyl((-1.9, 4.66, -1.6 + k * 1.4), .5, .14, cWM, seg=10)
    p.box((1.4, 3.1, -1.2), (1.4, .8, 1.6), cDK)
    p.box((1.4, 3.1, -.38), (1.0, .2, .05), cWM)
    p.box((2.4, 3.6, .8), (.2, 1.8, .2), cHZ)
    p.box((1.8, 4.4, .8), (1.4, .2, .2), cHZ)


@model('airfield', CP)
def airfield(m):
    p = m.part('main')
    p.box((0, .25, 0), (5.9, .5, 5.9), cDK, taper=(.96, .96))
    p.cyl((0, .52, .2), 2.1, .04, cST, seg=24)
    p.torus((0, .56, .2), 1.8, .06, cHZ, seg=24, ring=4)
    p.box((0, .56, .2), (.3, .04, 2.0), cWH)
    p.box((0, .56, .2), (1.4, .04, .3), cWH)
    p.box((2.2, 1.8, -2.2), (1.2, 3.0, 1.2), cST)
    p.box((2.2, 3.5, -2.2), (1.7, .7, 1.7), cT, taper=(1.15, 1.15))
    p.box((2.2, 3.5, -1.33), (1.3, .36, .05), cGL)
    for sx in (-1, 1):
        for sz in (-1, 1):
            p.sph((sx * 2.7, .6, sz * 2.7), (.24, .24, .24), cGN if sx > 0 else cRD, seg=6, ring=4)
    s = m.part('spin', (2.2, 4.0, -2.2))
    s.box((2.2, 4.3, -2.2), (.1, .6, .1), cST)
    s.box((2.2, 4.6, -2.2), (1.4, .3, .1), cWH)


@model('tower', CP)
def tower(m):
    p = m.part('main')
    p.cyl((0, .4, 0), 1.95, .8, cDK, seg=8)
    p.cyl((0, 1.8, 0), 1.2, 2.2, cST, seg=8, r2=1.0)
    p.cyl((0, 2.95, 0), 1.1, .2, cT, seg=8)
    p.box((0, 1.6, 1.05), (.6, .2, .1), cWM)
    t = m.part('turret', (0, 3.4, 0))
    t.box((0, 3.4, 0), (1.3, .8, 1.4), cT, taper=(.85, .85), bev=.05)
    t.box((0, 3.4, -.75), (1.0, .6, .2), cDK)
    for s in (-1, 1):
        t.cyl((s * .26, 3.4, 1.1), .1, 1.2, cDK, axis='z', seg=6)
        t.box((s * .26, 3.4, 1.72), (.18, .18, .1), cWM)
    t.box((0, 3.86, .2), (.6, .12, .4), cGL)


@model('bay', CP)
def bay(m):
    # Repair Bay: a platform with a gantry and twin welding arms; heals and repairs nearby units
    p = m.part('main')
    prefab_floor(p, 6, h=.4)
    p.cyl((0, .46, 0), 2.0, .08, cGN, seg=20)
    p.cyl((0, .5, 0), 1.7, .08, cDK, seg=20)
    for sx in (-1, 1):
        p.box((sx * 2.5, 2.2, 0), (.4, 3.6, .5), cST)
        p.box((sx * 2.5, 1.3, .3), (.42, .5, .05), cT)
    p.box((0, 4.0, 0), (5.4, .4, .6), cT, bev=.05)
    p.box((0, 3.75, 0), (1.0, .2, .4), cGN)
    s = m.part('spin', (0, 3.6, 0))
    for sx in (-1, 1):
        s.limb((sx * 1.2, 3.6, 0), (sx * 1.6, 2.2, .6), .12, .1, cHZ)
        s.cyl((sx * 1.6, 2.0, .6), .12, .4, cGN, seg=6)


# -------- Lattice structures
def lat_base(p, W, h=.5):
    p.cyl((0, h / 2, 0), W * .5, h, lSH, seg=6, r2=W * .44)
    p.cyl((0, h + .03, 0), W * .38, .06, lGD, seg=6)


@model('heart', LP)
def heart(m):
    p = m.part('main')
    lat_base(p, 8, .7)
    p.crystal((0, .5, 0), 1.4, 6.0, lT)
    p.crystal((0, .7, 0), .8, 5.2, lGL, sides=5)
    for k in range(7):
        a = k / 7 * math.tau
        rr = 2.1 + (k % 2) * .6
        p.crystal((math.sin(a) * rr, .4, math.cos(a) * rr), .5 + (k % 3) * .12, 2.4 + (k % 3) * .7, lT if k % 2 else lT2, r=(math.cos(a) * .35, 0, -math.sin(a) * .35))
    for k in range(4):
        a = k / 4 * math.tau + .4
        p.box((math.sin(a) * 3.3, .9, math.cos(a) * 3.3), (.9, .9, .5), lST, r=(0, a, 0))
    s = m.part('spin', (0, 3.6, 0))
    for k in range(3):
        a = k / 3 * math.tau
        s.crystal((math.sin(a) * 3.2, 3.2, math.cos(a) * 3.2), .3, 1.1, lCY)
    s.torus((0, 3.6, 0), 3.2, .05, lGD, seg=24, ring=4)


@model('spire', LP)
def spire(m):
    p = m.part('main')
    lat_base(p, 4)
    p.crystal((0, .4, 0), .7, 4.6, lT, sides=4)
    p.crystal((0, .5, 0), .38, 4.0, lGL, sides=4)
    for k in range(4):
        a = k / 4 * math.tau + .78
        p.crystal((math.sin(a) * .9, .3, math.cos(a) * .9), .3, 1.6, lST, r=(math.cos(a) * .3, 0, -math.sin(a) * .3), sides=4)


@model('siphon', LP)
def siphon(m):
    p = m.part('main')
    p.cyl((0, .3, 0), 1.95, .6, lSH, seg=6)
    p.torus((0, 1.5, 0), 1.3, .18, lGD, seg=18, ring=5, r=(0, 0, 0))
    p.cyl((0, .7, 0), 1.0, .2, lCY, seg=12)
    for k in range(3):
        a = k / 3 * math.tau
        p.crystal((math.sin(a) * 1.4, .3, math.cos(a) * 1.4), .3, 2.4, lT, r=(math.cos(a) * -.3, 0, math.sin(a) * .3))
    s = m.part('spin', (0, 2.2, 0))
    s.crystal((0, 1.6, 0), .4, 1.4, lCY)


@model('brood', LP)
def brood(m):
    p = m.part('main')
    lat_base(p, 6, .6)
    p.sph((0, .6, 0), (4.4, 3.4, 4.4), lSH, seg=8, ring=5)
    p.box((0, 1.3, 2.05), (1.8, 1.6, .4), lGL, taper=(.4, 1))
    for k in range(9):
        a = k / 9 * math.tau
        p.crystal((math.sin(a) * 1.8, 1.4, math.cos(a) * 1.8 - .2), .35, 1.8 + (k % 3) * .5, lT if k % 3 else lT2, r=(math.cos(a) * .5, 0, -math.sin(a) * .5))
    p.crystal((0, 2.0, -.3), .6, 2.6, lT)


@model('sanctum', LP)
def sanctum(m):
    p = m.part('main')
    lat_base(p, 6, .6)
    p.cyl((0, 1.0, 0), 2.2, .8, lST, seg=6, r2=1.9)
    for k in range(6):
        a = k / 6 * math.tau
        p.box((math.sin(a) * 2.3, 1.8, math.cos(a) * 2.3), (.4, 2.4, .4), lPL, r=(0, a, 0))
        p.crystal((math.sin(a) * 2.3, 3.0, math.cos(a) * 2.3), .25, .8, lT)
    p.torus((0, 3.0, 0), 2.3, .08, lGD, seg=24, ring=4)
    s = m.part('spin', (0, 3.6, 0))
    s.crystal((0, 2.4, 0), .7, 2.6, lGL, sides=4)
    s.torus((0, 3.6, 0), 1.3, .06, lCY, seg=18, ring=4, r=(.9, 0, 0))


@model('forge', LP)
def forge(m):
    p = m.part('main')
    lat_base(p, 6, .6)
    p.box((0, 1.6, 0), (3.6, 2.0, 2.8), lSH, taper=(.7, .7))
    p.sph((0, 3.0, .4), (1.8, 1.8, 1.8), lT, ico=1, jit=.08)
    p.sph((0, 3.0, .4), (1.2, 1.2, 1.2), lGL, ico=1)
    for s in (-1, 1):
        p.crystal((s * 1.9, .6, -1.2), .5, 3.4, lT2, r=(-.2, 0, -s * .3))
        p.crystal((s * 1.4, .6, 1.4), .3, 1.8, lST, r=(.2, 0, -s * .2))
    p.box((0, 1.6, 1.42), (1.6, .6, .05), lGL)


@model('aerie', LP)
def aerie(m):
    p = m.part('main')
    lat_base(p, 6, .5)
    for k in range(6):
        a = k / 6 * math.tau
        p.crystal((math.sin(a) * 2.2, .3, math.cos(a) * 2.2), .32, 4.4, lT if k % 2 else lST, r=(math.cos(a) * -.42, 0, math.sin(a) * .42), sides=5)
    p.sph((0, 1.1, 0), (2.6, .7, 2.6), lGL, seg=10, ring=5)
    p.torus((0, 3.6, 0), 1.2, .07, lGD, seg=18, ring=4)


@model('spine', LP)
def spine(m):
    p = m.part('main')
    lat_base(p, 4)
    p.crystal((0, .3, 0), .8, 2.8, lSH, sides=5)
    p.crystal((0, .5, 0), .4, 2.4, lGL, sides=5)
    t = m.part('turret', (0, 2.8, 0))
    t.sph((0, 2.8, 0), (1.3, .9, 1.3), lST, seg=8, ring=5)
    t.crystal((0, 2.9, .3), .16, 1.4, lT, r=(1.35, 0, 0))
    for s in (-1, 1):
        t.crystal((s * .4, 2.95, .2), .1, 1.0, lT2, r=(1.25, 0, -s * .3))
    t.sph((0, 2.85, .62), (.3, .3, .3), lGL, ico=1)


@model('mender', LP)
def mender(m):
    # Mending Obelisk: restores shields and health of nearby Lattice units
    p = m.part('main')
    lat_base(p, 6, .5)
    p.cyl((0, .7, 0), 1.6, .4, lST, seg=6, r2=1.4)
    p.crystal((0, .8, 0), .7, 4.0, lPL, sides=4)
    p.crystal((0, 1.0, 0), .4, 3.4, lCY, sides=4)
    for k in range(4):
        a = k / 4 * math.tau
        p.crystal((math.sin(a) * 2.2, .5, math.cos(a) * 2.2), .3, 1.5, lT, sides=4)
    s = m.part('spin', (0, 3.2, 0))
    s.torus((0, 3.2, 0), 1.5, .06, lCY, seg=20, ring=4)
    for k in range(3):
        a = k / 3 * math.tau
        s.crystal((math.sin(a) * 1.5, 2.95, math.cos(a) * 1.5), .16, .5, lGL)


# -------- Blight structures
def mound(p, W, h, col=hFL):
    p.sph((0, 0, 0), (W, h * 2, W), col, seg=10, ring=6, jit=.05)


def ribs(p, n, R, h, y=0, col=hBN, lean=.5):
    for k in range(n):
        a = k / n * math.tau
        x, z = math.sin(a) * R, math.cos(a) * R
        p.limb((x, y, z), (x * (1 - lean), y + h, z * (1 - lean)), .18, .04, col)


@model('maw', HP, smooth=True)
def maw(m):
    p = m.part('main')
    mound(p, 8, 2.4, hFL)
    p.sph((0, 1.2, -.4), (6.0, 3.6, 5.6), hT, seg=10, ring=6, jit=.06)
    p.sph((0, 2.4, -.6), (3.4, 2.6, 3.4), hSN, seg=8, ring=5, jit=.06)
    p.sph((0, 1.2, 2.4), (2.4, 1.6, 1.2), hMW, seg=8, ring=5)            # mouth
    for k in range(5):
        p.limb((-1.0 + k * .5, 1.9, 2.7), (-1.0 + k * .5, 1.3, 2.9), .12, .02, hBN)
    ribs(p, 8, 3.4, 3.6, .5, hBN, .55)
    for k in range(5):
        a = k / 5 * math.tau
        p.sph((math.sin(a) * 1.4, 3.4, math.cos(a) * 1.4 - .5), (.5, .5, .5), hBL, seg=6, ring=4)
    s = m.part('spin', (0, 4.0, -.5))
    s.sph((0, 4.1, -.5), (1.0, 1.2, 1.0), hEY, seg=8, ring=5)
    s.sph((0, 4.1, -.05), (.4, .6, .2), hMW, seg=6, ring=4)


@model('sac', HP, smooth=True)
def sac(m):
    p = m.part('main')
    mound(p, 4, .6, hFL)
    p.sph((0, 1.7, 0), (2.6, 3.0, 2.6), hSN, seg=10, ring=6, jit=.04)
    p.sph((0, 2.2, 0), (2.0, 2.0, 2.0), hBL, seg=8, ring=5)
    p.sph((0, 1.4, 0), (2.9, 1.2, 2.9), hT, seg=10, ring=5)
    ribs(p, 5, 1.5, 2.6, .3, hBN, .7)


@model('gland', HP, smooth=True)
def gland(m):
    p = m.part('main')
    mound(p, 4, .7, hFL)
    p.torus((0, .7, 0), 1.3, .4, hT, seg=12, ring=6)
    p.cyl((0, 1.6, 0), .6, 1.6, hSN, seg=8, r2=.3)
    p.sph((0, 2.5, 0), (.9, .9, .9), hBL, seg=8, ring=5)
    ribs(p, 4, 1.4, 2.0, .4, hBN, .6)


@model('den', HP, smooth=True)
def den(m):
    p = m.part('main')
    mound(p, 6, 1.0, hFL)
    p.sph((0, .8, -.3), (5.0, 3.0, 4.6), hT, seg=10, ring=6, jit=.05)
    p.sph((0, 1.0, 1.7), (2.2, 1.8, 1.2), hMW, seg=8, ring=5)
    ribs(p, 7, 2.6, 3.4, .4, hBN, .5)
    for k in range(3):
        p.sph((-1.2 + k * 1.2, 2.4, -1.0), (.6, .6, .6), hBL, seg=6, ring=4)


@model('pit', HP, smooth=True)
def pit(m):
    p = m.part('main')
    p.torus((0, .5, 0), 2.2, .7, hFL, seg=16, ring=6)
    p.cyl((0, .4, 0), 2.0, .2, hBL, seg=16)
    p.torus((0, .9, 0), 2.3, .3, hT, seg=16, ring=5)
    for k in range(6):
        a = k / 6 * math.tau
        p.limb((math.sin(a) * 2.5, .6, math.cos(a) * 2.5), (math.sin(a) * 1.2, 3.4, math.cos(a) * 1.2), .2, .04, hBN)
    s = m.part('spin', (0, 1.6, 0))
    s.sph((0, 1.6, 0), (1.0, 1.4, 1.0), hPU, seg=8, ring=5, jit=.08)
    s.sph((0, 1.9, .4), (.3, .3, .3), hEY, seg=6, ring=4)


@model('nest', HP, smooth=True)
def nest(m):
    p = m.part('main')
    mound(p, 6, 1.0, hFL)
    p.sph((-.4, 1.2, 0), (4.0, 3.4, 4.4), hT, seg=10, ring=6, jit=.05)
    p.sph((1.2, 2.4, -.6), (2.2, 2.4, 2.2), hBL, seg=8, ring=5, jit=.06)
    p.cyl((1.2, 3.8, -.6), .5, 1.2, hSN, seg=8, r2=.7)
    for k in range(4):
        p.limb((-2.4 + k * .4, .4, 2.0), (-1.6 + k * .4, 2.6, .8), .16, .04, hBN)


@model('roost', HP, smooth=True)
def roost(m):
    p = m.part('main')
    mound(p, 6, .8, hFL)
    p.limb((0, 0, 0), (0, 5.4, 0), 1.4, .4, hT, seg=8)
    p.limb((0, 5.4, 0), (.6, 6.6, .3), .4, .05, hSN, seg=6)
    for k in range(4):
        a = k / 4 * math.tau
        p.limb((math.sin(a) * 1.0, 2.0, math.cos(a) * 1.0), (math.sin(a) * 2.4, 3.8, math.cos(a) * 2.4), .16, .04, hBN)
        p.sph((math.sin(a) * 1.3, 3.0 + k * .4, math.cos(a) * 1.3), (.5, .7, .5), hBL, seg=6, ring=4)


@model('spore', HP, smooth=True)
def spore(m):
    p = m.part('main')
    mound(p, 4, .7, hFL)
    p.limb((0, 0, 0), (0, 2.6, 0), .9, .5, hSN, seg=8)
    ribs(p, 4, 1.2, 1.8, .2, hBN, .5)
    t = m.part('turret', (0, 2.7, 0))
    t.sph((0, 2.9, 0), (1.4, 1.2, 1.5), hT, seg=8, ring=5)
    t.cyl((0, 3.0, .7), .25, .6, hMW, axis='z', seg=8, r2=.38)
    t.sph((0, 3.0, 1.0), (.4, .4, .2), hBL, seg=6, ring=4)
    t.sph((0, 3.5, -.2), (.6, .6, .6), hBL, seg=6, ring=4)


@model('pool', HP, smooth=True)
def pool(m):
    # Mending Pool: a ring of flesh around glowing ichor that heals swarm units nearby
    p = m.part('main')
    p.torus((0, .4, 0), 2.3, .6, hFL, seg=18, ring=6)
    p.torus((0, .7, 0), 2.4, .25, hT, seg=18, ring=4)
    p.cyl((0, .4, 0), 2.0, .2, hBL, seg=18)
    for k in range(5):
        a = k / 5 * math.tau
        p.limb((math.sin(a) * 2.6, .5, math.cos(a) * 2.6), (math.sin(a) * 2.2, 2.4, math.cos(a) * 2.2), .18, .03, hBN)
    s = m.part('spin', (0, 1.0, 0))
    for k in range(3):
        a = k / 3 * math.tau
        s.sph((math.sin(a) * 1.0, 1.0, math.cos(a) * 1.0), (.35, .35, .35), hBL, seg=6, ring=4)


# -------- resource props
PROP_P = ['#3a7ec8', '*#8ff4ff', '#5a5460', '#2a2630', '*#5affc8', '#76707e']


@model('crystals', PROP_P)
def crystals(m):
    p = m.part('main')
    p.sph((0, .05, 0), (1.9, .5, 1.6), 2, seg=7, ring=4, jit=.1)
    spec = [(0, 0, .42, 1.9, 0, 0), (.45, .25, .3, 1.3, .25, -.4), (-.5, -.1, .32, 1.4, -.2, .45), (.1, -.5, .26, 1.0, -.5, 0), (-.2, .45, .24, .9, .45, .2)]
    for k, (x, z, rr, h, rx, rz) in enumerate(spec):
        p.crystal((x, 0, z), rr, h, 0, r=(rx, k * .7, rz))
        p.crystal((x, .05, z), rr * .55, h * .92, 1, r=(rx, k * .7 + .3, rz))


@model('vent', PROP_P)
def vent(m):
    p = m.part('main')
    p.sph((0, 0, 0), (4.0, 1.0, 4.0), 2, seg=10, ring=5, jit=.06)
    p.torus((0, .45, 0), 1.2, .35, 5, seg=12, ring=5)
    p.cyl((0, .48, 0), 1.0, .06, 4, seg=12)
    for k in range(5):
        a = k / 5 * math.tau
        p.sph((math.sin(a) * 1.8, .3, math.cos(a) * 1.8), (.8, .6, .7), 3 if k % 2 else 5, seg=6, ring=4, jit=.15)


UNIT_KEYS = ['rigger', 'trooper', 'warden', 'lancer', 'medic', 'bombard', 'ironclad', 'hawk',
             'mote', 'shardling', 'spiner', 'glint', 'carapace', 'weaver', 'lobber', 'glider',
             'drone', 'skitter', 'spitter', 'mauler', 'mortar', 'wing']
PROPS = ['crystals', 'vent']


def pack_part(ob, at):
    d = K.pack(ob)
    d['c'] = K.b64('B', list(ob['mats']))
    d['at'] = [round(v, 4) for v in at]
    return d


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    only = os.environ.get('RTS_ONLY')
    samples = int(os.environ.get('RTS_SAMPLES', '16'))
    kit = {'units': {}, 'blds': {}, 'props': {}}
    total = 0
    for key, (fn, pal, scale, air, smooth) in MODELS.items():
        if only and key not in only.split(','):
            continue
        m = Model(key, pal, scale, air, smooth)
        fn(m)
        parts = {}
        for name, p in m.parts.items():
            at = tuple(p.at)
            ob = p.finish()
            ob.hide_render = False
            K.bake_ao([ob], samples=samples)
            ob.hide_render = True
            total += len(ob.data.vertices)
            parts[name] = pack_part(ob, at)
        entry = {'pal': pal, 'parts': parts}
        if key in UNIT_KEYS:
            entry['scale'] = scale
            entry['air'] = 1 if air else 0
            kit['units'][key] = entry
        elif key in PROPS:
            kit['props'][key] = entry
        else:
            kit['blds'][key] = entry
        print(key, sum(len(bpy.data.objects[key + '_' + n].data.vertices) for n in m.parts), 'verts', flush=True)
    js = ('// Generated by tools/blender/rtskit.py in Blender ' + bpy.app.version_string + '. Do not edit by hand.\n'
          '// SHARDWAR units, structures and resource props for three factions as rigid parts with pivots (at), a per-model\n'
          '// palette (pal: \'#hex\' paint, \'T\'/\'T0.6\' team colour, \'*#hex\' glow), per-vertex palette slot (c) and Cycles-baked AO (a).\n'
          'export const RTSKIT=' + json.dumps(kit, separators=(',', ':')) + ';\n')
    out = os.path.join(K.ROOT, 'js', 'chars3d', 'rts.js')
    if only:
        out = os.environ.get('RTS_OUT', '/tmp/claude-0/s47/rts/rts_partial.js')
    with open(out, 'w') as f:
        f.write(js)
    print('rts.js', len(js) // 1024, 'KB', total, 'verts total')


if __name__ == '__main__':
    main()
