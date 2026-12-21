# Pixel Arcade sea kit, built in Blender (bpy 5.x):  python3 tools/blender/seakit.py  -> js/chars3d/sea.js
# Sea creatures for ABYSS DIVER (abyss/): a reef shark, a manta ray, a sea turtle, an octopus and an anglerfish.
# Each animal is split into rigid parts with the pivot at the joint (head at the gills, tail segments at each bend of the
# spine, jaws at the hinge, wings and flippers at the shoulder, each octopus arm in three segments), so the game can run a
# travelling body wave down the spine, flap wings, row flippers and curl arms.
# Round parts are grown from skeletons by Blender's Skin modifier (per-vertex radii), smoothed by a Subdivision Surface and
# roughened by a Displace modifier. Fins, wings and flippers are flat outlines, subdivided, bent and given a tapered
# thickness by a Solidify modifier driven by a vertex group. Ambient occlusion is baked in Cycles into vertex colours and a
# second channel 'm' marks the secondary colour (white belly, plastron, suckers, teeth, the angler's lure).
# Blender axes while modelling: the animal faces +X, up is +Z, its left side is +Y. Side parts (wings, flippers) are
# modelled for the left side only; the game mirrors them. Exported in three.js axes (x, z, -y): faces +x, up +y.
import bpy, bmesh, sys, os, math, json
from mathutils import Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import charkit as K

MASK = {}

def smooth(a, b, x):
    t = max(0, min(1, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)

def link(name, me):
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob

def apply_all(ob):
    bpy.context.view_layer.objects.active = ob
    for m in list(ob.modifiers):
        bpy.ops.object.modifier_apply(modifier=m.name)

def tri_count(ob):
    return sum(len(f.vertices) - 2 for f in ob.data.polygons)

def decimate(ob, tris, sym=True):
    n = tri_count(ob)
    if n <= tris: return
    m = ob.modifiers.new('dec', 'DECIMATE'); m.ratio = tris / n
    m.use_symmetry = sym; m.symmetry_axis = 'Y'
    apply_all(ob)

def skin(name, chains, disp=0.0, disp_size=.2, sub=3):
    """chains: list of (points, radii, attach) where radii are (width, height) for chains running along x and
    attach is the index of an existing vertex the chain's first point joins to (or None)."""
    V, E, R = [], [], []
    for pts, rad, at in chains:
        s = len(V)
        V += [Vector(p) for p in pts]
        E += [(s + i, s + i + 1) for i in range(len(pts) - 1)]
        R += [tuple(r) if isinstance(r, (tuple, list)) else (r, r) for r in rad]
        if at is not None: E.append((at, s))
    me = bpy.data.meshes.new(name); me.from_pydata(V, E, [])
    ob = link(name, me)
    sk = ob.modifiers.new('skin', 'SKIN'); sk.use_smooth_shade = True
    for i, r in enumerate(R):
        sv = me.skin_vertices[0].data[i]; sv.radius = r; sv.use_root = (i == 0)
    ss = ob.modifiers.new('sub', 'SUBSURF'); ss.levels = sub; ss.render_levels = sub
    if disp:
        tex = bpy.data.textures.new(name + '_n', 'CLOUDS'); tex.noise_scale = disp_size; tex.noise_depth = 2
        d = ob.modifiers.new('disp', 'DISPLACE'); d.texture = tex; d.strength = disp; d.mid_level = .5
    apply_all(ob)
    return ob

def cone(name, p, d, r, l):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=6, radius1=r, radius2=r * .08, depth=l)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    ob = link(name, me)
    d = Vector(d).normalized()
    ob.rotation_mode = 'QUATERNION'; ob.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(d)
    ob.location = Vector(p) + d * l * .5
    bpy.context.view_layer.update()
    me.transform(ob.matrix_world); ob.matrix_world.identity()
    return ob

def ball(name, p, r):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=12, v_segments=8, radius=r)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for v in me.vertices: v.co += Vector(p)
    for f in me.polygons: f.use_smooth = True
    return link(name, me)

