# Pixel Arcade champion kit, built in Blender (bpy 5.x):  python3 tools/blender/champkit.py  -> js/chars3d/champs.js
# The sixteen original champions of AEONFALL (moba/), its four minion types and its lane structures, each sculpted as
# rigid parts with the pivot at the joint: hips, torso, head, upper arm, forearm with the hand, thigh, shin with the foot,
# plus the weapon in each hand, capes, halos and orbiting shards on their own pivots. The beast rider sits on a mount with
# its own body, head and legs. Organic masses are unions of ellipsoids and Skin-modifier limbs fused by a voxel Remesh;
# gear is modelled as separate pieces so colour borders stay crisp. Every piece carries a palette slot (suit, trim, skin,
# glow, hair, glove, boot, white, dark, accent); the part is decimated piece by piece, joined, and its ambient occlusion is
# baked in Cycles into vertex colours. Left limbs only: the game mirrors them.
# The kit also authors the animation clips (run, auto-attack per weapon style, four ability casts, recall, death) as
# keyframed joint angles, exported next to the meshes.
# Authoring axes: x = the champion's left, y = up, z = forward (three.js axes). Blender sees (x, -z, y).
#   python3 tools/blender/champkit.py haldor sable   builds just those into $CHAMP_OUT (a scratch preview file).
import bpy, sys, os, math, json, random
from mathutils import Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import charkit as K
import brawlkit as BK
from brawlkit import (sph, ico, box, cyl, torus, lathe, prism, star, skin, fuse, dec, joinall, deform, fin, mirror, both,
                      Dims, torso_blob, neck, head_blob, arm_upper, forearm, fist, thigh, shin, boot, sole, pelvis, cut,
                      spikes, surface_z, tri_count, rock, shard)

SUIT, TRIM, SKIN, GLOW, HAIR, GLOVE, BOOT, WHITE, DARK, ACC = range(10)
PI = math.pi
PARTS = BK.PARTS
META = {}

def part(name, pieces, flat=False, cap=170):
    """like the brawler kit's part(), but every piece without its own budget is capped so a champion stays near 3k triangles."""
    out = []
    for it in pieces:
        if len(it) > 2 and it[2]: out.append(it)
        else: out.append((it[0], it[1], cap if tri_count(it[1]) > cap else None))
    return BK.part(name, out, flat)

# ---------------------------------------------------------------- small shared pieces
def eyes(h, r, ex=.34, ey=.06, kind='face', size=1.0, brow=True, tilt=.12):
    """eyes placed on the sculpted head surface: whites + pupils + brows, or glowing slits."""
    out = []
    z = surface_z(h, r * ex, r * ey)
    for s in (1, -1):
        x = s * r * ex
        if kind == 'face':
            out.append((WHITE, sph((x, r * ey, z - r * .06), (r * .17 * size, r * .19 * size, r * .1), seg=8, rings=5)))
            out.append((DARK, sph((x * .95, r * ey - r * .01, z + r * .015), (r * .085 * size, r * .115 * size, r * .06), seg=6, rings=4)))
            if brow: out.append((HAIR, box((x * 1.03, r * (ey + .25), z - r * .03), (r * .34, r * .075, r * .1), bevel=r * .02, rot=(0, s * .35, -s * tilt), seg=1)))
        else:
            out.append((GLOW, sph((x, r * ey, z - r * .03), (r * .2 * size, r * .075 * size, r * .08), rot=(0, s * .3, -s * .28), seg=8, rings=5)))
    return out

def mouth(h, r, y=-.46, w=.26):
    z = surface_z(h, 0, r * y)
    return (DARK, box((0, r * y, z - r * .025), (r * w, r * .045, r * .06), bevel=r * .018, seg=1))

def hair_cap(r, k=1.07, front=(0, .42, .42), fn=(0, -.5, .85), low=-.25, y0=.1):
    """a skull cap slightly bigger than the head, cut away over the face and below the ears."""
    c = sph((0, r * y0, -r * .05), (r * k, r * k * .98, r * k * 1.03), seg=18, rings=12)
    c = cut(c, (0, r * front[1], r * front[2]), fn, fill=False)
    c = cut(c, (0, r * low, 0), (0, -1, 0), fill=False)
    return c

def locks(r, n=7, spread=2.2, up=1.0, back=1.0, rad=.32, y=.62, L=1.2, seed=1):
    """spiky locks sweeping back from the crown."""
    rnd = random.Random(seed); sp = []
    for i in range(n):
        t = i / max(1, n - 1) - .5; ang = t * spread
        x = math.sin(ang) * r * .7; yy = r * y + math.cos(ang) * r * .25
        LL = r * L * (1 - abs(t) * .7) * (.85 + rnd.random() * .3)
        sp.append(([(x, yy - r * .2, r * .1), (x * 1.2, yy + LL * .35 * up, -r * .3 * back), (x * 1.4, yy + LL * .45 * up, -r * .3 - LL * .8 * back)], [r * rad, r * rad * .8, r * .03]))
    return sp

def belt(D, y, k=1.0, th=None):
    return torus((0, y, 0), D.tw * .84 * k, th or D.H * .022, s=(1, 1.4, D.td / D.tw * 1.08), seg=18, rseg=5)

def pauldron(D, k=1.0, y=.25, drop=.0):
    a = D.ar
    o = fuse([sph((a * .35, a * y, 0), (a * 1.85 * k, a * 1.45 * k, a * 1.9 * k))], a * .14, 2, 160)
    return cut(o, (0, -a * (.6 + drop), 0), (0, -1, 0), fill=True)

def rim_ring(D, y, r, th, sx=1.0, sz=1.0):
    return torus((0, y, 0), r, th, s=(sx, 1, sz), seg=16, rseg=4)

def bracer(D, y0, y1, k0=1.15, k1=1.35, flare=1.45):
    a = D.ar
    return lathe([(a * k0 * .95, y0), (a * k0, y0 - (y1 - y0) * -.02), (a * k1, (y0 + y1) / 2), (a * flare, y1), (a * flare * .92, y1 - a * .15)], seg=12)

def greave(D, y0, y1, k0=1.2, k1=1.35):
    l = D.lr
    return lathe([(l * k0 * .9, y0 + l * .1), (l * k0, y0), (l * k1, (y0 + y1) / 2), (l * k0 * 1.05, y1), (l * k0 * .9, y1 - l * .1)], seg=12)

def skirt(D, L, flare=1.6, top=.78, seg=20, hem=None, sz=.92):
    tw = D.tw
    prof = [(tw * top, tw * .25), (tw * (top + .14), -L * .05), (tw * (top + .3 + flare * .12), -L * .35), (tw * flare * .95, -L * .75), (tw * flare, -L)]
    prof += [(tw * flare * .93, -L * .98), (tw * flare * .82, -L * .72), (tw * (top + .2), -L * .3), (tw * top * .95, 0)]
    return lathe(prof, seg=seg, s=(1, 1, sz), loop=True)

def cape(D, L, w=1.0, tails=0, curl=.25, th=None):
    """a cloth panel hanging from the upper back; its pivot is the shoulder line at the back of the torso."""
    tw = D.tw * w
    pts = [(-tw * .95, 0, 0), (tw * .95, 0, 0)]
    if tails:
        n = tails; hem = []
        for i in range(n + 1):
            x = tw * (1.15 - 2.3 * i / n); yy = -L * (1.0 if i % 2 == 0 else .82)
            hem.append((x, yy, -L * .1))
        pts += hem
    else:
        pts += [(tw * 1.2, -L, -L * .1), (0, -L * 1.04, -L * .12), (-tw * 1.2, -L, -L * .1)]
    o = fin(pts, th or D.H * .014, sub=2)
    return deform(o, lambda p: Vector((p.x, p.y, p.z - curl * (p.x / max(tw, 1e-3)) ** 2 * D.td * .6 - .1 * D.td * (-p.y / L))))

def sword(L=.95, w=.09, guard=.26, slot_b=WHITE, slot_g=TRIM, glow=True, grip=.2):
    """a straight sword held in the fist: grip at the origin, blade along +z."""
    blade = prism([(-w, 0), (w, 0), (w * .95, L * .8), (0, L), (-w * .95, L * .8)], w * .28, rot=(PI / 2, 0, 0))
    blade = deform(blade, lambda p: Vector((p.x, p.y, p.z)))
    g = box((0, 0, w * .4), (guard, w * .7, w * .55), bevel=w * .2, seg=2)
    hilt = cyl((0, 0, w * .2), (0, 0, -grip), w * .32, w * .3, 8)
    pom = sph((0, 0, -grip - w * .3), w * .5, seg=8, rings=6)
    out = [(slot_b, blade), (slot_g, g), (GLOVE, hilt), (slot_g, pom)]
    if glow: out.append((GLOW, box((0, 0, L * .42), (w * .5, w * .38, L * .62), bevel=w * .1, seg=1)))
    return out

def staff_y(L=1.8, below=.55, r=.035, slot=TRIM, bend=None, seg=8):
    """a staff through the fist, vertical in the hand: most of it above (+y), a little below."""
    pts = [(0, -L * below, r * .2), (0, 0, r * .5), (0, L * (1 - below) * .5, r * .2), (0, L * (1 - below), 0)]
    if bend: pts = [(p[0] + bend[0] * (i % 2), p[1], p[2] + bend[1] * (i % 3 == 1)) for i, p in enumerate(pts)]
    return skin([(pts, [r * .8, r, r * .9, r * .8], None)], sub=1)

def bow_z(L=.95, r=.03, curve=.18):
    """a recurve bow held in the left fist: limbs along z, belly forward (+x is outward), string behind."""
    up = [(0, 0, 0), (-r, curve * .5 * L, L * .45), (-r * 2, curve * .2 * L, L * .9), (0, -curve * .15 * L, L * 1.0)]
    lo = [(p[0], p[1], -p[2]) for p in up]
    lim = joinall([skin([(up, [r * 1.3, r * 1.1, r * .8, r * .5], None)], sub=1), skin([(lo, [r * 1.3, r * 1.1, r * .8, r * .5], None)], sub=1)])
    string = cyl((0, -curve * .15 * L + r * .3, L * .98), (0, -curve * .15 * L + r * .3, -L * .98), r * .18, r * .18, 4)
    return lim, string

# ---------------------------------------------------------------- humanoid scaffolding
def dims(H, build='mid', leg=.46, **kw):
    """heroic proportions: longer legs and a smaller head than the brawler kit's toon fighters."""
    kw.setdefault('hr', H * .115); kw.setdefault('torsoL', H * .27); kw.setdefault('upA', H * .17); kw.setdefault('foA', H * .16)
    D = Dims(H, build, **kw)
    D.leg = H * leg; D.thigh = D.leg * .5; D.shin = D.leg * .5
    if build == 'heavy': D.ar *= .9; D.lr *= .92
    return D

def std_arm(D, k=1.0):
    return arm_upper(D, 1.2 * k, 1.22 * k, .92 * k)

def finish(id, D, style, pal, **kw):
    m = D.meta(**kw)
    m['style'] = style; m['pal'] = pal
    META[id] = m

# ---------------------------------------------------------------- HALDOR, the Sunsworn: a sun-knight in ivory plate
def haldor():
    D = dims(2.1, 'heavy'); tw, td, tL, r, a, l, H = D.tw, D.td, D.torsoL, D.hr, D.ar, D.lr, D.H
    t = torso_blob(D, chest=1.06, waist=.82, pecs=.6, tris=330)
    plate = fuse([sph((0, tL * .66, td * .3), (tw * .98, tL * .36, td * .86)), sph((0, tL * .34, td * .22), (tw * .84, tL * .26, td * .82))], H * .012, 3, 220)
    sun = star(12, tw * .1, tw * .26, td * .16, (0, tL * .66, td * 1.1))
    sunc = sph((0, tL * .66, td * 1.16), (tw * .12, tw * .12, td * .08), seg=10, rings=6)
    gorget = lathe([(r * .55, tL * .88), (r * .92, tL * .95), (r * .98, tL * 1.08), (r * .7, tL * 1.12)], seg=16, s=(1.15, 1, 1))
    bk = fuse([sph((0, tL * .6, -td * .3), (tw * .9, tL * .4, td * .7))], H * .012, 2, 120)
    part('haldorTorso', [(SUIT, t), (SUIT, plate), (SUIT, bk), (GLOW, sun), (WHITE, sunc), (TRIM, gorget), (TRIM, rim_ring(D, tL * .18, tw * .86, H * .014, 1, td / tw * 1.12)), (SKIN, neck(D))])
    tass = both(lambda: box((tw * .5, -tw * .3, td * .15), (tw * .42, tw * .55, td * 1.1), bevel=H * .01, rot=(0, 0, .18), seg=2))
    tabard = fin([(-tw * .38, tw * .1, td * 1.02), (tw * .38, tw * .1, td * 1.02), (tw * .32, -D.leg * .55, td * 1.12), (0, -D.leg * .62, td * 1.14), (-tw * .32, -D.leg * .55, td * 1.12)], H * .012, 1)
    emb = star(8, tw * .06, tw * .15, H * .02, (0, -tw * .5, td * 1.14))
    part('haldorHips', [(GLOVE, pelvis(D, 1.04, tris=160)), (GLOVE, belt(D, tw * .15, 1.05)), (TRIM, box((0, tw * .15, td * 1.0), (tw * .4, H * .05, H * .03), bevel=H * .008, seg=1)),
                        (SUIT, tass[0]), (SUIT, tass[1]), (ACC, tabard), (GLOW, emb)])
    h = head_blob(D, jaw=1.05, nose=1.0, brow=1.1, chin=1.05, tris=330)
    helm = hair_cap(r, 1.12, front=(0, .25, .55), fn=(0, -.62, .8), low=-.55)
    cheek = both(lambda: fuse([sph((r * .78, -r * .3, r * .2), (r * .3, r * .52, r * .55))], r * .06, 2, 80))
    crest = fin([(0, r * .9, r * .5), (0, r * 1.45, r * .2), (0, r * 1.55, -r * .5), (0, r * 1.2, -r * 1.1), (0, r * .9, -r * .7)], r * .14)
    beard = fuse([sph((0, -r * .7, r * .55), (r * .55, r * .4, r * .4)), sph((0, -r * .45, r * .75), (r * .4, r * .12, r * .2))], r * .05, 3, 140, r * .03, .05)
    part('haldorHead', [(SKIN, h), (SUIT, helm, 300), (SUIT, cheek[0]), (SUIT, cheek[1]), (TRIM, crest), (HAIR, beard),
                        (TRIM, torus((0, r * .28, -r * .02), r * 1.12, r * .06, s=(1, 1, 1.05), rot=(-.25, 0, 0), seg=20, rseg=4))] + eyes(h, r, .34, .06, size=.9) + [mouth(h, r, -.42)])
    # halo: a ring of sun rays that turns slowly behind the head
    rays = star(16, r * .95, r * 1.45, r * .08, (0, 0, 0))
    part('haldorHalo', [(GLOW, rays), (TRIM, torus((0, 0, 0), r * 1.0, r * .06, rot=(PI / 2, 0, 0), seg=24, rseg=4))])
    part('haldorArmU', [(GLOVE, std_arm(D), 120), (SUIT, pauldron(D, .95), 200), (TRIM, torus((0, -a * .55, 0), a * 1.9, a * .14, s=(1, 1, 1), rot=(.0, 0, 0), seg=14, rseg=4))])
    F = D.foA
    part('haldorArmF', [(GLOVE, forearm(D), 90), (SUIT, bracer(D, -F * .05, -F * .78, 1.15, 1.3, 1.42)), (SUIT, fist(D, 1.4, 160)), (TRIM, torus((0, -F * .76, 0), a * 1.55, a * .12, seg=12, rseg=4))])
    part('haldorThigh', [(SUIT, thigh(D, 1.38, 1.3, 1.05), 130), (TRIM, sph((0, -D.thigh * .98, l * .55), (l * .8, l * .7, l * .55), seg=10, rings=6))])
    S = D.shin
    part('haldorShin', [(SUIT, shin(D), 90), (SUIT, greave(D, -S * .05, -S * .62, 1.25, 1.42)), (SUIT, boot(D, 1.08, 1.0, 220)), (DARK, sole(D, 1.08), 40), (TRIM, torus((0, -S * .6, 0), l * 1.38, l * .13, seg=12, rseg=4))])
    part('haldorCape', [(ACC, cape(D, D.leg * 1.25, 1.05, tails=0, curl=.3)), (TRIM, cyl((-tw * 1.0, 0, 0), (tw * 1.0, 0, 0), H * .02, H * .02, 6))])
    part('haldorWpn', sword(1.05, .1, .3))
    # sun shield on the left forearm, face outward
    sh = lathe([(0, H * .02), (H * .17, H * .018), (H * .19, 0), (H * .19, -H * .02), (0, -H * .03)], seg=22, rot=(0, 0, -PI / 2), c=(a * 1.7, F * .35, 0))
    boss = star(10, H * .04, H * .1, H * .03, (a * 1.7 + H * .03, F * .35, 0), rot=(0, PI / 2, 0))
    rim = torus((a * 1.7 + H * .005, F * .35, 0), H * .185, H * .015, rot=(0, 0, PI / 2), seg=22, rseg=4)
    part('haldorOff', [(SUIT, sh), (GLOW, boss), (TRIM, rim)])
    finish('haldor', D, 'shield', {'suit': '#e9e1c8', 'trim': '#e2b142', 'skin': '#c98f6a', 'glow': '#ffcf5a', 'hair': '#9a6a34', 'glove': '#6b4a2e', 'boot': '#5a5048', 'white': '#fff4da', 'dark': '#2a2420', 'acc': '#c23b2a'},
           extra=[{'part': 'Halo', 'bone': 'head', 'at': [0, round(r * .2, 4), round(-r * 1.25, 4)], 'fx': 'spin'},
                  {'part': 'Cape', 'bone': 'torso', 'at': [0, round(tL * .9, 4), round(-td * .9, 4)], 'fx': 'cape'}],
           wpn='Wpn', off='Off', scale=1.32)

