# Pixel Arcade boot-screen cabinet, rendered in Blender (bpy 5.x):
#   python3 tools/blender/bootkit_cab.py <fontdir> <outdir>
# A full-size upright arcade cabinet seen straight on through an orthographic camera (so it reads as a flat, 2D
# machine), modelled from real parts: laminated side panels with orange T-molding, a backlit marquee, a tilted CRT
# bezel, a sloped two-player control panel with ball-top sticks and concave buttons, and a brushed-steel coin door
# with two lit coin entries, a lock and coin-return flaps. Cycles renders it over a transparent floor that keeps the
# contact shadow. Writes cab.png (RGBA) and cab.json: the screen, marquee, coin slot and coin button rectangles as
# fractions of the image, which js/boot.js uses to drop the coin into the slot and to draw on the screen.
import bpy, bmesh, sys, os, math, json
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
from PIL import Image, ImageDraw, ImageFont, ImageFilter

FONT_DIR, OUT = sys.argv[-2], sys.argv[-1]
os.makedirs(OUT, exist_ok=True)
RX, RY = int(os.environ.get('RX', 1080)), int(os.environ.get('RY', 1920))
SAMPLES = int(os.environ.get('SAMPLES', 128))

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene

def link(ob):
    sc.collection.objects.link(ob); return ob

# ---------------- textures (PIL) ----------------
def font(name, size):
    return ImageFont.truetype(os.path.join(FONT_DIR, name), size)

