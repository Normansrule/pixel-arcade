// KART GRAND PRIX — static game data: drivers, kart parts, items, cups and courses.
// Every name and design here is original to Pixel Arcade.

/* ---------- drivers: 8 characters in 3 weight classes ---------- */
export const CLASS={
 light:{n:'LIGHT',spd:2,acc:5,wgt:1,hdl:5,trc:4,mt:4.5},
 mid:{n:'MIDDLE',spd:3.5,acc:3.5,wgt:3,hdl:3.5,trc:3,mt:3},
 heavy:{n:'HEAVY',spd:5,acc:2,wgt:5,hdl:2,trc:2,mt:2}};
export const CHARS=[
 {id:'rio',n:'RIO',kind:'HUMAN',cls:'light',kart:0xff7a2a,acc:0xffd23a,vic:'bounce',blurb:'Skate-park prodigy with headphones on. Rockets off the line.'},
 {id:'nova',n:'NOVA-7',kind:'ROBOT',cls:'light',kart:0xeef2f8,acc:0x2ad0ff,vic:'wave',blurb:'Curious little test drone. Perfect grip, zero fear.'},
 {id:'gloop',n:'GLOOP',kind:'MONSTER',cls:'light',kart:0x5aff6a,acc:0xff4a9a,vic:'spin',blurb:'One eye, no bones. Squeezes through every gap.'},
 {id:'vexa',n:'VEXA',kind:'HUMAN',cls:'mid',kart:0x7a2aff,acc:0xff3a8a,vic:'pump',blurb:'Night-street ace in mirror shades. Drifts like a rumour.'},
 {id:'skitter',n:'SKITTER',kind:'MONSTER',cls:'mid',kart:0x2a8a9a,acc:0xffd23a,vic:'arms',blurb:'Four-eyed beetle with a sixth sense for shortcuts.'},
 {id:'brass',n:'BRASS',kind:'HUMAN',cls:'heavy',kart:0x2a6a3a,acc:0xd8b070,vic:'salute',blurb:'Old barnstorming pilot. Leans on rivals and laughs about it.'},
 {id:'torq',n:'TORQ',kind:'ROBOT',cls:'heavy',kart:0xffb21e,acc:0x1a1c22,vic:'flex',blurb:'Construction mech on a day off. Top speed is a lifestyle.'},
 {id:'magmor',n:'MAGMOR',kind:'MONSTER',cls:'heavy',kart:0x3a2a2a,acc:0xff6a1a,vic:'arms',blurb:'Walking volcano. Shrugs off bumps and melts the asphalt.'}];

/* ---------- kart parts ---------- */
export const BODIES=[
 {id:'std',n:'STANDARD KART',spd:0,acc:0,wgt:0,hdl:0,trc:0,mt:0},
 {id:'bike',n:'HOVER BIKE',spd:-.25,acc:.75,wgt:-1,hdl:1.25,trc:-.5,mt:1},
 {id:'buggy',n:'DUNE BUGGY',spd:-.25,acc:-.25,wgt:1.25,hdl:-.5,trc:1.75,mt:-.25}];
export const WHEELS=[
 {id:'std',n:'STANDARD',spd:0,acc:0,wgt:0,hdl:0,trc:0,mt:0},
 {id:'slick',n:'SLICK',spd:1,acc:-.5,wgt:0,hdl:.5,trc:-1.5,mt:0},
 {id:'monster',n:'MONSTER',spd:-.5,acc:-.5,wgt:1,hdl:-.5,trc:2,mt:-.5},
 {id:'cyber',n:'CYBER',spd:0,acc:1,wgt:-.5,hdl:0,trc:0,mt:1}];
export const GLIDERS=[
 {id:'wing',n:'DELTA WING',spd:0,acc:0,wgt:0,hdl:0,trc:0,mt:0,glide:1},
 {id:'para',n:'PARAFOIL',spd:-.25,acc:.5,wgt:0,hdl:0,trc:0,mt:0,glide:1.15},
 {id:'kite',n:'BOX KITE',spd:.25,acc:-.25,wgt:.25,hdl:.25,trc:0,mt:0,glide:.9}];
