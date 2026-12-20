# Pixel Arcade beast kit, built in Blender (bpy 5.x):  python3 tools/blender/beastkit.py  -> js/chars3d/beasts.js
# Prehistoric animals for PRESS AGAIN (pressagain/): a tyrannosaur, a woolly mammoth and a sabre-toothed cat.
# Each animal is split into rigid parts with their pivot at the joint (body at the hips, head at the neck, jaw at the hinge,
# legs at the hip or shoulder, knees, trunk at its root), so the game can walk, breathe, snap and pounce them.
# Every part is grown from a branching skeleton by Blender's Skin modifier (per-vertex radii), smoothed by a Subdivision
# Surface, roughened by a Displace modifier (scales on the rex, shaggy fur on the mammoth, short fur on the cat), decimated,
# and its ambient occlusion baked in Cycles into vertex colours. A second channel 'm' marks secondary colour (belly, teeth,
# tusks, sabres, claws) so one draw call can show two colours.
# Blender axes while modelling: the animal faces +X, up is +Z, its left side is +Y. Exported in three.js axes (x, z, -y):
# it faces +x, up is +y.
import bpy, bmesh, sys, os, math, json
from mathutils import Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import charkit as K

MASK = {}

def skin_part(name, verts, edges, radii, mask=None, disp=0.0, disp_size=.25, tris=600, teeth=None, sub=3):
    """verts: list of (x,y,z); edges: index pairs; radii: (rx, ry) per vertex. mask(p) -> 0..1 secondary colour."""
    me = bpy.data.meshes.new(name)
    me.from_pydata([Vector(v) for v in verts], edges, [])
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    sk = ob.modifiers.new('skin', 'SKIN')
    sk.use_smooth_shade = True
    for i, r in enumerate(radii):
        sv = me.skin_vertices[0].data[i]
        sv.radius = r
        sv.use_root = (i == 0)
    ss = ob.modifiers.new('sub', 'SUBSURF'); ss.levels = sub; ss.render_levels = sub
    if disp:
        tex = bpy.data.textures.new(name + '_n', 'CLOUDS'); tex.noise_scale = disp_size; tex.noise_depth = 2
        d = ob.modifiers.new('disp', 'DISPLACE'); d.texture = tex; d.strength = disp; d.mid_level = .5
    bpy.context.view_layer.objects.active = ob
    for m in list(ob.modifiers):
        bpy.ops.object.modifier_apply(modifier=m.name)
    if teeth:
        for (p, d, r, l) in teeth:
            t = cone(name + '_t', p, d, r, l)
            K.join(ob, t)
    n = sum(len(f.vertices) - 2 for f in ob.data.polygons)
    if n > tris: K.decimate(ob, tris / n)
    return ob

def cone(name, p, d, r, l):
    """a small cone (tooth, claw, sabre) from point p along direction d."""
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=6, radius1=r, radius2=r * .08, depth=l)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob)
    d = Vector(d).normalized()
    ob.rotation_mode = 'QUATERNION'; ob.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(d)
    ob.location = Vector(p) + d * l * .5
    bpy.context.view_layer.update()
    me.transform(ob.matrix_world); ob.matrix_world.identity()
    return ob

def chain(pts, rad, start=0):
    """edges for a chain of points; returns (verts, edges, radii) pieces to concatenate."""
    e = [(start + i, start + i + 1) for i in range(len(pts) - 1)]
    return list(pts), e, [tuple(r) if isinstance(r, (tuple, list)) else (r, r) for r in rad]

def build(parts):
    """parts: list of chains [(pts, radii, attach_index or None)] -> verts, edges, radii. attach_index joins the first
    point of a chain to an existing vertex."""
    V, E, R = [], [], []
    for pts, rad, at in parts:
        s = len(V)
        v, e, r = chain(pts, rad, s)
        V += v; E += e; R += r
        if at is not None:
            E.append((at, s))
    return V, E, R

