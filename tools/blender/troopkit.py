# Pixel Arcade trooper kit, built in Blender (bpy 5.x):  python3 tools/blender/troopkit.py  -> js/chars3d/troop.js
# Low-poly parts for the military shooters (Dropzone, Iron Vanguard, Frontline Ops), where a lobby can hold dozens of
# soldiers merged into one skinned mesh each, so every part has to stay cheap:
#   helmet   high-cut ballistic helmet: a shell cut high over the ears, rolled rim, NVG shroud, side rails, rear
#            counterweight pouch and a velcro patch, solidified and smoothed (metres, head bone at the origin)
#   sleeveLo / pantLo / pantLLo   the limbkit cloth profiles lofted at low resolution (same R and length-1 units)
#   gloveL / gloveR / boot        the bodykit metaball hand and boot (with its sole), decimated hard
# Every part gets Cycles-baked ambient occlusion like the other kits.
import bpy, bmesh, sys, os, math, json
from mathutils import Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import charkit as K
import limbkit as L
import bodykit as B

def obj(bm, name, smooth=True):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob)
    if smooth:
        for p in me.polygons: p.use_smooth = True
    return ob

def apply(ob, kind, **kw):
    m = ob.modifiers.new(kind, kind)
    for k, v in kw.items(): setattr(m, k, v)
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.modifier_apply(modifier=m.name)

def rbox(name, c, size, bev=.004):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts: v.co = Vector((v.co.x * size[0] + c[0], v.co.y * size[1] + c[1], v.co.z * size[2] + c[2]))
    ob = obj(bm, name, False)
    apply(ob, 'BEVEL', width=bev, segments=2)
    for p in ob.data.polygons: p.use_smooth = True
    return ob

# ---------------------------------------------------------------- helmet
RX, RY, RZ = .138, .146, .128     # shell radii (x side, y depth, z height) around the skull centre
CZ = .13                         # skull centre above the head bone, matching the rigs' sphere helmets

def cut_height(az):
    """lowest z of the shell at azimuth az (0 = front, -Y): brow in front, high cut over the ears, nape at the back"""
    side = math.sin(az) ** 2
    back = max(0, -math.cos(az)) ** 2
    front = max(0, math.cos(az)) ** 2
    return CZ + .018 * front + .052 * side ** 3 - .028 * back - .006

def helmet():
    bm = bmesh.new()
    NA, NE = 40, 16
    rings = []
    for j in range(1, NE + 1):
        el = math.pi / 2 * (1 - j / NE) - .18 * (j / NE)   # from near the crown down past the equator
        ring = []
        for i in range(NA):
            az = i / NA * 2 * math.pi
            x = math.sin(az) * math.cos(el) * RX
            y = -math.cos(az) * math.cos(el) * RY
            z = CZ + math.sin(el) * RZ
            ring.append([x, y, z, az])
        rings.append(ring)
    # clamp every vertex at or above the cut line, so the bottom ring becomes the shaped rim
    V = []
    for ring in rings:
        row = []
        for x, y, z, az in ring:
            h = cut_height(az)
            if z < h:
                # slide down the shell to the cut height
                el = math.asin(max(-1, min(1, (h - CZ) / RZ)))
                x = math.sin(az) * math.cos(el) * RX; y = -math.cos(az) * math.cos(el) * RY; z = h
            row.append(bm.verts.new((x, y, z)))
        V.append(row)
    pole = bm.verts.new((0, 0, CZ + RZ))
    for i in range(NA):
        bm.faces.new((pole, V[0][i], V[0][(i + 1) % NA]))
    for j in range(NE - 1):
        for i in range(NA):
            a, b, c, d = V[j][i], V[j][(i + 1) % NA], V[j + 1][(i + 1) % NA], V[j + 1][i]
            bm.faces.new((a, b, c, d))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    shell = obj(bm, 'helmet')
    apply(shell, 'SOLIDIFY', thickness=.011, offset=1, use_rim=True)
    apply(shell, 'SUBSURF', levels=1)
    # accessories, all on the shell surface
    top = CZ + RZ
    parts = [
        rbox('nvg', (0, -RY + .006, CZ + .07), (.05, .028, .04)),                      # NVG shroud on the brow
        rbox('patch', (0, .02, top + .006), (.06, .08, .006), .003),                  # velcro patch on the crown
        rbox('cw', (0, RY - .004, CZ + .02), (.08, .03, .05), .008),                  # counterweight pouch at the back
    ]
    for s in (1, -1):
        r = rbox('rail', (s * (RX + .004), -.005, CZ + .045), (.012, .11, .022), .003)  # ARC side rail
        r.rotation_euler = (0, s * -.12, 0); parts.append(r)
    bpy.ops.object.select_all(action='DESELECT')
    for p in parts:
        p.select_set(True)
        bpy.context.view_layer.objects.active = p
        bpy.ops.object.transform_apply(rotation=True)
    for p in parts: K.join(shell, p)
    return shell

# ---------------------------------------------------------------- low-poly cloth limbs
def lo_limbs():
    L.NA, L.NL = 8, 6
    out = []
    for name, prof in (('sleeve', L.p_sleeve), ('pant', L.p_pant), ('pantL', L.p_pantL)):
        ob = L.loft(name + 'Lo', prof)
        K.decimate(ob, .34)
        out.append(ob)
    return out

def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    hm = helmet(); K.decimate(hm, .13)
    limbs = lo_limbs()
    gl, gr = B.hand(1), B.hand(-1); gl.name, gr.name = 'gloveL', 'gloveR'
    bu, bs = B.boot(); K.join(bu, bs); bu.name = 'boot'
    for ob, r in ((gl, .012), (gr, .012), (bu, .03)): K.decimate(ob, r)
    parts = [hm] + limbs + [gl, gr, bu]
    for ob in parts:
        print(ob.name, sum(len(p.vertices) - 2 for p in ob.data.polygons), 'tris')
        ob.hide_render = True
    for ob in parts:
        ob.hide_render = False; K.bake_ao([ob], samples=32); ob.hide_render = True
    kit = {o.name: K.pack(o) for o in parts}
    for o in limbs: kit[o.name]['R'] = L.R
    js = ('// Generated by tools/blender/troopkit.py in Blender ' + bpy.app.version_string + '. Do not edit by hand.\n'
          '// Low-poly trooper parts (high-cut helmet, cloth limbs, gloves, boot) with baked ambient occlusion.\n'
          'export const TROOP=' + json.dumps(kit, separators=(',', ':')) + ';\n')
    with open(os.path.join(K.ROOT, 'js', 'chars3d', 'troop.js'), 'w') as f: f.write(js)
    print('troop.js', len(js) // 1024, 'KB')
    out = os.environ.get('TROOP_BLEND')
    if out: bpy.ops.wm.save_as_mainfile(filepath=out)

if __name__ == '__main__':
    main()