# ---------------------------------------------------------------- shared builders for the rest of the roster
def std_limbs(id, D, sleeve=SKIN, glove=SKIN, pants=SUIT, bootc=BOOT, pauld=None, bracer_slot=None, greave_slot=None, fistk=1.3,
              pk=.85, extraU=(), extraF=(), extraT=(), extraS=(), bootk=1.0, fore=SKIN):
    a, l, F, S = D.ar, D.lr, D.foA, D.shin
    U = [(sleeve, std_arm(D), 100)]
    if pauld is not None: U.append((pauld, pauldron(D, pk), 150))
    part(id + 'ArmU', U + list(extraU))
    Fp = [(fore, forearm(D), 70), (glove, fist(D, fistk, 130))]
    if bracer_slot is not None: Fp.append((bracer_slot, bracer(D, -F * .1, -F * .75, 1.1, 1.25, 1.35)))
    part(id + 'ArmF', Fp + list(extraF))
    part(id + 'Thigh', [(pants, thigh(D), 100)] + list(extraT))
    Sp = [(pants, shin(D), 70), (bootc, boot(D, bootk, 1.0, 190)), (DARK, sole(D, bootk), 36)]
    if greave_slot is not None: Sp.append((greave_slot, greave(D, -S * .1, -S * .6)))
    part(id + 'Shin', Sp + list(extraS))

def robe_hips(id, D, L, body=SUIT, hem=TRIM, flare=1.5, extra=(), sz=.92):
    tw = D.tw
    pcs = [(body, pelvis(D, tris=110)), (body, skirt(D, L, flare, sz=sz), 240), (hem, torus((0, -L * .985, 0), tw * flare * .985, D.H * .011, s=(1, 1, sz), seg=22, rseg=4)), (hem, belt(D, tw * .15))]
    part(id + 'Hips', pcs + list(extra))

def hood(r, k=1.22, open_=.55, peak=1.0):
    c = sph((0, r * .14, -r * .08), (r * k, r * k * 1.02, r * k * 1.05), seg=18, rings=12)
    c = cut(c, (0, -r * .05, r * open_), (0, -.3, 1), fill=False)
    c = cut(c, (0, -r * .95, 0), (0, -1, 0), fill=False)
    pk = skin([([(0, r * .75, -r * .35), (0, r * 1.05 * peak, -r * 1.0), (0, r * .8 * peak, -r * 1.65 * peak)], [r * .5, r * .3, r * .04], None)], sub=1)
    return [c, pk]

def long_hair(r, L=1.6, w=1.0, back=.5):
    return fuse([sph((0, r * .15, -r * back), (r * .98 * w, r * .92, r * .66)), sph((0, -r * L * .45, -r * (back + .15)), (r * .82 * w, r * L * .55, r * .38))], r * .07, 3, 200)

def crown_shards(r, n=5, y=.62, rad=.86, L=.75, slot=GLOW, spread=2.0):
    out = []
    for i in range(n):
        t = i / (n - 1) - .5; an = t * spread
        p = (math.sin(an) * r * rad, r * y, math.cos(an) * r * rad * .9)
        out.append(shard(p, (math.sin(an) * .35, 1, math.cos(an) * .25), r * .11, r * L * (1.25 - abs(t) * 1.0), 5))
    return joinall(out)

def golem(id, D, seed, body=SUIT, plate=TRIM, glow_bits=(), moss=None, horns=False, eyes_kind='glow'):
    """a walking cairn: flat-shaded rock masses with crystal or ember growths."""
    tw, td, tL, r, a, l = D.tw, D.td, D.torsoL, D.hr, D.ar, D.lr
    R = lambda c, rr, sub=1, j=.14, k=0: rock(c, rr, sub, j, seed + k)
    bodyp = [R((0, tL * .6, -td * .1), (tw * 1.18, tL * .55, td * 1.15), 2, .1, 1), R((0, tL * .12, 0), (tw * .82, tL * .3, td * .86), 1, .12, 2),
             R((tw * .5, tL * .72, td * .55), (tw * .58, tL * .32, td * .52), 1, .16, 3), R((-tw * .5, tL * .7, td * .55), (tw * .58, tL * .3, td * .52), 1, .16, 4),
             R((0, tL * 1.0, -td * .35), (tw * .9, tL * .3, td * .8), 1, .15, 5)]
    sh = [R((tw * 1.15, tL * .98, -td * .05), (tw * .7, tL * .38, td * .8), 1, .18, 6), R((-tw * 1.15, tL * .98, -td * .05), (tw * .7, tL * .38, td * .8), 1, .18, 7)]
    pcs = [(body, joinall(bodyp)), (plate, joinall(sh))]
    if moss is not None:
        pcs.append((moss, joinall([R((tw * 1.12, tL * 1.26, 0), (tw * .5, tL * .09, td * .55), 1, .2, 8), R((-tw * 1.08, tL * 1.25, -td * .1), (tw * .44, tL * .08, td * .5), 1, .2, 9),
                                    R((0, tL * 1.2, -td * .5), (tw * .6, tL * .08, td * .5), 1, .2, 10)])))
    pcs += list(glow_bits)
    part(id + 'Torso', pcs, flat=True)
    part(id + 'Hips', [(plate, R((0, -tw * .05, 0), (tw * .86, tw * .48, td * .86), 1, .12, 11)), (body, R((0, -tw * .14, td * .6), (tw * .42, tw * .42, td * .32), 1, .15, 12))], flat=True)
    hd = [R((0, r * .1, 0), (r * 1.1, r * .9, r * 1.0), 1, .1, 13), R((0, -r * .6, r * .25), (r * .95, r * .44, r * .88), 1, .12, 14)]
    brow = R((0, r * .48, r * .62), (r * 1.12, r * .27, r * .6), 1, .12, 15)
    h = joinall(hd)
    hp = [(body, h), (plate, brow), (DARK, sph((0, r * .1, r * .7), (r * .8, r * .22, r * .34), seg=10, rings=6))]
    if horns:
        hp.append((WHITE, joinall([cyl((s * r * .7, r * .5, 0), (s * r * 1.35, r * 1.1, -r * .2), r * .26, r * .14, 6) for s in (1, -1)] + [cyl((s * r * 1.35, r * 1.1, -r * .2), (s * r * 1.45, r * 1.65, -r * .45), r * .14, r * .02, 6) for s in (1, -1)])))
    if moss is not None: hp.append((moss, R((r * .1, r * .95, -r * .1), (r * .7, r * .16, r * .7), 1, .2, 16)))
    hp += [(GLOW, sph((s * r * .36, r * .14, r * .95), (r * .17, r * .09, r * .08), rot=(0, 0, -s * .3), seg=8, rings=5)) for s in (1, -1)]
    part(id + 'Head', hp, flat=True)
    part(id + 'ArmU', [(body, R((0, -D.upA * .5, 0), (a * 1.2, D.upA * .62, a * 1.2), 1, .12, 17)), (GLOW, sph((0, -D.upA * .98, 0), a * .75, seg=8, rings=5))], flat=True)
    F = D.foA
    fs = [R((0, -F * .42, 0), (a * 1.5, F * .52, a * 1.5), 1, .12, 18), R((0, -F * 1.0, a * .1), (a * 2.2, a * 1.95, a * 2.25), 2, .1, 19)]
    kn = [R((x * a, -F * 1.0 - a * 1.55, a * (.9 - abs(x) * .2)), a * .7, 1, .16, 20 + i) for i, x in enumerate((-1.2, 0, 1.2))]
    part(id + 'ArmF', [(body, joinall(fs)), (plate, joinall(kn)), (GLOW, torus((0, -F * .62, 0), a * 1.55, a * .2, seg=10, rseg=4))], flat=True)
    part(id + 'Thigh', [(body, R((0, -D.thigh * .45, 0), (l * 1.4, D.thigh * .62, l * 1.4), 1, .12, 24)), (GLOW, sph((0, -D.thigh, 0), l * .8, seg=8, rings=5))], flat=True)
    S = D.shin
    ft = [R((0, -S * .42, 0), (l * 1.3, S * .52, l * 1.3), 1, .12, 25), R((0, -S + l * .75, l * .7), (l * 1.65, l * .8, l * 2.3), 1, .1, 26)]
    toes = [R((x * l, -S + l * .45, l * 2.7), l * .56, 1, .15, 27 + i) for i, x in enumerate((-.95, 0, .95))]
    o = joinall(ft + toes); deform(o, lambda p: Vector((p.x, max(p.y, -S), p.z)))
    part(id + 'Shin', [(body, o), (plate, R((0, -S * .1, l * .9), (l * .9, l * .9, l * .5), 1, .15, 30))], flat=True)
    return F + a * 1.9, l * 2.6

# ---------------------------------------------------------------- SABLE, the Nightglass: a shadow assassin with glass crescents
def sable():
    D = dims(1.95, 'slim'); tw, td, tL, r, a, l, H = D.tw, D.td, D.torsoL, D.hr, D.ar, D.lr, D.H
    t = torso_blob(D, chest=.96, waist=.68, tris=330)
    straps = joinall([torus((0, tL * .55, 0), tw * 1.0, H * .014, rot=(0, 0, s * .6), s=(1.08, 1, td / tw * 1.12), seg=16, rseg=4) for s in (1, -1)])
    glass = joinall([shard((tw * .9, tL * .95, -td * .2), (.6, 1, -.3), tw * .16, tL * .55, 5), shard((tw * .75, tL * .92, td * .2), (.4, 1, .3), tw * .12, tL * .4, 5), shard((tw * 1.0, tL * .85, -td * .5), (.9, .7, -.4), tw * .1, tL * .32, 5)])
    wrap = fuse([torus((0, tL * 1.0, r * .05), r * .6, r * .28, s=(1.15, 1, 1.15), seg=16, rseg=6)], r * .06, 2, 160)
    part('sableTorso', [(SUIT, t), (TRIM, straps), (ACC, glass), (DARK, wrap), (GLOW, star(4, tw * .06, tw * .2, td * .15, (0, tL * .62, td * .98)))])
    panels = [fin([(-tw * .3, 0, td * .85), (tw * .3, 0, td * .85), (tw * .25, -D.leg * .5, td * 1.0), (0, -D.leg * .42, td * 1.0), (-tw * .25, -D.leg * .55, td * 1.0)], H * .01, 1),
              fin([(-tw * .4, 0, -td * .85), (tw * .4, 0, -td * .85), (tw * .45, -D.leg * .62, -td * 1.1), (tw * .1, -D.leg * .5, -td * 1.1), (-tw * .2, -D.leg * .66, -td * 1.1), (-tw * .45, -D.leg * .5, -td * 1.1)], H * .01, 1)]
    part('sableHips', [(SUIT, pelvis(D, tris=140)), (GLOW, belt(D, tw * .12, 1.0, H * .012)), (SUIT, panels[0]), (SUIT, panels[1])])
    h = head_blob(D, ears=.7, nose=.6, brow=.6, chin=.9, tris=330)
    hd = hood(r, 1.22, .5, 1.1)
    veil = cut(sph((0, -r * .32, r * .2), (r * .9, r * .62, r * .92), seg=14, rings=8), (0, -r * .12, 0), (0, 1, .15), False)
    strands = spikes([([(s * r * .55, r * .35, r * .75), (s * r * .7, -r * .1, r * .85), (s * r * .62, -r * .6, r * .7)], [r * .16, r * .14, r * .03]) for s in (1, -1)], tris=120)
    part('sableHead', [(SKIN, h), (SUIT, hd[0], 280), (SUIT, hd[1]), (DARK, veil, 140), (HAIR, strands)] + eyes(h, r, .33, .1, 'glow', 1.0))
    std_limbs('sable', D, sleeve=SUIT, glove=GLOVE, pants=SUIT, bootc=BOOT, bracer_slot=TRIM, fistk=1.2, fore=GLOVE,
              extraF=[(ACC, shard((a * 1.0, -D.foA * .45, -a * .3), (.6, .6, -.6), a * .35, a * 1.6, 5))])
    part('sableCape', [(SUIT, cape(D, D.leg * 1.05, .7, tails=5, curl=.15)), (DARK, cyl((-tw * .7, 0, 0), (tw * .7, 0, 0), H * .018, H * .018, 6))])
    cres = [(.03, .02), (.13, -.1), (.2, -.28), (.19, -.48), (.11, -.64), (-.01, -.74), (.06, -.58), (.09, -.43), (.08, -.27), (.02, -.13), (-.03, -.03)]
    S_ = 1.15
    blade = prism([(u * S_, v * S_) for u, v in cres], .025, rot=(0, -PI / 2, 0))
    edge = prism([(u * S_ * .8 + .02, v * S_ * .9) for u, v in cres[2:8]], .035, rot=(0, -PI / 2, 0))
    grip = cyl((0, .06, 0), (0, -.08, 0), .03, .03, 8)
    part('sableWpn', [(ACC, blade), (GLOW, edge), (GLOVE, grip)])
    finish('sable', D, 'dual', {'suit': '#2a2440', 'trim': '#9a88c8', 'skin': '#c4b0d2', 'glow': '#b86bff', 'hair': '#ece8ff', 'glove': '#1c1828', 'boot': '#1c1828', 'white': '#f0ecff', 'dark': '#0d0b16', 'acc': '#7fe6ff'},
           extra=[{'part': 'Cape', 'bone': 'torso', 'at': [0, round(tL * .92, 4), round(-td * .85, 4)], 'fx': 'cape'}], wpn='Wpn', off='mirror', scale=1.32)

