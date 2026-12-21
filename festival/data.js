// LANTERN STREET — authored data: difficulty table, the six neighbours and their phase dialogue, quests, cardboard parts,
// the four costumes with their battle abilities, the shadow creatures, the street's four lantern districts and their
// encounters, porches, pumpkins, hidden stashes and the shops. Everything here is original writing for this game.

// clock: seconds until the parade · hp/dmg: foe multipliers · great/good: timing half-windows (s) · knot: seconds of steady beam
// marker: 2 = objective marker always, 1 = story goals and places a neighbour told you about, 0 = none (sparkles only up close)
export const DIFF=[
 {n:'EASY',clock:840,hp:.75,dmg:.7,great:.10,good:.22,knot:1.4,marker:2,pts:1,heroHp:52},
 {n:'NORMAL',clock:660,hp:1,dmg:1,great:.07,good:.16,knot:2,marker:1,pts:1.3,heroHp:46},
 {n:'HARD',clock:480,hp:1.3,dmg:1.3,great:.045,good:.11,knot:2.6,marker:0,pts:1.7,heroHp:42},
];

// ---------------------------------------------------------------- districts: each has four post lanterns and a shadow pack
export const ZONES=[
 {k:'gate',n:'GATE END',z0:12.2,z1:40,c:[0,19]},
 {k:'row',n:'WORKSHOP ROW',z0:-6.5,z1:12.2,c:[0,4]},
 {k:'canal',n:'CANAL CORNER',z0:-26.2,z1:-6.5,c:[-1,-16.5]},
 {k:'plaza',n:'BELL PLAZA',z0:-60,z1:-26.2,c:[-3,-29]},
];
export const POSTS=[[-4.6,23,0],[4.6,22.6,0],[-4.6,17.6,0],[4.6,15.8,0],[-4.6,10.6,1],[4.6,10.2,1],[-4.6,1.5,1],[4.6,1.8,1],
 [-4.6,-8.4,2],[4.6,-17,2],[-4.6,-19.8,2],[4.6,-23.6,2],[-8,-27,3],[5.4,-31,3],[-13,-31.8,3],[1,-36.4,3]];
export const ZONE_OF=z=>{for(let i=0;i<ZONES.length;i++)if(z>=ZONES[i].z0&&z<ZONES[i].z1)return i;return 3;};

// shadow packs: foes list (the first is the leader drawn on the street); zone = district they keep dark
export const PACKS=[
 {zone:0,foes:['puff','puff'],n:'TWO PUFFKINS',treats:5},
 {zone:1,foes:['puff','smudge','puff'],n:'A SMUDGE AND ITS PUFFKINS',treats:7},
 {zone:2,foes:['lurk','smudge'],n:'A LURK AND A SMUDGE',treats:8},
 {zone:3,foes:['puff','bellows','puff'],n:'OLD BELLOWS',treats:10},
];
export const BOSS={foes:['puff','snuffer','puff'],n:'THE GRAND SNUFFER',treats:15};

// ---------------------------------------------------------------- cardboard parts (pos = where it lies; src = how you get it)
export const PARTS={
 helm:{n:'BOX HELM',d:'a shoebox with a jam-jar lamp',c:'light',pos:[-8.1,19.4]},
 tube:{n:'TOWER TUBE',d:'a carpet tube wide enough to wear',c:'light',pos:[-12.4,4.4]},
 lid:{n:'LID SHIELD',d:'a round cake-tin lid',c:'light',pos:[-11.2,-18.6]},
 cereal:{n:'CEREAL BOX',d:'a giant cereal box, still smells of honey',c:'robo',pos:[8.3,8.7]},
 cans:{n:'TIN CANS',d:'two clean soup cans for robot arms',c:'robo',src:'post'},
 foil:{n:'FOIL BOWL',d:'a crinkly foil bowl for an antenna dish',c:'robo',src:'cat'},
 carton:{n:'EGG CARTON',d:'an egg carton for dragon scales',c:'drag',pos:[-10,-31.6]},
 plates:{n:'PAPER PLATES',d:'a stack of plates for a dragon jaw',c:'drag',src:'canal'},
 streamer:{n:'STREAMERS',d:'red and gold party streamers for a tail',c:'drag',pos:[-12.1,-16.3],crate:1},
 mask:{n:'SHOEBOX MASK',d:'a sturdy shoebox for an owl face',c:'owl',src:'loaf'},
 duster:{n:'FEATHER DUSTER',d:'a feather duster for an owl chest',c:'owl',pos:[-10,-1.1]},
 brolly:{n:'OLD UMBRELLA',d:'a black umbrella for wings',c:'owl',src:'plaza'},
};

