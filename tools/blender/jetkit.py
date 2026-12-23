# Pixel Arcade jet kit, built in Blender (bpy 5.x):  python3 tools/blender/jetkit.py  -> js/chars3d/jets.js
# Original strike fighters for VANTAGE (jet/), modelled with the plane kit's lofting helpers (tools/blender/planekit.py):
#   KESTREL F-7  single-engine multirole fighter: blended wing-body, chin intake, cropped delta, all-moving tailerons,
#                frameless bubble canopy, wingtip launch rails and nine hardpoints.
#   LANCET X-3   twin-engine air-superiority fighter: wide lifting body, boxy cheek intakes, 45 degree wing, outward-canted
#                twin fins and a long-range radar nose.
#   WARDEN A-9   armoured ground-attack jet: straight low wing with gear pods, podded turbofans on the rear fuselage, twin
#                end-plate fins on the tailplane and a seven-barrel cannon in the nose.
# Parts and anchors follow planekit.py (body, wingL/R, ailL/R, stab, elevL/R, rud or rudL/R, canopy, pilot, head, gearL/R/N),
# plus 'msl' = every hardpoint in loadout order and 'hpk' = the station class of each (tip, out, mid, in, body, ctr).
# PREVIEW=dir also writes a Workbench turntable still of each jet for checking the shapes.
import bpy, sys, os, math, json
from mathutils import Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import planekit as P
from planekit import (body, loft, frame, surface, cyl, box, join, wingset, pilot, gear_leg, ball, tube,
                      PAINT, ACC, DARK, RUBBER, METAL)

def nozzle(tag, y0, y1, x, z, r0, r1, n=20):
    """convergent jet nozzle with dark inner liner and a ring of petals suggested by a scalloped lip"""
    outer = loft(tag + 'n', [frame(y0, r0, r0, r0, z, 2, n, x), frame(y1, r1, r1, r1, z, 2, n, x),
                             frame(y1 - .02, r1 * .84, r1 * .84, r1 * .84, z, 2, n, x), frame(y0 + .5, r1 * .74, r1 * .74, r1 * .74, z, 2, n, x)],
                 METAL, True, True)
    liner = loft(tag + 'l', [frame(y1 + .1, r1 * .8, r1 * .8, r1 * .8, z, 2, n, x), frame(y0 + .6, r1 * .6, r1 * .6, r1 * .6, z, 2, n, x)], DARK, True, True)
    return join([outer, liner], tag + 'noz')

def pylon(tag, c, length=.9, h=.16):
    """streamlined underwing pylon hanging from the wing at c (its top centre)"""
    x, y, z = c
    return body(tag, [(y + length * .5, .02, .02, .02, z - h, 2), (y + length * .3, .05, h * .6, h * .6, z - h * .7, 3),
                      (y - length * .3, .05, h * .7, h * .7, z - h * .7, 3), (y - length * .5, .02, .03, .03, z - h * .6, 2)], PAINT, 8, x)

