// KINDLEWILD — data: the Kindlings (original creatures), their elements and work skills, wild spawn tables per biome,
// items, recipes and buildings, objectives and difficulty. Every Kindling's body is a Blender-built rig from Pet Brawl's
// kit (js/chars3d/pets.js, tools/blender/petkit.py, drawn with fur by pets/rig.js) worn in its own colours and scale.
export const ID = 'kindlewild';
// palette slots: base, belly, accent, dark, glow, horn, blush, extra
const pal = (base, belly, acc, dark = 0x2a1e1a, glow = 0xffe27a, horn = 0xf4ead6, blush = 0xff9fae, extra = acc) => [base, belly, acc, dark, glow, horn, blush, extra];

export const ELEMENTS = {
  ember: { n: 'EMBER', c: '#ff7a3a', beats: ['leaf', 'frost'] },
  tide: { n: 'TIDE', c: '#3aa8ff', beats: ['ember', 'stone'] },
  leaf: { n: 'LEAF', c: '#5ad06a', beats: ['tide', 'stone'] },
  spark: { n: 'SPARK', c: '#ffd23a', beats: ['tide', 'gale'] },
  stone: { n: 'STONE', c: '#b89a7a', beats: ['spark', 'ember'] },
  frost: { n: 'FROST', c: '#9ae4ff', beats: ['leaf', 'gale'] },
  gale: { n: 'GALE', c: '#c8d8ff', beats: ['leaf'] },
  gloom: { n: 'GLOOM', c: '#a070ff', beats: ['gale', 'spark'] },
};
export const mult = (a, d) => ELEMENTS[a] && ELEMENTS[a].beats.includes(d) ? 1.6 : ELEMENTS[d] && ELEMENTS[d].beats.includes(a) ? .65 : 1;

// work skills: what a Kindling does when it lives at your base (each needs its station)
export const WORK = {
  chop: { n: 'CHOPPING', st: 'lumber', item: 'wood', every: 9 },
  mine: { n: 'MINING', st: 'quarry', item: 'stone', every: 10 },
  gather: { n: 'GATHERING', st: 'garden', item: 'berry', every: 8 },
  weave: { n: 'WEAVING', st: 'garden', item: 'fiber', every: 9 },
  kindle: { n: 'COOKING', st: 'campfire', item: 'roast', every: 14 },
  dig: { n: 'DIGGING', st: 'quarry', item: 'ore', every: 18 },
  guard: { n: 'GUARDING', st: 'den', item: null, every: 0 },
};

/* rig: the body (a Pet Brawl rig id), s: scale, hp/atk/spd base stats, el: element, work: base job, temper: how wild ones act
   (shy: run away, calm: fight back, fierce: attack on sight), biome: where they roam, night: only after dark, rare: spawn weight */