def flat(name, outline, thick=.03, cuts=3, bend=None, taper=None):
    """a fin or flipper: a flat outline polygon (any plane), subdivided, optionally bent by bend(co) -> offset Vector,
    then given thickness by Solidify, scaled per vertex by taper(co) (0..1)."""
    me = bpy.data.meshes.new(name)
    me.from_pydata([Vector(v) for v in outline], [], [list(range(len(outline)))])
    ob = link(name, me)
    bm = bmesh.new(); bm.from_mesh(me)
    bmesh.ops.triangulate(bm, faces=bm.faces[:], quad_method='BEAUTY', ngon_method='BEAUTY')
    bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=cuts, use_grid_fill=True)
    if bend:
        for v in bm.verts: v.co += bend(v.co.copy())
    for f in bm.faces: f.smooth = True
    bm.to_mesh(me); bm.free()
    so = ob.modifiers.new('solid', 'SOLIDIFY'); so.thickness = thick; so.offset = 0
    if taper:
        vg = ob.vertex_groups.new(name='th')
        for v in me.vertices: vg.add([v.index], max(.02, min(1, taper(v.co))), 'REPLACE')
        so.vertex_group = 'th'; so.thickness_vertex_group = .12
    apply_all(ob)
    return ob

def join(a, *others):
    for b in others: K.join(a, b)
    return a

def finish(ob, mask, tris, sym=True):
    decimate(ob, tris, sym)
    MASK[ob.name] = mask
    return ob

