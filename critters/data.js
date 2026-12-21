// HARBOR PALS — game data: elements and their matchups, moves, the twelve species (six evolution pairs), items, the route
// encounter tables, the CPU trainers and the lighthouse gym keeper. Everything here is original to Pixel Arcade.

/* ---------------- elements ---------------- */
export const TYPES={
 tide:{n:'TIDE',c:'#3fa9f5',i:'≈'},ember:{n:'EMBER',c:'#ff7a2a',i:'▲'},leaf:{n:'LEAF',c:'#5cc84a',i:'♣'},
 spark:{n:'SPARK',c:'#f5cf2a',i:'ϟ'},stone:{n:'STONE',c:'#a8957a',i:'◆'},gale:{n:'GALE',c:'#9ad2f2',i:'≋'},plain:{n:'PLAIN',c:'#c9c0b4',i:'●'}};
// attacker -> defender multipliers (missing = 1)
const CH={
 tide:{ember:2,stone:2,tide:.5,leaf:.5},
 ember:{leaf:2,ember:.5,tide:.5,stone:.5},
 leaf:{tide:2,stone:2,leaf:.5,ember:.5,gale:.5},
 spark:{tide:2,gale:2,spark:.5,leaf:.5,stone:.5},
 stone:{ember:2,gale:2,stone:.5,leaf:.5},
 gale:{leaf:2,spark:.5,stone:.5},
 plain:{stone:.5}};
export const eff=(atk,def)=>(CH[atk]&&CH[atk][def])||1;

/* ---------------- moves: power, accuracy, effect ---------------- */
// fx: the move animation family; eff: 'burn' | 'stun' | 'atk+' | 'def+' | 'def-' | 'spd+' | 'heal' | 'drain'
export const MOVES={
 bonk:{n:'Bonk',t:'plain',p:40,a:100,fx:'bump'},
 nuzzle:{n:'Brave Nuzzle',t:'plain',p:0,a:100,fx:'buff',e:'atk+',d:'Raises attack.'},
 glare:{n:'Big Glare',t:'plain',p:0,a:95,fx:'glare',e:'def-',d:'Lowers the foe\'s defence.'},
 spritz:{n:'Spritz',t:'tide',p:40,a:100,fx:'jet'},
 swell:{n:'Swell Slam',t:'tide',p:80,a:90,fx:'wave'},
 mist:{n:'Sea Mist',t:'tide',p:0,a:100,fx:'heal',e:'heal',d:'Restores a third of HP.'},
 flick:{n:'Ember Flick',t:'ember',p:40,a:100,fx:'fireball',e:'burn',c:.1},
 kiln:{n:'Kiln Blast',t:'ember',p:85,a:90,fx:'blast',e:'burn',c:.2},
 warm:{n:'Warm Up',t:'ember',p:0,a:100,fx:'buff',e:'atk+',d:'Raises attack.'},
 leaf:{n:'Leaf Toss',t:'leaf',p:40,a:100,fx:'leaves'},
 sap:{n:'Sap Sip',t:'leaf',p:55,a:100,fx:'drain',e:'drain',d:'Heals half the damage dealt.'},
 root:{n:'Root Slam',t:'leaf',p:85,a:90,fx:'roots'},
 zap:{n:'Zap',t:'spark',p:40,a:100,fx:'bolt',e:'stun',c:.1},
 coil:{n:'Thunder Coil',t:'spark',p:85,a:90,fx:'storm',e:'stun',c:.2},
 charge:{n:'Static Fluff',t:'spark',p:0,a:100,fx:'buff',e:'spd+',d:'Raises speed.'},
 pebble:{n:'Pebble Pelt',t:'stone',p:45,a:100,fx:'rocks'},
 slide:{n:'Rockslide',t:'stone',p:85,a:90,fx:'slide'},
 harden:{n:'Shell Up',t:'stone',p:0,a:100,fx:'buff',e:'def+',d:'Raises defence.'},
 gust:{n:'Gust',t:'gale',p:40,a:100,fx:'wind'},
 dive:{n:'Dive Bomb',t:'gale',p:80,a:95,fx:'dive'},
 tailwind:{n:'Tailwind',t:'gale',p:0,a:100,fx:'buff',e:'spd+',d:'Raises speed.'}};

/* ---------------- species ----------------
   base stats hp/atk/def/spd; learn: [level, move]; evo: [species, level]; rig: PAL_RIGS key; eye: iris colour; cry: voice pitch */