# ---------------------------------------------------------------- ISKRA, the Rimecaller: a frost mage in a fur-collared robe
def iskra():
    D = dims(1.95, 'slim'); tw, td, tL, r, a, l, H = D.tw, D.td, D.torsoL, D.hr, D.ar, D.lr, D.H
    t = torso_blob(D, chest=.95, waist=.7, tris=330)
    fur = fuse([torus((0, tL * .96, 0), tw * .95, tw * .28, s=(1, .8, td / tw * 1.1), seg=18, rseg=7)], H * .012, 2, 220, H * .012, .04)
    panel = fin([(-tw * .25, tL * .8, td * 1.0), (tw * .25, tL * .8, td * 1.0), (tw * .18, tL * .05, td * .92), (-tw * .18, tL * .05, td * .92)], H * .012)
    gem = sph((0, tL * .7, td * 1.06), (tw * .12, tw * .16, tw * .08), seg=8, rings=6)
    part('iskraTorso', [(SUIT, t), (WHITE, fur), (TRIM, panel), (GLOW, gem), (ACC, belt(D, tL * .12, .95))])
    robe_hips('iskra', D, D.leg * .9, SUIT, TRIM, 1.55, extra=[(ACC, fin([(-tw * .2, 0, td * 1.0), (tw * .2, 0, td * 1.0), (tw * .16, -D.leg * .8, td * 1.3), (-tw * .16, -D.leg * .8, td * 1.3)], H * .012, 1))])
    h = head_blob(D, ears=.8, nose=.75, brow=.7, chin=.85, tris=330)
    capm = hair_cap(r, 1.08, front=(0, .5, .45), fn=(0, -.55, .8), low=-.3)
    hairb = long_hair(r, 2.0, 1.0)
    side = both(lambda: skin([([(r * .75, r * .2, r * .3), (r * .85, -r * .5, r * .35), (r * .7, -r * 1.2, r * .2)], [r * .2, r * .18, r * .06], None)], sub=1))
    circ = torus((0, r * .55, 0), r * 1.0, r * .06, s=(1, 1, 1.02), rot=(-.2, 0, 0), seg=20, rseg=4)
    part('iskraHead', [(SKIN, h), (HAIR, capm, 260), (HAIR, hairb), (HAIR, side[0]), (HAIR, side[1]), (TRIM, circ), (GLOW, crown_shards(r, 5, .72, .9, .9))] + eyes(h, r, .33, .06, size=.95) + [mouth(h, r, -.44, .2)])
    F = D.foA
    bell = lathe([(a * 1.05, -F * .05), (a * 1.25, -F * .3), (a * 1.8, -F * .7), (a * 2.0, -F * .82), (a * 1.7, -F * .8), (a * 1.1, -F * .35)], seg=14, loop=True)
    std_limbs('iskra', D, sleeve=SUIT, glove=GLOVE, pants=SUIT, bootc=BOOT, pauld=WHITE, pk=.75, fistk=1.15, extraF=[(SUIT, bell), (TRIM, torus((0, -F * .8, 0), a * 1.9, a * .12, seg=14, rseg=4))])
    st_ = staff_y(1.9, .42, .038)
    top = joinall([shard((0, 1.06, 0), (0, 1, 0), .07, .42, 6), shard((.03, 1.02, .03), (.5, 1, .2), .045, .26, 5), shard((-.03, 1.02, -.02), (-.5, 1, -.2), .045, .24, 5), shard((0, 1.02, -.04), (0, 1, -.6), .04, .22, 5)])
    prongs = joinall([skin([([(0, 1.0, 0), (s * .08, 1.08, 0), (s * .07, 1.2, 0)], [.022, .018, .006], None)], sub=1) for s in (1, -1)])
    part('iskraWpn', [(TRIM, st_), (GLOW, top), (TRIM, prongs), (WHITE, torus((0, .98, 0), .05, .015, seg=10, rseg=4))])
    orbit = joinall([shard((math.cos(k * 2.1) * tw * 1.8, math.sin(k * 3.0) * .08, math.sin(k * 2.1) * tw * 1.8), (0, 1, 0), tw * .09, tw * .5, 5) for k in range(3)])
    part('iskraShards', [(GLOW, orbit)])
    finish('iskra', D, 'staff', {'suit': '#dceaf6', 'trim': '#5a86bf', 'skin': '#e0c8c2', 'glow': '#86ecff', 'hair': '#cfe9ff', 'glove': '#3c5a84', 'boot': '#33496b', 'white': '#ffffff', 'dark': '#16233a', 'acc': '#2d6ab4'},
           extra=[{'part': 'Shards', 'bone': 'hips', 'at': [0, round(tL * .55, 4), 0], 'fx': 'orbit', 'shadow': 0}], wpn='Wpn', scale=1.3)

# ---------------------------------------------------------------- RANNA, the Tuskrider: a ranger riding a war boar
def ranna():
    D = dims(1.7, 'slim', leg=.44); tw, td, tL, r, a, l, H = D.tw, D.td, D.torsoL, D.hr, D.ar, D.lr, D.H
    t = torso_blob(D, chest=.98, waist=.72, tris=330)
    vest = fuse([sph((0, tL * .6, 0), (tw * 1.06, tL * .44, td * 1.08))], H * .012, 2, 160)
    vest = cut(vest, (0, tL * .25, 0), (0, -1, 0), True)
    furc = fuse([torus((0, tL * .95, 0), tw * .9, tw * .22, s=(1, .8, td / tw * 1.05), seg=16, rseg=6)], H * .012, 2, 160, H * .014, .04)
    quiver = joinall([cyl((tw * .3, tL * .2, -td * 1.2), (tw * .65, tL * 1.1, -td * 1.25), tw * .2, tw * .22, 10)])
    fl = joinall([fin([(tw * .62 + dx, tL * 1.08, -td * 1.25), (tw * .7 + dx, tL * 1.45, -td * 1.3), (tw * .58 + dx, tL * 1.42, -td * 1.28)], H * .008) for dx in (-.03, .03, .08)])
    part('rannaTorso', [(SKIN, t), (GLOVE, vest), (WHITE, furc), (GLOVE, quiver), (ACC, fl), (SKIN, neck(D)), (TRIM, torus((0, tL * .5, 0), tw * 1.04, H * .012, rot=(0, 0, .6), s=(1.06, 1, td / tw * 1.1), seg=16, rseg=4))])
    loin = fin([(-tw * .3, 0, td * .9), (tw * .3, 0, td * .9), (tw * .22, -D.leg * .35, td * 1.1), (-tw * .22, -D.leg * .35, td * 1.1)], H * .012, 1)
    part('rannaHips', [(SUIT, pelvis(D, tris=130)), (GLOVE, belt(D, tw * .12)), (ACC, loin)])
    h = head_blob(D, ears=.9, nose=.9, brow=.8, chin=.9, tris=330)
    capm = hair_cap(r, 1.07, front=(0, .55, .45), fn=(0, -.5, .85), low=-.2)
    braids = both(lambda: skin([([(r * .7, -r * .1, -r * .2), (r * .75, -r * .7, -r * .1), (r * .6, -r * 1.4, 0), (r * .5, -r * 1.9, .05)], [r * .2, r * .18, r * .15, r * .06], None)], sub=1))
    feather = fin([(r * .6, r * .6, -r * .4), (r * .9, r * 1.6, -r * .9), (r * .75, r * 1.7, -r * 1.0), (r * .55, r * .8, -r * .5)], r * .06)
    paint = joinall([box((s * r * .45, -r * .12, surface_z(h, s * r * .45, -r * .12) - r * .02), (r * .3, r * .06, r * .05), bevel=r * .015, rot=(0, s * .4, s * .2), seg=1) for s in (1, -1)])
    part('rannaHead', [(SKIN, h), (HAIR, capm, 240), (HAIR, braids[0]), (HAIR, braids[1]), (ACC, feather), (WHITE, paint)] + eyes(h, r, .34, .06, size=.95) + [mouth(h, r, -.45, .22)])
    std_limbs('ranna', D, sleeve=SKIN, glove=GLOVE, pants=SUIT, bootc=BOOT, pauld=GLOVE, pk=.7, bracer_slot=GLOVE, fistk=1.2)
    lim, string = bow_z(.82, .028, .2)
    part('rannaOff', [(TRIM, lim), (WHITE, string), (GLOVE, cyl((0, 0, -.06), (0, 0, .06), .032, .032, 8)), (GLOW, sph((-.02, .02, 0), .025, seg=6, rings=4))])
    # the mount: a war boar with a saddle and a blanket, tusks, bristle mane and armoured brow
    FUR = dict(disp=.035, disp_size=.05)
    body = fuse([sph((0, 0, .45), (.62, .62, .78)), sph((0, -.02, -.42), (.58, .56, .72)), sph((0, .28, .3), (.5, .42, .6)), sph((0, -.25, 0), (.5, .4, .9))], .035, 4, 900, **FUR)
    mane = spikes([([(0, .55 - abs(z - .3) * .2, z), (0, .78 - abs(z - .3) * .2, z - .1), (0, .86 - abs(z - .3) * .25, z - .2)], [.07, .05, .01]) for z in (.85, .65, .45, .25, .05)], tris=200)
    saddle = fuse([sph((0, .52, -.05), (.42, .14, .42))], .03, 2, 140)
    horn = cyl((0, .6, .28), (0, .78, .34), .05, .04, 8)
    blanket = deform(fin([(-.5, .52, .35), (.5, .52, .35), (.55, .5, -.45), (-.55, .5, -.45)], .02, 2), lambda p: Vector((p.x, p.y - max(0, abs(p.x) - .25) * 1.4, p.z)))
    tassel = joinall([sph((s * .62, .05, z), .05, seg=6, rings=4) for s in (1, -1) for z in (.25, -.05, -.35)])
    tail = skin([([(0, .1, -1.05), (0, .05, -1.2), (0, -.15, -1.3)], [.05, .04, .015], None)], sub=1)
    part('rannaMount', [(BOOT, body), (HAIR, mane), (GLOVE, saddle), (TRIM, horn), (ACC, blanket), (TRIM, tassel), (HAIR, tail)])
    skull = fuse([sph((0, -.05, .28), (.36, .34, .42)), sph((0, -.15, .62), (.24, .22, .3)), sph((0, .12, .1), (.3, .28, .3))], .025, 3, 420, **FUR)
    nose = sph((0, -.15, .9), (.16, .14, .06), seg=10, rings=6)
    tusks = both(lambda: skin([([(.12, -.24, .72), (.24, -.18, .84), (.3, .02, .88), (.26, .14, .8)], [.045, .04, .025, .006], None)], sub=1))
    ears = both(lambda: fin([(.22, .18, .15), (.42, .34, .0), (.36, .1, -.05)], .03))
    brow = fuse([sph((0, .12, .42), (.3, .12, .25))], .025, 2, 90)
    meyes = [(GLOW, sph((s * .22, .04, .5), (.05, .035, .04), seg=6, rings=4)) for s in (1, -1)]
    part('rannaMHead', [(BOOT, skull), (DARK, nose), (WHITE, tusks[0]), (WHITE, tusks[1]), (BOOT, ears[0]), (BOOT, ears[1]), (TRIM, brow)] + meyes)
    legF = joinall([fuse([sph((0, -.1, 0), (.2, .26, .22)), cyl((0, -.15, 0), (0, -.55, .02), .14, .09, 10)], .025, 2, 160, **FUR), cyl((0, -.55, .02), (0, -.78, .04), .08, .075, 8)])
    hoofF = cyl((0, -.76, .05), (0, -.86, .07), .085, .095, 8)
    part('rannaMLegF', [(BOOT, legF), (DARK, hoofF), (TRIM, torus((0, -.6, .03), .09, .02, seg=8, rseg=4))])
    legB = joinall([fuse([sph((0, -.08, 0), (.24, .3, .28)), cyl((0, -.2, -.02), (0, -.55, .04), .15, .09, 10)], .025, 2, 160, **FUR), cyl((0, -.55, .04), (0, -.8, .02), .075, .07, 8)])
    hoofB = cyl((0, -.78, .02), (0, -.88, .04), .08, .09, 8)
    part('rannaMLegB', [(BOOT, legB), (DARK, hoofB)])
    finish('ranna', D, 'rider', {'suit': '#58783a', 'trim': '#cfa866', 'skin': '#a8724e', 'glow': '#ffb347', 'hair': '#2a1a12', 'glove': '#6a4428', 'boot': '#6a4630', 'white': '#efe6d0', 'dark': '#1e1610', 'acc': '#c4462e'},
           off='Off', scale=1.18, mount={'bodyY': 1.0, 'head': [0, .22, .95], 'legF': [.34, -.14, .55], 'legB': [.33, -.12, -.58], 'seat': [0, .62, -.05]})

# ---------------------------------------------------------------- GROMM, the Living Cairn: a mossy golem with crystal growths
def gromm():
    H = 2.55
    D = dims(H, 'heavy', leg=.36, hr=H * .1, torsoL=H * .33, upA=H * .17, foA=H * .2)
    D.shX = D.tw * 1.25; D.shY = D.torsoL * .82; D.headY = D.hr * .5
    tw, td, tL = D.tw, D.td, D.torsoL
    cry = [shard((tw * .55, tL * 1.0, -td * .75), (.4, 1, -.7), tw * .3, tL * 1.05, 6), shard((-tw * .45, tL * .95, -td * .8), (-.45, 1, -.6), tw * .26, tL * .85, 6),
           shard((0, tL * .85, -td * 1.0), (.05, .9, -1), tw * .24, tL * .75, 6), shard((tw * 1.0, tL * 1.15, -td * .35), (.8, 1, -.3), tw * .16, tL * .5, 5),
           shard((-tw * 1.05, tL * 1.12, -td * .3), (-.9, .9, -.2), tw * .15, tL * .45, 5)]
    core = sph((0, tL * .55, td * .35), (tw * .5, tL * .26, td * .8), seg=10, rings=6)
    hand, foot = golem('gromm', D, 40, SUIT, TRIM, [(GLOW, joinall(cry)), (GLOW, core)], moss=HAIR)
    finish('gromm', D, 'brute', {'suit': '#7f877a', 'trim': '#5e645b', 'skin': '#8a8f84', 'glow': '#4ff0c8', 'hair': '#5a8a36', 'glove': '#4a4e46', 'boot': '#4a4e46', 'white': '#d8dccf', 'dark': '#1a1e19', 'acc': '#78a848'}, scale=1.25)
    META['gromm']['hand'] = round(hand, 4); META['gromm']['foot'] = round(foot, 4)

# ---------------------------------------------------------------- THESSA, the Mossheart: a druid healer with antlers and a seed lantern
def thessa():
    D = dims(1.9, 'slim'); tw, td, tL, r, a, l, H = D.tw, D.td, D.torsoL, D.hr, D.ar, D.lr, D.H
    t = torso_blob(D, chest=.95, waist=.7, tris=330)
    bod = fuse([sph((0, tL * .45, 0), (tw * 1.0, tL * .5, td * 1.04))], H * .012, 2, 160)
    bod = cut(bod, (0, tL * .78, 0), (0, 1, 0), True)
    leaves = []
    for i in range(9):
        an = (i / 8 - .5) * 3.6; x, z = math.sin(an) * tw * 1.05, math.cos(an) * td * 1.1
        leaves.append(fin([(x * .8, tL * 1.0, z * .8), (x * 1.35, tL * .72, z * 1.35), (x * 1.25, tL * .5, z * 1.25), (x * 1.0, tL * .7, z * 1.0)], H * .01))
    brooch = joinall([sph((math.cos(k * 1.256) * tw * .1, tL * .82 + math.sin(k * 1.256) * tw * .1, td * 1.0), tw * .07, seg=6, rings=4) for k in range(5)])
    part('thessaTorso', [(SKIN, t), (SUIT, bod), (SUIT, joinall(leaves[::2])), (ACC, joinall(leaves[1::2])), (GLOW, brooch), (SKIN, neck(D))])
    hem = []
    for i in range(12):
        an = i / 12 * 2 * PI; L = D.leg * .86
        hem.append(fin([(math.sin(an) * tw * 1.2, -L * .7, math.cos(an) * tw * 1.1), (math.sin(an + .2) * tw * 1.55, -L * 1.0, math.cos(an + .2) * tw * 1.42), (math.sin(an - .2) * tw * 1.5, -L * .98, math.cos(an - .2) * tw * 1.38)], H * .01))
    robe_hips('thessa', D, D.leg * .82, SUIT, TRIM, 1.38, extra=[(ACC, joinall(hem))])
    h = head_blob(D, ears=.9, nose=.75, brow=.6, chin=.85, tris=330)
    capm = hair_cap(r, 1.08, front=(0, .5, .45), fn=(0, -.55, .8), low=-.3)
    hairb = long_hair(r, 2.2, 1.05)
    ant = []
    for s in (1, -1):
        b0 = (s * r * .5, r * .75, -r * .1); b1 = (s * r * 1.0, r * 1.4, -r * .35); b2 = (s * r * 1.15, r * 2.0, -r * .6)
        ant += [([b0, b1, b2], [r * .12, r * .09, r * .03]), ([b1, (s * r * 1.5, r * 1.7, -r * .1)], [r * .08, r * .02]), ([((b1[0] + b2[0]) / 2, r * 1.7, -r * .47), (s * r * .8, r * 2.1, -r * .3)], [r * .07, r * .02])]
    flowers = joinall([sph((s * r * .7, r * .8, r * .1 - k * r * .3), r * (.16 - k * .03), seg=8, rings=5) for s in (1, -1) for k in range(3)])
    part('thessaHead', [(SKIN, h), (HAIR, capm, 260), (HAIR, hairb), (TRIM, spikes(ant, tris=260)), (ACC, flowers)] + eyes(h, r, .33, .06, size=.95) + [mouth(h, r, -.44, .2)])
    F = D.foA
    vine = torus((0, -F * .55, 0), a * 1.15, a * .12, s=(1, 2.5, 1), rot=(.4, 0, 0), seg=12, rseg=4)
    lp = fin([(0, a * .6, 0), (a * 1.6, -a * .2, a * .8), (a * 1.4, -a * 1.6, a * .3), (a * .6, -a * .4, 0)], a * .1)
    std_limbs('thessa', D, sleeve=SKIN, glove=SKIN, pants=SUIT, bootc=TRIM, fistk=1.1, extraU=[(ACC, lp)], extraF=[(TRIM, vine)])
    gn = skin([([(0, -.6, .02), (.02, -.2, 0), (-.03, .3, .03), (.04, .8, 0), (.12, 1.05, .02), (.06, 1.2, 0), (-.08, 1.16, 0), (-.1, 1.0, 0)], [.03, .036, .034, .032, .028, .022, .018, .012], None)], sub=1)
    seed = sph((0, 1.04, 0), .085, seg=10, rings=7)
    lv = joinall([fin([(.04, .8, 0), (.2, .86, .06), (.24, .74, .02)], .01), fin([(-.02, .6, 0), (-.18, .66, -.05), (-.22, .55, -.02)], .01)])
    part('thessaWpn', [(TRIM, gn), (GLOW, seed), (SUIT, lv)])
    finish('thessa', D, 'staff', {'suit': '#4f7d3a', 'trim': '#8a6a40', 'skin': '#d8e6bc', 'glow': '#b8ff7a', 'hair': '#e3b45c', 'glove': '#6a4a2a', 'boot': '#6a4a2a', 'white': '#f4f0dc', 'dark': '#1c2414', 'acc': '#ff9fbd'},
           wpn='Wpn', scale=1.3)

