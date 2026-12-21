# Pixel Arcade plane kit, built in Blender (bpy 5.x):  python3 tools/blender/planekit.py  -> js/chars3d/planes.js
# Original aircraft for SKY LANCERS (sky/): a prop fighter (WREN), a twin-engine heavy fighter (BRUTE), a jet interceptor
# (STILETTO), a twin-jet strike aircraft (ANVIL), a four-engine heavy bomber (GRIZZLY) and a float seaplane (GULL).
# Every aircraft is split into rigid parts with the pivot on the hinge line, so the game can deflect ailerons, elevators
# and rudders, spin propellers, retract the landing gear, turn the pilot's head and tear wings off:
#   body, wingL/wingR (the outer wing panels, which can break off), ailL/ailR, stab (tailplane + fin), elevL/elevR, rud
#   (or rudL/rudR for twin fins), prop0.. (blades + spinner, spinning about the thrust line), gearL/gearR/gearN (legs with
#   the wheel, retracting about their hinge), canopy (glass), pilot (seated torso) and head (pivot at the neck).
# Shapes are lofted from real cross-sections: superelliptic fuselage frames and NACA-style airfoil sections for wings,
# tailplanes, fins and propeller blades. Each vertex carries a material class 'k' (paint, accent band, dark metal, rubber,
# bare metal, flight suit, skin, helmet, goggles) and Cycles bakes ambient occlusion into vertex colours ('a') with all of
# an aircraft's parts in place, gear down, so wing roots, cowls and wheel wells darken naturally.
# Blender axes while modelling: nose +Y, up +Z, right wing +X. Exported in three.js axes (x, z, -y): nose -Z, up +Y.
# Each part is exported relative to its pivot; META holds the pivots, hinge axes and the gameplay anchors (gun muzzles,
# wingtips, exhausts, jet nozzles, hardpoints, turret rings, the pilot's eye point and the hit spheres).
import bpy, bmesh, sys, os, math, json, base64, struct
from mathutils import Vector, Matrix
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import charkit as K

PAINT, ACC, DARK, RUBBER, METAL, SUIT, SKIN, HELM, GOGG = range(9)
TAU = math.pi * 2

def link(name, me):
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob

def apply_all(ob):
    bpy.context.view_layer.objects.active = ob
    for m in list(ob.modifiers):
        bpy.ops.object.modifier_apply(modifier=m.name)

def mk(name, verts, faces, k=PAINT, split=42, smooth=True):
    """mesh from raw data; k is a material class or a function of the vertex position; normals made consistent and
    hard edges split so wing tips, cowl lips and caps stay crisp."""
    me = bpy.data.meshes.new(name)
    me.from_pydata([Vector(v) for v in verts], [], faces)
    me.validate()
    bm = bmesh.new(); bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bm.to_mesh(me); bm.free()
    for f in me.polygons: f.use_smooth = smooth
    ob = link(name, me)
    if split:
        e = ob.modifiers.new('es', 'EDGE_SPLIT'); e.split_angle = math.radians(split)
        apply_all(ob)
    at = ob.data.attributes.new('k', 'FLOAT', 'POINT')
    for i, v in enumerate(ob.data.vertices):
        at.data[i].value = float(k(v.co) if callable(k) else k)
    return ob

def join(obs, name):
    obs = [o for o in obs if o]
    a = obs[0]
    if len(obs) > 1:
        bpy.ops.object.select_all(action='DESELECT')
        for o in obs: o.select_set(True)
        bpy.context.view_layer.objects.active = a
        bpy.ops.object.join()
    a.name = name; a.data.name = name
    return a

def loft(name, rings, k=PAINT, cap0=True, cap1=True, split=42, closed=True):
    V, F = [], []
    n = len(rings[0])
    for r in rings: V += [tuple(p) for p in r]
    for i in range(len(rings) - 1):
        for j in range(n if closed else n - 1):
            a = i * n + j; b = i * n + (j + 1) % n
            F.append((a, b, b + n, a + n))
    if cap0: F.append(tuple(reversed(range(n))))
    if cap1: F.append(tuple(range((len(rings) - 1) * n, len(rings) * n)))
    return mk(name, V, F, k, split)

# ---------------------------------------------------------------- shapes
def frame(y, w, ht, hb=None, zc=0.0, pw=2.4, n=20, x0=0.0, axis='y'):
    """superelliptic fuselage frame at station y: half-width w, height above / below the centre line ht / hb."""
    hb = ht if hb is None else hb
    out = []
    for j in range(n):
        a = j / n * TAU
        c, s = math.cos(a), math.sin(a)
        x = x0 + w * math.copysign(abs(c) ** (2 / pw), c)
        z = zc + (ht if s > 0 else hb) * math.copysign(abs(s) ** (2 / pw), s)
        out.append(Vector((x, y, z)) if axis == 'y' else Vector((x, z, y)))
    return out

def body(name, st, k=PAINT, n=20, x0=0.0, split=50):
    """st: (y, w, ht, hb, zc, pw) stations from nose to tail"""
    return loft(name, [frame(y, w, ht, hb, zc, pw, n, x0) for (y, w, ht, hb, zc, pw) in st], k, split=split)

def foil(a=0.0, b=1.0, t=.12, camber=.02, n=9):
    """closed airfoil loop for the chord slice [a, b]: (x along the chord, z) pairs"""
    yt = lambda x: 5 * t * (.2969 * math.sqrt(max(x, 0)) - .126 * x - .3516 * x * x + .2843 * x ** 3 - .1036 * x ** 4) + .0015
    yc = lambda x: camber * 4 * x * (1 - x)
    xs = [a + (b - a) * (1 - math.cos(math.pi * i / (n - 1))) / 2 for i in range(n)]
    up = [(x, yc(x) + yt(x)) for x in reversed(xs)]
    lo = [(x, yc(x) - yt(x)) for x in xs]
    if a == 0: lo = lo[1:]
    return up + lo

def surface(name, st, cd=(0, -1, 0), td=(0, 0, 1), a=0.0, b=1.0, camber=.02, k=PAINT, n=9, split=38):
    """a lifting surface lofted through stations (leading-edge point, chord, thickness ratio); cd is the chord direction,
    td the thickness direction. Returns the object and the hinge line (first, last) at chord fraction a."""
    cd, td = Vector(cd).normalized(), Vector(td).normalized()
    rings = []
    for (O, c, t) in st:
        O = Vector(O)
        rings.append([O + cd * (x * c) + td * (z * c) for (x, z) in foil(a, b, t, camber, n)])
    ob = loft(name, rings, k, split=split)
    hinge = [Vector(O) + cd * (a * c) + td * (camber * 4 * a * (1 - a) * c) for (O, c, t) in (st[0], st[-1])]
    return ob, hinge

def cyl(name, p0, p1, r0, r1=None, seg=10, k=DARK, cap=True, split=40):
    p0, p1 = Vector(p0), Vector(p1)
    r1 = r0 if r1 is None else r1
    d = (p1 - p0).normalized()
    u = d.orthogonal().normalized(); v = d.cross(u)
    rings = []
    for p, r in ((p0, r0), (p1, r1)):
        rings.append([p + (u * math.cos(j / seg * TAU) + v * math.sin(j / seg * TAU)) * r for j in range(seg)])
    return loft(name, rings, k, cap, cap, split)

def tube(name, pts, rads, seg=10, k=DARK, split=50):
    """swept round tube through points (exhaust stacks, struts, pilot limbs)"""
    rings = []
    for i, p in enumerate(pts):
        p = Vector(p)
        d = (Vector(pts[min(i + 1, len(pts) - 1)]) - Vector(pts[max(i - 1, 0)])).normalized()
        u = d.orthogonal().normalized(); v = d.cross(u)
        rings.append([p + (u * math.cos(j / seg * TAU) + v * math.sin(j / seg * TAU)) * rads[i] for j in range(seg)])
    return loft(name, rings, k, True, True, split)