export const STATS=[['spd','SPEED'],['acc','ACCEL'],['wgt','WEIGHT'],['hdl','HANDLING'],['trc','TRACTION'],['mt','MINI-TURBO']];
export function statsOf(ch,b,w,g){const c=CLASS[ch.cls],o={};for(const[k]of STATS)o[k]=Math.max(0,Math.min(6,c[k]+BODIES[b][k]+WHEELS[w][k]+GLIDERS[g][k]));o.glide=GLIDERS[g].glide;return o;}

/* ---------- engine classes ---------- */
export const CC=[{n:'50CC',v:25,acc:.85,ai:.92,k:1},{n:'100CC',v:30.5,acc:.95,ai:.97,k:1.5},{n:'150CC',v:36,acc:1.05,ai:1,k:2},{n:'200CC',v:42.5,acc:1.18,ai:1.02,k:2.6}];
export const DIFF=[{n:'EASY',line:.55,drift:.3,item:.35,rubber:.06,skill:.82,react:.5},{n:'NORMAL',line:.8,drift:.7,item:.7,rubber:.1,skill:.93,react:.3},{n:'HARD',line:1,drift:1,item:.9,rubber:.13,skill:.985,react:.15}];
export const POINTS=[15,12,10,9,8,7,6,5,4,3,2,1];

/* ---------- items ---------- */
// weights per position band: [front, upper-mid, lower-mid, back]
export const ITEMS={
 coin:{n:'COIN',w:[30,10,2,0]},
 peel:{n:'SLICK PEEL',w:[30,14,6,0]},
 orb:{n:'TRIPLE ORBS',w:[12,16,10,4]},
 seeker:{n:'SEEKER ORB',w:[6,18,16,10]},
 bomb:{n:'BOOM BOMB',w:[8,12,10,6]},
 pepper:{n:'TURBO PEPPER',w:[10,18,20,18]},
 pepper3:{n:'TRIPLE PEPPER',w:[0,6,14,22]},
 bolt:{n:'SHRINK BOLT',w:[0,1,6,12]},
 aura:{n:'PRISM AURA',w:[0,3,12,22]}};
export const ITEM_IDS=Object.keys(ITEMS);
// the roulette reads both your place and how far you trail the leader (gap in metres): a close 2nd rolls like a leader,
// a racer far behind gets the comeback items even when the pack is spread thin
export function rollItem(place,total,rng=Math.random,battle=false,gap=0){
 const fp=total>1?(place-1)/(total-1):0,fg=Math.min(1,Math.max(0,gap)/220),f=place===1?0:Math.max(fp*.7+fg*.3,fg*.9);
 const band=battle?1:f<.1?0:f<.42?1:f<.72?2:3;
 const pool=ITEM_IDS.filter(k=>!(battle&&(k==='coin'||k==='bolt'||k==='pepper3')));
 let sum=0;for(const k of pool)sum+=ITEMS[k].w[band];let r=rng()*sum;for(const k of pool){r-=ITEMS[k].w[band];if(r<=0)return k;}return 'peel';}
export function itemBand(place,total,gap){const fp=total>1?(place-1)/(total-1):0,fg=Math.min(1,Math.max(0,gap)/220),f=place===1?0:Math.max(fp*.7+fg*.3,fg*.9);return f<.1?0:f<.42?1:f<.72?2:3;}