// ---------------------------------------------------------------- costumes: field ability + battle form with four abilities
// ability kinds: one (single target), all (every foe), self. rings: number of timed presses (each GREAT/GOOD adds power).
// pow: damage per ring hit · cost: GLOW · fx: special effect handled in battle.js
export const COSTUMES={
 light:{n:'LIGHTHOUSE',hero:'LIGHTHOUSE KNIGHT',parts:['helm','tube','lid'],field:'BEAM',fieldD:'hold Q to shine: unties gloom knots',hp:1,col:'#ffd27a',
  moves:[{k:'bash',n:'LAMP BASH',d:'Strike one foe with the lamp.',cost:0,pow:10,tgt:'one',rings:1},
   {k:'sweep',n:'BEACON SWEEP',d:'Sweep the beam across every foe.',cost:3,pow:7,tgt:'all',rings:1},
   {k:'wall',n:'KEEPER\'S WALL',d:'Brace: foes hit far softer this round. +2 glow.',cost:0,tgt:'self',rings:1,fx:'guard'},
   {k:'relight',n:'RELIGHT',d:'Rekindle the lamp: heal 14 HP.',cost:2,heal:14,tgt:'self',rings:1,fx:'heal'}]},
 robo:{n:'TIN ROBOT',hero:'TIN TITAN',parts:['cereal','cans','foil'],field:'LIFT',fieldD:'press E at a heavy crate to shove it aside',hp:1.15,col:'#8ad0ff',
  moves:[{k:'piston',n:'PISTON PUNCH',d:'Three quick punches: press on every ring.',cost:0,pow:5,tgt:'one',rings:3},
   {k:'static',n:'STATIC FIELD',d:'Shock every foe; GREAT stuns them for a turn.',cost:3,pow:6,tgt:'all',rings:1,fx:'stun'},
   {k:'overclock',n:'OVERCLOCK',d:'Power up: +50% damage for two turns.',cost:1,tgt:'self',rings:1,fx:'buff'},
   {k:'cannon',n:'BOLT CANNON',d:'Charge and fire: two rings, huge damage.',cost:4,pow:13,tgt:'one',rings:2}]},
 drag:{n:'PAPER DRAGON',hero:'EMBER DRAGON',parts:['carton','plates','streamer'],field:'BREATH',fieldD:'hold Q to breathe warm light: lights pumpkins',hp:1.05,col:'#ff8a5a',
  moves:[{k:'claw',n:'CLAW SWIPE',d:'Two swipes at one foe.',cost:0,pow:6,tgt:'one',rings:2},
   {k:'ember',n:'EMBER BREATH',d:'Scorch every foe and leave them burning.',cost:3,pow:5,tgt:'all',rings:1,fx:'burn'},
   {k:'tail',n:'TAIL WHIP',d:'Knock one foe off balance: cancels a charge.',cost:1,pow:8,tgt:'one',rings:1,fx:'interrupt'},
   {k:'wings',n:'WING SHIELD',d:'Wrap up: halve damage, and blocks scorch the attacker.',cost:0,tgt:'self',rings:1,fx:'guard'}]},
 owl:{n:'NIGHT OWL',hero:'MOON OWL',parts:['mask','duster','brolly'],field:'SIGHT',fieldD:'hold Q to see in the dark: finds hidden treats',hp:.95,col:'#b8a8ff',
  moves:[{k:'talon',n:'TALON DIVE',d:'Dive at one foe; GREAT hits double.',cost:0,pow:9,tgt:'one',rings:1,fx:'crit'},
   {k:'moon',n:'MOONBEAM',d:'A focused beam of moonlight at one foe.',cost:3,pow:19,tgt:'one',rings:1},
   {k:'hoot',n:'HUSH HOOT',d:'Every foe hits 35% softer for two rounds.',cost:2,tgt:'all',rings:1,fx:'weaken'},
   {k:'star',n:'STARLIGHT',d:'Heal 10 HP, +1 glow, clears sticky ink.',cost:2,heal:10,tgt:'self',rings:1,fx:'heal'}]},
};
export const COSTUME_ORDER=['light','robo','drag','owl'];