def wheel(name, c, r, w, axis=(1, 0, 0)):
    """tyre (rubber) + hub (metal) with a rounded profile, spinning about axis"""
    c, ax = Vector(c), Vector(axis).normalized()
    u = ax.orthogonal().normalized(); v = ax.cross(u)
    prof = [(-w * .5, r * .55), (-w * .5, r * .82), (-w * .42, r * .97), (0, r), (w * .42, r * .97), (w * .5, r * .82), (w * .5, r * .55)]
    seg = 16
    rings = [[c + ax * a + (u * math.cos(j / seg * TAU) + v * math.sin(j / seg * TAU)) * rr for j in range(seg)] for (a, rr) in prof]
    tyre = loft(name + 't', rings, RUBBER, True, True, split=60)
    hub = cyl(name + 'h', c - ax * w * .52, c + ax * w * .52, r * .56, r * .5, 12, METAL)
    return [tyre, hub]

def ball(name, c, r, k, sx=1, sy=1, sz=1, top_only=False, u=14, vseg=10):
    rings = []
    v0 = 0 if not top_only else vseg // 2
    for i in range(v0, vseg + 1):
        el = -math.pi / 2 + math.pi * i / vseg
        rr, z = math.cos(el), math.sin(el)
        if i == vseg: rr = .02
        if i == 0: rr = .02
        rings.append([Vector(c) + Vector((math.cos(j / u * TAU) * rr * r * sx, math.sin(j / u * TAU) * rr * r * sy, z * r * sz)) for j in range(u)])
    return loft(name, rings, k, True, True, split=70)

def box(name, c, sx, sy, sz, k=DARK):
    x, y, z = c
    V = [(x + i * sx, y + j * sy, z + l * sz) for i in (-1, 1) for j in (-1, 1) for l in (-1, 1)]
    F = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    return mk(name, V, F, k, split=30)

def mirror_x(ob, name):
    o2 = ob.copy(); o2.data = ob.data.copy(); o2.name = name
    bpy.context.scene.collection.objects.link(o2)
    me = o2.data
    for v in me.vertices: v.co.x = -v.co.x
    me.flip_normals()
    me.update()
    return o2

def mx(v): return Vector((-v[0], v[1], v[2]))


def plan_at(plan, s):
    for i in range(len(plan) - 1):
        a, b = plan[i], plan[i + 1]
        if a[0] <= s <= b[0] + 1e-9:
            f = (s - a[0]) / max(1e-9, b[0] - a[0])
            return tuple(a[j] + (b[j] - a[j]) * f for j in range(5))
    return plan[-1] if s > plan[-1][0] else plan[0]

def panel(name, sd, plan, s0, s1, a=0.0, b=1.0, camber=.02, k=PAINT):
    ss = [s0] + [p[0] for p in plan if s0 + 1e-6 < p[0] < s1 - 1e-6] + [s1]
    st = []
    for s in ss:
        _, le, c, t, z = plan_at(plan, s)
        st.append(((sd * s, le, z), c, t))
    return surface(name, st, a=a, b=b, camber=camber, k=k)

def wingset(tag, plan, s_break, a0, a1, cut, camber=.02, tip=None):
    """plan: (span, leading-edge y, chord, thickness, z) from the root to the tip. Returns per side: the fixed inner panel
    (part of the body), the breakable outer panel with an aileron cut-out, and the aileron with its hinge."""
    out = {}
    s_tip = plan[-1][0]
    for sd, nm in ((-1, 'L'), (1, 'R')):
        inner, _ = panel(tag + 'wi', sd, plan, plan[0][0], s_break, camber=camber)
        o1, _ = panel(tag + 'wo1', sd, plan, s_break, a0, camber=camber)
        o2, _ = panel(tag + 'wo2', sd, plan, a0, a1, b=cut, camber=camber)
        o3, _ = panel(tag + 'wo3', sd, plan, a1, s_tip, camber=camber)
        extra = [tip(sd)] if tip else []
        outer = join([o1, o2, o3] + extra, tag + 'wing' + nm)
        ail, h = panel(tag + 'ail', sd, plan, a0 + .02, a1 - .02, a=cut + .005, camber=camber)
        _, le, c, t, z = plan_at(plan, s_break)
        out[nm] = (inner, outer, Vector((sd * s_break, le - c * .4, z)), ail, h[0], (h[1] - h[0]).normalized())
    return out

# ---------------------------------------------------------------- shared assemblies
def pilot(tag, p, scale=1.0, suit=SUIT):
    """seated pilot: torso + shoulders + arms to the stick (part 'pilot') and a helmeted head (part 'head', pivot at
    the neck). p is the hip point."""
    p = Vector(p); s = scale
    tor = loft(tag + 'torso', [frame(p.z + z * s, w * s, d * s, d * s, 0, 2.6, 14, axis='z') for (z, w, d) in
                               ((-.05, .17, .12), (.12, .19, .13), (.35, .21, .13), (.52, .23, .12), (.6, .17, .1), (.66, .07, .07))], suit, split=70)
    for v in tor.data.vertices: v.co.x += p.x; v.co.y += p.y
    arms = []
    for sd in (-1, 1):
        arms.append(tube(tag + 'arm', [(p.x + sd * .2 * s, p.y, p.z + .52 * s), (p.x + sd * .24 * s, p.y + .12 * s, p.z + .3 * s),
                                       (p.x + sd * .1 * s, p.y + .32 * s, p.z + .22 * s)], [.055 * s, .05 * s, .045 * s], 8, suit))
    harness = cyl(tag + 'hn', (p.x, p.y + .125 * s, p.z + .1 * s), (p.x, p.y + .125 * s, p.z + .55 * s), .04 * s, .04 * s, 6, DARK)
    body_ = join([tor] + arms + [harness], tag + 'pilot')
    neck = Vector((p.x, p.y, p.z + .66 * s))
    head = ball(tag + 'skull', neck + Vector((0, .02 * s, .13 * s)), .105 * s, SKIN, 1, 1.05, 1.1)
    helm = ball(tag + 'helm', neck + Vector((0, .0, .15 * s)), .118 * s, HELM, 1.02, 1.12, 1.0, top_only=True)
    gog = tube(tag + 'gog', [(neck.x - .1 * s, neck.y + .07 * s, neck.z + .17 * s), (neck.x, neck.y + .12 * s, neck.z + .175 * s),
                             (neck.x + .1 * s, neck.y + .07 * s, neck.z + .17 * s)], [.03 * s, .034 * s, .03 * s], 8, GOGG)
    hd = join([head, helm, gog], tag + 'head')
    return body_, hd, neck

def prop(tag, hub, r, blades, spinner_len, spinner_r, pitch=.5, chord=.22, k_tip=True):
    """propeller about the Y axis: twisted airfoil blades + spinner"""
    hub = Vector(hub)
    obs = []
    for b in range(blades):
        ang = b / blades * TAU + .3
        st = []
        for f, ch, tw in ((.18, chord * .8, pitch * 1.6), (.45, chord, pitch * 1.15), (.8, chord * .85, pitch * .8), (1.0, chord * .45, pitch * .6)):
            st.append((f, ch, tw))
        rings = []
        for (f, ch, tw) in st:
            radial = Vector((math.cos(ang), 0, math.sin(ang)))
            tang = Vector((-math.sin(ang), 0, math.cos(ang)))
            cd = (tang * math.cos(tw) - Vector((0, 1, 0)) * math.sin(tw)).normalized()
            td = cd.cross(radial).normalized()
            O = hub + radial * (r * f) - cd * (ch * .3)
            rings.append([O + cd * (x * ch) + td * (z * ch) for (x, z) in foil(0, 1, .1, .03, 7)])
        tip = (lambda co, hub=hub, r=r: ACC if (co - hub).length > r * .88 else DARK) if k_tip else DARK
        obs.append(loft(tag + 'bl%d' % b, rings, tip, split=40))
    sp = body(tag + 'spin', [(hub.y + spinner_len * f, spinner_r * w, spinner_r * w, spinner_r * w, hub.z, 2) for (f, w) in
                              ((-.15, .95), (0, 1), (.3, .93), (.6, .7), (.85, .38), (1, .04))], ACC, 14, hub.x, split=70)
    return join(obs + [sp], tag + 'prop')