export const SPECIES={
 drizzlet:{n:'Drizzlet',t:'tide',b:[46,48,46,52],learn:[[1,'bonk'],[1,'spritz'],[6,'mist'],[9,'swell']],evo:['torrentail',8],eye:0x173a6a,cry:1.5,
  d:'A raindrop pup. It curls its crest into a wave when it is pleased.'},
 torrentail:{n:'Torrentail',t:'tide',b:[72,76,68,70],learn:[[1,'bonk'],[1,'spritz'],[6,'mist'],[8,'swell']],eye:0x0f2d58,cry:.9,
  d:'Its frothy back sail ripples like surf. It races the tide along the sea wall.'},
 emberbug:{n:'Emberbug',t:'ember',b:[42,54,42,50],learn:[[1,'bonk'],[1,'flick'],[6,'warm'],[9,'kiln']],evo:['kilnback',8],eye:0x3a1606,cry:1.8,
  d:'It lights the way for lost walkers with the warm bulb on its antenna.'},
 kilnback:{n:'Kilnback',t:'ember',b:[78,80,76,44],learn:[[1,'bonk'],[1,'flick'],[6,'warm'],[8,'kiln']],eye:0x2a1004,cry:.6,
  d:'Bakers once fired bread in its shell. It puffs a smoke ring when it is content.'},
 sproutle:{n:'Sproutle',t:'leaf',b:[50,46,50,44],learn:[[1,'bonk'],[1,'leaf'],[6,'sap'],[9,'root']],evo:['thicketusk',8],eye:0x2a1a0c,cry:1.3,
  d:'It digs tunnels under the meadow. The sprout on its head shows where it is.'},
 thicketusk:{n:'Thicketusk',t:'leaf',b:[82,80,74,46],learn:[[1,'bonk'],[1,'leaf'],[6,'sap'],[8,'root']],eye:0x1e1208,cry:.55,
  d:'Moss grows thick on its back. Small birds nest among its leaf blades.'},
 fizzbulb:{n:'Fizzbulb',t:'spark',b:[40,50,40,62],learn:[[1,'bonk'],[1,'zap'],[6,'charge'],[9,'coil']],evo:['stormantle',8],eye:0x2a2408,cry:2.1,
  d:'It drifts toward harbour lamps at night and hums along with the wires.'},
 stormantle:{n:'Stormantle',t:'spark',b:[66,80,60,86],learn:[[1,'bonk'],[1,'zap'],[6,'charge'],[8,'coil']],eye:0x10122a,cry:1.0,
  d:'It glides ahead of summer storms, its wing edges crackling.'},
 cobblin:{n:'Cobblin',t:'stone',b:[48,50,62,34],learn:[[1,'bonk'],[1,'pebble'],[6,'harden'],[9,'slide']],evo:['basticlaw',8],eye:0x1a1410,cry:1.1,
  d:'It borrows a loose cobblestone for a shell and swaps it when it grows.'},
 basticlaw:{n:'Basticlaw',t:'stone',b:[80,84,92,38],learn:[[1,'bonk'],[1,'pebble'],[6,'harden'],[8,'slide']],eye:0x120c08,cry:.5,
  d:'Its tower shell was a lookout once. Its windows glow when it is ready to fight.'},
 gustling:{n:'Gustling',t:'gale',b:[42,48,40,60],learn:[[1,'bonk'],[1,'gust'],[6,'tailwind'],[9,'dive']],evo:['galeon',8],eye:0x14202e,cry:2.3,
  d:'A puffball chick that rides sea breezes and tumbles when the wind stops.'},
 galeon:{n:'Galeon',t:'gale',b:[66,82,60,88],learn:[[1,'bonk'],[1,'gust'],[6,'tailwind'],[8,'dive']],eye:0x0e1628,cry:1.2,
  d:'It soars over the lighthouse on long hooked wings and dives faster than a gull.'}};
export const ORDER=['drizzlet','torrentail','emberbug','kilnback','sproutle','thicketusk','fizzbulb','stormantle','cobblin','basticlaw','gustling','galeon'];
export const STARTERS=['drizzlet','emberbug','sproutle'];
export const RIG={drizzlet:'drizzlet',torrentail:'torrentail',emberbug:'emberbug',kilnback:'kilnback',sproutle:'sproutle',thicketusk:'thicketusk',
 fizzbulb:'fizzbulb',stormantle:'stormantle',cobblin:'cobblin',basticlaw:'basticlaw',gustling:'gustling',galeon:'galeon'};

/* ---------------- stats ---------------- */
export const xpNeed=L=>8+L*7;
export function stats(sp,L){const b=SPECIES[sp].b;return{hp:Math.round(b[0]*(L+6)/11+L*2+6),atk:Math.round(b[1]*(L+6)/11),def:Math.round(b[2]*(L+6)/11),spd:Math.round(b[3]*(L+6)/11)};}
export function movesAt(sp,L){const m=SPECIES[sp].learn.filter(([l])=>l<=L).map(([,k])=>k);return m.slice(-4);}
let UID=1;
export function makePal(sp,L,o={}){const s=stats(sp,L);return{uid:UID++,sp,lvl:L,xp:0,hp:s.hp,max:s.hp,moves:movesAt(sp,L),st:null,stT:0,met:o.met||'',nick:o.nick||'',caught:o.caught||0,mods:{atk:0,def:0,spd:0}};}
export function refresh(p){const s=stats(p.sp,p.lvl),d=s.hp-p.max;p.max=s.hp;p.hp=Math.max(p.hp>0?1:0,Math.min(s.hp,p.hp+Math.max(0,d)));}
export const S=p=>stats(p.sp,p.lvl);

