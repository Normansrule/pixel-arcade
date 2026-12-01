# Pixel Arcade body kit, built in Blender (bpy 5.x):  python3 tools/blender/bodykit.py  -> js/chars3d/body.js
# Hands (relaxed fingers and thumb) and boots (shaft, heel, toe cap, separate sole) are modelled as Blender metaballs, so
# the parts fuse into one smooth organic surface, then converted to meshes, decimated and AO-baked in Cycles like the
# head kit. Three.js axes on export: +y up, +z forward. Units: hand length 1 (wrist at the origin, hanging down),
# boot foot length about 1 (ankle at the origin, toe toward +z).
import bpy, sys, os, math, json
from mathutils import Vector, Matrix
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import charkit as K

def meta(name, elems, res=.022, thr=.6):
    mb = bpy.data.metaballs.new(name)
    mb.resolution = res; mb.render_resolution = res; mb.threshold = thr
    for kind, co, r, size in elems:
        e = mb.elements.new(type=kind)
        e.co = co; e.radius = r
        if size: e.size_x, e.size_y, e.size_z = size
    ob = bpy.data.objects.new(name, mb)
    bpy.context.scene.collection.objects.link(ob)
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    bpy.data.objects.remove(ob)
    o2 = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o2)
    for p in me.polygons: p.use_smooth = True
    return o2

def chain(start, d, segs, r0, r1, curl, step=.028):
    """Balls along a finger: each segment bends by `curl` radians about the hand's front axis."""
    out, p, d = [], Vector(start), Vector(d).normalized()
    total = sum(segs); done = 0
    for L, c in zip(segs, curl):
        d = (Matrix.Rotation(c, 3, 'Y') @ d).normalized()
        n = max(2, int(L / step))
        for i in range(n):
            t = (done + L * i / n) / total
            out.append(('BALL', p + d * (L * i / n), r0 + (r1 - r0) * t, None))
        p = p + d * L; done += L
    out.append(('BALL', p, r1 * .95, None))
    return out

def line(a, b, r0, r1, n):
    a, b = Vector(a), Vector(b)
    return [('BALL', a.lerp(b, i / (n - 1)), r0 + (r1 - r0) * i / (n - 1), None) for i in range(n)]

def squash(ob, axis, k, about=0.0, where=lambda co: True):
    for v in ob.data.vertices:
        if where(v.co): v.co[axis] = about + (v.co[axis] - about) * k

def hand(side, fist=False):
    # left hand (side=1): palm faces -X (toward the body), thumb toward the front (-Y), fingers curl toward the palm
    E = line((0, 0, .02), (0, 0, -.12), .13, .12, 3)                                       # wrist
    for y in (-.13, -.045, .045, .13):
        E += line((0, y * .8, -.12), (0, y, -.42 if fist else -.46), .11, .1, 5)              # palm
    E += [('BALL', Vector((-.03, -.13, -.24)), .12, None)]                                 # thenar pad
    if fist:
        # a packed fist: knuckle ridge, fingers rolled back into the palm, thumb clamped across the middle phalanges
        for i, y in enumerate((-.14, -.047, .047, .14)):
            r = .1 - i * .006
            E += line((.01, y, -.44), (-.06, y, -.55 + i * .01), r, r, 3)                  # proximal, knuckle on top
            E += line((-.08, y, -.55 + i * .01), (-.2, y, -.5 + i * .01), r * .96, r * .92, 3)  # middle, folded under
            E += line((-.2, y, -.48), (-.15, y * .95, -.38), r * .9, r * .85, 3)           # tips tucked into the palm
            E += [('BALL', Vector((-.1, y, -.44)), .12, None)]                                 # solid core, no gap
        E += line((-.06, -.17, -.17), (-.2, -.17, -.33), .1, .09, 3)                        # thumb base
        E += line((-.22, -.16, -.37), (-.28, -.02, -.44), .088, .08, 4)                     # thumb across the fingers
    else:
        for i, (y, L) in enumerate(((-.15, .42), (-.05, .46), (.05, .44), (.14, .35))):
            E += chain((0, y, -.47), (0, 0, -1), (L * .36, L * .28, L * .22), .092 - i * .004, .074 - i * .004, (-.08, -.38, -.42))
        E += chain((-.03, -.13, -.12), (-.35, -.55, -.75), (.19, .16), .095, .075, (-.1, -.25))        # thumb
    ob = meta('fist' if fist else 'hand', E, res=.016)
    squash(ob, 0, .8)
    if side < 0:
        for v in ob.data.vertices: v.co.x = -v.co.x
        ob.data.flip_normals()
    return ob

