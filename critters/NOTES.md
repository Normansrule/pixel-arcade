# HARBOR PALS: notes

Registry id `harborpals`, folder `critters/`. Round 47 rebuilt it from a three-helper puzzle into a creature-collecting
adventure.

## Player promise

"I pick a partner pal, explore a seaside town and its routes, befriend new pals in the rustling grass, battle trainers,
watch my team evolve and win the Beacon Badge before the day is out."

## Loop

1. Walk the town and the three routes: DUNE PATH (west), MEADOW LANE (north) and CLIFF WALK (east, up to the lighthouse).
2. Tall grass rustles where a wild pal hides. Sometimes it peeks out or darts at you. Touching it starts a battle.
3. In a battle, choose FIGHT, BAG, PALS or RUN. Weaken a wild pal, then throw a **Shellcap** (the clam capsule) to befriend it.
4. CPU trainers spot you in a cone in front of them, shout "!" and walk over. Beat them for coins.
5. Heal for free at the Pal Centre. It is also where you swap pals with the Harbour Box. Buy Shellcaps and tonics at the Harbour Mart.
   More lie around the routes as glowing pickups.
6. Pals evolve at level 8. Challenge Keeper Isolde on the gym plaza by the lighthouse for the Beacon Badge, which ends the round as a win.

## Rules

- **Round clock:** EASY 12:00, NORMAL 9:00, HARD 7:00. One in-game day lasts 8 minutes, starting at 09:00, so every round passes
  through dusk and night. At night the lamps, windows and the lighthouse beam come on, and the encounter tables change.
- **Elements:** TIDE, EMBER, LEAF, SPARK, STONE, GALE and PLAIN (moves only). The full chart is in `data.js`. In short: TIDE beats
  EMBER and STONE, EMBER beats LEAF, LEAF beats TIDE and STONE, SPARK beats TIDE and GALE, STONE beats EMBER and GALE, GALE beats LEAF.
  Same-element moves get a ×1.25 bonus.
- **Status and stages:** a burn costs 1/12 of max HP each turn and cuts attack. A stun has a 30% chance each turn to stop the pal
  acting. Stat stages run from −3 to +3.
- **Catching:** the chance rises as HP falls and with a status. Evolved forms are harder to catch. The Shellcap wobbles 0 to 3 times.
- **Team:** 3 pals travel with you. Extra pals go to the Harbour Box. Experience goes in full to pals that battled and half to the rest.
- **Losing every pal:** you return to the Pal Centre fully healed and drop 30% of your coins. The clock keeps running.
- **CPU difficulty:** EASY picks moves mostly at random. NORMAL usually picks the strongest move. HARD always does, and trainers
  drink a tonic when low. Trainer and wild levels rise with difficulty.
- **Score:** badge 1500, trainers 150 each, wild wins 40, catches 120, species in your crew 60 each, evolutions 250,
  levels gained 25 each, and on a win 3 points per second left. The total is multiplied by ×1, ×1.3 or ×1.6 for difficulty.

## Files

- `game.js`: the overworld (movement, follower, camera, hiders, NPCs, pickups, doors, panels), evolution cutscenes, HUD,
  round end and the `window.HARBOR` test hook.
- `battle.js`: the Director (timed beats) and the Battle (turn order, damage, status, items, capture, XP, CPU moves, battle camera).
- `data.js`: elements, moves, species, items, route tables, trainers and the gym keeper.
- `world.js`: the height function, layout, buildings, piers, boats, lighthouse, trees, sea shader, sky and day-night cycle.
- `grass.js`: instanced tall grass with wind, player push, hider rustles and battle flattening.
- `rig.js`: builds the Blender pals, trainers and the Shellcap from `js/chars3d/pals.js`, and animates them procedurally.
- `fx.js`: particles and move effects. `sound.js`: synthesized audio. `tex.js`: procedural textures and the geometry kit.
- `tools/blender/palkit.py` writes `js/chars3d/pals.js`: twelve creatures, the trainer and the Shellcap.

## Rendering notes

- Battles are staged where they start. `stageFor` tries several headings and keeps the first one where raycasts from all three
  battle cameras reach both pals (`stageClear`), so a sign, house or tree never fills the frame.
- Additive glows are single-vertex `Points` (`glowDot` in fx.js), not Sprites. The GTAO pass in fx3d draws Sprites and Meshes
  into its normal buffer and would darken a square around each glow. It skips Points, and `noAO()` flags additive meshes the same way.

## Test hook

`HARBOR.start({diff})`, `step(dt)`, `render()`, `wait(s)`, `walk(x,z)`, `teleport(x,z)`, `encounter(sp,lvl)`, `trainer(i|'leader')`,
`cmd(action,arg)`, `autoBattle({catch,weak,noHeal})` (picks the most effective move, drinks tonics when low), `give(item,n)`, `addPal(sp,lvl)`, `levelUp(i,n)`, `setTime(hour)`, `setClock(s)`,
`finish(won)`, plus getters `state`, `run`, `battle`, `last`, `score`, `info`.

## Originality

Every creature, name, move, item and the Shellcap is original. Genre conventions (turn-based battles, element matchups,
a throwable capsule, evolution, gym badge) are shared with the creature-collecting genre. No species designs, names, symbols
or interface art are taken from any franchise.
