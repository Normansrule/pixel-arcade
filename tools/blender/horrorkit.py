# Pixel Arcade horror kit, built in Blender (bpy 5.x):  python3 tools/blender/horrorkit.py  -> js/chars3d/stalker.js
# The stalker of HOLLOW MANOR (manor/): a gaunt, too-tall figure in a torn burial veil, with a cracked porcelain face,
# a hanging jaw and long-fingered hands. Rigid parts with the pivot at the joint (torso at the hips, head at the neck, jaw
# at the hinge, upper arm at the shoulder, forearm at the elbow, hand at the wrist, thigh at the hip, shin with the foot
# at the knee), so the game can give it a lurching gait, a tilted head and a slow reach.
# Organic masses are unions of ellipsoids and Skin-modifier chains fused by a voxel Remesh (the brawler kit's helpers),
# then carved: ribs and a sunken belly on the torso, eye sockets and a mouth slit on the face. The veil and hood are thin
# solidified shells with torn, noisy hems. Every vertex carries a palette slot (flesh, porcelain, cloth, hollow, nail);
# each part's ambient occlusion is baked in Cycles into vertex colours. Left limbs only: the game mirrors them.
# Authoring axes: x = the creature's left, y = up, z = forward (three.js axes).
import bpy, bmesh, sys, os, math, json, random
from mathutils import Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import charkit as K
import brawlkit as BK
from brawlkit import sph, skin, fuse, deform, dec, joinall, tri_count, B, A

FLESH, PORC, CLOTH, HOLLOW, NAIL = range(5)
PI = math.pi
RND = random.Random(1347)
PARTS = {}

def smooth(a, b, x):
    t = max(0.0, min(1.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)

def noise1(x, seed=0):
    """cheap smooth 1D value noise for hems."""
    r = random.Random(seed)
    pts = [r.random() for _ in range(64)]
    i = int(math.floor(x)) % 63; f = x - math.floor(x); f = f * f * (3 - 2 * f)
    return pts[i] * (1 - f) + pts[i + 1] * f

def part(name, pieces):
    """pieces: [(slot or fn(p)->slot, object)] -> one joined object with a per-vertex 'slot' attribute."""
    obs = []
    for slot, ob in pieces:
        at = ob.data.attributes.new('slot', 'INT', 'POINT')
        for v, d in zip(ob.data.vertices, at.data):
            d.value = slot(A(v.co)) if callable(slot) else slot
        obs.append(ob)
    o = joinall(obs); o.name = name
    PARTS[name] = o
    return o

def shell(rows, seg, keep=None, thick=.012, name='shell'):
    """a thin cloth shell from rings of points rows[i] = fn(angle) -> (x, y, z); faces where keep(i, j, p) is false are
    torn away. Solidified, smooth shaded. Authoring axes."""
    bm = bmesh.new(); vs = []
    for i, ring in enumerate(rows):
        vs.append([bm.verts.new(B(ring(j / seg * 2 * PI))) for j in range(seg)])
    for i in range(len(rows) - 1):
        for j in range(seg):
            k = (j + 1) % seg
            c = (A(vs[i][j].co) + A(vs[i + 1][k].co)) / 2
            if keep and not keep(i, j, c): continue
            bm.faces.new((vs[i][j], vs[i][k], vs[i + 1][k], vs[i + 1][j]))
    for v in [v for v in bm.verts if not v.link_faces]: bm.verts.remove(v)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob)
    so = ob.modifiers.new('so', 'SOLIDIFY'); so.thickness = thick; so.offset = 0
    ss = ob.modifiers.new('ss', 'SUBSURF'); ss.levels = 1
    BK.apply_mods(ob)
    for p in me.polygons: p.use_smooth = True
    return ob

def cone(p, d, r, l, seg=6):
    """a small pointed cone (nail, tooth) from p along d, authoring axes."""
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r * .08, depth=l)
    d = Vector(d).normalized(); q = Vector((0, 0, 1)).rotation_difference(d).to_matrix()
    for v in bm.verts: v.co = B(q @ v.co + Vector(p) + d * l * .5)
    me = bpy.data.meshes.new('cone'); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new('cone', me); bpy.context.scene.collection.objects.link(ob)
    return ob

# ---------------------------------------------------------------- torso (pivot at the hips), veil hung from the shoulders
NECK = (0, .93, .2)          # head pivot in torso space
SHOULDER = (.25, .82, .06)   # left shoulder pivot in torso space
HIP = (.11, -.03, 0)         # left hip pivot in torso space