export const FOES={
 puff:{n:'PUFFKIN',hp:18,atk:5,moves:['SNUFF','PUFF-PUFF']},
 smudge:{n:'SMUDGE',hp:26,atk:6,moves:['SPLAT','INK GRAB']},
 lurk:{n:'LURK',hp:24,atk:6,moves:['POUNCE','DOUBLE SWIPE']},
 bellows:{n:'OLD BELLOWS',hp:46,atk:7,moves:['GUST','BIG HUFF']},
 snuffer:{n:'GRAND SNUFFER',hp:120,atk:8,moves:['SNUFF OUT','WICK RAIN','THE CUP COMES DOWN']},
};
export const HERO_GLOW=[2,6]; // start, max

// ---------------------------------------------------------------- porches (knock for treats; some take a letter)
// x,z of the porch front; side -1 = west houses (porch faces +x), 1 = east (faces -x); t = treats behind the door
export const PORCHES=[
 {x:-5.95,z:27,side:-1,t:3,who:'the Abara family'},{x:5.95,z:26,side:1,t:2,who:'Mrs Lindqvist',letter:1},
 {x:-5.95,z:8.4,side:-1,t:3,who:'the twins'},{x:5.95,z:13.1,side:1,t:2,who:'Mr Pell',letter:1},
 {x:-5.95,z:-5,side:-1,t:4,who:'Auntie Rosa'},{x:5.95,z:-5.9,side:1,t:2,who:'the Okoro family',letter:1},
 {x:-5.95,z:-11.2,side:-1,t:3,who:'old Mr Brandt'},{x:-5.95,z:-24,side:-1,t:3,who:'the Vale sisters'},
];
export const PUMPKINS=[[-5.4,5.6],[5.3,-8.2],[-5.4,-14.4],[-12.4,-29.4],[4.6,-33.6]];
export const STASHES=[[-13.4,1.2],[5.6,27.6],[-6.9,20.9],[-12.9,-34.8],[3.8,-12.6]];
export const CANDIES=[[-2,25],[3,21],[-3,15],[2,12.5],[-1.5,7],[3.2,3],[-3.5,-1],[1.5,-4.5],[-11,3],[-2.5,-10],[2.6,-13],[-8.5,-17.5],[-2,-21],[2.8,-24.5],[-6,-29],[-1,-33],[-9.5,-35],[4,-28.5],[9.8,4.2],[-7.5,18.6]];
export const CRATE={x:-12.1,z:-16.3};
export const CAT={x:-1.4,z:-36.4};

// ---------------------------------------------------------------- shops (treats)
export const SHOP={
 fern:[{k:'dumpling',n:'HOT DUMPLING',d:'Battle item: heal 20 HP.',cost:3,max:5}],
 sol:[{k:'bun',n:'HONEY BUN',d:'Battle item: +3 glow.',cost:3,max:5}],
 teo:[{k:'tape',n:'DOUBLE TAPE',d:'Every costume: +8 max HP and +15% damage.',cost:[6,10,14],max:3}],
};

