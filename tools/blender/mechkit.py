# Pixel Arcade mech kit, built in Blender (bpy 5.x):  python3 tools/blender/mechkit.py  -> js/chars3d/mechs.js
# Three original giant battle frames for Hardfall, each a set of rigid hard-surface parts that hinge at real joint pivots:
#   VESPER   light  - long lean legs with angled shin blades, a glass canopy over the cockpit, a twin-barrel arc carbine
#                     and a compact missile rack;
#   BULWARK  medium - boxy armoured cockpit, rotary chaingun arm, a four-cell rocket pod and a reactor block on the back;
#   MONOLITH heavy  - sloped bow armour, skirted hips, doubled leg pistons, a slag cannon with a muzzle brake, twin mortar
#                     boxes and exhaust stacks.
# Every chassis has: pelvis, thigh, shin, foot, torso (with sensor head), a cockpit hatch hinged at its top edge, shoulder,
# upper arm, gun forearm, fist forearm, spinning barrel cluster and a shoulder weapon pod. Two shared parts, a hydraulic
# cylinder and its rod, are stretched between lugs on the thigh and shin at run time so the legs read as piston-driven.
# Parts are built from chamfered boxes, tapered/sheared blocks and cylinders, each face tagged with a paint channel
# (0 armour/team colour, 1 dark frame, 2 bare steel, 3 glow, 4 hazard paint, 5 glass). Sharp edges are split for crisp
# hard-surface shading, then ambient occlusion is baked per part in Cycles into the vertex colours, like the other kits.
# Export axes: three.js (+y up). Built with the frame facing Blender +Y so it faces three.js -z (the game's forward).
# Units are metres at game scale; origins sit on the joint each part turns about. The JSON also carries each chassis'
# rig (joint offsets) so the game assembles the parts without hand-tuned numbers.
import bpy, bmesh, sys, os, math, json
from mathutils import Matrix, Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import charkit as K

ARMOR, DARK, STEEL, GLOW, HAZ, GLASS = range(6)
SPLIT = math.radians(34)