def torso():
    spine = skin([([(0, 0, 0), (0, .25, -.03), (0, .5, -.02), (0, .72, .05), (0, .86, .13), (0, .95, .2)],
                   [(.1, .08), (.075, .06), (.08, .07), (.09, .08), (.06, .055), (.045, .045)], None),
                  ([(0, .85, .11), (.14, .85, .08), (.25, .82, .05)], [.035, .03, .045], None),
                  ([(0, .85, .11), (-.14, .85, .08), (-.25, .82, .05)], [.035, .03, .045], None)], sub=2)
    ribs = sph((0, .56, .02), (.16, .2, .115), seg=18, rings=12)
    pelvis = sph((0, .01, -.01), (.15, .085, .09), seg=14, rings=8)
    shoulders = [sph((s * .25, .82, .05), (.065, .06, .065), seg=10, rings=6) for s in (1, -1)]
    blades = [sph((s * .1, .68, -.08), (.07, .1, .035), seg=10, rings=6) for s in (1, -1)]
    body = fuse([spine, ribs, pelvis] + shoulders + blades, voxel=.012, smooth=5, disp=.006, disp_size=.05)
    def carve(p):
        # ribs: ridges round the chest; the belly sinks under them; the spine knuckles stand out at the back
        q = Vector(p)
        if .3 < p.y < .74 and p.z > -.05:
            k = smooth(.3, .42, p.y) * smooth(.74, .62, p.y) * (.6 + .4 * smooth(-.05, .08, p.z))
            r = max(0, math.cos((p.y - .33) / .068 * 2 * PI - abs(p.x) * 6))
            q += Vector((p.x, 0, p.z)).normalized() * (-.012 * k * (1 - r))
        if .1 < p.y < .34 and p.z > 0:
            q.z -= .028 * smooth(.1, .2, p.y) * smooth(.34, .26, p.y) * smooth(0, .06, p.z)
        if p.z < -.05 and abs(p.x) < .03:
            q.z -= .01 * max(0, math.sin(p.y * 38))
        return q
    deform(body, carve); dec(body, 1700)
    # the veil: a long torn shroud from the shoulders to below the knees, open at the front below the ribs
    top, bot = .84, -.78
    def ring(i, n=16):
        t = i / n; y = top + (bot - top) * t
        rx = .2 + .2 * t + .06 * math.sin(t * PI); rz = .13 + .14 * t
        def f(a):
            fold = 1 + .07 * math.sin(a * 7 + t * 3) * t + .04 * math.sin(a * 13 + 1) * t
            x = math.sin(a) * rx * fold; z = math.cos(a) * rz * fold - .03 - .05 * t
            return (x, y - .02 * math.cos(a * 2), z)
        return f
    hem = lambda a: bot + .26 * noise1(a * 3.1, 7) + .14 * abs(math.sin(a * 5.5))
    def keep(i, j, c):
        a = math.atan2(c.x, c.z)
        if c.y < hem(a + PI): return False
        if c.y < .3 and abs(a) < .32 + (.3 - c.y) * .3: return False          # front slit for the legs
        if RND.random() < .025 and c.y < .4: return False                       # moth holes
        return True
    veil = shell([ring(i) for i in range(17)], 40, keep, thick=.012, name='veil')
    dec(veil, 1500)
    return part('stalkerTorso', [(FLESH, body), (CLOTH, veil)])

# ---------------------------------------------------------------- head (pivot at the top of the neck), hood, hair
JAW = (0, .155, .07)