def gear_leg(tag, top, length, r_wheel, w_wheel, fold_axis, door=None, oleo=.055, k_door=PAINT):
    """landing gear leg hanging from its hinge (top): oleo strut, torque link, wheel, optional door plate"""
    top = Vector(top)
    bot = top + Vector((0, 0, -length))
    parts = [cyl(tag + 'st', top, bot + Vector((0, 0, r_wheel * .4)), oleo, oleo * .8, 8, METAL),
             cyl(tag + 'sl', top, top + Vector((0, 0, -length * .45)), oleo * 1.4, oleo * 1.4, 8, DARK)]
    parts += wheel(tag + 'wh', bot, r_wheel, w_wheel)
    if door:
        dx, dy, dz = door
        parts.append(box(tag + 'dr', top + Vector((dx, 0, -length * .5)), .02, dy, length * .42, k_door))
    return join(parts, tag)

def bake(obs, samples=24, dist=1.4):
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = samples
    if not sc.world: sc.world = bpy.data.worlds.new('w')
    sc.world.light_settings.distance = dist
    for ob in obs:
        me = ob.data
        if 'ao' not in me.color_attributes:
            me.color_attributes.new('ao', 'FLOAT_COLOR', 'POINT')
        me.color_attributes.active_color = me.color_attributes['ao']
        if not me.materials: me.materials.append(bpy.data.materials.new('m_' + ob.name))
        bpy.ops.object.select_all(action='DESELECT')
        ob.select_set(True)
        bpy.context.view_layer.objects.active = ob
        bpy.ops.object.bake(type='AO', target='VERTEX_COLORS')

def b64(fmt, arr):
    return base64.b64encode(struct.pack('<%d%s' % (len(arr), fmt), *arr)).decode()

T3 = lambda v: [round(v[0], 4), round(v[2], 4), round(-v[1], 4)]

def pack(ob, pivot):
    me = ob.data
    me.calc_loop_triangles()
    P = [(v.co - pivot) for v in me.vertices]
    Nn = [v.normal.copy() for v in me.vertices]
    ao = [c.color[0] for c in me.color_attributes['ao'].data] if 'ao' in me.color_attributes else [1] * len(P)
    kk = [d.value for d in me.attributes['k'].data]
    I = [i for t in me.loop_triangles for i in t.vertices]
    P3 = [(p.x, p.z, -p.y) for p in P]
    N3 = [(n.x, n.z, -n.y) for n in Nn]
    lo = [min(p[i] for p in P3) for i in range(3)]
    hi = [max(p[i] for p in P3) for i in range(3)]
    q = []
    for p in P3:
        for i in range(3):
            q.append(int(round((p[i] - lo[i]) / max(1e-6, hi[i] - lo[i]) * 65535)) - 32768)
    return {'n': len(P3), 'lo': [round(v, 5) for v in lo], 'hi': [round(v, 5) for v in hi], 'p': b64('h', q),
            'N': b64('b', [max(-127, min(127, int(round(c * 127)))) for n in N3 for c in n]),
            'a': b64('B', [max(0, min(255, int(a * 255))) for a in ao]), 'k': b64('B', [int(round(v)) for v in kk]), 'i': b64('H', I)}

# ================================================================ aircraft
# each builder returns (parts, meta): parts = {name: (object, pivot Vector, axis Vector|None)}
def wren():
    """WREN P-7: single-seat inline-engine prop fighter, bubble canopy, elliptical-ish low wing, tail-dragger."""
    P = {}
    band = lambda co: ACC if (co.y > 3.65 or (co.y < -3.9 and co.z > .6)) else PAINT
    fus = body('w_fus', [(4.45, .36, .42, .44, .02, 2.2), (4.2, .45, .5, .52, .03, 2.4), (3.4, .52, .6, .62, .05, 2.5), (2.0, .56, .7, .7, .08, 2.5),
                         (.9, .58, .76, .74, .1, 2.6), (0, .58, .74, .76, .08, 2.6), (-1.2, .52, .64, .68, .06, 2.5), (-2.6, .4, .5, .52, .1, 2.4),
                         (-3.8, .25, .4, .34, .18, 2.3), (-4.6, .12, .34, .18, .26, 2.2), (-4.95, .04, .16, .06, .3, 2)], band)
    rad = body('w_rad', [(.2, .05, .02, .05, -.7, 2.6), (0, .26, .1, .2, -.78, 3), (-.9, .3, .1, .26, -.8, 3), (-1.7, .26, .08, .2, -.74, 3), (-2.1, .1, .04, .06, -.66, 2.6)], PAINT)
    lip = cyl('w_lip', (0, -.02, -.8), (0, .02, -.8), .27, .27, 12, DARK)
    stacks = []
    for sd in (-1, 1):
        for i in range(5):
            y = 3.25 - i * .3
            stacks.append(tube('w_ex', [(sd * .52, y + .1, .18), (sd * .62, y, .14), (sd * .66, y - .14, .1)], [.055, .05, .05], 6, DARK))
    guns = [cyl('w_gun', (sd * (1.85 + i * .35), .9 - i * .05, -.38), (sd * (1.85 + i * .35), 1.7 - i * .05, -.38), .03, .03, 6, DARK) for sd in (-1, 1) for i in range(2)]
    frames = [tube('w_cf', [(-.34, y, .5), (-.25, y, .9), (0, y, 1.06), (.25, y, .9), (.34, y, .5)], [.02] * 5, 5, DARK) for y in (.95, .15)]
    WS = wingset('w_', [(.45, 1.4, 2.5, .16, -.46), (2.4, 1.25, 2.2, .145, -.34), (4.2, .98, 1.62, .13, -.24), (5.25, .62, .92, .11, -.17), (5.6, .32, .36, .09, -.14)],
                 2.4, 2.9, 5.0, .76, .024, tip=lambda sd: ball('w_nav', (sd * 5.55, .25, -.14), .06, ACC))
    fils = [body('w_fil', [(1.5, .12, .08, .08, -.42, 2), (1.0, .3, .18, .12, -.4, 2), (-.6, .34, .16, .12, -.38, 2), (-1.4, .12, .06, .06, -.3, 2)], PAINT, 12, sd * .5) for sd in (-1, 1)]
    P['body'] = (join([fus, rad, lip] + stacks + guns + frames + fils + [WS[n][0] for n in 'LR'], 'wren_body'), Vector(), None)
    for nm in 'LR':
        inner, outer, pv, ail, hp, ha = WS[nm]
        P['wing' + nm] = (outer, pv, None); P['ail' + nm] = (ail, hp, ha)
    stab, _ = surface('w_stab', [((-1.95, -3.75, .28), 1.05, .1), ((-.15, -3.55, .28), 1.25, .11), ((.15, -3.55, .28), 1.25, .11), ((1.95, -3.75, .28), 1.05, .1)], b=.62, camber=0)
    fin, _ = surface('w_fin', [((0, -3.3, .3), 1.75, .1), ((0, -3.75, 1.2), 1.2, .09), ((0, -4.05, 1.7), .7, .08)], td=(1, 0, 0), b=.62, camber=0,
                     k=lambda co: ACC if co.z > 1.35 else PAINT)
    P['stab'] = (join([stab, fin], 'wren_stab'), Vector((0, -3.8, .3)), None)
    for sd, nm in ((-1, 'L'), (1, 'R')):
        el, h = surface('w_el', [((sd * .15, -3.55, .28), 1.25, .11), ((sd * 1.95, -3.75, .28), 1.05, .1)], a=.62, camber=0)
        P['elev' + nm] = (el, h[0], (h[1] - h[0]).normalized() * sd)
    rud, h = surface('w_rud', [((0, -3.3, .3), 1.75, .1), ((0, -3.75, 1.2), 1.2, .09), ((0, -4.05, 1.7), .7, .08)], td=(1, 0, 0), a=.62, camber=0,
                     k=lambda co: ACC if co.z > 1.35 else PAINT)
    P['rud'] = (rud, h[0], (h[1] - h[0]).normalized())
    P['prop0'] = (prop('w_', (0, 4.72, .02), 1.62, 3, .75, .36, pitch=.45, chord=.24), Vector((0, 4.72, .02)), Vector((0, 1, 0)))
    can = body('w_can', [(1.0, .05, .05, .05, .62, 2), (.85, .24, .22, .05, .66, 2.1), (.4, .32, .38, .05, .66, 2.1), (-.3, .32, .4, .05, .66, 2.1),
                         (-1.0, .26, .3, .05, .62, 2.1), (-1.5, .08, .1, .05, .58, 2)], PAINT, 18)
    P['canopy'] = (can, Vector(), None)
    pb, ph, neck = pilot('w_', (0, -.25, .2))
    P['pilot'] = (pb, Vector(), None); P['head'] = (ph, neck, Vector((0, 0, 1)))
    for sd, nm in ((-1, 'L'), (1, 'R')):
        g = gear_leg('w_g' + nm, (sd * 1.55, .55, -.5), 1.25, .34, .16, None, door=(sd * .12, .32, 0))
        P['gear' + nm] = (g, Vector((sd * 1.55, .55, -.5)), Vector((0, sd, 0)))
    tw = gear_leg('w_gT', (0, -4.25, -.05), .42, .13, .07, None)
    P['gearT'] = (tw, Vector((0, -4.25, -.05)), Vector((1, 0, 0)))
    meta = {'gun': [mx((1.85, 1.75, -.38)), (1.85, 1.75, -.38), mx((2.2, 1.7, -.43)), (2.2, 1.7, -.43)], 'tips': [(-5.55, .25, -.14), (5.55, .25, -.14)],
            'exhaust': [(-.66, 2.6, .1), (.66, 2.6, .1)], 'eye': (0, -.2, 1.0), 'gearH': 1.82, 'pitch0': .2,
            'msl': [(-3.0, .5, -.62), (3.0, .5, -.62)], 'bombs': [(-1.35, .3, -.75), (1.35, .3, -.75)],
            'hit': [[0, 3.2, 0, 1.1, 'engine'], [0, .8, 0, 1.1, 'body'], [0, -1.8, .1, .9, 'body'], [0, -4.2, .4, 1.1, 'tail'], [-2.3, .2, -.35, 1.35, 'wingL'], [2.3, .2, -.35, 1.35, 'wingR'], [-4.4, .3, -.2, 1.05, 'wingL'], [4.4, .3, -.2, 1.05, 'wingR']]}
    return P, meta