# ---------------------------------------------------------------- KESTREL F-7
def kestrel():
    p = {}
    fus = body('k_fus', [(8.0, .03, .03, .03, .05, 2), (7.6, .17, .17, .17, .05, 2), (6.8, .36, .36, .34, .06, 2), (5.6, .5, .52, .44, .1, 2.2),
                         (4.4, .58, .66, .5, .14, 2.4), (3.2, .64, .7, .52, .16, 2.6), (2.0, .78, .64, .52, .12, 3.0), (.6, 1.02, .6, .55, .06, 3.4),
                         (-1.0, 1.08, .58, .58, .02, 3.4), (-2.8, .98, .58, .58, .0, 3.2), (-4.4, .82, .6, .58, .0, 2.8), (-5.8, .66, .58, .56, .02, 2.4),
                         (-6.6, .58, .55, .53, .03, 2.2)], lambda co: DARK if co.y > 7.45 else PAINT, 24)
    intake = body('k_int', [(2.95, .52, .34, .3, -.72, 2.8), (2.4, .56, .38, .32, -.7, 3.0), (1.0, .58, .38, .34, -.66, 3.0), (-.6, .52, .32, .3, -.55, 2.8),
                            (-1.6, .3, .2, .2, -.45, 2.4)], PAINT, 20)
    lip = loft('k_lip', [frame(3.04, .5, .32, .28, -.72, 2.8, 20), frame(2.96, .42, .25, .22, -.72, 2.8, 20)], DARK, True, False)
    noz = nozzle('k_', -6.5, -7.32, 0, .03, .58, .52)
    spine = body('k_spn', [(1.1, .06, .06, .05, .62, 2), (.4, .3, .22, .05, .6, 2.2), (-2.6, .3, .2, .05, .58, 2.2), (-4.6, .12, .08, .05, .56, 2)], PAINT, 14)
    strakes = [surface('k_lx', [((sd * .55, 4.6, .04), 4.4, .025), ((sd * 1.08, 1.2, .02), 1.0, .03)], camber=0)[0] for sd in (-1, 1)]
    vfins = [surface('k_vf', [((sd * .42, -4.1, -.5), 1.2, .05), ((sd * .78, -4.75, -1.12), .65, .05)], td=(1, 0, 0), camber=0)[0] for sd in (-1, 1)]
    brakes = [box('k_sb', (sd * .66, -6.25, .02), .04, .5, .26, PAINT) for sd in (-1, 1)]
    pitot = cyl('k_pit', (0, 7.9, .05), (0, 8.7, .05), .025, .015, 6, METAL)
    gun = box('k_gun', (-.82, 2.85, .24), .06, .12, .05, DARK)
    hud = box('k_hud', (0, 4.45, .98), .13, .015, .1, DARK)
    seat = box('k_seat', (0, 2.75, .55), .26, .16, .42, DARK)
    in_pyl = [pylon('k_pi', (sd * 1.6, -1.05, -.08)) for sd in (-1, 1)]
    def tip(sd):
        rail = cyl('k_rail', (sd * 4.72, -1.75, .0), (sd * 4.72, -3.45, .0), .055, .055, 6, DARK)
        return join([rail, pylon('k_po', (sd * 3.5, -2.0, -.04)), pylon('k_pm', (sd * 2.6, -1.6, -.04))], 'k_tip')
    WS = wingset('k_', [(.9, 1.0, 4.6, .045, .0), (2.2, -.1, 3.3, .042, .0), (3.6, -1.27, 2.05, .04, .0), (4.65, -2.15, 1.2, .035, .0)],
                 2.2, 2.35, 4.05, .74, .01, tip=tip)
    p['body'] = (join([fus, intake, lip, noz, spine, pitot, gun, hud, seat] + strakes + vfins + brakes + in_pyl + [WS[n][0] for n in 'LR'], 'kestrel_body'), Vector(), None)
    for nm in 'LR':
        inner, outer, pv, ail, hp, ha = WS[nm]
        p['wing' + nm] = (outer, pv, None); p['ail' + nm] = (ail, hp, ha)
    fst = [((0, -3.3, .5), 3.5, .05), ((0, -5.3, 2.7), 1.9, .045), ((0, -6.25, 3.7), 1.05, .04)]
    fin, _ = surface('k_fin', fst, td=(1, 0, 0), b=.72, camber=0, k=lambda co: ACC if co.z > 3.25 else PAINT)
    p['stab'] = (fin, Vector((0, -5.2, .6)), None)
    rud, h = surface('k_rud', fst, td=(1, 0, 0), a=.72, camber=0, k=lambda co: ACC if co.z > 3.25 else PAINT)
    p['rud'] = (rud, h[0], (h[1] - h[0]).normalized())
    for sd, nm in ((-1, 'L'), (1, 'R')):
        el, _ = surface('k_el', [((sd * .6, -5.0, .0), 2.5, .045), ((sd * 3.0, -6.7, -.12), 1.05, .04)], camber=0)
        p['elev' + nm] = (el, Vector((sd * .7, -5.95, .0)), Vector((sd, 0, 0)))
    can = body('k_can', [(5.1, .05, .05, .05, .72, 2), (4.6, .3, .2, .05, .76, 2.1), (3.9, .42, .4, .05, .78, 2.1), (2.8, .43, .46, .05, .78, 2.1),
                         (1.7, .33, .33, .05, .76, 2.1), (1.0, .08, .08, .05, .7, 2)], PAINT, 22)
    p['canopy'] = (can, Vector(), None)
    pb, ph, neck = pilot('k_', (0, 3.05, .2))
    p['pilot'] = (pb, Vector(), None); p['head'] = (ph, neck, Vector((0, 0, 1)))
    for sd, nm in ((-1, 'L'), (1, 'R')):
        top = (sd * .64, -.8, -.6)
        g = gear_leg('k_g' + nm, top, 1.45, .33, .2, None, door=(sd * .18, .42, 0))
        p['gear' + nm] = (g, Vector(top), Vector((0, sd, 0)))
    ng = gear_leg('k_gN', (0, 1.9, -1.0), 1.1, .25, .15, None)
    p['gearN'] = (ng, Vector((0, 1.9, -1.0)), Vector((1, 0, 0)))
    hpts = [(-4.72, -2.55, -.13), (4.72, -2.55, -.13), (-3.5, -2.0, -.42), (3.5, -2.0, -.42), (-2.6, -1.6, -.44), (2.6, -1.6, -.44),
            (-1.6, -1.05, -.48), (1.6, -1.05, -.48), (0, -.4, -1.2)]
    meta = {'gun': [(-.82, 3.0, .24)], 'tips': [(-4.72, -2.7, .0), (4.72, -2.7, .0)], 'eye': (0, 3.12, 1.02), 'gearH': 2.37, 'pitch0': 0,
            'flames': [[0, -7.32, .03, .46, 5.4]], 'exhaust': [(0, -7.32, .03)], 'msl': hpts, 'bombs': [],
            'hpk': ['tip', 'tip', 'out', 'out', 'mid', 'mid', 'in', 'in', 'ctr'],
            'hit': [[0, -4.8, 0, 1.2, 'engine'], [0, .4, 0, 1.4, 'body'], [0, 4.0, .1, 1.0, 'body'], [0, -5.8, 1.4, 1.4, 'tail'], [-2.1, -1.3, 0, 1.5, 'wingL'],
                    [2.1, -1.3, 0, 1.5, 'wingR'], [-3.7, -2.3, 0, 1.1, 'wingL'], [3.7, -2.3, 0, 1.1, 'wingR']]}
    return p, meta

