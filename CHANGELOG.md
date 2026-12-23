# Changelog

Release numbers follow the commit history on GitHub. Numbers that are missing from the list (v2, v6, v9, v11, v17, v18, v20, v21, v24) were working builds whose changes shipped in the next listed release.

## Unreleased (on branches `round45`, `round46`, `round47`, `round48`, `round49` and `round50`)

### Round 50, batch 9 (v178): three new full-3D games
- AXE HOUSE (`play/?g=axehouse`): an outdoor axe-throwing range in a pine clearing at dusk, under string lights. The axe spins at a steady rate, so your stance distance and throw power decide whether the blade bites after one turn or the handle slaps the board and the axe drops; you are told which. Steady the sway, hold to swing, let go in the spin zone. Bullseye 6, rings 4 to 1, and a called clutch shot on the last throw for 8 or nothing. Wood chips, a thunk or a clang, and a slow-motion close-up on every stick. Ten throws each versus CPU or a friend.
- HORSESHOES (`play/?g=horseshoes`): a back garden late on a summer afternoon, two sand pits twelve metres apart. Your grip sets how fast the shoe turns over and the arc you choose sets how long it flies, so together they decide whether it lands open and rings on; power sets the distance. Ringers 3, close shoes 1, ringers cancel. First to 15.
- BIRLING (`play/?g=birling`): log rolling on a mountain lake. Two rollers on one spinning cedar log: match its speed or tip, reverse hard or dig in to throw your rival, hop their dig-in. The log gets livelier as a bout goes on. Spectators cheer from the dock. Three falls lose.
- All three were played through whole matches on every CPU level by `tests/play.e2e.js`, which found and fixed a stance-distance bug in Axe House and a landing-point bug in Horseshoes before release.

### Round 50, batch 8 (v177): a full-3D cabinet shell, and STONE SKIPPER rebuilt in it
- New `play/` shell for full-3D cabinets: a physical sky that also lights the scene, reflective water, soft sun shadows, film-style post-processing and realistic skinned people; one menu (opponent, difficulty, clock), how-to card, pause, results screen, best scores, score posting and gamepad support shared by every game in it.
- STONE SKIPPER now lives there (`play/?g=stoneskipper`): a lake at golden hour with a pebble beach, reeds, a jetty, a conifer ridge and hazy mountains reflected in the water, and ducks you must not hit. Pick from three stones of different flatness, aim into the wind, stop the tilt and power needles; the skip physics rewards about 20 degrees of tilt and a low, fast throw, and a steep or slow stone digs in. The thrower winds up and releases with a side-arm throw; a chase camera follows the stone and its rings spread on the water. Versus CPU (three levels) or 2 players, five throws each.
- The flat canvas version is retired; the hub card points to the 3D game.
- New test `tests/play.e2e.js` plays whole matches on every CPU level and checks the scene renders.

### Round 50, batch 7 (v176): ten more new cabinets (new games 21 to 30)
- New pack `games/tidewater.js`, all with a round clock and a results screen:
  - LIFEGUARD: swimmers in trouble wave for help with a countdown ring; sprint the sand, swim against the rip currents and jellyfish, tow them in.
  - BARISTA: pull the shot, steam the milk, foam it; stop each pour in the green and serve the drink on the ticket before patience runs out.
  - CLOCKMAKER: set clocks to the tag ("11:30", "QUARTER TO SEVEN"); the hour hand is geared to the minute hand, and later clocks have Roman or blank faces.
  - FIREWATCH: spot smoke from the lookout and send the water bomber; the fire spreads tree to tree with the wind, which shifts.
  - CARRIER PIGEON: flap and glide over the city to each glowing tower window; seeds refill energy, hawks dive at you.
  - TRAPEZE: let go at the right moment, flip in the air and finish before the swinging catcher grabs you.
  - GEYSER HOP: climb a canyon on geysers that erupt in turn while the hot water rises below.
  - STONE SKIPPER (versus, three CPU levels): stop the angle and power needles; low and fast skips most, ducks get in the way. Five throws each.
  - TIMBER TOWER (versus, three CPU levels): pull a block out while fighting the wobble, stack it on top; topple the tower and you lose.
  - BEACHCOMBER: sweep a metal detector along the beach, follow the quickening beeps and dig before the tide covers the find.

### Round 50, batch 6 (v175): ten more new cabinets (new games 11 to 20) and a crash test for Night Drive
- New pack `games/crossroads.js`, all with a round clock and a results screen:
  - METRO LINES: lay three coloured lines between stations with limited track; trains shuttle riders to a station of the shape they want. Let a platform overflow and the game ends.
  - GLASSBLOWER: keep the pipe turning with alternating taps, blow, shape the piece and reheat it before it cracks; graded against the order.
  - CANAL LOCKS: boats wait above and below. Fill or drain the chamber; gates only open when the water is level.
  - LOOM: lift the warp threads, throw the shuttle and weave four patterned cloths row by row.
  - TETHERBALL (versus, three CPU levels): hit the ball as it passes and wind the rope all the way round your way.
  - ZIPLINE: let go, fly and grab the next cable through a sunset canyon; brake before the end stop.
  - CARTOGRAPHER: map an unknown island on parchment. Hills are slow but show more, rivers need the ford; flag landmarks and get back to the boat.
  - TELEGRAPH: tap words in Morse code on a brass key, printed onto paper tape.
  - AVALANCHE PATROL: snow builds on four slopes; set off controlled slides while no skier is below, before one lets go by itself.
  - ICEBREAKER: ram a channel through pack ice to each port; thick ice needs a run-up, the channel refreezes and fuel runs out.
- NIGHT DRIVE: the car's move is now checked in short slices against solids, so a very slow frame at top speed cannot skip a lamp post or tree. New test `node tests/drive-solid.e2e.js` drives into lamp posts, trees, highway pillars and buildings at 1.3x top speed: the car stops at every one.

### Round 50, batch 5 (v174): ten new cabinets (the first 10 of the 50)
- New pack `games/afterglow.js`, all with a round clock, a results screen and (for the versus ones) three CPU levels:
  - GRAVITY PUTT: nine holes of golf round planets. Every planet pulls the ball, a pink one pushes it away; a dotted line previews the first stretch of the shot. Birdies, eagles, holes in one.
  - SWITCHYARD: trains roll in faster and faster; flip three sets of points so each reaches the platform of its colour. Gold express trains score more, three wrong platforms close the depot.
  - MAGNET MINER: a crane magnet that you flip between north and south. Opposite charges cling, like charges fly away, and the spiked mines are attracted too.
  - LANTERN FERRY: a night river with a drifting current and floating logs. Stop gently at a dock to board passengers, land them at the dock with their lantern colour.
  - SEARCHLIGHT: a night heist. Sweeping searchlights and patrolling guards with torches; crates block their line of sight, guards hear you run nearby, so creep.
  - DOMINO CHAIN: lay dominoes and corner tiles from GO to the bell, then push. Each level is built from a real path, so it can always be solved.
  - RIVER ROWERS (versus): stroke as the oars reach the catch, keep your stamina, dodge the buoys; first over 1,000 metres.
  - KITE FIGHT (versus): fighter kites over a sunset city. Cross the other string while you are pulling harder and yours cuts it; first to three cuts.
  - HIGH WIRE: walk the wire between towers. The walker balances like a real inverted pendulum: wind gusts and pigeons landing on the pole tip you over.
  - SKYLINE CRANE: drop floors from a swinging hook onto a tower that sways more as it grows; perfect drops chain bonuses and fill it with residents.

### Round 50, batch 4 (v173): solid world in the flight games
- SKY LANCERS and VANTAGE: the ground, buildings, ships and the carrier are now solid. Each step the path a plane flew is checked in short slices, so even at full speed on a slow frame a jet can no longer pass through a hillside, a hangar, a radar, a bunker, a destroyer's hull or the carrier's island and mast. It crashes and explodes at the point of contact, right on the surface ("CRASHED INTO HANGAR", "HIT THE CARRIER ISLAND"). A banked jet skimming a ridge can catch a wingtip.
- Test: `node tests/flight-solid.e2e.js` (both games: mountain, hangar, ship and carrier island at 1.3x top speed with long frames; never inside, explodes within a few metres of the surface).

### Round 50, batch 3 (v172): SWITCHUP, a colour-and-number card game at a real table
- NEW GAME, SWITCHUP (`deck/`), Uno-style: a 108-card deck in four colours (crimson, amber, jade, cobalt). Match the colour or the number; BLOCK skips the next player, TURN reverses play, +2 makes them draw, PRISM picks the colour, PRISM +4 piles on four. A +4 can be challenged: caught bluffing, its player draws four; lose the challenge and you draw six.
- LAST CARD: down to one card, call it before anyone notices. Forget and a rival can catch you for two; catch a rival who forgot and they draw two.
- House rules you can switch on: stacking +2 on +2 and +4 on +4, 7 swaps hands and 0 passes every hand along, jump in with an identical card out of turn, draw until you can play.
- Up to three computer rivals at EASY, NORMAL or HARD. Hard players remember which colours you had to draw on, choose colours you lack, hold their +4 for the moment you are close, and challenge +4s they think are bluffs.
- The table is 3D: wool baize under a hanging lamp, a lacquered walnut rim, a real draw stack that shrinks, cards with printed faces, coated stock and gold-foil backs, dealt one at a time and played in arcs. A glowing ring shows the current colour and direction. Hands score what the others hold; first to 200 or 500, or the most points when the clock runs out. Results screen with full standings.
- Tests: `node tests/switchup.test.mjs` (1,800 simulated hands under every rule mix, challenges, catches, stacking, CPU strength) and `node tests/switchup.e2e.js` (deal, your moves, a full match, the clock).

### Round 50, batch 2 (v171): VANTAGE, a strike-fighter flight sim
- NEW GAME, VANTAGE (`jet/`): an F-16-style strike-fighter sim over the archipelago. Three new jets modelled in Blender: the KESTREL F-7 single-engine multirole fighter (chin intake, cropped delta, bubble canopy), the LANCET X-3 twin-engine air-superiority fighter (twin canted fins) and the WARDEN A-9 armoured ground-attack jet (straight wing, rear engine pods, nose cannon). Moving ailerons, tailerons and rudders, landing gear, nine hardpoints each.
- HANGAR: pick a jet, then load each pylon pair yourself or take a preset (air sweep, SEAD, anti-ship, close support and more). Heat-seeking and radar missiles, ground-attack and sea-skimming anti-ship missiles, laser-guided and free-fall bombs, rocket pods, drop tanks and a jammer pod, each a 3D store on the wing. Weight and drag slow the jet and cut its turn rate; the panel shows kilograms, fuel and thrust left.
- FLYING: each weapon has its own lock rules (radar missiles refuse to fire without a lock), a CCIP bomb pipper and rocket pipper, fuel that the afterburner drinks, drop tanks that fall away when dry, flameout when empty. Mouse aim or a sim stick.
- VIEWS: chase camera, a full cockpit (glare shield, two live displays with radar picture and stores page, keypad, stick and throttle that move with you, a green fighter head-up display with pitch ladder, flight path marker, heading tape, Mach, G, angle of attack) and a flyby camera. V cycles them.
- EIGHT MISSIONS with different objectives: a gate course and bombing range, a bomber raid on the carrier, knocking out an island's radars and missile sites, a moving armoured convoy, a destroyer group steaming for the carrier, escorting transports to port, a low-level strike under the radar floor (climb and the valley wakes up), and an ace duel at dusk. Plus a free-for-all dogfight. Time limit and results screen on every one.
- Test: `node tests/jet.e2e.js` (37 checks: every mission, every jet and preset, every store type released, radar lock, fuel and tanks, all three views, win and lose).

### Round 50, batch 1 (v170): a real coin drops into a real cabinet, solid asteroids in Voidwing
- LOADING SCREEN: the flat cartoon coin is gone. A brass arcade token, modelled and rendered in Blender (reeded edge, raised rim, struck PIXEL ARCADE / GOOD FOR ONE PLAY lettering, a pixel joystick in the field, worn metal), flies in out of focus from in front of the camera, spins, turns edge-on and drops into the coin slot of an upright cabinet. The cabinet is a full Blender render seen flat-on like a 2D machine: laminated sides with orange T-molding, a backlit marquee, a CRT bezel, a two-player control panel and a brushed-steel coin door with lit "1 PLAY" buttons. The lamp flashes, the screen powers on with CREDIT 1, the camera pulls back to the whole machine while the loading bar runs on its screen, and then dives into the screen as the arcade appears. Any key or click still skips it; calm mode shows the machine without the flight.
- VOIDWING: asteroids and capital-ship hulls are now solid. Flying into a rock at speed crashes and explodes the ship right at its surface ("CRASHED INTO ASTEROID"); the collision follows each rock's real lumpy shape instead of a smaller sphere, and the ship's path is checked every step so it can never pass through, even on boost. A slow glancing touch still just scrapes and pushes you off. CPU pilots steer around each rock's full size.

### Round 49, batch 8 (v169): rounder arena crowds, fresh hub pictures, survey of every 3D world
- COURT KINGS: the arena and street crowds are no longer stacks of boxes. Each fan now has a tapered torso with sloped shoulders, a round head on a neck and round arms, and the standing street crowd has two legs. They still cheer, jump and wave in their own shirt, skin and hair colours.
- STRIKER 11: supporters get round heads and round, slightly angled arms in place of the boxy ones.
- New hub card pictures for eight worlds that changed this round: Court Kings, Striker 11, Breach Point, Exfil, Fort Breach, Halcyon Heist, Silent Contract and Dustwater. They now show the realistic people and current lighting.
- A screenshot survey of all 57 3D worlds found no broken or blank worlds.

### Round 49, batch 7 (v168): realistic players in Court Kings and Striker 11, links grass
- A screenshot survey across 35 3D worlds and all 544 2D game pictures picked the weakest-looking spots. The two sports games still had blocky stick-limbed players.
- COURT KINGS: all ten players, both benches and the referees are now realistic skinned people in team tank tops, long shorts and sneakers, each with their own skin tone and hair. Dribbles, jump shots, dunks and the ball in hand follow each person's own arm length.
- STRIKER 11: all 22 players, keepers and referees are now realistic people in club shirts, shorts and socks, with goalkeeper gloves and long sleeves, and a soft contact shadow under each player.
- FAIRWAY LEGENDS: the rough's grass clumps are redrawn as tapered blades that fan out from a tight base, with gaps between them, so they no longer read as solid blocks.

### Round 49, batch 6 (v167): realistic people in Dropzone and Longbow Keep
- DROPZONE: all 39 rival operators are now realistic skinned people (women and men, six skin tones) in their squad's kit colours, with plate carriers, pouches, radios, helmets, caps or beanies, gloves and knee pads. Weapons, aiming and hit boxes follow each person's own arm length and height.
- LONGBOW KEEP: knights and archers are now realistic people in team tabards over grey mail, with leather gloves, belts and boots. Each keeps their own helmet, and bows, swords, shields and fire pots now sit in the person's hands. The old block bodies are gone.
- Soldiers in Frontline Ops and Dropzone no longer wear floating face masks, and fewer wear glasses.
- NIGHT MAIL: the BAG EMPTY message no longer stacks up when you press drop repeatedly.

