# Pixel Arcade boot-screen token, rendered in Blender (bpy 5.x):
#   python3 tools/blender/bootkit_coin.py <fontdir> <outdir>
# A brass arcade token (26 mm, reeded edge, raised rim) with struck lettering, "PIXEL ARCADE" over the top,
# "GOOD FOR ONE PLAY" under the bottom and a pixel joystick in the field. Cycles renders it with a studio HDRI and
# a soft key light, darkens the recesses with an ambient-occlusion tarnish and roughens it with fine scratches.
# Output: FRAMES spin frames (0..180 degrees about the vertical axis; both faces carry the same die, so a half turn
# loops) as PNGs with alpha, which tools/bootsheet.py packs into img/boot/coin.webp.
import bpy, bmesh, sys, os, math
from mathutils import Vector

FONT_DIR, OUT = sys.argv[-2], sys.argv[-1]
FRAMES = int(os.environ.get("FRAMES", 18)); RES = int(os.environ.get("RES", 224))
R, TH = 0.013, 0.0019          # radius, thickness (m)
os.makedirs(OUT, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene

def link(ob):
    sc.collection.objects.link(ob); return ob

def sel_only(ob):
    for o in sc.objects: o.select_set(False)
    ob.select_set(True); bpy.context.view_layer.objects.active = ob

# ---------- materials ----------
def brass():
    m = bpy.data.materials.new('brass'); m.use_nodes = True
    nt = m.node_tree; N = nt.nodes; L = nt.links
    bs = N['Principled BSDF']
    bs.inputs['Metallic'].default_value = 1.0
    ao = N.new('ShaderNodeAmbientOcclusion'); ao.inputs['Distance'].default_value = 0.0006; ao.samples = 32; ao.only_local = True
    ramp = N.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].position = 0.35; ramp.color_ramp.elements[0].color = (0.30, 0.20, 0.07, 1)   # tarnish in recesses
    ramp.color_ramp.elements[1].position = 0.95; ramp.color_ramp.elements[1].color = (0.96, 0.70, 0.30, 1)   # polished brass
    L.new(ao.outputs['AO'], ramp.inputs['Fac'])
    # mottled patina
    tc = N.new('ShaderNodeTexCoord')
    nz = N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 260; nz.inputs['Detail'].default_value = 2
    L.new(tc.outputs['Object'], nz.inputs['Vector'])
    mix = N.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'; mix.inputs['Factor'].default_value = 0.0
    L.new(ramp.outputs['Color'], mix.inputs[6])
    L.new(nz.outputs['Color'], mix.inputs[7])
    L.new(mix.outputs[2], bs.inputs['Base Color'])
    # roughness: polished high points, duller recesses, plus scratches
    sc_ = N.new('ShaderNodeTexWave'); sc_.wave_type = 'RINGS'; sc_.rings_direction = 'Y'; sc_.inputs['Scale'].default_value = 60; sc_.inputs['Distortion'].default_value = 0.5
    sc_.inputs['Detail'].default_value = 0
    L.new(tc.outputs['Object'], sc_.inputs['Vector'])
    rr = N.new('ShaderNodeMapRange'); rr.inputs['To Min'].default_value = 0.17; rr.inputs['To Max'].default_value = 0.23
    L.new(sc_.outputs['Fac'], rr.inputs['Value'])
    inv = N.new('ShaderNodeMath'); inv.operation = 'MULTIPLY_ADD'
    L.new(ao.outputs['AO'], inv.inputs[0]); inv.inputs[1].default_value = -0.18; inv.inputs[2].default_value = 0.18
    add = N.new('ShaderNodeMath'); add.operation = 'ADD'
    L.new(rr.outputs['Result'], add.inputs[0]); L.new(inv.outputs['Value'], add.inputs[1])
    fn = N.new('ShaderNodeTexNoise'); fn.inputs['Scale'].default_value = 4000; fn.inputs['Detail'].default_value = 1
    L.new(tc.outputs['Object'], fn.inputs['Vector'])
    fr = N.new('ShaderNodeMapRange'); fr.inputs['To Min'].default_value = -0.03; fr.inputs['To Max'].default_value = 0.04
    L.new(fn.outputs['Fac'], fr.inputs['Value'])
    add2 = N.new('ShaderNodeMath'); add2.operation = 'ADD'
    L.new(add.outputs['Value'], add2.inputs[0]); L.new(fr.outputs['Result'], add2.inputs[1])
    L.new(add2.outputs['Value'], bs.inputs['Roughness'])
    bump = N.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = 0.015; bump.inputs['Distance'].default_value = 0.00002
    L.new(nz.outputs['Fac'], bump.inputs['Height'])
    return m

MAT = brass()