def head():
    neck = skin([([(0, -.04, -.01), (0, .06, .01), (0, .13, .03)], [.05, .042, .05], None)], sub=2)
    skull = sph((0, .27, .02), (.098, .155, .115), seg=20, rings=14)
    crown = sph((0, .33, -.03), (.1, .11, .105), seg=16, rings=10)
    cheeks = [sph((s * .055, .2, .07), (.04, .05, .04), seg=10, rings=6) for s in (1, -1)]
    brow = sph((0, .3, .09), (.085, .03, .04), seg=12, rings=6)
    h = fuse([neck, skull, crown, brow] + cheeks, voxel=.008, smooth=6, disp=.003, disp_size=.04)
    eyes = [(s * .04, .275, .115) for s in (1, -1)]
    def carve(p):
        q = Vector(p)
        for e in eyes:      # deep sockets
            d2 = ((p.x - e[0]) / .026) ** 2 + ((p.y - e[1]) / .03) ** 2
            if p.z > .05: q.z -= .038 * math.exp(-d2)
        d2 = (p.x / .012) ** 2 + ((p.y - .175) / .03) ** 2          # a thin, too-long mouth slit
        if p.z > .05: q.z -= .02 * math.exp(-d2)
        if p.z > .05: q.z -= .012 * math.exp(-((p.x / .015) ** 2 + ((p.y - .23) / .02) ** 2)) * -1   # a sharp nose ridge
        return q
    deform(h, carve); dec(h, 1300)
    def face_slot(p):
        for e in eyes:
            if ((p.x - e[0]) / .022) ** 2 + ((p.y - e[1]) / .026) ** 2 < 1 and p.z > .06: return HOLLOW
        if (p.x / .01) ** 2 + ((p.y - .175) / .026) ** 2 < 1 and p.z > .06: return HOLLOW
        return PORC if p.z > .02 + .1 * smooth(.38, .46, p.y) and p.y > .12 else FLESH
    # hood: a shell round the back of the skull that falls over the shoulders; the face stays open
    def hring(i, n=14):
        t = i / n
        def f(a):
            el = 1.15 - t * 2.3                                  # from above the crown down past the jaw
            r = (.13 + .018 * t) * max(.3, math.cos(min(el, 1.2))) + .16 * smooth(.45, 1, t)
            y = .29 + math.sin(el) * .16 - .2 * smooth(.5, 1, t)
            sag = 1 + (.04 + .1 * t) * math.sin(a * 6 + t * 2.5) + .04 * math.sin(a * 11 + 2) * t
            return (math.sin(a) * r * 1.08 * sag, y, math.cos(a) * r * sag - .025 - .07 * t)
        return f
    def hkeep(i, j, c):
        a = abs(math.atan2(c.x, c.z + .01))
        if a < .78 - .25 * smooth(.32, .16, c.y) + .2 * smooth(.38, .46, c.y): return False      # the face opening
        return c.y > -.24 + .1 * noise1(math.atan2(c.x, c.z) * 3.3, 3)
    hood = shell([hring(i) for i in range(15)], 34, hkeep, thick=.01, name='hood')
    dec(hood, 800)
    # long dark hair spilling out of the hood across one side of the face, in uneven wet clumps
    hair = []
    for k in range(5):
        x0 = .012 + k * .02 + RND.uniform(-.005, .005); z0 = .1 - k * .01; ln = .3 + RND.random() * .22
        pts = [(x0, .37, z0)]
        for m in range(1, 6):
            u = m / 5
            pts.append((x0 + .03 * u + RND.uniform(-.01, .01), .37 - ln * u, z0 + .035 * math.sin(u * 2.6) + RND.uniform(-.008, .008)))
        hair.append(skin([(pts, [.011, .013, .011, .009, .006, .002], None)], sub=1))
    hr = joinall(hair); dec(hr, 500)
    return part('stalkerHead', [(face_slot, h), (CLOTH, hood), (HOLLOW, hr)])

def jaw():
    j = fuse([skin([([(0, 0, 0), (0, -.06, .03), (0, -.12, .04)], [(.05, .03), (.042, .028), (.028, .022)], None)], sub=2),
              sph((0, -.1, .035), (.035, .03, .028), seg=10, rings=6)], voxel=.006, smooth=4)
    dec(j, 300)
    teeth = joinall([cone((x, -.005, .055 - abs(x) * .3), (0, 1, .15), .006, .024 + .01 * RND.random()) for x in (-.03, -.015, 0, .015, .03)])
    return part('stalkerJaw', [(lambda p: HOLLOW if p.z < .015 and p.y > -.08 else PORC, j), (NAIL, teeth)])

# ---------------------------------------------------------------- limbs (left side; pivots at the joints)
UPPER, FORE, THIGH, SHIN = .64, .6, .55, .55