# ---------------------------------------------------------------- the original ten, rebuilt
def anchor_z():
    shaft = cyl((0, 0, -.28), (0, 0, 1.08), .045, .045, 8)
    arms = skin([([(-.42, 0, .82), (-.33, 0, 1.06), (0, 0, 1.16), (.33, 0, 1.06), (.42, 0, .82)], [.05, .06, .07, .06, .05], None)], sub=1)
    flukes = joinall([prism([(0, 0), (.16, -.06), (.04, .14)], .03, (s * .42, 0, .8), rot=(PI / 2, 0, 0 if s > 0 else PI)) for s in (1, -1)])
    stock = cyl((-.24, 0, .04), (.24, 0, .04), .035, .035, 8)
    ring = torus((0, 0, -.34), .09, .022, rot=(0, 0, PI / 2), seg=12, rseg=4)
    gem = sph((0, 0, 1.16), .08, seg=8, rings=5)
    return [(SUIT, shaft), (SUIT, arms), (TRIM, flukes), (TRIM, stock), (TRIM, ring), (GLOW, gem), (GLOW, torus((0, 0, .5), .06, .015, seg=10, rseg=4))]

def brakka():
    H = 2.45
    D = dims(H, 'heavy', leg=.37, hr=H * .11, torsoL=H * .31, upA=H * .16, foA=H * .19)
    D.shX = D.tw * 1.2; D.shY = D.torsoL * .84; D.headY = D.hr * .6
    tw, td, tL = D.tw, D.td, D.torsoL
    veins = joinall([box((x * tw, tL * y, td * 1.08), (tw * .08, tL * h, tw * .06), bevel=tw * .02, rot=(0, 0, rz), seg=1) for x, y, h, rz in ((-.3, .6, .35, .3), (.25, .5, .3, -.4), (0, .8, .2, 0), (.45, .75, .18, .8))])
    core = sph((0, tL * .62, td * .62), (tw * .32, tL * .2, td * .42), seg=10, rings=6)
    hand, foot = golem('brakka', D, 70, SUIT, TRIM, [(GLOW, veins), (GLOW, core)], moss=None, horns=True)
    finish('brakka', D, 'brute', {'suit': '#7d7468', 'trim': '#57514a', 'skin': '#7d7468', 'glow': '#ffa53a', 'hair': '#3c3833', 'glove': '#3c3833', 'boot': '#3c3833', 'white': '#e8dcc0', 'dark': '#1a1612', 'acc': '#ff7a2a'}, scale=1.24)
    META['brakka']['hand'] = round(hand, 4); META['brakka']['foot'] = round(foot, 4)

def oriel():
    D = dims(2.0, 'heavy'); tw, td, tL, r, a, l, H = D.tw, D.td, D.torsoL, D.hr, D.ar, D.lr, D.H
    t = torso_blob(D, chest=1.04, waist=.8, tris=330)
    plate = fuse([sph((0, tL * .64, td * .25), (tw * .98, tL * .4, td * .9))], H * .012, 3, 200)
    tab = fin([(-tw * .4, tL * .5, td * 1.05), (tw * .4, tL * .5, td * 1.05), (tw * .35, -tw * .2, td * 1.05), (-tw * .35, -tw * .2, td * 1.05)], H * .012)
    gem = prism([(0, tw * .2), (tw * .14, 0), (0, -tw * .2), (-tw * .14, 0)], td * .2, (0, tL * .66, td * 1.1))
    part('orielTorso', [(DARK, t), (SUIT, plate), (ACC, tab), (GLOW, gem), (TRIM, rim_ring(D, tL * .2, tw * .88, H * .014, 1, td / tw * 1.1)), (TRIM, lathe([(r * .6, tL * .9), (r * .95, tL * .98), (r * 1.0, tL * 1.1), (r * .75, tL * 1.12)], seg=16, s=(1.15, 1, 1)))])
    tass = both(lambda: box((tw * .52, -tw * .32, td * .1), (tw * .45, tw * .6, td * 1.1), bevel=H * .01, rot=(0, 0, .2), seg=2))
    part('orielHips', [(DARK, pelvis(D, tris=140)), (SUIT, tass[0]), (SUIT, tass[1]), (TRIM, belt(D, tw * .15)), (ACC, fin([(-tw * .35, 0, td * 1.05), (tw * .35, 0, td * 1.05), (tw * .3, -D.leg * .5, td * 1.12), (-tw * .3, -D.leg * .5, td * 1.12)], H * .012, 1))])
    h = head_blob(D, tris=300)
    helm = fuse([sph((0, r * .1, 0), (r * 1.12, r * 1.18, r * 1.12)), sph((0, -r * .3, r * .35), (r * .9, r * .7, r * .85))], r * .05, 3, 360)
    slit = box((0, r * .1, r * 1.08), (r * 1.2, r * .12, r * .3), bevel=r * .04, seg=1)
    crest = fin([(0, r * 1.1, r * .7), (0, r * 1.6, r * .2), (0, r * 1.75, -r * .6), (0, r * 1.2, -r * 1.25), (0, r * .9, -r * 1.0)], r * .16)
    ey = [(GLOW, sph((s * r * .38, r * .1, r * 1.12), (r * .2, r * .07, r * .08), seg=8, rings=5)) for s in (1, -1)]
    part('orielHead', [(SKIN, h), (SUIT, helm), (DARK, slit), (TRIM, crest), (TRIM, torus((0, -r * .25, r * .05), r * 1.08, r * .07, s=(1, 1, 1.05), seg=18, rseg=4))] + ey)
    std_limbs('oriel', D, sleeve=DARK, glove=SUIT, pants=DARK, bootc=SUIT, pauld=SUIT, pk=1.0, bracer_slot=SUIT, greave_slot=SUIT, fistk=1.4, fore=DARK,
              extraU=[(TRIM, torus((0, -a * .5, 0), a * 1.9, a * .13, seg=14, rseg=4))])
    part('orielCape', [(ACC, cape(D, D.leg * 1.2, 1.0, tails=0, curl=.3))])
    part('orielWpn', anchor_z())
    finish('oriel', D, 'heavy', {'suit': '#a3b2b9', 'trim': '#d4b04a', 'skin': '#d9b08c', 'glow': '#5ff0e0', 'hair': '#3a2a20', 'glove': '#5a6a70', 'boot': '#5a6a70', 'white': '#eef6f6', 'dark': '#25343a', 'acc': '#1f7f86'},
           extra=[{'part': 'Cape', 'bone': 'torso', 'at': [0, round(tL * .9, 4), round(-td * .9, 4)], 'fx': 'cape'}], wpn='Wpn', scale=1.32)

def kaelen():
    D = dims(2.0); tw, td, tL, r, a, l, H = D.tw, D.td, D.torsoL, D.hr, D.ar, D.lr, D.H
    t = torso_blob(D, chest=1.02, waist=.76, pecs=.6, tris=330)
    coat = fuse([sph((0, tL * .55, 0), (tw * 1.08, tL * .5, td * 1.08))], H * .012, 2, 180)
    coat = cut(coat, (0, tL * .5, td * .6), (0, 0, 1), True)
    collar = lathe([(r * .7, tL * .9), (r * 1.0, tL * 1.0), (r * 1.15, tL * 1.25), (r * 1.0, tL * 1.27), (r * .8, tL * 1.05)], seg=16, s=(1.2, 1, 1.1))
    collar = cut(collar, (0, 0, r * .4), (0, 0, 1), False)
    straps = joinall([torus((0, tL * .5, 0), tw * 1.08, H * .014, rot=(0, 0, s * .55), s=(1.06, 1, td / tw * 1.1), seg=16, rseg=4) for s in (1, -1)])
    part('kaelenTorso', [(SKIN, t), (SUIT, coat), (SUIT, collar), (DARK, straps), (GLOW, sph((0, tL * .5, td * 1.02), tw * .1, seg=8, rings=5)), (SKIN, neck(D))])
    tails = [fin([(-tw * .7, 0, -td * .7), (tw * .7, 0, -td * .7), (tw * .8, -D.leg * .8, -td * 1.0), (tw * .1, -D.leg * .7, -td * 1.1), (-tw * .1, -D.leg * .82, -td * 1.1), (-tw * .8, -D.leg * .75, -td * 1.0)], H * .012, 2)]
    part('kaelenHips', [(DARK, pelvis(D, tris=140)), (SUIT, tails[0]), (GLOVE, belt(D, tw * .14)), (TRIM, box((0, tw * .14, td * 1.0), (tw * .36, H * .05, H * .03), bevel=H * .008, seg=1))])
    h = head_blob(D, jaw=1.05, tris=330)
    capm = hair_cap(r, 1.07, front=(0, .5, .45), fn=(0, -.5, .85), low=-.15)
    sp = locks(r, 7, 2.4, 1.1, 1.0, .34, .62, 1.6, 3) + locks(r, 5, 1.8, .3, 1.3, .3, .2, 1.3, 4)
    scar = box((r * .35, r * .0, surface_z(h, r * .35, 0) - r * .01), (r * .06, r * .45, r * .05), rot=(0, 0, .3), seg=1)
    part('kaelenHead', [(SKIN, h), (HAIR, capm, 220), (HAIR, spikes(sp, tris=420)), (ACC, scar)] + eyes(h, r, .34, .06, size=.9) + [mouth(h, r, -.45)])
    std_limbs('kaelen', D, sleeve=SUIT, glove=DARK, pants=DARK, bootc=BOOT, pauld=TRIM, pk=.85, bracer_slot=TRIM, fistk=1.35, fore=SUIT)
    part('kaelenCape', [(ACC, cape(D, D.leg * 1.1, .85, tails=3, curl=.3))])
    L = 1.45
    blade = prism([(-.13, 0), (.13, 0), (.15, L * .7), (.05, L), (-.15, L * .85)], .05, rot=(PI / 2, 0, 0))
    chan = box((0, 0, L * .45), (.05, .06, L * .75), bevel=.01, seg=1)
    guard = joinall([box((0, 0, .02), (.42, .07, .08), bevel=.02, seg=1), cyl((-.22, 0, .02), (-.27, 0, .12), .04, .02, 6), cyl((.22, 0, .02), (.27, 0, .12), .04, .02, 6)])
    part('kaelenWpn', [(TRIM, blade), (GLOW, chan), (DARK, guard), (GLOVE, cyl((0, 0, 0), (0, 0, -.34), .035, .035, 8)), (GLOW, sph((0, 0, -.38), .05, seg=8, rings=5))])
    finish('kaelen', D, 'heavy', {'suit': '#6a1c1a', 'trim': '#b9bcc4', 'skin': '#c58c68', 'glow': '#ff6a1a', 'hair': '#fff0d8', 'glove': '#3a2a20', 'boot': '#2b2422', 'white': '#ffffff', 'dark': '#262224', 'acc': '#8a1e14'},
           extra=[{'part': 'Cape', 'bone': 'torso', 'at': [0, round(tL * .9, 4), round(-td * .9, 4)], 'fx': 'cape'}], wpn='Wpn', scale=1.32)

def ruusk():
    H = 2.05
    D = dims(H, 'heavy', hr=H * .12); tw, td, tL, r, a, l = D.tw, D.td, D.torsoL, D.hr, D.ar, D.lr
    FUR = dict(disp=H * .018, disp_size=.035)
    t = torso_blob(D, chest=1.05, waist=.82, traps=1.2, tris=330, **FUR)
    mane = fuse([torus((0, tL * .95, -td * .1), tw * .95, tw * .4, s=(1, .9, td / tw * 1.1), seg=16, rseg=7)], H * .014, 2, 260, H * .03, .03)
    teeth = joinall([cyl((math.sin(an) * tw * .95, tL * .78 - abs(an) * .05, math.cos(an) * td * 1.1), (math.sin(an) * tw * .98, tL * .7 - abs(an) * .05, math.cos(an) * td * 1.16), tw * .05, tw * .01, 5) for an in (-.9, -.45, 0, .45, .9)])
    cord = torus((0, tL * .82, td * .05), tw * .95, H * .008, s=(1, 1, td / tw * 1.15), rot=(.25, 0, 0), seg=16, rseg=4)
    part('ruuskTorso', [(SKIN, t), (HAIR, mane), (WHITE, teeth), (GLOVE, cord)])
    loin = fin([(-tw * .35, 0, td * .9), (tw * .35, 0, td * .9), (tw * .3, -D.leg * .45, td * 1.05), (-tw * .3, -D.leg * .45, td * 1.05)], H * .012, 1)
    part('ruuskHips', [(SKIN, pelvis(D, tris=160)), (GLOVE, belt(D, tw * .12, 1.05)), (SUIT, loin), (HAIR, skin([([(0, 0, -td * .9), (0, -tw * .3, -td * 1.4), (0, -tw * 1.1, -td * 1.6)], [tw * .2, tw * .18, tw * .05], None)], sub=1))])
    skull = fuse([sph((0, r * .1, -r * .05), (r * 1.0, r * .95, r * 1.0)), sph((0, -r * .25, r * .7), (r * .55, r * .45, r * .7)), sph((0, -r * .5, r * .55), (r * .45, r * .25, r * .55))], r * .05, 4, 420, r * .06, .035)
    nose = sph((0, -r * .12, r * 1.36), (r * .2, r * .15, r * .14), seg=8, rings=5)
    ears = both(lambda: fin([(r * .5, r * .7, -r * .1), (r * .85, r * 1.55, -r * .25), (r * .95, r * .6, -r * .3)], r * .15))
    fangs = joinall([cyl((s * r * .25, -r * .55, r * 1.1), (s * r * .27, -r * .85, r * 1.08), r * .07, r * .01, 5) for s in (1, -1)])
    mh = fuse([sph((0, r * .5, -r * .55), (r * .9, r * .8, r * .7))], r * .06, 2, 160, r * .08, .03)
    ey = [(GLOW, sph((s * r * .42, r * .2, r * .82), (r * .17, r * .08, r * .08), rot=(0, s * .3, -s * .3), seg=8, rings=5)) for s in (1, -1)]
    part('ruuskHead', [(SKIN, skull), (DARK, nose), (SKIN, ears[0]), (SKIN, ears[1]), (WHITE, fangs), (HAIR, mh)] + ey)
    F = D.foA
    claws = joinall([cyl((x * a, -F - a * 1.0, a * (.9 - abs(x) * .2)), (x * a * 1.1, -F - a * 2.0, a * 1.7), a * .26, a * .03, 5) for x in (-.9, 0, .9)])
    fa = fuse([forearm(D, 1.0, 1.2, .95)], H * .012, 1, 110, **FUR)
    au = fuse([arm_upper(D, 1.3, 1.3, 1.0)], H * .012, 1, 140, **FUR)
    part('ruuskArmU', [(SKIN, au), (HAIR, fuse([sph((a * .3, a * .3, 0), (a * 1.6, a * 1.4, a * 1.6))], a * .14, 2, 100, H * .02, .03))])
    part('ruuskArmF', [(SKIN, fa), (GLOVE, bracer(D, -F * .2, -F * .7, 1.1, 1.25, 1.3)), (SKIN, fist(D, 1.5, 140)), (WHITE, claws)])
    th = fuse([thigh(D, 1.4, 1.34, 1.08)], H * .012, 1, 120, **FUR)
    part('ruuskThigh', [(SKIN, th)])
    S = D.shin
    sn = fuse([shin(D, 1.05, 1.1, .95)], H * .012, 1, 100, **FUR)
    paw = fuse([sph((0, -S + l * .5, l * .5), (l * 1.3, l * .7, l * 1.8))], l * .12, 2, 120)
    deform(paw, lambda p: Vector((p.x, max(p.y, -S + l * .05), p.z)))
    toes = joinall([cyl((x * l, -S + l * .35, l * 2.0), (x * l * 1.1, -S + l * .1, l * 2.7), l * .22, l * .03, 5) for x in (-.7, 0, .7)])
    part('ruuskShin', [(SKIN, sn), (SKIN, paw), (WHITE, toes), (GLOVE, torus((0, -S * .55, 0), l * 1.2, l * .16, seg=12, rseg=4))])
    finish('ruusk', D, 'brute', {'suit': '#4a3220', 'trim': '#2a1c12', 'skin': '#7a5636', 'glow': '#a8ff4a', 'hair': '#3e2a1a', 'glove': '#5a3e26', 'boot': '#2a1c12', 'white': '#efe4cc', 'dark': '#140e0a', 'acc': '#a8ff4a'}, scale=1.3)