// ---------------------------------------------------------------- neighbours
// phases used to pick lines: 0 = before the first costume, 1 = costume built, 2 = Snuffer beaten. A neighbour's quest lines
// (offer / waiting / done) take priority over phase lines. Effects: hint:<part>, blueprint, quest:<id>, shop.
export const RES={
 fern:{n:'GRANNY FERN',role:'dumpling stall',col:'#c86a9a',home:[-3.4,11.2],shop:'fern',
  meet:[['Oh! Wren, dear. Look at my street. Not one lantern burning, and the parade starts on the bell!'],
   ['Shadow creatures drifted down the chimneys and huffed out every flame. A Puffkin, a Smudge, worse ones down by the canal.'],
   ['Teodor in the workshop always has a plan. And when you need a hot dumpling, I sell them for treats. Three a piece.'],],
  lines:[[['I put the recycling out behind my stall. Plenty of good boxes back there.','hint:helm'],['Knock on doors, dear. Folk still hand out treats in the dark.'],['Mind the puddles by the canal steps.']],
   [['My word, look at you! Go on then, chase them off, one corner at a time.'],['Every corner you clear lights its lanterns again. The big one sits on the loft roof.']],
   [['Listen to that! The whole street humming again. Dumpling? Fresh and hot!'],['Ring the bell in the plaza when you\'re ready. The parade waits for you.']]]},
 teo:{n:'TEODOR',role:'lantern maker',col:'#5aa06a',home:[8.3,7.4],shop:'teo',
  meet:[['Wren! Mind the glue, it is still wet. You want to fight shadows? Not in a jumper, you don\'t.'],
   ['A costume, made properly, becomes the real thing when the dark comes close. Cardboard is very brave that way.'],
   ['Start with a lighthouse. A box helm with a lamp, a tower tube, a round shield. Bring the parts to my workbench.','blueprint'],],
  lines:[[['That carpet tube in the courtyard by the well would make a fine tower.','hint:tube'],['Any three matching parts make a costume. I have plans for a robot, a dragon, an owl.'],['A lighthouse does not fight the dark. It just refuses to go out.']],
   [['There is a knot of gloom on the loft stairs. Only a lighthouse beam unties it. Hold Q and keep it steady.'],['Bring me treats and I will double-tape your costumes. Stronger, and they hit harder.'],['The cereal box in my scrap pile? Take it. A robot needs a chest.','hint:cereal']],
   [['I have never seen the loft so bright. Ring the bell, Wren.']]]},
 juno:{n:'JUNO',role:'neighbour, age seven',col:'#e8b830',home:[3.75,-5.2],quest:'canal',
  meet:[['Shh. I\'m being sad. My fish lantern won\'t glow and a Lurk hissed at it.'],
   ['If someone chased the shadows away from Canal Corner, I would give them my paper plates. They make good dragon jaws.','quest:canal'],],
  lines:[[['When you fight, wait for the ring to get small, then press. My brother taught me.'],['I saw a round lid on the canal steps. Shields are round. Just saying.','hint:lid']],
   [['Woah. You look like a real costume. Can I be your sidekick?'],['The Lurk is fast. It hits twice. Block both!']],
   [['MY FISH IS GLOWING! LOOK AT IT GO!'],['Ring the bell, ring the bell, ring the bell!']]]},
 bert:{n:'BERTRAM',role:'the postman',col:'#4a7ac8',home:[2.4,27.4],quest:'post',
  meet:[['Evening, young Wren. Can\'t read an address in this murk, and I\'ve three letters still to go.'],
   ['Would you drop them off? Doors with a red ribbon on the porch. I\'ll make it worth your while: I found two soup cans.','quest:post'],],
  lines:[[['Red ribbons on the porch rail. Knock and hand it over.'],['Rain or shadow, the post goes through.']],[['A costume! Splendid. The post goes through, and so do you.']],[['Lovely evening for a parade, now.']]]},
 mira:{n:'MIRA',role:'gardener',col:'#6ab04a',home:[-9.2,2.9],quest:'cat',
  meet:[['Have you seen Pickle? My cat. Orange, a bell on his collar. He bolted when the lanterns went out.'],
   ['He always runs toward the plaza when he\'s scared. Bring him home and you can have my foil bowl, it\'s perfect for antennas.','quest:cat'],],
  lines:[[['Pickle likes high places and quiet corners. Listen for his bell.'],['There is a feather duster on my laundry line. Owls need chests, apparently.','hint:duster']],[['That costume is marvellous. Pickle would hide from it.']],[['The garden looks lovely in lantern light.']]]},
 sol:{n:'SOL',role:'the baker',col:'#e08a40',home:[3.5,19.6],shop:'sol',quest:'loaf',
  meet:[['Wren! A honey bun for the road? They cost treats, mind, even for you. Three a bun. Restores your glow.'],
   ['And a favour: take this warm loaf to Old Ivo by the clock tower. He forgets to eat when he\'s worried. I\'ll give you my best shoebox.','quest:loaf'],],
  lines:[[['The clock tower is at the far end, in the plaza.'],['Pumpkins along the street want lighting. A dragon could do it, if you knew one.']],[['Ha! I\'d know that cardboard anywhere.'],['Light the pumpkins with dragon breath and folk leave treats inside.']],[['Buns for the parade! Buns for everyone!']]]},
 ivo:{n:'OLD IVO',role:'clockkeeper',col:'#a08ad0',home:[-1.4,-33.6],quest:'plaza',
  meet:[['The clock still runs, at least. When the hands reach the top, the parade begins, lit or not.'],
   ['Old Bellows squats in my plaza and huffs at every flame. Chase him off and you may have my umbrella. Owls need wings.','quest:plaza'],],
  lines:[[['The Grand Snuffer sits on the loft roof. Each corner of the street you light makes it weaker.','hint:brolly'],['An egg carton under the plaza bench. Dragons are mostly egg cartons, you know.','hint:carton']],
   [['The Snuffer brings its cup down slowly. Hit it hard while it\'s raised, or knock it off balance.'],['Each lit corner makes it weaker. Go on.']],[['A fine night. I shall ring the hour myself... no, you ring it.']]]},
};
export const RES_ORDER=['fern','teo','juno','bert','mira','sol','ivo'];