const K = (id, n, rig, el, work, temper, biome, s, hp, atk, spd, p, fx, tx, extra = {}) => ({ id, n, rig, el, work, temper, biome, s, hp, atk, spd, pal: p, fx, tx, ...extra });
export const SPECIES = [
  K('emberkit', 'Emberkit', 'fox', 'ember', 'kindle', 'calm', ['meadow', 'ash'], 1.0, 34, 7, 1.15, pal(0xff6a2a, 0xffe6c8, 0x3a1a10, 0x2a120a, 0xffb040, 0xfff0d0, 0xff8a7a), 'ember',
    'A fox kit whose tail tip smoulders like a coal. Loves warm stones and cooking fires.'),
  K('puddlepup', 'Puddlepup', 'otter', 'tide', 'gather', 'shy', ['beach'], 1.0, 32, 6, 1.1, pal(0x3a8ad8, 0xd8f0ff, 0x1a4a8a, 0x10283a, 0x8ae4ff, 0xffffff, 0x9ad0ff), 'tide',
    'Splashes in tide pools and fetches berries for anyone who shares a fish.'),
  K('mossmunk', 'Mossmunk', 'squirrel', 'leaf', 'gather', 'shy', ['meadow', 'forest'], .95, 28, 6, 1.3, pal(0x6aa83a, 0xe8f4c8, 0x3a6a1a, 0x22380e, 0xc8ff7a, 0xf4ead6, 0xffb0a0), 'leaf',
    'Its bushy tail is a living fern. Buries seeds everywhere and forgets half of them, so forests grow.'),
  K('pebblepaw', 'Pebblepaw', 'badger', 'stone', 'mine', 'calm', ['highland'], 1.05, 44, 8, .9, pal(0x8a8478, 0xe4dccc, 0x3a3632, 0x221e1a, 0xffd08a, 0xd8d0c0, 0xd8a090), 'stone',
    'Digs tunnels with stone-hard claws. Happiest with a quarry and a pile of pebbles.'),
  K('zapling', 'Zapling', 'mouse', 'spark', 'weave', 'shy', ['meadow'], .95, 26, 7, 1.45, pal(0xffd23a, 0xfff6d8, 0xff8a1a, 0x3a2a0a, 0xfff07a, 0xffffff, 0xff7a5a), 'spark',
    'A static-charged mouse whose fur stands on end. Spins grass into thread with crackling paws.'),
  K('lumbrook', 'Lumbrook', 'beaver', 'tide', 'chop', 'calm', ['forest', 'beach'], 1.05, 40, 7, .95, pal(0x7a4a2a, 0xe8c89a, 0x3a2414, 0x1e120a, 0x8ae4ff, 0xfff6e0, 0xd89a7a), 'tide',
    'Gnaws a tree down in a minute and stacks the logs neatly. Stream water follows it around.'),
  K('frostmane', 'Frostmane', 'wolf', 'frost', 'guard', 'fierce', ['highland'], 1.12, 52, 10, 1.2, pal(0xd8e8f4, 0xffffff, 0x7aa0c8, 0x2a3a4a, 0xbaf0ff, 0xffffff, 0xa8c8e8), 'frost',
    'Breath like a winter morning. Guards its pack, and your base, from anything that prowls at night.'),
  K('blossoe', 'Blossoe', 'lamb', 'leaf', 'weave', 'shy', ['meadow'], 1.0, 34, 5, 1.0, pal(0xffd0e4, 0xfff4f8, 0xff7ab0, 0x4a2a3a, 0xffe0f0, 0xfff0f4, 0xff9ac0), 'leaf',
    'Wool that blooms with tiny flowers in spring. Sheds soft fibre that weaves into rope and cloth.'),
  K('cindertusk', 'Cindertusk', 'bison', 'ember', 'mine', 'fierce', ['ash'], 1.2, 70, 12, .85, pal(0x3a2420, 0x8a5a3a, 0xff5a1a, 0x120a08, 0xff8a2a, 0xffc890, 0xd86a4a), 'ember',
    'A shaggy bull with lava cracks in its horns. Charges anything near its hot springs.'),
  K('glimmowl', 'Glimmowl', 'snowowl', 'gloom', 'guard', 'calm', ['forest'], 1.0, 38, 9, 1.2, pal(0x6a5aa8, 0xe8e0ff, 0x3a2a6a, 0x1a1430, 0xc8b0ff, 0xfff0c8, 0xb8a0ff), 'gloom',
    'Wakes at dusk; its eyes light the path for lost travellers. Only seen after dark.', { night: 1 }),
  K('thornback', 'Thornback', 'hedgehog', 'leaf', 'dig', 'calm', ['forest', 'highland'], 1.0, 42, 8, .95, pal(0xc8b088, 0xf4e8d0, 0x4a6a2a, 0x2a2018, 0xc8ff8a, 0xf4ead6, 0xffa8a0), 'leaf',
    'Its quills are thorny vines. Roots out ore veins by smell and leaves little gardens behind.'),
  K('tidefin', 'Tidefin', 'axolotl', 'tide', 'gather', 'shy', ['beach'], 1.05, 36, 7, 1.05, pal(0x8ad8e8, 0xf0fcff, 0x2a8aa8, 0x1a3a4a, 0x9af0ff, 0xffffff, 0xff9ac8), 'tide',
    'Smiles all the time. Its gills shimmer like rain on a puddle.'),
  K('sparkhop', 'Sparkhop', 'bunny', 'spark', 'gather', 'shy', ['meadow', 'highland'], 1.0, 30, 8, 1.5, pal(0xfff2c8, 0xffffff, 0xffc81a, 0x4a3a1a, 0xffe85a, 0xffffff, 0xffb070), 'spark',
    'Every hop gives off a tiny crackle. Fast enough to outrun a storm.'),
  K('emberwing', 'Emberwing', 'phoenix', 'ember', 'kindle', 'calm', ['ash'], 1.0, 40, 11, 1.3, pal(0xff5a2a, 0xffd28a, 0xffb02a, 0x4a1a0a, 0xffd04a, 0xfff0a0, 0xff8a5a), 'ember',
    'Nests in warm ash. A single feather keeps a campfire lit all night.'),
  K('ashdrake', 'Ashdrake', 'dragon', 'ember', 'guard', 'fierce', ['crater'], 1.55, 160, 13, 1.0, pal(0x5a2a2a, 0xff9a4a, 0xff5a1a, 0x1a0a0a, 0xffa030, 0xffd8a0, 0xff7a4a), 'ember',
    'The old guardian of the smoking crater. Win its trust and the whole island calms.', { alpha: 1, legend: 1 }),
];
export const GLOOMLING = K('gloomling', 'Gloomling', 'bat', 'gloom', 'guard', 'fierce', ['any'], .9, 30, 8, 1.35, pal(0x2a1a3a, 0x5a3a7a, 0x8a5aff, 0x0a0612, 0xc8a0ff, 0x8a7aa0, 0xa070ff), 'gloom',
  'Shadows that wake at night and flee from firelight.', { night: 1, hostile: 1 });