def lyra():
    D = dims(1.9, 'slim'); tw, td, tL, r, a, l, H = D.tw, D.td, D.torsoL, D.hr, D.ar, D.lr, D.H
    t = torso_blob(D, chest=.95, waist=.7, tris=330)
    stole = joinall([fin([(s * tw * .4, tL * 1.0, td * .8), (s * tw * .1, tL * 1.0, td * .9), (s * tw * .2, -tL * .1, td * 1.0), (s * tw * .45, -tL * .1, td * .95)], H * .01, 1) for s in (1, -1)])
    stars = joinall([star(5, tw * .03, tw * .08, H * .012, (s * tw * .3, tL * y, td * 1.02)) for s in (1, -1) for y in (.75, .4, .05)])
    part('lyraTorso', [(SUIT, t), (TRIM, stole), (GLOW, stars), (TRIM, belt(D, tL * .15, .95))])
    robe_hips('lyra', D, D.leg * .9, SUIT, TRIM, 1.5, extra=[(GLOW, joinall([star(5, tw * .05, tw * .12, H * .012, (math.sin(an) * tw * 1.38, -D.leg * .7, math.cos(an) * tw * 1.28), rot=(0, an, 0)) for an in (-1.0, 0, 1.0, 2.6, -2.6)]))])
    h = head_blob(D, ears=.7, nose=.7, brow=.6, chin=.85, tris=330)
    hd = hood(r, 1.24, .45, 1.2)
    fr = spikes([([(s * r * .5, r * .55, r * .7), (s * r * .7, r * .0, r * .8), (s * r * .65, -r * .6, r * .55)], [r * .18, r * .15, r * .04]) for s in (1, -1)], tris=110)
    part('lyraHead', [(SKIN, h), (SUIT, hd[0], 280), (SUIT, hd[1]), (HAIR, fr), (GLOW, star(4, r * .1, r * .3, r * .1, (0, r * .85, r * 1.05))), (TRIM, torus((0, r * .35, r * .1), r * 1.12, r * .05, rot=(-.4, 0, 0), seg=18, rseg=4))] + eyes(h, r, .33, .06, size=.95) + [mouth(h, r, -.44, .2)])
    F = D.foA
    bell = lathe([(a * 1.05, -F * .05), (a * 1.25, -F * .3), (a * 1.75, -F * .7), (a * 1.9, -F * .82), (a * 1.6, -F * .8), (a * 1.1, -F * .35)], seg=14, loop=True)
    std_limbs('lyra', D, sleeve=SUIT, glove=SKIN, pants=SUIT, bootc=BOOT, fistk=1.1, extraF=[(SUIT, bell), (TRIM, torus((0, -F * .8, 0), a * 1.8, a * .1, seg=14, rseg=4))])
    st_ = staff_y(1.85, .4, .035)
    ring = torus((0, 1.26, 0), .2, .025, rot=(PI / 2, 0, 0), seg=20, rseg=4)
    part('lyraWpn', [(TRIM, st_), (TRIM, ring), (GLOW, star(5, .05, .14, .04, (0, 1.26, 0))), (GLOW, sph((0, 1.26, 0), .05, seg=8, rings=5))])
    finish('lyra', D, 'staff', {'suit': '#3c2672', 'trim': '#f0c860', 'skin': '#e8c4a8', 'glow': '#c99aff', 'hair': '#f4e6ff', 'glove': '#2a1a50', 'boot': '#2a1a50', 'white': '#ffffff', 'dark': '#160e2a', 'acc': '#7a5ad8'}, wpn='Wpn', scale=1.3)

def morrow():
    D = dims(1.95, 'slim'); tw, td, tL, r, a, l, H = D.tw, D.td, D.torsoL, D.hr, D.ar, D.lr, D.H
    t = torso_blob(D, chest=.98, waist=.72, tris=330)
    mantle = fuse([sph((0, tL * .9, -td * .1), (tw * 1.35, tL * .25, td * 1.2))], H * .012, 2, 180)
    mantle = cut(mantle, (0, tL * .78, 0), (0, -1, 0), True)
    part('morrowTorso', [(SUIT, t), (TRIM, mantle), (GLOW, prism([(0, tw * .22), (tw * .14, 0), (0, -tw * .22), (-tw * .14, 0)], td * .18, (0, tL * .62, td * 1.05))), (TRIM, belt(D, tL * .15, .95)), (SKIN, neck(D))])
    robe_hips('morrow', D, D.leg * .92, SUIT, TRIM, 1.45, extra=[(TRIM, fin([(-tw * .18, 0, td * 1.0), (tw * .18, 0, td * 1.0), (tw * .14, -D.leg * .85, td * 1.3), (-tw * .14, -D.leg * .85, td * 1.3)], H * .012, 1))])
    h = head_blob(D, ears=.8, nose=.85, brow=.9, chin=1.0, tris=330)
    capm = hair_cap(r, 1.07, front=(0, .5, .45), fn=(0, -.5, .85), low=-.3)
    part('morrowHead', [(SKIN, h), (HAIR, capm, 240), (HAIR, long_hair(r, 1.7, 1.0)), (TRIM, torus((0, r * .55, 0), r * 1.0, r * .06, rot=(-.2, 0, 0), seg=18, rseg=4)), (GLOW, crown_shards(r, 7, .72, .92, 1.0, spread=2.6)),
                        (HAIR, fuse([sph((0, -r * .72, r * .55), (r * .4, r * .32, r * .3))], r * .05, 2, 90))] + eyes(h, r, .33, .06, size=.9) + [mouth(h, r, -.42, .2)])
    F = D.foA
    std_limbs('morrow', D, sleeve=SUIT, glove=GLOVE, pants=SUIT, bootc=BOOT, pauld=TRIM, pk=.75, bracer_slot=TRIM, fistk=1.15)
    rod = staff_y(1.0, .2, .03)
    part('morrowWpn', [(TRIM, rod), (GLOW, sph((0, .92, 0), .16, seg=14, rings=10)), (TRIM, torus((0, .92, 0), .2, .018, rot=(.6, 0, .3), seg=20, rseg=4)), (TRIM, torus((0, .92, 0), .2, .018, rot=(-.6, 0, -.3), seg=20, rseg=4))])
    finish('morrow', D, 'staff', {'suit': '#284a6e', 'trim': '#dcecf6', 'skin': '#cfe0ea', 'glow': '#9ae8ff', 'hair': '#eaf6ff', 'glove': '#1a3050', 'boot': '#1a3050', 'white': '#ffffff', 'dark': '#0e1a2a', 'acc': '#4a8ad0'}, wpn='Wpn', scale=1.3)

def nyra():
    D = dims(1.9, 'slim'); tw, td, tL, r, a, l, H = D.tw, D.td, D.torsoL, D.hr, D.ar, D.lr, D.H
    t = torso_blob(D, chest=.96, waist=.7, tris=330)
    vest = fuse([sph((0, tL * .62, td * .1), (tw * 1.02, tL * .38, td * 1.0))], H * .012, 2, 150)
    quiver = cyl((-tw * .3, tL * .15, -td * 1.15), (-tw * .7, tL * 1.1, -td * 1.2), tw * .18, tw * .2, 10)
    fl = joinall([fin([(-tw * .7 + dx, tL * 1.05, -td * 1.2), (-tw * .78 + dx, tL * 1.4, -td * 1.25), (-tw * .64 + dx, tL * 1.38, -td * 1.22)], H * .008) for dx in (-.03, .03)])
    part('nyraTorso', [(SUIT, t), (TRIM, vest), (GLOVE, quiver), (GLOW, fl), (TRIM, torus((0, tL * .5, 0), tw * 1.04, H * .012, rot=(0, 0, -.6), s=(1.06, 1, td / tw * 1.1), seg=16, rseg=4)), (SKIN, neck(D))])
    skirt_ = fin([(-tw * .7, 0, td * .7), (tw * .7, 0, td * .7), (tw * .6, -D.leg * .3, td * .9), (-tw * .6, -D.leg * .3, td * .9)], H * .012, 1)
    part('nyraHips', [(SUIT, pelvis(D, tris=130)), (GLOVE, belt(D, tw * .12)), (SUIT, skirt_)])
    h = head_blob(D, ears=.9, nose=.8, brow=.7, chin=.85, tris=330)
    capm = hair_cap(r, 1.07, front=(0, .55, .45), fn=(0, -.5, .85), low=-.2)
    tail = skin([([(0, r * .5, -r * .8), (0, r * .2, -r * 1.4), (0, -r * .6, -r * 1.6), (0, -r * 1.5, -r * 1.3)], [r * .3, r * .28, r * .2, r * .05], None)], sub=1)
    ears = both(lambda: fin([(r * .85, r * .1, -r * .1), (r * 1.5, r * .5, -r * .4), (r * .9, -r * .2, -r * .3)], r * .1))
    part('nyraHead', [(SKIN, h), (HAIR, capm, 240), (HAIR, tail), (SKIN, ears[0]), (SKIN, ears[1]), (GLOW, torus((0, r * .3, -r * .9), r * .22, r * .06, rot=(1.2, 0, 0), seg=12, rseg=4))] + eyes(h, r, .34, .06, size=.95) + [mouth(h, r, -.45, .2)])
    std_limbs('nyra', D, sleeve=SKIN, glove=GLOVE, pants=GLOVE, bootc=BOOT, pauld=TRIM, pk=.7, bracer_slot=TRIM, fistk=1.15)
    part('nyraCape', [(ACC, cape(D, D.leg * .9, .75, tails=4, curl=.2))])
    lim, string = bow_z(.9, .03, .22)
    part('nyraOff', [(TRIM, lim), (GLOW, string), (GLOVE, cyl((0, 0, -.06), (0, 0, .06), .034, .034, 8))])
    finish('nyra', D, 'bow', {'suit': '#2c5a3a', 'trim': '#e8f0d0', 'skin': '#e0b090', 'glow': '#b8ff8a', 'hair': '#e8f0d0', 'glove': '#4a3a2a', 'boot': '#3a2c20', 'white': '#ffffff', 'dark': '#14201a', 'acc': '#3a6a3a'},
           extra=[{'part': 'Cape', 'bone': 'torso', 'at': [0, round(tL * .92, 4), round(-td * .85, 4)], 'fx': 'cape'}], off='Off', scale=1.3)

def dex():
    D = dims(1.85); tw, td, tL, r, a, l, H = D.tw, D.td, D.torsoL, D.hr, D.ar, D.lr, D.H
    t = torso_blob(D, chest=1.0, waist=.82, belly=.3, tris=330)
    apron = fin([(-tw * .7, tL * .9, td * 1.02), (tw * .7, tL * .9, td * 1.02), (tw * .75, -tw * .5, td * 1.1), (-tw * .75, -tw * .5, td * 1.1)], H * .012, 1)
    pack = box((0, tL * .55, -td * 1.25), (tw * 1.4, tL * .7, td * .7), bevel=H * .02, seg=2)
    coils = joinall([torus((s * tw * .45, tL * .55, -td * 1.62), tw * .18, tw * .05, rot=(PI / 2, 0, 0), seg=12, rseg=4) for s in (1, -1)])
    tank = cyl((0, tL * .25, -td * 1.65), (0, tL * .95, -td * 1.65), tw * .18, tw * .18, 10)
    pipes = cyl((tw * .5, tL * .9, -td * 1.3), (tw * .9, tL * .95, -td * .2), H * .015, H * .015, 6)
    part('dexTorso', [(SUIT, t), (GLOVE, apron), (TRIM, pack), (GLOW, coils), (TRIM, tank), (TRIM, pipes), (TRIM, joinall([sph((s * tw * .55, tL * .85, td * 1.08), H * .02, seg=6, rings=4) for s in (1, -1)])), (SKIN, neck(D))])
    part('dexHips', [(DARK, pelvis(D, tris=140)), (GLOVE, belt(D, tw * .14)), (TRIM, joinall([box((s * tw * .65, 0, td * .7), (tw * .25, tw * .3, tw * .2), bevel=H * .01, seg=1) for s in (1, -1)]))])
    h = head_blob(D, jaw=1.05, nose=1.1, tris=330)
    capm = hair_cap(r, 1.05, front=(0, .55, .45), fn=(0, -.5, .85), low=.2)
    mohawk = spikes([([(0, r * .9, z * r), (0, r * 1.5 - abs(z + .1) * r * .3, z * r - r * .2), (0, r * 1.7 - abs(z + .1) * r * .5, z * r - r * .45)], [r * .16, r * .12, r * .02]) for z in (.5, .2, -.1, -.4, -.7)], tris=200)
    gog = joinall([cyl((s * r * .36, r * .5, r * .78), (s * r * .36, r * .5, r * 1.02), r * .26, r * .22, 12) for s in (1, -1)])
    lens = joinall([cyl((s * r * .36, r * .5, r * 1.0), (s * r * .36, r * .5, r * 1.04), r * .19, r * .19, 12) for s in (1, -1)])
    band = torus((0, r * .5, 0), r * 1.04, r * .06, s=(1, 1, 1.04), seg=20, rseg=4)
    part('dexHead', [(SKIN, h), (HAIR, capm, 180), (HAIR, mohawk), (TRIM, gog), (GLOW, lens), (DARK, band)] + eyes(h, r, .34, .0, size=.9) + [mouth(h, r, -.45)])
    std_limbs('dex', D, sleeve=SKIN, glove=GLOVE, pants=DARK, bootc=BOOT, pauld=TRIM, pk=.7, bracer_slot=TRIM, fistk=1.3)
    body = box((0, .02, .25), (.16, .2, .55), bevel=.03, seg=2)
    barrels = joinall([cyl((s * .045, .06, .5), (s * .045, .06, 1.0), .035, .035, 8) for s in (1, -1)])
    rings = joinall([torus((0, .06, z), .11, .022, rot=(PI / 2, 0, 0), seg=12, rseg=4) for z in (.6, .78)])
    stock = box((0, -.06, -.05), (.1, .18, .2), bevel=.02, seg=1)
    part('dexWpn', [(TRIM, body), (DARK, barrels), (GLOW, rings), (GLOVE, stock), (GLOW, sph((0, .16, .3), .045, seg=8, rings=5))])
    finish('dex', D, 'gun', {'suit': '#6a4020', 'trim': '#d4a040', 'skin': '#d8a080', 'glow': '#5af0ff', 'hair': '#ff7a2a', 'glove': '#4a2e18', 'boot': '#2c2420', 'white': '#ffffff', 'dark': '#2c2c34', 'acc': '#ff7a2a'}, wpn='Wpn', scale=1.3)