### Round 49, batch 5 (v166): the Grand Tour, a secret game, and realistic soldiers
- GRAND TOUR: a light campaign in the arcade passport. Finish one round in each of the ten regions (sports, classics, versus, retro 3D, board, puzzle, action, cards, sim and party). The passport card shows the tour as ten dots, and the passport book lists each leg with a TRY button that opens a game you have not stamped yet.
- NIGHT MAIL, the secret game, unlocks when the tour is done. Fly a mail biplane through the night over all ten regions, each with its own skyline. Drop parcels on houses with their flag up, grab loose letters, refill the bag at post offices, and dodge storms and geese. It has 150 seconds, three lives, combo scoring and a results screen. It stays out of the game list until it is earned, and the passport (or #nightmail) opens it after that.
- FRONTLINE OPS and IRON VANGUARD soldiers are now realistic skinned people, with faces, hair, women and men, six skin tones, and uniforms with plate carriers, pouches, radios, helmets, gloves and knee pads. The guest in Frontline Ops wears a civilian shirt and trousers. Weapons, aiming and hit boxes follow each person's own arm length and height.
- Boots on every realistic person are now one smooth shell with a dark sole, so toes no longer show through.

### Round 49, batch 4 (v165): Crate Workshop puzzle editor and the arcade passport
- CRATE WORKSHOP (workshop/, also a card in Your arcade): draw your own Crate Pusher rooms up to 14 by 10 with walls, floor, bays, crates and the worker; drag to paint, right click to erase, undo and redo, and one press to wrap a room in walls.
- A room check lists what is missing (worker, crates matching bays, walls closed all round), and a built-in solver proves the room can be beaten, with the fewest pushes where it can search that far. WATCH SOLUTION plays the solver's answer step by step, and TEST lets you play the room right on the page.
- Share codes: every room becomes a short code such as CRATE-754J-94J0-0091-SG4G-0029-4J9Y. The letters avoid look-alikes, case and spaces do not matter, and a check letter catches typos. Links carry the room name and maker. Rooms can be saved on the device, and the eight factory rooms can be remixed.
- PLAY IT IN THE ARCADE runs a workshop room as a real Crate Pusher round with the round clock, results screen and its own best score. Crate Pusher now handles bigger rooms by shrinking its tiles.
- ARCADE PASSPORT: a stamp for every game you finish a round of, in ten regions (one per category, each with its own ink and place name), a visa at a quarter of a region, a gold seal for all of it, and ranks from Day tripper to Legend of the arcade. Each stamp has its own shape, tilt and date; empty slots open the game. Games played before the passport existed get an EARLY stamp. The data travels in the save backup.
- New files workshop/ (core.js has no page code, so tests/workshop.test.mjs runs it in Node), js/passport.js, js/workshoproom.js and tests/workshop.e2e.js.

### Round 49, batch 3 (v164): realistic people in Breach Point, Exfil, Siege and Halcyon Heist
- BREACH POINT, EXFIL, SIEGE and HALCYON HEIST now use the realistic skinned people (the MakeHuman-based body from Round 48) instead of the old segmented figures: proper faces, eyes and hair, cloth with crisp hems, and men and women of different builds.
- Tactical gear is modelled on top: plate carriers with front and back plates, shoulder straps and side panels, magazine pouches, radios, knee pads, helmets with rails and night-vision mounts, caps, beanies, face masks and visors. Heist keeps the crew's hand-made masks, now fitted to the new faces, plus suits with ties, guard and police badges, and glasses.
- Hands land exactly on every weapon's grips: the body's limbs are aligned to the rigs' inverse kinematics (new align option in js/human3d.js), and each rig uses the body's real arm lengths.
- Hit boxes and AI aim points scale with each body's height, so shorter characters are hit where they are drawn.
- Smoother skin on every realistic person in the arcade (Dustwater, Long Shot, Silent Contract and Wild Quest too): the baked shadowing is averaged over neighbouring points, which removes the dark streaks on necks and chests.
- Halcyon Heist bank crowds use the lighter body so a full bank stays fast. New shared module js/kit3d/humanop.js. New Breach Point card picture.

### Round 49, batch 2 (v163): shareable ghost replays
- SHARE GHOST in Critter Kart, Kart Grand Prix and Runline: after a Time Trial, the results screen has a SHARE GHOST button that copies a link (or opens the phone share sheet). The whole run travels inside the link: frames are rounded to centimetres, stored as small changes from frame to frame and compressed, so a 3-lap kart ghost is about 3 KB of text. Nothing is uploaded.
- Opening a ghost link starts a Time Trial on the same track and engine class against your friend's ghost, labelled with their arcade name (HUD, ghost tag and a banner). Beating it shows on the results; a friend's ghost never replaces your own saved best.
- New shared module js/kit3d/ghostshare.js and test tests/ghostshare.e2e.js (share, open in a fresh browser, frames match to the centimetre, for all three games).

### Round 49, batch 1 (v162): photo mode, accessibility pack, QR save backup, rumble and the prize counter
- PHOTO MODE in all 60 3D worlds: press F4 or the camera button. The world freezes (game clock, timers and sound stop, so no time passes), the HUD hides and a free camera takes over: WASD or arrows to fly, drag to look, wheel or pinch to zoom, Q and E for height, Shift for speed. Eight filters (Natural, Vivid, Golden, Cool, Noir, Vintage, Dream, Neon), exposure, zoom, tilt, vignette, letterbox, a rule-of-thirds grid and an arcade stamp. Pads work too (sticks fly and look, A shoots, B exits, bumpers change filter). Pictures save as full-resolution JPEGs to a new PHOTO ALBUM on the front page (kept on the device, up to 60), with download and delete.
- ACCESSIBILITY (new button in the top bar and a footer link): colour help for red-green and blue-yellow colour blindness (daltonize filters on every game canvas, 2D and 3D), greyscale high contrast and stronger colours; calm mode (less shake, softer glow, no film grain, lens streaks or page animations); bigger text on the arcade pages and 3D world screens; and key changes that work in every game (press J to act as Space, and so on).
- CONTROLLER RUMBLE in every game: pads shake on hits, crashes, explosions and wins, felt from the game's own bass thumps and from screen shake, with Off, Normal and Strong, and an optional phone buzz on touch screens.
- SAVE BACKUP AS QR CODES: the save is compressed into a few QR codes that cycle on screen. Scan them with another device's camera app (each code opens the arcade and keeps its part) or with the new in-arcade scanner; once all parts are in, it restores. Very large items like built worlds stay in the file backup.
- PRIZE COUNTER: spend tokens on seven cabinet frames for the game screen (woodgrain, carbon, chrome, candy stripe, neon tube, gold leaf), seven cartridge finishes for the whole shelf (arctic, jet, atomic purple, glow in the dark, rainbow, gold) and six accent themes for the arcade. Spending never lowers your level.
- CRITTER KART: a new end-to-end test plays a full two-player split-screen Grand Prix (all four races, standings and podium) and a one-player cup's second race; both pass.
- New tests: tests/kart.e2e.js, tests/photo.e2e.js, tests/access.e2e.js, tests/prizes.e2e.js.

### Round 48, batch 6 (v161): realistic people in Long Shot, Silent Contract and Wild Quest
- LONG SHOT: every guest, guard, worker and target in all six missions is now a realistic skinned person. Suits, uniforms and coats are drawn as jackets with an open V over the shirt (light jackets get a dark shirt so the lapels read), trousers that match a jacket are shaded darker, dresses and coats have skirts, and hats, glasses, ties, scarves, medals, epaulettes, buns and ponytails sit on each person's own head and chest. Briefcases, drinks, phones, clipboards, skis and poles are held in the hand. Targets are drawn at full detail; crowds use the light version. Hit zones, the ragdoll and seated drivers were refitted to the new bodies, and shots land and knock people down exactly as before.
- SILENT CONTRACT: the gala's guests, staff, security, chefs, grounds crew, both targets and you are now realistic people in tuxedos with bow ties, pocket squares and tails, floor-length gowns with necklaces, waiter jackets, chef whites with toques, security with caps and earpieces, and underwear when stripped. Disguises swap the whole outfit, instinct vision draws the x-ray silhouettes from the new bodies, and each person keeps the game's indoor and outdoor lighting. The dancing crowds, sunbathers and yacht crowd are baked from the same bodies. The old body kit file (680 KB) is gone.
- WILD QUEST: the hero is now a realistic person in a teal tunic with a flared skirt, dark sleeves, gloves, belt, boots, scarf and the leather pauldron, still wearing the cloak and carrying the sword, shield and bow. The rig's limb lengths were refitted so strides, climbing, gliding and the feet on the ground all line up.
- `js/human3d.js`: new jacket layer (sleeved, open V, hem below the waist), `shade()` hook so a game can add its own lighting to the skin, hair and eyes, hips that follow a rig's bob, crouch or ragdoll, `bakeHuman()` for posed static crowds, and freeing of hair and eye meshes on dispose.

### Round 48, batch 5 (v160): realistic people, starting with DUSTWATER
- NEW HUMAN KIT: `tools/blender/humankit.py` builds realistic skinned people from the MakeHuman base mesh, morph targets and game-rig skin weights shipped in the MPFB2 project (released under CC0 1.0, so they can ship with the arcade; none of MPFB2's program code is used). Two adult bodies (a man and a woman), a 19-bone skeleton named like the arcade's own rigs, arms lowered to hang at the sides, ambient occlusion baked in Blender, and a full-detail and a light version for crowds (`js/chars3d/human.js`).
- `js/human3d.js` dresses them in the browser: shirts, waistcoats, trousers, boots, gloves and belts are drawn with crisp hem lines (computed per pixel from distances to each hem), puffed off the skin and smoothed so cloth hides the anatomy underneath. Short hair is grown from the scalp with a soft hairline around the brow and ears; eyes have glossy irises and lashes; lips and brows are tinted. Any segment rig can drive one (`link` + `sync`).
- DUSTWATER: every rider, outlaw and townsperson is now one of these people, still wearing the sculpted hats, bandana masks, moustaches, dusters, ponchos, skirts and gunbelts. Gun hands, holsters and aiming line up with the new bodies. New `tests/humans.test.mjs` (in CI). Desktop app 1.8.1.

### Round 48, batch 4 (v159): KINDLEWILD, a creature-collecting survival world
- KINDLEWILD ([`kindle/`](kindle/)): a new 3D open world, the arcade's 59th. Wash up on a 300 metre volcanic island with six biomes (meadow, forest, highland, beach, ash fields and the smoking crater), punch trees and rocks for wood, stone, fibre and ore, then craft axes, picks, a spear, healing salve and Bond Stones.
- 16 original Kindlings across six elements (ember, tide, leaf, stone, frost, storm) with element matchups, tempers (shy ones flee, calm ones fight back, fierce ones charge), levels and a Kindledex. Weaken one and throw a Bond Stone: it wobbles, then joins your party of four or breaks free. Your partner follows, fights with melee and an element skill, and helps chop and mine.
- BASE BUILDING: ten buildings (campfire, workbench, Kindling den, lumber yard, quarry, garden, bed, wall, floor, torch) on a snapping placement grid. Send Kindlings home and they work by their skill: chopping, mining, farming, cooking roasts and guarding.
- SURVIVAL: hunger, stamina and health; a full day and night cycle with stars and moon; shadowy Gloomlings roam at night and avoid firelight; sleep in a bed to skip to dawn. Collapse and you wake at camp with half your gear.
- Three alpha Kindlings guard the forest, highland and ash fields, and the legendary Ashdrake waits in the glowing crater: win its trust to finish the run. Ten goals, three difficulties, scores and tokens on the results screen.
- Graphics: smooth instanced trees with wind sway and see-through dithering near the camera, 26,000 grass blades, a depth-shaded sea with surf and foam, lava cracks and drifting smoke in the crater, real-time shadows and firelight. Works offline. New tests `tests/kindlewild.test.mjs` (data and island shape, run in CI) and `tests/kindlewild.e2e.js` (a full scripted playthrough). Desktop app 1.8.0.

### Round 48, batch 3 (v158): Pet Brawl's pets, rebuilt cute and lifelike
- PET BRAWL: all 66 pets and their summons are rebuilt in Blender (`tools/blender/petkit.py` -> `js/chars3d/pets.js`). Four-legged pets now have a real body shape (chest, waist, haunches, shoulders and thighs), longer legs that taper through the knee to padded paws with toes, hind legs that bend at the hock, fuller cheeks, proper muzzles with whisker pads and a chin, a little mouth, and whiskers on cats, foxes, wolves and other whiskered pets. Foxes and wolves have long snouts.
- Soft fur: furry pets are drawn with stacked fur shells (`pets/rig.js`), with a fur length set per species (long wool on the yak, sheep and mammoth, short coats on the cow and otter, none on scaly or bare-skinned pets). Far away the coat turns into an even fuzz instead of sparkling. Birds get soft down; the bee is fuzzy.
- Eyes have species colours (green for the kitten, amber for the fox, lion and owls, violet for the unicorn) with iris fibres, a big pupil and two catchlights. Noses are glossy.
- Birds, bugs, reptiles, sea pets and the rest have 2.2 times the detail, smooth wings and fins, and chunkier jointed bug legs; shading is smoothed so no facets show. Pets stand a little larger on the table. New cover card. `tests/pets.test.mjs` checks the fur data. Desktop app 1.7.9.

### Round 48, batch 2 (v157): medals, a Daily Challenge and save backups
- TROPHY CABINET: every one of the 602 games now awards a bronze, silver or gold medal. Score games use bronze for finishing a round and silver and gold targets set by measuring each game's own bot (`tools/medalpar.js` -> `js/medalpar.js`, 384 games); versus games give silver for beating the Normal CPU and gold for Hard; 3D worlds give bronze for a round, silver after three rounds and gold after three new personal bests. A "GOLD MEDAL!" banner shows on the results screen. The hub shows medal counts, a completion bar and a shelf of your latest trophies; the trophy room lists every game with its medal and targets, filtered by category.
- DAILY CHALLENGE: one solo game a day, the same for every player, with its random numbers seeded from the date so everyone gets the same layout. Best score of the day, gold target, day streak, a countdown to the next challenge and a leaderboard of today's posted scores (separate from normal play).
- SAVE BACKUP: save every score, medal, token, unlock and setting to one small file and load it on another browser, phone or the desktop app. Imports are checked: only the arcade's own keys are restored.
- New `tests/trophies.e2e.js` (medal rules, daily seeding, backup round trip, hub render). Desktop app 1.7.8.

### Round 48, batch 1 (v156): offline everywhere, and the Paper Edition
- PAPER EDITION ([`paper/`](paper/)): a printable 128-page book that keeps the arcade playable with no computer. 56 pencil puzzles made from the arcade's puzzle cabinets (Sudoku, Nonogram, Bridges, Math Grid, Skyscrapers, Light Up, Queens, Binary Grid, Mine Field, Code Breaker, Word Guess, Word Search, square and round mazes, brain warm-ups, colour-by-number pixel art), each generated from a fixed seed and checked by a solver to have exactly one answer; paper duels (Dots and Boxes, Tic Tac Toe and Ultimate, Four in a Row, Gomoku, Hex, Sea Battle, Hangman, Grid Racer, Nim, Yacht and Pig score pads); cut-out boards and pieces (chess and checkers, Morris, Fox and Geese, Hnefatafl, Go, Snakes and Ladders, Ludo, Backgammon, Mancala, a double-six domino set, dice nets and a 54-card deck); a catalogue of all 602 games with tick boxes; an answer key. PDFs for A4 and US Letter. Rebuild with `node tools/paper/build.js && node tools/paper/pdf.js`.
- Offline: 3D worlds opened offline now load themselves instead of falling back to the hub (folder URLs such as `kart/` map to the cached `kart/index.html`, and files requested with a `?v=` cache-buster match the cached copy). The docs site's two images are now cached too. New `tests/offline.e2e.js` saves everything, cuts the network and opens the hub, canvas games, the docs, the Paper Edition and every 3D world: all pass.
- Hub: the Play anywhere section has two new cards, "Save every game offline" (with live progress) and the Paper Edition. Footer link to the Paper Edition. Desktop app 1.7.7.

### Round 47, batch 7 (v155): lanterns, voxel beasts, ships and a showcase
- LANTERN STREET: a cosy dusk overhaul with Blender-built kids, costumes, neighbours and shadow creatures (`tools/blender/lanternkit.py` -> `js/chars3d/lantern.js`). Seven neighbours and five favours, twelve cardboard parts for four costumes with hero forms and field powers, timed multi-ring battles, a treat economy, four districts that relight in a wave, and the Grand Snuffer on the loft roof. New `tests/lanternstreet.test.mjs`.
- BLOCK BEASTS: rebuilt in chunky voxel style (`beastblockkit.py` -> `blockbeasts.js`) with evolutions, 20 new moves and type immunities, better cubes and potions, gym puzzles, rival Wren, the town of Brambleford and Champion Astra in the Crown Arena. New `tests/blockbeasts.test.mjs`.
- SKY LANCERS: carrier CV-07 is now a detailed flagship with an angled deck, catapults, arresting wires, deck crew and a radar-topped island, escorted by new destroyers and patrol boats with proper wakes (`shipkit.py` -> `ships.js`).
- Hub: a "Rebuilt this round" rail shows the worlds rebuilt this round in their new cover art, with depth tilt, dragging, paging and arrow keys. The 3D worlds wall has its genre filters back (a stray comment had hidden them) plus a Rebuilt filter, and the library has a Rebuilt shelf. Summit Rush's version flag corrected.
- Breach Point card re-rendered with the operators in their true colours. Desktop app 1.7.6.

### Round 47, batch 6 (v154): five shooters and a freerunner, with Blender casts
- EXFIL: raider operators and scavengers built in Blender (`tools/blender/raidkit.py` -> `js/chars3d/raiders.js`). Rival raider crews loot the map and extract before you; night raids with night vision and storm raids with rain and lightning; a timed train extract and a culvert opened by a breaker switch; heavy bleeding that needs a tourniquet; gear insurance; five new quests. New `tests/exfil.test.mjs`.
- STARWARDEN: sculpted guardians in three classes, alien factions and six exotic weapons (`wardenkit.py` -> `wardens.js`). Class abilities, three ammo types with ammo racks and life fonts on every map, the Rift Surge public event with a heroic tier, and a boss that calls an Umbral Tide. New `tests/starwarden.test.mjs`.
- STARFALL VANGUARD: armoured soldiers, marines, five alien types and new vehicles (`vanguardkit.py` -> `vanguard.js`) under a vast ring in the sky. Squad orders, three grenade types, shield guards, blademasters, enemy skiffs, a lift defence, a three-phase boss and a timed escape, with ammo crates and med packs. New `tests/starfall.test.mjs`.
- FORTRESS BREACH: ten Blender-built specialists with their gadgets on show (`siegekit.py` -> `siegers.js`), including TALON's hydraulic ram and WARDEN's watch pods. New HOSTAGE mode, furnished rooms, and breaches that leave splinters, hanging dust and light pouring through the holes. New `tests/fortbreach.test.mjs`.
- RUNLINE: play Mira (`runnerkit.py` -> `runners.js`) with swing bars and zip-lines, a new sunset district of glass towers (16 courses), Time Trial against your ghost, a Chase mode with security guards, three stars per course, a third-person camera and a replay. New `tests/runline.test.mjs`.
- BREACH POINT: characters no longer render too dark (palette colours were converted to linear twice).
- Cards re-rendered for all five; how-text updated for Runline and Fortress Breach. Desktop app 1.7.5.

### Round 47, batch 5 (v153): strategy, skies, pets and snow, with Blender casts
- AEONFALL: six new champions join the Vale and all 16 are re-sculpted in Blender (`tools/blender/champkit.py` -> `js/chars3d/champs.js`) with keyframed run, attack and ability clips (`moba/rig.js`). Crimson Flasks in the shop (key 1), healing flasks and herbs in the river and jungle, a lusher map. New `tests/moba.test.mjs`.
- SKY LANCERS: six hand-built aircraft (`planekit.py` -> `planes.js`) with moving flaps, gear and pilots; clouds you fly through, an energy flight model with stalls and spins, bail-outs. Land on the carrier, Haven Field or the sea to rearm; parachuted ammo and repair crates; new LIFELINE rescue and BIG FRIENDS escort missions, enemy aces and wingman orders.
- SHARDWAR: three original factions (Compact colonists, Lattice crystal psionics, Blight swarm) with new units and buildings (`rtskit.py` -> `rts.js`); shields, spreading creep, stim, blink and burrow, heal stations, and a CPU that plays each faction differently. New `tests/shardwar.test.mjs`.
- PET BRAWL: 66 new pets plus tokens and foods (`petkit.py` -> `pets.js`) that bounce, lunge, cast and level up (`pets/rig.js`) on a lantern-lit picnic table. Win-streak gold, a refund on losses and a crowned boss team every fifth turn. New `tests/pets.test.mjs`.
- SUMMIT RUSH: a snowboard career of eight events with four new riders (`summitkit.py` -> `summit.js`) posed with leg and arm IK; ollies, spins, flips, six grabs, rails and boxes, combos feeding a boost meter, shortcut gullies, cornices, checkpoints, a chairlift, storm and avalanche events and twelve hidden crystals.
- Cards re-rendered for all five; registry how-text updated for Sky Lancers, Shardwar and Summit Rush. Desktop app 1.7.4.

### Round 47, batch 4 (v152): five shooters and a creature adventure, with Blender casts

- Nova Arena: new armoured soldiers and two alien species built in Blender (tools/blender/novakit.py), shields that recharge over your health, sticky shards and ion bolts with trails, Capture the Flag and drivable Skiff buggies with twin guns. A new ring-world map, Halcyon Arc, adds man cannons, med packs and power weapons on timers, and CPU players fight in fireteams that get sharper with difficulty.
- Frontline Ops: a new dawn battleground, Ashfall, a shelled town with smoke columns, burning wrecks and tracer fire on the skyline. Six new guns built in Blender (tools/blender/gunkit.py) with optics, suppressors and grips get full reloads with the mag pulled and the bolt worked. Cover can be shot apart, and ammo crates, med kits, dropped guns (hold E to swap) and a new sentry gun killstreak keep every match moving. Enemy squads grow with difficulty, and the loadout screen shows each gun's recoil pattern.
- Breach Point: new operators for both sides built in Blender (tools/blender/opkit.py), with breach charges and defuse kits you can see, and a new sunlit harbour map, Porto Vela. CPU teams vary their attacks and retake sites with utility, attackers throw molotovs and defenders incendiaries, rifles and pistols have tighter first shots, bullets through walls throw sparks, and every map has ammo crates, med packs and bandages that CPU operators also use.
- Harbor Pals is reborn as a creature adventure: befriend 12 original pals built in Blender (tools/blender/palkit.py) hiding in rustling tall grass with a thrown Shellcap. Battle trainers by day and night with type matchups, burns and stuns, evolve your team of three, swap pals at the Pal Centre, and take the Beacon Badge from Keeper Isolde before the clock runs out. The harbour town has a lighthouse, boats, lit windows at night and three routes.
- Strike Zone: six new blocky fighters built in Blender (tools/blender/blockkit.py; pick one on the title screen) who slide, bunny-hop and break into blocks when they fall, a sunny new map, Prism, and brighter maps with bevelled edges. Land holding crouch to slide-hop, try the new Rocketeer class, earn radar, overdrive and sky strike killstreaks, and grab ammo and med pickups; elite bots slide-hop too.
- New posters for all five worlds.


### Round 47, batch 3 (v151): Blender mechs, heroes, drivers, crew and a quest cast

- Wild Quest: a new adventurer built in Blender (tools/blender/questkit.py), Thornhide brutes and archers, bog slimes that split in two and a Stone Sentinel with glowing runes. Weapons now wear out and shatter, so grab spares from camps, chests and fallen brutes and switch between three with X. Slime jelly and brute horns brew elixirs (one stops you slipping on rain-wet rock), supply caches restock arrows, hearts and food, and butterflies drift over the meadows. Close-up stone no longer looks blocky.
- Hardfall: three new walking war machines built in Blender (tools/blender/mechkit.py): Vesper, Bulwark and Monolith (pick one in the menu) drop from orbit, kneel to let you in and stomp with real weight, each with its own core ability. Rodeo enemy frames and rip out their batteries, ride ziplines across the new smog-choked Foundry Ridge, and level tanks and walls; ammo and med supplies keep you in the fight.
- Storm Royale: six new heroes built in Blender (tools/blender/royalekit.py), from a space ranger to a strawberry mascot, each with a glider, backpack, six dances and a face that reacts to the fight (pick one in the menu). Cartoon ink outlines, brighter colours and branching lightning along the storm wall. Supply drops float down under balloons with top-tier loot, med packs and ammo crates are scattered across the island, and bots on harder settings build to win fights.
- Kart Grand Prix: eight new drivers built in Blender (tools/blender/gpkit.py) plus a hover bike and a dune buggy. The new Nova Cup races through Neon Skyway and Ember Castle with anti-gravity sections where bumping a rival gives a spin boost, plus Candy Canyon and the underwater dips of Sunken Reef. A 200cc class for daredevils, and items now depend on how far behind the leader you are. Fixed karts on steep banks being treated as fallen and the camera sinking into banked walls; the standings list no longer covers the speedometer in small windows.
- Orbit Lab: a crew built in Blender (tools/blender/spacekit.py): Vega, Juno and Oskar Lund ride along on a corner camera, react to your flying, go out on spacewalks (V) and wave from the raft after splashdown. Pick contracts from a new board (hops, splashdowns, orbits, spacewalks, a Lune flyby and landing), read whether you have enough delta-v on each maneuver node, and launch from a real gantry with steam, floodlights and a flame trench. In orbit the camera now shows your ship over the planet. Cadet, Pilot and Ace assist levels replace the physics option.
- New posters for all five worlds.


### Round 47, batch 2 (v150): five more worlds rebuilt, Blender riders, horses, surfers and gala guests

- Dustwater: new riders in eight outfits and horses built in Blender (tools/blender/westkit.py) that really walk, trot, canter and gallop. Outlaws now ride in, dismount and take cover, and gang leaders bolt on horseback, so run them down and rope them out of the saddle. Walk into the lamp-lit saloon, pick up tonics that refill Dead Eye and stamina, dodge dust devils, and watch the stars come out over the mesas as the clock runs down.
- Silent Contract: the job moves to a cliffside gala with fireworks over the bay, a glowing pool and spa, chandeliers over reflective marble, a packed dance floor and all-new guests, staff and guards built in Blender (tools/blender/agentkit.py); a disguise now changes your whole outfit. Each target has three ways to die, including a rigged fireworks rack, a live spa and a poisoned cocktail. Rooms stay on alert after trouble, crowds help you blend in, supply crates are hidden around the villa, and a clean run earns Perfect Shadow. Fixed the boathouse being unreachable and the fireworks finale not starting.
- Sideways: a new night street course, Neon Quay, under an expressway where the neon signs mirror in the wet tarmac; any track can now be driven wet, with spray and less grip. Tandem battles are now two runs: chase the CPU pro, then lead it with the CPU on your bumper. Judges pay extra for holding the line and grade every run on angle, speed and line. The garage adds paint finishes, caliper colours and a power map slider.
- Dropzone: clear mornings, golden dusks or rolling storms with rain and lightning (pick the conditions in the menu) over a port city with wind-blown grass, boulders, leafy parks and furnished homes, offices and shops. You face 13 CPU squads that drop and fight as teams, wearing new Blender-built plate carriers and backpacks (tools/blender/gearkit.py) under ram-air parachutes. Ammo crates and med packs are scattered around the city and spent casings fly from your gun. Fixed the menu's fade sometimes staying over the whole match.
- Swell Guard: new surfers, shaped boards and a rescue jet ski built in Blender (tools/blender/surfkit.py), barrels that curl and spit, and a choice of sunrise, golden hour or sunset light. Hold your balance in the tube, link tricks into combo chains, keep a trick book, and paddle out for judged contest heats against three rivals. On shift, run far-out rescues on the jet ski or grab the rescue board from the rack.
- Nightfall: armoured brutes now wear a dented helmet and padded vest shaped to their new bodies (the helmet flies off with the head), and the gravedigger boss's coat and hat fit too.
- New posters for Critter Kart, Nightfall, Dustwater and Silent Contract.


### Round 47, batch 1 (v149): six worlds rebuilt, four new Blender casts, a featured band

- Hollow Manor: something new walks the halls, a hunched, veiled Mourner built in Blender (tools/blender/horrorkit.py) that follows sound, checks wardrobes and drags one leg. Go down into the family crypt behind a locked gate and light the memorial candles in the right order (the dates change every run) to open the sarcophagus. Throw bottles to lure it away, bandage your wounds, hide in a coffin and peek out of hiding; a noise meter shows how loud you are. Rain streaks the windows, lightning flashes outside, lamps flicker and fail, and eight scare events lie in wait.
- Nightfall: new undead built in Blender (tools/blender/undeadkit.py): shamblers, runners and rebar-pierced brutes that lurch, buckle when hit, lose limbs, crawl and crumple. Rain, lightning and flickering streetlamps hang over the yard; planks splinter and casings fly. Supply caches keep ammo and health topped up. Hollow Nights bring fast fog lurkers, plus the Vigil Carbine wall-buy, the Pike Bolter in the mystery crate, two new perks, a power-switch objective and a smarter partner, Rook.
- Halcyon Heist: escape by the alley van or the storm drain (a bonus for the drain), loop the camera feeds at the junction box, throw smoke grenades (T), and trade hostages for time. Police can jam the thermal drill and your crew goes to fix it. Sweeping alarm beacons, police cruisers with light bars, glass shards, drill sparks, glossier reflective marble, street dressing and new character models.
- Ironclad: a new first map, Hollowmere Fields (river, village, farm and windmill), detailed tanks with tracks and road wheels that follow the ground, churned mud ruts, craters and a sky that runs from dawn to night (pick the time in the menu). Armour angles decide whether shells punch through or bounce; knock out tracks, turrets and five other modules; switch between armour-piercing, high-explosive and smoke rounds; line up shots through a zoomed gunner's sight with a rangefinder; restock from ammo and repair crates. CPU squads flank, peek from cover and pop smoke.
- Critter Kart: eight new drivers built in Blender (tools/blender/racerkit.py): a fox, frog, penguin, panda, bunny, crocodile, owl and pig who lean into turns, tuck on boost, look back at rivals and celebrate. Worn asphalt with skid marks, raised kerbs, sponsor banners, tyre walls, cheering grandstands and glowing boost pads; drift sparks change colour through three mini-turbo tiers. Race the new Sundown Speedway in the new Crown Cup, with standings that shift after every grand prix race.
- Abyss Diver: new wildlife built in Blender (tools/blender/seakit.py): sickle-tailed reef sharks that circle and charge, gliding mantas, inking octopuses and glowing anglerfish. Explore the Grotto cave with its glow-worm ceiling and air pocket, breathe from airbloom bubble columns, ride or fight ocean currents, grab floating air, med and flare canisters, pry open wreck salvage, plant depth survey marks down the Drop, and photograph wildlife (P) for an album on the results screen.
- Hub: a new "Featured this week" band puts the newest and most improved worlds on a big cinematic screen; pick a tab to stay on one, or press Quick look for details. Search highlights the letters you typed, shows its keyboard shortcuts and offers the featured worlds before you type. Summit Rush now has its poster among the Big box worlds, so the shelf shows all 58 worlds.


### Round 46, batch 3 (v148): a full build-out of six worlds and the hub

- Cubeholm: new worlds have villages (houses with doors, beds and loot chests, farm plots, an animal pen, a well, a bell, a campfire and lamp posts) with farmer, smith, shepherd, fisher and elder villagers who trade for coins, go indoors at night and come when you ring the bell; ruined towers climbed by ladder and buried vaults with a creature spawner hold treasure. New creatures: horses to tame, saddle and ride, shy deer, foxes, owls, bees in hives (a campfire calms them), turtles, egg-laying hens, and the Dread Warden, a night boss summoned with an idol that drops a crown, a heart and coins. New blocks and items: doors, ladders, fences and gates, a cooking campfire, bells, boats, jack lanterns, carrots, pumpkins, berry bushes, saplings, dyes. Rain, thunderstorms with lightning and snow, and 18 discoveries.
- Press Again: five eras gain a third landing site (proven solvable by the route test). Wren has a new face that blinks and glances around, a ponytail, hood and lanyard that swing, anticipation and squash in her moves and a dazed look after a rewind. Glacier ice, snow, icicles and aurora in the Ice Age; lava glow, ochre plaster, wet decks, regolith, Earthrise and mist elsewhere; a soap-film air bubble on the Moon. Coyote time, jump buffering, an easing camera and landing and slide particles.
- Rocket Arena: two rebuilt sports cars (a winged mid-engine supercar and a fastback GT) with glass, wheel arches, lights and a two-layer boost flame. Power cores (Pulse, Tether, Ignite, Bulwark; F, L for player 2) drop onto the pitch. Cars no longer hang on the goal's back wall, the ledge beside the goal or bumpers, the camera stays off the roof on ramps, and the menu fits a 720-pixel window.
- Platform Brawl: all eight brawlers are newly sculpted in Blender (tools/blender/brawlkit.py): a rock golem, a hooded blade dancer, a caped star mage, a finned sea warrior, a fire fighter, a bear bruiser, a wind-up barrel robot and a spiky-haired speedster, with blinking faces and alternate colours. A last-instant parry stuns attackers and reflects projectiles; a finished taunt (T) gives a short power boost. Launch flashes, damage pop-ups, richer stage scenery and lighting, smarter CPUs.
- Skate City: a fourth park, MIDNIGHT DITCH (a storm canal at night under an overpass). Landings are graded PERFECT or SKETCHY; new Boneless, No Comply, Wallplant, grind and manual switches and rail-to-rail bonuses; five hidden spray cans per park; a first-run tutorial; a heating multiplier badge; spectators, per-park ambience and a crowd that cheers. Fixed bails respawning the skater outside the park.
- Striker 11: defensive, balanced or attacking tactics (1/2/3) that CPU managers also switch late on; a curled finesse shot (hold E) with after-touch; a pass-target marker; stoppage time; extra time or penalties for draws; team sheets, stat banners, a sunset kick-off, new celebrations and terrace sounds. Fixed throw-ins bouncing endlessly between the teams.
- Hub: the intro title springs up letter by letter over a live dot field that follows the pointer; 3D world posters get a pointer-following glare, a light sweep and genre filters; shelf chips have a sliding highlight; arrow keys move through chips, filters, posters and the section rail; section edges line up on wide screens; a tidier footer.

### Round 46, batch 2 (v147): Cubeholm farms, chests and fishing; a crab crew

- Cubeholm farming: craft a wooden hoe, till grass into farmland, plant wheat seeds (from tall grass and ripe wheat) and watch the crop grow through four stages to gold in daylight; bone meal pushes it a stage. Ripe wheat gives wheat and more seeds; hay bales store nine wheat.
- Cubeholm chests (eight planks) keep their contents in your save; click an item to take it, click your backpack to store it, and breaking a chest spills it. Fishing rod (three sticks and two silk): cast into water, wait for the bob to dip and reel in fish, sometimes leather, bones, gold, silk or a diamond. Bounce pads (four gloop balls and a plank) launch you up to five blocks and cancel fall damage; hold Shift to land softly.
- Fix: the block texture atlas grew to 128 tiles; the mesher's texture lookup only held 64, so new blocks drew black.
- Blender: a new shore crab (tools/blender/beastkit.py `crab`: carapace with stalked eyes, a hinged claw, eight jointed legs). Crabs scuttle sideways along the Press Again pirate decks with an alternating eight-leg gait and wave their claws when they stop.

### Round 46, batch 1 (v146): Cubeholm, landing sites, a section rail

- Voxel Frontier is now **CUBEHOLM** (same address and saves). New creatures: cows, rabbits, wolves (tame one with a bone: it follows you, guards you and fights the night creatures; right click to make it sit), bats in the caves, fish in rivers and seas, and gloops that split in two when hit hard. A travelling peddler visits by day with six trades that change every day.
- Farming and animals: tall grass drops wheat; holding wheat makes farm animals follow you, feeding two of a kind makes them fall in love and raise a baby that grows up. Shears give wool, a bucket gives milk. New items: bread, steak, roast rabbit, cooked fish, leather and a leather tunic, bone meal (grows flowers), and a bed that skips the night and sets your respawn point. Fireflies drift over the grass on warm nights. Tame wolves come back with you when you continue a world.
- Press Again: every era except home now has a second landing site, picked at random on arrival (the arrival card says which), with a different climb to the Moment and the journal page, its own best-run ghost, and tower houses in Pompeii. The route solver now checks the Moment and the page from both sides of every site.
- Hub: a section rail on the right edge (wide screens) lights the section you are reading, fills as you scroll and jumps on click; section titles get a hand-drawn stroke that draws itself in step with the scroll (Anime.js onScroll, skipped with reduced motion).
- Blender: a quilted soft shoulder pad (tools/blender/armorkit.py `pad`) replaces the sphere shoulders on the Titans grunts.


### Round 45, batch 3 (v145): Press Again details and animated world cards

- Press Again: the tyrannosaur carries its head higher when it walks and runs; when the Pompeii or Moon timer hits zero the bar reads THE SURGE · RUN or LIFTOFF instead of a frozen 0.
- Hub: each 3D world card now unveils from a thin slit as it scrolls in, its titles slide in one after another and the New tag pops (Anime.js, skipped with reduced motion).

### Round 45, batch 2 (v144): best-run ghosts and sculpted fliers in Press Again

- Best-run ghost: your fastest finish of each era is recorded and replays as a translucent Wren beside you the next time you visit, with a toast showing the time to beat. It can be switched off in Settings.
- New Blender fliers (tools/blender/beastkit.py): a crested pterosaur with a long beak and membrane wings, and a seagull with dark wingtips. They flap and glide in loops over the Cretaceous valley and above the pirate ship, replacing the flat cut-out silhouettes.

### Round 45, batch 1 (v143): Press Again, a 2.5D time-travel platformer in full 3D

- New world PRESS AGAIN (pressagain/): a night-shift museum intern presses a button marked DO NOT PRESS and has to press it again in six eras to get home: the Late Cretaceous, the Ice Age, Pompeii in 79 CE, a pirate ship in 1718, Tranquility Base in 1969 and the museum today. Full 3D scenes, side-on play on a 20 by 11 tile grid.
- No combat: any hit rewinds the screen in 0.4 seconds, lives are unlimited. Each era has a journal page, a clean-run medal and a speed medal; the story runs on an eight-minute clock with a results screen, tokens and score posting, and every reached era can be replayed from the museum map.
- Hazards per era: a tyrannosaur that wakes, roars, patrols and lunges (hide in the hollow log); slippery and cracking ice, a sabre-tooth that crouches before it pounces, a mammoth to ride; falling pumice with shadow markers, collapsing roofs and the surge; a pitching deck with rolling barrels, crew, a swinging boom, cannon volleys, ropes and the mast ladder; low gravity, crater pits, a 60-second air bubble and the ascent-stage blast.
- Intro panels, era cards with fact cards, Professor Varga's journal, settings with key rebinding and assist mode (game speed, frozen timers, invincibility), touch buttons and gamepad.
- New Blender beast kit (tools/blender/beastkit.py, js/chars3d/beasts.js): sculpted tyrannosaur, woolly mammoth and sabre-tooth cat with baked ambient occlusion.
- tests/pressagain.test.mjs proves every era can be finished from both spawn sides with the real physics; it runs in the test workflow.

## Round 44 (on branch `round44`)

### Round 44, batch 3 (v142): an animated hub in the anime.js style, the shelf in pixels, Hardfall grunt kit

- Site motion layer (js/motion.js) built on Anime.js 4.5.0, vendored locally (vendor/anime.umd.min.js, MIT, no CDN): section headings and the hero title split into letters that spring up one after another, the game and world counts tick up from zero, and filtering the library cascades the first screenful of cards in with an elastic stagger.
- New "The shelf in pixels" section: all 601 cartridges as one wall of dots coloured by shelf (3D worlds are ringed). Pointing at a dot shows its name, tapping one sends a ripple across the whole grid and opens that game's box, and the wall ripples by itself every few seconds while on screen.
- Everything new respects reduced motion: without it, or without Anime.js, the page is static and every control still works.
- Hardfall: grunts wear a new Blender plate carrier (tools/blender/armorkit.py "vest": front and back plates, three magazine pouches, side pouches, cummerbund webbing, baked ambient occlusion) and the high-cut trooper helmet instead of boxes and a ball.
- Desktop app 1.6.3.

### Round 44, batch 2 (v141): sculpted Runline holograms, open-face marines, smarter Voidwing pilots

- Runline: the rival and personal-best holograms are built from the Blender kits (shaped torso, sculpted head under the visor, muscled arm and leg segments, hands and shoes) instead of capsules and a ball head.
- Starfall Vanguard: marines wear the open-face high-cut helmet from the trooper kit over a sculpted face with eyes and brows, with the visor flipped up.
- Voidwing: CPU pilots out of missiles or below 35% hull divert to the nearest resupply canister.
- Site: an Updated filter chip lists every game changed in the latest round.
- Desktop app 1.6.2.

### Round 44, batch 1 (v140): Blender trooper kit, sculpted heads for archers and the keeper, Voidwing resupply

- New Blender trooper kit (tools/blender/troopkit.py, js/chars3d/troop.js, js/trooper3d.js): a high-cut ballistic helmet (shell cut high over the ears, rolled rim, NVG shroud, side rails, counterweight pouch, velcro patch), low-poly cloth sleeve and trouser segments lofted from the limb kit profiles, and gloves and boots decimated from the body kit, all with baked ambient occlusion and sized for lobbies of dozens of soldiers.
- Dropzone, Iron Vanguard and Frontline Ops: every soldier now has the sculpted head (eyes, brows, nose, cheekbones, jaw, ears), the new helmet, cloth sleeves and trousers instead of capsules, gloved hands and boots. Balaclavas have an eye slit, and the black half-sphere beards are gone.
- Longbow Keep: soldiers get the sculpted head with eyeballs and brows under their helmets, and gloved hands.
- Beacon Rescue: the keeper has a sculpted head that blinks and glances around, and a beard.
- Voidwing: seven resupply canisters drift near the fight. Flying through one reloads half the missile rack, refills countermeasures and patches 30% of the hull; it respawns elsewhere after 25 seconds and shows on the radar as a green square.
- Site: games changed in the latest round carry an UPDATED badge (and a tag on the cartridge spines), the game panel says what is new in this round, and the New sort lists updated games next.
- Desktop app 1.6.1.

## Round 43 (on branch `round43`, merged to main as v139)

### Round 43, batch 5 (v139): Hardfall and Starwarden armour, swept hair

- Hardfall: pilots now wear the Blender armour (helmet, chest plate, pauldrons, bracers, thigh plates, greaves, boots) over sculpted undersuit limbs; grunts keep their vests and caps but get the new limbs, greaves, bracers and boots. Hardfall bakes colours into its vertices, so the kit parts are tinted with each soldier's colours (js/armor3d.js tint).
- Starwarden: all three guardian classes (Strider, Bulwark, Seer) wear the kit, the Bulwark with wider plates; the Strider and Bulwark keep their signature helmets.
- Hair: the swept style's back and crown are now one combed shell drawn toward the tie (no more lumpy clumps), with grooves that fan from the tie and a hairline that follows a smooth curve instead of a stair-step.
- Desktop app 1.6.0.

### Round 43, batch 4 (v138): Blender armour kit for the sci-fi shooters

- New Blender armour kit (tools/blender/armorkit.py, js/chars3d/armor.js, js/armor3d.js): a helmet with brow, visor recess, ear pods, cheek guards and crest; a cuirass with chest plates, sternum cleft, shoulder blades, spine ridge and a segmented abdomen; layered pauldrons; ribbed bracers; a greave with knee cop; a thigh plate; an armoured boot. Panel seams are cut into the shapes, then smoothed and ambient-occlusion baked in Blender.
- Nova Arena: every fighter now wears the kit instead of stacked boxes, over sculpted undersuit limbs.
- Starfall Vanguard: Vanguard and marines get the new chest plate, pauldrons, bracers, greaves and boots (Vanguard also the helmet and thigh plates; marines keep their open helmets and tan undersuit).
- Zenith Protocol: all seven heroes get the chest plate, bracers, greaves and boots while keeping their signature helmets, packs and pads; the thighs stay team-coloured so teams still read at a glance.
- Desktop app 1.5.9.

### Round 43, batch 3 (v137): Nightfall faces and bodies, Silent Contract guard loot

- Nightfall: every survivor and zombie now has the Blender-sculpted head (brow, cheekbones, nose, jaw, ears) instead of a ball with boxes, a sculpted torso with chest and shoulder blades instead of a squashed sphere, and baked shading on all Blender parts. Zombies keep a heavier brow, sunken glowing eyes and a hanging jaw.
- Silent Contract: downed or subdued guards drop a pistol clip (12 rounds) and often a first-aid pouch (+40 health, more often on the easy contract), so a loud plan no longer runs dry. Dropped items clear when the contract restarts.
- Desktop app 1.5.8.

### Round 43, batch 2 (v136): Blender character pass, sculpted arms and legs

- New Blender limb kit (tools/blender/limbkit.py, js/chars3d/limbs.js): upper arms, forearms, thighs and shins sculpted with deltoids, biceps, forearm swell, the teardrop above the knee, kneecaps and calves, plus cloth versions (sleeves, trousers and lower legs with folds and cuffs). Every part is lofted, smoothed and ambient-occlusion baked in Blender, then packed for the browser.
- The kit replaces the plain tubes on Storm Royale (trousers, sleeves, forearms, new knee pads), the quest hero and creatures, all nine Tempest Fist fighters (mirrored per side, with baked shading) and every Nightfall survivor and zombie (one unbroken trouser leg instead of two capsules with a gap at the knee).
- Hair: the crop is now one sculpted, combed shell with a lifted front instead of lumpy clumps, and the bun has slimmer, flatter locks and a smooth bun.
- Desktop app 1.5.7.

### Round 43, batch 1 (v135): one-tap Play a friend and tournaments with invite links

- Play a friend in one tap: a new button above every online game makes a room for that game and shows one big SHARE INVITE LINK button (share menu on phones, copy elsewhere) plus the code and a QR code. Invite links always point at the public site, so they work when made in the desktop app too.
- Opening an invite link shows a JOIN NOW card that joins by itself after a 5-second countdown (or press it, or Cancel). When the friend arrives, the game starts for both. One box now takes a pasted code or a whole link.
- 3D worlds: DUEL ONLINE gives the same share link; it opens the world and joins the duel.
- Tournaments, chess-site style: a host picks a game, a format (Arena, Swiss, Round robin or Knockout), the length or rounds, a start time and the player limit, then shares one invite link. The lobby shows live standings, win streaks, everyone's status, your current match, chat, and a podium with Copy results at the end. Pairing and rounds run by themselves.
- No paid server: the host's browser runs the tournament and each player links directly to it (up to 32 players). The lobby says so plainly: the host must keep the page open.
- New tests: tests/tourney.test.js (47 rule checks) and tests/tour.e2e.js (invite link, a 4-browser round robin and a 1-minute arena).
- Desktop app 1.5.6.

## Round 42 (on branch `round42`)

### Round 42, batch 5 (v134): Fjord Race scenery and rowing rhythm, Tide Pool beach and golden shells, Spell Caster drops

- Fjord Race: snow-capped peaks, a waterfall, pine shoreline, sun glare and mountain reflections. Each lane's water now scrolls with its boat, with distance buoys, carved rune stones at the finish, bow wakes that grow with speed and oar splashes. New rowing rhythm: four steady strokes in a row put the crew IN SYNC for a higher top speed (lost if you double-tap or stop).
- Tide Pool: a real beach with surf on the horizon, foam line, grainy sand, shells, footprints, driftwood, a striped umbrella and towel, and rock pools ringed with shaded boulders, barnacles and weed, plus sun sparkles on the water. Golden shells now appear in the pools: scoop one to push the tide back.
- Spell Caster: fallen monsters sometimes leave a heal potion (repairs the tower) or a power rune (the next three spells hit twice as hard). Drops float home to the caster on their own.
- Desktop app 1.5.5.

### Round 42, batch 4 (v133): Run N Gun desert and supply drops, sharper 3D mazes, Archer Tower valley, more pickups

- Run N Gun: dusk desert with banded mesas, rolling dunes, drifting clouds, adobe ruins, sandbag walls and ground shadows. Parachute supply crates now drop in: ammo for the heavy or spread gun (sent straight away when a special gun runs dry), extra lives and grenades.
- Strike Zone 3D: twice as many wall columns in HD and 128 px wall textures, so close-up walls are sharp. Med packs now appear in the maze (sooner when health is low) and show on the radar.
- Dungeon 3D: the same sharper walls, plus finer moss on the stone.
- Archer Tower: a dusk valley with mountain ridges, a lit enemy keep with waving banners, pine line, dirt road and grass; a shaded stone tower with a glowing door, torch and banner. Supply balloons float over during waves: shoot one for a tower repair or a spell of fire arrows.
- Bullet Hell: big fairies drop a bomb, and blue fairies sometimes drop a 1UP while you have fewer than four lives.
- Desktop app 1.5.4.

### Round 42, batch 3 (v132): Rocket Arena glass ceiling, steadier upside-down camera, richer default backdrop

- Rocket Arena: the roof is now a visible glass ceiling with the same hex grid as the walls, plus five soft light bars, so a car driving upside down sees the surface under its wheels instead of open sky.
- Rocket Arena: when a car lands straight on the ceiling, the camera swings over the back to the new "up" instead of passing through zero, which used to point the view at the floor for a moment.
- Cabinets: the default backdrop gains soft bokeh lights and a perspective floor, and every plain colour backdrop gets a fine seeded grain, so flat screens no longer look empty. Uses its own seeded random numbers, so online lockstep stays in sync.
- Desktop app 1.5.3.

### Round 42, batch 2 (v131): more supplies, Laser Tag power orbs, Dungeon Brawl hall
- **Space Defender:** spare ships and smart bombs float in the sky and stay put in the world as the camera scrolls; a spare ship comes within a second when you are on your last one. The pods' HELP label no longer slips off the screen edge.
- **Scramble Run:** fuel cans (+30) and spare ships float through the course, never inside the terrain; a can is sent when fuel drops under 25%.
- **Laser Tag:** power orbs appear on the arena: SPREAD fans your next 3 shots three ways, SHIELD soaks one hit (shown as a ring). The CPU goes for orbs near it.
- **Dungeon Brawl:** a worn red runner with gold trim down the hall, stone pillars, a drain grate and a puddle, plus flickering warm torch light on the floor.
- Desktop app 1.5.2.

### Round 42, batch 1 (v130): supplies kit, Zombie Night ammo, Tunnel Run and Candy Rope graphics, tyre marks
- **Field supplies for cabinets** (new shared kit in `js/gx.js`): floating crates for med kits, ammo, extra lives, EMP bombs, power-ups and fuel, with a glow, a bob and a blink before they vanish. When you are on your last life (or low on fuel), the right crate is sent within a second.
  - **Robo Riot:** extra lives and rapid fire.
  - **Maze Bots:** extra lives and an EMP that clears the room's robots; crates never land inside a wall.
  - **Sky Fury:** spare planes and rapid fire drift down the sea.
  - **Road Agent:** repair kits and twin guns ride the road.
  - **Cave Raid:** fuel cans and spare ships float through the cave.
- **Zombie Night:** the rifle now has ammunition (40 rounds, crates give +30) and an ammo crate is always on its way when you run low. Med kits (+35 health) and shotgun shells (5-pellet spread for 10 seconds) also drop. With an empty rifle, A is a shove that knocks close zombies back. The street is brighter, with pools of lamplight, and the zombies are bigger, with shirts, hands and faces you can read.
- **Tunnel Run 3D:** the walls are armoured blast panels with neon rims, light bars, hazard stripes and rivets instead of flat pink blocks, a wall you have just passed fades instead of filling the screen, runway lights race along the tunnel's corners, and green repair cells in some gaps restore a shield.
- **Candy Rope:** a sweet-shop kitchen (tiled wall, sunny window with a light shaft, jar shelf, striped awning, wooden counter) replaces the plain paper.
- **Rocket Arena:** rear tyres leave dark marks on the pitch when you powerslide or brake hard; they fade over 7 seconds and clear at each kickoff.
- **Site:** the intro's chapter rail has a soft dark backdrop so its labels stay readable when a cabinet slides behind them.
- Desktop app 1.5.1.

## Round 41 (on branch `round41`)

### Round 41, batch 7 (v129): Rocket Arena match rules
- **GRAVITY: MOON**: cars and ball weigh about 40% as much, so jumps go higher, aerials last longer and the ball hangs in the air.
- **BALL: HEAVY or BEACH**:
  - **Heavy:** a dark iron ball with glowing orange seams. It drops faster, takes harder hits to move and barely bounces.
  - **Beach:** a striped beach ball that floats, slows down quickly in the air, springs off walls and flies further off your bumper.
  - The CPU drivers' ball prediction uses the same physics, so they adapt to both.
- **BOOST: UNLIMITED**: every car has endless boost in a normal match (before, this was only in freeplay).
- These combine with the three arenas, so a Storm match with moon gravity and a beach ball now works too. Each setting was checked with headless 3-a-side CPU matches: no cars or ball escaping, glitching or getting stuck.
- Desktop app 1.5.0.

### Round 41, batch 6 (v128): supplies in Dustwater and Long Shot, fireworks light the city
- **Dustwater:** ammo crates, medicine kits and bandages sit at the edge of every outlaw camp and on the porch by the bounty board in town. Ammo crates top up revolver and rifle cartridges, and the medicine heals on top of the slow regeneration.
- **Long Shot:** the sniper hide has an ammo case. When the rifle runs dry it is refilled after a 4-second dig through the kit, so a mission can no longer be lost to OUT OF AMMUNITION.
- **Firework Show:** every burst now lights the night sky around it and washes its colour over the skyline and the river.
- Desktop app 1.4.9.

### Round 41, batch 5 (v127): Game Builder Pixel Studio, Show in code (Rust), Setup & Difficulty
- **Pixel Studio** (toolbar button, File menu or the K key) is a full pixel painter for your own blocks, heroes, walking and flying enemies, pickups, hazards, ledges and decorations:
  - pencil, eraser, fill, eyedropper, line, rectangle, filled rectangle and oval tools
  - left/right and top/bottom mirror drawing; flip, rotate and move the whole drawing
  - one-click outline and auto-shade; recent colours, a custom colour picker and undo/redo
  - start from any built-in sprite
  - live previews at 1×, 2× and 4×, plus a little animated game scene showing the design at play size (blocks tile into the ground, enemies squash and stretch, flyers bob)
- **Designs are placeable.** A new MY DESIGNS tab in Assets lists every design; click one and paint it into the level as a working block, enemy, pickup and so on. Double-click to edit. "Apply to selected" restyles existing objects, and "Paint in Pixel Studio" in the Inspector edits an object's look. Designs save inside the project, so they travel with exports and share links.
- **Show in code** turns a design, or the whole game, into readable Rust with no crates:
  - a design becomes a colour palette, a grid of colour numbers (with the picture drawn in the comments) and a `draw` function for any RGBA frame buffer, plus a unit test
  - the whole game becomes the settings, Setup & Difficulty, every rule, every design and every object
  - syntax highlighted, with Copy and Download .rs. A new `tests/rust.test.js` checks that the generated Rust compiles with `rustc -D warnings` for every template.
- **Setup & Difficulty** tab with Relaxed, Classic, Arcade and Brutal presets and sliders for run speed, jump power, enemy speed, damage taken, safety time after a hit, points multiplier, start shield, extra life every N points, time added per pickup, and stomping on or off. The game runtime applies all of them.
- Desktop app 1.4.8.

### Round 41, batch 4 (v126): supply pickups so you never run dry
- **New shared supplies** for the 3D shooters: ammo crates refill every reserve, med cases heal 60 and bandage rolls heal 25. Each glows with a coloured ring and light beam so you can spot it, is only picked up when you need it (full health walks past a med case), and respawns after a short wait (bandages 16 s, ammo 22 s, med cases 34 s). Timers run on game time, so online matches stay in step.
- **Breach Point:** 10 supply points spread across open floor on every map, reset each round. CPU players use them too.
- **Fortress Breach:** 8 supply points on the patrol routes across both floors, reset each round.
- **Heist:** 9 supply points appear in the bank once the alarm goes off, so the crew can heal (there was no healing beyond the 4 medic bag uses) and restock ammo during long police assaults. Your AI crew can patch up at them too.
- Desktop app 1.4.7.

### Round 41, batch 3 (v125): Rocket Arena smoothed out, realistic cars, two new arenas
- **Judder fixed.** The physics runs at a fixed 120 steps a second but the screen was drawing the raw physics state, so whenever a frame got one step instead of two (on 75 or 144 Hz screens, or any uneven frame) the cars, ball and camera stuttered, and the suspension wobbled from the jerky motion. Cars, ball and camera are now drawn smoothly between physics steps, with kickoffs and respawns snapping instead of sliding.
- **More realistic cars.** Tyres with rounded shoulders, bulging sidewalls and tread blocks; dished rims with ten split spokes and a centre lock; vented brake discs with team-coloured calipers that stay still while the wheel spins; wing mirrors, door shut lines, a slatted grille, side vents, rear diffuser fins and projector headlamps.
- **New ARENA option** (its own twist, not in the game that inspired it):
  - **Pinball Park:** six glowing domed bumpers pop the ball away and shove cars aside, flaring and swelling when hit. CPU drivers steer around them.
  - **Storm:** driving rain, lightning with thunder, a darker, foggier stadium, and a soaked pitch where tyres grip less, so cars slide further and the ball skids.
- Checked with 9 headless 3-a-side matches across all three arenas (no cars or ball leaving the arena, stuck, or glitching) and a browser play-test.
- Desktop app 1.4.6.

### Round 41, batch 2 (v124): walking people with knees and elbows, four repainted arenas
Controls, rules, time limits, results screens, CPU difficulty and online play are unchanged.
- **Every 2D person moves less stiffly.** The shared figure used by over 30 game packs now has knees and elbows. A stepping foot lifts and trails behind instead of the whole leg swinging like a plank, and arms bend more on the forward swing. Walkers lean into their stride, their heads lag the bob and tilt a little, and anyone standing still breathes, shifts their weight, lets their arms drift and looks about. Arms that hold items keep their exact angles, so held tools and bats still line up.
- **Tank Duel** has three painted battlefields, one per round: summer farmland, a desert outpost with wind ripples, and a winter front with frozen ponds. Walls are now raised concrete with a lit top, a shaded face, long sun shadows and a sandbag crown, drawn exactly over their collision boxes.
- **Snake Duel** is a walled cottage garden at golden hour: striped lawn, dappled tree shade, clover, daisies, a brick edging and a leafy hedge with a lit top.
- **Rhythm Duel** is now a concert stage: an LED wall, a lighting truss with lamps, speaker stacks, two spotlight beams that sweep and flare on the beat, and a crowd that bobs in the gaps and throws their arms up on long combos.
- **Worm Arena** has parallax nebulae and stars, a hex floor that scrolls with the world, a dim haze outside the arena and an energy fence with running pulses.
- Desktop app 1.4.5.

### Round 41, batch 1 (v123): looser squads, crews, townsfolk and drivers
Controls, rules, time limits, results screens, CPU difficulty and online play are unchanged. The new motion is drawn on screen only, so online lockstep is untouched.
- **Shooter squads come alive.** Breach Point, Fortress Breach and Exfil operators now walk on springs: hips roll over the planted foot and twist with the stride while the chest counter-twists, bodies bank into turns, and the head steadies against the bob and trails a turn. Standing operators breathe, shift their weight and glance around. Rifles sway with the stride and the breath, and both arms follow the gun every frame. Falls land with a small settle instead of tipping like a plank.
- **Starship Suspects crew.** The round spacers are now jelly: the squash and stretch, arm swings and body tilts run through soft springs, so they wobble and flop and then settle.
- **Lantern Street townsfolk.** Wren, the residents and the Lighthouse Knight use springs in place of plain easing. Arms and heads trail the body, hips roll and the chest counter-twists when walking, and anyone standing around breathes, shifts their weight and looks about.
- **Beacon Rescue.** WICK's arms flop and settle, its body rocks on the wheel when it starts and stops, and its head lags. The stranded keeper breathes, shivers and whips their arm when waving.
- **Tideway Courier drivers** lean out of corners, lag behind the kart's roll, rock forward under braking and back under boost, and bob on the suspension.
- Desktop app 1.4.4.

## Round 40 (branch `round40`)

### Round 40, batch 4 (v122): looser sports players and crowds, Blender-made pedestrians
Controls, rules, time limits, results screens, CPU difficulty and online play are unchanged. The new motion is drawn on screen only.
- **Less stiff motion in four more games.** The spring animation from batch 3 now drives the Striker 11 footballers, the Court Kings players, the Ashen Vigil hero and hounds, and the Neon Bay pedestrians and player. Bodies overshoot a little and settle, arms and heads trail the hips, and hound tails whip behind their bodies.
- **Idle life.** Players waiting for a restart, on the bench or on the pavement breathe, shift their weight, let their hands drift and glance around, each on their own rhythm. The Ashen Vigil hero's hips now roll over the planted foot when walking.
- **Neon Bay pedestrians.** Everyone in the city has the Blender-sculpted head with eyes, kit hair, the Blender jacket torso, hands with fingers and trainers with soles. Limbs and hips are smoother, with more segments.
- Desktop app 1.4.3.

### Round 40, batch 3 (v121): looser, livelier characters and Tempest Fist kit heads
Controls, rules, time limits, results screens, CPU difficulty and online play are unchanged. The new motion is drawn on screen only, so online lockstep is untouched.
- **Less stiff motion.** A new shared module, `js/anim/loose.js`, gives every 3D fighter and hero damped springs in place of plain smoothing. Limbs overshoot a little and settle, and the elbows, hands and head use softer springs than the hips, so they trail the body like real follow-through. Used in Wild Quest, Storm Royale, Dustwater, Tempest Fist and the platform brawler.
- **Idle life.** Standing characters breathe, shift their weight from foot to foot, let their hands drift and glance around, each on their own rhythm. Walkers roll their hips over the planted foot, and the Wild Quest hero leans into speeding up and back when stopping. Fighters' guard hands never freeze in place, and walking fighters counter-twist their shoulders.
- **Tempest Fist fighters.** Fighters use the Blender-sculpted head with repositioned eyes, kit crop and ponytail hair, and new Blender-made fists: a knuckle ridge, fingers rolled into the palm and a thumb clamped across them.
- **Hands.** Hands are now AO-baked one at a time, so the left and right hands no longer shadow each other.
- Desktop app 1.4.2.

### Round 40, batch 2 (v120): Blender-made hands, boots and torsos
Controls, rules, time limits, results screens, CPU difficulty and online play are unchanged.
- **Body kit made in Blender.** `tools/blender/bodykit.py` models hands (palm, four relaxed fingers, thumb), a boot with a separate sole, a low-top trainer and an athletic torso as Blender metaballs, so the parts fuse into one smooth surface. They are then decimated, AO-baked in Cycles and shipped as `js/chars3d/body.js`. `js/body3d.js` places them in any rig.
- **Storm Royale.** Gloved hands with fingers, trainers with soles and a shaped torso replace the round mitts, box shoes and box chest.
- **Wild Quest.** The hero has gloved hands with fingers, shaped boots and a one-piece tunic torso.
- **Dustwater.** Everyone has hands with fingers and a thumb in place of block hands.
- Desktop app 1.4.1.

### Round 40, batch 1 (v119): Blender-made character heads
Controls, rules, time limits, results screens, CPU difficulty and online play are unchanged.
- **Character kit made in Blender.** `tools/blender/charkit.py` runs in Blender 5.3 (the `bpy` module) and builds a sculpted head (skull, jaw, brow ridge, eye sockets, nose, smiling lips, chin, cheekbones, modelled ears), brows and six hairstyles (swept ponytail, crop, bob, long, top bun, spikes) from swept hair clumps. Blender's Decimate keeps detail where the face curves, and Cycles bakes ambient occlusion into the vertex colours. The result ships as `js/chars3d/kit.js`, so the games still run in the browser and offline with no loader.
- **Real eyes.** `js/head3d.js` gives every kit head 3D eyeballs with a painted iris, pupil and catchlights, upper and lower lids, a lash line, blinking and small glances.
- **Wild Quest.** The hero has the new head with the swept, tied-back ponytail.
- **Storm Royale.** All 25 players have the new head (a lighter version, since many are on screen), with five hairstyles or a cap.
- **Dustwater.** Gunslingers, outlaws and townsfolk have the new head under their hats; bareheaded townsfolk get a crop, a bun or long hair. The poncho now drapes from the collar over the shoulders and falls nearly straight, with woven bands and a tasselled hem, instead of a round dome.
- Desktop app 1.4.0.


### Round 39, batch 5 (v118): painted faces for three more worlds
Controls, rules, time limits, results screens, CPU difficulty and online play are unchanged.
- **Dustwater.** Every gunslinger, outlaw and townsperson now has the painted face with blinking, with eye colour by character and brows matching the hair. The flat brow bar is gone. Townsfolk without hats have real hair with a parted fringe, and women without hats wear a bun with a ribbon.
- **Lantern Street.** Wren, Granny Fern, Teodor and Juno have big round painted eyes with highlights, rosy cheeks and a blink, in place of the dot eyes.
- **Storm Royale.** The spiky blonde hairstyle now covers the whole head, and noses are smaller.
- **Shared face module.** The mouth is optional, for characters with a moustache or a mask.

### Round 39, batch 4 (v117): character redesign
Controls, rules, time limits, results screens, CPU difficulty and online play are unchanged. Every character is still drawn in code, so nothing new is downloaded and the games stay offline-safe.
- **The shared 2D character (131 games).** A full redraw in a clean cartoon style: a soft ink outline, a shaded head with ears, eyes with coloured irises, pupils and highlights, brows, a nose, blush and a smile, plus blinking. Six hairstyles (crop, side part, spikes, long, bun, curls) chosen per player, tapered legs with two-tone shoes, sleeves and hands, a shaded torso with a collar and belt, and a walking bob. Held items such as bats, rackets and swords still line up. Helmets and masks (fencing, cricket) get a short crop so hair never pokes through.
- **Wild Quest hero.** A new painted face: large almond eyes with gradient irises, catchlights and a winged lash line, shaped brows, blush and a soft smile, and a blink. Swept fringe locks with strand shading replace the old spikes, side locks frame the face, the nose is smaller and the head is slightly larger for a friendlier game-hero look.
- **Storm Royale players.** The same painted face on every player and bot, with iris colours that vary by player and brows that match the hair. The lower-face seam is gone and the spiky hairstyle covers the whole head.
- **Shared face module.** The painted face lives in one shared file, so more 3D worlds can use it in later batches.
- **Hub.** The "Freshly repainted" row shows the redesigned characters.

### Round 39, batch 3 (v116): four puzzle and board scenes
Controls, rules, time limits, results screens and CPU difficulty are unchanged.
- **Corner Blocks.** A games cafe table: oak planks under a warm lamp, and a pale moulded board with recessed squares. The hint line sits on its own dark plate so it reads clearly.
- **Hex Mines.** Inside a beehive: a wooden frame of golden wax-capped cells, opened cells show pale empty comb, honey drips from the frame and sleepy bees sit at the edges. The cursor is now white so it stands out on the gold.
- **Hex.** A study at night: a green leather desk, a brass lamp's glow, an inkwell and notes, and an inlaid wooden board of maple hexes with turquoise and rose edges.
- **Maze Dash.** Every maze is now a moonlit hedge maze: gravel paths between clipped hedges with leaves and white blossoms, set in a lawn with flowers.
- **Hub.** The "Freshly repainted" row shows this batch.

### Round 39, batch 2 (v115): five more scenes
Controls, rules, time limits, results screens and CPU difficulty are unchanged.
- **Laser Paint.** A nightclub light floor: dark glass panels that light up in your colour, a chrome rail with chasing bulbs, speaker stacks, a crowd and sweeping coloured beams.
- **Robot Rooms.** Five facility decks in turn (steel lab, rusty foundry, server hall, cryo bay and reactor core), with deck plates, rivets, glowing floor grates, hazard lanes and cable runs.
- **Aim Trainer.** An outdoor range at golden hour: hazy hills and poplars, an earth berm, mown grass lanes with distance boards, a timber shelter and a sandbagged bench.
- **Bumper Cars.** A fairground dodgem hall with a striped canopy, a yellow and black rubber ring and a polished steel tread floor.
- **Blast Maze.** A castle courtyard in a moat with lily pads: a lawn with tufts and daisies, sandstone outer walls with battlements and mossy stone pillars.
- **Hub.** The "Freshly repainted" row shows this batch.

### Round 39, batch 1 (v114): six scenes rebuilt, hub touch-ups
Controls, rules, time limits, results screens and CPU difficulty are unchanged.
- **Yeti Escape.** A sunlit snowfield with warm light from one side and blue shade on the other, wind ripples, old ski tracks and soft hollows, all scrolling seamlessly. Trees cast shadows, and you now pass a trail of giant yeti footprints, frozen ponds and buried trail signs. The top of the screen darkens as the yeti closes in.
- **Spot the Odd.** An after-hours picture gallery: damask wall, picture rail, four spot-lit paintings, a parquet floor and velvet ropes. The puzzle hangs in an ornate gilt frame on a linen mat.
- **Ping Bounce.** A zero-gravity court in an orbital station, with a blue planet and its clouds beyond the glass, station struts, and a steel frame with hazard stripes.
- **Wall Jump.** The gap between the walls opens onto the sky: a warm dusk over mountains, a lantern-lit town and a pagoda at the bottom, cloud banks halfway up and a starry night with the moon near the top. Strings of paper lanterns cross the shaft, and the walls are weathered stone with moss and cracks.
- **Territory.** The board is now a war-table map of an island archipelago, with relief shading, beaches and reefs, forests, snowy ridges, villages and a compass rose. Claimed land is see-through, so the map shows under each colour.
- **Symmetry.** A mirror lake at dawn: peaks and pines reflected in still water, a brass mirror post between the two grids, and lacquered frames round both.
- **Hub.** The "Freshly repainted" row now shows this batch's games, and the intro's "0 installs" stat reads "Installs needed".

## Round 38 (merged to `main` as v113)

### Round 38, batch 4 (v113): five puzzle scenes
Controls, rules, time limits, results screens and CPU difficulty are unchanged.
- **Blob Drop.** A slime lab: tiled wall, shelves of glowing specimen jars, a chalkboard, a steel bench, and a riveted glass tank with bubbles rising through it.
- **Block Fit.** A carpenter's bench: oak planks, a steel ruler and pencil, a walnut tray of maple wells, and a wooden parts box for the three pieces.
- **Merge Three.** A zen garden: raked sand rippling round mossy stones, maple leaves, a bamboo-edged slate board and wooden plaques for the next tile and the ladder.
- **Chain Reaction.** Festival night over a harbour city: moon, two skyline layers, a lit suspension bridge and city lights shimmering in the water.
- **Jewel Columns.** A torch-lit treasure vault: sandstone walls, carved columns set with gems, flickering wall torches and a floor of gold coins.

### Round 38, batch 3 (v112): six classics repainted
Controls, rules, time limits, results screens and CPU difficulty are unchanged.
- **Memory Match.** A parlour card table under a hanging lamp: walnut rim with a brass rail, stitched green baize, and burgundy card backs with gold filigree and a sunburst emblem. Won pairs stack on wooden side rails.
- **Mine Field.** A sunlit farm meadow with a split-rail fence and wildflowers. Unopened cells are tufted turf, dug cells are crumbly soil, and the numbers use darker classic colours that read clearly on the earth.
- **Ski Slalom.** A groomed piste with corduroy lines, old carving tracks, warm low sun and blue shade under three rows of snowy firs, with rocks and a chairlift running up the right side. The skier now stays on the piste between the orange nets.
- **Colour Switch.** A layered nebula, drifting crystal shards and a glowing light spire you climb, with height markers every 50 metres. Its library picture no longer shows the ball mid-crash.
- **Neon Trails.** A glossy arena floor with bevelled panels, under-floor circuit traces, a centre emblem in both riders' colours and lit rim strips.
- **Byte Snake.** Dappled oak shade and sun flecks drifting across the lawn, with clumps of taller grass.

### Round 38, batch 2 (v111): five more scenes
Controls, rules, time limits, results screens and CPU difficulty are unchanged.
- **Snowplow.** A snowy village at dusk: fenced yards with pines and snowmen, glowing windows, street lamps at every crossroads, smooth snow that you carve into asphalt with yellow lane lines and snow berms, and a headlight beam on the plow.
- **Dog Sled Dash.** Each lane now scrolls past its own pine forest, groomed track ruts, snow drifts and distance flags, and the sled throws up spray and leaves runner tracks. The beat light sits in its own badge at the bottom.
- **Cable Car.** Layered Alps with shaded faces and snow caps, drifting cloud banks, a forest on the slope, lattice pylons holding a double cable, and timber stations with snowy roofs and warm windows.
- **Petal Duel.** A blossom festival garden: gnarled cherry trees, a pagoda in the hills, stone lanterns, a stepping-stone path down the middle, paper lanterns overhead and petals in the grass.
- **Word Search.** The puzzle now sits on a wooden desk under a lamp, with the word list on a yellow notepad and a pencil.
- **Rivertown.** River and lake edges are softer, with fewer square steps along the banks.

### Round 38, batch 1 (v110): Rivertown polish and six scenes rebuilt
Controls, rules, time limits, results screens and CPU difficulty are unchanged.
- **Rivertown.** The first goal ("drag a road out of the highway tunnel") no longer ticks itself off before you build anything. Lakes and the river are a deep, clear blue with soft sandy shallows, gentle caustics and no tile-shaped seams, and the water now goes properly dark at night.
- **Dominoes.** A café card table: walnut rim with brass corners, stitched felt under a lamp. The whole chain now snakes across the table, so you can see every tile played, with the open numbers marked at both ends. Your hand shows its tile and pip count.
- **Timing Bar.** Now a night carnival high striker: string lights, a Ferris wheel, striped tents and a crowd that bounces on a streak. Every hit sends the puck up the tower; a perfect hit rings the bell.
- **Trivia Night.** A TV quiz studio: glowing LED wall, sweeping spotlights, marquee bulbs and a reflective stage floor.
- **RPS Showdown.** A neon-lit brick alley with a flickering SHOWDOWN sign and a crowd.
- **Space Defender.** A ringed planet, aurora ribbons over a third mountain range, and an engine trail on your ship.
- **Sea Battle.** A naval plotting console: steel panel with rivets, sonar bezels, a compass, status lights, and a radar sweep across the enemy waters.
- **Hub thumbnails.** Every canvas cabinet's library picture was re-rendered, so the shelf shows the current art instead of pictures from before earlier repaints.

### Round 37 (v109): Rivertown, hub and shell overhaul
- **Rivertown**, a new full-3D miniature city builder: roads, homes, shops and industry, power and water, services and landmarks, against a CPU rival mayor across the river.
- A darker hub with a card library and live hover previews, a new canvas game shell (title, countdown, pause and results cards), a 3D post-processing upgrade, and 24 canvas games repainted or rebuilt.

## Round 36 (on branch `round36`)

### Round 36, batch 3 (v108): hub interface pass
Games are unchanged in this batch.
- **Now showing.** A new section above the library: two film reels of cabinets drift in opposite directions, with sprocket holes and frame numbers. Each frame shows the game, its name and its story line. Drag a reel, or click or tap a frame to play. Reels pause on hover, on keyboard focus and off screen, and stand still with reduced motion. A new set of 36 games is picked each day.
- **Section numbers.** Every main section heading now carries an editorial number (01 /, 02 / ...).
- **Fold-in reveals.** Sections below the first screen fold gently into place as they scroll into view. The library is left out so no huge layer is drawn, and nothing moves with reduced motion.

### Round 36, batch 2 (v107): six more scenes repainted
Controls, rules, time limits, results screens and CPU difficulty are unchanged.
- **Leaf Pile.** A low autumn sun, a blazing treeline, a white picket fence, stepping stones, pumpkins by the cottage and a wheelbarrow full of leaves.
- **Turf Tag.** Sunlit turf with soft light patches and trees hanging over the corners.
- **Pool Shark.** A polished wood rail with grain, felt with nap and cushion shadows, two pools of lamp light, pearl diamond sights and leather pocket rims.
- **Table Tennis.** The table now stands in a parquet sports hall between red court barriers, under ceiling lights.
- **Chimney Sweep.** A dusk sky with stars and clouds, a distant cathedral and a glowing clock tower, evening haze, brick walls and chimney pots.
- **Dino Dig.** Desert mesas, a sunken excavation pit with roped stakes, a camp tent, a crate and a water bucket.

### Round 36, batch 1 (v106): five scenes rebuilt, one new rule
Controls, time limits, results screens and CPU difficulty are unchanged, except Pig Chase's mud.
- **Path Link.** The board is now a paved town square in a living map: wheat fields, a river bend, flower beds, fences and three cottages. Road tiles have curbs and lane dashes, and a delivery van drives each finished route to the shop.
- **Snow Rescue.** Two ranges of snowy peaks, a pine treeline and a sunset sky sit behind the snowfield.
- **Pig Chase.** Plank barns with cross-braced doors, a farmhouse and silo on the hill, hay bales, flowers and a mud wallow in the middle. New rule: the mud slows anyone who runs through it.
- **Sky Joust.** A castle skyline with spires, pennants and lit windows; the floating ledges get moss, rocky undersides and flickering torches.
- **Court Tennis.** Tiered stands packed with fans, sponsor boards with made-up brands, and an umpire chair by the net.

## Round 35 (merged to `main` as v105)

### Round 35, batch 8 (v105): four more scenes from the audit repainted
Controls, rules, time limits, results screens and CPU difficulty are unchanged.
- **Ludo Race.** The board now sits on a tea house table, on a lace tablecloth, with a blue teapot and a cup of tea.
- **Sandcastle.** The beach gets a surf line with foam, wet sand, a sailboat, a palm tree, shells, and a red beach umbrella over a striped towel.
- **Balloon Crossing.** Two hazy mountain ranges, a low sun, drifting clouds and a flock of birds sit behind the canyon.
- **Bus Stop.** A morning sun, an extra cloud and a distant range of snow-capped mountains behind the town.

### Round 35, batch 7 (v104): two more scenes from the audit repainted
Controls, rules, time limits, results screens and CPU difficulty are unchanged.
- **Sheepdog.** The plain pasture now has mown stripes, a dry-stone wall along the top, a winding dirt track, a reedy pond, wildflowers, grass tufts and more trees.
- **Skate Park.** Coloured string lights hang over the bowl, a chain-link fence runs behind it, and the concrete has texture and two graffiti panels.

### Round 35, batch 6 (v103): three more games from the audit
Time limits, results screens and CPU difficulty still apply.
- **Memory Grid.** The test now takes place in a spy academy briefing room, with a glowing world map, data screens and a top-secret file. New: once a round, B shows the pattern again for a moment, at a cost of 2 points.
- **Bumper Cars.** New: A fires a ramming boost, and a meter under each car shows when it is ready again. The CPU uses it too, more often on harder settings.
- **Light Up.** The puzzle now hangs in a dark manor room with moonlit windows, candles on side tables and wooden floorboards.

### Round 35, batch 5 (v102): four more scenes from the audit repainted
Controls, rules, time limits, results screens and CPU difficulty are unchanged.
- **Tailor's Seam.** The fabric now lies on a wooden workbench, with a woven texture, frayed edges, a metal needle plate under a work light and a gilded black machine.
- **Hi-Lo.** A street card hustle: a brick wall, a neon sign, a lit window and a felt-topped crate on the pavement.
- **Dice Kings.** A royal court of purple velvet with gold diamonds and a crown, and a green baize dice tray with gold trim.
- **Scarecrow.** A farm at sunset with a red barn, a silo, trees on the hills, furrowed fields, stubble and fenced plots with planted rows.

### Round 35, batch 4 (v101): four more games from the audit
Time limits, results screens and CPU difficulty still apply.
- **Snow Roller 3D.** The checkerboard snow is now a varied snowfield with packed village paths, a frozen pond and a snowy pine forest along the horizon.
- **Roll the Block.** The paths now float above a sea of clouds at dusk, with a low sun and small grassy islands drifting in the distance.
- **Untangle.** The puzzle sits over a night city skyline with lit windows, power poles and sagging wires.
- **Triple Pong.** A star appears in the middle now and then. Hit it with a ball you last touched and your paddle grows for a few seconds.

### Round 35, batch 3 (v100): seven more games overhauled, worst first
Time limits, results screens and CPU difficulty still apply.
- **Lava Escape 3D.** The lava now churns in bright cracks and dark crust, and a smoking volcano with lava rivers stands on the horizon. The path is made of varied stone slabs with rock rims, boulders and glowing fissures in the cliffs. Crumbling slabs show glowing cracks before they fall, and embers drift up. New: magma gems on the path are worth 40 each. The lava rises a little slower on the easy setting.
- **Hover Tank 3D.** The open grid is now a walled neon arena with monolith pillars that block shots both ways, so you can take cover. From the sixth drone on, every third drone is a heavy one: it takes two hits and fire a three-shot spread. Repair cells restore armour. The radar shows pillars and repairs. Drones fire less often on the easy setting.
- **Snowball Fight.** The arena is now a snowy park with drifts, frozen ponds, fences, pines and snowmen, and you leave footprints in the snow. Forts now crumble under hits and slowly rebuild, so cover keeps changing.
- **Hangman.** The chalkboard now hangs in a classroom, with a wooden frame, smudged old lessons and a chalk tray. New: B buys a hint letter for one miss.
- **Checkers.** The board sits on a lamp-lit wooden table, with a bevelled frame, wood-grain squares and a cup of tea.
- **Space Miner 3D.** Rare blue crystal rocks pay 150 and take longer to mine. Ore mined in quick succession builds a chain worth up to four times the points, and hull patch capsules restore a shield.
- **Word Scramble.** The tiles now sit on a spelling bee stage, with velvet curtains, spotlights, a wooden stage floor and an audience in silhouette.

### Round 35, batch 2 (v99): five more weak scenes from the audit repainted
Controls, rules, time limits, results screens and CPU difficulty are unchanged.
- **Crystal Cave.** The cave now has layered rock strata, dripping stalactites, stalagmites, an underground pool, timber supports and a mine track. Crystal clusters glow in the walls, so the dark around your lantern is no longer pitch black.
- **Camel Caravan.** Dunes with lit faces and shadowed sides, red mesas, wind ripples and pebbles in the sand, a slow layer of distant dunes, and a heat shimmer over the horizon.
- **Cheese Roll.** Both lanes get a wooden fence lined with a cheering crowd that scrolls past, plus mown stripes, grass and daisies.
- **Basket Toss.** Now a night carnival booth: a striped big top, a Ferris wheel, string lights, a starry sky and a prize shelf of plush toys.
- **Seed Spit.** A county fair, with striped tents, bunting, a crowd, a watermelon stand and a dirt lane under the distance markers.

### Round 35, batch 1 (v98): audit, a story for every cabinet, six games overhauled
A headless sweep played all 544 canvas cabinets and ranked them weakest first ([`docs/AUDIT.md`](docs/AUDIT.md)). Time limits, results screens and CPU difficulty still apply everywhere.
- **Mission briefings.** No arcade cabinet had any story before this round. Each of the 544 now has its own one-line briefing on the title card, under the name (in `games/stories.js`).
- **Air Traffic** (rebuilt). Storm over a detailed airfield: patchwork farmland, a river, a road with traffic, numbered runways with threshold markings and edge lights, taxiways, a terminal with parked jets, a control tower and a radar sweep. A storm cell drifts across with rain and lightning and buffets the planes inside it. Each flight has a call sign and a fuel gauge. A jumps to the plane lowest on fuel, B puts a plane into a holding circle, and quick landings in a row build a chain bonus.
- **City Cruiser 3D.** The ground and the horizon now line up, with a skyline silhouette and a magenta glow behind it. Towers are taller, with lit windows on every side, rooftop tanks, antennas and neon signs, and cars have headlights and tail lights. Coins picked up quickly build a chain worth up to x5, and cash bags worth 50 appear on the map.
- **Museum Guard.** The night gallery is now a grand hall with columns, crimson walls, gold frames under spotlights, velvet ropes, a red carpet and a marble floor. This fixes a painting that used to paint over the whole floor. Hold B to sprint, which uses stamina.
- **Golf Tour.** Each hole has a curving fairway, a tee box, a green with a fringe, rough with grain, bunkers with raked sand, ponds with reeds, and pines and oaks. Wind arrives from hole 2: the flag and an arrow show its direction and strength, and it pushes the ball in flight.
- **Bee Dance.** The flat green field is now a meadow with a tree line, clouds, grass, wild flowers, flowers that sway, and a straw hive on a stand. From round 3 a wasp patrols the meadow and stuns your bee if it touches it.
- **Nest Builder.** A spring countryside with a sun, layered hills, a hedgerow, a blossoming oak with bark and branches, and a meadow with flowers. Gold feathers worth 25 points float in now and then.

## Round 34 (branch `round34`)

### Round 34, batch 3 (v97): three more arcade scenes repainted
Controls, rules, time limits, results screens and CPU difficulty are unchanged.
- **Panda Climb.** The pale backdrop and big green triangles are gone. You now climb through a misty bamboo forest: karst peaks far below that sink away as you gain height, two layers of pale bamboo that scroll at different speeds, and leafy sprays at the edges.
- **Snow Rescue.** The plain white slope has wind-blown drifts with lit tops and blue shadows, wind ripples, a frozen creek, rocks poking through, old ski tracks, sparkles in the snow and shadows under the pines.
- **Tiny City.** The meadow has broad light and dark patches, clover clumps, stones and mixed wild flowers, and slow cloud shadows drift across the town.

### Round 34, batch 2 (v96): three arcade scenes repainted
Controls, rules, time limits, results screens and CPU difficulty are unchanged.
- **Rally Maze.** The grey grid and green dots are now a small country town seen from above: asphalt lanes with grain, oil spots, kerbs, white edge lines and yellow centre dashes, clipped hedges that cast soft shadows, round trees and cottages with tiled roofs, and fields beside the town with a dirt lane, a fence and wild flowers. The map is painted once per level and scrolls, so it costs nothing extra per frame.
- **Scramble Run.** The sky has a ringed planet, a small moon and drifting nebula. The ground has rock strata that follow its shape and pebbles, with grass and flowers on the hills, boulders in the desert, craters in the meteor field and blinking lights on the base.
- **Firework Show.** The empty night is now a harbour: a moon with a halo and its reflection, clouds lit by the city, two layers of skyline, a suspension bridge with lights, rippling water with window reflections, and a stone promenade with a railing and a string of coloured lights.

### Round 34, batch 1 (v95): Harbor Pals realism pass, Tumble Royale camera fix
A fresh sweep of all 544 arcade cabinets and a survey of the 3D worlds that had not yet had a realism pass. Controls, rules, time limits, results screens and CPU difficulty are unchanged.
- **Harbor Pals.** The promenade paving is rebuilt from scratch: rows of hand-laid cobbles in warm granite, grey granite and dark basalt, each with its own shape, grain, chips, hairline cracks and lichen, set in dark joint sand with moss. The upper terrace uses large worn flagstones. The dock boards now show wood grain, knots, sun-bleached tops, rusty nail heads and dark gaps between the boards. All three surfaces have real relief (the joints sink and the stones dome), polished and damp patches that catch the evening light, and a shared anti-tiling shader so the pattern never visibly repeats.
- **Tumble Royale.** The fly-over at the start of every race round used to pass through the finish arch, so the screen filled with a pink beam. The camera now rises over the arch and shows the whole course. The FINISH banner is painted on both faces of the arch, so it no longer reads mirrored from behind.

## Round 33 (branch `round33`, v82 to v94)

### Round 33, batch 13 (v94): six more arcade scenes repainted
A second review of the arcade contact sheets picked six more cabinets with plain or flat scenes. Controls, rules, time limits, results screens and CPU difficulty are unchanged.
- **Tower Line.** The plain green field is now a meadow with mown stripes, grass and wild flowers, a pond with reeds, rocks and a split-rail fence. The road is packed dirt with wheel ruts, cobbles and grass at its edges, and the trees have layered canopies and soft shadows.
- **Cave Raid.** The empty purple cavern has stalactite columns and spikes that scroll past at two depths, with coloured pools of light. The cave walls have rock bands, moss along the floor and glowing crystal clusters set into the stone.
- **Lemonade Stand.** The stand now sits in a town park, with two layers of skyline with lit windows, round trees, street lamps, a bench, a flower bed, a paved footpath with a kerb, a hedge, a picnic blanket and flowers on the lawn. The sky and weather still change each day.
- **Burger Rush.** The kitchen has glossy subway tile, a steel hood, heat lamps, a chalk menu board, hanging pans, a steel order rail and a butcher-block counter with wood grain.
- **Summit Leap.** The Old Woods at the start have misty layers of trunks, bark and moss on the nearest trees, light shafts, a leafy canopy, ferns and fireflies. The Mossy Ruins have weathered stone blocks, arched windows of daylight, hanging ivy and moss.
- **Boomerang.** The arena floors have grass and wild flowers in the meadow, ripples and pebbles in the dunes, and rubble and weeds in the ruins.

### Round 33, batch 12 (v93): nine flat arcade scenes repainted
A sweep of all 544 arcade cabinets showed nine with flat or empty scenes. Each one is repainted. Controls, rules, time limits, results screens and CPU difficulty are unchanged.
- **Storm Chaser.** The flat grey sky is now a supercell: bruised green-grey cloud bands, a shelf cloud with a lit underside, pouched clouds under the anvil, rain shafts from the core and a golden break of light on the horizon behind farm silhouettes. Forked lightning flickers inside the storm now and then. The tornado is a real tapering funnel that hangs from the cloud, with spinning bands, a dust cloud and debris at the ground.
- **Stargazer.** The sky has a proper Milky Way band with dark dust lanes, dense star fields and a few bright tinted stars. Below it are a town glow on the horizon, two ridges with pine silhouettes, a grassy meadow and a stone observatory with a shaded dome, an open slit and a lit door.
- **Icicle Alley.** The grey wall is now a snowy brick street. Upstairs are lit sash windows with snow on the sills, the eave carries a heavy snow load with small icicles, and street level has a bakery, a bookshop and a toy shop with striped awnings, glowing windows, wreathed doors and snow banks on a cobbled pavement.
- **Snowman.** The plain white field has sculpted drifts, long blue tree shadows from the sunset, a fence along the back, a red sled, old footprints and sparkles. Untouched snow shows the field and dug patches show the grass as before.
- **Lasso Loop.** The ranch has cumulus clouds, layered mesas with rock bands and shaded sides, a windmill, a fence line, sagebrush, stones, tall grass, a rail corral and a red barn with white trim.
- **Penguin Slide.** The polar sky has aurora curtains made of fine rays over a rose dusk horizon. A distant ice shelf with cliffs sits behind lit and shaded icebergs, and the ice floe has a pink sheen, wind ridges, old cracks and drift streaks that scroll past.
- **Fruit Slice.** The chopping board now has flowing wood grain, knots, bevelled planks, knife scratches, old juice stains, corner screws and warm light from above.
- **Safari Snap.** The savanna has elephant and giraffe herds in the heat haze, a dusty track, a termite mound and tussock grass.
- **Galaxy.** Space has nebula clouds, a dust lane, a far spiral galaxy, a fuller star field and a ringed gas giant.

### Round 33, batch 11 (v92): grassy verges
- **Critter Kart verges.** Every grassy course now has about 12,000 grass tufts on the green ground beside the track, each with its own size, lean and shade. They keep off the sand near the sea, steep rock, the snowy course and the night course, and have no collision, so racing lines are unchanged. The faint blotches that repeated across the grass are gone.
- **Dustwater checked.** The town had never been reviewed because it crashed the automated test browser. The crash comes from that browser's software display, which runs out of memory once the round minimap is drawn; it is not a game fault. Testing now hides the minimap, and the town, street and porches look right.

### Round 33, batch 10 (v91): real rooftops and grassy tracks
- **Runline rooftops.** A fault in the roof edge meant the concrete rim was built as one slab over the whole roof, so every rooftop in the game looked like a plain pale sheet and the roof finishes were never seen. The rim is now a raised border round the edge, so the roofs show their own surfaces: the sunlit district has gravel roofs with water stains, sun-bleached patches, bitumen seams and repairs, the night district has seamed metal roofs with faint rust and rain puddles, and the tower district has tiles. Movement and collisions are unchanged.
- **Critter Kart grass.** The island terrain gets fine grass-blade and clump detail (sand and rock simply look granular), and the shared anti-tiling shader stops it repeating.

### Round 33, batch 9 (v90): stone, mud and grass
- **Ashen Vigil yard and halls.** The starting graveyard was one flat smear of brown mud under a grey fog sheet. It now has damp and dry patches, clumps of dead grass, small lit pebbles and sunken flagstones with shading, cracks and mud over their edges, with no visible repeats. The stone floors inside are now worn granite setts with moss in the joints. The ground fog is thinner and bluer, and the moon and sky fill are brighter, so the yard reads at night instead of washing out.
- **Longbow Keep stonework.** Every wall block has pits, stains and a chipped corner on about half of them, and the stronger relief catches the light.
- **Hollow Manor.** The haze is a touch thinner and the moonlit fill a little bluer and brighter, so the hall, the stairs and the checkered floor show their shapes while the house stays dark.
- **Brawl grass.** The floating island's lawn has broad light and dark patches and clover clumps instead of a flat green, plus about 500 grass tufts and a scatter of small flowers. The tufts along the front edge are kept short so the fighters' feet stay easy to read.
- **Night Drive roads.** The asphalt on streets and bridge decks no longer visibly repeats.

### Round 33, batch 8 (v89): ground with grit
- **Hardfall streets and sand.** The asphalt, sand and pavement textures were built only from soft cloud noise, so up close they looked smeared, almost liquid. Each now has a crisp layer of fine grain and thousands of small stones (aggregate in the asphalt, grit in the concrete), wind ripples in the sand, and less of the blurry large-scale noise. Asphalt and sand also use the shared anti-tiling shader, so they no longer repeat.
- **Starwarden ground.** The open ground used the cliff texture, whose banded strata made it read as a wavy purple sheet. It now has its own alien regolith: soft dust drifts, fine grit, scattered rounded stones and a web of dry cracks, coloured per planet, with no visible repeats.

### Round 33, batch 7 (v88): nights you can see in, water and lawns
- **Nightfall nights read again.** The moon is brighter, the sky fill is bluer and stronger, and the haze is a lighter moonlit blue instead of near black, so trees, fences and buildings show their shapes while the night still feels dark. Dawn on later waves keeps its warm shift.
- **Fortress Breach lawns.** About 5,000 wet grass tufts (crossed blade cards, each with its own size, turn and tone) now cover the open lawns around the house, never on paths, roads, props or inside the walls. They have no collision, so cover and movement are unchanged. The lawn texture no longer visibly repeats.
- **Long Shot water.** The shallows used to glow as one ruled cyan band at any time of day. Their depth now ripples with the waves, the sandy bed shows through the last few centimetres, the water takes the light of the sky (so dusk shallows are dusky), and the shore foam breaks up.
- **Strike Zone interiors.** More light bounces up from the ground at dusk and at night, so ceilings and covered walkways are no longer flat black.

### Round 33, batch 6 (v87): ground you can't see repeating
- **No more tiled ground.** New js/kit3d/untile.js breaks up texture repetition on big surfaces: a slow noise picks a different offset of the texture in each region and blends neighbours smoothly, for the colour, the normal map and the bump map, plus a broad light and dark drift. It now runs on Dropzone's roads, lots, grass, sand, concrete and roofs, EXFIL's terrain, Nightfall's gravel and grass, and Breach Point's open floors.
- **Dropzone streets.** Zebra crossings were a single collapsed bar; every intersection now has striped crossings on both approaches of both roads, plus stop lines. The open lots were bleached almost white in the sun; they are now darker, dusty gravel.
- **Gravel that reads as gravel.** EXFIL and Dropzone ground texture rebuilt: a jittered field of rounded pebbles of different sizes and tones, shaded into packed dirt, with damp patches and fine grit.
- **Breach Point stonework.** Every stone block now has its own tone, a lit top edge, a shaded lower edge and the odd chipped corner, and the block textures now tile without a seam. The courtyard floor that looked like leopard spots is now irregular flagstone paving with mortar joints.
- **EXFIL forests.** Conifers were four near-black cones that read as cut-out silhouettes; each is now a tapered trunk under five overlapping needle tiers, lighter toward the top, in four greens chosen by position (so the map stays identical for every player).
- **Iron Vanguard bases.** The two headquarters yards were hard-edged rectangles; they are now rounded, ragged patches of packed dirt that fray into the meadow, with churned ground around the edges.

### Round 33, batch 5 (v86): trim, wear and the ninth shooter
- **Gloss Riot trim kit.** Every crate gets a dark banded frame (edges, corner posts and a mid band), and walls, blocks, pillars, towers and rails get a light capping edge along the top and a darker kick strip at the base. The pieces sit only on edges, so every face stays paintable.
- **Dropzone ground wear.** Up to 3,000 oil stains, dried puddles, crack webs and dirt patches are scattered over open streets, pavements and plazas (never indoors, never on slopes) as one merged mesh with a 2x2 texture atlas. A fixed seed means every player sees the same city.
- **Starwarden guns** now use the shared rounded, bevelled parts as well (the earlier test crash came from the test browser, not the game; two clean runs since).

### Round 33, batch 4 (v85): gun overhaul across eight shooters
- **Shared rounded parts.** New js/kit3d/rbox.js builds a cached rounded, bevelled box (with box-projected UVs, so wood and other textures still map). Every gun built from boxes in Dropzone, Halcyon Heist, Nova Arena, EXFIL, Nightfall, Breach Point, Fortress Breach and Strike Zone now uses it, so edges catch the light like machined or moulded parts instead of being razor sharp.
- **Dropzone guns** (pistol, SMG, assault rifle, battle rifle, shotgun): picatinny rail teeth, side vent slots, slide serrations, charging handles, muzzle caps and a two-slot brake, cheek riser and sling swivels on the battle rifle, ribs that slide with the shotgun's pump, and a trigger guard on every gun.
- **Halcyon Heist guns:** the same detail pass (rails, vents, brake, ribbed pump, serrated slide, suppressor rings, trigger guards).
- **Dropzone town:** houses and shops get corner pilasters, a darker plinth band, a downpipe and a coloured canopy over the front door. The extra pieces are visual only, and their colours come from each building's position, so the map's layout and loot stay exactly as before.

### Round 33, batch 3 (v84): rifles worth carrying
- **Long Shot rifles rebuilt.** The five rifles were stacks of boxes; each is now a shaped stock profile (comb, pistol grip, fore-end, rounded bevelled edges) with procedural wood grain on the wooden ones and a rubber recoil pad. The semi-auto and the .50 get a squarer chassis stock. Barrels taper, the magnum and the .50 have fluting rings, the suppressed rifles carry a ringed can and the .50 a slotted muzzle brake. Scopes have objective and eyepiece bells, rings on bases, turrets with knurl rings and tinted glass at both ends; plus a magazine, trigger guard, animated bolt and a folded bipod.
- **Sandbags** at every perch are now stuffed pillows that sag in the middle instead of squashed spheres.

### Round 33, batch 2 (v83): ground you can feel
- **Starfall Vanguard terrain relief.** Open ground now has its own surface detail (pebbles, cracks and ripples at two scales) that catches the sun, and a slow large-scale colour drift so the ground texture no longer visibly repeats.
- **Scattered stones.** Up to 6,000 half-buried pebbles and stones (2,500 on the lowest graphics setting) are scattered across flatter ground in every mission, kept out of buildings and bases. They are one merged mesh that reuses the terrain material, so they cost a single draw call.

### Round 33, batch 1 (v82): weapons you want to look at
- **Starfall Vanguard arsenal rebuilt.** All eight guns (MK7 assault rifle, VX-3 battle rifle, Breacher-12 shotgun, Longbow sniper, Hammer rocket launcher and the three Kyrr energy weapons) are now built from rounded, bevelled parts that catch the light: reflex and magnified scopes with tinted glass and turrets, picatinny rails, vented handguards, curved magazines, ribbed grips, ported muzzle brakes, a fluted sniper barrel with a folded bipod and a ribbed launcher tube with a flared back end. Metal reads as metal (brighter dark steel, stronger reflections).
- **Faster to spawn.** Each gun's merged geometry is now built once and shared by every soldier and weapon pickup, instead of being rebuilt for each one.
- **Hardfall:** the shotgun (heat shield, ribbed pump, padded stock) and the smart pistol (serrated slide, tracking optic) get the same detailed treatment as its rifles.

## Round 32 (branch `round32`)

### Round 32, batch 3 (v81): the 3D worlds go online
- **All 56 3D worlds online as score duels.** The worlds run their own engines, so they cannot share one simulation like the cabinets; instead both players link up, each plays a round of the same world, and every finished round's score is sent across. When both have finished a round, a banner names the winner; a small bar at the top shows the rival's latest score.
- **Two ways in:** pick a world in the arcade's online lobby (both browsers open it and link again by themselves), or press **DUEL ONLINE** on any world's menu and create or join a room there. A link can never start a duel by itself: the hub hands the room over through the browser's same-site session storage.
- **One connection module:** the signaling, WebRTC (Web Real-Time Communication) link, schema checks and rate limits now live in js/online/link.js, shared by the hub (js/net.js) and the worlds (js/kit3d/duel.js). Two new strictly checked message types (world hand-off and world name).
- **Tests:** tests/safe.test.js grows to 110 checks; tests/online.e2e.js now also hands a world to both browsers, plays a world round, sends malformed world messages and links from a world's own menu.
- **Strict networks:** no free relay (TURN, Traversal Using Relays around NAT) server exists that works without an account, so this stays as before: the lobby explains the problem and suggests another network, such as a phone hotspot.

### Round 32, batch 2 (v80): guest nicknames only, and every cabinet online
- **All 544 cabinets online:** the last 15 now play online too. Ten were wrongly flagged by the determinism test (it carried held buttons from one run into the next); the five mouse games work because the host's pointer is now sent with its buttons, as player 1 owns the mouse in local 2-player. Board games can be played with the host's mouse as well.
- **No accounts:** the owner chose guest nicknames only, so the optional sign-in code (js/online/auth.js, docs/supabase.sql, its test) is removed. Nicknames stay on the player's own device, there are no account calls, and the Content Security Policy no longer allows any account server.

### Round 32, batch 1 (v79): online play with anyone, anywhere
- **Online play over the internet:** make a room, send the 6-character code (or link, or QR code) and play from any network, in the web page or the desktop app, as a guest. A free public signaling server introduces the two browsers once; the game then runs directly between them.
- **529 cabinets online:** the 130 deterministic 2-player cabinets run in lockstep (same seed, only buttons are sent, a state hash checks both screens match), and all 399 solo cabinets become live score duels on the same level and clock, with a rematch button. Lobby chat and quick emotes.
- **Security:** strict schemas, size limits and rate limits on every network message (js/online/safe.js), cleaned names and chat shown only as text, no `innerHTML` in the online code, a Content Security Policy on the hub and builder (tools/csp.py), checked profile, leaderboard and "My games" data, and a hardened desktop app (permission requests denied, only https links open, stricter file paths). New tests: tests/safe.test.js, tests/net.test.js, tests/auth.test.js and a two-browser tests/online.e2e.js.
- **Optional sign-in:** js/online/auth.js signs in with an email code or GitHub through Supabase and saves tokens and wins to the player's own row (docs/supabase.sql, row level security). Switched off until the owner adds a free Supabase project (docs/ONLINE.md).
- **Self-hosting:** tools/signal-server.js is a dependency-free signaling server in case the public one is down.

## Round 31 (on branch `round31`)

### Round 31, batch 7 (v78): a sharper Hardfall
- **Hardfall:** the desert map's dusk haze is about a third thinner and the colours a little richer, so the mesas, containers and far end of the base read clearly instead of fading into brown. The VX-7 rifle and the grunt carbine were plain boxes; they now have softened edges, a toothed top rail, vented handguard, ported muzzle brake, curved magazine, grooved grip, skeleton stock and (on the VX-7) a proper scope with rings, turrets and a tinted lens.
- **Housekeeping:** older release zips were removed from the project files (only the latest is kept).

### Round 31, batch 6 (v77): a proper transport plane for Dropzone and a clear Strike Point killcam
- **Dropzone:** the drop plane was a plain cylinder with box wings. It is now a four-engine transport with a shaped fuselage (rounded nose, red radome, tapering tail cone), tapered wings and tailplanes with panel lines, long engine pods with spinners, intake rings and four-blade props, a swept fin with a beacon, wheel sponsons, cockpit glazing, cabin windows, a cheat line, a tail number and a lit cargo bay behind the open ramp. The haze also thins faster with height, so more of the port shows on the drop.
- **Strike Point:** a dark ball could fill the killcam. It was a grenade drawn at the thrower's eye for its first frame, right where the killcam camera sits. Grenades now start at the hand, and grenades and rockets right next to the camera are hidden.
- **Survey:** all 56 full-3D worlds were captured again with a corrected tool (the camera now follows the player), with no page errors. The "washed out" Abyss Diver and Neon Bay views from the last survey were artefacts of the old tool.

### Round 31, batch 5 (v76): a loading screen for the front page
- **Boot screen:** the front page now opens on a short arcade boot screen (a spinning coin, the Pixel Arcade wordmark and a 20-block progress bar) while the scripts, fonts and 3D arcade room load. The bar follows real milestones (page parsed, fonts, images, room textures) and then waits for the room to compile its shaders and draw its first dozen frames, so the intro is already smooth when it is revealed. It switches off like an old cathode ray tube (CRT) screen, never stays longer than about 8 seconds, any key or click skips it, and links straight to a game skip it entirely.
- **Front page:** the fallback counts written in the page itself now read 600 games and 56 worlds (they were only corrected once the scripts ran).

### Round 31, batch 4 (v75): a clearer Halcyon Heist
- **Halcyon Heist:** a peach haze hung over the whole screen because the bloom picked up every lit wall and floor. Bloom is now gentler and only catches real highlights (dusk: strength .24, threshold .94; night: .36, .93), so the bank, the brickwork and the crew read clearly.
- **Survey:** all 56 full-3D worlds were stepped through their opening seconds and checked on a contact sheet (no page errors in any of them).

### Round 31, batch 3 (v74): a cabinet reel, a calmer Arcade glow and a deeper Yeti Escape
- **README:** a new animated reel of twelve cabinets played on the Arcade screen opens the cabinets section.
- **Arcade screen:** the phosphor glow now only picks up genuinely bright things, so pale games (Melon Drop, the snow games) no longer wash out.
- **Yeti Escape:** pine forest walls scroll down both edges of the slope and lit moguls with blue shadows dot the run; its shelf screenshot is re-rendered.
- **Survey:** all 544 cabinet screenshots were checked on contact sheets; the remaining sparse-looking ones (Ping Bounce, Trails, Territory) are minimal by design.

### Round 31, batch 2 (v73): a real skyline for Gloss Riot, 78 missing shelf screenshots, two winter and autumn redraws
- **Gloss Riot:** the skyline around both arenas was plain coloured blocks. The buildings now have window facades (frames, sills, blinds, glossy glass that reflects the sky), parapets, stair heads, water tanks on legs, air-con units, aerials and shopfront awnings. The harbour map gains 34 palms along the beach and nine moored sailboats that bob on the swell.
- **Shelf screenshots:** the 78 cabinets added in round 30 (Frontier, Voyage, Townsfolk and Four Seasons) had no hub thumbnail. All are rendered now, and `tools/gen_docs.py` (and so CI) fails if any cabinet is missing one.
- **Corn Maze Night:** the maze is drawn under moonlight instead of solid black: furrowed earth, corn rows with leaves and ears, a soft lantern edge that flickers, fireflies and a lit exit gate. Tickets and oil still only show inside the lantern light.
- **Snowman:** a sunset sky with a snowy cabin and chimney smoke, glints on fresh snow, and cleared ground that shows rounded grass patches instead of grey squares.

### Round 31, batch 1 (v72): audit, an Arcade screen and a tidier README
- **ARCADE screen filter** for all 544 cabinets (press **V** on the pause card, now second in the cycle): a curved tube monitor with phosphor glow around bright things, a faint red/blue convergence fringe, a barrel-curved picture, one scanline per game row, an aperture grille on large screens, rounded glass corners and a reflection. It never reads pixels back, so it costs about a millisecond on the graphics card at any window size.
- **Audit fixes:** the README header art, social preview, feature grid and several paragraphs still said 521 games, 466 cabinets and 55 worlds; all now say 600, 544 and 56. `tools/gen_docs.py` now rewrites counts in running prose too (outside the release history), so `--check` in CI fails the moment a count goes stale. The release table was missing v64 to v70; those rows are back.
- **README:** a shorter navigation bar, the four round-30 packs in one two-by-two gallery, the six-screen reel and a clean/arcade comparison, and only the six newest releases in view with the rest folded under *Earlier releases*.

## v71 on `main` (10 Nov 2026), rounds 11 to 30

### Round 30, batch 8 (v71): game 600 - the Four Seasons pack and a new 3D world
- New full-3D world **Summit Rush** (`summit/`): a golden-hour snowboard race down a 2.6 km valley against three CPU riders (EASY/NORMAL/HARD). It has flag gates, eight kickers, spin tricks that must land straight, a three-minute clock and a race report with score posting. The scene uses a sunset sky, environment light from the sky, glittering snow, instanced snow-capped pines and the shared cinematic post stack.
- New `games/seasons.js`, 18 cabinets: Seed Sower, Bee Dance, Nest Builder, Sandcastle, Snorkel Reef, Seed Spit, Leaf Pile, Apple Orchard, Corn Maze Night, Scarecrow, Snowman, Sleigh Ride, Cocoa Cafe, Snowplow and Icicle Alley, plus versus games Petal Duel, River Raft and Apple Bobbing.
- Fixed: four older games shared cached backgrounds with another game (Aim Trainer and Air Traffic, Bullet Hell and Bomb Hero), so whichever opened second could show the other's background. The new packs' cached backgrounds now draw with the right canvas, so their light shafts, the Stargazer milky way and the bakery tiles render as intended.

### Round 30, batch 7 (v70): the Townsfolk pack, 20 new games (581 in all)
- New `games/townsfolk.js`: trades and town life, drawn with the shared character kit.
- Solo: Baker's Dozen, Blacksmith, Lamplighter, Potter's Wheel, Clock Tower, Fire Brigade, Milk Round, Book Sort, Tailor's Seam, Window Washer, Bus Stop, Sawmill, Ice Cream Stack, Stargazer, Lobster Pots, Bell Ringer, Chimney Sweep.
- Versus CPU or 2 players: Pig Chase, Wood Chop, Cheese Roll.
- Spice Trader's "worth" readout no longer shows NaN.

### Round 30, batch 6 (v69): the Voyage pack, 20 new games (561 in all)
- New `games/voyage.js` built on the shared character kit, with a crowd helper and world-travel settings.
- Solo: Camel Caravan, Rickshaw Run, Panda Climb, Volcano Hop, Sand Glyphs, Koi Pond, Cable Car, Balloon Crossing, Carnival Parade, Penguin Slide, Snow Rescue, Canyon Bridge, Temple Torches, Lasso Loop, Topiary, Kite Surf, Spice Trader, Museum Guard.
- Versus CPU or 2 players: Dog Sled (each lane has its own camera), Fjord Race.

### Round 30, batch 5 (v68): the Frontier pack, 20 new games (541 in all)
- New `games/frontier.js` with a shared character kit: `hero()` (outlined chibi people with blinking eyes, five hair styles, eight hats, capes, aprons and a held item), `critter()`, and scenery helpers (`tree`, `pine`, `cottage`, `cloud`).
- Solo: Lighthouse Keeper, Mushroom Forager, Train Hop, Sky Fisher, Night Market, Crystal Cave, Mail Owl, Gondola, Dino Dig, Storm Chaser, Yeti Escape, Treasure Dive, Firework Show, Lantern Float, Ice Fishing, Sheepdog, Tide Pool.
- Versus CPU or 2 players: Wizard Duel, Gnome Garden, Lance Tourney.
- Release zips older than round30-4 were deleted from the project files (owner's request) to free storage.

### Round 30, batch 4 (v67): showroom finish
- All full-3D worlds: the shared grade in `js/fx3d.js` adds vibrance, teal-and-gold split toning and luminance clarity (`cinematic({look:0})` turns it off, or pass `{look:{vib,split,clar}}` to tune it).
- Night Drive: lighter daytime asphalt with a dry sheen, and stronger afternoon sky fill so shaded streets no longer turn black.
- Firefly: moonbeams, a pond that mirrors the moon, ferns, and a lighter blue night so the forest reads.
- Word Guess: a lamp-lit board behind the grid, a tiled backdrop, a padded keyboard tray, a blinking caret and shine on revealed tiles.
- README: new "Showroom finish" section with a before/after.

### Round 30, batch 3 (v66): textured 3D walls and a richer README

- **Dungeon 3D:** the maze walls are now textured stone blocks with mortar, moss low down and soot near the ceiling, lit warm by your torch and fading into the dark. The textures are generated in code (a new shared `walltex`/`wallCol` kit in `js/gx.js`), so nothing extra is downloaded.
- **Strike Zone 3D:** riveted metal panels with lit seams, and red brick on some walls, tinted per wall and fogged with distance (GFX off keeps the old flat colours).
- **Hover Tank 3D:** a banded synthwave sun and two ridges of mountains on the horizon that slide as you turn, over a gradient plain.
- **README:** new sections with an animated reel of the five screen filters, a panel of real sound waveforms, a before/after strip for this round's graphics and a fresh shot of the Play anywhere section; the controls table lists V and X.

### Round 30, batch 2 (v65): screen filters

- **Screen filters for every arcade cabinet:** press **V** on the pause card (or on a game's title and result screens) to cycle CLEAN, POCKET (four shades of green with ordered dithering, like an old handheld), 8-COLOUR (each colour channel dithered on or off), PRINT (one-bit Atkinson dithering on warm paper) and ASCII (the picture rebuilt from coloured text characters). The clock, cards and menus stay sharp on top, the choice is remembered, and each filter costs 1 to 3.5 ms a frame whatever the window size.

### Round 30, batch 1 (v64): recorded sound and a Play anywhere section

- **Recorded sound effects:** 76 free CC0 (public domain) sounds by Kenney, taken from his Interface, Impact and Sci-Fi Sounds packs and his official starter kits, are now stored in `sfx/` (560 KB, works offline). Credits are in `THIRD_PARTY.md` and `sfx/LICENSE.txt`.
- **All 466 arcade cabinets** play recorded takes instead of single beeps: a random take each time with a slight pitch change, so repeated hits, coins and explosions don't sound copied. Press **X** on the pause card (or in the menus) to switch between **Studio** and **Retro** beeps; the choice is remembered.
- **Hub interface sounds:** a clunk when a cartridge goes into the console, ticks for the 3-2-1 countdown, a soft tick when hovering cartridges and a click when you go back to the lobby. Quiet, and only after your first click or key press.
- **11 3D worlds** layer recorded takes on their synthesized sounds: Nova Arena, Hardfall, Starfall Vanguard, Starwarden and Gloss Riot (gunfire, footsteps, landings, explosions, kills), Rocket Arena (metal clang on ball touches by impact speed, crunches for bumps, demolitions and goals), Critter Kart, Kart Grand Prix, Sideways and Night Drive (crashes, walls, cones) and Runline (footsteps, landings, breaks).
- **Play anywhere section** on the front page: the arcade shown on a laptop, a tablet and a phone over a moving, grainy colour field, fanning out as you scroll, with three short facts (offline, studio sound, light on hardware).


### Round 29, batch 5 (v63): last checks and polish

- **Every 3D world checked:** the five worlds that crashed or timed out in the test browser last time (Abyss Diver, Storm Royale, Frontline, Starfall, Strike Zone) were played again one at a time, with no errors. That covers all 55.
- **Full test suite:** every arcade cabinet passes in solo, CPU and two-player modes at two difficulty levels, with no crashes and no broken drawing.
- **Zombie Road:** redrawn with a dusk sky, a burning city in two parallax layers with smoke, an asphalt road with lane marks, and a shaded pickup truck with headlights and spoked wheels. The distance readout no longer goes negative when you roll backwards.
- **Cave Raid:** two layers of far cave wall scroll behind the play area, with glowing crystals and drifting spores.
- **Nova Arena:** the first-person guns were so metallic that they rendered almost black. They now pick up the room lighting.

### Round 29, batch 4 (v62): 3D world pass and Rocket Arena polish

- **3D worlds checked one by one:** all 52 other 3D worlds were started and played with random input, with screenshots of each one in play. None of them threw script errors.
- **Bastion Line:** the diorama now sits on a dark wooden war-room table with a soft shadow, so panning or turning the camera no longer shows the board floating in empty sky.
- **Longbow Keep:** the first-person bow now has tapered, more curved limbs with tips and a visible string (the old string was a one-pixel line), so it reads as a bow instead of a stick.
- **Rocket Arena:** a soft ring on the floor under a high ball shows where it is above the pitch, which helps you judge aerials (it takes the team colour when the ball is overcharged). When ball cam is off and the ball is off screen or behind you, an arrow at the screen edge points to it.

### Round 29, batch 3 (v61): clean-up sweep of the other games

- **Every game checked:** all 466 arcade cabinets were run with random input looking for frozen screens, games that never end and text drawn off screen, and the 3D worlds were opened and played past their menus.
- **Pop-ups stay on screen:** score, bonus and warning pop-ups (+10, GRAZE, NEAR PAD, HELP and so on) are kept inside the screen and below the top bar in every arcade game, instead of drifting off an edge.
- **Fix:** the first-person shooter cabinet showed negative health on the frame you died.
- **Tooling:** `tests/qa.js` now prints each flagged cabinet as it finds it and can be split across processes (`SHARDS=4 SH=0..3`).

### Round 29, batch 2 (v60): a readable intro and new README key art

- **Front-page intro, slowed down and explained:** the scroll is more than twice as long, and instead of four words flashing past there are five chapters (the games, the 3D worlds, no installs or accounts, the round clock, insert coin). Each one slides in, holds still for about half a screen of scrolling with a sentence of detail, then leaves. A dark reading panel sits behind the text, and a chapter rail on the right shows where you are; click a chapter to jump to it. Phones get the same chapters with dots along the bottom.
- **Fix:** the darkening layer meant to sit behind the intro text never showed, because its parent was fully transparent until the very end.
- **README key art:** the header is now a tilted wall of real 3D world screenshots drifting past behind the PIXEL ARCADE title, the counts and the address (a seamless 8 second loop, `tools/readme_wall.html`), instead of a crop of the intro. The same art is the social preview (`docs/screenshot.png`, 1280 x 640). The front-page section shows the new intro chapters.

### Round 29, batch 1 (v59): Rocket Arena rebuilt

- **No more clipping:** cars are solid boxes now. Eighteen points on the body are kept out of the floor, walls, ceiling, goal boxes, posts and crossbar every physics step, and four wheel rays read the surface under the car. Before, only the car's centre was checked, so the nose and corners sank up to 1.1 m into walls and floors; in a full 3v3 bot match the worst sink is now under 1 cm.
- **Driving:** the car rides ramps, walls and the ceiling smoothly without losing speed in the curves, steering eases in (no keyboard jerk) and is a little sharper at low and mid speed, and car-to-car bumps use capsules along each car instead of one small sphere.
- **Air and recovery:** optional landing assist (on by default) turns the wheels toward the ground when you let go, and stops held throttle from tipping the nose into the floor just before touchdown. On your roof or side? Press jump or wait half a second and the car flips back.
- **Camera:** closer, tighter chase cam; on walls the horizon follows the wall and the camera stays on the arena side of the car; inside goals and corners it swings up over the car instead of hiding it.
- **Overcharge (new twist):** three touches in a row by one team ignite the ball (team-coloured energy shell, sparks and trail). An ignited goal counts double; one touch from the other team defuses it, and it burns out after 12 seconds. Pips under the clock show the chain. Classic mode turns it off.
- **Match length:** 2, 3 (default) or 5 minutes, still with golden-goal overtime and the results screen.

### Round 27, batch 2 (v58): street trees and tidier palms

- **Night Drive:** street trees in iron-grated pavement pits line the midtown and downtown streets. They keep clear of lamps, the repair garages, street furniture and the pedestrian walking line, and they are solid like lamp posts.
- **Neon Bay:** the two palms that used to stand on each corner (one from each cross street) no longer cross fronds, palms keep their fronds out of shopfronts, and decorative trees, palms and pines from the different layout passes no longer grow inside each other. Sidewalk furniture also keeps clear of those trees.

### Rounds 27 and 28 together (v57)

- One build with both rounds: the cleaner worlds from v55 and the colourful cartridges from v56.

### Round 28 (v56): colourful cartridges with icons

- **Every cartridge has its own colour:** the grey spines are now bright plastic shells in 18 colours (red, orange, yellow, lime, green, teal, sky, blue, violet, purple, pink, coral and more). Colours are fixed per game and never repeat next to each other on a shelf.
- **A pixel icon on every label:** 60 pixel icons (ball, racket, car, rocket, ghost, sword, cards, dice, puzzle piece and so on), chosen from each game's name and tags, with hand picks where the words mislead. Drawn as crisp SVG (Scalable Vector Graphics) from 12 by 12 bitmaps in `js/carts.js`.
- **Bigger cartridges:** spines are wider and taller with a cream label sticker, a corner notch and a moulded edge; boxes view tiles are larger with the icon beside the name. The console tray cartridges use the same colours and icons.
- **Fix:** the black shelf planks drifted out of line from the third row down (on phones from the second); they now sit under every row.

### Round 27 (v55): cleaner worlds, no more clipping scenery

- **Shared placement guard:** `js/kit3d/place.js` reserves the footprint of every tree, rock, bin, bench, rooftop unit and parked car, so scenery no longer spawns inside other scenery, on pavements or on the track.
- **Night Drive:** rooftop units are packed onto the real roof (they used to hang in the air off setback towers and overlap the beacon masts), neon signs fit the wall they hang on, yard trees stay off the pavement and clear of houses, street furniture is spaced out, and every tree has a fuller three-part canopy.
- **Racing:** Kart Grand Prix props sit on the lowest ground under them and keep apart (palms through umbrellas are gone); Kart and Courier keep tree canopies off the track; Sideways spaces its forests and lays the distant city on a street grid so lit towers no longer cut through each other.
- **3D worlds:** trees and rocks no longer grow inside one another in Royale, Warfront, Nightfall and Plaza; Drop Zone rooftop units, park trees and parked cars keep clear of each other and of the fountains; Zenith and Frontline rooftops, Strike's background town and skyline, Frontline's outer greenery and the Siege skyline are tidied.
- Measured with a scene overlap scan: objects sunk inside each other dropped from 103 to 0 in Courier, 179 to 48 in Warfront, 186 to 85 in Royale (the rest is grass under trees), 35 to 4 in Plaza and 14 to 1 in Sideways.

### Round 26 (v54): a new README front page

- **Animated header:** the cabinet room and the big PIXEL ARCADE title, now a seamless loop. The camera drifts under light shafts, the neon hums, and the middle cabinet flips between real games in attract mode. The counts are live again (they still said 510).
- **LED ticker** of game names with chase lights, **arcade-button links** (Play now, Desktop app, Build a game) and a **counts strip**, all as SVG files in the repo instead of shields.io badges.
- **Feature grid** at the top of "What you get": 3D worlds, a wall of cabinet screens, the round clock, CPU levels, light hardware, the builder, online codes and platforms.
- `tools/readme_intro.js` draws all of it and replaces `tools/readme_hero.py`; `tools/gen_docs.py` keeps the ticker and counts in step with the registry.

### Round 24, batch 6 (v53): rivals, power-ups and changing rules

- **BLACK HOLE:** three rival holes (red, blue and orange) roam the city eating things too. Swallow a smaller rival for a big bonus, and run from a bigger one, because it can swallow you (three lives, and you shrink). Arrows at the screen edge show where the rivals are.
- **GALAXY WAVE:** shooting a diving enemy can drop a capsule: D gives a double shot for ten seconds, S a shield that takes one hit, L an extra ship. The top row now takes two hits.
- **COLOR RUSH:** the rule changes as the match goes on. Press on a match, then on a mismatch, then whenever the ink is gold, with a "NEW RULE!" banner each time.
- **SAFARI SNAP:** an album of species. A first photo of a species scores a bonus, more animals in the frame multiply the score, three sharp shots in a row add a streak bonus, and a full album scores +200.

### Round 24, batch 5 (v52): three more lives where one touch ended it

- **CROSSY 3D:** three lives. Getting squashed, splashing or falling behind sends you back to the last grass row with a moment of safety, instead of ending the run.
- **KNIFE HIT:** hitting another knife restarts the log (three lives) instead of ending the game.
- **FIREFLY:** three lives. When a spider catches you, a flare throws every spider back and refills your light.
- **LANE DODGE:** skimming past a car in the next lane scores a bonus that grows with distance, and after 2,000 metres a heart sometimes appears to win a life back.

### Round 25 (v51): racing-game realism pass

- **Camera lens for the 3D worlds (js/fx3d.js):** an optional lens pass adds speed motion blur toward the screen edges and a real camera's reaction to the sun: glare, a horizontal streak, a starburst and a chain of coloured flare ghosts. The flare reads the frame's own brightness at the sun, so trees, stands, bridges and buildings cut it off as they pass in front.
- **Sharper picture everywhere:** every 3D world gets a light sharpen after anti-aliasing (textures and edges no longer look soft), and the grade gains contrast and warmth controls that the racing games use.
- **Live car reflections (js/kit3d/reflect.js):** the player's car in SIDEWAYS and NIGHT DRIVE now reflects its real surroundings (walls, trees, containers, other cars) from a small cube camera, instead of only a sky map. ULTRA updates it every 2nd frame at 128 px, MEDIUM every 4th at 64 px, LOW keeps the old map.
- **Metallic flake paint (js/kit3d/paint.js):** NIGHT DRIVE car paint now has glittering metal under a mirror-smooth clear coat.
- **NIGHT DRIVE:** downtown glass towers are now mirror-like curtain walls with satin mullions that pick up the sky and the sun; office blocks get glossy windows. New sky with a brighter horizon band, deeper zenith, hot sun disc and sun-lit cloud edges.
- **SIDEWAYS, KART GRAND PRIX, CRITTER KART, NIGHT DRIVE, NEON BAY:** sun flare on, more contrast, speed blur in Critter Kart, Night Drive and Neon Bay (Sideways and Kart Grand Prix keep their own). SIDEWAYS daytime sky is clearer and bluer with less haze.

### Round 24, batch 4 (v50): no more one-mistake endings in the puzzle corner

- **HI-LO:** now has a real decision. Right guesses grow a pot (bigger with every step of the streak), a wrong guess loses the whole pot and a life, and B banks the pot into your score. The odds of higher and lower are shown for the cards left in the deck.
- **ECHO PADS:** three lives. A wrong pad, or waiting more than four seconds, replays the pattern instead of ending the game. Rounds with no mistake score double.
- **CHAIN REACTION:** three tries; a chain that comes up short replays the level. From level 2 a white super orb blasts almost twice as wide.
- **TERRITORY:** three lives. Getting cut off now costs a life and your trail but you keep the land you claimed, and you respawn inside it with a moment of safety.
- **CANDY ROPE:** three candies; a lost candy retries the level.
- **TIMING BAR:** from 10 points the green zone slides, eight hits in a row give a life back, and a miss is followed by a short pause so one panicked press cannot cost two lives.
- **GitHub checks fixed:** the `test` workflow failed because the Golf Duel and Fire Fighter how-to texts were longer than the 90 characters the quality check allows; both are shortened. The `desktop app` workflow failed on Linux because electron-builder needs an author email and a repository in `desktop/package.json` to build the .deb; both are added (a GitHub no-reply address). Workflows now use `actions/checkout@v5` and `actions/setup-node@v5`, which removes the Node.js 20 deprecation warnings.

### Round 24, batch 3 (v49): second chances and real puzzles

- **CUBE HOP, rebuilt:** an on-screen compass shows which arrow hops where (up and left go up the pyramid, down and right go down it). From pyramid 2 every cube needs two hops (orange, then yellow, then cyan), a purple coil hops after you and always picks the cube nearest you, and green orbs freeze every enemy for three seconds. Falling off or getting hit costs one of three hearts with a moment of safety, and a fast pyramid scores a time bonus.
- **STACK TOWER:** the overhang is now cut off like a real stacker, so the floor shrinks when you miss the middle. Three perfect drops in a row widen it again.
- **STACK 3D:** a missed block costs one of three spare blocks instead of ending the game, and every 10 floors gives a spare back.
- **ORBIT HOP:** the difficulty now really ramps (pads shrink and rings spin faster; before, every new ring was as easy as the first). A miss no longer moves you up a ring, a streak of landings multiplies the score up to X4, and the view smoothly follows you so you can always see the next two rings.
- **ROCKET LANDING:** three rockets; a crash retries the same ship instead of ending the run, and from ship 3 a crosswind pushes you sideways.
- **FRUIT SLICE:** a bomb is a strike (and -10 points) instead of an instant game over; three strikes from drops or bombs end it.
- **WORM ARENA:** three lives with a respawn at half length and a moment of safety, and +10 for every worm you cut off.
- **SORT IT:** now shows the par (fewest swaps possible) and scores each level, with a bonus for matching par. Before, the score was the number of swaps, so worse play scored higher.
- **SUM TEN:** quick pairs chain up to X5, each pair adds half a second, a wrong pick costs a second, and the board reshuffles if no pair is left.

### Round 24, batch 2 (v48): no more button mashing or one-touch deaths

- **100M DASH:** a steady left-right stride beats mashing (mashing tires you and halves your push), a reaction start (go too early and you false-start, go on the gun for a great start), a stamina bar, B dips at the line, and best of three heats.
- **ROWING:** one press per stroke as the marker crosses the green catch zone; perfect strokes surge, early ones are weak, and an extra press "catches a crab" and stops the boat. The zone narrows towards the finish.
- **ARM WRESTLE:** hold A to push and let go to rest; stamina runs out if you never rest. Arrow prompts appear and the first to hit the right arrow gets a surge (a wrong one slips).
- **CARD WAR:** now has decisions. Both players hold their top three cards face up and play one at the same time, so you read the rival's hand. The CPU reads yours on harder levels.
- **JAVELIN and SPEED SKATE:** the same steady-stride running as the dash.
- **LASER DODGE:** three shields, energy cells to collect, grazing a laser scores, and from wave 3 triple-laser walls; every wave gives a shield back.
- **PING BOUNCE:** three lives, stars to collect (every ten give a life back).
- **WALL JUMP:** three hearts, gems along the shaft, swinging saw blades, and falling puts you back on the last safe wall.
- **Three lives instead of one touch** in fifteen more quick-play games that used to end on the first mistake: Cave Copter, Paper Plane, Gravity Flip, Dash Jump, Color Switch, Piano Tiles, Rope Swing, Tower Stack, Frost Peak, Tunnel Run 3D, Jetpack Run, Temple Dash 3D, Meteor Shower, Bounce Ball and Cloud Hop. A hit costs a heart, flashes the screen red and puts you somewhere safe (back in the tunnel, on a fresh platform, or with a high bounce), and the hearts sit in the bottom-left corner.
- The "Fresh on the shelf" row now shows Arm Wrestle, Card War, Rowing, 100M Dash, Laser Dodge and Wall Jump.

### Round 24 (v47): unfinished games fixed

Games that ended within seconds or had only one rule got real gameplay this round: health instead of one-touch deaths, stages, pickups, combos and a reason to keep playing until the clock runs out.

- **CANYON RUN 3D, rebuilt:** up and down now change altitude, A boosts. Rock pillars, low rubble and high stone bridges to fly around, under or over; crystal trails that fill boost and build a combo up to X5; close passes and wall skimming score extra. Three hull points instead of instant death, a gate every 300 m that repairs the hull, and four sectors (Red Gorge, Dusk Pass, Moon Rift, Ember Deep) with their own sky, rock and river colours.
- **ROLLER 3D, rebuilt:** a five-lane floating track built from nine hand-made pieces (gaps, single-lane snakes, split paths, checkerboards, zigzags, bumpers, boost pads and launch pads), gems to collect, checkpoint flags and three balls: falling sends you back to the last flag instead of ending the game. Four zones that get faster.
- **CUBE FIELD 3D, rebuilt:** three shields, A brakes, walls of cubes with one gap from zone 2, near misses build a combo up to X8, gems, shield orbs and slow-motion pickups, and a fifth colour zone.
- **RING RACE 3D, rebuilt:** rings follow a flowing ribbon; every five in a row raises the multiplier, gold rings give a speed boost, floating mines cost three seconds, and the course moves through Green Valley, Sapphire Bay and Neon Night with trees, palms and towers.
- **DASH RUNNER, rebuilt:** three hearts, a double jump, tall crate stacks, drones to duck, pits and spikes, coin arcs, magnet and shield pickups, and four stages (Dusk Desert, Neon City, Snow Peaks, Ember Wastes) that each give a heart back.
- **FLAP BOT:** three batteries instead of one-touch deaths, bolts to collect (every eight refill a battery), moving pipes and narrower gaps as you go, and morning, sunset and night skies.
- **COLOR WHEEL:** three lives, rainbow balls that match any colour, and a streak bonus.
- **BALLOON BLITZ, rebuilt:** pumping on a steady beat gives big puffs while mashing heats the balloon until it pops. First to three rounds, each with a twist (leaky valves, a hot day, a golden beat), a beat ring around each pump, a crowd and confetti.
- The "Fresh on the shelf" row shows Canyon Run, Roller, Cube Field, Dash Runner, Balloon Blitz and Flap Bot.

### Round 23 (v46)

- **NEON FIGHTERS, rebuilt:** a rain-soaked rooftop at night with a moonlit skyline, neon signs (one of them flickers), a hologram billboard, a water tower, steam vents, a sweeping searchlight, lightning, puddles and a wet floor that reflects the fighters. The four fighters are now jointed figures in glowing suits with their own looks (Volta's spiky hair and visor, Brick's shoulder pads and headband, Sable's ponytail and scarf, Moss's hood and leaf cape). New moves and feel: DOWN+B sweep (knocks down, block it crouching), jump attacks, hit-stop on every blow, knockdowns, combo counter, chip damage, specials that clash in mid-air, and four elemental specials (arc ball and moon blade go high so you can duck them; rock roll and thorn wave go low so you jump them). Health bars with a white damage trail, special meters, round diamonds, a ROUND / FIGHT! / K.O. / PERFECT K.O. / TIME! banner and a winner's pose. The select screen shows each fighter on a card with speed, power and special, and picks for you after ten seconds.
- **CRATE PUSHER, rebuilt:** a lamp-lit warehouse with shelving in the dark around each room, raised walls with brick faces and hazard paint, scuffed concrete floors, yellow loading bays, wooden crates with metal corners that light up green on a bay, and a worker in a hard hat. A now undoes a move (B still resets), the score rewards solving a room in few moves, and three new rooms bring it to eight (all checked solvable by the test suite).
- **GOLF DUEL, rebuilt:** three themed holes (a meadow with a pond, a desert canyon with cacti, and a lantern-lit pond garden at dusk) with raised rails, mown stripes, brick and stone walls, sand traps that slow the ball, water that costs a stroke and puts you back, and bumpers that kick the ball away. A scorecard with par for every hole, birdie and hole-in-one calls, a power ring and aim arrow, and a ball trail. The CPU now plans a bank shot around walls instead of putting straight into them.
- **FIRE FIGHTER, rebuilt:** a suburban block that turns from dusk to night over the 90-second shift, houses with lit windows, fences, trees and street lamps, a fire truck with flashing lights where you refill, and a hose that trails behind you. Fires grow from the windows to the roof, blacken the house, throw smoke and embers and light up the street; water arcs, mists and hisses into steam. A fire left too long now spreads to the house next door, and lost houses smoulder as ruins.
- **The front-page "Freshly repainted" row** now starts with Neon Fighters, Crate Pusher, Golf Duel and Fire Fighter.

### Round 22 (v45)

- **BLOCK DROP, rebuilt:** cut-glass tiles with lit and shaded bevels, a well with rim lights, a sky behind it that changes with every level (violet nebula, deep sea, ember dusk, aurora, crimson storm) and slow aurora ribbons. New: a hold slot (UP), a three-piece preview, the seven-piece bag so no shape goes missing for long, a short lock delay so you can slide a piece into place, combos, back-to-back bonuses for clearing four rows twice in a row, a light beam across cleared rows, a stack that settles smoothly, and a red warning when the stack gets high.
- **MUNCH MAZE, rebuilt:** neon tube walls that glow and turn violet while you are powered up, a shaded chomping muncher with a light trail, jelly-like bugs with wobbling skirts, and a fourth bug. Each bug hunts its own way: one chases, one cuts you off, one is shy and one closes the pincer with the chaser. Bonus fruit appears twice a level, eaten bugs score 200, 400, 800 and 1600, and getting caught plays a death animation.
- **HELIX DROP, rebuilt:** a spinning 3D tower seen from above, with floors of twelve slices around a striped pole. Floors shatter outward when you drop through them, paint splats mark where you bounced, the colours change every five floors, and three clean drops in a row turn the ball into a fireball that smashes through the next floor, even a red one. Fifty floors to the finish.
- **ROAD HOPPER, rebuilt:** turtle rows where some turtles dive under (step off before they sink), a fly that sometimes waits in a lily dock for 200 points, logs with bark and moss, cars, racers and trucks with headlight beams, a dusk road with kerbs and puddles, a hop animation, and a time bonus for reaching a dock quickly.
- **The front-page "Freshly repainted" row** now starts with Helix Drop, Block Drop, Munch Maze and Road Hopper.


### Round 21 (v44)

- **New game: XENOSHIFT** (ACTION, 4:30 rounds, solo with easy/normal/hard). A story-driven side-scrolling adventure in three chapters. Jax finds an alien band in the woods of Bramble Bay, and the warlord Kragg wants it back. Press DOWN to pick an alien on the band's dial and B to transform (B again turns you back); aliens burn energy, the boy recharges it, and an empty band times you out. Seven aliens, each the answer to one obstacle: BLAZE burns thorn walls, GRANITE smashes rockslides, ZIPTAIL outruns bridges that crumble behind you, SKYWING flies over pits, MITE crawls through vents, VOLTEX powers laser gates and FROSTBYTE freezes water into a path of ice. A hint bubble over each obstacle shows which alien it wants. Chapters: Bramble Bay at dusk (boss SCRAPJAW, a drill tank that charges into the walls and lobs bombs), the Glowroot Caves (boss GLASSMAW, a crystal spider that drops from the roof), and Kragg's warship in orbit (KRAGG himself, a sword fighter who takes to his jetpack at half health). Story cards with portraits between chapters, enemies that drop energy orbs, three lives, and a time bonus for finishing. The difficulty setting changes how hard enemies and bosses hit, how fast they shoot and how much health the bosses have.
- **MORPHBAND, repainted:** bigger fighters with a rim light in their player colour, the pod lighting whoever stands near it, a living aurora over the junkyard, the pod's light beam reaching up into it, rolling ground fog, rain puddles, a far town skyline, a spinning DNA helix when you morph, and alien icons on the band dial.
- **BYTE SNAKE, rebuilt:** a sunny walled garden with mown stripes, daisies and clover; a snake that glides smoothly between cells, with a patterned body, a head that watches the food and a flicking tongue; apples, cherries (+1 length) and grapes (+2); mice that scurry away from you for 40 points; and mossy rocks that appear as you grow.
- **INVADER WAVE, rebuilt:** painted squid, crab and octopus aliens with two-frame animation, aliens that break formation and dive at you from wave 2 (bonus points if you shoot them mid-dive), shields as glowing domes, a city skyline under a ringed planet, and a double-cannon capsule dropped by the saucer.
- **The front-page "New on the shelf" spotlight** now plays Xenoshift, with Morphband beside it, and the "Freshly repainted" row starts with Byte Snake, Invader Wave and Morphband.

### Round 20 (v43)

- **New game: HEAT RUN** (VERSUS, 2:30 rounds, VS CPU with easy/normal/hard or 2 players). Two getaway drivers loose in a city at night, seen from above with buildings that lean out in 3D as the camera passes. Up is gas, down brakes and reverses, left and right steer, A burns nitro and B pulls a handbrake drift that leaves tyre marks on the road. Drive over cash bags (+100) and the gold case (+400), but every bag raises your wanted stars and the police send more cars, up to nine, plus a helicopter with a searchlight at four stars. Cops ram you and route round the city to cut you off; stop with one on your bumper and you are busted, run out of health and you are wrecked, and either way you drop 30% of your cash for your rival to grab. Ram a cop car until it burns for +50. Repair and nitro pickups appear on the streets. The camera frames both drivers and zooms out as they split up. The most cash at the end wins.
- **New game: FLOPPY HOOPS** (VERSUS, 2:00 rounds, VS CPU with easy/normal/hard or 2 players). Wobbly two-a-side basketball on one button: hold A to make both your players jump and swing their arms up, let go to throw. Bodies lean toward the ball (or the far hoop when you have it), so timing is everything; land badly and you fall flat. Grab the ball with a hand, swat it out of a rival's grip, dunk, or shoot from beyond the line for three. After every basket the rules change (big ball, moon gravity, beach ball, long arms, ice court, tall teams, bowling ball, mini players, super bounce) and so does the court (gym, beach at sunset, rooftop at night, street). First to 11 wins.
- **MOON LANDER, rebuilt:** three landing pads that pay x2, x3 and x5 (the smaller the pad, the bigger the score, with a 50% bonus for a perfect touchdown), a camera that zooms in when you are close to the ground, rough lit terrain with craters and boulders, a detailed lander with gold foil, thruster puffs when you tilt and a flame that blasts dust off the surface, a flag and an astronaut after a landing, the Earth and Milky Way in the sky, and three landers per game with fuel carried over.
- **BRICK BUSTER, rebuilt:** six brick maps (rainbow, pyramid, invader, heart, fortress, diamond) that drop in at the start of each level, metal bricks that crack, gold bricks that never break, bomb bricks that blow up their neighbours and mystery bricks that always drop a capsule; new capsules for twin lasers, catch, fireball (the ball smashes straight through) and extra life; combo scoring, shattering bricks, and a ball that lights the bricks around it.
- **The front-page "New on the shelf" spotlight** now plays Heat Run, with Floppy Hoops beside it, and the "Freshly repainted" row starts with Moon Lander and Brick Buster.


### Round 19 (v42)

- **New game: MORPHBAND** (VERSUS, 2:00 rounds, VS CPU with easy/normal/hard or 2 players). Two kids who found wrist bands in a crashed alien pod battle in the junkyard around it. Tap B to morph into the next of four aliens: EMBERCLAW throws fireballs, STONEHIDE takes half damage and slams the floor to send quake waves along it, RIPSTREAK runs fast, double jumps and dash-strikes, and HOWLWING flies while UP is held and screams a sonic cone. Down+B turns you back. Aliens drain the band; when it runs dry you time out back into the kid, who has to recharge before morphing again. The pod spits out energy orbs that refill the band and a little health. First to 5 knockouts, or the most when time runs out. The CPU picks the alien that suits the range, keeps that range, and dodges fireballs.
- **New game: OVERDRIVE AGENT** (VERSUS, 2:00 rounds, VS CPU with easy/normal/hard or 2 players on stacked lanes). An agent in an energy suit races a rival across a city freeway at dusk, and the suit's four modes each beat one kind of obstacle: STRENGTH (down) smashes steel walls and punches drones, SPEED (right) blitzes through laser gates, FLIGHT (up) hovers over gaps in the deck, and CANNON (left) shoots down drones before they shoot you. A jumps the low rails in any mode (and fires in cannon mode). Speed and flight burn turbo, the other two recharge it, and turbo cells along the road top it up. The wrong mode costs you time; first to the beacon tower wins. Easy CPUs react late and sometimes pick the wrong mode.
- **New game: NOVA REBELLION** (VERSUS, 2:30 rounds, VS CPU with easy/normal/hard or 2 players), a space saga in two acts. Act one is a starfighter battle under the enemy flagship: turn, thrust, fire twin cannons, barrel-roll on B, shoot down the rival ace (+3) and the flagship's drones (+1) while its guns lob plasma. After 70 seconds both pilots land in the flagship's hangar for act two, a light-blade duel: three-hit combos on A, guard on B (raise it at the last moment to parry and stagger the attacker), blades that clash and throw both fighters back, and a force push on Down+A once the focus meter is half full. Blade hits score 1, a defeat scores 4. Highest total wins.
- **TRENCH RUN 3D, rebuilt:** a steel trench with dark panel seams, pipes, vents and coloured wall lights instead of flat purple; barriers are now translucent energy curtains between pylons; turrets fire aimed bolts back at you; and every so often a reactor port sits in the floor. Fly low over the centre line and put a shot into it for 1,000 points and a speed-up.
- **STAR RUN 3D, rebuilt:** lumpy asteroids in three kinds of rock, lit from one side with shaded craters; raider fighters that swoop in, weave and fire plasma back down the lane (150 points each, two hits to kill); shield rings that restore a shield; and a wheel station in the nebula.
- **The front-page "New on the shelf" spotlight** now plays Morphband, with Nova Rebellion and Overdrive Agent beside it, and the "Freshly repainted" row starts with Trench Run 3D and Star Run 3D.

### Round 18 (v41)

- **New game: ROOFTOP SCRAMBLE** (VERSUS, 2:30 rounds, VS CPU with easy/normal/hard or 2 players). Two agents race across the rooftops of a city at dusk to reach the rope ladder hanging from an escape helicopter. Movement is a wobbly hop (left and right hop, up jumps high), so you lean, flail and sometimes land on your back and tumble. Crates parachute in with a pistol, a shotgun or a rocket launcher; with empty hands A is a shove. Every hit knocks the rival back, and a knock off the roof costs them time. Grabbing the ladder starts a two-second climb, and a hit on the way up knocks the climber off. A freight train runs along an elevated line below, and fire escapes lead back up. First to 3 escapes wins. Search "getaway shootout".
- **New game: NEBULA RUN** (VERSUS, 2:30 rounds, VS CPU with easy/normal/hard or 2 players on a split screen). Race down the inside of an eight-sided tile tunnel strung across deep space, 1,800 m to the gate. Whichever lane you stand on is the floor, so you run up the walls round the holes, and the tunnel rolls to follow you. Sections of holes, stripes, spirals and full gaps to jump, amber tiles that drop away as you come near, green boost pads and power cells. A fall into space costs a second and drops you back a few metres, and three falls at the same spot skip you ahead. Three sectors (teal, rose, amber) and a nebula backdrop with a ringed planet. Search "run 3".
- **ROCK BLASTER, rebuilt:** bigger asteroids lit from one side with sunlit rims and shaded craters, a ringed planet and a moon in the background, a new ship with wings and cockpit, and dust clouds when rocks break. New: flying saucers that fire at you (the small one aims well), power-ups from destroyed saucers (triple shot, rapid fire and a shield), and hyperspace on B.
- **TANK DUEL, rebuilt:** shells now ricochet off walls up to three times (and can hit you), wooden crates break after two hits, power-ups (spread shot, rapid fire, shield) appear on the field, and each round moves to the next of three maps (field, quarry and maze). Smoke, scorch marks and bigger tanks. The CPU now routes round the walls, dodges incoming shells and banks its shots off walls; on easy it aims loosely.
- **The front-page "New on the shelf" spotlight** now plays Nebula Run, with Rooftop Scramble beside it, and the "Freshly repainted" row starts with Rock Blaster and Tank Duel.

### Round 17 (v40)

- **New game: SINKHOLE CITY** (VERSUS, 2:00 rounds, VS CPU with easy/normal/hard or 2 players, mouse or keys). Steer a hole round a busy top-down city block of roads, crossings and a park. Anything smaller than your hole drops in: people (who run from you), cones, bins, benches, trees, cars, buses, kiosks, houses, shops and finally whole towers, each worth more the bigger it is. A hole well over a size bigger can swallow its rival, who comes back smaller with a few seconds' shield. People and traffic return soon and buildings are rebuilt, so the city never runs dry. Search "hole io".
- **New game: RIDGE RUNNER** (VERSUS, 2:30 rounds, VS CPU with easy/normal/hard or 2 players). A split-screen hill-climb race on one shared track through meadow, dusk dunes and a frosty night pass, 1,100 m to the flag. Real jeep physics with springy suspension: gas and brake drive on the ground and tilt you in the air, a roof landing is a crash back to your last checkpoint, and full flips and coins add to your score. Your rival shows as a ghost in your half. Search "hill climb".
- **SPACE DEFENDER, more to play:** three smart bombs on B that clear the screen and drop any pods being carried, landers that escape with a pod now come back as fast mutants that hunt you, green tractor beams when a lander locks on, the first wave arrives straight away, and a lit city skyline on the horizon.
- **FRUIT SLICE, repainted and livelier:** fruit is painted with the same shaded fruit as MELON DROP instead of emoji, sliced halves show their juicy cut faces, the first fruit flies at once, and a golden star fruit every 25 seconds starts a fruit frenzy thrown in from both sides.
- **The front-page "New on the shelf" spotlight** now plays Sinkhole City against itself, with Ridge Runner beside it, and the "Freshly repainted" row shows this round's and last round's repaints.

### Round 16 (v39)

- **A real arcade machine at the heart of the front page.** The intro's 3D room now centres on a fully modelled PIXEL ARCADE cabinet, a little forward and taller than the rest, with glowing orange T-molding, a lit ring on the floor and an orange underglow. Its screen still plays the console's attract demo and the camera still flies into it as you scroll.
- **Every cabinet in the room is rebuilt in detail** (`js/cabinet3d.js`): rounded side panels with printed art (sweeping stripes, a sliced synth sun, a pixel invader) edged in T-molding; a two-player control panel with a printed overlay, ball-top joysticks on dust washers, twelve domed buttons in bezels and lit start buttons; a curved CRT behind glass with scanlines that fade with distance, a slight barrel, rounded corners and a rolling band; an art bezel with neon corner brackets; a speaker visor; a backlit marquee with sunburst art and bevelled lettering between chrome retainers; and a steel coin door with lit 25¢ price plates. Chrome, glass and buttons reflect a small baked room map. Static parts are merged per material and shared between cabinets, so a cabinet costs about twenty draw calls, and the floor reflection leaves out lights and small parts.
- **The room is dressed:** a blacklight arcade carpet that glows faintly under the polish, a lighting truss with a hanging lamp over every front cabinet (the light shafts now fall from them), and a back wall with a PIXEL ARCADE neon sign, a high-score board, an OPEN ALL NIGHT sign and a TOKENS arrow, with a slight neon flicker.
- **New still of the room** (`docs/intro.jpg`) for phones, reduced motion and slow connections. The README header image is unchanged.
- **Graphics pass on three games shown on the cabinet screens**, draw code only: SPELL CASTER (aurora, crescent moon, moonlit ridges, pines, dressed-stone tower with a lit window and banner), BOWLING 3D (neighbouring lanes, gloss streak, ball returns, ceiling lights and a neon PIXEL LANES masking unit) and HOOPS 1 ON 1 (painted keys and three-point arcs, light reflections in the varnish, an LED ribbon board, padded courtside barrier and a hanging jumbotron). Their thumbnails are regenerated.

### Round 15 (v38)

- **New game: MELON DROP** (VERSUS, 3:00 rounds, VS CPU with easy/normal/hard or 2 players). Two glass jars side by side; drop fruit, and two of the same fruit touching merge into the next one up an 11-fruit chain from cherry to watermelon (two watermelons burst for 100). Real circle physics: fruits roll, stack, squash on landing and keep their smiling faces as they turn. Making a pear or bigger drops up to three cherries into your rival's jar. A jar that stays over the dashed line loses; otherwise the higher score wins when the clock runs out. The CPU reads the jar and looks for matching landings; easy is noisy and slow, hard is sharp. Search finds it as "suika" or "watermelon".
- **FRUIT MERGE** (the solo version) now uses the same painted fruit with faces instead of emoji, and is tagged for search too.
- **A "New on the shelf" spotlight** on the front page, between the console and the 3D worlds: a warm, light product tile with Melon Drop playing itself in high resolution, play buttons, round facts and a "Freshly repainted" row of upgraded cartridges.
- **Graphics pass on 22 more games**, draw code only: soccer, air hockey, ice hockey, rugby run, slopestyle, sailing, figure skating, canoe, sky fury, cavern quest, pop defense, laser tag, lane rush, terra block, lane defense, count dots, snap, spiral, firebird, room robots, race duel and spacewar (turf stripes, crowds and ad boards, lit water and snow, shaded sprites, glows and trails). Two old drawing bugs fixed on the way: the path in pop defense and the far spires in cavern quest were drawn to the wrong canvas and never showed.
- **Box art refreshed** for the 60 games repainted in rounds 14 and 15.

### Round 14 (v37)

- **Playable cabinets in the intro.** Point at a cabinet in the front-page room and its marquee lights up, its light shaft brightens and it lifts, with a label naming the game. Click it to start that game. The middle cabinet, which shows the console's demo, scrolls you down to the console. The cue under the title now says "Click a cabinet to play, or scroll to insert coin" (mouse only).
- **More depth in the room:** soft light shafts fall from the ceiling onto each front cabinet (a small shader fades them at the edges and towards the floor), and a warm spotlight follows the pointer across the floor.
- **Pointer tilt and light sweeps:** world posters, the console and the builder card lean a few degrees toward the pointer, and a band of light sweeps across a poster when you point at it. Both are off with reduced motion and on touch screens.
- **Game graphics pass on 38 games** that still looked flat next to the rest of the shelf. Only drawing changed; rules, speeds, controls and scoring are the same. Highlights: the first-person shooter has fogged, trimmed walls, shaded robot enemies and a proper rifle; the rhythm jumper is a synthwave run with a striped sun, a skyline and a scrolling neon floor; the moon buggy rides under the Milky Way and a lit Earth over three parallax hill layers; the digger's dirt has wavy layers, rocks, roots and fossils; the missile defense cities are lit skyscrapers that burn when hit; the jetpack lab, highway, zombie street, meteor field, star catcher, bullet hell, broadside sea, tanks, dodgeball court and most of the others gained lighting, shadows, glows, particles and HUD panels. Heavier extras run only on HIGH graphics. Games: survivors, beatjumper, cellgrow, gundungeon, bullethell, broadside, boomerang, lavarise, samuraislash, swing, firefly, painter, pingbounce, asteroidrain, lanes, meteors, catcher, fps, royale, zombies, brawl, snake, digger, shield, trails, tanks, snakeduel, paint, arena, dodgeball, territory, colorswitch, jetpack, roboriot, blobdrop, columns, mazebots, moonbuggy.
- **README:** the flythrough GIF is re-recorded with the light shafts, and the Design section covers the playable cabinets.

### Round 13 (v36)

- **A front-page intro you fly into.** The hub now opens on the README's arcade room, live in 3D. Scrolling pins the scene and flies the camera through the ring of cabinets into the middle screen, which plays the console's attract demo. Meanwhile the PIXEL ARCADE title lifts away and four lines take the middle of the screen in turn (510 games, no installs, no accounts, every round ends on the clock), then the room fades into the console stage. Three.js loads only on a wide screen with WebGL, without reduced motion or data saver, and drops the glow and renders at 1x if the first second runs slow. Everyone else gets a still of the room (`docs/intro.jpg`) with the same scroll timeline, and with reduced motion it is one still screen.
- **The cabinet room is one shared module,** `js/arcade-scene.js`, used by both the intro and the README header renderer, so the two always match.
- **Motion everywhere else:** section headings decode from scrambled pixel glyphs as they scroll in, posters and sections rise in with a short stagger, a tilted cobalt marquee runs the world names between the console and the posters, and the title rises in on load.
- **Docs site:** a cinematic header (the arcade room behind a big DOCS wordmark), a reading-progress bar, and the same reveals and decoding headings.
- **README:** an intro flythrough GIF at the top of the front-page section, and the Design section covers the intro and the new motion.

### Round 12 (v35)

- **README header refurbished:** the ring of arcade cabinets and the big PIXEL ARCADE title are back, rebuilt in 3D. Each cabinet now has a real game on its screen, a lit marquee, controls and coin slots, standing on a reflective floor, with live counts of games, cabinets and 3D worlds. `tools/readme_hero.py` renders it from `tools/readme_hero.html`, so it can be regenerated after new games land.
- **Big box worlds:** the section is now a cinema band on a deeper night stage. Each world is a poster with its title over the screenshot, a numbered tag and a hover zoom; the first is a large feature. The first nine show by default, and **Show all 55 worlds** opens the rest.
- **Footer sign-off:** the PIXEL ARCADE wordmark from the README header, with a blinking FREE PLAY tag (still under reduced motion) and the live game and world counts.
- **Fixes:** the night footer now runs to the bottom of the page (a strip of stone showed under it); `tools/thumbs.py` works with the new library (it called a card method that round 11 removed).

### Round 11 (v34)

- **Cartridge Shelf redesign.** The hub is now a library of printed game packaging: one cobalt ink, with a night-navy stage (top bar, front page, footer) over warm stone shelves and no white anywhere. A full dark mode follows your system, or switch it in the top bar.
- **The console:** the front page has a console whose screen runs the games on the counter in attract mode, with a 20-second round clock that turns red for the last 10 seconds. Drag a cartridge into the slot (or tap it, or use the arrow keys and Enter) and the screen powers off, counts down and boots the game. Shuffle deals a new tray.
- **Shelves and boxes:** every game is a spine on a genre shelf, printed with its mode (1P, VS or 3D) and round length, with a print pattern per genre. Pick one and its box opens beside the shelf (a bottom sheet on phones) with a live preview, round length, mode, your best score, the rules, and Play, Favorite, Top 10 and Source. A Boxes view swaps the spines for box fronts with screenshots.
- **Type:** PA Pixel, a web font made from the engine's own bitmap lettering (`tools/pixelfont.py`), for labels, headings and the clock; Atkinson Hyperlegible Next for reading. Both ship in `fonts/`.
- **States:** a printed skeleton while the shelves load, an empty search with suggestions and a clear button, NO SIGNAL for a game with no screenshot, and a leaderboard error with Try again.
- **Keyboard and access:** arrow keys walk the shelves and the cartridge tray, `/` focuses search, Esc closes the box and the leaderboard, visible focus rings everywhere, WCAG AA (Web Content Accessibility Guidelines) contrast in both themes, and reduced motion holds the console on a still frame.
- **Docs site:** a new page at `docs/` (linked from the top bar and footer) covering play, controls, the library, building, installing, scores, development, project structure and the design.
- **Fixes:** the lobby leaderboard opens (it was hidden inside the game screen); "Save all offline" reports errors instead of failing silently.
- **Removed:** the Three.js cabinet ring (`js/hero.js`), the cursor trail (`js/trail.js`), pointer glow, parallax, name ticker, grain overlay and count-up stats.
- **README:** overview, features, new screenshots and an insert GIF, setup, project structure and a Design section for the new concept.

## v33 update (released 18 Oct 2026 from branch `round10`)

- **README progress tracker:** a new 📈 Progress section shows every release from v29 on (date, branch, game counts, what it added) and which 3D worlds have had the realism pass, with a progress bar. `tools/gen_docs.py` builds it from the game registry and `docs/progress.json`, so the counts stay current.
- **Realism and depth pass on six more 3D games.** Heavier effects only switch on at MEDIUM and above; LOW quality is as light as before or lighter in every measured view. All checks were headless (software WebGL), not on a real GPU or phone.
- **STRIKER 11 (second pass):** floodlight pools with four-way player shadows, grass sheen and rain puddles, a closed truss roof and skyline, home and away crowd ends with scarves, better run and kick animation, a glass score bug and lower-thirds; a LEAGUE mode with six clubs and five matchdays, and faster loading.
- **IRON VANGUARD:** golden-hour sky, blended terrain with ruts, track scars and craters, a riveted truss bridge, swaying card trees, a detailed tank and new jeep, helicopter and jet, lit smoke and layered explosions; vehicle damage zones, bots that pull back for repairs, squad objective orders and multi-kill banners.
- **STORM ROYALE:** a procedural sky, splatted island terrain with paths, new trees, fresnel water with shore foam, detailed houses, destructible props, a swirling storm wall and loot halos; rarity now affects spread and reload, a FIZZ CAN heal and frag grenades, difficulty-scaled bot tactics, seven storm phases, a richer kill feed and a killer cam.
- **WILD QUEST:** carved rivers with stepped waterfalls and mist, baked ground textures, five procedural tree kinds, distant mountains, a cloth cloak and parafoil glider, armoured camp enemies; a Sunroot warm buff, a cold zone on the peaks, chained camp chests, wading and rain stealth.
- **KART GRAND PRIX:** per-track road surfaces, kerbs, grandstands with crowds and rebuilt karts with boost lights; slipstream, item dragging, tactical CPUs, time-trial medals and saved cup trophies.
- **ABYSS DIVER:** physically based underwater light with depth absorption, caustics, a Snell's window surface, soft shadows, textured sand and rock, arches and reef life, a rusted wreck and a remodelled diver, sub and pod; echo logs that unlock gear, an objective chain, a buildable seabed outpost, curious turtles, a territorial razorjaw and a third-person view.
- **SWELL GUARD** (new 3D world, `surf/`): a surfing lifeguard on a golden-hour beach. Ride breaking waves for carve, air and barrel combos while rip, sting and shark rescues, a lost child, a seagull thief and a contest heat pull you off the waves.

## v32 update (released 18 Oct 2026 from branch `round9`)

- **Realism and depth pass on six 3D games.** Heavier effects only switch on at MEDIUM and above; LOW quality is as light as before or lighter in every measured view. All checks were headless (software WebGL), not on a real GPU or phone.
- **FRONTLINE OPS:** baked surface textures with grime and decals, rebuilt soldiers, worn weapon finishes and a lit viewmodel, per-map lighting and colour grading, contact shadows, skylines and street clutter; nine weapon attachments, bot squads that flank, smoke and suppress, a new HARDPOINT mode and kill medals.
- **SIDEWAYS:** rebuilt cars with clearcoat paint and detailed wheels, a procedural sky for day, sunset, night and rain, textured asphalt with lasting skid marks, trackside detail and billowing smoke; tandem battles, an eight-event career, tuning presets, smarter CPU lines and a results replay.
- **STRIKER 11:** a mown pitch with wear, two-tier stands with a celebrating crowd, floodlight towers, LED boards, reacting nets, detailed kits and faces, a broadcast intro, goal replays and rain; team shape by difficulty, advantage, stamina, substitutions and better goalkeepers.
- **DUSTWATER:** blended desert terrain, banded sandstone cliffs, swaying vegetation, rock formations, height fog, a textured town and camps, better horses and riders, gunsmoke, dynamite and a kill cam; payroll strongbox stakes, reinforcements, flanking outlaws, a saved horse bond and reputation, and gangs that return stronger. HARD is now much tougher.
- **FAIRWAY LEGENDS:** a new sky and lighting, distinct turf and sand detail, layered cliffs, a wave-and-foam sea, real wind-bent pines and gorse instead of blob trees, a rebuilt golfer swing and divots; a Pro Tour with prize money and a gear shop, hole-by-hole weather, eight CPU personalities, shot replays and better putting reads.
- **NEON BAY:** seven building styles with lit interiors, textured roads, wet streets with reflections, ground fog, nine detailed car models, street furniture and better pedestrians; police that escalate to a helicopter, armoured enforcers and spike strips, three new vehicles, two new missions, speed traps and hidden tags.

## v31 update (released 18 Oct 2026 from branch `round8`)

- **New 3D game: BEACON RESCUE** (`rescue/`): a three-room lighthouse rescue puzzle. A small repair robot learns that power travels (battery, cable, socket), then that a weight holds a gate, then combines both in a final room with two valid solutions. Live cables glow, every room has a reset, lost objects return, progress checkpoints per room, the storm clock is set by difficulty, and the relit beam sweeps the sea at the end.
- **New 3D game: TIDEWAY COURIER** (`courier/`): a delivery kart race round a sunny flooded harbor of little islands and bridges. Three laps through six ordered checkpoints (reversing never counts), a three-tier drift shown by spark colour, meter and pitch, a start boost, wall and sea recovery, a parcel pickup and drop every lap, three CPU couriers (EASY/NORMAL/HARD), a personal-best ghost lap and a resumable race save.
- **New 3D game: HARBOR PALS** (`critters/`): three original helper creatures with different shapes and powers (Mollo digs, Stilt becomes a bridge, Fizz glows and zaps machines). Pick one, meet the others, swap the leader, and use at least two powers to winch a stranded boat ashore before the tide rises. Followers handle stairs and corners and teleport back if stuck; difficulty sets the tide, hints and crank effort; progress saves and resumes.
- **New 3D game: LANTERN STREET** (`festival/`): a lantern-festival street at night. Meet three neighbours, find three cardboard parts and build a lighthouse-knight costume whose beam opens the loft stairs, then fight the lantern-snuffing Puffkins in a turn-based battle with timed presses (and an auto-timing option). Winning relights fourteen lanterns, opens the stalls and changes what the neighbours do; the parade clock is set by difficulty, and the repaired street is saved.

## v30 update (released 18 Oct 2026 from branch `v30`)

- **New 3D game: BASTION LINE** (`bastion/`): 3D tower defense on three diorama maps. Seven towers with two upgrade paths each, two levelling heroes, armoured, flying, shielded, splitting and healer enemies, a Juggernaut every tenth wave and a final Iron Colossus. An adaptive enemy warlord (EASY/NORMAL/HARD) counters your defence; targeting priorities, x2/x3 speed, interest, mouse, touch and keyboard controls, and a star-rated results screen.
- **New 3D game: FAIRWAY LEGENDS** (`links/`): 3D links golf on a nine-hole coastal course (or a quick three). Thirteen clubs plus putter, draw/fade and spin, a 3-click meter or drag tempo swing, wind, Magnus-lift ball flight, lies, water and out-of-bounds drops, putting grid, hole flyovers and green-read camera. CPU rivals (EASY/NORMAL/HARD) plan shots with the real physics; up to four golfers hot-seat, each on a round clock, with a full scorecard and stats at the end.
- **COURT KINGS:** shot contests are averaged between gather and release, threes fall at about 35% instead of 22-32%, dunks drop from up to 60% of shots to about 12%, layups leave from in front of the rim, CPU shot choice and defence scale with difficulty, and a late free throw no longer crashes the game. Phone and 800x500 menus fit.
- **SILENT CONTRACT:** a first-objective panel and waypoint guide you to the late guest's dinner jacket, both arrivals face the villa gate, the menu camera looks over the villa to the sea, and the phone HUD no longer overlaps.
- **3D post-processing:** the ambient occlusion pass no longer re-renders shadow maps or makes an extra full-screen copy (for example 505 to 373 draw calls in DUSTWATER at HIGH); the look is unchanged.
- **Art pass (43 canvas games):** balloon pop, millipede, cube hop, miner, chopper, depth charge, boss rush, traffic, runner, skee-ball, rail, drone, laser maze, shuffleboard, soda slide, tube wars, columns, stack tower, color switch, knife hit, poker, blackjack, crazy eights, paint, dots, mancala, ultimate tic-tac-toe, ice slide, pipes, memory, hex mines, penalty, badminton, cricket, bocce, cornhole, penalty duel, hammer, rocket landing, ski jump, long drive, trench run and mesh drift.
- **Fixes:** cornhole hole now scores, ski jump inrun slopes the right way, badminton shuttle bounces off the net, hammer, code breaker, FreeCell and pipe flow now post real scores, drone winch works.

## v29 update (released 17 Oct 2026 from branch `v29-heavy-3d`)

- **Repository layout:** tests moved to `tests/`, Python and Node tools to `tools/`.
- **Engine:** `js/engine.js` split into 13 modules in `js/engine/`; the `A.gx` art kit moved from `games/sports1.js` to `js/gx.js`.
- **3D kit:** all 31 worlds now share `js/kit3d/score.js` for the arcade profile, best scores and POST SCORE.
- **3D kit, part 2:** new shared `js/kit3d/input.js` (keys, mouse, pointer lock, held and spam-click fire, gamepad), `audio.js` (WebAudio helpers and a spatial sound base class) and `ui.js` (saved options, menu pickers, POST SCORE button, toasts). Ten worlds use them (arena, zombies, frontline, strike, titans, ink, campaign, looter, extract, breach) with identical behaviour.
- **3D kit, part 3:** thirty more worlds now use the shared input, audio and UI modules (every 3D world except the builder), each checked old-against-new through its test hook. Bespoke menus, sounds and controls that don't fit the kit stay in their worlds.
- **Canvas art pass, round 2:** 30 more of the plainest cabinets get themed stages, glossy pieces, particles and feedback (puzzle, party, card, track and field, rowing, skating, climbing and more). Fixes along the way: unreadable answers in NEXT NUMBER, overlapping dots in COUNT FAST, COLOR WHEEL running off screen and the skating finish line. LIGHTS OUT, COLOR FLOOD and MEMORY GRID score progress so partial play earns points.
- **Canvas art pass, round 3:** 24 more cabinets restyled (sniper, flight, kart and other retro-3D games, rhythm, orbit, chain, gravity and dash runners, swimming, diving, wall jump, aim trainer, sudoku, water sort, balance, nim, tug of war, pig, pyramid, echo, pegs). Fixes: SNIPER ALLEY's scope covered the whole screen, WALL JUMP could never climb, the diver fell through the board, and RHYTHM's hit text vanished after a few frames. KART CUP and SUDOKU 6 now score partial progress.
- **Offline fonts:** the hub, the builder and 14 older worlds no longer load Google Fonts; they use the local copies through `fonts/fonts.css`.
- **Manifest:** `games/index.json` lists the engine modules and game packs in load order; `index.html`'s script tags, the tests and the docs generator all read it.
- **Docs:** `tools/gen_docs.py` regenerates README counts and tables, `docs/GAMES.md` and the README art. New `docs/ARCHITECTURE.md`, `THIRD_PARTY.md`, this changelog, issue and pull request templates.
- **CI (continuous integration):** the canvas game test runs in four parallel slices and checks that generated docs are current.
- **3D performance:** **F3** shows frames per second (FPS), draw calls and triangles in every world; graphics quality steps down on its own when a world stays under 45 FPS (pressing **G** turns that off).
- **Neon Bay:** see-through car windows with a driver at the wheel; police officers get out of their cruisers and chase you on foot, then return to their cars when you drive off.
- **Voxel Frontier:** leaves and glass cast cut-out shadows instead of solid blocks.
- **Exfil:** CPU raiders follow you up and down stairs and fight on your floor.
- **Longbow Keep:** CPU teams push for the flag (bot-only captures went from 0.9 to about 2.2 per match) and walk around barricades instead of chopping them.
- **Long Shot:** people no longer walk through walls or each other; the logarithmic depth buffer is gone, which is faster on real graphics cards.
- **Nightfall:** real jumping; climb onto crates, tables and the truck. Zombies climb after you.
- **Ironclad:** shell hits follow the hull's tilt on slopes.
- **Strike Zone:** bots no longer stand on Skyline's roof-edge walls.
- **Voxel Frontier:** old saves carry over (score, nights and items) into a fresh world.
- **Frontline Ops:** forward respawns, so most 75-kill deathmatches finish before the clock.
- **Graphics upgrade for the eight v27-look worlds:** Night Drive (profiled cars, street lamps, wet streets), Penguin Plaza (sparkling snow, ice, feathered penguins), Pet Brawl (textured stage, meadow, battle effects), Skate City (detailed skater and board, park props), Storm Royale (swaying grass, new trees, storm wall, characters), Striker 11 (shaped players, fabric kits, stadium aisles), Tumble Royale (glossy toy plastic, stadium sky), Wild Quest (leaf-card trees, water, armoured hero).
- **All 3D worlds:** a negative first-frame time no longer crashes the menu camera.
- **Canvas art pass on the 16 plainest cabinets:** Stack 3D, Tilt Maze 3D, Tower Stack, Cloud Hop, Piano Tiles, Paper Plane, Laser Dodge, Bounce Ball, Ping Bounce, Paddle Duel, Triple Pong, Quad Pong, Flip Disks, Maze Dash, Mini Golf and Curling get new backdrops, lit objects, particles and feedback. Maze Dash and Tilt Maze 3D gain gem pickups (+25). Their hub thumbnails are re-rendered.
- **New 3D game: HARDFALL** (`titans/`): pilots wall-run, slide and shoot, then call a war frame down from orbit and climb in. 6v6 Attrition with grunts, two maps, CPU on both teams. Titanfall-style.
- **New 3D game: GLOSS RIOT** (`ink/`): 4v4 turf war in glossy ink. Paint the ground in your crew's colour, swim through it to refill and move fast, and out-cover the rival crew before the 3-minute whistle. CPU teammates and rivals. Splatoon-style.
- **New 3D game: STARFALL VANGUARD** (`campaign/`): a 3-mission sci-fi campaign on a ring-world with four CPU marines, recharging shields, overheating alien guns, a turret buggy, a hover tank and a boss fight. Four difficulties, a time limit per mission and campaign results with a rank. Halo-style.
- **New 3D game: STARWARDEN** (`looter/`): a co-op looter shooter. Run timed strikes with two CPU guardians across three destinations, break elemental shields, beat a two-phase boss, and collect guns with random perks and rarities. Three subclasses and three difficulties. Destiny-style.
- **New 3D game: IRON VANGUARD** (`warfront/`): 16v16 Conquest over five flags in a 700 m river valley. Four classes, tickets and revives, and tanks, jeeps, attack helicopters and jets for both the player and the CPU. Three round lengths and three difficulties. Battlefield-style.
- **IRON VANGUARD:** crews are now drawn in tanks, helicopters and jets behind see-through canopies; jeep drivers and gunners can be shot (including the player), the jet hull no longer renders inside out, and a gap in the jeep's hit volume is closed.
- **New 3D game: ZENITH PROTOCOL** (`heroes/`): a 5v5 hero shooter against CPU squads. Seven heroes (tanks, damage and supports) with abilities and ultimates, Payload Attack, Payload Defend and Control on two maps, and a results screen with per-hero stats and awards. Overwatch-style.
- **ZENITH PROTOCOL:** fixed projectiles that flew off wildly near an enemy barrier or dome and could freeze the match; HARD Control and Payload are now winnable (about half of HARD Control matches in testing).
- **New 3D game: DROPZONE** (`dropzone/`): a 40-player battle royale against 39 CPU operators in an original port city. Parachute drop, loot in five rarity tiers with attachments, armour plates, buy stations and loadout drops, seven gas phases, drivable rovers, and a 1v1 cage duel that sends the winner back in. 12-minute limit. Warzone-style.
- **DROPZONE:** CPU players now drive the rovers to rotate with the gas, with a visible driver behind see-through glass, and the HUD shows players waiting for the cage separately (ALIVE · CAGE).
- **DROPZONE:** bots no longer stand still in the gas (thin walls block the nav grid, sealed rooms are bridged, stuck bots escape); gas deaths per match fall from about 10 to 1 and bots take rovers about three times as often.
- **IRON VANGUARD:** grenade and explosion splash now hurts exposed jeep riders, and the tank commander stows his rifle in the hatch.
- **STARWARDEN:** ADEPT enemies hit harder (about twice the damage taken), and the results screen fits a 540 px window.
- **VOIDWING:** the setup menu fits 960x540 and 1280x720 without scrolling.
- **STARFALL VANGUARD:** glowing spawn and explosion spheres fade into the ground instead of showing flat discs.
- **New 3D game: VOIDWING** (`void/`): cockpit starfighter combat. Three ship classes per faction, power routing, boost and drift, overheating lasers, lock-on missiles and countermeasures; 5v5 Dogfight and a Fleet Battle where you strip a capital ship's shields and subsystems. Two sectors, three difficulties. Squadrons-style.
- **New 3D game: HALCYON HEIST** (`heist/`): a first-person co-op heist with three CPU crew. Case the bank or the jewellers, go quiet (cameras, guards, pagers, hostages) or loud (police waves, a jamming drill), bag the loot and reach the van. Results grade the take, stealth bonus and kills. Payday-style.
- **New 3D game: ASHEN VIGIL** (`ashen/`): a third-person souls-like in a ruined cathedral-keep. Stamina combat with light and heavy attacks, rolls, parries and ripostes, lock-on and flasks; shrines, shortcuts, three bosses and a final boss with phase changes. Three weapon styles and three difficulties. Dark Souls-style.
- **New 3D game: AEONFALL** (`moba/`): a 5v5 top-down battle arena against CPU teams. Ten champions with passives and four abilities, three lanes with towers and inhibitors, a jungle with two buff bosses, levels, gold, a shop, wards, fog of war and a minimap. Classic or WASD controls, 12 to 30 minute matches. League of Legends-style.
- **AEONFALL:** smarter CPU champions: they time last hits (about double the farm), push lanes after winning trades, group for towers and bosses, walk into the enemy base and defend their own. Most 20-minute matches now end with a core destroyed. Champions that walked home also now heal at the fountain.
- **New 3D game: SHARDWAR** (`rts/`): real-time strategy with two asymmetric factions, two resources, supply, fog of war, a minimap, upgrades and unit counters. 1v1 and 2v2 maps against CPU at three difficulties; win by razing every enemy building or on score at time. StarCraft-style.
- **New 3D game: TEMPEST FIST** (`fight/`): a 3D one-on-one fighter with nine original fighters. Strings, throws and breaks, launchers into juggles, specials, rage and cinematic supers, high/low blocking and sidesteps. Arcade ladder with a boss, local 2-player versus and training mode with frame data. Tekken-style.
- **New 3D game: HOLLOW MANOR** (`manor/`): first-person survival horror in a four-floor manor lit by a draining flashlight. Find three sigils and escape before dawn while a stalker hunts by sound and light (EASY/NORMAL/HARD). Hiding spots, held breath, a fuse box, a note-clue safe, a rotating-portrait lock, positional synthesized audio and a graded results screen.
- **New 3D game: DUSTWATER** (`west/`): open-world western. Take one of three bounty contracts, call and ride your horse out to the gang's camp, fight with revolver, lever rifle and slow-motion Dead Eye, then lasso the leader and bring him in alive or win a quick-draw duel. A frontier town, a looping steam train, a day-to-dusk sundown timer, outlaw difficulty EASY/NORMAL/HARD and a bounty results screen.
- **New 3D game: COURT KINGS** (`hoops/`): 3D basketball. 5v5 arena with timed quarters, shot clock, fouls and free throws, or 3v3 street to 21. Shot meter with green releases, dribble moves, lead passes, dunks and alley-oops with replays, blocks, steals and box-outs. CPU teams run pick and roll and help defence at EASY/NORMAL/HARD; local 2-player versus with keyboard or gamepads; box-score results screen.
- **New 3D game: SILENT CONTRACT** (`shadow/`): third-person stealth assassination at a cliffside villa gala. Two targets on timed routines, six disguises with enforcers who see through them, instinct vision, suspicion meters, bodies that must be hidden, coin/radio/fuse distractions and three staged-accident opportunities. Guard AI at EASY/NORMAL/HARD, timed contract and a rating from SILENT ASSASSIN to BUTCHER.
- **Online play (first step):** **⇄ Play online** in the hub footer links two browsers on the same network with a copy-paste or QR code, no server. Four in a Row is the first online game. See `docs/MULTIPLAYER.md`.
- **Engine:** small automatic score pops show at most once every 36 frames, so fast-ticking scores no longer stack a cloud of +1s.

## v29 (12 Oct 2026)

- Ten new full-3D games: Neon Bay (open-world city), Nightfall (round-based undead survival), Exfil (extraction shooter), Ironclad (5v5 tank battles), Sky Lancers (air combat), Nova Arena (jetpack arena shooter), Longbow Keep (castle archery capture the flag), Long Shot (sniper missions with wind and drop), Sideways (drift racing), Runline (first-person parkour).
- Rebuilt: Strike Zone (now an arena FPS), Critter Kart, Voxel Frontier, Abyss Diver, Frontline Ops, Starship Suspects, Platform Brawl.
- Installable offline web app (service worker and "Save all offline"); Electron desktop app with GitHub Actions release builds.
- Local fonts, hub card images compressed from 24 MB to 2.3 MB, refreshed README art and full game list.
- Also includes the v28 work: Kart Grand Prix, Breach Point, Fortress Breach, Orbit Lab, Block Beasts and the 3D game builder improvements.
- 486 games, 31 full-3D worlds.

## v27 (2 Oct 2026)

- Remastered Strike Zone, Night Drive, Critter Kart and Pet Brawl.

## v26 (1 Oct 2026)

- 463 games, 12 new 3D games, UI and art overhaul.

## v25 (1 Oct 2026)

- Rocket Arena, the 3D game builder, better search.

## v23 (30 Sep 2026)

- Water, clouds, wind, TNT, Bloaters, bubbles and plankton.

## v22 (30 Sep 2026)

- Crafting, tools, torches, sonar, beacons, favourites.

## v19 (29 Sep 2026)

- 272 games, including chess, Temple Dash and Candy Rope; detailed people everywhere.

## v16 (28 Sep 2026)

- Pet Brawl auto-battler, detailed people, spawn-timer fixes, scoring sweep.

## v15 (28 Sep 2026)

- 241 games, attract-mode title screens, CRT power-on effect, score pop-ups.

## v14 (27 Sep 2026)

- Unified quality layer for all games, the quality gate, 20 new games.

## v13 (26 Sep 2026)

- Night Drive, an open-city 3D taxi game.

## v12 (26 Sep 2026)

- 200 games, studio redesign, high-definition (HD) rendering, Strike Zone 3D.

## v10 (26 Sep 2026)

- Bug fixes, mouse aiming and rapid fire, 3D cabinet lobby, CI.

## v8 (24 Sep 2026)

- Showcase lobby with live previews, party pack, 140 games.

## v7 (24 Sep 2026)

- Critter Kart, a full-3D WebGL kart racer with eight animal racers.

## v5 (24 Sep 2026)

- HD polygon renderer with fog, lighting, shadows and detailed meshes.

## v4 (24 Sep 2026)

- 100 games, search, deep links, new README.

## v3 (24 Sep 2026)

- 58 games, polygon 3D, concise UI.

## v1 (24 Sep 2026)

- Pixel Arcade: 43 original retro games.