/* ---------------- items ---------------- */
export const ITEMS={
 cap:{n:'Shellcap',d:'A clam capsule. Throw it at a weakened wild pal to befriend it.',price:20,i:'◒'},
 tonic:{n:'Kelp Tonic',d:'Restores 30 HP to one pal.',price:15,i:'✚',heal:30},
 super:{n:'Pearl Tonic',d:'Restores 80 HP to one pal.',price:40,i:'✚',heal:80},
 revive:{n:'Lantern Tea',d:'Wakes a fainted pal with half its HP.',price:60,i:'☕'}};

/* ---------------- routes: wild pals in the tall grass ----------------
   day / night tables of [species, weight]; level range by difficulty */
export const ROUTES={
 dunes:{n:'DUNE PATH',day:[['drizzlet',4],['gustling',4],['cobblin',2],['emberbug',1]],night:[['drizzlet',3],['fizzbulb',2],['cobblin',3],['emberbug',2]],lv:[[2,4],[3,5],[4,6]]},
 meadow:{n:'MEADOW LANE',day:[['sproutle',4],['gustling',2],['emberbug',3],['fizzbulb',1]],night:[['sproutle',2],['fizzbulb',4],['emberbug',3],['cobblin',1]],lv:[[2,4],[3,6],[4,7]]},
 cliffs:{n:'CLIFF WALK',day:[['cobblin',4],['gustling',3],['emberbug',2],['drizzlet',1],['galeon',.25]],night:[['cobblin',3],['fizzbulb',3],['emberbug',2],['stormantle',.25]],lv:[[3,5],[4,7],[6,9]]}};

/* ---------------- CPU trainers ----------------
   pos/yaw on the map; team [species, level offset by difficulty base]; look: palette overrides for the trainer rig */
const P=(skin,hair,jacket,shorts,cap,sole,bag,trim)=>[skin,hair,jacket,shorts,cap,sole,bag,trim];
export const TRAINERS=[
 {id:'rook',n:'Deckhand Rook',route:'dunes',x:-52,z:-2,yaw:Math.PI*.5,team:[['gustling',0],['drizzlet',1]],lv:[3,4,6],pay:60,
  look:P(0xe8b48c,0x1a1a1a,0x2a4a8a,0x6a5a40,0x1a3060,0x222222,0x8a6a40,0xffffff),cap:1,
  hi:'Ahoy! Nobody crosses my dunes without a battle!',lose:'Washed out... you sail well.'},
 {id:'wren',n:'Picnicker Wren',route:'meadow',x:6,z:-58,yaw:Math.PI,team:[['sproutle',0],['emberbug',0],['fizzbulb',1]],lv:[3,5,6],pay:80,
  look:P(0xffd8b8,0xd87a30,0xf2c040,0x3a6a3a,0xffffff,0xffffff,0xc84a4a,0xffffff),cap:0,
  hi:'My pals ate all my sandwiches. Now they want a battle!',lose:'Okay, okay! Picnic is over.'},
 {id:'bram',n:'Climber Bram',route:'cliffs',x:46,z:-6,yaw:-Math.PI*.5,team:[['cobblin',0],['emberbug',1],['gustling',1]],lv:[4,6,8],pay:100,
  look:P(0xb07850,0x302018,0x8a4a2a,0x3a3a3a,0x6a7a40,0x333333,0x5a7a3a,0xeeeeee),cap:1,
  hi:'The view from up here is great. My team is greater!',lose:'That was a steep fall...'},
 {id:'lumi',n:'Night Watcher Lumi',route:'cliffs',x:60,z:14,yaw:Math.PI,team:[['fizzbulb',1],['drizzlet',1],['cobblin',2]],lv:[5,7,9],pay:120,
  look:P(0xf2d0c0,0x5a3a8a,0x3a3a6a,0x2a2a3a,0x2a2a4a,0x111111,0x8a6ad8,0xffe080),cap:1,
  hi:'I keep watch for the keeper. Show me you are worthy!',lose:'Go on. The keeper is waiting.'}];
export const LEADER={id:'isolde',n:'Keeper Isolde',x:66,z:24,yaw:Math.PI*.75,team:[['gustling',0],['fizzbulb',1],['torrentail',2]],lv:[6,8,10],pay:300,
 look:P(0xe0b090,0xe8e8f0,0x203a5a,0x203a5a,0x203a5a,0x111111,0xc8a040,0xe8c050),cap:1,
 hi:'The light guides every ship home. Let us see if it guides you to victory!',lose:'What a bright battle! Take the Beacon Badge.'};
// townsfolk walking the harbour (no battles)
export const FOLK=[{x:-6,z:4,look:P(0xffd2b0,0x8a5a2a,0xd84a6a,0x3a3a5a,0,0xffffff,0x6a8ad8,0xffffff)},{x:12,z:-12,look:P(0xc89070,0x111111,0x6ab04a,0x5a4a3a,0,0x333333,0xd8a040,0xffffff)},
 {x:-20,z:-8,look:P(0xf0c8a8,0xb0b0b0,0x8a6aa8,0x4a4a4a,0,0x222222,0x8a8a8a,0xffffff)}];