# ---------------------------------------------------------------- LANCET X-3
def lancet():
    p = {}
    fus = body('l_fus', [(9.6, .03, .03, .03, .0, 2), (9.1, .2, .2, .2, .0, 2), (8.0, .48, .48, .44, .05, 2.1), (6.6, .66, .7, .58, .1, 2.3),
                         (5.2, .72, .78, .6, .15, 2.5), (3.8, .92, .72, .6, .12, 3), (2.4, 1.5, .55, .6, .05, 4.2), (0.0, 1.9, .55, .65, .0, 4.4),
                         (-3.0, 1.9, .55, .62, .0, 4.4), (-6.0, 1.75, .5, .55, .0, 4.0), (-7.6, 1.6, .45, .5, .0, 3.6)],
               lambda co: DARK if co.y > 8.9 else PAINT, 24)
    parts = []
    for sd in (-1, 1):
        parts.append(body('l_int', [(3.6, .42, .5, .5, -.1, 5), (2.6, .48, .55, .52, -.1, 5), (0, .5, .55, .52, -.1, 5), (-3.0, .45, .5, .5, -.08, 4.5)], PAINT, 20, sd * 1.65))
        parts.append(loft('l_lip', [frame(3.66, .44, .52, .52, -.1, 5, 20, sd * 1.65), frame(3.58, .34, .42, .42, -.1, 5, 20, sd * 1.65)], DARK, True, False))
        parts.append(nozzle('l_%d' % sd, -7.5, -8.6, sd * .85, .0, .62, .56))
        parts.append(box('l_sb', (sd * 1.7, -7.0, .3), .3, .4, .03, PAINT))
    spine = body('l_spn', [(3.0, .1, .1, .05, .75, 2), (2.2, .45, .25, .05, .72, 2.4), (-1.5, .55, .2, .05, .6, 2.6), (-4.5, .3, .1, .05, .55, 2.4)], PAINT, 14)
    pitot = cyl('l_pit', (0, 9.5, .0), (0, 10.2, .0), .025, .015, 6, METAL)
    gun = box('l_gun', (1.95, 2.4, .25), .08, .16, .06, DARK)
    hud = box('l_hud', (0, 6.35, 1.08), .14, .015, .11, DARK)
    seat = box('l_seat', (0, 4.7, .7), .26, .16, .42, DARK)
    conf = [pylon('l_pc', (sd * 1.3, y, -.52), 1.0, .2) for sd in (-1, 1) for y in (1.5, -2.5)]
    WS = wingset('l_', [(1.8, 1.8, 6.2, .045, .1), (3.4, .1, 4.5, .042, .1), (5.4, -2.0, 2.5, .038, .1), (6.6, -3.2, 1.4, .034, .1)],
                 3.4, 3.6, 6.0, .76, .01, tip=lambda sd: join([pylon('l_po', (sd * 4.6, -1.7, .06), 1.1, .18)], 'l_tip'))
    in_pyl = [pylon('l_pi', (sd * 2.8, -.5, .06), 1.1, .18) for sd in (-1, 1)]
    p['body'] = (join([fus, spine, pitot, gun, hud, seat] + parts + conf + in_pyl + [WS[n][0] for n in 'LR'], 'lancet_body'), Vector(), None)
    for nm in 'LR':
        inner, outer, pv, ail, hp, ha = WS[nm]
        p['wing' + nm] = (outer, pv, None); p['ail' + nm] = (ail, hp, ha)
    fins = []
    cant = .26
    for sd in (-1, 1):
        td = Vector((math.cos(cant), 0, sd * math.sin(cant))) * sd
        base = Vector((sd * 1.3, -4.9, .45))
        up = Vector((sd * math.sin(cant), 0, math.cos(cant)))
        st = [(base, 3.5, .05), (base + up * 1.8 + Vector((0, -1.7, 0)), 2.2, .045), (base + up * 3.3 + Vector((0, -2.9, 0)), 1.2, .04)]
        f, _ = surface('l_fin', st, td=td, b=.7, camber=0, k=lambda co: ACC if co.z > 3.2 else PAINT)
        fins.append((f, st, td))
    p['stab'] = (join([f for f, _, _ in fins], 'lancet_stab'), Vector((0, -6.2, .6)), None)
    for i, (sd, nm) in enumerate(((-1, 'L'), (1, 'R'))):
        f, st, td = fins[i]
        rd, h = surface('l_rd', st, td=td, a=.7, camber=0, k=lambda co: ACC if co.z > 3.2 else PAINT)
        p['rud' + nm] = (rd, h[0], (h[1] - h[0]).normalized())
        el, _ = surface('l_el', [((sd * 1.6, -6.6, .0), 2.8, .045), ((sd * 4.4, -8.3, -.05), 1.3, .04)], camber=0)
        p['elev' + nm] = (el, Vector((sd * 1.6, -7.6, .0)), Vector((sd, 0, 0)))
    can = body('l_can', [(7.0, .05, .05, .05, .85, 2), (6.5, .32, .22, .05, .88, 2.1), (5.6, .48, .44, .05, .9, 2.1), (4.3, .5, .5, .05, .9, 2.1),
                         (3.1, .4, .38, .05, .88, 2.1), (2.3, .1, .1, .05, .84, 2)], PAINT, 22)
    p['canopy'] = (can, Vector(), None)
    pb, ph, neck = pilot('l_', (0, 5.0, .34))
    p['pilot'] = (pb, Vector(), None); p['head'] = (ph, neck, Vector((0, 0, 1)))
    for sd, nm in ((-1, 'L'), (1, 'R')):
        top = (sd * 1.5, -1.2, -.6)
        g = gear_leg('l_g' + nm, top, 1.6, .4, .22, None, door=(sd * .22, .5, 0))
        p['gear' + nm] = (g, Vector(top), Vector((0, sd, 0)))
    ng = gear_leg('l_gN', (0, 6.2, -.6), 1.75, .28, .16, None)
    p['gearN'] = (ng, Vector((0, 6.2, -.6)), Vector((1, 0, 0)))
    hpts = [(-4.6, -1.7, -.4), (4.6, -1.7, -.4), (-2.8, -.5, -.4), (2.8, -.5, -.4), (-1.3, 1.5, -.95), (1.3, 1.5, -.95), (-1.3, -2.5, -.95), (1.3, -2.5, -.95), (0, -.5, -1.0)]
    meta = {'gun': [(1.95, 2.6, .25)], 'tips': [(-6.6, -3.9, .1), (6.6, -3.9, .1)], 'eye': (0, 5.05, 1.16), 'gearH': 2.62, 'pitch0': 0,
            'flames': [[-.85, -8.6, .0, .52, 6.0], [.85, -8.6, .0, .52, 6.0]], 'exhaust': [(-.85, -8.6, .0), (.85, -8.6, .0)], 'msl': hpts, 'bombs': [],
            'hpk': ['out', 'out', 'mid', 'mid', 'body', 'body', 'body', 'body', 'ctr'],
            'hit': [[0, -6, 0, 1.7, 'engine'], [0, -1, 0, 1.8, 'body'], [0, 5, .2, 1.3, 'body'], [0, -7.6, 1.6, 2.0, 'tail'], [-3.0, -1.0, .1, 1.8, 'wingL'],
                    [3.0, -1.0, .1, 1.8, 'wingR'], [-5.4, -2.8, .1, 1.3, 'wingL'], [5.4, -2.8, .1, 1.3, 'wingR']]}
    return p, meta