def marquee_tex():
    W, H = 2048, 560
    im = Image.new('RGB', (W, H), (14, 10, 22))
    d = ImageDraw.Draw(im)
    # sunburst rays from a low horizon
    cx, cy = W // 2, int(H * 1.05)
    for i in range(36):
        a0 = math.pi + i * math.pi / 36; a1 = a0 + math.pi / 72
        col = (60, 22, 30) if i % 2 else (30, 12, 34)
        d.polygon([(cx, cy), (cx + 2600 * math.cos(a0), cy + 2600 * math.sin(a0)), (cx + 2600 * math.cos(a1), cy + 2600 * math.sin(a1))], fill=col)
    # horizon glow + grid floor
    glow = Image.new('L', (W, H), 0); g = ImageDraw.Draw(glow)
    g.ellipse((cx - 900, cy - 520, cx + 900, cy + 320), fill=200)
    glow = glow.filter(ImageFilter.GaussianBlur(90))
    im = Image.composite(Image.new('RGB', (W, H), (255, 96, 20)), im, glow.point(lambda v: int(v * 0.55)))
    d = ImageDraw.Draw(im)
    for k in range(1, 9):
        y = int(H * 0.80 + (k ** 1.7) * 3.2)
        d.line((0, y, W, y), fill=(255, 120, 40), width=2)
    for k in range(-14, 15):
        d.line((cx + k * 30, int(H * 0.80), cx + k * 210, H), fill=(255, 120, 40), width=2)
    d.rectangle((0, int(H * 0.80) - 3, W, int(H * 0.80)), fill=(255, 190, 120))
    # chrome lettering with a dark outline and an orange drop
    f = font('anton-400.ttf', 300)
    txt = 'PIXEL ARCADE'
    bb = d.textbbox((0, 0), txt, font=f); tw, th = bb[2] - bb[0], bb[3] - bb[1]
    x, y = (W - tw) // 2 - bb[0], int(H * 0.40) - th // 2 - bb[1]
    sh = Image.new('L', (W, H), 0); ImageDraw.Draw(sh).text((x + 14, y + 16), txt, font=f, fill=255)
    im.paste((150, 30, 0), mask=sh)
    ol = Image.new('L', (W, H), 0); ImageDraw.Draw(ol).text((x, y), txt, font=f, fill=255, stroke_width=12, stroke_fill=255)
    im.paste((10, 8, 16), mask=ol)
    m = Image.new('L', (W, H), 0); ImageDraw.Draw(m).text((x, y), txt, font=f, fill=255)
    grad = Image.new('RGB', (W, H))
    gd = ImageDraw.Draw(grad)
    top, bot = y + bb[1], y + bb[3]
    for yy in range(H):
        t = min(1, max(0, (yy - top) / max(1, bot - top)))
        if t < 0.48: c = (int(255 - 40 * t), int(250 - 60 * t), int(240 - 90 * t))
        elif t < 0.52: c = (70, 40, 30)
        else:
            u = (t - 0.52) / 0.48; c = (int(255 - 20 * u), int(150 - 80 * u), int(40 - 30 * u))
        gd.line((0, yy, W, yy), fill=c)
    im.paste(grad, mask=m)
    small = font('jetbrains-mono-700.ttf', 46)
    s2 = 'INSERT COIN  \u2022  1 PLAY PER TOKEN  \u2022  600 GAMES'
    bb = d.textbbox((0, 0), s2, font=small)
    ImageDraw.Draw(im).text(((W - bb[2]) // 2, int(H * 0.86)), s2, font=small, fill=(255, 236, 210))
    p = os.path.join(OUT, '_marquee.png'); im.save(p); return p

def panel_tex():
    W, H = 1400, 560
    im = Image.new('RGB', (W, H), (22, 22, 28))
    d = ImageDraw.Draw(im)
    # diagonal speed stripes
    for i, c in enumerate(((255, 77, 0), (255, 140, 30), (255, 190, 60))):
        o = 120 + i * 46
        d.polygon([(W - 520 + o, 0), (W - 470 + o, 0), (W - 760 + o, H), (W - 810 + o, H)], fill=c)
        d.polygon([(o - 60, 0), (o - 10, 0), (o - 300, H), (o - 350, H)], fill=c)
    f = font('jetbrains-mono-700.ttf', 38)
    d.text((70, H - 80), '1 PLAYER', font=f, fill=(230, 230, 236))
    d.text((W - 300, H - 80), '2 PLAYER', font=f, fill=(230, 230, 236))
    # speckled laminate grain
    im = im.filter(ImageFilter.GaussianBlur(0.6))
    p = os.path.join(OUT, '_panel.png'); im.save(p); return p

def label_tex(txt, bg, fg):
    W, H = 256, 160
    im = Image.new('RGB', (W, H), bg); d = ImageDraw.Draw(im)
    f = font('jetbrains-mono-700.ttf', 58)
    bb = d.textbbox((0, 0), txt, font=f)
    d.text(((W - bb[2] - bb[0]) // 2, (H - bb[3] - bb[1]) // 2 - 6), txt, font=f, fill=fg)
    p = os.path.join(OUT, '_lbl.png'); im.save(p); return p

# ---------------- materials ----------------
def mat(name, col, rough=0.5, metal=0.0, emit=None, estr=0.0, coat=0.0, tex=None, aniso=0.0, trans=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    N = m.node_tree.nodes; L = m.node_tree.links; b = N['Principled BSDF']
    b.inputs['Base Color'].default_value = (*col, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if coat: b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = 0.05
    if aniso: b.inputs['Anisotropic'].default_value = aniso
    if trans: b.inputs['Transmission Weight'].default_value = trans
    if tex:
        it = N.new('ShaderNodeTexImage'); it.image = bpy.data.images.load(tex)
        L.new(it.outputs['Color'], b.inputs['Base Color'])
        if emit == 'tex':
            L.new(it.outputs['Color'], b.inputs['Emission Color'])
    if emit and emit != 'tex':
        b.inputs['Emission Color'].default_value = (*emit, 1)
    if estr: b.inputs['Emission Strength'].default_value = estr
    # fine surface grain for non-glass parts
    if rough > 0.2 and not tex:
        tc = N.new('ShaderNodeTexCoord'); nz = N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 900
        L.new(tc.outputs['Object'], nz.inputs['Vector'])
        bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = 0.04
        L.new(nz.outputs['Fac'], bp.inputs['Height']); L.new(bp.outputs['Normal'], b.inputs['Normal'])
    return m

LAM = mat('laminate', (0.010, 0.010, 0.013), rough=0.5, coat=0.35)
TMOLD = mat('tmold', (1.0, 0.16, 0.0), rough=0.28, coat=0.6)
KICK = mat('kick', (0.03, 0.03, 0.035), rough=0.55, metal=0.6)
STEEL = mat('steel', (0.62, 0.63, 0.66), rough=0.30, metal=1.0, aniso=0.7)
CHROME = mat('chrome', (0.9, 0.9, 0.92), rough=0.06, metal=1.0)
SLOT = mat('slot', (0.0, 0.0, 0.0), rough=0.9)
BEZEL = mat('bezel', (0.012, 0.012, 0.016), rough=0.2, coat=0.4)
GLASS = mat('crt', (0.004, 0.006, 0.010), rough=0.04, coat=1.0, emit=(0.02, 0.04, 0.07), estr=0.6)
TRIM = mat('trim', (0.75, 0.76, 0.78), rough=0.22, metal=1.0)
MARQ = mat('marquee', (1, 1, 1), rough=0.3, emit='tex', estr=2.4, tex=marquee_tex())
PANEL = mat('panel', (1, 1, 1), rough=0.35, coat=0.5, tex=panel_tex())
BLACK = mat('black', (0.01, 0.01, 0.012), rough=0.6)
ORANGE_LINE = mat('oline', (1.0, 0.30, 0.0), rough=0.5, emit=(1.0, 0.3, 0.0), estr=0.3)
COINBTN = mat('coinbtn', (1.0, 0.30, 0.04), rough=0.25, emit='tex', estr=float(os.environ.get('BTN', 3.0)), tex=label_tex('1 PLAY', (255, 110, 20), (90, 20, 0)))
BALL = mat('ball', (0.75, 0.02, 0.02), rough=0.12, coat=1.0)
BTN = [mat('b%d' % i, c, rough=0.18, coat=1.0) for i, c in enumerate(
    [(0.8, 0.02, 0.02), (0.95, 0.75, 0.02), (0.02, 0.25, 0.9), (0.03, 0.6, 0.1), (0.85, 0.85, 0.86), (1.0, 0.3, 0.0)])]
START = mat('start', (1, 0.95, 0.85), rough=0.3, emit=(1, 0.9, 0.7), estr=1.6)

# ---------------- helpers ----------------
def box(name, size, loc, m, bevel=0.002, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    ob = bpy.context.active_object; ob.name = name; ob.scale = size
    bpy.ops.object.transform_apply(scale=True)
    if bevel:
        md = ob.modifiers.new('bv', 'BEVEL'); md.width = bevel; md.segments = 3
    ob.data.materials.append(m)
    return ob

def cyl(name, r, h, loc, m, rot=(math.pi / 2, 0, 0), verts=48, bevel=0.0):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=h, location=loc, rotation=rot, vertices=verts)
    ob = bpy.context.active_object; ob.name = name
    if bevel:
        md = ob.modifiers.new('bv', 'BEVEL'); md.width = bevel; md.segments = 3
    bpy.ops.object.shade_smooth()
    ob.data.materials.append(m)
    return ob

def prism(name, pts, x0, x1, m, bevel=0.0):
    # extrude a (y, z) polygon between x0 and x1
    bm = bmesh.new()
    a = [bm.verts.new((x0, y, z)) for (y, z) in pts]
    b = [bm.verts.new((x1, y, z)) for (y, z) in pts]
    bm.faces.new(a[::-1]); bm.faces.new(b)
    n = len(pts)
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((a[i], a[j], b[j], b[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    ob = link(bpy.data.objects.new(name, me))
    if bevel:
        md = ob.modifiers.new('bv', 'BEVEL'); md.width = bevel; md.segments = 3; md.limit_method = 'ANGLE'
    ob.data.materials.append(m)
    return ob

# ---------------- the cabinet ----------------
W = 0.66; ST = 0.019
FRONT = [(-0.28, 0.00), (-0.28, 0.80), (-0.50, 0.84), (-0.50, 0.90), (-0.22, 0.97), (-0.14, 1.52), (-0.22, 1.56), (-0.27, 1.82)]
SIDE = FRONT + [(0.42, 1.82), (0.42, 0.00)]
for s in (-1, 1):
    x = s * (W / 2 + ST / 2)
    prism('side', SIDE, x - ST / 2, x + ST / 2, LAM, bevel=0.002)
    # T-molding along the front edge: a rounded strip just proud of the panel edge
    cu = bpy.data.curves.new('tm', 'CURVE'); cu.dimensions = '3D'
    sp = cu.splines.new('POLY'); sp.points.add(len(FRONT) - 1)
    for i, (y, z) in enumerate(FRONT):
        sp.points[i].co = (x, y - 0.002, z, 1)
    cu.bevel_depth = 0.0105; cu.bevel_resolution = 4
    ob = link(bpy.data.objects.new('tm', cu)); ob.data.materials.append(TMOLD)

IX0, IX1 = -W / 2, W / 2
# kick plate and lower front
box('kick', (W, 0.01, 0.08), (0, -0.265, 0.04), KICK, 0.001)
prism('lower', [(-0.28, 0.08), (-0.28, 0.80), (0.0, 0.80), (0.0, 0.08)], IX0, IX1, LAM, bevel=0.0)
# control panel block + overlay
prism('cpbox', [(-0.28, 0.80), (-0.50, 0.84), (-0.50, 0.90), (-0.22, 0.97), (-0.1, 0.97), (-0.1, 0.80)], IX0, IX1, BLACK, bevel=0.003)
bm = bmesh.new()
p = [bm.verts.new(v) for v in ((IX0, -0.499, 0.9005), (IX1, -0.499, 0.9005), (IX1, -0.221, 0.9705), (IX0, -0.221, 0.9705))]
f = bm.faces.new(p); uv = bm.loops.layers.uv.new()
for l, c in zip(f.loops, ((0, 0), (1, 0), (1, 1), (0, 1))): l[uv].uv = c
me = bpy.data.meshes.new('cpov'); bm.to_mesh(me); bm.free()
ov = link(bpy.data.objects.new('cpov', me)); ov.data.materials.append(PANEL)
ov.location.z += 0.0015
# CP front edge trim
box('cptrim', (W, 0.006, 0.065), (0, -0.503, 0.87), TRIM, 0.002)
TILT = math.atan2(0.07, 0.28)
def on_cp(x, u, lift=0.0):
    y = -0.50 + 0.28 * u; z = 0.90 + 0.07 * u
    n = Vector((0, -math.sin(TILT), math.cos(TILT)))
    return Vector((x, y, z)) + n * lift
def stick(x, u):
    base = on_cp(x, u)
    cyl('washer', 0.022, 0.003, base + Vector((0, 0, 0.0015)), BLACK, rot=(TILT, 0, 0))
    cyl('shaft', 0.0045, 0.065, on_cp(x, u, 0.033), CHROME, rot=(TILT, 0, 0), verts=24)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.0185, location=on_cp(x, u, 0.072), segments=48, ring_count=24)
    b = bpy.context.active_object; bpy.ops.object.shade_smooth(); b.data.materials.append(BALL)
def button(x, u, m):
    cyl('bz', 0.0155, 0.008, on_cp(x, u, 0.004), BLACK, rot=(TILT, 0, 0), bevel=0.002)
    cyl('pl', 0.0118, 0.010, on_cp(x, u, 0.007), m, rot=(TILT, 0, 0), bevel=0.003)
for side, sx in ((0, -0.205), (1, 0.075)):
    stick(sx, 0.45)
    for r in range(2):
        for c in range(3):
            button(sx + 0.065 + c * 0.034 + r * 0.006, 0.62 - r * 0.30, BTN[c + 3 * r])
cyl('start1', 0.009, 0.008, on_cp(-0.035, 0.82, 0.004), START, rot=(TILT, 0, 0), bevel=0.002)
cyl('start2', 0.009, 0.008, on_cp(0.035, 0.82, 0.004), START, rot=(TILT, 0, 0), bevel=0.002)
# screen bezel (tilted back) with a CRT behind a recessed opening
A = Vector((0, -0.22, 0.97)); B = Vector((0, -0.14, 1.52))
up = (B - A).normalized(); nrm = Vector((0, -up.z, up.y))
BT = math.atan2(B.y - A.y, B.z - A.z)
L_ = (B - A).length
bez = box('bezel', (W, 0.012, L_), (A + B) / 2 + nrm * 0.0, BEZEL, 0.002, rot=(-BT, 0, 0))
SW, SH = 0.50, 0.38
SC = A + up * (L_ * 0.5) - nrm * 0.01
# carve the opening
cut = box('cut', (SW, 0.08, SH), SC, BLACK, 0, rot=(-BT, 0, 0))
md = bez.modifiers.new('cut', 'BOOLEAN'); md.object = cut; md.operation = 'DIFFERENCE'
bpy.context.view_layer.objects.active = bez
for m_ in list(bez.modifiers):
    bpy.ops.object.modifier_apply(modifier=m_.name)
cut.hide_render = True; cut.hide_viewport = True
crt = box('crt', (SW + 0.02, 0.01, SH + 0.02), SC - nrm * 0.012, GLASS, 0.0, rot=(-BT, 0, 0))
# thin orange frame printed round the opening
for (w, h, o) in ((SW + 0.034, 0.004, (0, (SH + 0.026) / 2)), (SW + 0.034, 0.004, (0, -(SH + 0.026) / 2)),
                  (0.004, SH + 0.03, ((SW + 0.03) / 2, 0)), (0.004, SH + 0.03, (-(SW + 0.03) / 2, 0))):
    c = SC + nrm * 0.0165 + up * o[1] + Vector((o[0], 0, 0))
    box('fr', (w, 0.001, h), c, ORANGE_LINE, 0, rot=(-BT, 0, 0))
# speaker grilles above the screen
for sx in (-0.2, 0.2):
    c = A + up * (L_ * 0.935) + nrm * 0.0065 + Vector((sx, 0, 0))
    for k in range(5):
        box('gr', (0.10, 0.002, 0.0035), c + up * ((k - 2) * 0.008), BLACK, 0, rot=(-BT, 0, 0))
# marquee: lit box tilted forward, aluminium retainers top and bottom
MA = Vector((0, -0.22, 1.56)); MB = Vector((0, -0.27, 1.82))
mup = (MB - MA).normalized(); mn = Vector((0, -mup.z, mup.y)); MT = math.atan2(MB.y - MA.y, MB.z - MA.z)
ML = (MB - MA).length
mq = box('marq', (W, 0.01, ML * 0.86), (MA + MB) / 2 + mn * 0.004, MARQ, 0, rot=(-MT, 0, 0))
bm = bmesh.new(); bm.from_mesh(mq.data); uvl = bm.loops.layers.uv.verify()
z0 = min(v.co.z for v in bm.verts); z1 = max(v.co.z for v in bm.verts)
print('marquee z', z0, z1)
for f in bm.faces:
    for l in f.loops:
        co = l.vert.co
        l[uvl].uv = ((co.x + W / 2) / W, (co.z - z0) / (z1 - z0))
bm.to_mesh(mq.data); bm.free()
for t in (0.035, 0.965):
    box('ret', (W, 0.016, 0.03), MA + mup * (ML * t) + mn * 0.008, TRIM, 0.003, rot=(-MT, 0, 0))
box('topcap', (W, 0.69, 0.02), (0, 0.075, 1.81), LAM, 0.002)
box('bezcap', (W, 0.09, 0.012), (0, -0.18, 1.545), BLACK, 0.002)

# ---------------- coin door ----------------
DZ = 0.50; DY = -0.288
box('door', (0.30, 0.012, 0.36), (0, DY, DZ), STEEL, 0.004)
box('doorframe', (0.322, 0.006, 0.382), (0, DY + 0.006, DZ), BLACK, 0.002)
for sx in (-0.137, 0.137):
    for sz in (-0.167, 0.167):
        cyl('screw', 0.0045, 0.004, (sx, DY - 0.007, DZ + sz), CHROME, verts=24, bevel=0.0012)
slots = []
for sx in (-0.07, 0.07):
    box('mech', (0.078, 0.010, 0.118), (sx, DY - 0.010, DZ + 0.085), CHROME, 0.003)
    # coin slot: a dark vertical slit in a small raised boss
    box('boss', (0.026, 0.008, 0.050), (sx, DY - 0.018, DZ + 0.115), CHROME, 0.004)
    box('slit', (0.0042, 0.02, 0.034), (sx, DY - 0.018, DZ + 0.115), SLOT, 0.0)
    slots.append(Vector((sx, DY - 0.022, DZ + 0.115)))
    # lit coin button with its label
    bt = box('coinbtn', (0.050, 0.010, 0.034), (sx, DY - 0.019, DZ + 0.058), COINBTN, 0.003)
    bm = bmesh.new(); bm.from_mesh(bt.data); uvl = bm.loops.layers.uv.verify()
    for f in bm.faces:
        for l in f.loops:
            co = l.vert.co
            l[uvl].uv = ((co.x - sx + 0.025) / 0.05, (co.z - DZ - 0.058 + 0.017) / 0.034)
    bm.to_mesh(bt.data); bm.free()
    # coin return flap
    box('ret', (0.064, 0.012, 0.044), (sx, DY - 0.010, DZ - 0.10), CHROME, 0.004)
    box('retmouth', (0.048, 0.02, 0.018), (sx, DY - 0.012, DZ - 0.112), SLOT, 0.002)
cyl('lock', 0.013, 0.008, (0, DY - 0.010, DZ - 0.03), CHROME, bevel=0.002)
box('key', (0.0025, 0.01, 0.012), (0, DY - 0.015, DZ - 0.03), SLOT, 0)
# light from the coin buttons onto the door
for s_ in slots:
    ld = bpy.data.lights.new('cl', 'POINT'); ld.energy = 0.25; ld.color = (1, 0.45, 0.1); ld.shadow_soft_size = 0.02
    o = link(bpy.data.objects.new('cl', ld)); o.location = s_ + Vector((0, -0.03, -0.06))

# ---------------- floor, lights, camera ----------------
bpy.ops.mesh.primitive_plane_add(size=3, location=(0, 0, 0))
fl = bpy.context.active_object; fl.is_shadow_catcher = True

def area(name, loc, size, power, col, target=(0, 0, 0.9), shape='RECTANGLE', sy=None):
    ld = bpy.data.lights.new(name, 'AREA'); ld.size = size; ld.energy = power; ld.color = col
    if sy: ld.shape = shape; ld.size_y = sy
    ob = link(bpy.data.objects.new(name, ld)); ob.location = loc
    d = Vector(target) - Vector(loc); ob.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    return ob
area('key', (-1.6, -2.4, 2.6), 1.6, 170, (1.0, 0.95, 0.9))
area('fill', (1.8, -2.2, 1.2), 1.2, 35, (0.75, 0.85, 1.0))
area('rimL', (-1.4, 1.2, 1.4), 0.5, 260, (0.3, 0.75, 1.0))
area('rimR', (1.4, 1.0, 1.6), 0.5, 300, (1.0, 0.45, 0.15))
# fluorescent under the marquee and the CRT's glow on the control panel
area('marqlight', (0, -0.45, 1.62), 0.5, 25, (1.0, 0.75, 0.6), target=(0, -0.35, 0.9), shape='RECTANGLE', sy=0.06)
area('crtglow', (0, -0.30, 1.20), 0.45, 8, (0.45, 0.65, 1.0), target=(0, -0.45, 0.9), shape='RECTANGLE', sy=0.3)

world = bpy.data.worlds.new('w'); sc.world = world; world.use_nodes = True
world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.012, 0.013, 0.02, 1)
world.node_tree.nodes['Background'].inputs['Strength'].default_value = 1.0

PITCH = math.radians(float(os.environ.get('PITCH', 7)))
cam = link(bpy.data.objects.new('cam', bpy.data.cameras.new('cam')))
cam.data.type = 'ORTHO'; cam.data.ortho_scale = 2.02
LOOK = Vector((0, 0, 0.93))
cam.location = LOOK + Vector((0, -6 * math.cos(PITCH), 6 * math.sin(PITCH)))
cam.rotation_euler = (math.pi / 2 - PITCH, 0, 0)
sc.camera = cam

sc.render.engine = 'CYCLES'; sc.cycles.samples = SAMPLES; sc.cycles.use_denoising = True; sc.cycles.device = 'CPU'
sc.render.film_transparent = True
sc.render.resolution_x, sc.render.resolution_y = RX, RY
sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'
sc.view_settings.exposure = float(os.environ.get('EXP', 0))

# ---------------- anchors for the page ----------------
bpy.context.view_layer.update()
def px(v):
    p = world_to_camera_view(sc, cam, Vector(v)); return [round(p.x, 5), round(1 - p.y, 5)]
def rect(c, wv, hv):
    pts = [px(c + wv * sx + hv * sy) for sx in (-0.5, 0.5) for sy in (-0.5, 0.5)]
    xs = [p[0] for p in pts]; ys = [p[1] for p in pts]
    return [min(xs), min(ys), max(xs), max(ys)]
X = Vector((1, 0, 0))
meta = {
    'size': [RX, RY],
    'screen': rect(SC - nrm * 0.006, X * SW, up * SH),
    'marquee': rect((MA + MB) / 2 + mn * 0.01, X * W, mup * ML * 0.86),
    'slot': rect(slots[0], X * 0.0042, Vector((0, 0, 1)) * 0.034),
    'slot2': rect(slots[1], X * 0.0042, Vector((0, 0, 1)) * 0.034),
    'coinbtn': rect(Vector((-0.07, DY - 0.024, DZ + 0.058)), X * 0.05, Vector((0, 0, 1)) * 0.034),
    'coinbtn2': rect(Vector((0.07, DY - 0.024, DZ + 0.058)), X * 0.05, Vector((0, 0, 1)) * 0.034),
    'door': rect(Vector((0, DY, DZ)), X * 0.30, Vector((0, 0, 1)) * 0.36),
    'coin_m': 0.026,                       # token diameter in metres
    'm_per_frac_x': 2.02 * RX / RY,        # metres across the full image width
}
# DOOR=k renders only the coin-door region at k times the density (Cycles border + crop) for the zoomed-in shot
DOOR = float(os.environ.get('DOOR', 0))
if DOOR:
    REG = [0.335, 0.605, 0.665, 0.855]                    # x0, y0, x1, y1 as fractions from the top left
    sc.render.resolution_x, sc.render.resolution_y = int(RX * DOOR), int(RY * DOOR)
    sc.render.use_border = True; sc.render.use_crop_to_border = True
    sc.render.border_min_x, sc.render.border_max_x = REG[0], REG[2]
    sc.render.border_min_y, sc.render.border_max_y = 1 - REG[3], 1 - REG[1]
    meta['door_img'] = REG
    json.dump(meta, open(os.path.join(OUT, 'cab.json'), 'w'), indent=1)
    sc.render.filepath = os.path.join(OUT, 'door.png')
else:
    json.dump(meta, open(os.path.join(OUT, 'cab.json'), 'w'), indent=1)
    sc.render.filepath = os.path.join(OUT, 'cab.png')
bpy.ops.render.render(write_still=True)
print('done', meta)