// quests: giver, reward part + treats, lines when waiting / when handing in
export const QUESTS={
 post:{giver:'bert',n:'Deliver Bertram\'s 3 letters',part:'cans',treats:6,wait:'Still two to go? Red ribbons on the porch rail.',done:'All delivered! Here are the soup cans, and something sweet.'},
 cat:{giver:'mira',n:'Find Mira\'s cat Pickle',part:'foil',treats:6,wait:'No sign of him? Try the plaza.',done:'PICKLE! Oh, you silly thing. Thank you, Wren. The foil bowl is yours.'},
 loaf:{giver:'sol',n:'Take Sol\'s loaf to Old Ivo',part:'mask',treats:5,wait:'Ivo is by the clock tower, in the plaza.',done:'He ate it? Good. Here, the shoebox. Make something wise.'},
 canal:{giver:'juno',n:'Clear the shadows from Canal Corner',part:'plates',treats:5,wait:'The Lurk is still down by the canal. I can hear it.',done:'You did it! Here, my plates. Make a dragon. A BIG one.'},
 plaza:{giver:'ivo',n:'Chase Old Bellows from the plaza',part:'brolly',treats:8,wait:'Bellows is still puffing about my plaza.',done:'Splendid. Take the umbrella, and my thanks.'},
};
export const QUEST_ORDER=['post','cat','loaf','canal','plaza'];