# ---------------------------------------------------------------- WARDEN A-9
def warden():
    p = {}
    fus = body('w_fus', [(8.6, .08, .08, .08, -.1, 2), (8.3, .42, .44, .48, -.1, 2.2), (7.0, .74, .8, .8, .0, 2.6), (5.5, .85, .95, .85, .05, 2.8),
                         (4.0, .88, .86, .85, .0, 3), (1.5, .85, .78, .8, -.05, 3), (-1.5, .78, .74, .75, .0, 3), (-4.0, .6, .62, .6, .1, 2.8),
                         (-6.5, .42, .48, .45, .25, 2.5), (-7.6, .26, .3, .3, .35, 2.2)], lambda co: ACC if co.y > 8.0 else PAINT, 24)
    gun = [cyl('w_gb', (0, 8.3, -.32), (0, 9.5, -.32), .15, .13, 12, DARK), cyl('w_gm', (0, 9.45, -.32), (0, 9.62, -.32), .14, .14, 12, METAL)]
    pods = []
    for sd in (-1, 1):
        x = sd * 2.25
        pods.append(body('w_gp', [(2.9, .05, .05, .05, -.88, 2), (2.4, .26, .22, .26, -.88, 2.4), (.8, .32, .26, .34, -.9, 2.6), (-.6, .2, .16, .2, -.85, 2.2), (-1.0, .04, .04, .04, -.82, 2)], PAINT, 14, x))
        ex = sd * 1.18
        pods.append(body('w_eng', [(-1.62, .55, .55, .55, .98, 2), (-1.8, .64, .64, .64, .98, 2), (-3.2, .66, .66, .66, .98, 2), (-4.8, .6, .6, .6, .98, 2),
                                   (-5.5, .5, .5, .5, .98, 2)], PAINT, 20, ex))
        pods.append(loft('w_il', [frame(-1.6, .56, .56, .56, .98, 2, 20, ex), frame(-1.7, .45, .45, .45, .98, 2, 20, ex)], DARK, True, False))
        pods.append(nozzle('w_%d' % sd, -5.4, -5.95, ex, .98, .5, .44))
        pods.append(box('w_epy', (sd * .72, -3.6, .62), .32, 1.0, .1, PAINT))
    can_frame = tube('w_cf', [(-.5, 3.4, .95), (-.45, 3.45, 1.35), (0, 3.5, 1.45), (.45, 3.45, 1.35), (.5, 3.4, .95)], [.03] * 5, 6, DARK)
    hud = box('w_hud', (0, 5.75, 1.25), .14, .015, .11, DARK)
    seat = box('w_seat', (0, 4.45, .8), .26, .16, .42, DARK)
    def tip(sd):
        cap = body('w_wt', [(1.5, .03, .03, .03, -.05, 2), (1.1, .14, .08, .14, -.08, 2.4), (-.4, .14, .06, .16, -.1, 2.4), (-.7, .03, .03, .03, -.1, 2)], PAINT, 10, sd * 8.6)
        return join([cap] + [pylon('w_po', (sd * x, .1, -.32 + (x - 3.8) * .1), 1.3, .2) for x in (5.8, 7.2)], 'w_tip')
    WS = wingset('w_', [(.8, 1.65, 3.1, .16, -.55), (3.8, 1.55, 2.8, .15, -.52), (6.8, 1.32, 2.3, .13, -.22), (8.6, 1.12, 1.7, .11, -.05)],
                 3.8, 4.9, 8.2, .72, .025, tip=tip)
    in_pyl = [pylon('w_pi', (sd * x, .1, -.6), 1.3, .2) for sd in (-1, 1) for x in (3.15, 4.4)] + [pylon('w_pc', (0, .3, -.8), 1.6, .24)]
    p['body'] = (join([fus, can_frame, hud, seat] + gun + pods + in_pyl + [WS[n][0] for n in 'LR'], 'warden_body'), Vector(), None)
    for nm in 'LR':
        inner, outer, pv, ail, hp, ha = WS[nm]
        p['wing' + nm] = (outer, pv, None); p['ail' + nm] = (ail, hp, ha)
    stab, _ = surface('w_stab', [((-2.95, -6.55, .5), 1.4, .09), ((0, -6.4, .5), 1.6, .1), ((2.95, -6.55, .5), 1.4, .09)], b=.66, camber=0)
    fins, fst = [], []
    for sd in (-1, 1):
        st = [((sd * 2.95, -5.9, -.45), 1.9, .08), ((sd * 2.95, -6.0, .5), 2.0, .08), ((sd * 2.95, -6.35, 2.05), 1.55, .07)]
        f, _ = surface('w_fin', st, td=(1, 0, 0), b=.7, camber=0, k=lambda co: ACC if co.z > 1.65 else PAINT)
        fins.append(f); fst.append(st)
    p['stab'] = (join([stab] + fins, 'warden_stab'), Vector((0, -6.6, .5)), None)
    for i, (sd, nm) in enumerate(((-1, 'L'), (1, 'R'))):
        rd, h = surface('w_rd', fst[i], td=(1, 0, 0), a=.7, camber=0, k=lambda co: ACC if co.z > 1.65 else PAINT)
        p['rud' + nm] = (rd, h[0], (h[1] - h[0]).normalized())
        el, h = surface('w_el', [((sd * .05, -6.4, .5), 1.6, .1), ((sd * 2.9, -6.55, .5), 1.4, .09)], a=.66, camber=0)
        p['elev' + nm] = (el, h[0], (h[1] - h[0]).normalized() * sd)
    can = body('w_can', [(6.6, .05, .05, .05, .9, 2), (6.1, .38, .3, .05, .95, 2.1), (5.2, .5, .55, .05, .98, 2.1), (4.2, .5, .58, .05, .98, 2.1),
                         (3.4, .36, .4, .05, .95, 2.1), (2.9, .1, .1, .05, .9, 2)], PAINT, 22)
    p['canopy'] = (can, Vector(), None)
    pb, ph, neck = pilot('w_', (0, 4.75, .42))
    p['pilot'] = (pb, Vector(), None); p['head'] = (ph, neck, Vector((0, 0, 1)))
    for sd, nm in ((-1, 'L'), (1, 'R')):
        top = (sd * 2.25, 1.6, -.95)
        g = gear_leg('w_g' + nm, top, 1.05, .4, .28, None)
        p['gear' + nm] = (g, Vector(top), Vector((1, 0, 0)))
    ng = gear_leg('w_gN', (.32, 5.6, -.8), 1.25, .3, .18, None)
    p['gearN'] = (ng, Vector((.32, 5.6, -.8)), Vector((1, 0, 0)))
    hpts = [(-7.2, .1, -.68), (7.2, .1, -.68), (-5.8, .1, -.82), (5.8, .1, -.82), (-4.4, .1, -1.02), (4.4, .1, -1.02), (-3.15, .1, -1.02), (3.15, .1, -1.02), (0, .3, -1.25)]
    meta = {'gun': [(0, 9.65, -.32)], 'tips': [(-8.6, .4, -.08), (8.6, .4, -.08)], 'eye': (0, 4.85, 1.24), 'gearH': 2.38, 'pitch0': 0,
            'flames': [[-1.18, -5.95, .98, .4, 1.8], [1.18, -5.95, .98, .4, 1.8]], 'exhaust': [(-1.18, -5.95, .98), (1.18, -5.95, .98)], 'msl': hpts, 'bombs': [],
            'hpk': ['out', 'out', 'out', 'out', 'mid', 'mid', 'in', 'in', 'ctr'],
            'hit': [[-1.18, -3.5, .98, 1.0, 'engine'], [1.18, -3.5, .98, 1.0, 'engine'], [0, 0, 0, 1.5, 'body'], [0, 5, .2, 1.3, 'body'], [0, -6.4, .6, 1.6, 'tail'],
                    [-3.0, 1.0, -.5, 1.7, 'wingL'], [3.0, 1.0, -.5, 1.7, 'wingR'], [-6.5, .8, -.3, 1.6, 'wingL'], [6.5, .8, -.3, 1.6, 'wingR']]}
    return p, meta

