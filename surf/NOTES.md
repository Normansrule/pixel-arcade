# SWELL GUARD — notes

Full-3D surf + lifeguard game (id `swellguard`, SPORTS). You are the tower-7 lifeguard on a point break at sunrise, golden hour or sunset. In a **lifeguard shift** you surf for score between duties; rip-current victims, events and a contest heat keep pulling you off the waves, and missed rescues cost reputation. In a **contest heat** you and three CPU surfers have the whole clock to post your best two judged waves.

## Round 47 overhaul
- **Blender surfers and craft.** `tools/blender/surfkit.py` builds `js/chars3d/surfers.js`: four surfers (the lifeguard in a rash vest and boardshorts; KAIA in a full wetsuit with a ponytail; MOSS shirtless with shaggy blond hair; RENZO in a springsuit with curls) as rigid parts with pivots at the 17 joints of `rig.js`, painted per vertex into palette slots (hems are real cuts, so sleeves and shorts end crisply), with baked AO. Also a thruster shortboard, a swallow-tail fish, a red rescue paddleboard with grab handles, and the rescue jet ski with handlebar pivot and towed sled. `sculpt.js` decodes them; `PartRig` borrows `Rig.apply` and `Rig.ik`, so every existing pose, blend and leg IK drives the new bodies. Swimmers, the partner and the baked crowd still use the skinned `Rig`.
- **Barrels.** The lip now reads as face water: an opaque throw with a darker, light-filled inside of the curl, foam feathering to the tip and whitening as it pitches. Lip-curtain droplets sheet off the throwing section, and the barrel spits a blast of mist when it collapses behind a rider.
- **Tube balance.** Inside the barrel, A/D (or the touch stick) work a balance needle. It is unstable, the tube kicks it harder the longer and bigger it is, and crouching steadies it. Past the end, you lose it (wipeout "LOST BALANCE IN THE TUBE"). Tube points trickle faster when the needle is centred. CPU surfers balance with skill-based wobble.
- **Tricks and combos.** New moves: power bottom turn, fin-free snap (snap while stalling), indy grab (I), named rotations (180/360/540/720), alley-oops, rodeo and kerrupt flips. Six **combo chains** (Tube to Air, Comeback, Rail Game, Aerial Show, Full Repertoire, Float and Fly) add bonuses inside the multiplier. The **trick book** (menu and pause) lists every move and chain and ticks off the ones you have landed (saved in the career).
- **Judged heats.** Every banked wave in a heat is scored by five judges (0–10, half points); the high and low marks are dropped and the middle three averaged. The heat card shows each surfer's two counting waves and total out of 20; a scorecard slides in after each ride. Rival wave scores scale with difficulty.
- **Modes and light.** Menu MODE: LIFEGUARD SHIFT or CONTEST HEAT (2:30 / 3:00 / 3:30, no incidents, results by placing: 1st = 3 stars). Menu LIGHT: SUNRISE, GOLDEN, SUNSET; sky gradient, sun, cloud tint, fog, lights and exposure all change, and the sky light (PMREM) is re-baked.
- **Rescue craft.** The jet ski parks at the waterline left of the tower (E to hop on, W throttle, steer; it launches off wave faces, whitewater shoves it shoreward, it stops at the shallows). E loads a swimmer onto the sled; reach the shallows to hand them off. Far-out incidents tell you to take it, and a JET SKI marker appears. The rack right of the tower swaps your surfboard for the rescue board (35 % faster paddling, smaller tow penalty, longer grab reach, no stand-up, +300 per rescue).
- **Beach.** Waterline rescue rack, boards planted fin-up in the sand, a volleyball court with net, a row of cabanas along the dunes.
- **Hook additions.** `SWELL.tube()`, `hopOn()`, `hopOff()`, `swapBoard()`, `setTod(k)`, `judge(pts,diff)`, `showBook()`, `view(pos,look,fov)` (fixed camera for screenshots, `view(null)` to release), `ski`, and `start({mode:'contest'})`.


## Slice plan
1. **Wave model.** An analytic peeling wave (lefts, rights and A-frames) shared by the JS physics and the GLSL ocean. Curling lip ribbons. Whitewater bore and foam.
2. **Surfer physics.** Paddle, pop-up, then ride in the wave frame: gravity down the face, fin grip, stall and crouch. Turn classification (bottom turn, snap, cutback, roundhouse, re-entry), airs with spin/flip/grab, barrels, wipeouts, combo banking.
3. **Rigged characters.** One SkinnedMesh per person, procedural poses and leg IK. The baked beach crowd uses lower tessellation.
4. **Duty layer.** Swimmers drift in a rip field. Victim types are rip, bodyboard, inflatable, shark, sting and tumble. You grab, tow to the sand and hand off to the partner lifeguard. The whistle clears the water. Reputation tracks your performance.
5. **Events:**
   - shark fin
   - jellyfish bloom
   - seagull thief
   - lost child
   - big-set warning
   - contest heat vs 3 CPU surfers (the partner covers the tower, so incidents slow down)
   - dolphin pod
6. **Shell.** Menu, intro, HUD, results screen with stars, career save, mid-shift autosave/resume, touch controls and synth audio.
7. **Polish.** Sky/IBL, water shading, beach props, spray, quality tiers.

## References
No art atlas or external assets were used. Everything is procedural (textures baked once in `tex.js`, ≤1024 px).

Inspiration is the general feel of arcade surf games of the Pro Surfer era: trick names, combo multiplier, barrels and airs. Lifeguard TV dramas inspired the tower, flags and red-vest rescues.

It differs from both. Waves are a continuous peeling simulation you read and position on, not a fixed half-pipe. Surfing competes for your time with an incident system that has real costs (reputation, stars capped by misses, failure state "RELIEVED OF DUTY").