class Part:
    def __init__(self, name):
        self.name = name
        self.bm = bmesh.new()
        self.ml = self.bm.faces.layers.int.new('pm')

    def _tag(self, before, mat):
        for f in self.bm.faces:
            if f not in before:
                f[self.ml] = mat

    def _bevel(self, verts, bev, sharp_only=False):
        if bev <= 0:
            return
        es = {e for v in verts for e in v.link_edges}
        if sharp_only:
            es = {e for e in es if e.is_manifold and e.calc_face_angle(0) > .6}
        if es:
            bmesh.ops.bevel(self.bm, geom=list(es), offset=bev, offset_type='OFFSET', segments=1, profile=.5,
                            affect='EDGES', clamp_overlap=True)

    def box(self, c, s, mat=ARMOR, bev=.045, taper=(1, 1), shear=(0, 0), rot=(0, 0, 0), btaper=(1, 1)):
        """c centre, s (width x, depth y, height z); taper scales the top face, btaper the bottom face, shear moves the top"""
        before = set(self.bm.faces)
        r = bmesh.ops.create_cube(self.bm, size=1)
        vs = r['verts']
        for v in vs:
            x, y, z = v.co
            if z > 0:
                x, y = x * taper[0] + shear[0], y * taper[1] + shear[1]
            else:
                x, y = x * btaper[0], y * btaper[1]
            v.co = Vector((x * s[0], y * s[1], z * s[2]))
        M = Matrix.Translation(Vector(c)) @ Matrix.Rotation(rot[2], 4, 'Z') @ Matrix.Rotation(rot[1], 4, 'Y') @ Matrix.Rotation(rot[0], 4, 'X')
        for v in vs:
            v.co = M @ v.co
        self._bevel(vs, min(bev, min(s) * .3))
        self._tag(before, mat)

    def cyl(self, c, r, h, axis='z', mat=STEEL, seg=12, r2=None, bev=.02, rot=None):
        before = set(self.bm.faces)
        res = bmesh.ops.create_cone(self.bm, cap_ends=True, cap_tris=False, segments=seg, radius1=r,
                                    radius2=r if r2 is None else r2, depth=h)
        vs = res['verts']
        R = {'z': Matrix.Identity(4), 'x': Matrix.Rotation(math.pi / 2, 4, 'Y'), 'y': Matrix.Rotation(math.pi / 2, 4, 'X')}[axis]
        if rot:
            R = Matrix.Rotation(rot[2], 4, 'Z') @ Matrix.Rotation(rot[1], 4, 'Y') @ Matrix.Rotation(rot[0], 4, 'X') @ R
        M = Matrix.Translation(Vector(c)) @ R
        for v in vs:
            v.co = M @ v.co
        self._bevel(vs, min(bev, r * .3, h * .2), sharp_only=True)
        self._tag(before, mat)

    def slats(self, c, s, n, axis, mat=GLOW, gap=.5, back=DARK):
        """vent: a dark recess with n glowing / steel slats across it"""
        self.box(c, s, back, bev=.01)
        for i in range(n):
            t = (i + .5) / n - .5
            if axis == 'x':
                self.box((c[0] + t * s[0], c[1], c[2]), (s[0] / n * gap, s[1] * 1.15, s[2] * .86), mat, bev=0)
            else:
                self.box((c[0], c[1], c[2] + t * s[2]), (s[0] * .86, s[1] * 1.15, s[2] / n * gap), mat, bev=0)

    def bolts(self, pts, r=.035, mat=STEEL, axis='y'):
        for p in pts:
            self.cyl(p, r, .04, axis, mat, seg=6, bev=0)

    def finish(self):
        bm = self.bm
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        sharp = [e for e in bm.edges if e.is_manifold and e.calc_face_angle(0) > SPLIT or not e.is_manifold]
        bmesh.ops.split_edges(bm, edges=sharp)
        bmesh.ops.triangulate(bm, faces=bm.faces)
        bm.verts.index_update()
        mats = [0] * len(bm.verts)
        for f in bm.faces:
            for v in f.verts:
                mats[v.index] = f[self.ml]
        me = bpy.data.meshes.new(self.name)
        bm.to_mesh(me)
        bm.free()
        for p in me.polygons:
            p.use_smooth = True
        ob = bpy.data.objects.new(self.name, me)
        bpy.context.scene.collection.objects.link(ob)
        ob['mats'] = mats
        return ob


# ------------------------------------------------------------------ chassis specs
# All lengths in metres. hipY: hip joint height; hx: hip joint half-spread; th/sh: thigh/shin length; ft: ankle height;
# W: torso width, Dp: torso depth, Hh: cockpit height; shx/shy: shoulder joint; ua: upper-arm length; k: bulk factor.
SPEC = {
    'vesper': dict(hipY=3.45, hx=.7, th=1.62, sh=1.72, ft=.26, W=1.85, Dp=1.55, Hh=1.3, shx=1.22, shy=1.35, ua=1.0, k=.78,
                   eye=4.55, waist=.3),
    'bulwark': dict(hipY=3.3, hx=.92, th=1.5, sh=1.55, ft=.3, W=2.4, Dp=1.8, Hh=1.6, shx=1.55, shy=1.6, ua=1.15, k=1.0,
                    eye=4.75, waist=.35),
    'monolith': dict(hipY=3.05, hx=1.12, th=1.38, sh=1.38, ft=.34, W=3.0, Dp=2.2, Hh=1.75, shx=1.85, shy=1.55, ua=1.1, k=1.3,
                     eye=4.85, waist=.38),
}