def brute():
    """BRUTE F-11: twin-engine heavy fighter, nose cannon battery, two-seat greenhouse with a rear gunner, H-tail."""
    P = {}
    band = lambda co: ACC if co.y > 5.2 else PAINT
    fus = body('b_fus', [(6.2, .05, .06, .06, .05, 2), (6.0, .32, .34, .36, .05, 2.2), (5.2, .55, .6, .6, .05, 2.4), (3.8, .66, .78, .72, .05, 2.5),
                         (2.0, .7, .9, .78, .1, 2.6), (0, .68, .86, .76, .1, 2.6), (-2.0, .56, .7, .64, .12, 2.5), (-4.2, .36, .52, .42, .2, 2.4),
                         (-5.8, .16, .36, .2, .3, 2.2), (-6.3, .05, .14, .06, .34, 2)], band)
    guns = [cyl('b_gun', (x, 5.5, z), (x, 6.6, z), .035, .035, 6, DARK) for (x, z) in ((-.18, .2), (.18, .2), (-.24, -.12), (.24, -.12))]
    frames = [tube('b_cf', [(-.42, y, .62), (-.3, y, 1.05), (0, y, 1.2), (.3, y, 1.05), (.42, y, .62)], [.025] * 5, 5, DARK) for y in (2.6, 1.6, .5, -.6)]
    nacs, rootL, rootR = [], [], []
    for sd in (-1, 1):
        nac = body('b_nac', [(3.6, .38, .38, .38, -.1, 2.2), (3.3, .5, .52, .52, -.1, 2.3), (2.4, .56, .6, .62, -.12, 2.4), (.6, .5, .5, .62, -.14, 2.4),
                             (-1.2, .36, .34, .44, -.12, 2.3), (-2.6, .12, .12, .16, -.06, 2)], lambda co: ACC if co.y > 3.2 else PAINT, 18, sd * 2.7)
        stacks = [tube('b_ex', [(sd * (2.7 + o * .5), 2.0 - i * .35, .44), (sd * (2.7 + o * .62), 1.88 - i * .35, .4)], [.05, .05], 6, DARK) for o in (-1, 1) for i in range(3)]
        nacs += [nac] + stacks
    WS = wingset('b_', [(.6, 1.9, 3.1, .16, -.2), (4.0, 1.75, 2.8, .15, -.08), (6.8, 1.45, 2.1, .13, .06), (7.8, 1.25, 1.4, .11, .1), (8.1, .95, .55, .09, .12)],
                 4.0, 4.6, 7.6, .72, .024, tip=lambda sd: ball('b_nav', (sd * 8.05, .8, .12), .07, ACC))
    P['body'] = (join([fus] + guns + frames + nacs + [WS[n][0] for n in 'LR'], 'brute_body'), Vector(), None)
    for nm in 'LR':
        inner, outer, pv, ail, hp, ha = WS[nm]
        P['wing' + nm] = (outer, pv, None); P['ail' + nm] = (ail, hp, ha)
    stab, _ = surface('b_stab', [((-2.4, -5.0, .4), 1.2, .1), ((0, -4.8, .4), 1.5, .11), ((2.4, -5.0, .4), 1.2, .1)], b=.62, camber=0)
    fins = []
    for sd in (-1, 1):
        f, _ = surface('b_fin', [((sd * 2.45, -4.6, -.3), 1.5, .09), ((sd * 2.45, -4.75, .4), 1.65, .1), ((sd * 2.45, -5.0, 1.4), 1.1, .08)], td=(1, 0, 0), b=.6, camber=0,
                       k=lambda co: ACC if co.z > 1.05 else PAINT)
        fins.append(f)
    P['stab'] = (join([stab] + fins, 'brute_stab'), Vector((0, -5, .4)), None)
    for sd, nm in ((-1, 'L'), (1, 'R')):
        el, h = surface('b_el', [((sd * .05, -4.8, .4), 1.5, .11), ((sd * 2.35, -5.0, .4), 1.2, .1)], a=.62, camber=0)
        P['elev' + nm] = (el, h[0], (h[1] - h[0]).normalized() * sd)
        rd, h = surface('b_rd', [((sd * 2.45, -4.6, -.3), 1.5, .09), ((sd * 2.45, -4.75, .4), 1.65, .1), ((sd * 2.45, -5.0, 1.4), 1.1, .08)], td=(1, 0, 0), a=.6, camber=0,
                        k=lambda co: ACC if co.z > 1.05 else PAINT)
        P['rud' + nm] = (rd, h[0], (h[1] - h[0]).normalized())
    for i, sd in enumerate((-1, 1)):
        P['prop%d' % i] = (prop('b_%d' % i, (sd * 2.7, 3.85, -.1), 1.75, 3, .7, .38, pitch=.48, chord=.26), Vector((sd * 2.7, 3.85, -.1)), Vector((0, 1, 0)))
    can = body('b_can', [(3.0, .05, .05, .05, .72, 2), (2.8, .3, .25, .05, .76, 2.1), (2.0, .42, .42, .05, .76, 2.2), (0, .42, .45, .05, .76, 2.2),
                         (-.9, .36, .36, .05, .74, 2.2), (-1.4, .12, .12, .05, .7, 2)], PAINT, 18)
    P['canopy'] = (can, Vector(), None)
    pb, ph, neck = pilot('b_', (0, 1.4, .3))
    gb, gh, gneck = pilot('b2', (0, -.4, .3), .95)
    for o in (gb, gh):
        o.data.transform(Matrix.Translation(Vector((0, -.4, 0))) @ Matrix.Rotation(math.pi, 4, 'Z') @ Matrix.Translation(Vector((0, .4, 0))))
    P['pilot'] = (join([pb, gb, gh], 'brute_pilot'), Vector(), None); P['head'] = (ph, neck, Vector((0, 0, 1)))
    for sd, nm in ((-1, 'L'), (1, 'R')):
        top = (sd * 2.7, .9, -.55)
        g = gear_leg('b_g' + nm, top, 1.55, .42, .2, None)
        P['gear' + nm] = (g, Vector(top), Vector((-1, 0, 0)))
    tw = gear_leg('b_gT', (0, -5.5, .05), .5, .16, .08, None)
    P['gearT'] = (tw, Vector((0, -5.5, .05)), Vector((1, 0, 0)))
    meta = {'gun': [(-.18, 6.65, .2), (.18, 6.65, .2), (-.24, 6.65, -.12), (.24, 6.65, -.12)], 'tips': [(-8.05, .8, .12), (8.05, .8, .12)],
            'exhaust': [(-2.7, 1.6, .4), (2.7, 1.6, .4)], 'eye': (0, 1.5, 1.15), 'gearH': 2.55, 'pitch0': .18, 'turrets': [(0, -1.3, 1.0)],
            'msl': [(-5.2, .9, -.45), (5.2, .9, -.45), (-6.0, .8, -.4), (6.0, .8, -.4)], 'bombs': [(-1.2, .6, -.95), (1.2, .6, -.95), (-.45, -.4, -.9), (.45, -.4, -.9)],
            'hit': [[-2.7, 2.2, -.1, 1.2, 'engine'], [2.7, 2.2, -.1, 1.2, 'engine'], [0, 3.5, 0, 1.2, 'body'], [0, 0, .1, 1.2, 'body'], [0, -3.6, .4, 1.0, 'body'], [0, -5, .6, 1.5, 'tail'], [-5.4, .3, 0, 1.4, 'wingL'], [5.4, .3, 0, 1.4, 'wingR'], [-7.3, .4, .1, 1.0, 'wingL'], [7.3, .4, .1, 1.0, 'wingR']]}
    return P, meta

