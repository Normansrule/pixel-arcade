# Pixel Arcade armour kit, built in Blender (bpy 5.x):  python3 tools/blender/armorkit.py  -> js/chars3d/armor.js
# Hard-surface sci-fi armour for the shooter worlds (Nova Arena, Starfall Vanguard, Starwarden, Zenith Protocol,
# Hardfall), replacing the stacked boxes those suits were made of. Each piece is lofted from rounded-square
# (superellipse) cross-sections whose half-width and depth change along the piece and around it: a helmet with a brow,
# visor recess, ear pods, cheek guards and a crest; a cuirass with chest plates, a sternum ridge, collar, segmented
# abdomen and a spine ridge; layered pauldrons; a quilted soft shoulder pad for the grunts; ribbed bracers; a greave with a knee cop; a thigh plate; an armoured boot.
# Panel seams are cut as narrow grooves, the shape is smoothed with a Subdivision Surface modifier (creases kept tight
# by the dense rings at the grooves), decimated and AO-baked in Cycles like the head, body and limb kits.
# Units on export (three.js axes, +y up, +z front): built 4x real size for a stable bake; each part stores S = .25, the
# scale back to metres. Origins: helmet at the centre of the head, cuirass at the chest centre, pauldron at the shoulder
# joint, bracer / greave / thigh plate hang from their top joint, boot at the ankle.
import bpy, bmesh, sys, os, math, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import charkit as K

F = 4.0          # build scale (metres x F)
NA = 28          # around

def g(x, c, w): return math.exp(-((x - c) / w) ** 2)
def ga(a, c, w):
    d = (a - c + math.pi) % (2 * math.pi) - math.pi
    return math.exp(-(d / w) ** 2)
def groove(t, at, w=.012, depth=.035): return 1 - depth * g(t, at, w)
FRONT, OUT, BACK, IN = 0.0, math.pi / 2, math.pi, -math.pi / 2
def se(a, n):
    s, c = math.sin(a), math.cos(a)
    return math.copysign(abs(s) ** (2 / n), s), math.copysign(abs(c) ** (2 / n), c)