def elowen():
    D = dims(1.85, 'slim'); tw, td, tL, r, a, l, H = D.tw, D.td, D.torsoL, D.hr, D.ar, D.lr, D.H
    t = torso_blob(D, chest=.95, waist=.7, tris=330)
    petals = joinall([fin([(math.sin(an) * tw * .7, tL * .95, math.cos(an) * td * .8), (math.sin(an) * tw * 1.5, tL * .75, math.cos(an) * td * 1.4), (math.sin(an + .3) * tw * 1.3, tL * .55, math.cos(an + .3) * td * 1.2)], H * .01, 1) for an in [i * .7 - 2.1 for i in range(7)]])
    part('elowenTorso', [(SKIN, t), (SUIT, fuse([sph((0, tL * .45, 0), (tw * 1.0, tL * .48, td * 1.04))], H * .012, 2, 150)), (TRIM, petals), (GLOW, sph((0, tL * .78, td * 1.0), tw * .1, seg=8, rings=5)), (SKIN, neck(D))])
    hem = joinall([fin([(math.sin(an) * tw * 1.1, -D.leg * .6, math.cos(an) * tw * 1.0), (math.sin(an + .25) * tw * 1.6, -D.leg * .95, math.cos(an + .25) * tw * 1.4), (math.sin(an - .25) * tw * 1.55, -D.leg * .92, math.cos(an - .25) * tw * 1.38)], H * .01) for an in [i / 10 * 2 * PI for i in range(10)]])
    robe_hips('elowen', D, D.leg * .8, SUIT, TRIM, 1.35, extra=[(TRIM, hem)])
    h = head_blob(D, ears=.9, nose=.7, brow=.6, chin=.85, tris=330)
    capm = hair_cap(r, 1.08, front=(0, .5, .45), fn=(0, -.55, .8), low=-.3)
    fl = []
    for i in range(6):
        an = (i / 5 - .5) * 2.6
        fl.append(star(5, r * .1, r * .24, r * .08, (math.sin(an) * r * .95, r * .72, math.cos(an) * r * .85), rot=(-.5, an, 0)))
    centers = joinall([sph((math.sin((i / 5 - .5) * 2.6) * r * 1.0, r * .74, math.cos((i / 5 - .5) * 2.6) * r * .9), r * .08, seg=6, rings=4) for i in range(6)])
    part('elowenHead', [(SKIN, h), (HAIR, capm, 240), (HAIR, long_hair(r, 2.0, 1.0)), (TRIM, joinall(fl)), (GLOW, centers)] + eyes(h, r, .33, .06, size=1.0) + [mouth(h, r, -.44, .2)])
    std_limbs('elowen', D, sleeve=SKIN, glove=SKIN, pants=SUIT, bootc=SUIT, fistk=1.05, extraF=[(TRIM, torus((0, -D.foA * .6, 0), a * 1.15, a * .14, seg=12, rseg=4))])
    stem = staff_y(1.7, .4, .03)
    head = joinall([star(6, .06, .17, .05, (0, 1.1, 0), rot=(PI / 2, 0, 0)), star(6, .04, .12, .05, (0, 1.13, 0), rot=(PI / 2, .3, 0))])
    lv = joinall([fin([(0, .6, 0), (.16, .7, .04), (.2, .58, 0)], .01), fin([(0, .4, 0), (-.16, .5, -.04), (-.2, .38, 0)], .01)])
    part('elowenWpn', [(SUIT, stem), (TRIM, head), (GLOW, sph((0, 1.16, 0), .06, seg=8, rings=5)), (SUIT, lv)])
    finish('elowen', D, 'staff', {'suit': '#2a6a3a', 'trim': '#ff9ad8', 'skin': '#c8e8b0', 'glow': '#ffa8e8', 'hair': '#ff9ad8', 'glove': '#2a6a3a', 'boot': '#2a6a3a', 'white': '#ffffff', 'dark': '#12241a', 'acc': '#7dff9a'}, wpn='Wpn', scale=1.28)

def kiro():
    D = dims(1.95, 'slim'); tw, td, tL, r, a, l, H = D.tw, D.td, D.torsoL, D.hr, D.ar, D.lr, D.H
    t = torso_blob(D, chest=.98, waist=.68, tris=330)
    straps = joinall([torus((0, tL * .55, 0), tw * 1.0, H * .014, rot=(0, 0, s * .6), s=(1.08, 1, td / tw * 1.12), seg=16, rseg=4) for s in (1, -1)])
    scarf = fuse([torus((0, tL * 1.0, r * .05), r * .62, r * .26, s=(1.15, 1, 1.15), seg=16, rseg=6)], r * .06, 2, 150)
    part('kiroTorso', [(SUIT, t), (TRIM, straps), (ACC, scarf), (GLOW, star(4, tw * .06, tw * .2, td * .15, (0, tL * .55, td * .98)))])
    part('kiroHips', [(SUIT, pelvis(D, tris=140)), (TRIM, belt(D, tw * .12, 1.0, H * .014)), (ACC, fin([(-tw * .3, 0, td * .85), (tw * .3, 0, td * .85), (tw * .22, -D.leg * .5, td * 1.0), (-tw * .22, -D.leg * .5, td * 1.0)], H * .01, 1))])
    h = head_blob(D, ears=.7, nose=.6, brow=.5, chin=.9, tris=330)
    mask = fuse([sph((0, -r * .05, r * .32), (r * 1.0, r * 1.05, r * .85))], r * .05, 2, 220)
    mask = cut(mask, (0, 0, r * .1), (0, 0, -1), True)
    slit = box((0, r * .1, r * 1.12), (r * 1.1, r * .09, r * .12), bevel=r * .03, rot=(0, 0, 0), seg=1)
    horns = joinall([cyl((s * r * .55, r * .7, r * .3), (s * r * .9, r * 1.4, -r * .3), r * .12, r * .02, 6) for s in (1, -1)])
    hair = spikes(locks(r, 6, 2.0, .6, 1.3, .3, .45, 1.5, 9), tris=260)
    part('kiroHead', [(SKIN, h), (DARK, mask), (GLOW, slit), (TRIM, horns), (HAIR, hair)])
    std_limbs('kiro', D, sleeve=SUIT, glove=GLOVE, pants=SUIT, bootc=BOOT, bracer_slot=TRIM, fistk=1.2, fore=GLOVE)
    part('kiroCape', [(ACC, cape(D, D.leg * 1.0, .8, tails=5, curl=.2))])
    bl = prism([(-.04, 0), (.05, 0), (.06, -.4), (0, -.58), (-.04, -.42)], .02, rot=(0, PI / 2, 0))
    part('kiroWpn', [(WHITE, bl), (GLOW, box((0, -.24, 0), (.012, .3, .03), seg=1)), (TRIM, box((0, .02, 0), (.05, .03, .14), bevel=.01, seg=1)), (GLOVE, cyl((0, .03, 0), (0, .16, 0), .028, .028, 8))])
    finish('kiro', D, 'dual', {'suit': '#1e1630', 'trim': '#e04aff', 'skin': '#b89ac8', 'glow': '#ff6aff', 'hair': '#2a1e3e', 'glove': '#140e22', 'boot': '#140e22', 'white': '#ece4f8', 'dark': '#08060e', 'acc': '#3a1e5a'},
           extra=[{'part': 'Cape', 'bone': 'torso', 'at': [0, round(tL * .92, 4), round(-td * .85, 4)], 'fx': 'cape'}], wpn='Wpn', off='mirror', scale=1.32)

# ---------------------------------------------------------------- minions (team colours replace suit, glow and accent at runtime)
def mv(ob, off):
    return deform(ob, lambda p: Vector((p.x + off[0], p.y + off[1], p.z + off[2])))

MPAL = {'suit': '#3a6ad0', 'trim': '#b8bec8', 'skin': '#d8b090', 'glow': '#7cc8ff', 'hair': '#4a3a2a', 'glove': '#5a4632', 'boot': '#3a3028', 'white': '#eef0f4', 'dark': '#1c1e24', 'acc': '#bfe0ff'}

def minion_melee():
    H = 1.45; D = dims(H, 'mid', leg=.42, hr=H * .14); tw, td, tL, r, a, l = D.tw, D.td, D.torsoL, D.hr, D.ar, D.lr
    hy = tL + D.headY
    t = torso_blob(D, chest=1.0, waist=.85, tris=180)
    tab = fin([(-tw * .4, tL * .8, td * 1.02), (tw * .4, tL * .8, td * 1.02), (tw * .35, -D.leg * .45, td * 1.05), (-tw * .35, -D.leg * .45, td * 1.05)], H * .014, 1)
    helm = mv(fuse([sph((0, r * .15, 0), (r * 1.1, r * 1.1, r * 1.12)), sph((0, -r * .35, r * .2), (r * .95, r * .6, r * .9))], r * .07, 2, 200), (0, hy, 0))
    slit = mv(box((0, r * .05, r * 1.05), (r * 1.15, r * .14, r * .3), bevel=r * .04, seg=1), (0, hy, 0))
    crest = mv(fin([(0, r * 1.1, r * .6), (0, r * 1.7, 0), (0, r * 1.5, -r * .9), (0, r * 1.0, -r * .8)], r * .2), (0, hy, 0))
    part('mMeleeBody', [(TRIM, t), (SUIT, tab), (DARK, pelvis(D, tris=90)), (GLOVE, belt(D, tw * .12)), (TRIM, helm), (DARK, slit), (SUIT, crest),
                        (GLOW, mv(box((0, r * .05, r * 1.12), (r * .8, r * .05, r * .05), seg=1), (0, hy, 0)))])
    F = D.foA; U = D.upA
    armU = joinall([std_arm(D), mv(fist(D, 1.25, 80), (0, -U + 0, 0)), mv(forearm(D), (0, -U, 0))])
    shield = lathe([(0, H * .02), (H * .17, H * .015), (H * .18, -H * .01), (0, -H * .02)], seg=14, rot=(0, 0, -PI / 2), c=(a * 1.8, -U - F * .4, a * .4))
    boss = sph((a * 1.8 + H * .02, -U - F * .4, a * .4), H * .05, seg=8, rings=5)
    armR = mirror(armU); pdR = mirror(pauldron(D, .8))
    part('mMeleeArmL', [(DARK, armU, 200), (SUIT, shield), (TRIM, boss), (TRIM, pauldron(D, .8))])
    swd = [(sl, mv(o, (0, -U - F - a * .3, 0))) for sl, o in sword(.55, .055, .16, glow=False, grip=.1)]
    part('mMeleeArmR', [(DARK, armR, 200), (TRIM, pdR)] + swd)
    leg = joinall([thigh(D), mv(shin(D), (0, -D.thigh, 0)), mv(boot(D, 1.0, 1.0, 120), (0, -D.thigh, 0))])
    part('mMeleeLeg', [(DARK, leg, 240)])
    hipY = D.leg; shY = hipY + D.shY
    return {'pal': MPAL, 'parts': [{'name': 'mMeleeBody', 'at': [0, hipY, 0], 'joint': 'body'}, {'name': 'mMeleeArmL', 'at': [D.shX, shY, 0], 'joint': 'armL'},
            {'name': 'mMeleeArmR', 'at': [-D.shX, shY, 0], 'joint': 'armR'}, {'name': 'mMeleeLeg', 'at': [D.hipX, hipY, 0], 'joint': 'leg', 'mirror': 1}], 'h': round(hipY + hy + r * 1.5, 3)}

def minion_caster():
    H = 1.35; D = dims(H, 'slim', leg=.42, hr=H * .145); tw, td, tL, r, a, l = D.tw, D.td, D.torsoL, D.hr, D.ar, D.lr
    hy = tL + D.headY
    t = torso_blob(D, chest=.95, waist=.75, tris=160)
    sk = skirt(D, D.leg * .95, 1.7, sz=.95)
    hd = hood(r, 1.2, .5, 1.0)
    face = mv(sph((0, -r * .05, r * .25), (r * .75, r * .8, r * .75), seg=10, rings=7), (0, hy, 0))
    ey = [(GLOW, mv(sph((s * r * .3, r * .05, r * .9), (r * .14, r * .08, r * .06), seg=6, rings=4), (0, hy, 0))) for s in (1, -1)]
    part('mCasterBody', [(SUIT, t), (SUIT, sk, 200), (TRIM, torus((0, -D.leg * .93, 0), tw * 1.66, H * .014, s=(1, 1, .95), seg=18, rseg=4)), (TRIM, belt(D, tw * .14)),
                         (SUIT, mv(hd[0], (0, hy, 0)), 160), (SUIT, mv(hd[1], (0, hy, 0))), (DARK, face)] + ey)
    U = D.upA; F = D.foA
    arm = joinall([std_arm(D), mv(forearm(D), (0, -U, 0)), mv(fist(D, 1.1, 60), (0, -U, 0))])
    armR = mirror(arm)
    part('mCasterArmL', [(SUIT, arm, 160)])
    stf = mv(staff_y(1.2, .35, .028), (0, -U - F - a * .2, a * .4))
    orb = sph((0, -U - F + .78 - a * .2, a * .4), .1, seg=10, rings=7)
    part('mCasterArmR', [(SUIT, armR, 160), (GLOVE, stf), (GLOW, orb)])
    hipY = D.leg * .95; shY = hipY + D.shY
    return {'pal': MPAL, 'parts': [{'name': 'mCasterBody', 'at': [0, hipY, 0], 'joint': 'body'}, {'name': 'mCasterArmL', 'at': [D.shX, shY, 0], 'joint': 'armL'},
            {'name': 'mCasterArmR', 'at': [-D.shX, shY, 0], 'joint': 'staff'}], 'h': round(hipY + hy + r * 1.5, 3)}

def minion_siege():
    deck = box((0, 0, 0), (1.15, .32, 1.55), bevel=.05, seg=2)
    rails = joinall([box((s * .58, .26, 0), (.08, .22, 1.5), bevel=.02, seg=1) for s in (1, -1)])
    plate = box((0, .3, .72), (1.0, .5, .1), bevel=.03, seg=1)
    turret = cyl((0, .16, -.1), (0, .5, -.1), .42, .36, 12)
    banner = fin([(-.04, .3, -.7), (-.04, 1.25, -.7), (-.04, 1.05, -1.15), (-.04, .85, -.7)], .02)
    pole = cyl((0, .2, -.7), (0, 1.3, -.7), .025, .025, 6)
    part('mSiegeBody', [(GLOVE, deck), (TRIM, rails), (SUIT, plate), (TRIM, turret), (SUIT, banner), (DARK, pole), (GLOW, torus((0, .5, -.1), .37, .04, seg=14, rseg=4))])
    bar = cyl((0, 0, -.2), (0, 0, .9), .17, .13, 10)
    tip = joinall([shard((0, 0, .9), (0, 0, 1), .14, .38, 6)])
    bands = joinall([torus((0, 0, z), .17, .035, rot=(PI / 2, 0, 0), seg=12, rseg=4) for z in (.1, .5)])
    part('mSiegeBarrel', [(TRIM, bar), (GLOW, tip), (DARK, bands)])
    wheel = joinall([cyl((-.07, 0, 0), (.07, 0, 0), .34, .34, 14)])
    hub = cyl((-.1, 0, 0), (.1, 0, 0), .1, .1, 8)
    spokes = joinall([box((0, 0, 0), (.1, .58, .05), rot=(k * PI / 4, 0, 0), seg=1) for k in range(4)])
    part('mSiegeWheel', [(GLOVE, wheel), (TRIM, hub), (DARK, spokes)])
    return {'pal': MPAL, 'parts': [{'name': 'mSiegeBody', 'at': [0, .45, 0], 'joint': 'body'}, {'name': 'mSiegeBarrel', 'at': [0, .75, -.1], 'joint': 'barrel'},
            {'name': 'mSiegeWheel', 'at': [.64, .34, .5], 'joint': 'wheel', 'mirror': 1}, {'name': 'mSiegeWheel', 'at': [.64, .34, -.5], 'joint': 'wheel', 'mirror': 1}], 'h': 1.6}