# ---------- coin body: lathe profile (rim, sunk field) with a reeded edge ----------
# profile (radius, half-height) from the centre outwards on the front face; mirrored for the back
FIELD = TH * 0.36; RIM = TH * 0.5
prof = [(0, FIELD), (R * 0.80, FIELD), (R * 0.84, FIELD * 1.02), (R * 0.86, RIM * 0.97), (R * 0.93, RIM),
        (R * 0.97, RIM * 0.96), (R * 0.995, RIM * 0.86)]
SEG, REEDS = 360, 120
bm = bmesh.new()
rings = []
full = prof + [(R, RIM * 0.62), (R, -RIM * 0.62)] + [(r, -h) for (r, h) in reversed(prof)]
for (r, h) in full:
    ring = []
    for i in range(SEG):
        a = i / SEG * math.tau
        rr = r
        if abs(r - R) < 1e-9:   # reeding on the edge band
            rr = R - 0.00011 * (0.5 + 0.5 * math.cos(a * REEDS)) ** 2
        ring.append(bm.verts.new((rr * math.cos(a), h, rr * math.sin(a))))
    rings.append(ring)
for k in range(len(rings) - 1):
    A, B = rings[k], rings[k + 1]
    for i in range(SEG):
        j = (i + 1) % SEG
        if full[k][0] == 0 or full[k + 1][0] == 0:
            continue
        bm.faces.new((A[i], A[j], B[j], B[i]))
# caps at the centre
for idx in (0, len(rings) - 1):
    c = bm.verts.new((0, full[idx][1], 0))
    ring = rings[idx + 1] if idx == 0 else rings[idx - 1]
    for i in range(SEG):
        j = (i + 1) % SEG
        f = (c, ring[i], ring[j]) if idx == len(rings) - 1 else (c, ring[j], ring[i])
        bm.faces.new(f)
bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-7)
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
me = bpy.data.meshes.new('coin'); bm.to_mesh(me); bm.free()
for p in me.polygons: p.use_smooth = True
coin = link(bpy.data.objects.new('coin', me)); coin.data.materials.append(MAT)

# ---------- struck relief on both faces ----------
font_b = bpy.data.fonts.load(os.path.join(FONT_DIR, 'atkinson-next-800.ttf'))
RELIEF = TH * 0.15

def letter(ch, size, ang, rad, up_in):
    cu = bpy.data.curves.new('t', 'FONT'); cu.body = ch; cu.font = font_b; cu.size = size
    cu.align_x = 'CENTER'; cu.align_y = 'CENTER'; cu.extrude = RELIEF / 2; cu.bevel_depth = RELIEF * 0.18; cu.bevel_resolution = 2
    ob = link(bpy.data.objects.new('t', cu))
    ob.rotation_euler = (math.pi / 2, ang + (math.pi if up_in else 0), 0)
    ob.location = (rad * math.sin(ang), -(FIELD + RELIEF / 2), rad * math.cos(ang))
    return ob

def arc_text(txt, size, rad, span, bottom=False):
    obs = []
    n = len(txt)
    for i, ch in enumerate(txt):
        if ch == ' ': continue
        t = (i - (n - 1) / 2) / max(1, n - 1)
        obs.append(letter(ch, size, (math.pi - t * span) if bottom else t * span, rad, bottom))
    return obs

def pixel_icon():
    # pixel joystick: ball, shaft and base on an 11x11 grid, each pixel a softly bevelled tile
    G = ["...#####...",
         "..#######..",
         "..#######..",
         "..#######..",
         "...#####...",
         ".....#.....",
         ".....#.....",
         ".....#.....",
         "..#######..",
         ".#########.",
         ".#########."]
    s = R * 0.072
    bm = bmesh.new()
    for r, row in enumerate(G):
        for c, ch in enumerate(row):
            if ch != '#': continue
            x0 = (c - 5.5) * s; z0 = (5.5 - r) * s - s * 0.2
            vs = [bm.verts.new((x0 + dx * s, 0, z0 - dz * s)) for dx, dz in ((0, 0), (0, 1), (1, 1), (1, 0))]
            bm.faces.new(vs)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=s * 0.01)
    inner = [e for e in bm.edges if len(e.link_faces) == 2]
    bmesh.ops.dissolve_edges(bm, edges=inner, use_verts=False)
    for f in bm.faces: f.normal_update()
    ext = bmesh.ops.extrude_face_region(bm, geom=list(bm.faces))
    vs = [g for g in ext['geom'] if isinstance(g, bmesh.types.BMVert)]
    bmesh.ops.translate(bm, verts=vs, vec=(0, -RELIEF, 0))
    bmesh.ops.translate(bm, verts=list(bm.verts), vec=(0, -FIELD + RELIEF * 0.02, 0))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new('icon'); bm.to_mesh(me); bm.free()
    ob = link(bpy.data.objects.new('icon', me))
    md = ob.modifiers.new('b', 'BEVEL'); md.width = RELIEF * 0.35; md.segments = 3; md.limit_method = 'ANGLE'
    obs = [ob]
    return obs