def arm():
    u = skin([([(0, 0, 0), (0, -.32, .0), (0, -UPPER, -.01)], [(.055, .05), (.036, .034), (.04, .036)], None)], sub=2)
    dec(u, 320); part('stalkerUpper', [(FLESH, u)])
    f = skin([([(0, 0, 0), (0, -.3, .01), (0, -FORE, 0)], [(.04, .036), (.028, .026), (.024, .02)], None)], sub=2)
    dec(f, 280); part('stalkerFore', [(FLESH, f)])
    chains = [([(0, 0, 0), (0, -.1, .0)], [(.045, .016), (.04, .014)], None)]
    tips = []
    for k, x in enumerate((-.03, -.01, .01, .03)):
        L = 1 - abs(x) * 6
        pts = [(x, -.1, 0), (x * 1.25, -.1 - .13 * L, .015), (x * 1.45, -.1 - .25 * L, .04), (x * 1.55, -.1 - .34 * L, .075)]
        chains.append((pts, [.012, .01, .008, .005], 1)); tips.append((pts[-1], (x * .3, -.6, .5)))
    th = [(.04, -.03, .015), (.075, -.1, .04), (.09, -.17, .07)]
    chains.append((th, [.012, .01, .006], 0)); tips.append((th[-1], (.2, -.5, .6)))
    h = skin(chains, sub=2)
    dec(h, 700)
    nails = joinall([cone(p, d, .007, .04) for p, d in tips])
    part('stalkerHand', [(FLESH, h), (NAIL, nails)])

def leg():
    t = skin([([(0, 0, 0), (0, -.27, .02), (0, -THIGH, 0)], [(.072, .066), (.055, .05), (.045, .042)], None)], sub=2)
    dec(t, 320); part('stalkerThigh', [(FLESH, t)])
    s = skin([([(0, 0, 0), (0, -.28, -.03), (0, -SHIN, -.025), (0, -SHIN - .04, .03), (0, -SHIN - .055, .13), (0, -SHIN - .06, .2)],
               [(.045, .042), (.033, .03), (.03, .028), (.035, .03), (.03, .016), (.02, .012)], None)]
             + [([(x * .5, -SHIN - .06, .19), (x, -SHIN - .065, .26), (x * 1.2, -SHIN - .07, .31)], [.012, .009, .006], 5) for x in (-.03, 0, .03)], sub=2)
    dec(s, 560)
    nails = joinall([cone((x * 1.2, -SHIN - .07, .31), (0, -.3, 1), .006, .03) for x in (-.03, 0, .03)])
    part('stalkerShin', [(FLESH, s), (NAIL, nails)])

def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    torso(); head(); jaw(); arm(); leg()
    obs = list(PARTS.values())
    for o in obs: o.hide_render = True
    for o in obs:
        o.hide_render = False; K.bake_ao([o], samples=int(os.environ.get('AO_SAMPLES', '32'))); o.hide_render = True
    kit = {}; total = 0
    for name, o in PARTS.items():
        kit[name] = BK.pack(o, False); total += tri_count(o)
        print(name, tri_count(o), 'tris')
    print('total', total, 'tris')
    meta = {'neck': NECK, 'shoulder': SHOULDER, 'hip': HIP, 'jaw': JAW, 'upper': UPPER, 'fore': FORE, 'thigh': THIGH, 'shin': SHIN,
            'eyes': [[.04, .275, .1], [-.04, .275, .1]], 'slots': ['flesh', 'porcelain', 'cloth', 'hollow', 'nail']}
    js = ('// Generated by tools/blender/horrorkit.py in Blender ' + bpy.app.version_string + '. Do not edit by hand.\n'
          '// The HOLLOW MANOR stalker as rigid sculpted parts with pivots at their joints: quantised positions (p),\n'
          '// normals (N), baked ambient occlusion (a), palette slot per vertex (s: flesh, porcelain, cloth, hollow, nail),\n'
          '// triangles (i). Left limbs only; the game mirrors them. Axes: x = the creature\'s left, y = up, z = forward.\n'
          'export const STALKER=' + json.dumps(kit, separators=(',', ':')) + ';\n'
          'export const STALKER_META=' + json.dumps(meta, separators=(',', ':')) + ';\n')
    out = os.environ.get('HORROR_OUT') or os.path.join(K.ROOT, 'js', 'chars3d', 'stalker.js')
    with open(out, 'w') as f: f.write(js)
    print(out, len(js) // 1024, 'KB')
    if os.environ.get('HORROR_BLEND'): bpy.ops.wm.save_as_mainfile(filepath=os.environ['HORROR_BLEND'])

if __name__ == '__main__':
    main()