# ---------------------------------------------------------------- reef shark (about 3.1 units nose to tail tip)
# parts: sharkBody (pivot mid-body), sharkHead (pivot at the gills, +x of the body), sharkJaw (hinge under the head),
# sharkTail (pivot at the back of the body), sharkFluke (pivot at the tail stock), sharkFin (left pectoral, at the shoulder)
def shark():
    belly = lambda p, k=0: smooth(-.02 + k, -.16 + k, p.z)
    b = skin('sharkBody', [([(.42, 0, .02), (.15, 0, .02), (-.15, 0, .01), (-.45, 0, 0), (-.62, 0, 0)],
                            [(.30, .34), (.33, .37), (.31, .34), (.24, .25), (.19, .2)], None)], disp=.006, disp_size=.05)
    dors = flat('sharkDorsal', [(.12, 0, .22), (-.05, 0, .62), (-.22, 0, .78), (-.24, 0, .7), (-.32, 0, .28), (-.22, 0, .2)],
                thick=.07, bend=lambda c: Vector((-.06 * max(0, c.z - .3) ** 2, 0, 0)), taper=lambda c: 1 - smooth(.25, .75, c.z) * .8)
    b = finish(join(b, dors), lambda p: belly(p), 1500)
    h = skin('sharkHead', [([(-.12, 0, .02), (.12, 0, .01), (.36, 0, -.01), (.58, 0, -.04), (.74, 0, -.07), (.82, 0, -.08)],
                            [(.31, .35), (.29, .31), (.25, .25), (.19, .17), (.12, .1), (.05, .05)], None)], disp=.004, disp_size=.05)
    gills = []
    for i in range(4):
        for s in (1, -1):
            gills.append(skin('gill', [([(-.02 - i * .07, s * .28, .1), (-.04 - i * .07, s * .27, -.12)], [(.012, .012), (.012, .012)], None)], sub=1))
    eyes = [ball('eye', (.42, s * .17, .08), .035) for s in (1, -1)]
    upper = [cone('t', (.5 + .05 * (i // 2) - .0 * i, s * (.14 - i * .012), -.12 + i * .008), (0, 0, -1), .016, .06) for i in range(6) for s in (1, -1)]
    h = finish(join(h, *gills, *eyes, *upper), lambda p: max(belly(p, .03), 1.0 if p.z < -.12 and p.x > .44 else 0) * (0 if abs(p.y) > .26 and p.x < .05 else 1), 1100)
    j = skin('sharkJaw', [([(0, 0, 0), (.16, 0, -.03), (.3, 0, -.02)], [(.17, .05), (.13, .045), (.06, .03)], None)])
    jt = [cone('t', (.06 + i * .045, s * (.12 - i * .02), .02), (.1, 0, 1), .014, .05) for i in range(5) for s in (1, -1)]
    j = finish(join(j, *jt), lambda p: 1.0, 300)
    t = skin('sharkTail', [([(.05, 0, 0), (-.25, 0, .01), (-.55, 0, .03), (-.78, 0, .04)], [(.2, .21), (.15, .16), (.09, .1), (.055, .06)], None)])
    d2 = flat('sharkDorsal2', [(-.36, 0, .1), (-.44, 0, .26), (-.5, 0, .24), (-.52, 0, .08)], thick=.04)
    an = flat('sharkAnal', [(-.3, 0, -.08), (-.4, 0, -.24), (-.46, 0, -.22), (-.48, 0, -.06)], thick=.04)
    t = finish(join(t, d2, an), lambda p: belly(p) * .9, 700)
    fl = flat('sharkFluke', [(.04, 0, .06), (-.3, 0, .52), (-.5, 0, .76), (-.56, 0, .72), (-.36, 0, .22), (-.3, 0, .02), (-.42, 0, -.34),
                             (-.36, 0, -.38), (-.12, 0, -.14), (.04, 0, -.05)], thick=.06,
              bend=lambda c: Vector((0, .04 * math.sin(c.z * 3), 0)), taper=lambda c: 1 - smooth(.1, .5, -c.x) * .8)
    fl = finish(fl, lambda p: 0.0, 500, sym=False)
    pf = flat('sharkFin', [(.12, 0, 0), (-.18, .5, -.12), (-.4, .78, -.22), (-.42, .7, -.22), (-.3, .3, -.06), (-.14, 0, 0)], thick=.06,
              taper=lambda c: 1 - smooth(.05, .7, c.y) * .8)
    pf = finish(pf, lambda p: smooth(.0, -.08, p.z) * .6, 400, sym=False)
    return [b, h, j, t, fl, pf]

# ---------------------------------------------------------------- manta ray (about 4.4 units wingtip to wingtip)
# parts: mantaBody (pivot at the centre), mantaWing (left wing, pivot at the wing root, mirrored for the right), mantaTail
def manta():
    b = skin('mantaBody', [([(-.7, 0, 0), (-.35, 0, .02), (.05, 0, .03), (.45, 0, .02), (.72, 0, -.01)],
                            [(.2, .1), (.36, .15), (.42, .17), (.38, .14), (.28, .08)], None),
                           ([(.68, .26, -.02), (.9, .3, -.06), (1.0, .28, -.12)], [(.05, .09), (.04, .07), (.02, .03)], 4),
                           ([(.68, -.26, -.02), (.9, -.3, -.06), (1.0, -.28, -.12)], [(.05, .09), (.04, .07), (.02, .03)], 4)],
             disp=.004, disp_size=.08)
    eyes = [ball('eye', (.62, s * .3, .05), .03) for s in (1, -1)]
    gills = [skin('g', [([(.25 - i * .08, s * .2, -.12), (.25 - i * .08, s * .32, -.11)], [(.012, .012)] * 2, None)], sub=1) for i in range(5) for s in (1, -1)]
    b = finish(join(b, *eyes, *gills), lambda p: smooth(.0, -.1, p.z), 1200)
    out = [(.62, 0, 0), (.5, .5, .02), (.24, 1.1, .06), (-.08, 1.62, .12), (-.28, 2.0, .16), (-.4, 1.96, .15),
           (-.36, 1.45, .08), (-.4, .95, .03), (-.52, .45, 0), (-.62, 0, 0)]
    w = flat('mantaWing', out, thick=.26, cuts=4, bend=lambda c: Vector((0, 0, .05 * math.sin(c.x * 4) * smooth(.2, 1.4, c.y))),
             taper=lambda c: (1 - smooth(0, 1.8, c.y)) ** 1.4 * (1 - .6 * smooth(.1, .5, abs(c.x + .05))))
    w = finish(w, lambda p: max(smooth(.0, -.04, p.z), .8 * smooth(.3, .45, p.y) * smooth(.95, .7, p.y) * smooth(-.05, .12, p.x) * smooth(.5, .3, p.x) * smooth(.0, .03, p.z)), 900, sym=False)
    t = skin('mantaTail', [([(0, 0, 0), (-.6, 0, .02), (-1.2, 0, .04), (-1.7, 0, .05)], [(.06, .05), (.035, .03), (.018, .016), (.006, .006)], None)], sub=2)
    t = finish(t, lambda p: 0.0, 200)
    return [b, w, t]

# ---------------------------------------------------------------- sea turtle (about 1.5 units long)
# parts: turtleShell (pivot at the centre), turtleHead (pivot at the neck), turtleFlipper (left front, at the shoulder),
# turtleRear (left rear flipper, at the hip)
def turtle():
    s = skin('turtleShell', [([(-.6, 0, .02), (-.35, 0, .05), (0, 0, .06), (.35, 0, .05), (.58, 0, .02)],
                              [(.3, .16), (.48, .26), (.54, .3), (.46, .26), (.26, .14)], None)], disp=.012, disp_size=.07)
    for v in s.data.vertices:
        if v.co.z < 0: v.co.z *= .38
        else: v.co.z *= 1.02
        if abs(v.co.y) > .4 and v.co.z > -.02: v.co.z -= (abs(v.co.y) - .4) * .25   # flared rim
    body = skin('turtleSoft', [([(-.5, 0, -.04), (0, 0, -.03), (.52, 0, -.02)], [(.32, .1), (.44, .12), (.3, .1)], None)], sub=2)
    seam = lambda p: 1.0 if (abs(math.sin(p.x * 7.5 + .4)) < .12 or abs(math.sin(p.y * 7.0)) < .1) and p.z > .02 else 0.0
    s = finish(join(s, body), lambda p: max(smooth(-.0, -.05, p.z), seam(p) * .45), 1500)
    h = skin('turtleHead', [([(0, 0, 0), (.16, 0, .02), (.3, 0, .02), (.4, 0, -.01), (.45, 0, -.03)],
                             [(.09, .08), (.1, .09), (.1, .09), (.075, .065), (.03, .03)], None)], disp=.004, disp_size=.03)
    eyes = [ball('eye', (.31, s_ * .085, .045), .022) for s_ in (1, -1)]
    h = finish(join(h, *eyes), lambda p: max(smooth(-.0, -.05, p.z) * .9, .35 if (math.sin(p.x * 40) * math.sin(p.y * 40) > .4 and p.z > 0) else 0), 600)
    ff = flat('turtleFlipper', [(.1, 0, 0), (.08, .2, .0), (-.02, .45, -.02), (-.18, .7, -.05), (-.28, .78, -.06), (-.26, .6, -.04),
                                (-.14, .3, -.02), (-.1, .05, 0), (0, -.02, 0)], thick=.09, cuts=3,
              bend=lambda c: Vector((0, 0, -.06 * c.y * c.y)), taper=lambda c: 1 - smooth(.0, .75, c.y) * .75)
    ff = finish(ff, lambda p: .35 if math.sin(p.x * 30) * math.sin(p.y * 30) > .5 else 0, 420, sym=False)
    rf = flat('turtleRear', [(.05, 0, 0), (0, .14, 0), (-.14, .26, -.01), (-.24, .24, -.01), (-.2, .1, 0), (-.1, 0, 0)], thick=.07, cuts=2,
              taper=lambda c: 1 - smooth(.0, .26, c.y) * .7)
    rf = finish(rf, lambda p: 0.0, 200, sym=False)
    return [s, h, ff, rf]

# ---------------------------------------------------------------- octopus (mantle about 1 unit, arms 1.5)
# parts: octoMantle (pivot at the arm ring, mantle rising behind and above), octoArmA/B/C (three arm segments along +x,
# each pivot at its base); the game arranges eight arms around the ring
def octopus():
    m = skin('octoMantle', [([(.0, 0, 0), (-.02, 0, .22), (-.16, 0, .5), (-.36, 0, .72), (-.5, 0, .8)],
                             [(.3, .28), (.36, .32), (.4, .38), (.32, .3), (.1, .1)], None),
                            ([(.06, .17, .2), (.14, .2, .26)], [(.08, .08), (.06, .07)], 1),
                            ([(.06, -.17, .2), (.14, -.2, .26)], [(.08, .08), (.06, .07)], 1)], disp=.02, disp_size=.06)
    eyes = [ball('eye', (.18, s * .21, .28), .045) for s in (1, -1)]
    spots = lambda p: .22 if math.sin(p.x * 34 + p.z * 13) * math.sin(p.y * 31 + p.z * 17) > .7 else 0
    m = finish(join(m, *eyes), lambda p: max(spots(p), .7 if (abs(abs(p.y) - .21) < .05 and abs(p.z - .28) < .05 and p.x > .15) else 0), 1300)
    suck = lambda p, r: 1.0 if p.z < -r * .35 and math.sin(p.x * 55) > -.2 else 0.0
    a = finish(skin('octoArmA', [([(0, 0, 0), (.25, 0, 0), (.55, 0, 0)], [(.11, .1), (.09, .085), (.08, .07)], None)], disp=.006, disp_size=.03), lambda p: suck(p, .09), 260)
    b = finish(skin('octoArmB', [([(0, 0, 0), (.25, 0, 0), (.5, 0, 0)], [(.08, .07), (.065, .058), (.05, .045)], None)], disp=.004, disp_size=.03), lambda p: suck(p, .06), 220)
    c = finish(skin('octoArmC', [([(0, 0, 0), (.25, 0, 0), (.5, 0, 0)], [(.05, .045), (.03, .028), (.008, .008)], None)], sub=2), lambda p: suck(p, .03), 160)
    return [m, a, b, c]

# ---------------------------------------------------------------- anglerfish (about 1.1 units long)
# parts: anglerBody (pivot at the centre), anglerJaw (hinge under the eyes), anglerLure (the rod, at its base on the
# brow; its bulb is masked so the game can make it glow), anglerTail (at the tail stock)
def angler():
    b = skin('anglerBody', [([(-.42, 0, 0), (-.2, 0, .03), (.05, 0, .06), (.26, 0, .04), (.38, 0, .0)],
                             [(.18, .2), (.3, .36), (.36, .42), (.3, .34), (.18, .2)], None)], disp=.025, disp_size=.05)
    eyes = [ball('eye', (.26, s * .2, .2), .035) for s in (1, -1)]
    spines = [cone('sp', (-.05 - i * .1, 0, .38 - i * .03), (-.3, 0, 1), .02, .12) for i in range(3)]
    up = [cone('t', (.34 - i * .02, s * (.04 + i * .045), -.04), (.25, 0, -1), .016, .1 - i * .012) for i in range(5) for s in (1, -1)]
    pec = [flat('pec', [(0, s * .26, -.02), (-.14, s * .5, .1), (-.22, s * .48, .0), (-.12, s * .26, -.06)], thick=.03) for s in (1, -1)]
    b = finish(join(b, *eyes, *spines, *up, *pec), lambda p: 1.0 if (p.z < -.03 and p.x > .3) else (.25 if p.z < -.2 else 0), 1500)
    j = skin('anglerJaw', [([(0, 0, 0), (.18, 0, -.04), (.34, 0, .02)], [(.26, .1), (.26, .09), (.2, .06)], None)], disp=.01, disp_size=.04)
    jt = [cone('t', (.12 + i * .045, s * (.06 + i * .04), .02), (.3, 0, 1), .02, .14 - i * .015) for i in range(5) for s in (1, -1)]
    j = finish(join(j, *jt), lambda p: 1.0 if p.z > .03 else 0, 700)
    rod = skin('anglerLure', [([(0, 0, 0), (.12, 0, .2), (.32, 0, .3), (.48, 0, .22)], [(.018, .018), (.014, .014), (.012, .012), (.01, .01)], None)], sub=2)
    bulb = ball('bulb', (.5, 0, .16), .06)
    rod = finish(join(rod, bulb), lambda p: 1.0 if (Vector(p) - Vector((.5, 0, .16))).length < .075 else 0, 300)
    t = skin('anglerTail', [([(0, 0, 0), (-.18, 0, .01)], [(.1, .13), (.05, .07)], None)], sub=2)
    tf = flat('tf', [(-.14, 0, .04), (-.42, 0, .26), (-.46, 0, .0), (-.42, 0, -.24), (-.14, 0, -.04)], thick=.03,
              bend=lambda c: Vector((0, .03 * math.sin(c.z * 9), 0)))
    t = finish(join(t, tf), lambda p: 0.0, 400)
    return [b, j, rod, t]

def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    parts = shark() + manta() + turtle() + octopus() + angler()
    for ob in parts:
        print(ob.name, tri_count(ob), 'tris')
        ob.hide_render = True
    for ob in parts:
        ob.hide_render = False; K.bake_ao([ob], samples=32); ob.hide_render = True
    kit = {o.name: K.pack(o, extra={'m': MASK[o.name]}) for o in parts}
    js = ('// Generated by tools/blender/seakit.py in Blender ' + bpy.app.version_string + '. Do not edit by hand.\n'
          '// Sea creatures for ABYSS DIVER (reef shark, manta ray, sea turtle, octopus, anglerfish) as rigid parts with\n'
          '// pivots at their joints, baked ambient occlusion (a) and a secondary-colour mask (m). Faces +x, up +y.\n'
          '// Side parts (sharkFin, mantaWing, turtleFlipper, turtleRear) are the left side (-z); mirror them for the right.\n'
          'export const SEA=' + json.dumps(kit, separators=(',', ':')) + ';\n')
    with open(os.path.join(K.ROOT, 'js', 'chars3d', 'sea.js'), 'w') as f: f.write(js)
    print('sea.js', len(js) // 1024, 'KB')
    out = os.environ.get('SEA_BLEND')
    if out: bpy.ops.wm.save_as_mainfile(filepath=out)

if __name__ == '__main__':
    main()