def stiletto():
    """STILETTO J-22: single-engine swept-wing jet interceptor, cheek intakes, bubble canopy, all-moving tailplanes."""
    P = {}
    fus = body('s_fus', [(7.6, .03, .03, .03, -.05, 2), (7.2, .18, .18, .2, -.05, 2), (6.0, .42, .42, .44, -.02, 2.1), (4.4, .62, .62, .6, .05, 2.3),
                         (2.8, .74, .78, .68, .1, 2.6), (1.0, 1.15, .78, .7, .05, 3.0), (-1.5, 1.22, .74, .72, .02, 3.2), (-4.0, 1.0, .7, .68, .02, 3.0),
                         (-6.0, .72, .64, .62, .04, 2.6), (-7.2, .6, .58, .56, .05, 2.4)], lambda co: ACC if co.y > 7.0 else PAINT)
    intakes = []
    for sd in (-1, 1):
        it = body('s_int', [(2.9, .34, .42, .42, -.1, 3.4), (2.2, .4, .46, .46, -.12, 3.4), (0, .42, .5, .5, -.12, 3.2), (-1.4, .3, .45, .45, -.08, 3)], PAINT, 16, sd * .95)
        lip = loft('s_lip', [frame(3.0, .36, .44, .44, -.1, 3.4, 16, sd * .95), frame(2.95, .26, .34, .34, -.1, 3.4, 16, sd * .95)], DARK, True, False)
        intakes += [it, lip]
    noz = loft('s_noz', [frame(-7.1, .6, .58, .56, .05, 2.3, 18), frame(-7.6, .56, .54, .54, .05, 2.2, 18), frame(-7.62, .46, .44, .44, .05, 2.2, 18), frame(-7.0, .42, .4, .4, .05, 2.2, 18)], METAL, True, True)
    spine = body('s_spn', [(1.0, .05, .05, .05, .6, 2), (.2, .25, .2, .05, .62, 2), (-3.5, .22, .18, .05, .6, 2), (-5.5, .06, .05, .05, .55, 2)], PAINT, 12)
    gun = cyl('s_gun', (-.72, 3.2, .3), (-.72, 4.4, .3), .05, .05, 6, DARK)
    WS = wingset('s_', [(.9, 2.8, 5.6, .06, -.1), (1.6, 1.2, 4.3, .055, -.12), (3.6, -.6, 2.8, .05, -.18), (5.0, -1.9, 1.55, .045, -.22)],
                 1.6, 2.4, 4.7, .74, .01, tip=lambda sd: cyl('s_rail', (sd * 5.05, -1.7, -.22), (sd * 5.05, -3.5, -.22), .06, .06, 6, METAL))
    P['body'] = (join([fus, noz, spine, gun] + intakes + [WS[n][0] for n in 'LR'], 'stiletto_body'), Vector(), None)
    for nm in 'LR':
        inner, outer, pv, ail, hp, ha = WS[nm]
        P['wing' + nm] = (outer, pv, None); P['ail' + nm] = (ail, hp, ha)
    fin, _ = surface('s_fin', [((0, -3.6, .6), 3.4, .05), ((0, -5.4, 2.2), 1.9, .045), ((0, -6.5, 3.0), 1.0, .04)], td=(1, 0, 0), b=.7, camber=0,
                     k=lambda co: ACC if co.z > 2.6 else PAINT)
    P['stab'] = (fin, Vector((0, -5, .6)), None)
    for sd, nm in ((-1, 'L'), (1, 'R')):
        el, _ = surface('s_el', [((sd * .7, -5.2, .05), 2.5, .045), ((sd * 2.8, -6.6, .0), 1.2, .04)], camber=0)
        piv = Vector((sd * .7, -6.2, .05))
        P['elev' + nm] = (el, piv, Vector((sd, 0, 0)))
    rud, h = surface('s_rud', [((0, -3.6, .6), 3.4, .05), ((0, -5.4, 2.2), 1.9, .045), ((0, -6.5, 3.0), 1.0, .04)], td=(1, 0, 0), a=.7, camber=0,
                     k=lambda co: ACC if co.z > 2.6 else PAINT)
    P['rud'] = (rud, h[0], (h[1] - h[0]).normalized())
    can = body('s_can', [(5.0, .05, .05, .05, .55, 2), (4.6, .3, .24, .05, .6, 2.1), (3.9, .42, .42, .05, .62, 2.1), (3.0, .42, .46, .05, .62, 2.1),
                         (2.0, .34, .36, .05, .62, 2.1), (1.2, .1, .1, .05, .6, 2)], PAINT, 18)
    P['canopy'] = (can, Vector(), None)
    pb, ph, neck = pilot('s_', (0, 3.15, .02))
    P['pilot'] = (pb, Vector(), None); P['head'] = (ph, neck, Vector((0, 0, 1)))
    for sd, nm in ((-1, 'L'), (1, 'R')):
        top = (sd * 1.4, -1.2, -.6)
        g = gear_leg('s_g' + nm, top, 1.4, .36, .2, None, door=(sd * .2, .45, 0))
        P['gear' + nm] = (g, Vector(top), Vector((0, sd, 0)))
    ng = gear_leg('s_gN', (0, 4.6, -.55), 1.35, .25, .14, None)
    P['gearN'] = (ng, Vector((0, 4.6, -.55)), Vector((1, 0, 0)))
    meta = {'gun': [(-.72, 4.45, .3)], 'tips': [(-5.0, -2.6, -.22), (5.0, -2.6, -.22)], 'eye': (0, 3.2, .98), 'gearH': 2.32, 'pitch0': 0,
            'flames': [[0, -7.6, .05, .44, 5.2]], 'exhaust': [(0, -7.6, .05)],
            'msl': [(-5.05, -2.6, -.05), (5.05, -2.6, -.05), (-3.4, -.6, -.5), (3.4, -.6, -.5), (-2.4, .3, -.45), (2.4, .3, -.45)], 'bombs': [(-.6, -.3, -.95), (.6, -.3, -.95)],
            'hit': [[0, -4.4, 0, 1.3, 'engine'], [0, .4, 0, 1.4, 'body'], [0, 3.6, .1, 1.1, 'body'], [0, -6.2, 1.2, 1.5, 'tail'], [-2.2, -1.0, 0, 1.6, 'wingL'], [2.2, -1.0, 0, 1.6, 'wingR'], [-4.0, -2.2, 0, 1.2, 'wingL'], [4.0, -2.2, 0, 1.2, 'wingR']]}
    return P, meta