def loft(name, prof, y0, h, NL=40, n=2.6, caps=(.5, .5), ts=None):
    """prof(t, a) -> (w, d, cx, cz, k): half-width, half-depth, centre offset, radial multiplier. t 0 top .. 1 bottom."""
    bm = bmesh.new(); rings = []
    tl = ts or [j / NL for j in range(NL + 1)]
    for t in tl:
        ring = []
        for i in range(NA):
            a = i / NA * 2 * math.pi
            w, d, cx, cz, k = prof(t, a)
            sx, sz = se(a, n)
            # Blender axes: front is -Y, up is +Z
            ring.append(bm.verts.new(((cx + sx * w * k) * F, -(cz + sz * d * k) * F, (y0 - t * h) * F)))
        rings.append(ring)
    for j in range(len(rings) - 1):
        for i in range(NA):
            a, b, c, d = rings[j][i], rings[j][(i + 1) % NA], rings[j + 1][(i + 1) % NA], rings[j + 1][i]
            bm.faces.new((a, d, c, b))
    for end, kk in ((0, caps[0]), (len(rings) - 1, caps[1])):
        base = rings[end]; sgn = 1 if end == 0 else -1; prev = base
        cx = sum(v.co.x for v in base) / NA; cy = sum(v.co.y for v in base) / NA; z0 = base[0].co.z
        rad = max((v.co - base[0].co).length for v in base) / 2
        for s in (1, 2, 3):
            f = math.cos(s / 4 * math.pi / 2); hh = math.sin(s / 4 * math.pi / 2)
            ring = [bm.verts.new((cx + (v.co.x - cx) * f, cy + (v.co.y - cy) * f, z0 + sgn * hh * rad * kk)) for v in base]
            for i in range(NA):
                q = (prev[i], prev[(i + 1) % NA], ring[(i + 1) % NA], ring[i])
                bm.faces.new(q if end == 0 else q[::-1])
            prev = ring
        pole = bm.verts.new((cx, cy, z0 + sgn * rad * kk))
        for i in range(NA):
            tri = (prev[i], prev[(i + 1) % NA], pole)
            bm.faces.new(tri if end == 0 else tri[::-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob)
    for p in me.polygons: p.use_smooth = True
    m = ob.modifiers.new('sub', 'SUBSURF'); m.levels = 1
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.modifier_apply(modifier='sub')
    return ob

def dense(*marks, base=34):
    """ring positions: an even spread plus three tight rings around each groove so seams stay crisp after smoothing"""
    s = {round(j / base, 4) for j in range(base + 1)}
    for m in marks:
        for d in (-.018, -.008, 0, .008, .018):
            if 0 < m + d < 1: s.add(round(m + d, 4))
    return sorted(s)

# ---------------- helmet: 0.30 tall, centred on the head ----------------
def p_helmet(t, a):
    dome = math.sqrt(max(0, 1 - max(0, (.48 - t) / .48) ** 2))
    jaw = 1 - .22 * smooth_(.7, 1, t) * (1 - .6 * ga(a, FRONT, .8))
    w = .15 * (.06 + .94 * dome) * jaw
    d = .168 * (.06 + .94 * dome) * (1 - .1 * smooth_(.75, 1, t))
    cz = .018 * smooth_(.65, 1, t)                                # chin guard juts forward
    k = 1 + .07 * g(t, .33, .045) * ga(a, FRONT, .85)             # brow ridge
    k *= 1 - .13 * g(t, .5, .075) * ga(a, FRONT, .7)              # visor recess
    k *= 1 + .12 * g(t, .55, .08) * (ga(a, OUT, .28) + ga(a, IN, .28))   # ear pods
    k *= 1 + .05 * g(t, .8, .08) * (ga(a, FRONT - .75, .3) + ga(a, FRONT + .75, .3))  # cheek guards
    k *= 1 + .05 * g(t, .12, .12) * (ga(a, FRONT, .1) + ga(a, BACK, .1))  # crest
    k *= groove(t, .22, .008, .02) * groove(t, .86, .008, .025)
    return w, d, 0, cz, k

# ---------------- cuirass: 0.46 tall, chest centre at 0 ----------------
def p_cuirass(t, a):
    sh = smooth_(0, .2, t)
    w = .11 + .15 * sh - .085 * smooth_(.4, .9, t)
    d = .09 + .055 * sh - .025 * smooth_(.45, .9, t)
    cz = .015 * g(t, .3, .2)
    k = 1 + .17 * g(t, .3, .11) * (ga(a, FRONT - .5, .38) + ga(a, FRONT + .5, .38))   # chest plates
    k *= 1 - .05 * ga(a, FRONT, .09) * g(t, .3, .12)                                  # cleft between the plates
    k *= 1 + .07 * g(t, .25, .14) * (ga(a, BACK - .6, .4) + ga(a, BACK + .6, .4))     # shoulder blades
    k *= 1 + .03 * ga(a, BACK, .07) * g(t, .55, .35)                                  # spine ridge
    k *= 1 + .07 * g(t, .2, .06) * (ga(a, OUT, .45) + ga(a, IN, .45))                 # shoulder roll
    for at in (.58, .71, .84): k *= groove(t, at, .009, .035)                        # segmented abdomen
    k *= groove(t, .09, .009, .04) * groove(t, .46, .008, .02)                        # collar seam, plate edge
    return w, d, 0, cz, k

def smooth_(a, b, x):
    x = max(0, min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x)

# ---------------- vest: grunt plate carrier, 0.40 tall, chest centre at 0 ----------------
def p_vest(t, a):
    top = smooth_(0, .12, t)
    w = .17 + .075 * top - .02 * smooth_(.6, 1, t)
    d = .1 + .06 * top
    k = 1 + .07 * ga(a, FRONT, .55) * g(t, .32, .2)                                   # front plate
    k *= 1 + .06 * ga(a, BACK, .6) * g(t, .35, .22)                                   # back plate
    k *= 1 + .12 * g(t, .68, .075) * sum(ga(a, FRONT + o, .12) for o in (-.42, 0, .42))  # three magazine pouches
    k *= 1 + .07 * g(t, .6, .09) * (ga(a, OUT, .2) + ga(a, IN, .2))                   # side pouches
    k *= 1 + .03 * g(t, .1, .05) * (ga(a, FRONT, .5) + ga(a, BACK, .5))               # collar padding
    for at in (.56, .8): k *= groove(t, at, .008, .03)                                # cummerbund webbing
    k *= groove(t, .5, .008, .025)                                                    # plate edge
    return w, d, 0, 0, k

# ---------------- pauldron: layered dome over the shoulder joint, 0.2 tall ----------------
def p_pauldron(t, a):
    dome = math.sqrt(max(0, 1 - max(0, (.5 - t) / .5) ** 2))
    r = .13 * (.06 + .94 * dome)
    k = 1 + .05 * (t > .45) + .05 * (t > .72)                     # two overlapping bands
    k *= 1 + .04 * ga(a, OUT, .5) * (1 - t)                        # flare outward
    k *= groove(t, .45, .01, .02) * groove(t, .72, .01, .02)
    return r * 1.05, r, .012 * t, 0, k

# ---------------- pad: the grunt's soft shoulder pad, quilted fabric over the shoulder joint, 0.17 tall ----------------
def p_pad(t, a):
    dome = math.sqrt(max(0, 1 - max(0, (.55 - t) / .55) ** 2))
    r = .118 * (.08 + .92 * dome)
    k = 1 - .3 * ga(a, IN, .75) * smooth_(.2, 1, t)               # hugs the arm on the inside
    k *= 1 + .06 * ga(a, OUT, .6) * g(t, .7, .2)                  # puffs out over the deltoid
    for i in range(6): k *= 1 - .028 * ga(a, OUT + (i - 2.5) * .42, .045) * smooth_(.15, .3, t)   # quilting stitches down the pad
    k *= groove(t, .38, .012, .03) * groove(t, .66, .012, .03)    # two stitched seams around
    k *= 1 + .05 * g(t, .9, .04)                                  # rolled hem
    return r * 1.08, r * .96, .018 * t, 0, k

# ---------------- bracer: forearm guard hanging from the elbow, 0.24 long ----------------
def p_bracer(t, a):
    w = .062 - .012 * t
    k = 1 + .05 * g(t, .1, .05) + .05 * g(t, .9, .05) + .04 * ga(a, OUT, .4) * g(t, .5, .3)
    for at in (.35, .5, .65): k *= groove(t, at, .01, .03)
    return w, w * 1.06, 0, 0, k

# ---------------- greave: shin guard with knee cop, 0.42 long ----------------
def p_greave(t, a):
    w = .066 - .016 * smooth_(.2, 1, t) + .004 * g(t, .35, .2)
    k = 1 + .26 * g(t, .06, .07) * ga(a, FRONT, .7)                # knee cop
    k *= 1 + .06 * ga(a, FRONT, .25) * g(t, .55, .35)               # shin ridge
    k *= 1 + .04 * g(t, .3, .15) * ga(a, BACK, .8)                  # calf
    k *= groove(t, .16, .01, .04) * groove(t, .88, .01, .03)
    return w, w * 1.08, 0, .006, k

# ---------------- thigh plate: 0.4 long ----------------
def p_thigh(t, a):
    w = .086 - .02 * smooth_(.1, 1, t)
    k = 1 + .06 * ga(a, FRONT, .6) * g(t, .45, .35) + .04 * ga(a, OUT, .5) * g(t, .3, .25)
    k *= groove(t, .5, .01, .03)
    return w, w * 1.04, 0, 0, k

# ---------------- boot: from the ankle down, 0.12 tall, toe forward ----------------
def p_boot(t, a):
    s = smooth_(.25, 1, t)
    w = .055 + .014 * s
    d = .06 + .085 * s
    cz = .055 * s
    k = (1 + .05 * g(t, .15, .08)) * groove(t, .35, .012, .03) * (1 + .04 * ga(a, FRONT, .4) * s)
    return w, d, 0, cz, k

PARTS = [  # name, profile, top y, height, superellipse n, caps
    ('helmet', p_helmet, .155, .31, 2.4, (.2, .5), (.22, .86)),
    ('cuirass', p_cuirass, .23, .46, 3.0, (.35, .5), (.09, .46, .58, .71, .84)),
    ('pauldron', p_pauldron, .07, .2, 2.6, (.2, .3), (.45, .72)),
    ('bracer', p_bracer, 0, .24, 3.0, (.4, .4), (.35, .5, .65)),
    ('greave', p_greave, .03, .42, 2.8, (.6, .4), (.16, .88)),
    ('thighP', p_thigh, 0, .4, 2.6, (.5, .5), (.5,)),
    ('vest', p_vest, .2, .4, 3.4, (.3, .45), (.5, .56, .8)),
    ('boot', p_boot, 0, .12, 3.0, (.3, .25), (.35,)),
    ('pad', p_pad, .06, .17, 2.4, (.2, .3), (.38, .66)),
]

def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    obs = [loft(n, f, y0, h, n=e, caps=c, ts=dense(*m)) for n, f, y0, h, e, c, m in PARTS]
    for ob in obs:
        K.decimate(ob, .32)
        print(ob.name, len(ob.data.polygons), 'faces')
    for ob in obs: ob.hide_render = True
    for ob in obs:
        ob.hide_render = False; K.bake_ao([ob], samples=32); ob.hide_render = True
    kit = {o.name: dict(K.pack(o), S=1 / F) for o in obs}
    js = ('// Generated by tools/blender/armorkit.py in Blender ' + bpy.app.version_string + '. Do not edit by hand.\n'
          '// Hard-surface sci-fi armour (superellipse lofts with panel grooves, Subdivision Surface, Cycles-baked ambient occlusion).\n'
          'export const ARMOR=' + json.dumps(kit, separators=(',', ':')) + ';\n')
    with open(os.path.join(K.ROOT, 'js', 'chars3d', 'armor.js'), 'w') as f: f.write(js)
    print('armor.js', len(js) // 1024, 'KB')
    out = os.environ.get('ARMOR_BLEND')
    if out: bpy.ops.wm.save_as_mainfile(filepath=out)

if __name__ == '__main__':
    main()
