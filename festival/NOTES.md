# LANTERN STREET — notes

Full-3D costume-adventure RPG on one festival street at dusk. Three.js r160 from `../vendor/`, kit3d helpers from `../js/kit3d/`, cinematic/quality from `../js/fx3d.js`. Round 47 overhaul: Blender cast, four districts, seven neighbours, four costumes, treat economy, boss.

## Files
- `game.js` — state, save (`lanternstreet_save2`), interactions, costumes in the field, craft/shop panel, quests, packs, battle staging, results, `window.LANTERN` test hook.
- `battle.js` — pure battle rules (timing rings, multi-ring moves, status, foe AI, boss summon/phase 2, grades).
- `data.js` — difficulty, districts, lantern posts, packs, parts, costumes and moves, foes, porches, pumpkins, stashes, candies, shops, residents and favours.
- `world.js` — street, houses with interior-mapped windows, porches/fences/pumpkins/posts (instanced Blender props), paper lanterns, fireflies, per-district relight (`setLight`).
- `cast.js` — decodes `../js/chars3d/lantern.js` (built by `tools/blender/lanternkit.py`), palettes, rigs (kids + costumes, hero forms, adults, shadow creatures, Grand Snuffer), poses.
- `sound.js` — synthesized music (night / fight / boss / fest) and effects.

## Loop
Meet neighbours (Fern, Teodor, Juno, Bertram, Mira, Sol, Ivo) → find cardboard parts on the street or earn them from favours (letters, lost cat, warm loaf, clear the canal, chase Bellows) → build costumes at Teodor's bench (LIGHTHOUSE, TIN ROBOT, PAPER DRAGON, NIGHT OWL) → each costume has a field power (beam unties the gloom knot, robot shoves the crate, dragon lights pumpkins, owl night-sight reveals stashes) and a hero form with 4 moves → walk into a district's shadow pack for a timed turn battle → win to relight that district → untie the knot, beat the Grand Snuffer on the loft (weaker for every lit district) → ring the parade bell. Treats come from porches (knock), candies, stashes, pumpkins, favours and fights; spend them on dumplings/buns (battle heals) and Teodor's tape upgrades (+HP, +damage).

Difficulty: EASY 14:00 / NORMAL 11:00 / HARD 8:00 clock, foe HP/damage, timing windows, marker help. AUTO-TIMING lands GOOD and gives the hero 25% more HP. Score: lanterns, districts, costumes, favours, neighbours met, treats, boss, battle grades, time left, x difficulty.

## Controls
WASD/arrows/stick · E/Space act · 1-4 wear costume, C cycle · hold Q/F power · battle: 1-4 moves, 5/6 snacks, C swap form, ◀ ▶ target, Space/click/tap on each ring · Esc/P pause · G quality.

## Testing (round 47)
- `node tests/lanternstreet.test.mjs` — kit integrity, all rigs assemble, data consistency, battles winnable on every difficulty (timed and auto-timing; HARD+auto boss excluded as intentionally swingy), never-pressing loses the HARD boss.
- Headless Chromium via the hook: full NORMAL run (all 7 met, 12 parts, 4 costumes, 4 districts, 5 favours, 5 pumpkins, knot, boss, bell → 3 stars), natural walk-in encounter, save/continue, lose → step back, timeout results, quality switch; zero page/console errors, zero non-local requests; desktop 1280x720 and phone 390x800 layouts checked.

## Known issues
- HARD with auto-timing makes the boss a coin flip unless you swap forms and heal.
- `chars.js` (old primitive rigs) was removed; the old `play.js`/`walk.js` harnesses from the first slice are not in the repo.