JETS = [('kestrel', kestrel), ('lancet', lancet), ('warden', warden)]

def preview(outdir):
    """Workbench stills: three-quarter view from above and below for every jet, for checking the shapes"""
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 12
    sc.world = bpy.data.worlds.new('pw'); sc.world.use_nodes = True
    sc.world.node_tree.nodes['Background'].inputs[0].default_value = (.55, .6, .68, 1)
    mat = bpy.data.materials.new('pm'); mat.use_nodes = True
    bsdf = mat.node_tree.nodes['Principled BSDF']; bsdf.inputs['Base Color'].default_value = (.42, .45, .48, 1); bsdf.inputs['Roughness'].default_value = .5
    for o in bpy.data.objects:
        if o.type == 'MESH': o.data.materials.clear(); o.data.materials.append(mat)
    sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sc.collection.objects.link(sun)
    sun.data.energy = 4; sun.rotation_euler = (.6, .3, .8)
    sc.render.resolution_x, sc.render.resolution_y = 1100, 700
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
    cam.data.lens = 50
    for key, _ in JETS:
        obs = [o for o in bpy.data.objects if o.name.startswith(key[0] + '_') or o.name.startswith(key)]
        for o in bpy.data.objects:
            if o.type == 'MESH': o.hide_render = o not in obs
        for i, (az, el) in enumerate(((-.7, .35), (2.6, .5), (-2.2, -.3))):
            d = 30
            cam.location = Vector((math.sin(az) * math.cos(el) * d, math.cos(az) * math.cos(el) * d, math.sin(el) * d))
            cam.rotation_euler = (Vector((0, 0, 0)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
            sc.render.filepath = os.path.join(outdir, '%s_%d.png' % (key, i))
            bpy.ops.render.render(write_still=True)

if __name__ == '__main__':
    P.AIRCRAFT = JETS
    os.environ.setdefault('PLANE_OUT', os.path.join(P.K.ROOT, 'js', 'chars3d', 'jets.js'))
    if os.environ.get('PREVIEW'):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        for key, fn in JETS: fn()
        preview(os.environ['PREVIEW'])
    else:
        P.main()
        path = os.environ['PLANE_OUT']
        s = open(path).read()
        head = ('// Generated by tools/blender/jetkit.py in Blender ' + bpy.app.version_string + '. Do not edit by hand.\n'
                '// Original strike fighters for VANTAGE: KESTREL F-7, LANCET X-3 and WARDEN A-9, in the same format as planes.js\n'
                '// (see tools/blender/planekit.py). PLANE_META[type].msl lists every hardpoint in loadout order, hpk its station class.\n')
        s = head + s[s.index('export const PLANES='):]
        open(path, 'w').write(s)