## Controls
| Action | Keyboard | Gamepad |
|---|---|---|
| Run / paddle / steer | W A S D | L-stick |
| Stand up / duck-dive / launch | Space | A |
| Crouch (speed, barrel) | Shift | RT |
| Stall | Q | LT |
| Air: spin / flip / grabs | A D / W S / J K I L | — |
| Tube balance | A D | L-stick |
| Grab swimmer / help kid / jet ski / rescue rack | E | X |
| Whistle | F | Y |
| Camera / map / music / pause | C / M / N / Esc | — |
| Quality | G | — |

On touch screens there is a virtual stick and buttons. The F3 key toggles stats.

## Asset manifest
- **Code:** index.html, surf.css, game.js, ocean.js, scene.js, world.js, rig.js, sculpt.js, surfer.js, ai.js, duty.js, fx.js, sound.js, tex.js, merge.js.
- **Blender kit:** ../tools/blender/surfkit.py → ../js/chars3d/surfers.js (about 590 KB; 4 surfers × 11 parts, 3 boards, jet ski, bars, sled; about 38k triangles in all).
- **Shared repo modules:** ../vendor/three.module.min.js, ../js/kit3d/{score,input,ui,audio,fx3d}.js, ../fonts/fonts.css.
- **Textures:** all procedural canvases baked at load: water normals, foam lace, clouds, sand and sand normals, rock, grass, palm frond, wood, boards, umbrellas, towels, flags, vest and the tower sign.
- **Audio:** all WebAudio synthesis: surf roar bed, crashes, whistle, horn, gulls, cheers, rail hiss, jet-ski engine and water hiss, judges' tally, combo-chain sting and the groove music.
- **No image or audio files and no network calls.**
- **Save key:** `pxd_swellguard` holds options, career, the mid-shift snapshot and an awarded-run id list. Every storage access is in try/catch.

## Test report
All testing was done in headless Chromium (Playwright) with **SwiftShader** software WebGL, with requestAnimationFrame stubbed and frames stepped through `window.SWELL`. No real GPU, phone or touch hardware was tested. Every run below had 0 page errors and 0 non-local requests.

**Full shifts**
- EASY autopilot: reaches results, 15,970–17,165 points, 1–2 stars.
- HARD autopilot: reaches results, 15,159–22,117 points, 6–8 rescues.

**Failure and recovery paths**
- Time-out: `setClock` takes the run to "END OF SHIFT" and the results screen.
- Reputation 0: "RELIEVED OF DUTY" with 0 stars.
- Wipeout in deep water: the rider is back to paddling after about 1.5 s.
- Wipeout in the shore-break: the rider washes onto the sand on foot.
- Dropped victim: can be grabbed again.

**Saving and restarting**
- Save/resume: autosave every 3 s. A reload then RESUME restores clock, surf, duty, rescues and rep exactly.
- Replaying an old snapshot of an already-awarded run does not add career shifts, rescues or tokens a second time.
- Restart clears victims, events, tow and score.

**Settings and layout**
- G cycles quality 2→1→0. A hidden tab pauses.
- LOW quality renders and plays correctly.
- Layouts at 800×500 and 390×844 (menu, play with a heat card, results, pause) have no horizontal scroll.

**Render cost.** Measured with renderer.info, one frame mid-ride, world built at that quality:

| Quality | Draw calls (incl. shadows) | Triangles | Main-pass calls | Main-pass triangles |
|---|---|---|---|---|
| LOW | 36 | 185k | 36 | 185k |
| HIGH | 88 | 716k | 36 | 480k |

Before the crowd LOD fix, LOW was 530k triangles and HIGH was 1.10M.

## Round 47 test pass
Headless Chromium (SwiftShader), rAF stubbed, frames stepped through `window.SWELL`: 0 page errors, 0 console errors, 0 non-local requests. Autopilot shifts on EASY/NORMAL/HARD reach results (LOW quality switched on mid-run renders); a contest heat reaches results with judged rankings; `tube()` + scripted A/D holds the needle; a far rescue by jet ski delivers the swimmer; the rescue board swaps; resume snapshots still save. Screenshots checked: menu (960×540, 390×844), tube with balance meter, jet ski, judges' scorecard, contest results, trick book, close-ups of all four surfers, all three times of day.

## Known issues
**Implemented**
- Surfing, tricks, combos, barrels, airs and wipeouts.
- All three rescue types plus shark, sting and tumble victims.
- All 7 events with real mechanics.
- Difficulty scaling: wave size, rival skill, incident and event frequency, victim timers, shift length.
- Results screen, stars, POST SCORE, save/resume, LOW quality without reflections and with a coarser mesh.

**Partial**
- Resume restores the run's numbers and clock but not the live beach state. Swimmers and victims respawn fresh.
- The autopilot (attract and test mode) puts duty first. On HARD, incidents are nearly continuous, so it rarely surfs and its surf score can be 0. A no-incident run confirms it does catch and score waves.
- The lip ribbon can read as a pale translucent sheet when seen from inside the tube at some angles.
- Faint foam lace remains on the face behind broken sections.

**Round 47 notes**
- The surfers are stylised (smooth, slightly mannequin-like joints); hems are crisp but palette borders across the torso (yokes, logos) are per-vertex and soft.
- The jet ski does not wipe out and cannot be ridden by CPU surfers. Contest heats are not saved for resume (only shifts are).
- The autopilot still puts duty first, so its HARD-shift surf score is often 0.

**Planned**
- Rival name tags.
- Better underside shading on the lip.
- Restoring people and victims on resume.
- Testing on a real GPU and on mobile hardware.