/* ---------- courses ----------
 pts: [x,z,y,halfWidth] closed loop (scaled by sc). cuts: shortcuts from fraction a to b through pts.
 feats (s = fraction of the main loop): ramp, boost, jump, glide (launch pad) + gap, water, patch (mud/ice/sand/oil), boxes, coins, haz.
*/
export const THEMES={
 seaside:{sky:[0x2f7fe0,0xbfe6ff],sun:[.55,.62,.35],sunC:0xfff2d8,sunI:3.1,hemi:[0xcfe8ff,0xd8c49a,.9],fog:[0xbfe2f5,.0016],exp:1.0,ground:0xe6d3a0,ground2:0x6aa84f,road:'asphalt',curb:[0xff4060,0xffffff],wall:'rope',seaY:0,sea:0x1f9ec8,props:['palm','umbrella','rock','hut','lighthouse','boat'],music:{bpm:132,root:62,mode:'maj'}},
 jungle:{sky:[0x3b8fd0,0xd6f2d0],sun:[.3,.7,.5],sunC:0xfff0c8,sunI:2.6,hemi:[0xd8ffd0,0x2d4a20,.95],fog:[0xa9d8b0,.0024],exp:1.0,ground:0x3f7a2c,ground2:0x2a5a22,road:'stone',curb:[0xd8b24a,0x6a5a3a],wall:'stone',seaY:-14,sea:0x2a8a7a,props:['jtree','fern','pillar','idol','rock','vine'],music:{bpm:118,root:57,mode:'dor'}},
 snow:{sky:[0x4a86d8,0xeaf4ff],sun:[.4,.55,-.6],sunC:0xfff8f0,sunI:2.8,hemi:[0xe8f2ff,0x9ab0c8,1.0],fog:[0xdfeaf8,.0022],exp:.92,ground:0xf4f8ff,ground2:0xc8d8ea,road:'packed',curb:[0x2a7aff,0xffffff],wall:'snowbank',props:['pine','snowman','crystal','rock','cabin','flagpole'],music:{bpm:126,root:64,mode:'maj'}},
 desert:{sky:[0x3a78c8,0xffd9a0],sun:[-.6,.45,.4],sunC:0xffe0b0,sunI:3.2,hemi:[0xffe8c8,0xb06a3a,.85],fog:[0xf2c896,.0018],exp:1.0,ground:0xe0a060,ground2:0xc07040,road:'clay',curb:[0xffffff,0xd84a2a],wall:'rock',props:['cactus','mesa','rock','skull','bones','tent'],music:{bpm:124,root:55,mode:'phr'}},
 city:{sky:[0x05061a,0x2a1450],sun:[.3,.8,.2],sunC:0x9ab0ff,sunI:.9,hemi:[0x5a6aff,0x1a0a2a,.55],fog:[0x1a1238,.0028],exp:1.15,night:true,ground:0x15151f,ground2:0x22202e,road:'neon',curb:[0xff2a8a,0x2ae0ff],wall:'neon',props:['tower','lamp','sign','billboard','tower2','tree'],music:{bpm:140,root:52,mode:'min'}},
 volcano:{sky:[0x1a0a0a,0x8a2a12],sun:[.2,.5,.6],sunC:0xffb080,sunI:1.6,hemi:[0xff9a6a,0x2a0a05,.6],fog:[0x4a1a0e,.0042],exp:1.05,night:true,ground:0x2a2224,ground2:0x3a2a28,road:'basalt',curb:[0xff5a1a,0x2a2a2a],wall:'basalt',lavaY:-10,props:['vrock','spire','ember','skull','vent','cone'],music:{bpm:146,root:50,mode:'phr'}},
 haunted:{sky:[0x0a0a20,0x3a2a5a],sun:[-.4,.6,-.5],sunC:0xb8c8ff,sunI:1.1,hemi:[0x8a8aff,0x1a1a2a,.6],fog:[0x2a2440,.0045],exp:1.1,night:true,ground:0x2a3a2a,ground2:0x1e2a22,road:'cobble',curb:[0x7a4aff,0x2a2a3a],wall:'fence',props:['deadtree','tomb','lantern','pumpkin','manor','crypt'],music:{bpm:112,root:53,mode:'min'}},
 sky:{sky:[0x2a3a8a,0xffb07a],sun:[-.7,.25,.5],sunC:0xffc890,sunI:2.6,hemi:[0xffd8c0,0x6a5aa0,.9],fog:[0xf0b0a0,.0012],exp:.95,ground:0xffffff,ground2:0xf0e0ff,road:'glass',curb:[0xffd040,0xffffff],wall:'none',fall:true,props:['cloud','island','balloon','pylon','ring','windmill'],music:{bpm:128,root:60,mode:'lyd'}},
 skyway:{sky:[0x05031a,0x4a1a7a],sun:[.3,.5,-.6],sunC:0xb0a0ff,sunI:1.1,hemi:[0x8a6aff,0x1a0a3a,.75],fog:[0x2a1450,.0014],exp:1.12,night:true,ground:0x15151f,ground2:0x22202e,road:'neon',curb:[0xff2a9a,0x2ae0ff],wall:'none',glass:0x40d0ff,fall:true,props:['holo','skyrock'],music:{bpm:150,root:54,mode:'min'}},
 candy:{sky:[0x5ab8ff,0xffd8f4],sun:[.5,.6,.4],sunC:0xfff0f0,sunI:3.0,hemi:[0xffe8ff,0xd890b0,1.0],fog:[0xffd0ec,.0017],exp:1.0,ground:0xffa8d0,ground2:0xfff0f6,road:'candy',curb:[0xff3a6a,0xffffff],wall:'candy',seaY:-3,sea:0x7a3a18,props:['lolly','cane','gumdrop','cupcake','donut','wafer'],music:{bpm:136,root:64,mode:'maj'}},
 reef:{sky:[0x1a6ac8,0xa8eeff],sun:[.4,.7,.3],sunC:0xfff8e0,sunI:2.8,hemi:[0xc8f0ff,0x2a6a6a,1.0],fog:[0x9ae0f0,.0016],exp:1.0,ground:0xe8d8a8,ground2:0x6ab89a,road:'stone',curb:[0xff7a5a,0xfff0e0],wall:'coral',seaY:0,sea:0x1ab0c8,props:['coral','brain','kelp','wreck','clam','jellyp','rock'],music:{bpm:120,root:59,mode:'lyd'}},
 castle:{sky:[0x14060a,0x8a2a14],sun:[-.3,.45,.6],sunC:0xffa070,sunI:1.8,hemi:[0xff9a6a,0x2a0a05,.6],fog:[0x4a1a10,.0032],exp:1.05,night:true,ground:0x2a2224,ground2:0x3a2a28,road:'cobble',curb:[0xff5a1a,0x2a2224],wall:'stone',lavaY:-10,props:['keep','banner','lavafall','spire','vrock','ember'],music:{bpm:144,root:50,mode:'phr'}},
 arena:{sky:[0x2a4a9a,0xffb07a],sun:[.5,.55,-.6],sunC:0xffe0c0,sunI:3.2,hemi:[0xffe0d0,0x6a4a4a,1.1],fog:[0xe0a080,.0022],exp:1.05,ground:0xb07850,ground2:0x8a5a40,road:'clay',curb:[0xffd040,0xff4d00],wall:'rock',props:['mesa','rock','cactus','tent'],music:{bpm:150,root:57,mode:'min'}}};