def anvil():
    """ANVIL S-9: twin-engine shoulder-wing strike jet, side-by-side engines, canted twin fins, tandem hardpoints."""
    P = {}
    fus = body('a_fus', [(9.7, .04, .04, .04, -.1, 2), (9.2, .3, .3, .32, -.1, 2), (7.8, .62, .6, .66, -.05, 2.2), (5.8, .86, .86, .84, .0, 2.5),
                         (3.6, 1.3, .9, .9, .0, 3.0), (0, 1.62, .9, .92, -.05, 3.4), (-4.0, 1.66, .84, .86, -.1, 3.4), (-7.4, 1.6, .74, .8, -.12, 3.2),
                         (-9.0, 1.5, .66, .72, -.14, 3.0)], lambda co: ACC if co.y > 9.0 else PAINT)
    nz = []
    for sd in (-1, 1):
        nz.append(loft('a_noz', [frame(-8.9, .66, .62, .62, -.15, 2.2, 16, sd * .78), frame(-9.8, .6, .58, .58, -.15, 2.2, 16, sd * .78),
                                 frame(-9.82, .5, .48, .48, -.15, 2.2, 16, sd * .78), frame(-9.2, .45, .43, .43, -.15, 2.2, 16, sd * .78)], METAL))
        nz.append(loft('a_int', [frame(3.6, .5, .6, .6, -.25, 3.6, 16, sd * 1.55), frame(3.5, .4, .5, .5, -.25, 3.6, 16, sd * 1.55)], DARK, True, False))
    gun = cyl('a_gun', (0, 8.2, -.75), (0, 9.4, -.75), .09, .09, 8, DARK)
    pyl = [box('a_pyl', (sd * x, -.5, -.92), .08, 1.2, .14, DARK) for sd in (-1, 1) for x in (.6, 1.25)]
    WS = wingset('a_', [(1.3, 2.6, 5.0, .08, .55), (2.2, 1.5, 4.0, .075, .5), (5.0, -.4, 2.7, .065, .38), (7.1, -1.7, 1.7, .055, .3)],
                 2.2, 3.2, 6.8, .72, .012, tip=lambda sd: join([box('a_wp', (sd * x, -.4 - (x - 4) * .4, .15), .07, .9, .18, DARK) for x in (4.2, 5.5)], 'a_wps'))
    P['body'] = (join([fus, gun] + nz + pyl + [WS[n][0] for n in 'LR'], 'anvil_body'), Vector(), None)
    for nm in 'LR':
        inner, outer, pv, ail, hp, ha = WS[nm]
        P['wing' + nm] = (outer, pv, None); P['ail' + nm] = (ail, hp, ha)
    fins = []
    for sd in (-1, 1):
        td = Vector((math.cos(.22), 0, sd * math.sin(.22))) * sd
        base = Vector((sd * 1.25, -4.9, .8))
        up = Vector((sd * math.sin(.22), 0, math.cos(.22)))
        st = [(base, 3.4, .05), (base + up * 1.6 + Vector((0, -1.5, 0)), 2.3, .045), (base + up * 2.9 + Vector((0, -2.7, 0)), 1.3, .04)]
        f, _ = surface('a_fin', st, td=td, b=.68, camber=0, k=lambda co: ACC if co.z > 3.2 else PAINT)
        fins.append((f, st, td))
    P['stab'] = (join([f for f, _, _ in fins], 'anvil_stab'), Vector((0, -6, .8)), None)
    for i, (sd, nm) in enumerate(((-1, 'L'), (1, 'R'))):
        f, st, td = fins[i]
        rd, h = surface('a_rd', st, td=td, a=.68, camber=0, k=lambda co: ACC if co.z > 3.2 else PAINT)
        P['rud' + nm] = (rd, h[0], (h[1] - h[0]).normalized())
        el, _ = surface('a_el', [((sd * 1.4, -6.6, -.05), 2.6, .05), ((sd * 3.8, -8.0, -.1), 1.3, .045)], camber=0)
        P['elev' + nm] = (el, Vector((sd * 1.4, -7.6, -.05)), Vector((sd, 0, 0)))
    can = body('a_can', [(7.0, .05, .05, .05, .7, 2), (6.6, .34, .3, .05, .74, 2.1), (5.6, .52, .55, .05, .76, 2.1), (4.0, .54, .6, .05, .78, 2.1),
                         (2.6, .44, .45, .05, .76, 2.1), (1.6, .12, .12, .05, .72, 2)], PAINT, 18)
    P['canopy'] = (can, Vector(), None)
    pb, ph, neck = pilot('a_', (0, 5.0, .15))
    P['pilot'] = (pb, Vector(), None); P['head'] = (ph, neck, Vector((0, 0, 1)))
    for sd, nm in ((-1, 'L'), (1, 'R')):
        top = (sd * 1.7, -1.0, -.7)
        g = gear_leg('a_g' + nm, top, 1.55, .45, .26, None, door=(sd * .25, .55, 0))
        P['gear' + nm] = (g, Vector(top), Vector((0, sd, 0)))
    ng = gear_leg('a_gN', (0, 6.2, -.75), 1.45, .3, .16, None)
    P['gearN'] = (ng, Vector((0, 6.2, -.75)), Vector((1, 0, 0)))
    meta = {'gun': [(0, 9.45, -.75)], 'tips': [(-7.1, -2.5, .3), (7.1, -2.5, .3)], 'eye': (0, 5.1, 1.15), 'gearH': 2.62, 'pitch0': 0,
            'flames': [[-.78, -9.8, -.15, .5, 5.5], [.78, -9.8, -.15, .5, 5.5]], 'exhaust': [(-.78, -9.8, -.15), (.78, -9.8, -.15)],
            'msl': [(-4.2, -.2, -.05), (4.2, -.2, -.05), (-5.5, -.75, -.05), (5.5, -.75, -.05)],
            'bombs': [((-1) ** i * (.6 if i < 4 else 1.25), (-1.5 if (i // 2) % 2 else .6), -1.2) for i in range(8)],
            'hit': [[0, -6, 0, 1.6, 'engine'], [0, -1, 0, 1.6, 'body'], [0, 4.5, .2, 1.4, 'body'], [0, -8, 1.5, 1.9, 'tail'], [-2.6, -.6, .45, 1.9, 'wingL'], [2.6, -.6, .45, 1.9, 'wingR'], [-5.2, -2.4, .45, 1.4, 'wingL'], [5.2, -2.4, .45, 1.4, 'wingR']]}
    return P, meta

def grizzly():
    """GRIZZLY B-4: four radial-engine heavy bomber, glazed nose, dorsal and tail turrets, single tall fin."""
    P = {}
    fus = body('g_fus', [(11.0, .3, .3, .3, -.2, 2), (10.6, .8, .8, .85, -.15, 2.1), (9.4, 1.25, 1.3, 1.3, -.05, 2.3), (7.4, 1.55, 1.65, 1.55, .05, 2.5),
                         (3.0, 1.7, 1.8, 1.7, .1, 2.7), (-2.0, 1.68, 1.75, 1.68, .1, 2.7), (-6.0, 1.35, 1.45, 1.3, .2, 2.5), (-9.0, .85, 1.0, .8, .4, 2.3),
                         (-11.0, .4, .55, .4, .6, 2.1), (-11.6, .1, .2, .1, .65, 2)], lambda co: ACC if (co.y > 10.0 or co.y < -10.9) else PAINT, 22)
    nose = ball('g_nose', (0, 10.6, -.15), .82, METAL, 1, 1.0, 1.0)
    for v in nose.data.vertices: v.co.y = max(v.co.y, 10.4)
    frames = [tube('g_cf', [(-.9, y, 1.2), (-.6, y, 1.75), (0, y, 1.95), (.6, y, 1.75), (.9, y, 1.2)], [.03] * 5, 5, DARK) for y in (8.6, 7.6)]
    nacs = []
    for x in (-8.6, -4.4, 4.4, 8.6):
        y0, z0 = (-1.2 if abs(x) > 6 else -1.0), .35
        nac = body('g_nac', [(y0 + 4.2, .78, .78, .78, z0, 2), (y0 + 4.0, .92, .92, .92, z0, 2.1), (y0 + 3.0, .94, .94, .94, z0, 2.2),
                             (y0 + 1.0, .7, .7, .85, z0 - .05, 2.3), (y0 - 1.5, .5, .4, .7, z0 - .1, 2.3), (y0 - 3.2, .15, .1, .2, z0, 2)], lambda co: ACC if co.y > y0 + 3.6 else PAINT, 18, x)
        nacs.append(nac)
    WS = wingset('g_', [(1.0, 3.2, 5.6, .2, .3), (10.5, 2.4, 4.4, .17, .62), (14.5, 1.7, 3.2, .14, .82), (16.0, 1.2, 1.8, .12, .9), (16.3, .7, .7, .1, .92)],
                 10.5, 11.0, 15.8, .74, .028, tip=lambda sd: ball('g_nav', (sd * 16.25, .5, .92), .12, ACC))
    P['body'] = (join([fus, nose] + frames + nacs + [WS[n][0] for n in 'LR'], 'grizzly_body'), Vector(), None)
    for nm in 'LR':
        inner, outer, pv, ail, hp, ha = WS[nm]
        P['wing' + nm] = (outer, pv, None); P['ail' + nm] = (ail, hp, ha)
    stab, _ = surface('g_stab', [((-5.6, -8.9, .7), 1.6, .1), ((0, -8.3, .7), 2.6, .11), ((5.6, -8.9, .7), 1.6, .1)], b=.64, camber=0)
    fin, _ = surface('g_fin', [((0, -6.4, 1.2), 4.4, .11), ((0, -8.6, 3.6), 2.8, .1), ((0, -9.8, 5.2), 1.6, .09)], td=(1, 0, 0), b=.66, camber=0,
                     k=lambda co: ACC if co.z > 4.4 else PAINT)
    P['stab'] = (join([stab, fin], 'grizzly_stab'), Vector((0, -9, .9)), None)
    for sd, nm in ((-1, 'L'), (1, 'R')):
        el, h = surface('g_el', [((sd * .05, -8.3, .7), 2.6, .11), ((sd * 5.6, -8.9, .7), 1.6, .1)], a=.64, camber=0)
        P['elev' + nm] = (el, h[0], (h[1] - h[0]).normalized() * sd)
    rud, h = surface('g_rud', [((0, -6.4, 1.2), 4.4, .11), ((0, -8.6, 3.6), 2.8, .1), ((0, -9.8, 5.2), 1.6, .09)], td=(1, 0, 0), a=.66, camber=0,
                     k=lambda co: ACC if co.z > 4.4 else PAINT)
    P['rud'] = (rud, h[0], (h[1] - h[0]).normalized())
    for i, x in enumerate((-8.6, -4.4, 4.4, 8.6)):
        y0 = (-1.2 if abs(x) > 6 else -1.0)
        hub = (x, y0 + 4.35, .35)
        P['prop%d' % i] = (prop('g_%d' % i, hub, 1.9, 4, .7, .42, pitch=.5, chord=.3), Vector(hub), Vector((0, 1, 0)))
    can = body('g_can', [(9.6, .05, .05, .05, 1.2, 2), (9.2, .7, .3, .05, 1.25, 2.1), (8.2, .95, .62, .05, 1.3, 2.2), (7.2, .9, .62, .05, 1.32, 2.2),
                         (6.4, .3, .2, .05, 1.3, 2)], PAINT, 18)
    P['canopy'] = (can, Vector(), None)
    p1, h1, neck = pilot('g_', (-.45, 7.9, .6))
    p2, h2, _ = pilot('g2', (.45, 7.9, .6))
    P['pilot'] = (join([p1, p2, h2], 'grizzly_pilot'), Vector(), None); P['head'] = (h1, neck, Vector((0, 0, 1)))
    for sd, nm in ((-1, 'L'), (1, 'R')):
        top = (sd * 4.4, 1.2, -.3)
        g = gear_leg('g_g' + nm, top, 2.2, .7, .38, None)
        P['gear' + nm] = (g, Vector(top), Vector((-1, 0, 0)))
    tw = gear_leg('g_gT', (0, -9.8, .2), .9, .3, .16, None)
    P['gearT'] = (tw, Vector((0, -9.8, .2)), Vector((1, 0, 0)))
    meta = {'gun': [], 'tips': [(-16.25, .5, .92), (16.25, .5, .92)], 'eye': (-.45, 7.95, 1.4), 'gearH': 3.2, 'pitch0': .1,
            'exhaust': [(x, -1.0, .35) for x in (-8.6, -4.4, 4.4, 8.6)], 'turrets': [(0, 3.0, 1.9), (0, -11.4, .65)],
            'hit': [[0, 6, 0, 1.9, 'body'], [0, 0, 0, 2, 'body'], [0, -6, 0, 1.8, 'body'], [0, -9.4, 1.2, 2.6, 'tail'], [-8.6, 2.4, .35, 1.5, 'eng0'], [-4.4, 2.4, .35, 1.5, 'eng1'], [4.4, 2.4, .35, 1.5, 'eng2'], [8.6, 2.4, .35, 1.5, 'eng3'], [-6.5, 0, .6, 2.3, 'wingL'], [6.5, 0, .6, 2.3, 'wingR'], [-13, .2, .8, 1.9, 'wingL'], [13, .2, .8, 1.9, 'wingR']]}
    return P, meta

def gull():
    """GULL SP-3: high-wing radial-engine float seaplane with N-struts, enclosed cabin and twin floats."""
    P = {}
    fus = body('u_fus', [(4.2, .62, .62, .62, .3, 2), (4.0, .74, .76, .74, .3, 2.1), (3.0, .76, .82, .8, .3, 2.3), (1.6, .7, .95, .78, .3, 2.6),
                         (0, .62, .9, .72, .3, 2.6), (-1.6, .48, .7, .58, .35, 2.5), (-3.6, .28, .45, .34, .5, 2.3), (-5.2, .12, .3, .14, .65, 2.1),
                         (-5.6, .04, .12, .05, .7, 2)], lambda co: ACC if co.y > 3.3 else PAINT)
    cowl = loft('u_cowl', [frame(4.25, .8, .8, .8, .3, 2, 20), frame(4.0, .86, .86, .86, .3, 2, 20), frame(3.1, .82, .82, .82, .3, 2, 20), frame(3.05, .72, .72, .72, .3, 2, 20)], ACC)
    cyls = [box('u_cyl', (math.cos(a) * .58, 4.15, .3 + math.sin(a) * .58), .1, .08, .1, DARK) for a in [i / 9 * TAU for i in range(9)]]
    floats, struts = [], []
    for sd in (-1, 1):
        fl = body('u_flt', [(3.6, .05, .05, .05, -2.1, 2), (3.3, .28, .22, .2, -2.08, 2.4), (2.2, .42, .34, .36, -2.12, 2.6), (0, .44, .36, .4, -2.15, 2.8),
                            (-1.0, .4, .3, .3, -2.1, 2.8), (-2.4, .25, .2, .14, -2.0, 2.6), (-3.2, .06, .06, .04, -1.92, 2)], lambda co: ACC if co.y > 3.0 else PAINT, 16, sd * 1.7)
        floats.append(fl)
        for y in (1.6, -.6):
            struts.append(tube('u_st', [(sd * 1.7, y, -1.75), (sd * .5, y + .1, -.2)], [.05, .05], 6, METAL))
        struts.append(tube('u_ws', [(sd * .65, .3, -.3), (sd * 3.2, .6, 1.42)], [.06, .06], 6, PAINT))
        struts.append(tube('u_ws', [(sd * .65, -.4, -.3), (sd * 3.2, -.6, 1.42)], [.06, .06], 6, PAINT))
    frames = [tube('u_cf', [(-.66, y, .7), (-.6, y, 1.15), (0, y, 1.2), (.6, y, 1.15), (.66, y, .7)], [.025] * 5, 5, DARK) for y in (2.4, 1.2, 0.0)]
    pylon = body('u_pyl', [(2.2, .2, .3, .05, 1.25, 2), (1.0, .34, .32, .05, 1.3, 2), (-.8, .3, .25, .05, 1.3, 2), (-1.6, .1, .1, .05, 1.28, 2)], PAINT, 14)
    WS = wingset('u_', [(0, 1.6, 2.3, .14, 1.52), (3.4, 1.6, 2.3, .14, 1.52), (6.4, 1.5, 2.1, .13, 1.58), (7.0, 1.25, 1.5, .11, 1.6), (7.15, .9, .7, .09, 1.6)],
                 3.4, 3.9, 6.8, .74, .03, tip=lambda sd: body('u_wf', [(.6, .03, .03, .03, .9, 2), (.3, .12, .12, .14, .92, 2.4), (-.8, .16, .14, .18, .95, 2.6), (-1.6, .06, .06, .06, .97, 2)], PAINT, 10, sd * 6.0))
    P['body'] = (join([fus, cowl, pylon] + [WS[n][0] for n in 'LR'] + cyls + floats + struts + frames, 'gull_body'), Vector(), None)
    for nm in 'LR':
        inner, outer, pv, ail, hp, ha = WS[nm]
        P['wing' + nm] = (outer, pv, None); P['ail' + nm] = (ail, hp, ha)
    stab, _ = surface('u_stab', [((-2.2, -4.3, .75), 1.0, .1), ((0, -4.0, .75), 1.35, .11), ((2.2, -4.3, .75), 1.0, .1)], b=.6, camber=0)
    fin, _ = surface('u_fin', [((0, -3.6, .7), 2.0, .1), ((0, -4.3, 1.8), 1.3, .09), ((0, -4.75, 2.45), .75, .08)], td=(1, 0, 0), b=.58, camber=0,
                     k=lambda co: ACC if co.z > 2.05 else PAINT)
    vent, _ = surface('u_vf', [((0, -3.6, .3), 1.6, .08), ((0, -4.1, -.35), .9, .07)], td=(1, 0, 0), camber=0)
    P['stab'] = (join([stab, fin, vent], 'gull_stab'), Vector((0, -4.3, .75)), None)
    for sd, nm in ((-1, 'L'), (1, 'R')):
        el, h = surface('u_el', [((sd * .05, -4.0, .75), 1.35, .11), ((sd * 2.2, -4.3, .75), 1.0, .1)], a=.6, camber=0)
        P['elev' + nm] = (el, h[0], (h[1] - h[0]).normalized() * sd)
    rud, h = surface('u_rud', [((0, -3.6, .7), 2.0, .1), ((0, -4.3, 1.8), 1.3, .09), ((0, -4.75, 2.45), .75, .08)], td=(1, 0, 0), a=.58, camber=0,
                     k=lambda co: ACC if co.z > 2.05 else PAINT)
    P['rud'] = (rud, h[0], (h[1] - h[0]).normalized())
    P['prop0'] = (prop('u_', (0, 4.45, .3), 1.55, 2, .55, .3, pitch=.42, chord=.26), Vector((0, 4.45, .3)), Vector((0, 1, 0)))
    can = body('u_can', [(3.0, .05, .05, .05, .9, 2), (2.7, .6, .35, .05, .92, 2.2), (1.6, .68, .4, .05, .92, 2.3), (0, .66, .38, .05, .92, 2.3),
                         (-.9, .5, .25, .05, .9, 2.2), (-1.3, .1, .06, .05, .88, 2)], PAINT, 18)
    P['canopy'] = (can, Vector(), None)
    pb, ph, neck = pilot('u_', (0, 1.0, .25))
    P['pilot'] = (pb, Vector(), None); P['head'] = (ph, neck, Vector((0, 0, 1)))
    meta = {'gun': [(-.3, 4.6, .9), (.3, 4.6, .9)], 'tips': [(-7.15, .6, 1.6), (7.15, .6, 1.6)], 'eye': (0, 1.05, 1.1), 'gearH': 2.55, 'pitch0': .05,
            'exhaust': [(-.8, 2.9, .0), (.8, 2.9, .0)], 'float': 2.55,
            'msl': [(-4.6, .9, 1.25), (4.6, .9, 1.25)], 'bombs': [(-2.6, .6, 1.2), (2.6, .6, 1.2), (-5.4, .6, 1.3), (5.4, .6, 1.3)],
            'hit': [[0, 3.2, .3, 1.0, 'engine'], [0, 1.0, .4, 1.1, 'body'], [0, -2, .5, .9, 'body'], [0, -4.4, .9, 1.1, 'tail'], [-1.7, .5, -2.1, 1.0, 'body'], [1.7, .5, -2.1, 1.0, 'body'], [-2.6, .5, 1.55, 1.3, 'wingL'], [2.6, .5, 1.55, 1.3, 'wingR'], [-5.6, .5, 1.58, 1.2, 'wingL'], [5.6, .5, 1.58, 1.2, 'wingR']]}
    return P, meta

AIRCRAFT = [('wren', wren), ('brute', brute), ('stiletto', stiletto), ('anvil', anvil), ('grizzly', grizzly), ('gull', gull)]

def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    only = os.environ.get('PLANE_ONLY')
    samples = int(os.environ.get('PLANE_AO', 24))
    built = []
    for key, fn in AIRCRAFT:
        if only and key not in only.split(','): continue
        parts, meta = fn()
        built.append((key, parts, meta))
        for name, (ob, pv, ax) in parts.items(): ob.hide_render = True
    kit, META = {}, {}
    for key, parts, meta in built:
        obs = [ob for (ob, pv, ax) in parts.values()]
        for ob in obs: ob.hide_render = (ob.name.endswith('canopy') or 'can' in ob.name)
        tri = sum(len(f.vertices) - 2 for o in obs for f in o.data.polygons)
        print(key, tri, 'tris', len(obs), 'parts', flush=True)
        if samples > 0: bake([o for o in obs if not o.hide_render], samples)
        for ob in obs: ob.hide_render = True
        pm = {}
        for name, (ob, pv, ax) in parts.items():
            kit[key + '.' + name] = pack(ob, pv)
            pm[name] = {'pv': T3(pv), 'ax': T3(ax) if ax is not None else None}
        out = {'parts': pm}
        for k_, v in meta.items():
            if k_ in ('gun', 'tips', 'exhaust', 'msl', 'bombs', 'turrets'): out[k_] = [T3(p) for p in v]
            elif k_ == 'eye': out[k_] = T3(v)
            elif k_ in ('hit', 'flames'): out[k_] = [T3(h[:3]) + list(h[3:]) for h in v]
            else: out[k_] = v
        META[key] = out
    js = ('// Generated by tools/blender/planekit.py in Blender ' + bpy.app.version_string + '. Do not edit by hand.\n'
          '// Original aircraft for SKY LANCERS: WREN prop fighter, BRUTE heavy fighter, STILETTO jet interceptor, ANVIL strike jet,\n'
          '// GRIZZLY heavy bomber and GULL float seaplane. PLANES["<type>.<part>"] holds quantised positions (p, lo..hi), normals (N),\n'
          '// baked ambient occlusion (a), a material class per vertex (k: 0 paint, 1 accent, 2 dark metal, 3 rubber, 4 bare metal,\n'
          '// 5 flight suit, 6 skin, 7 helmet, 8 goggles) and triangles (i); positions are relative to the part pivot. PLANE_META\n'
          '// gives each part\'s pivot (pv) and hinge axis (ax) plus anchors (guns, tips, exhausts, flames, hardpoints, turrets, eye,\n'
          '// hit spheres). three.js axes: nose -Z, up +Y, right +X, metres.\n'
          'export const PLANES=' + json.dumps(kit, separators=(',', ':')) + ';\n'
          'export const PLANE_META=' + json.dumps(META, separators=(',', ':')) + ';\n')
    path = os.environ.get('PLANE_OUT') or os.path.join(K.ROOT, 'js', 'chars3d', 'planes.js')
    with open(path, 'w') as f: f.write(js)
    print('planes.js', len(js) // 1024, 'KB')

if __name__ == '__main__':
    main()