export const byId = Object.fromEntries([...SPECIES, GLOOMLING].map(s => [s.id, s]));

export const BIOMES = {
  beach: { n: 'Saltglass Shore', spawn: [['puddlepup', 5], ['tidefin', 4], ['lumbrook', 2]], lv: [1, 4] },
  meadow: { n: 'Hearthmeadow', spawn: [['mossmunk', 4], ['blossoe', 4], ['zapling', 3], ['emberkit', 2], ['sparkhop', 3]], lv: [1, 5] },
  forest: { n: 'Whisperwood', spawn: [['mossmunk', 3], ['lumbrook', 3], ['thornback', 3], ['glimmowl', 3]], lv: [3, 8] },
  highland: { n: 'Greyback Ridge', spawn: [['pebblepaw', 5], ['frostmane', 3], ['thornback', 2], ['sparkhop', 2]], lv: [5, 11] },
  ash: { n: 'Cinderfields', spawn: [['cindertusk', 3], ['emberwing', 3], ['emberkit', 3]], lv: [8, 14] },
  crater: { n: 'The Smoking Crater', spawn: [['emberwing', 2], ['cindertusk', 2]], lv: [12, 16] },
};

/* inventory items */
export const ITEMS = {
  wood: { n: 'Wood', i: '🪵' }, stone: { n: 'Stone', i: '🪨' }, fiber: { n: 'Fibre', i: '🌾' }, berry: { n: 'Berries', i: '🫐', eat: 10 },
  ore: { n: 'Ember Ore', i: '🔶' }, roast: { n: 'Roast Berries', i: '🥧', eat: 32, heal: 10 }, bond: { n: 'Bond Stone', i: '🔵' },
  great: { n: 'Great Bond Stone', i: '🟣' }, salve: { n: 'Herb Salve', i: '🧴', heal: 45 }, axe: { n: 'Stone Axe', i: '🪓' },
  pick: { n: 'Stone Pick', i: '⛏' }, spear: { n: 'Ember Spear', i: '🔱' },
};
// craft anywhere (hands) or at a workbench / campfire
export const RECIPES = [
  { id: 'bond', n: 'Bond Stone', need: { stone: 2, fiber: 1 }, out: 3, at: null, tx: 'Throw at a weakened Kindling (Q) to befriend it.' },
  { id: 'axe', n: 'Stone Axe', need: { wood: 3, stone: 2, fiber: 1 }, out: 1, at: null, tx: 'Chops trees twice as fast. Hits harder.', tool: 1 },
  { id: 'pick', n: 'Stone Pick', need: { wood: 3, stone: 3, fiber: 1 }, out: 1, at: null, tx: 'Breaks rocks twice as fast. Needed for ember ore.', tool: 1 },
  { id: 'salve', n: 'Herb Salve', need: { fiber: 2, berry: 3 }, out: 1, at: null, tx: 'Heals you and your lead Kindling (H).' },
  { id: 'great', n: 'Great Bond Stone', need: { stone: 2, ore: 1, fiber: 1 }, out: 2, at: 'bench', tx: 'Twice as likely to work. For strong and alpha Kindlings.' },
  { id: 'spear', n: 'Ember Spear', need: { wood: 4, ore: 3, fiber: 2 }, out: 1, at: 'bench', tx: 'A long reach and a fiery hit.', tool: 1 },
  { id: 'roast', n: 'Roast Berries', need: { berry: 3 }, out: 1, at: 'campfire', tx: 'A filling meal that also heals (R to eat).' },
];
/* buildings: size in grid cells (2 m), cost, light radius, what they unlock */
export const BUILD = [
  { id: 'campfire', n: 'Campfire', cost: { wood: 5, stone: 3 }, w: 1, d: 1, light: 9, tx: 'Your base heart. Light keeps Gloomlings away; cook here.' },
  { id: 'bench', n: 'Workbench', cost: { wood: 8, stone: 4 }, w: 1, d: 1, tx: 'Craft great bond stones and the ember spear.' },
  { id: 'den', n: 'Kindling Den', cost: { wood: 10, fiber: 6 }, w: 2, d: 2, tx: 'Kindlings sent home live and work here (6 per den).' },
  { id: 'lumber', n: 'Lumber Post', cost: { wood: 8, stone: 2 }, w: 1, d: 1, tx: 'Choppers bring wood here.' },
  { id: 'quarry', n: 'Quarry Pit', cost: { stone: 8, wood: 2 }, w: 1, d: 1, tx: 'Miners and diggers bring stone and ore.' },
  { id: 'garden', n: 'Berry Garden', cost: { wood: 4, berry: 4, fiber: 2 }, w: 1, d: 1, tx: 'Gatherers and weavers tend it.' },
  { id: 'bed', n: 'Straw Bed', cost: { wood: 6, fiber: 6 }, w: 1, d: 1, tx: 'Sleep through the night (E). Heals everyone.' },
  { id: 'wall', n: 'Log Wall', cost: { wood: 3 }, w: 1, d: 0, tx: 'Keeps prowlers out.' },
  { id: 'floor', n: 'Plank Floor', cost: { wood: 2 }, w: 1, d: 1, flat: 1, tx: 'A tidy base.' },
  { id: 'torch', n: 'Torch Post', cost: { wood: 2, fiber: 1 }, w: 0, d: 0, light: 6, tx: 'A small light that Gloomlings avoid.' },
];
export const byBuild = Object.fromEntries(BUILD.map(b => [b.id, b]));