def smooth(a, b, x):
    t = max(0, min(1, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)

# ---------------------------------------------------------------- the tyrannosaur (about 6.6 units nose to tail)
def rex():
    # body, pivot at the hip joint; tail to -x, neck up to +x
    body = build([
        ([(-4.3, 0, -.15), (-3.4, 0, .02), (-2.5, 0, .16), (-1.6, 0, .26), (-.8, 0, .28), (0, 0, .22), (.75, 0, .2), (1.45, 0, .45), (1.95, 0, .9), (2.2, 0, 1.3)],
         [(.05, .05), (.16, .14), (.28, .25), (.42, .38), (.58, .52), (.72, .6), (.8, .62), (.66, .54), (.44, .38), (.34, .3)], None),
        # tiny forelimbs
        ([(1.55, .34, .15), (1.75, .42, -.12), (1.95, .42, -.24)], [(.09, .09), (.06, .06), (.04, .04)], 6),
        ([(1.55, -.34, .15), (1.75, -.42, -.12), (1.95, -.42, -.24)], [(.09, .09), (.06, .06), (.04, .04)], 6),
    ])
    belly = lambda p: smooth(.05, -.35, p.z - .15 * max(0, p.x)) * smooth(-2.6, -1.2, p.x)
    claws = [((1.95, s * .42, -.24), (.6, 0, -.8), .025, .12) for s in (1, -1)]
    b = skin_part('rexBody', *body, disp=.035, disp_size=.08, tris=2600, teeth=claws)
    MASK[b.name] = lambda p: max(belly(p), 1.0 if (p.x > 1.85 and p.z < -.15) else 0)
    # head, pivot at the top of the neck; skull with a deep snout, brow ridges and a lower cheek
    hv = build([
        ([(-.1, 0, 0), (.35, 0, .08), (.8, 0, .02), (1.2, 0, -.08), (1.5, 0, -.14)], [(.34, .32), (.36, .34), (.3, .27), (.22, .2), (.16, .14)], None),
        ([(.45, .2, .24), (.75, .14, .2)], [(.09, .07), (.06, .05)], 1),
        ([(.45, -.2, .24), (.75, -.14, .2)], [(.09, .07), (.06, .05)], 1),
    ])
    teeth = []
    for i in range(7):
        x = .5 + i * .14
        for s in (1, -1):
            teeth.append(((x, s * (.19 - i * .012), -.22 + i * .004 - .02 * (x > 1.2)), (0, 0, -1), .035, .13 - i * .008))
    h = skin_part('rexHead', *hv, disp=.02, disp_size=.06, tris=1500, teeth=teeth)
    MASK[h.name] = lambda p: 1.0 if p.z < -.24 else 0
    # lower jaw, pivot at the hinge
    jv = build([([(0, 0, 0), (.5, 0, -.1), (1.0, 0, -.12), (1.3, 0, -.08)], [(.22, .26), (.2, .23), (.15, .18), (.1, .12)], None)])
    jteeth = [((.45 + i * .14, s * (.2 - i * .015), .06), (0, 0, 1), .03, .1) for i in range(6) for s in (1, -1)]
    j = skin_part('rexJaw', *jv, disp=.015, disp_size=.06, tris=800, teeth=jteeth)
    MASK[j.name] = lambda p: max(1.0 if p.z > .08 else 0, smooth(-.05, -.22, p.z))
    # thigh, pivot at the hip; shin with the foot, pivot at the knee
    tv = build([([(-.1, 0, .1), (.12, 0, -.35), (.3, 0, -.85)], [(.62, .46), (.5, .4), (.28, .24)], None)])
    t = skin_part('rexThigh', *tv, disp=.03, disp_size=.08, tris=500)
    MASK[t.name] = lambda p: 0
    sv = build([([(0, 0, 0), (-.25, 0, -.5), (-.42, 0, -.95), (-.3, 0, -1.2), (.05, 0, -1.26), (.45, 0, -1.28)],
                 [(.28, .24), (.18, .16), (.13, .12), (.14, .13), (.13, .16), (.08, .12)], None)])
    toe = [((.45, s * .08, -1.28), (1, 0, -.3), .04, .16) for s in (1, 0, -1)]
    s = skin_part('rexShin', *sv, disp=.025, disp_size=.07, tris=800, teeth=toe)
    MASK[s.name] = lambda p: 1.0 if p.x > .5 else 0
    return [b, h, j, t, s]

# ---------------------------------------------------------------- the woolly mammoth (about 4.4 units long, 3.4 tall)
def mammoth():
    bv = build([
        ([(-1.95, 0, .05), (-1.2, 0, .1), (-.3, 0, .25), (.55, 0, .48), (1.25, 0, .82), (1.75, 0, 1.0), (2.05, 0, .75), (2.2, 0, .4)],
         [(.07, .07), (.95, .9), (1.08, 1.0), (1.08, .98), (.9, .78), (.62, .55), (.48, .44), (.34, .32)], None),
        # small furry ears
        ([(1.6, .42, .9), (1.55, .62, .78)], [(.16, .05), (.12, .04)], 5),
        ([(1.6, -.42, .9), (1.55, -.62, .78)], [(.16, .05), (.12, .04)], 5),
    ])
    b = skin_part('mamBody', *bv, disp=.12, disp_size=.05, tris=2800)
    MASK[b.name] = lambda p: smooth(.7, 1.3, p.z + .25 * p.x) * .6
    lv = build([([(0, 0, 0), (0, 0, -.7), (.02, 0, -1.4), (.05, 0, -1.62)], [(.44, .4), (.36, .33), (.3, .3), (.36, .34)], None)])
    l = skin_part('mamLeg', *lv, disp=.09, disp_size=.05, tris=500)
    MASK[l.name] = lambda p: 1.0 if p.z < -1.55 else 0
    tv = build([([(0, 0, 0), (.22, 0, -.5), (.28, 0, -1.0), (.2, 0, -1.45), (.3, 0, -1.78), (.42, 0, -1.8)],
                 [(.3, .3), (.23, .23), (.17, .17), (.12, .12), (.09, .09), (.07, .07)], None)])
    tr = skin_part('mamTrunk', *tv, disp=.03, disp_size=.04, tris=500)
    MASK[tr.name] = lambda p: 0
    kv = build([([(0, 0, 0), (.45, 0, -.35), (.95, 0, -.32), (1.25, 0, .02), (1.2, 0, .38)], [(.1, .1), (.09, .09), (.075, .075), (.055, .055), (.03, .03)], None)])
    tk = skin_part('mamTusk', *kv, tris=260)
    MASK[tk.name] = lambda p: 1.0
    return [b, l, tr, tk]

# ---------------------------------------------------------------- the sabre-toothed cat (about 2.2 units long)
def cat():
    bv = build([
        ([(-.95, 0, .12), (-.78, 0, .05), (-.45, 0, 0), (0, 0, -.02), (.45, 0, .06), (.78, 0, .2), (.98, 0, .38)],
         [(.07, .07), (.28, .3), (.33, .32), (.3, .29), (.37, .35), (.28, .25), (.2, .18)], None),
    ])
    b = skin_part('catBody', *bv, disp=.02, disp_size=.03, tris=1100)
    MASK[b.name] = lambda p: smooth(-.05, -.3, p.z) * .85
    hv = build([([(-.05, 0, 0), (.18, 0, .02), (.36, 0, -.04), (.48, 0, -.08)], [(.22, .22), (.21, .2), (.14, .13), (.09, .08)], None),
                ([(.02, .13, .17), (-.02, .16, .26)], [(.06, .03), (.03, .02)], 1),
                ([(.02, -.13, .17), (-.02, -.16, .26)], [(.06, .03), (.03, .02)], 1)])
    sab = [((.36, s * .07, -.1), (.12, 0, -1), .04, .42) for s in (1, -1)]
    h = skin_part('catHead', *hv, disp=.01, disp_size=.03, tris=1000, teeth=sab)
    MASK[h.name] = lambda p: 1.0 if p.z < -.15 else smooth(-.06, -.14, p.z) * .7
    jv = build([([(0, 0, 0), (.2, 0, -.05), (.34, 0, -.06)], [(.1, .12), (.08, .1), (.05, .06)], None)])
    j = skin_part('catJaw', *jv, tris=200)
    MASK[j.name] = lambda p: .7
    lv = build([([(0, 0, 0), (.02, 0, -.32), (-.02, 0, -.58), (.1, 0, -.66)], [(.17, .13), (.11, .09), (.08, .07), (.08, .09)], None)])
    l = skin_part('catLeg', *lv, disp=.012, disp_size=.03, tris=360)
    MASK[l.name] = lambda p: .6 if p.z < -.55 else 0
    return [b, h, j, l]

def membrane(name, outline, bone, bone_r, curve=.0, thick=.012, tris=400, mask=None):
    """a flying membrane: a flat fan polygon from the outline (y is span, x is chord), bent along the span, made solid,
    with an arm bone grown by the Skin modifier along its leading edge."""
    me = bpy.data.meshes.new(name)
    me.from_pydata([Vector(v) for v in outline], [], [list(range(len(outline)))])
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob)
    bpy.context.view_layer.objects.active = ob
    bm = bmesh.new(); bm.from_mesh(me)
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=3, use_grid_fill=True)
    for v in bm.verts:  # droop toward the tip and billow between the bones
        v.co.z += -curve * v.co.y * v.co.y + .04 * math.sin(v.co.x * 3)
    bm.to_mesh(me); bm.free()
    so = ob.modifiers.new('solid', 'SOLIDIFY'); so.thickness = thick; so.offset = 0
    bpy.ops.object.modifier_apply(modifier='solid')
    arm = skin_part(name + '_arm', *build([(bone, bone_r, None)]), tris=tris // 2, sub=2)
    K.join(ob, arm)
    n = sum(len(f.vertices) - 2 for f in ob.data.polygons)
    if n > tris: K.decimate(ob, tris / n)
    MASK[ob.name] = mask or (lambda p: 0.0)
    return ob

# ---------------------------------------------------------------- a pterosaur (about 3.4 units wingtip to wingtip)
def ptero():
    bv = build([
        ([(-.55, 0, -.02), (-.3, 0, 0), (0, 0, .02), (.25, 0, .06), (.45, 0, .14), (.62, 0, .2)],
         [(.03, .03), (.1, .1), (.14, .13), (.12, .11), (.06, .06), (.07, .07)], None),
        # head with a long beak and a backswept crest
        ([(.7, 0, .22), (.95, 0, .2), (1.2, 0, .16), (1.38, 0, .13)], [(.09, .07), (.06, .045), (.035, .025), (.01, .01)], 5),
        ([(.66, 0, .28), (.5, 0, .4), (.36, 0, .47)], [(.05, .015), (.04, .01), (.012, .006)], 5),
    ])
    b = skin_part('pteroBody', *bv, disp=.008, disp_size=.03, tris=900)
    MASK[b.name] = lambda p: 1.0 if p.x > .9 else (.8 if p.z > .3 else 0)
    out = [(.18, 0, 0), (.12, .4, .02), (.18, .9, .05), (.08, 1.45, .06), (-.1, 1.7, .05), (-.22, 1.2, .03), (-.34, .7, .01), (-.38, .25, 0), (-.3, 0, 0)]
    w = membrane('pteroWing', out, [(.15, .02, .02), (.16, .45, .05), (.18, .9, .07), (.1, 1.4, .08), (-.08, 1.68, .06)],
                 [(.045, .04), (.04, .035), (.03, .028), (.02, .018), (.008, .008)], curve=.05, tris=520,
                 mask=lambda p: 0.0)
    return [b, w]

def gull():
    bv = build([([(-.32, 0, .02), (-.15, 0, 0), (.08, 0, 0), (.24, 0, .04), (.34, 0, .06), (.44, 0, .05)],
                 [(.02, .02), (.08, .08), (.1, .1), (.08, .08), (.05, .05), (.01, .01)], None)])
    b = skin_part('gullBody', *bv, disp=0, tris=380)
    MASK[b.name] = lambda p: 1.0 if p.x > .36 else (.5 if p.x < -.25 else 0)
    out = [(.08, 0, 0), (.1, .35, .03), (.02, .7, .02), (-.12, .92, 0), (-.14, .55, 0), (-.12, .2, 0), (-.1, 0, 0)]
    w = membrane('gullWing', out, [(.07, .02, .01), (.08, .35, .04), (0, .7, .03)], [(.025, .02), (.02, .016), (.008, .008)],
                 curve=.08, tris=240, mask=lambda p: 1.0 if p.y > .62 else 0.0)
    return [b, w]

# ---------------------------------------------------------------- a shore crab (about .5 units across the shell) for the pirate deck
def crab():
    # a broad, flattened carapace with a scalloped front edge and two stalked eyes
    bv = build([
        ([(-.2, 0, 0), (-.1, 0, .01), (0, 0, .02), (.1, 0, .015), (.17, 0, 0)],
         [(.17, .08), (.25, .12), (.28, .13), (.25, .12), (.15, .07)], None),
        ([(.12, .08, .04), (.17, .09, .11)], [(.025, .025), (.03, .03)], 2),
        ([(.12, -.08, .04), (.17, -.09, .11)], [(.025, .025), (.03, .03)], 2),
    ])
    b = skin_part('crabShell', *bv, disp=.012, disp_size=.04, tris=700)
    for v in b.data.vertices:  # squash it into a shell: flat underside, low dome
        if v.co.z < 0: v.co.z *= .45
        else: v.co.z *= .85
    MASK[b.name] = lambda p: 1.0 if p.z < -.01 else (.9 if p.z > .06 and p.x > .14 else 0.0)
    # the big claw: arm, a fat palm and a hinged finger
    cv = build([([(0, 0, 0), (.1, 0, .02), (.2, 0, .03)], [(.035, .03), (.04, .035), (.06, .05)], None),
                ([(.28, 0, .04), (.36, 0, .02), (.42, 0, -.01)], [(.075, .06), (.05, .04), (.012, .012)], 2)])
    c = skin_part('crabClaw', *cv, disp=.006, disp_size=.03, tris=420)
    MASK[c.name] = lambda p: 1.0 if p.x > .36 else 0.0
    fv = build([([(0, 0, 0), (.08, 0, -.01), (.15, 0, -.025)], [(.03, .025), (.022, .018), (.006, .006)], None)])
    f = skin_part('crabFinger', *fv, tris=120)
    MASK[f.name] = lambda p: 1.0 if p.x > .1 else 0.0
    # one walking leg: three segments with a knee that bends down to a pointed tip
    lv = build([([(0, 0, 0), (0, .14, .06), (0, .26, -.02), (0, .32, -.12)], [(.022, .018), (.02, .016), (.014, .012), (.004, .004)], None)])
    l = skin_part('crabLeg', *lv, tris=160, sub=2)
    MASK[l.name] = lambda p: 1.0 if p.z < -.08 else 0.0
    return [b, c, f, l]

def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    parts = rex() + mammoth() + cat() + ptero() + gull() + crab()
    for ob in parts:
        print(ob.name, sum(len(p.vertices) - 2 for p in ob.data.polygons), 'tris')
        ob.hide_render = True
    for ob in parts:
        ob.hide_render = False; K.bake_ao([ob], samples=32); ob.hide_render = True
    kit = {}
    for o in parts:
        mk = MASK[o.name]
        kit[o.name] = K.pack(o, extra={'m': mk})
    js = ('// Generated by tools/blender/beastkit.py in Blender ' + bpy.app.version_string + '. Do not edit by hand.\n'
          '// Prehistoric animals for PRESS AGAIN (tyrannosaur, woolly mammoth, sabre-toothed cat,\n'
          '// pterosaur, seagull, shore crab) as rigid parts with pivots at\n'
          '// their joints, baked ambient occlusion (a) and a secondary-colour mask (m). Faces +x, up +y.\n'
          'export const BEASTS=' + json.dumps(kit, separators=(',', ':')) + ';\n')
    with open(os.path.join(K.ROOT, 'js', 'chars3d', 'beasts.js'), 'w') as f: f.write(js)
    print('beasts.js', len(js) // 1024, 'KB')
    out = os.environ.get('BEAST_BLEND')
    if out: bpy.ops.wm.save_as_mainfile(filepath=out)

if __name__ == '__main__':
    main()