parts = []
parts += arc_text("PIXEL ARCADE", R * 0.17, R * 0.64, 1.85)
parts += arc_text("GOOD FOR ONE PLAY", R * 0.095, R * 0.69, 1.75, bottom=True)
parts += pixel_icon()
for side in (-1, 1):
    cu = bpy.data.curves.new('s', 'FONT'); cu.body = '*'; cu.font = font_b
    cu.size = R * 0.16; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'; cu.extrude = RELIEF / 2
    ob = link(bpy.data.objects.new('s', cu))
    a = side * math.pi / 2
    ob.rotation_euler = (math.pi / 2, 0, 0)
    ob.location = (R * 0.68 * math.sin(a), -(FIELD + RELIEF / 2), R * 0.68 * math.cos(a) - R * 0.03)
    parts.append(ob)
for ob in parts:
    sel_only(ob)
    if ob.type == 'FONT': bpy.ops.object.convert(target='MESH')
    for md in list(ob.modifiers): bpy.ops.object.modifier_apply(modifier=md.name)
    ob.data.materials.clear(); ob.data.materials.append(MAT)
for o in sc.objects: o.select_set(False)
for ob in parts: ob.select_set(True)
bpy.context.view_layer.objects.active = parts[0]
bpy.ops.object.join()
relief = bpy.context.active_object
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
back = relief.copy(); back.data = relief.data.copy(); link(back)
back.rotation_euler = (0, 0, math.pi)
for o in sc.objects: o.select_set(False)
for ob in (relief, back, coin): ob.select_set(True)
bpy.context.view_layer.objects.active = coin
bpy.ops.object.join()

# ---------- light, camera, world ----------
world = bpy.data.worlds.new('w'); sc.world = world; world.use_nodes = True
wn = world.node_tree.nodes; env = wn.new('ShaderNodeTexEnvironment')
import glob
hdr = glob.glob(os.path.join(os.path.dirname(bpy.__file__), '..', '..', '..', '**', 'studiolights', 'world', 'studio.exr'), recursive=True)
if not hdr:
    hdr = glob.glob('/usr/local/lib/python3*/*-packages/bpy/*/datafiles/studiolights/world/studio.exr')
env.image = bpy.data.images.load(hdr[0])
mp = wn.new('ShaderNodeMapping'); tco = wn.new('ShaderNodeTexCoord')
mp.inputs['Rotation'].default_value = (0, 0, math.radians(float(os.environ.get('HROT', 120))))
world.node_tree.links.new(tco.outputs['Generated'], mp.inputs['Vector'])
world.node_tree.links.new(mp.outputs['Vector'], env.inputs['Vector'])
world.node_tree.links.new(env.outputs['Color'], wn['Background'].inputs['Color'])
wn['Background'].inputs['Strength'].default_value = float(os.environ.get('WS', 0.12))

def area(name, loc, size, power, col):
    ld = bpy.data.lights.new(name, 'AREA'); ld.size = size; ld.energy = power; ld.color = col
    ob = link(bpy.data.objects.new(name, ld)); ob.location = loc
    d = Vector((0, 0, 0)) - Vector(loc); ob.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    return ob
area('key', (-0.16, -0.07, 0.12), 0.06, 7.0, (1, 0.94, 0.85))
area('rim', (0.10, 0.06, 0.06), 0.05, 5.0, (1.0, 0.55, 0.25))
area('fill', (0.12, -0.10, -0.06), 0.05, 1.2, (0.75, 0.85, 1.0))

cam = link(bpy.data.objects.new('cam', bpy.data.cameras.new('cam')))
cam.data.type = 'ORTHO'; cam.data.ortho_scale = R * 2.14
cam.location = (0, -0.3, 0); cam.rotation_euler = (math.pi / 2, 0, 0); sc.camera = cam

sc.render.engine = 'CYCLES'; sc.cycles.samples = 96; sc.cycles.use_denoising = True
sc.cycles.device = 'CPU'
sc.render.film_transparent = True
sc.render.resolution_x = sc.render.resolution_y = RES
sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = float(os.environ.get('EXP', 0.5))

coin.rotation_mode = 'ZXY'
START = float(os.environ.get('START', 0))
for f in range(FRAMES):
    coin.rotation_euler = (math.radians(-10), 0, math.radians(START + 180 * f / FRAMES))
    sc.render.filepath = os.path.join(OUT, 'coin%02d.png' % f)
    bpy.ops.render.render(write_still=True)
print('done')
