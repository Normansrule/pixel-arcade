# Summit Rush - notes

Original snowboard career (inspiration tag: SSX). Files:

- `game.js` - state, rider physics, tricks and combos, CPU riders, events, HUD, poses, camera, test hook.
- `course.js` - the mountain as analytic functions (`ground(x,z)` is read by physics, AI and the mesh), features and the career list `EVENTS`.
- `world.js` - sky and time of day (`TOD`: gold, dawn, storm), terrain mesh with rock on steep faces, far ridged range, forest LOD, kickers, rails, gates, checkpoints, cornice rock bands, lodge, arches, chairlift, crystals, mist, snowfall. `W.meshY(x,z)` returns the height of the visible mesh (trails and boards sit on it).
- `fx.js` - powder spray, carve trails (a ring of quads per rider, faded by age), avalanche cloud, chimney smoke.
- `sculpt.js` - decodes `js/chars3d/summit.js` (built by `tools/blender/summitkit.py`): four riders as rigid parts on 17 joints, two boards with bindings, a lift chair, a tower head and two pines. `Rider.pose()` sets the upper body; legs are two-bone IK to the bindings, and arms switch to IK for grabs. `kitMat()` reads per-vertex roughness/metalness.

## Course
- `cx(z)` centre line, `hz(z)` fall line, `side()` valley walls. `mainH` adds two cornice plateaus (`CLIFF`) that rise and then drop 7-8.5 m.
- Shortcut gullies (`SC`): `scX(c,z)` is a chute bulging off one side; `base = min(main, gully)`. Riding inside one lowers drag (powder glade x0.42, ice canyon x0.4).
- `KICK` (three sizes), `RAIL` (rails need an ollie; boxes can be ridden onto), `GATE`, checkpoints `CP`, `CRYS` (12 hidden ice crystals, saved in `pxd_summitrush_career`), `TREES` with a spatial hash (`treeHit`) that also holds lift towers.

## Riding
- 60 Hz fixed step. Horizontal velocity takes the full slope gravity (so walls push you back), then is turned toward the board heading by edge grip; turning costs a little speed. Quadratic drag (tuck lowers it), brake, boost (Shift, fed by tricks).
- Space: hold to load an ollie, release to pop. In the air: A/D spin, W/S front/back flip, J K L I U O grabs. Landing must be within 0.78 rad of a half turn and 0.85 rad of upright; landing in a grab is "sketchy" (half points). Odd half turns switch your stance.
- Tricks go into a combo: each adds its points and +1 to the multiplier; repeats score less; the chain banks when you stay on the ground for 2.2 s, and a wipeout loses it.
- Grinds: lock on from above (or ride onto a box), steer against the balance needle, Space to pop off.
- Respawn at the last checkpoint: R, out of bounds, or stuck. Avalanche event: the front chases the field; caught = -300 and dug out ahead of it.

## CPU riders
`think()` aims at gates, kickers, shortcut gullies (by difficulty) or rails (trick events), swerves round trees, and `aiTakeoff()` simulates the arc to pick a spin/flip/grab that fits, with a botch chance by difficulty. Difficulty sets drag, trick ambition, shortcut use and boost use; a small rubber band in races.

## Test hook
`window.SUMMIT`: start({event, diff, rider}), skipCount, autopilot, setInput({st,t,b,j,boost,grab}), warp(z,dx), step, render, endNow, setClock, respawn, menu, hold, plus player, racers, event, career, combo, avalanche and the course tables.