def minion_super():
    H = 2.3; D = dims(H, 'heavy', leg=.4, hr=H * .1); tw, td, tL, r, a, l = D.tw, D.td, D.torsoL, D.hr, D.ar, D.lr
    hy = tL + D.headY * .7
    t = torso_blob(D, chest=1.15, waist=.95, traps=1.3, tris=260)
    plate = fuse([sph((0, tL * .62, td * .3), (tw * 1.05, tL * .42, td * .9))], H * .012, 2, 160)
    helm = mv(fuse([sph((0, 0, 0), (r * 1.15, r * 1.1, r * 1.15))], r * .07, 2, 160), (0, hy, 0))
    horns = joinall([cyl((s * r * .8, hy + r * .5, 0), (s * r * 1.7, hy + r * 1.3, -r * .3), r * .3, r * .05, 6) for s in (1, -1)])
    ey = [(GLOW, mv(sph((s * r * .4, 0, r * 1.05), (r * .2, r * .08, r * .06), seg=6, rings=4), (0, hy, 0))) for s in (1, -1)]
    part('mSuperBody', [(SUIT, t), (TRIM, plate), (DARK, pelvis(D, tris=100)), (TRIM, helm), (WHITE, horns), (GLOW, sph((0, tL * .62, td * 1.12), tw * .15, seg=8, rings=5))] + ey)
    U = D.upA; F = D.foA
    arm = joinall([arm_upper(D, 1.4, 1.4, 1.1), mv(forearm(D, 1.2, 1.4, 1.1), (0, -U, 0)), mv(fist(D, 1.6, 100), (0, -U, 0))])
    pd = pauldron(D, 1.15)
    armR = mirror(arm); pdR = mirror(pd)
    part('mSuperArmL', [(SUIT, arm, 220), (TRIM, pd)])
    hammer = joinall([cyl((0, -U - F - a, -.25), (0, -U - F - a, .95), .05, .05, 8), box((0, -U - F - a, 1.0), (.32, .32, .5), bevel=.04, seg=1, rot=(0, 0, 0))])
    part('mSuperArmR', [(SUIT, armR, 220), (TRIM, pdR), (TRIM, hammer), (GLOW, box((0, -U - F - a, 1.0), (.34, .1, .52), seg=1))])
    leg = joinall([thigh(D, 1.5, 1.4, 1.1), mv(shin(D, 1.1, 1.2, 1.0), (0, -D.thigh, 0)), mv(boot(D, 1.15, 1.0, 140), (0, -D.thigh, 0))])
    part('mSuperLeg', [(DARK, leg, 240)])
    hipY = D.leg; shY = hipY + D.shY
    return {'pal': MPAL, 'parts': [{'name': 'mSuperBody', 'at': [0, hipY, 0], 'joint': 'body'}, {'name': 'mSuperArmL', 'at': [D.shX, shY, 0], 'joint': 'armL'},
            {'name': 'mSuperArmR', 'at': [-D.shX, shY, 0], 'joint': 'armR'}, {'name': 'mSuperLeg', 'at': [D.hipX, hipY, 0], 'joint': 'leg', 'mirror': 1}], 'h': round(hipY + hy + r * 2, 3)}

def minions():
    META['minions'] = {'melee': minion_melee(), 'caster': minion_caster(), 'siege': minion_siege(), 'super': minion_super()}

# ---------------------------------------------------------------- lane structures: towers with crystal tops, inhibitors, the Aeon Heart, the fountain
SPAL = {'suit': '#3a6ad0', 'trim': '#d6c08a', 'skin': '#b4ab98', 'glow': '#7cc8ff', 'hair': '#8a8270', 'glove': '#5a4a3a', 'boot': '#4a4238', 'white': '#ece4d0', 'dark': '#2a2622', 'acc': '#bfe0ff'}

def crystal(h, r, sides=6, c=(0, 0, 0)):
    return lathe([(0, -h * .38), (r, 0), (r * .82, h * .3), (0, h * .62)], seg=sides, c=c)

def structs():
    # tower: a stepped plinth, a tapered masonry shaft with gold bands, team banners, a crown of prongs cradling a crystal
    plinth = lathe([(2.0, 0), (2.0, .35), (1.75, .4), (1.75, .75), (1.45, .8), (0, .8)], seg=8)
    shaft = lathe([(1.3, .8), (1.22, 2.2), (1.05, 4.2), (1.15, 4.4), (1.15, 4.65), (0, 4.65)], seg=8)
    bands = joinall([lathe([(1.3 - k * .06, y), (1.36 - k * .06, y + .06), (1.36 - k * .06, y + .2), (1.3 - k * .06, y + .26)], seg=8) for k, y in ((0, .85), (2, 2.4), (4, 3.9))])
    stones = joinall([box((math.cos(an) * 1.24, y, math.sin(an) * 1.24), (.5, .32, .12), bevel=.03, rot=(0, -an + PI / 2, 0), seg=1) for an in [i * PI / 4 + PI / 8 for i in range(8)] for y in (1.4, 3.2)])
    banners = joinall([deform(fin([(-.42, 3.9, 0), (.42, 3.9, 0), (.42, 2.0, 0), (0, 1.75, 0), (-.42, 2.0, 0)], .04), lambda p, an=an: Vector((p.x * math.cos(an) + 1.27 * math.sin(an), p.y, -p.x * math.sin(an) + 1.27 * math.cos(an)))) for an in (0, PI / 2, PI, -PI / 2)])
    runes = joinall([box((math.sin(an) * 1.3, 3.0, math.cos(an) * 1.3), (.1, .9, .05), rot=(0, an, 0), seg=1) for an in (PI / 4, 3 * PI / 4, -PI / 4, -3 * PI / 4)])
    crown = lathe([(1.15, 4.65), (1.45, 4.8), (1.4, 5.0), (.9, 5.05), (0, 5.05)], seg=8)
    prongs = joinall([skin([([(math.cos(an) * 1.2, 4.9, math.sin(an) * 1.2), (math.cos(an) * 1.35, 5.7, math.sin(an) * 1.35), (math.cos(an) * .95, 6.7, math.sin(an) * .95), (math.cos(an) * .7, 7.0, math.sin(an) * .7)], [.16, .13, .09, .03], None)], sub=1) for an in [i * PI / 2 + PI / 4 for i in range(4)]])
    part('sTowerBase', [(SKIN, plinth), (SKIN, shaft, 260), (TRIM, bands), (HAIR, stones), (SUIT, banners), (GLOW, runes), (TRIM, crown), (TRIM, prongs, 260), (GLOW, torus((0, 5.08, 0), .7, .06, seg=16, rseg=4))], flat=True)
    part('sTowerGem', [(GLOW, crystal(1.9, .5, 6)), (GLOW, joinall([shard((math.cos(an) * .45, -.4, math.sin(an) * .45), (math.cos(an) * .3, 1, math.sin(an) * .3), .14, .7, 5) for an in (0, 2.1, 4.2)]))], flat=True)
    # inhibitor: a ring of fangs around a floating faceted orb
    base = lathe([(2.3, 0), (2.3, .3), (2.0, .38), (2.0, .6), (1.4, .66), (0, .66)], seg=10)
    fangs = joinall([skin([([(math.cos(an) * 1.75, .5, math.sin(an) * 1.75), (math.cos(an) * 1.9, 1.6, math.sin(an) * 1.9), (math.cos(an) * 1.3, 2.7, math.sin(an) * 1.3)], [.22, .16, .03], None)], sub=1) for an in [i * PI / 3 for i in range(6)]])
    part('sInhibBase', [(SKIN, base), (TRIM, fangs, 300), (GLOW, torus((0, .68, 0), 1.6, .07, seg=20, rseg=4)), (SUIT, lathe([(1.4, .62), (1.5, .7), (1.2, .74), (0, .74)], seg=10))], flat=True)
    part('sInhibGem', [(GLOW, ico((0, 0, 0), .95, 1)), (TRIM, torus((0, 0, 0), 1.15, .07, rot=(.4, 0, .2), seg=20, rseg=4))], flat=True)
    # the Aeon Heart: a stepped dais, six marble pillars with gold capitals and glowing tips, a giant floating crystal cluster
    dais = lathe([(5.0, 0), (5.0, .4), (4.5, .5), (4.5, 1.0), (3.6, 1.1), (3.6, 1.6), (2.6, 1.7), (2.6, 2.6), (2.1, 2.7), (0, 2.7)], seg=12)
    pil = joinall([cyl((math.cos(an) * 3.9, 1.0, math.sin(an) * 3.9), (math.cos(an) * 3.9, 5.2, math.sin(an) * 3.9), .42, .32, 8) for an in [i * PI / 3 for i in range(6)]])
    caps = joinall([lathe([(.4, 5.1), (.62, 5.35), (.55, 5.6), (0, 5.6)], seg=8, c=(math.cos(an) * 3.9, 0, math.sin(an) * 3.9)) for an in [i * PI / 3 for i in range(6)]])
    tips = joinall([crystal(1.3, .3, 5, (math.cos(an) * 3.9, 6.2, math.sin(an) * 3.9)) for an in [i * PI / 3 for i in range(6)]])
    arcs = joinall([skin([([(math.cos(an) * 3.9, 5.5, math.sin(an) * 3.9), (math.cos(an + PI / 6) * 4.2, 6.6, math.sin(an + PI / 6) * 4.2), (math.cos(an + PI / 3) * 3.9, 5.5, math.sin(an + PI / 3) * 3.9)], [.12, .1, .12], None)], sub=1) for an in [i * PI / 3 for i in range(6)]])
    part('sCoreBase', [(SKIN, dais), (WHITE, pil), (TRIM, caps), (GLOW, tips), (TRIM, arcs, 320), (GLOW, torus((0, 2.72, 0), 2.2, .1, seg=24, rseg=4)), (SUIT, lathe([(3.6, 1.58), (3.7, 1.66), (2.6, 1.72), (0, 1.72)], seg=12))], flat=True)
    cl = [crystal(5.2, 1.25, 6)] + [crystal(2.6, .55, 5, (math.cos(an) * 1.25, -.9, math.sin(an) * 1.25)) for an in (0, 1.6, 3.2, 4.8)]
    part('sCoreGem', [(GLOW, joinall(cl)), (TRIM, torus((0, -.2, 0), 1.9, .1, rot=(PI / 2 - .3, 0, 0), seg=24, rseg=4)), (TRIM, torus((0, .3, 0), 2.2, .08, rot=(PI / 2 + .4, 0, .3), seg=24, rseg=4))], flat=True)
    # fountain: a wide basin with arches around a glowing pool
    plat = lathe([(6.0, 0), (6.0, .3), (5.4, .4), (5.4, .55), (4.6, .6), (4.4, .45), (0, .45)], seg=16)
    ped = lathe([(1.0, .45), (.8, 1.2), (1.1, 1.5), (0, 1.5)], seg=8)
    arches = joinall([skin([([(math.cos(an) * 5.0, .5, math.sin(an) * 5.0), (math.cos(an) * 5.2, 3.6, math.sin(an) * 5.2), (math.cos(an + .63) * 5.2, 3.6, math.sin(an + .63) * 5.2), (math.cos(an + .63) * 5.0, .5, math.sin(an + .63) * 5.0)], [.32, .26, .26, .32], None)], sub=1) for an in [i * 2 * PI / 5 for i in range(5)]])
    part('sFountainBase', [(SKIN, plat), (GLOW, lathe([(4.4, .5), (0, .5)], seg=16)), (WHITE, ped), (WHITE, arches, 400), (GLOW, joinall([crystal(.9, .22, 5, (math.cos(an) * 5.2, 4.1, math.sin(an) * 5.2)) for an in [i * 2 * PI / 5 for i in range(5)]]))], flat=True)
    part('sFountainGem', [(GLOW, crystal(2.4, .7, 6))], flat=True)
    META['structs'] = {'tower': {'pal': SPAL, 'parts': [{'name': 'sTowerBase'}, {'name': 'sTowerGem', 'at': [0, 6.6, 0], 'fx': 'gem'}]},
                       'inhib': {'pal': SPAL, 'parts': [{'name': 'sInhibBase'}, {'name': 'sInhibGem', 'at': [0, 3.2, 0], 'fx': 'gem'}]},
                       'core': {'pal': SPAL, 'parts': [{'name': 'sCoreBase'}, {'name': 'sCoreGem', 'at': [0, 7.4, 0], 'fx': 'gem'}]},
                       'fountain': {'pal': SPAL, 'parts': [{'name': 'sFountainBase'}, {'name': 'sFountainGem', 'at': [0, 3, 0], 'fx': 'gem'}]}}

# ---------------------------------------------------------------- animation clips
# Joint angles in radians. sh = shoulder swing forward, ab = arm out to the side, rl = upper-arm roll, el = elbow bend,
# hd = wrist pitch, hp = hip swing forward, sp = leg spread, kn = knee bend, lean/twist/roll = spine, head = nod,
# y = hip drop (fraction of leg length), fall = whole body tipping backwards. L = the champion's left, R = right (weapon).
# A clip is {d: seconds, loop, k: [[t, pose], ...]}; poses are partial and inherit the champion's carry pose.
def P(**k): return k

RUN = {'d': .64, 'loop': 1, 'k': [
    [0, P(hpL=.75, knL=.25, hpR=-.6, knR=.85, shL=-.55, shR=.5, elL=.5, elR=.9, lean=.2, y=.0, twist=.12, head=-.1)],
    [.16, P(hpL=.15, knL=.15, hpR=.2, knR=1.5, shL=-.05, shR=.05, elL=.6, elR=.8, lean=.22, y=.045, twist=0, head=-.1)],
    [.32, P(hpR=.75, knR=.25, hpL=-.6, knL=.85, shR=-.55, shL=.5, elR=.5, elL=.9, lean=.2, y=.0, twist=-.12, head=-.1)],
    [.48, P(hpR=.15, knR=.15, hpL=.2, knL=1.5, shR=-.05, shL=.05, elR=.6, elL=.8, lean=.22, y=.045, twist=0, head=-.1)],
    [.64, P(hpL=.75, knL=.25, hpR=-.6, knR=.85, shL=-.55, shR=.5, elL=.5, elR=.9, lean=.2, y=.0, twist=.12, head=-.1)]]}
IDLE = {'d': 2.4, 'loop': 1, 'k': [[0, P(y=-.01, lean=.04)], [1.2, P(y=-.03, lean=.07, abL=.16, abR=.16, head=.05)], [2.4, P(y=-.01, lean=.04)]]}
RECALL = {'d': 2.0, 'loop': 1, 'k': [
    [0, P(y=-.42, lean=.32, head=.45, hpL=1.45, knL=1.55, hpR=-.15, knR=2.2, shL=.75, shR=.75, abL=-.25, abR=-.25, elL=1.55, elR=1.55, rlL=.3, rlR=.3)],
    [1.0, P(y=-.44, lean=.36, head=.52, hpL=1.45, knL=1.6, hpR=-.15, knR=2.22, shL=.8, shR=.8, abL=-.28, abR=-.28, elL=1.6, elR=1.6, rlL=.3, rlR=.3)],
    [2.0, P(y=-.42, lean=.32, head=.45, hpL=1.45, knL=1.55, hpR=-.15, knR=2.2, shL=.75, shR=.75, abL=-.25, abR=-.25, elL=1.55, elR=1.55, rlL=.3, rlR=.3)]]}
DEATH = {'d': 1.1, 'loop': 0, 'k': [
    [0, P()],
    [.18, P(lean=-.35, head=-.4, shL=-.4, shR=-.5, abL=1.1, abR=1.0, elL=.3, elR=.3, twist=.25)],
    [.5, P(y=-.35, lean=.2, head=.3, hpL=.9, knL=1.6, hpR=.5, knR=1.9, abL=.7, abR=.7, shL=.3, shR=.4, twist=.1)],
    [1.1, P(y=-.55, fall=1.5, lean=-.1, head=-.35, abL=1.35, abR=1.3, shL=.2, shR=.1, elL=.2, elR=.2, hpL=.25, knL=.3, hpR=.1, knR=.2, twist=.3)]]}

def atk(windup, strike, d=.5, hit=.42):
    return {'d': d, 'loop': 0, 'k': [[0, P()], [d * hit * .8, windup], [d * hit, strike], [d * .82, strike], [d, P()]]}