export const COURSES=[
 {id:'coast',n:'CORAL COAST',theme:'seaside',sc:1.3,w:12,
  pts:[[0,-110,2],[0,-20,2],[8,60,3],[45,118,6],[105,140,9],[165,120,7],[195,70,2.5],[200,15,-5.5],[192,-45,-6],[170,-100,1.5],[120,-130,3],[80,-110,4],[55,-150,5],[30,-200,4],[-5,-190,2.5]],
  cuts:[{a:.27,b:.41,w:6,surf:'sand',bend:-8}],
  feats:[{t:'boxes',s:.07},{t:'coins',s:.03,u:0,n:6},{t:'ramp',s:.14,len:14,h:3.2},{t:'haz',k:'crab',s:.2,n:2},{t:'boost',s:.245,u:-5},{t:'boost',s:.245,u:5},{t:'boost',s:.35,u:0,cut:0},{t:'boxes',s:.44},{t:'coins',s:.53,u:3,n:7},{t:'patch',surf:'sand',s:.58,u:-8,len:24,hw:4},{t:'jump',s:.66,u:0,hw:5},{t:'boxes',s:.71},{t:'ramp',s:.78,len:12,h:2.6},{t:'haz',k:'crab',s:.85,n:3},{t:'boxes',s:.92},{t:'coins',s:.88,u:-4,n:5}]},
 {id:'temple',n:'JADE TEMPLE',theme:'jungle',sc:.9,w:11,
  pts:[[0,-90,0],[0,10,0],[15,80,2],[70,115,6],[130,95,10],[150,40,12],[130,-10,12],[150,-60,12],[200,-80,12],[230,-30,4],[245,40,0],[230,120,0],[170,175,0],[90,190,1],[10,175,2],[-60,170,3],[-100,120,2],[-110,40,1],[-80,-30,0],[-60,-110,0],[-25,-150,0]],
  cuts:[{a:.20,b:.32,w:6,surf:'mud'}],
  feats:[{t:'boxes',s:.06},{t:'coins',s:.02,u:0,n:6},{t:'patch',surf:'mud',s:.11,u:-6,len:22,hw:4},{t:'ramp',s:.16,len:14,h:3},{t:'boost',s:.4,u:0,cut:0},{t:'haz',k:'boulder',s:.3,n:1},{t:'glide',s:.35,len:12},{t:'gap',s:.37,len:40},{t:'boxes',s:.46},{t:'jump',s:.55,u:4,hw:4},{t:'haz',k:'boulder',s:.62,n:1},{t:'patch',surf:'mud',s:.7,u:5,len:20,hw:4},{t:'boxes',s:.76},{t:'boost',s:.84,u:-4},{t:'coins',s:.9,u:3,n:6}]},
 {id:'summit',n:'FROSTBITE SUMMIT',theme:'snow',sc:1.3,w:12,
  pts:[[0,-100,0],[0,0,0],[15,70,3],[70,115,7],[140,110,12],[185,60,17],[195,-10,22],[170,-70,26],[140,-120,30],[90,-150,30],[40,-200,14],[-30,-200,5],[-40,-140,0]],
  cuts:[{a:.36,b:.47,w:6,surf:'off'}],
  feats:[{t:'boxes',s:.07},{t:'coins',s:.03,u:0,n:6},{t:'patch',surf:'ice',s:.16,u:0,len:30,hw:8},{t:'haz',k:'snowball',s:.27,n:2},{t:'boost',s:.4,u:0,cut:0},{t:'boxes',s:.33},{t:'ramp',s:.5,len:14,h:3},{t:'coins',s:.55,u:-3,n:6},{t:'patch',surf:'ice',s:.6,u:4,len:24,hw:6},{t:'boxes',s:.65},{t:'glide',s:.71,len:12},{t:'gap',s:.73,len:46},{t:'haz',k:'snowball',s:.86,n:2},{t:'boxes',s:.88},{t:'boost',s:.95,u:4}]},
 {id:'canyon',n:'DUNE CANYON',theme:'desert',sc:1.0,w:12,
  pts:[[0,-100,0],[0,10,0],[20,60,1],[80,70,2],[100,20,3],[140,-10,4],[190,20,5],[200,80,6],[240,120,6],[300,110,6],[320,50,5],[300,-30,4],[320,-100,3],[280,-160,2],[200,-170,1],[120,-150,0],[60,-180,0],[10,-160,0]],
  cuts:[{a:.3,b:.45,w:6,surf:'sand'}],
  feats:[{t:'boxes',s:.07},{t:'coins',s:.03,u:0,n:6},{t:'ramp',s:.13,len:16,h:3.4},{t:'haz',k:'tumble',s:.2,n:3},{t:'boost',s:.4,u:0,cut:0},{t:'boxes',s:.29},{t:'patch',surf:'sand',s:.36,u:0,len:26,hw:5},{t:'boost',s:.47,u:-4},{t:'jump',s:.53,u:4,hw:4},{t:'boxes',s:.58},{t:'coins',s:.64,u:0,n:7},{t:'haz',k:'tumble',s:.72,n:2},{t:'ramp',s:.8,len:12,h:2.6},{t:'boxes',s:.86},{t:'boost',s:.93,u:0}]},
 {id:'neon',n:'NEON BOULEVARD',theme:'city',sc:1.0,w:12,
  pts:[[0,-120,0],[0,30,0],[12,62,0],[45,75,0],[130,75,0],[160,90,0],[170,130,3],[175,190,6],[200,215,6],[255,212,6],[275,185,6],[275,60,3],[270,-40,0],[245,-75,0],[180,-80,0],[150,-100,0],[140,-170,0],[110,-200,0],[30,-200,0],[5,-180,0]],
  cuts:[{a:.3,b:.5,w:6,surf:null}],
  feats:[{t:'boxes',s:.07},{t:'boost',s:.12,u:-6},{t:'boost',s:.12,u:6},{t:'haz',k:'traffic',s:.18,n:3},{t:'patch',surf:'oil',s:.24,u:-4,len:10,hw:3},{t:'boxes',s:.28},{t:'ramp',s:.33,len:14,h:3},{t:'boost',s:.45,u:0,cut:0},{t:'coins',s:.52,u:-4,n:6},{t:'jump',s:.6,u:0,hw:5},{t:'boxes',s:.66},{t:'patch',surf:'oil',s:.74,u:5,len:10,hw:3},{t:'boxes',s:.86},{t:'boost',s:.92,u:0},{t:'coins',s:.96,u:4,n:5}]},
 {id:'caldera',n:'MAGMA CALDERA',theme:'volcano',sc:1.0,w:11,shoulder:3,
  pts:[[0,-100,0],[0,0,0],[10,70,3],[60,120,8],[140,140,12],[220,120,14],[260,60,14],[230,0,14],[180,-10,12],[170,-60,10],[230,-90,8],[250,-150,6],[200,-200,4],[120,-210,2],[50,-180,1],[10,-150,0]],
  cuts:[{a:.38,b:.5,w:6,surf:null}],
  feats:[{t:'boxes',s:.07},{t:'coins',s:.03,u:0,n:6},{t:'haz',k:'geyser',s:.13,n:2},{t:'ramp',s:.2,len:14,h:3},{t:'noWall',s:.24,len:300},{t:'boxes',s:.3},{t:'jump',s:.45,u:0,hw:3,cut:0},{t:'glide',s:.51,len:12},{t:'gap',s:.53,len:40},{t:'boxes',s:.62},{t:'haz',k:'geyser',s:.68,n:2},{t:'boost',s:.75,u:-4},{t:'coins',s:.8,u:0,n:6},{t:'boxes',s:.86},{t:'haz',k:'geyser',s:.92,n:1}]},
 {id:'manor',n:'GLOOM MANOR',theme:'haunted',sc:1.0,w:11,
  pts:[[0,-100,0],[0,10,0],[20,70,2],[80,95,4],[140,80,4],[180,40,2],[220,40,0],[240,90,0],[220,160,3],[150,190,6],[80,200,6],[10,190,4],[-50,150,2],[-60,90,0],[-110,60,0],[-130,0,0],[-100,-70,0],[-70,-130,0],[-30,-160,0]],
  cuts:[{a:.48,b:.66,w:6,surf:null}],
  feats:[{t:'boxes',s:.07},{t:'coins',s:.03,u:0,n:6},{t:'haz',k:'ghost',s:.15,n:2},{t:'patch',surf:'oil',s:.22,u:0,len:14,hw:4},{t:'ramp',s:.29,len:14,h:3},{t:'boxes',s:.36},{t:'haz',k:'ghost',s:.42,n:2},{t:'boost',s:.3,u:0,cut:0},{t:'boost',s:.7,u:0,cut:0},{t:'boxes',s:.56},{t:'jump',s:.7,u:0,hw:4},{t:'coins',s:.76,u:-3,n:6},{t:'haz',k:'ghost',s:.82,n:2},{t:'boxes',s:.88},{t:'boost',s:.95,u:4}]},
 {id:'cloud',n:'CLOUDTOP CAUSEWAY',theme:'sky',sc:1.0,w:11,shoulder:1.6,
  pts:[[0,-100,60],[0,20,60],[40,80,62],[110,70,66],[150,10,70],[210,0,74],[260,50,78],[330,40,80],[360,-20,78],[340,-90,74],[270,-120,70],[200,-100,66],[140,-140,62],[60,-170,60],[10,-150,60]],
  cuts:[{a:.25,b:.38,w:6,surf:null}],
  feats:[{t:'boxes',s:.07},{t:'boost',s:.13,u:0},{t:'ramp',s:.19,len:14,h:3},{t:'boost',s:.45,u:0,cut:0},{t:'boxes',s:.3},{t:'rail',s:.17,len:90},{t:'rail',s:0,len:400,cut:0},{t:'rail',s:.4,len:80},{t:'rail',s:.64,len:90},{t:'glide',s:.468,len:12},{t:'gap',s:.49,len:50},{t:'coins',s:.57,u:0,n:6},{t:'boxes',s:.62},{t:'jump',s:.68,u:0,hw:4},{t:'glide',s:.758,len:12},{t:'gap',s:.78,len:36},{t:'boxes',s:.86},{t:'boost',s:.93,u:0}]},
 {id:'skyway',n:'NEON SKYWAY',theme:'skyway',sc:.85,w:12,shoulder:1.4,
  pts:[[0,-120,80],[0,0,80],[20,70,82],[80,110,88],[160,100,95],[210,40,100],[220,-40,98],[260,-110,92],[330,-120,86],[380,-60,84],[370,30,86],[320,90,90],[300,160,94],[220,210,96],[120,220,92],[40,200,88],[-40,160,84],[-80,80,82],[-70,-20,80],[-40,-110,80],[-15,-150,80]],
  cuts:[{a:.86,b:.95,w:6,surf:null}],
  feats:[{t:'rail',s:0,len:520},{t:'rail',s:.52,len:900},{t:'rail',s:0,len:400,cut:0},{t:'boxes',s:.06},{t:'coins',s:.02,u:0,n:6},{t:'ramp',s:.1,len:14,h:3.2},{t:'boost',s:.14,u:0},
   {t:'ag',s:.17,len:300,bank:62,twist:.7,waves:2},{t:'boxes',s:.3},{t:'coins',s:.34,u:3,n:6},{t:'haz',k:'traffic',s:.38,n:2},{t:'glide',s:.455,len:12},{t:'gap',s:.475,len:46},{t:'boxes',s:.56},
   {t:'ag',s:.6,len:260,bank:66,twist:.5,waves:3},{t:'boost',s:.74,u:-4},{t:'boost',s:.74,u:4},{t:'boxes',s:.8},{t:'jump',s:.9,u:0,hw:4},{t:'coins',s:.93,u:-3,n:5}]},
 {id:'candy',n:'CANDY CANYON',theme:'candy',sc:1.0,w:12,
  pts:[[0,-100,0],[0,20,0],[30,90,3],[100,120,6],[170,90,8],[200,20,8],[180,-50,10],[220,-120,12],[300,-130,12],[340,-60,6],[330,30,2],[300,110,0],[230,180,0],[140,200,2],[60,190,3],[-20,150,2],[-60,80,0],[-50,-10,0],[-30,-130,0]],
  cuts:[{a:.6,b:.7,w:6,surf:'mud',bend:10}],
  feats:[{t:'boxes',s:.06},{t:'coins',s:.02,u:0,n:6},{t:'ramp',s:.12,len:14,h:3.2},{t:'haz',k:'gumball',s:.18,n:2},{t:'boost',s:.24,u:0},{t:'boxes',s:.29},{t:'glide',s:.355,len:12},{t:'gap',s:.375,len:52},
   {t:'patch',surf:'mud',s:.47,u:-5,len:22,hw:4},{t:'boxes',s:.5},{t:'jump',s:.56,u:3,hw:4},{t:'boost',s:.65,u:0,cut:0},{t:'coins',s:.62,u:0,n:6},{t:'haz',k:'gumball',s:.72,n:2},{t:'boxes',s:.76},
   {t:'glide',s:.815,len:12},{t:'gap',s:.835,len:40},{t:'boxes',s:.91},{t:'ramp',s:.95,len:12,h:2.8}]},
 {id:'reef',n:'SUNKEN REEF',theme:'reef',sc:1.0,w:12,
  pts:[[0,-110,2],[0,0,2],[25,70,1],[90,100,-4],[160,90,-10],[200,30,-14],[190,-40,-14],[230,-100,-10],[300,-110,-6],[340,-50,-2],[330,30,2],[290,100,4],[210,150,4],[130,170,2],[50,160,0],[-30,120,-4],[-60,50,-7],[-50,-30,-3],[-30,-100,1],[-15,-150,2]],
  cuts:[{a:.3,b:.42,w:6,surf:'sand',bend:-12}],
  feats:[{t:'boxes',s:.06},{t:'coins',s:.02,u:0,n:6},{t:'boost',s:.12,u:0},{t:'haz',k:'jelly',s:.2,n:2},{t:'boxes',s:.27},{t:'ramp',s:.33,len:14,h:3},{t:'boost',s:.36,u:0,cut:0},{t:'patch',surf:'sand',s:.44,u:4,len:24,hw:5},
   {t:'boxes',s:.5},{t:'haz',k:'jelly',s:.56,n:2},{t:'jump',s:.62,u:0,hw:5},{t:'coins',s:.66,u:-3,n:6},{t:'boxes',s:.72},{t:'haz',k:'jelly',s:.83,n:2},{t:'boost',s:.88,u:4},{t:'boxes',s:.92},{t:'ramp',s:.96,len:12,h:2.6}]},
 {id:'castle',n:'EMBER CASTLE',theme:'castle',sc:1.0,w:11,shoulder:3,
  pts:[[0,-100,0],[0,0,0],[15,70,4],[70,120,10],[150,130,16],[220,100,22],[250,30,26],[230,-40,26],[180,-60,22],[160,-120,18],[210,-180,14],[280,-170,10],[320,-100,8],[310,-10,6],[280,60,4],[300,140,2],[240,200,2],[150,220,2],[60,200,1],[-30,160,0],[-70,80,0],[-60,0,0],[-30,-100,0]],
  cuts:[{a:.66,b:.76,w:6,surf:null}],
  feats:[{t:'boxes',s:.06},{t:'coins',s:.02,u:0,n:6},{t:'haz',k:'geyser',s:.1,n:2},{t:'ramp',s:.15,len:14,h:3},{t:'ag',s:.2,len:250,bank:70,twist:.8,waves:3},{t:'boxes',s:.24},{t:'boost',s:.34,u:0},
   {t:'noWall',s:.38,len:160},{t:'boxes',s:.44},{t:'glide',s:.5,len:12},{t:'gap',s:.52,len:44},{t:'haz',k:'geyser',s:.6,n:2},{t:'boxes',s:.64},{t:'boost',s:.7,u:0,cut:0},{t:'coins',s:.79,u:0,n:6},
   {t:'boxes',s:.84},{t:'haz',k:'geyser',s:.9,n:1},{t:'jump',s:.94,u:0,hw:4}]}];
export const CUPS=[{n:'SUNRISE CUP',ic:'☀',c:'#ffb21e',tracks:[0,1,2,3]},{n:'MOONLIGHT CUP',ic:'☾',c:'#9c8cff',tracks:[4,5,6,7]},{n:'NOVA CUP',ic:'✦',c:'#40e0ff',tracks:[8,9,10,11]}];
export const ARENA={id:'crater',n:'CRATER BOWL',theme:'arena',r:78};