def build_chassis(cid):
    S = SPEC[cid]; k = S['k']; L = cid == 'vesper'; H = cid == 'monolith'
    out = {}
    rig = {}

    # ---------------- pelvis (origin: hip axis centre) ----------------
    p = Part(cid + '_pelvis')
    p.box((0, 0, 0), (1.5 * k, 1.1 * k, .7 * k), DARK, bev=.06)
    p.box((0, .56 * k, -.02), (1.2 * k, .16, .62 * k), ARMOR, rot=(-.22, 0, 0), taper=(.85, 1))
    p.box((0, -.56 * k, .02), (1.3 * k, .14, .52 * k), ARMOR, rot=(.2, 0, 0))
    p.cyl((0, 0, 0), .3 * k, 2 * S['hx'] + .2, 'x', STEEL, seg=14)
    p.box((0, .64 * k, .05), (.5 * k, .05, .1), HAZ, bev=0, rot=(-.22, 0, 0))
    for sx in (1, -1):
        p.cyl((sx * (S['hx'] - .02), 0, 0), .42 * k, .3, 'x', DARK, seg=14)
        p.cyl((sx * (S['hx'] + .12), 0, 0), .2 * k, .06, 'x', STEEL, seg=10)
        if H:  # hip skirts
            p.box((sx * (S['hx'] + .3), .05, -.45), (.14, 1.2, .9), ARMOR, rot=(0, sx * .18, 0), taper=(1, .9))
            p.box((sx * (S['hx'] + .38), .05, -.15), (.03, .9, .08), HAZ, bev=0, rot=(0, sx * .18, 0))
    p.box((0, -.2, -.42 * k), (.8 * k, .6 * k, .25), STEEL, bev=.03)
    out['pelvis'] = p.finish()

    # ---------------- thigh (origin: hip joint, knee at z=-th). Built for the right leg; outward is +x ----------------
    th = S['th']; p = Part(cid + '_thigh')
    tw, td = .62 * k, .78 * k
    if L:
        p.box((0, .05, -th * .45), (tw * .9, td * .85, th * .95), ARMOR, taper=(1.1, 1.15), rot=(.08, 0, 0), bev=.05)
        p.box((tw * .5, .0, -th * .5), (.08, td * .6, th * .6), DARK, bev=.02)
        p.box((0, td * .48, -th * .4), (tw * .5, .06, th * .5), GLOW, bev=0)
    else:
        p.box((.02, 0, -th * .47), (tw, td, th * .97), ARMOR, taper=(1.05, 1.08), bev=.06)
        p.box((tw * .55, 0, -th * .47), (.12, td * .75, th * .72), DARK, bev=.03)
        p.box((0, td * .52, -th * .42), (tw * .75, .12, th * .66), ARMOR, rot=(-.05, 0, 0))
        p.box((tw * .62, -td * .2, -th * .45), (.02, .05, th * .4), GLOW, bev=0)
        p.bolts([(tw * .3, td * .59, -th * .2), (-tw * .3, td * .59, -th * .2), (tw * .3, td * .59, -th * .66), (-tw * .3, td * .59, -th * .66)], .03)
    p.cyl((0, 0, 0), .34 * k, tw * 1.05, 'x', DARK, seg=14)
    p.cyl((0, 0, -th), .36 * k, tw * 1.08, 'x', DARK, seg=14)
    p.cyl((tw * .56, 0, -th), .2 * k, .08, 'x', STEEL, seg=10)
    # piston lug(s) on the back of the thigh
    lugs = [(0, -td * .5 - .08, -th * .3)] if not H else [(tw * .28, -td * .5 - .08, -th * .3), (-tw * .28, -td * .5 - .08, -th * .3)]
    for lx, ly, lz in lugs:
        p.box((lx, ly + .04, lz), (.2, .2, .3), STEEL, bev=.03)
        p.cyl((lx, ly, lz), .08, .26, 'x', DARK, seg=8)
    out['thigh'] = p.finish()

    # ---------------- shin (origin: knee, ankle at z=-sh) ----------------
    sh = S['sh']; p = Part(cid + '_shin')
    sw, sd = .6 * k, .68 * k
    if L:  # lean blade shin with a forward-raked guard
        p.box((0, -.02, -sh * .5), (sw * .7, sd * .7, sh * .95), DARK, taper=(1.2, 1.3), bev=.04)
        p.box((0, sd * .42, -sh * .42), (sw * .85, .14, sh * .85), ARMOR, shear=(0, .1), taper=(1, 1), rot=(-.12, 0, 0))
        p.box((0, sd * .5, -sh * .2), (sw * .4, .05, sh * .3), HAZ, bev=0, rot=(-.12, 0, 0))
        p.box((sw * .4, 0, -sh * .55), (.04, sd * .5, sh * .5), GLOW, bev=0)
    else:
        p.box((0, -.03, -sh * .5), (sw, sd, sh * .94), ARMOR, taper=(1.08, 1.05), btaper=(.92, .9), bev=.06)
        p.box((0, sd * .52, .02), (sw * 1.02, .32, .62 * k), ARMOR, rot=(.3, 0, 0), taper=(.85, 1))
        p.box((0, sd * .53, -sh * .3), (sw * .74, .04, .17), HAZ, bev=0)
        p.box((sw * .52, 0, -sh * .5), (.06, sd * .6, sh * .55), DARK, bev=.02)
        p.cyl((sw * .2, -sd * .5, -sh * .55), .05, sh * .7, 'z', STEEL, seg=8)
    p.box((0, 0, -sh + .12), (sw * 1.12, sd * 1.15, .28), DARK, bev=.04)
    lugs = [(0, -sd * .5 - .08, -sh * .42)] if not H else [(sw * .28, -sd * .5 - .08, -sh * .42), (-sw * .28, -sd * .5 - .08, -sh * .42)]
    for lx, ly, lz in lugs:
        p.box((lx, ly + .05, lz), (.2, .2, .26), STEEL, bev=.03)
        p.cyl((lx, ly, lz), .08, .26, 'x', DARK, seg=8)
    out['shin'] = p.finish()
    pistons = [{'a': [lx, -th * .3, -(-td * .5 - .08)], 'b': [lx, -sh * .42, -(-sd * .5 - .08)]} for lx, _, _ in lugs]

    # ---------------- foot (origin: ankle) ----------------
    p = Part(cid + '_foot'); ft = S['ft']; fk = k * (1.15 if H else 1)
    p.cyl((0, 0, 0), .24 * k, .7 * k, 'x', DARK, seg=12)
    if L:  # three-toed talon foot
        for a in (-.42, 0, .42):
            p.box((math.sin(a) * .35, .3 + math.cos(a) * .3, -ft + .08), (.2, .9, .18), ARMOR, rot=(0, 0, -a), taper=(.7, .8))
            p.box((math.sin(a) * .62, .3 + math.cos(a) * .62, -ft + .04), (.12, .2, .12), DARK, rot=(0, 0, -a), bev=.02)
        p.box((0, -.4, -ft + .1), (.25, .5, .2), DARK, rot=(0, 0, 0), taper=(.6, .6))
    else:
        p.box((0, .12, -ft + .14), (1.0 * fk, 1.7 * fk, .28), DARK, bev=.05, taper=(.92, .95))
        p.box((0, .62 * fk, -ft + .3), (.8 * fk, .62 * fk, .22), ARMOR, taper=(.8, .7), bev=.05)
        p.box((0, -.72 * fk, -ft + .16), (.62 * fk, .4 * fk, .3), ARMOR, bev=.04)
        p.box((0, .98 * fk, -ft + .1), (.9 * fk, .12, .14), HAZ, bev=.02)
        p.box((0, .12, -ft + .02), (1.04 * fk, 1.74 * fk, .06), STEEL, bev=0)
    out['foot'] = p.finish()

    # ---------------- torso (origin: waist pivot on top of the pelvis) ----------------
    W, Dp, Hh = S['W'], S['Dp'], S['Hh']; p = Part(cid + '_torso')
    cz = .15 + Hh * .5
    p.cyl((0, 0, .12), .62 * k, .36, 'z', DARK, seg=16)
    p.cyl((0, 0, .32), .7 * k, .06, 'z', STEEL, seg=16)
    if L:
        p.box((0, -.05, cz), (W, Dp, Hh), ARMOR, taper=(.82, .85), btaper=(.8, .85), bev=.08)
        # bubble canopy: glass half-cylinder over the cockpit, framed
        p.cyl((0, Dp * .32, cz + Hh * .32), .6, W * .62, 'x', GLASS, seg=16, bev=.01)
        p.box((0, Dp * .32, cz + Hh * .32), (.08, 1.22, 1.22), DARK, bev=.02)
        for sx in (1, -1):
            p.box((sx * W * .43, -.2, cz + Hh * .5), (.1, Dp * .7, .5), DARK, rot=(.4, 0, 0))   # dorsal fins
            p.box((sx * W * .49, Dp * .1, cz), (.04, Dp * .5, .06), GLOW, bev=0)
        p.box((0, -Dp * .52, cz + .1), (W * .6, .3, Hh * .6), DARK, bev=.04)
        p.slats((0, -Dp * .52 - .16, cz + .1), (W * .5, .04, Hh * .45), 4, 'z')
        hatch_at = (0, Dp * .47, cz + Hh * .12)
        head = (0, Dp * .1, cz + Hh * .55 + .2)
        p.box(head, (.5, .55, .3), DARK, bev=.04, taper=(.8, .8))
        p.box((0, Dp * .1 + .28, cz + Hh * .55 + .2), (.36, .02, .06), GLOW, bev=0)
        p.cyl((W * .28, -.3, cz + Hh * .5 + .55), .02, 1.0, 'z', STEEL, seg=5, bev=0)
    elif H:
        # sloped bow armour, a broad slab body, exhaust stacks
        p.box((0, 0, cz), (W, Dp, Hh), ARMOR, btaper=(.86, .9), bev=.09)
        p.box((0, Dp * .5, cz - .05), (W * .82, .4, Hh * .9), ARMOR, shear=(0, -.3), taper=(.9, 1), bev=.07)
        p.box((0, -.05, cz + Hh * .62), (W * 1.08, Dp * .95, .5), ARMOR, taper=(.92, .9), bev=.07)
        p.box((0, Dp * .72, cz - Hh * .3), (W * .5, .06, .14), HAZ, bev=0)
        for sx in (1, -1):
            p.cyl((sx * W * .28, -Dp * .55, cz + Hh * .7), .2, 1.4, 'z', STEEL, seg=12)
            p.cyl((sx * W * .28, -Dp * .55, cz + Hh * .7 + .72), .23, .1, 'z', DARK, seg=12)
            p.box((sx * W * .51, Dp * .1, cz), (.04, Dp * .5, .08), GLOW, bev=0)
            p.box((sx * W * .48, -Dp * .15, cz - Hh * .2), (.1, Dp * .5, Hh * .4), DARK, bev=.03)
        p.slats((0, -Dp * .51, cz), (W * .42, .06, Hh * .5), 5, 'x')
        hatch_at = (0, Dp * .66, cz + Hh * .3)
        head = (0, Dp * .2, cz + Hh * .62 + .4)
        p.box(head, (.9, .6, .34), DARK, bev=.05, taper=(.85, .85))
        p.box((0, Dp * .2 + .31, cz + Hh * .62 + .4), (.7, .02, .08), GLOW, bev=0)
    else:
        p.box((0, 0, cz), (W, Dp, Hh), ARMOR, taper=(1.02, 1), btaper=(.9, .92), bev=.08)
        p.box((0, .1, cz + Hh * .56), (W * 1.12, Dp * .95, .55), ARMOR, taper=(.95, .92), bev=.07)
        p.box((0, Dp * .515, cz), (W * .62, .08, Hh * .78), DARK, bev=.02)
        p.box((0, -Dp * .53, cz + .2), (W * .7, .5, Hh * .85), DARK, bev=.05)
        p.slats((0, -Dp * .53 - .26, cz + .2), (W * .56, .04, Hh * .6), 4, 'x')
        for sx in (1, -1):
            p.box((sx * W * .505, Dp * .2, cz + .15), (.02, .08, .5), GLOW, bev=0)
            p.box((sx * W * .38, Dp * .53, cz + Hh * .56), (.5, .02, .14), HAZ, bev=0)
        hatch_at = (0, Dp * .56, cz + Hh * .42)
        head = (0, .25, cz + Hh * .56 + .45)
        p.box(head, (.8, .7, .42), DARK, bev=.05)
        p.box((0, .61, cz + Hh * .56 + .47), (.6, .02, .07), GLOW, bev=0)
        p.cyl((.55, -.2, cz + Hh * .56 + .6), .03, .7, 'z', STEEL, seg=6, bev=0)
        p.cyl((-.6, -.3, cz + Hh * .56 + .5), .02, .5, 'z', STEEL, seg=6, bev=0)
    out['torso'] = p.finish()

    # ---------------- hatch (origin: hinge on its top edge, hangs down) ----------------
    p = Part(cid + '_hatch')
    hw, hh = (W * .5, Hh * .7) if L else (W * .54, Hh * .78) if not H else (W * .46, Hh * .72)
    p.box((0, .05, -hh * .5), (hw, .16, hh), ARMOR, bev=.04)
    p.box((0, .14, -hh * .28), (hw * .74, .04, .18 if not L else .3), GLASS, bev=.01)
    p.box((0, .14, -hh * .78), (hw * .7, .04, .1), DARK, bev=0)
    p.cyl((0, 0, 0), .07, hw * .9, 'x', STEEL, seg=8)
    p.box((hw * .36, .14, -hh * .55), (.1, .03, .1), HAZ, bev=0)
    out['hatch'] = p.finish()

    # ---------------- shoulder (origin: shoulder joint, right side) ----------------
    p = Part(cid + '_shoulder')
    if L:
        p.box((.1, 0, .1), (.7, .85, .55), ARMOR, taper=(.8, .85), bev=.05)
        p.box((.42, .1, .1), (.03, .3, .06), GLOW, bev=0)
    elif H:
        p.box((.2, 0, .2), (1.3, 1.4, .95), ARMOR, taper=(.85, .9), bev=.08)
        p.box((.2, .72, .15), (1.0, .06, .5), DARK, bev=.02)
        p.box((.86, 0, .2), (.04, .9, .14), HAZ, bev=0)
    else:
        p.box((.12, 0, .15), (1.0, 1.15, .75), ARMOR, taper=(.9, .9), bev=.06)
        p.box((.12, 0, -.25), (.8, .9, .3), DARK, bev=.03)
        p.box((.63, -.3, .15), (.02, .3, .3), GLOW, bev=0)
    p.cyl((0, 0, 0), .3 * k, .5, 'x', DARK, seg=12)
    out['shoulder'] = p.finish()

    # ---------------- upper arm (origin under the shoulder; elbow at z=-ua) ----------------
    ua = S['ua']; p = Part(cid + '_upper')
    p.box((0, 0, -ua * .48), (.5 * k, .55 * k, ua * .95), DARK, bev=.04)
    p.box((.04, .02, -ua * .42), (.56 * k, .5 * k, ua * .6), ARMOR, bev=.05)
    p.cyl((0, 0, -ua), .3 * k, .55 * k, 'x', DARK, seg=12)
    p.cyl((0, -.3 * k, -ua * .5), .05, ua * .6, 'z', STEEL, seg=6)
    out['upper'] = p.finish()

    # ---------------- gun forearm (origin: elbow). Gun housing points forward (+y) ----------------
    p = Part(cid + '_gun')
    if L:  # arc carbine: slim twin-rail body
        p.box((0, .25, -.2), (.42, 1.1, .42), ARMOR, bev=.04)
        p.box((0, .3, -.48), (.3, .6, .2), DARK, bev=.02)
        p.box((.22, .2, -.15), (.02, .7, .06), GLOW, bev=0)
        p.box((0, .85, -.2), (.34, .3, .34), DARK, bev=.03)
        muz, bar = (0, .95, -.2), .55
    elif H:  # slag cannon breech
        p.box((0, .2, -.22), (.95, 1.6, .9), ARMOR, bev=.07, taper=(.9, 1))
        p.box((0, .1, -.72), (.6, 1.0, .25), DARK, bev=.03)
        p.cyl((0, 1.1, -.22), .36, .4, 'y', DARK, seg=16)
        p.box((.49, .1, -.1), (.02, 1.0, .08), GLOW, bev=0)
        p.box((-.49, .4, -.1), (.02, .6, .14), HAZ, bev=0)
        muz, bar = (0, 1.3, -.22), 1.5
    else:  # chaingun housing (as the original BULWARK arm)
        p.box((0, -.15 + .3, -.15), (.7, 1.2, .7), ARMOR, bev=.06)
        p.box((0, .1, -.6), (.5, .7, .3), DARK, bev=.03)
        p.cyl((0, 1.05, -.15), .3, .6, 'y', DARK, seg=14)
        p.box((.36, .3, -.05), (.02, .8, .12), GLOW, bev=0)
        muz, bar = (0, 1.35, -.15), 1.3
    p.cyl((0, 0, 0), .28 * k, .5 * k, 'x', DARK, seg=12)
    out['gun'] = p.finish()

    # ---------------- barrel cluster (origin on the spin axis at the housing mouth, points +y) ----------------
    p = Part(cid + '_barrels')
    if L:
        for sx in (1, -1):
            p.cyl((sx * .08, bar * .5, 0), .05, bar, 'y', STEEL, seg=8, bev=.01)
            p.box((sx * .08, bar * .5, .07), (.03, bar * .8, .03), GLOW, bev=0)
        p.box((0, bar * .95, 0), (.32, .12, .14), DARK, bev=.02)
    elif H:
        p.cyl((0, bar * .5, 0), .2, bar, 'y', STEEL, seg=14)
        p.cyl((0, bar * .25, 0), .26, .3, 'y', DARK, seg=14)
        p.box((0, bar + .05, 0), (.62, .34, .34), DARK, bev=.04)          # muzzle brake
        p.box((0, bar + .05, 0), (.66, .1, .2), STEEL, bev=.01)
    else:
        for i in range(6):
            a = i / 6 * math.pi * 2
            p.cyl((math.cos(a) * .15, bar * .5, math.sin(a) * .15), .055, bar, 'y', STEEL, seg=8, bev=.01)
        for y in (.15, bar - .1):
            p.cyl((0, y, 0), .24, .12, 'y', DARK, seg=14)
    out['barrels'] = p.finish()

    # ---------------- fist forearm (left arm; origin elbow) ----------------
    p = Part(cid + '_fist')
    fk = k * (1.15 if H else 1)
    p.box((0, 0, -.5), (.6 * fk, .62 * fk, 1.0), ARMOR, taper=(1.1, 1.1), bev=.05)
    p.box((.32 * fk, 0, -.5), (.04, .4, .6), DARK, bev=0)
    p.box((0, .05, -1.12), (.58 * fk, .62 * fk, .42), DARK, bev=.05)
    for i in range(4):
        p.box(((-.2 + i * .135) * fk, .32 * fk, -1.12), (.11 * fk, .1, .36), STEEL, bev=.02)
    p.box((-.3 * fk, .25, -1.0), (.1, .2, .3), STEEL, bev=.02)
    p.cyl((0, 0, 0), .26 * k, .5 * k, 'x', DARK, seg=12)
    p.box((.32 * fk, .2, -.3), (.02, .1, .3), GLOW, bev=0)
    out['fist'] = p.finish()

    # ---------------- shoulder pod (origin: mount on the left shoulder, fires +y) ----------------
    p = Part(cid + '_pod')
    if L:  # compact 2x3 missile rack
        p.box((0, 0, 0), (.6, .85, .42), ARMOR, bev=.04, taper=(.9, 1))
        p.box((0, .43, 0), (.52, .04, .34), DARK, bev=0)
        for i in range(6):
            p.cyl((-.16 + (i % 3) * .16, .44, -.08 + (i // 3) * .16), .05, .04, 'y', GLOW, seg=8, bev=0)
        mz = [0, .5, 0]
    elif H:  # twin mortar box
        p.box((0, 0, .1), (1.1, 1.2, .8), ARMOR, bev=.07, taper=(.9, .9))
        p.box((0, .05, .52), (.9, .9, .06), DARK, bev=.02)
        for i in range(4):
            p.cyl((-.22 + (i % 2) * .44, -.2 + (i // 2) * .44, .55), .12, .1, 'z', GLOW, seg=10, bev=0)
        p.box((.56, 0, .1), (.03, .8, .1), HAZ, bev=0)
        mz = [0, .1, .65]
    else:
        p.box((0, 0, 0), (.9, 1.15, .55), ARMOR, bev=.05)
        p.box((0, .58, 0), (.8, .05, .45), DARK, bev=0)
        for i in range(4):
            p.cyl((-.2 + (i % 2) * .4, .6, -.1 + (i // 2) * .2), .07, .04, 'y', GLOW, seg=8, bev=0)
        p.box((.46, -.2, 0), (.02, .5, .1), HAZ, bev=0)
        mz = [0, .7, 0]
    out['pod'] = p.finish()

    # rig in three.js axes (x, z, -y)
    T = lambda v: [round(v[0], 4), round(v[2], 4), round(-v[1], 4)]
    rig = dict(hipY=S['hipY'], hipX=S['hx'], thigh=th, shin=sh, ankle=S['ft'], waist=S['waist'], eye=S['eye'],
               shoulder=[S['shx'], S['shy'], 0], upper=[.12 if not L else .1, -.35, 0], ua=ua,
               hatch=T(hatch_at), head=T(head), gun=[0, 0, 0], barrels=T(muz), pod=T((-.1 if not H else .05, 0, .75 if not L else .6)),
               podMuzzle=T(mz), muzzle=[0, 0, -(bar + (.25 if H else .05))], pistons=pistons, cz=cz)
    return out, rig


def shared_parts():
    out = {}
    p = Part('piston_cyl')   # housing, along -z from its mount (unit length .6)
    p.cyl((0, 0, -.3), .085, .6, 'z', STEEL, seg=10)
    p.cyl((0, 0, -.6), .1, .07, 'z', DARK, seg=10)
    p.cyl((0, 0, -.02), .1, .08, 'z', DARK, seg=10)
    p.box((0, .09, -.3), (.03, .02, .4), HAZ, bev=0)
    out['pcyl'] = p.finish()
    p = Part('piston_rod')   # chrome rod, along -z (unit length .6)
    p.cyl((0, 0, -.3), .045, .6, 'z', STEEL, seg=8, bev=.005)
    p.cyl((0, 0, -.02), .07, .07, 'z', DARK, seg=8)
    out['prod'] = p.finish()
    return out


def pack_part(ob):
    P, Nn, ao, I = K.tri_data(ob)
    d = K.pack(ob)
    mats = list(ob['mats'])
    d['c'] = K.b64('B', mats)
    return d


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    chassis, obs = {}, []
    for cid in SPEC:
        parts, rig = build_chassis(cid)
        chassis[cid] = {'rig': rig, 'parts': parts}
        obs += list(parts.values())
    shared = shared_parts(); obs += list(shared.values())
    for ob in obs:
        ob.hide_render = True
    tv = 0
    for ob in obs:
        ob.hide_render = False
        K.bake_ao([ob], samples=int(os.environ.get('MECH_SAMPLES', '24')))
        ob.hide_render = True
        tv += len(ob.data.vertices)
        print(ob.name, len(ob.data.vertices), 'verts', flush=True)
    kit = {'chassis': {}, 'shared': {k: pack_part(o) for k, o in shared.items()}}
    for cid, c in chassis.items():
        kit['chassis'][cid] = {'rig': c['rig'], 'parts': {k: pack_part(o) for k, o in c['parts'].items()}}
    js = ('// Generated by tools/blender/mechkit.py in Blender ' + bpy.app.version_string + '. Do not edit by hand.\n'
          '// Three battle-frame chassis (VESPER light, BULWARK medium, MONOLITH heavy) as rigid hard-surface parts with joint pivots,\n'
          '// per-vertex paint channel (c: 0 armour 1 dark 2 steel 3 glow 4 hazard 5 glass) and Cycles-baked ambient occlusion (a).\n'
          'export const MECHS=' + json.dumps(kit, separators=(',', ':')) + ';\n')
    with open(os.path.join(K.ROOT, 'js', 'chars3d', 'mechs.js'), 'w') as f:
        f.write(js)
    print('mechs.js', len(js) // 1024, 'KB', tv, 'verts total')
    out = os.environ.get('MECH_BLEND')
    if out:
        bpy.ops.wm.save_as_mainfile(filepath=out)


if __name__ == '__main__':
    main()