def boot():
    E = line((0, .04, .5), (0, .04, -.1), .19, .2, 7)                                     # shaft
    E += line((0, .12, -.24), (0, -.5, -.27), .2, .16, 9)                                 # heel to toe
    E += [('BALL', Vector((0, -.18, -.2)), .17, None)]                                     # instep
    up = meta('boot', E)
    squash(up, 0, .85, where=lambda co: co.z < -.05)
    sole = meta('sole', line((0, .13, -.4), (0, -.52, -.4), .2, .17, 10), res=.02)
    squash(sole, 2, .3, about=-.44)
    return up, sole

def limb(name, prof, bumps=()):
    # length-1 segment hanging down from the origin; prof(t) gives the radius, bumps add muscle (front is -Y)
    E = [('BALL', Vector((0, 0, -t)), prof(t), None) for t in [i / 14 for i in range(15)]]
    E += [('BALL', Vector(c), r, None) for c, r in bumps]
    ob = meta(name, E, res=.018)
    return ob

def limbs():
    ua = limb('uarm', lambda t: .2 - .05 * t, [((0, -.05, -.45), .15), ((.05, 0, -.08), .17)])          # biceps, deltoid
    fa = limb('farm', lambda t: .18 - .07 * t, [((0, .03, -.2), .15)])                                  # forearm swell
    th = limb('thigh', lambda t: .22 - .06 * t, [((0, -.05, -.3), .18), ((.04, .02, -.1), .18)])        # quads
    sh = limb('shin', lambda t: .16 - .05 * t, [((0, .06, -.25), .15)])                                 # calf
    return ua, fa, th, sh

def shoe():
    # low-top trainer: the boot's foot without the shaft, a padded collar at the ankle
    E = line((0, .06, .02), (0, .06, -.12), .17, .19, 3) + line((0, .12, -.24), (0, -.5, -.27), .2, .16, 9)
    E += [('BALL', Vector((0, -.18, -.2)), .17, None)]
    ob = meta('shoe', E)
    squash(ob, 0, .85)
    return ob

def torso():
    # athletic jacket torso in metres for a 1.8 m character, spine pivot at the origin (Blender: front is -Y, up is +Z):
    # tapered waist, chest with a slight pec shape, rounded shoulders, a raised collar
    E = []
    for sx in (-1, 1):
        E += line((sx * .08, 0, .02), (sx * .1, -.01, .2), .15, .16, 4)                   # waist
        E += line((sx * .1, -.01, .24), (sx * .12, -.015, .4), .17, .17, 4)              # ribcage
        E += [('BALL', Vector((sx * .09, -.07, .36)), .12, None)]                         # chest
        E += line((sx * .14, 0, .44), (sx * .2, .01, .46), .12, .11, 3)                  # shoulders
    E += line((0, .01, .5), (0, .01, .56), .1, .09, 3)                                    # collar
    E += line((0, -.01, .0), (0, -.03, .42), .15, .17, 6)                                # sternum and belly fill the centre
    ob = meta('torso', E, res=.014)
    squash(ob, 1, .74, about=.0)
    return ob

def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    hl, hr = hand(1), hand(-1)
    bu, bs = boot()
    to = torso(); L4 = [shoe()]; fl, fr = hand(1, True), hand(-1, True); fl.name, fr.name = 'fistL', 'fistR'; L4 += [fl, fr]
    for ob, r in ((hl, .15), (hr, .15), (bu, .18), (bs, .1), (to, .16)) + tuple((o, .18) for o in L4):
        K.decimate(ob, r)
        print(ob.name, sum(len(p.vertices) - 2 for p in ob.data.polygons), 'tris')
    parts = [hl, hr, to] + L4
    for ob in parts + [bu, bs]: ob.hide_render = True
    for ob in parts:                         # each part bakes alone; the boot bakes with its sole
        ob.hide_render = False; K.bake_ao([ob]); ob.hide_render = True
    bu.hide_render = bs.hide_render = False; K.bake_ao([bu, bs])
    kit = {'handL': K.pack(hl), 'handR': K.pack(hr), 'boot': K.pack(bu), 'sole': K.pack(bs), 'torso': K.pack(to), **{o.name: K.pack(o) for o in L4}}
    js = ('// Generated by tools/blender/bodykit.py in Blender ' + bpy.app.version_string + '. Do not edit by hand.\n'
          '// Metaball-modelled hands and boots as quantised arrays with baked ambient occlusion.\n'
          'export const BODY=' + json.dumps(kit, separators=(',', ':')) + ';\n')
    with open(os.path.join(K.ROOT, 'js', 'chars3d', 'body.js'), 'w') as f: f.write(js)
    print('body.js', len(js) // 1024, 'KB')
    bpy.ops.wm.save_as_mainfile(filepath='/tmp/claude-0/s40/blend/body.blend')

if __name__ == '__main__':
    main()