STYLES = {
 # sword and shield: a rising slash, shield bash, dash thrust, leaping overhead
 'shield': {'carry': P(shL=.55, abL=.32, elL=1.35, rlL=-.6, shR=.25, abR=.12, elR=.75, hdR=.2),
            'attack': atk(P(twist=-.55, shR=1.9, abR=.75, elR=1.1, lean=-.05, shL=.75), P(twist=.55, shR=.45, abR=-.25, elR=.15, lean=.3, shL=.4, hpL=.45, knL=.4, hpR=-.3), .5),
            'Q': atk(P(twist=-.5, shR=.3, elR=1.8, lean=.1, y=-.08, hpL=.5, knL=.6), P(twist=.3, shR=1.5, elR=0, lean=.45, y=-.12, hpL=.9, knL=.5, hpR=-.6, knR=.2), .55),
            'W': atk(P(shL=1.2, abL=.1, elL=1.6, lean=-.1, y=-.05), P(shL=1.55, abL=-.05, elL=.4, rlL=-1.2, lean=.25, y=-.15, hpL=.6, knL=.7, hpR=-.35, knR=.3), .55),
            'E': atk(P(lean=.35, y=-.15, shR=-.4, elR=1.0, hpL=.7, knL=.8, hpR=-.4), P(lean=.6, y=-.2, shR=1.45, elR=.05, hpL=1.0, knL=.6, hpR=-.8, knR=.2, twist=.3), .5),
            'R': atk(P(shR=3.0, abR=.2, elR=.4, shL=2.6, elL=.6, lean=-.3, y=.05, head=-.3, hpL=.6, knL=1.2), P(shR=1.2, elR=.1, shL=.7, lean=.75, y=-.35, hpL=1.3, knL=1.8, hpR=-.4, knR=.6), .75, .6)},
 # two-handed heavy weapon (greatsword, anchor): wide sweeps and slams
 'heavy': {'carry': P(shR=.55, abR=.1, elR=1.0, shL=.6, abL=-.15, elL=1.1, rlL=.5, hdR=.95, twist=-.1),
           'attack': atk(P(twist=-.8, shR=2.2, abR=.6, elR=1.0, shL=2.0, elL=1.3, lean=-.1, y=-.05), P(twist=.75, shR=.6, abR=-.35, elR=.15, shL=.7, elL=.6, lean=.4, y=-.12, hpL=.5, knL=.5, hpR=-.35), .6, .45),
           'Q': atk(P(twist=-1.1, shR=1.2, abR=.9, elR=.6, shL=1.2, lean=.05), P(twist=1.1, shR=1.2, abR=-.4, elR=.2, shL=1.0, lean=.2, y=-.1), .55),
           'W': atk(P(shR=1.1, elR=1.4, shL=1.1, elL=1.4, lean=-.15), P(shR=1.6, abR=.6, elR=.9, shL=1.6, abL=.6, elL=.9, lean=-.25, head=-.3, y=.02), .6),
           'E': atk(P(lean=.4, y=-.15, hpL=.8, knL=.9, hpR=-.4), P(lean=.7, y=-.22, shR=1.3, elR=.2, shL=1.3, hpL=1.1, knL=.6, hpR=-.9, knR=.2), .5),
           'R': atk(P(shR=3.05, elR=.3, shL=3.0, elL=.3, lean=-.35, head=-.4, y=.08), P(shR=1.0, elR=0, shL=1.0, elL=0, lean=.8, y=-.35, hpL=1.2, knL=1.7, hpR=-.5, knR=.5), .8, .6)},
 # brute (golem fists, claws): alternating hooks, ground pound, roar
 'brute': {'carry': P(shL=.35, shR=.35, abL=.35, abR=.35, elL=.9, elR=.9, lean=.22, y=-.06, hpL=.25, hpR=.25, knL=.35, knR=.35),
           'attack': atk(P(twist=-.6, shR=.2, abR=.9, elR=1.6, lean=.1), P(twist=.6, shR=1.55, abR=.2, elR=.25, lean=.35, hpL=.5, knL=.5), .55),
           'Q': atk(P(twist=-.7, shR=-.6, elR=1.8, lean=0), P(twist=.5, shR=1.6, elR=0, lean=.45, y=-.1, hpL=.7, knL=.6, hpR=-.5), .5),
           'W': atk(P(shL=.5, shR=.5, abL=1.2, abR=1.2, elL=1.8, elR=1.8, lean=-.2, head=-.4), P(shL=.2, shR=.2, abL=1.3, abR=1.3, elL=1.5, elR=1.5, lean=-.35, head=-.55, y=.03), .6),
           'E': atk(P(shL=2.4, shR=2.4, elL=.5, elR=.5, lean=-.2, y=.04), P(shL=.9, shR=.9, elL=.1, elR=.1, lean=.75, y=-.3, hpL=1.0, knL=1.4, hpR=1.0, knR=1.4), .6),
           'R': atk(P(shL=3.0, shR=3.0, abL=.4, abR=.4, elL=.8, elR=.8, lean=-.4, head=-.45, y=.1), P(shL=1.1, shR=1.1, elL=0, elR=0, lean=.9, y=-.42, hpL=1.4, knL=2.0, hpR=1.2, knR=1.8), .8, .62)},
 # dual blades held in reverse grip: crossing slashes, flurry
 'dual': {'carry': P(shL=.45, shR=.45, abL=.3, abR=.3, elL=1.5, elR=1.5, rlL=-.4, rlR=-.4, lean=.25, y=-.08, hpL=.3, hpR=.1, knL=.45, knR=.35),
          'attack': atk(P(twist=-.5, shR=1.4, abR=1.0, elR=1.4, shL=.2, lean=.15), P(twist=.5, shR=.9, abR=-.4, elR=.3, shL=1.2, abL=.6, lean=.4, y=-.1, hpL=.5, knL=.6), .42),
          'Q': atk(P(twist=-.6, shR=.6, abR=1.2, elR=1.2, lean=.1), P(twist=.7, shR=1.4, abR=-.2, elR=.1, lean=.3), .45),
          'W': atk(P(shL=1.7, shR=1.7, abL=-.3, abR=-.3, elL=1.9, elR=1.9, lean=.2, y=-.1), P(shL=1.4, shR=1.4, abL=.2, abR=.2, elL=2.2, elR=2.2, lean=.45, y=-.25, head=.4, hpL=1.0, knL=1.5, hpR=.8, knR=1.6), .5),
          'E': atk(P(lean=.5, y=-.2, shL=-.6, shR=-.6, abL=.3, abR=.3, elL=.6, elR=.6, hpL=.9, knL=1.1, hpR=-.5), P(lean=.75, y=-.25, shL=-1.0, shR=-1.0, abL=.4, abR=.4, elL=.2, elR=.2, hpL=1.2, knL=.7, hpR=-1.0, knR=.3), .4),
          'R': {'d': .8, 'loop': 0, 'k': [[0, P()], [.15, P(twist=1.6, shR=1.5, abR=1.3, shL=1.5, abL=1.3, elL=.3, elR=.3, lean=.3)], [.3, P(twist=3.1, shR=1.5, abR=1.4, shL=1.5, abL=1.4, elL=.3, elR=.3, lean=.3)],
                                       [.45, P(twist=4.7, shR=1.5, abR=1.3, shL=1.5, abL=1.3, lean=.3)], [.6, P(twist=6.28, shR=1.2, abR=1.0, shL=1.2, abL=1.0, lean=.2)], [.8, P(twist=6.28)]]}},
 # bow in the left hand: draw and loose
 'bow': {'carry': P(shL=.35, abL=.15, elL=.35, hdL=-1.3, shR=.2, elR=.5),
         'attack': atk(P(shL=1.55, abL=-.05, elL=.05, hdL=0, rlL=-.2, shR=1.45, abR=-.55, elR=2.3, twist=.45, head=.1), P(shL=1.5, abL=-.05, elL=.05, hdL=0, shR=1.2, abR=-.1, elR=1.2, twist=.45, head=.05), .45, .62),
         'Q': atk(P(shL=1.6, abL=.15, elL=.05, hdL=-.4, shR=1.5, abR=-.6, elR=2.3, twist=.4, lean=-.1), P(shL=1.75, abL=.3, elL=.05, hdL=-.4, shR=1.2, abR=-.1, elR=1.0, twist=.4, lean=-.15), .5),
         'W': atk(P(shR=2.6, abR=.4, elR=1.4, shL=.5, head=-.3), P(shR=2.9, abR=.2, elR=.4, shL=.3, head=-.4, lean=-.15), .5),
         'E': atk(P(lean=.4, y=-.2, hpL=.9, knL=1.2, hpR=-.6, knR=.4), P(lean=.1, y=-.32, hpL=1.2, knL=1.8, hpR=.4, knR=1.9, shL=1.0, shR=1.0), .45),
         'R': atk(P(shL=1.9, abL=-.05, elL=.05, hdL=0, shR=1.8, abR=-.6, elR=2.4, twist=.5, lean=-.25, head=-.1, y=-.08), P(shL=1.85, elL=.05, hdL=0, shR=1.3, abR=0, elR=.9, twist=.5, lean=-.1), .9, .72)},
 # one-handed gun or crossbow, wrist in world pitch (hdAbs): hdR 0 = level, positive dips the muzzle
 'gun': {'hdAbs': 1, 'carry': P(shR=.7, abR=.05, elR=1.0, hdR=.45, shL=.3, elL=.7),
         'attack': atk(P(shR=1.5, elR=.15, hdR=0, shL=1.2, abL=-.4, elL=1.2, twist=.35), P(shR=1.6, elR=.3, hdR=-.25, shL=1.2, abL=-.4, elL=1.3, twist=.35, lean=-.08), .36, .45),
         'Q': atk(P(shR=2.3, abR=.3, elR=1.4, hdR=-1.2, shL=.4, head=-.2), P(shR=2.6, abR=.4, elR=1.2, hdR=-1.5, shL=.5, head=-.3, lean=-.1), .5),
         'W': atk(P(shL=2.3, abL=.2, elL=.9, shR=.7, lean=-.1), P(shL=1.5, abL=.1, elL=.1, shR=.8, lean=.2, twist=-.3), .5),
         'E': atk(P(shR=1.55, elR=.1, hdR=0, twist=.3, lean=0), P(shR=1.8, elR=.4, hdR=-.4, twist=.3, lean=-.35, y=-.05, hpL=-.3, hpR=.4), .45),
         'R': atk(P(shR=1.55, elR=.05, hdR=0, shL=1.5, abL=-.6, elL=.6, twist=.4, lean=.1, y=-.12, hpL=.6, knL=.8, hpR=-.4), P(shR=1.7, elR=.3, hdR=-.3, shL=1.6, abL=-.6, elL=.7, twist=.4, lean=-.15, y=-.1), .8, .62)},
 # staff or orb casters. The staff hand keeps its own world pitch (hdAbs): hdR 0 = staff upright, 1.57 = staff top pointing forward
 'staff': {'hdAbs': 1, 'carry': P(shR=.35, abR=.18, elR=.95, hdR=.08, shL=.15, elL=.5, abL=.18),
           'attack': atk(P(shR=1.0, elR=1.4, hdR=-.35, shL=.6, elL=1.0, lean=-.05), P(shR=1.45, elR=.25, hdR=1.1, shL=.3, lean=.2), .5),
           'Q': atk(P(shR=1.9, abR=.3, elR=.8, hdR=-.2, shL=.4, lean=-.1), P(shR=1.55, elR=.1, hdR=1.35, shL=1.3, elL=.2, lean=.25, twist=.2), .55),
           'W': atk(P(shL=1.3, abL=.6, elL=.6, shR=1.0, hdR=0, lean=-.05), P(shL=2.4, abL=.4, elL=.2, shR=1.6, abR=.3, elR=.6, hdR=0, lean=-.2, head=-.25), .55),
           'E': atk(P(shR=.4, elR=1.4, hdR=.2, lean=.15, y=-.06), P(shR=1.2, abR=.6, elR=.4, hdR=.7, shL=1.1, abL=.8, elL=.3, lean=.3, y=-.12), .5),
           'R': atk(P(shR=2.9, abR=.2, elR=.4, hdR=0, shL=2.9, abL=.4, elL=.4, lean=-.35, head=-.45, y=.06), P(shR=1.6, elR=.1, hdR=1.3, shL=1.5, abL=.3, elL=.1, lean=.35, y=-.18, hpL=.7, knL=.9), .85, .6)},
 # rider: the mount gallops on its own; the rider only moves above the waist
 'rider': {'carry': P(shL=.4, abL=.12, elL=.4, hdL=-1.3, shR=.25, elR=.6, hpL=.9, hpR=.9, spL=.55, spR=.55, knL=1.5, knR=1.5, y=0),
           'attack': atk(P(shL=1.55, elL=.05, hdL=0, rlL=-.2, shR=1.45, abR=-.55, elR=2.3, twist=.45), P(shL=1.5, elL=.05, hdL=0, shR=1.2, abR=-.1, elR=1.2, twist=.45), .45, .62),
           'Q': atk(P(shL=1.6, elL=.05, hdL=0, shR=1.5, abR=-.6, elR=2.3, twist=.5, lean=-.15), P(shL=1.6, elL=.05, hdL=0, shR=1.1, abR=-.1, elR=1.0, twist=.5, lean=-.2), .5),
           'W': atk(P(shR=2.4, abR=.5, elR=1.0, lean=.35, head=-.2), P(shR=1.2, abR=.2, elR=.3, lean=.55, head=-.35), .5),
           'E': atk(P(shR=2.2, abR=.9, elR=1.2, twist=-.6), P(shR=1.0, abR=-.2, elR=.2, twist=.5, lean=.3), .5),
           'R': atk(P(shR=2.9, abR=.3, elR=.3, shL=2.9, elL=.3, hdL=-1.3, lean=-.3, head=-.5), P(shR=2.1, abR=.8, elR=.2, shL=2.1, abL=.8, elL=.2, hdL=-1.3, lean=-.35, head=-.6), .8, .55)},
}
CLIPS = {'run': RUN, 'idle': IDLE, 'recall': RECALL, 'death': DEATH, 'styles': STYLES}

def rnd(o):
    if isinstance(o, float): return round(o, 3)
    if isinstance(o, dict): return {k: rnd(v) for k, v in o.items()}
    if isinstance(o, list): return [rnd(v) for v in o]
    return o

CHAMPIONS = {'haldor': haldor, 'sable': sable, 'iskra': iskra, 'ranna': ranna, 'gromm': gromm, 'thessa': thessa,
             'brakka': brakka, 'oriel': oriel, 'kaelen': kaelen, 'ruusk': ruusk, 'lyra': lyra, 'morrow': morrow, 'nyra': nyra, 'dex': dex, 'elowen': elowen, 'kiro': kiro}
EXTRAS = {'minions': minions, 'structs': structs}

def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    allb = dict(CHAMPIONS); allb.update(EXTRAS)
    names = [a for a in sys.argv[1:] if a in allb] or list(allb)
    for n in names: allb[n]()
    obs = [o for o, _ in PARTS.values()]
    for o in obs: o.hide_render = True
    for o in obs:
        o.hide_render = False; K.bake_ao([o], samples=20); o.hide_render = True
    kit = {}; total = 0
    for name, (o, flat) in PARTS.items():
        kit[name] = BK.pack(o, flat); total += tri_count(o)
        print(name, tri_count(o), 'tris')
    print('total', total, 'tris')
    js = ('// Generated by tools/blender/champkit.py in Blender ' + bpy.app.version_string + '. Do not edit by hand.\n'
          '// The AEONFALL champions, minions and lane structures as rigid sculpted parts with pivots at their joints: quantised\n'
          '// positions (p), area-weighted normals (N), baked ambient occlusion (a), palette slot per vertex (s), triangles (i).\n'
          '// Left limbs only; the game mirrors them. Axes: x = the champion\'s left, y = up, z = forward.\n'
          '// CHAMP_META holds each rig\'s joint offsets, palette and weapon style; CHAMP_CLIPS the keyframed animation clips.\n'
          'export const CHAMP_PARTS=' + json.dumps(kit, separators=(',', ':')) + ';\n'
          'export const CHAMP_META=' + json.dumps(rnd(META), separators=(',', ':')) + ';\n'
          'export const CHAMP_CLIPS=' + json.dumps(rnd(CLIPS), separators=(',', ':')) + ';\n')
    out = os.environ.get('CHAMP_OUT') or os.path.join(K.ROOT, 'js', 'chars3d', 'champs.js')
    with open(out, 'w') as f: f.write(js)
    print(out, len(js) // 1024, 'KB')

if __name__ == '__main__':
    main()