export const GOALS = [
  { id: 'gather', n: 'Gather 10 wood and 6 stone', test: g => g.got.wood >= 10 && g.got.stone >= 6, pts: 100 },
  { id: 'fire', n: 'Build a campfire', test: g => g.built.campfire >= 1, pts: 150 },
  { id: 'catch1', n: 'Befriend your first Kindling', test: g => g.caughtN >= 1, pts: 200 },
  { id: 'bench', n: 'Build a workbench', test: g => g.built.bench >= 1, pts: 150 },
  { id: 'den', n: 'Build a den and send a Kindling home', test: g => g.built.den >= 1 && g.home.length >= 1, pts: 250 },
  { id: 'work', n: 'Get 3 Kindlings working at your base', test: g => g.workingN >= 3, pts: 300 },
  { id: 'six', n: 'Befriend 6 different species', test: g => g.species.size >= 6, pts: 400 },
  { id: 'night', n: 'Survive a night', test: g => g.nights >= 1, pts: 250 },
  { id: 'alpha', n: 'Win the trust of an alpha Kindling', test: g => g.alphas >= 1, pts: 500 },
  { id: 'drake', n: 'Befriend the Ashdrake in the crater', test: g => g.drake, pts: 1000 },
];
export const DIFF = [
  { n: 'RELAXED', mult: 1, time: 1200, wild: .75, gloom: .5, hunger: .7, tok: 3 },
  { n: 'NORMAL', mult: 1.25, time: 900, wild: 1, gloom: 1, hunger: 1, tok: 4 },
  { n: 'HARD', mult: 1.6, time: 720, wild: 1.3, gloom: 1.6, hunger: 1.3, tok: 6 },
];
export const DAY_SEC = 300;   // one full day in real seconds (morning start)

// level-scaled stats for a Kindling instance
export function mkKin(sp, lv, o = {}) {
  const S = byId[sp], k = { sp, lv, xp: 0, alpha: !!o.alpha, nick: '', work: S.work };
  k.max = Math.round((S.hp + lv * S.hp * .16) * (k.alpha ? 2.2 : 1)); k.hp = k.max; k.atk = Math.round(S.atk + lv * S.atk * .14) * (k.alpha ? 1.4 : 1);
  return k;
}
export const xpNeed = lv => 20 + lv * 14;
