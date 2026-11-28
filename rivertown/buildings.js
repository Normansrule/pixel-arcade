// RIVERTOWN — procedural buildings. Each generator draws one lot in local space (tile centred on the origin, the front
// facing +z towards the road) into a Geo builder. out.em collects chimney tops for smoke; out.anim collects moving parts
// (turbine rotors, the ferris wheel, beacons) that the world builds as separate objects.
import {ST,FLOOR} from './geo.js';
import {rng,pick} from './util.js';

const WALLS=['#f6ecd9','#f7dccb','#efe0c4','#f3e4b6','#dcebdf','#f6d7d2','#e6e0f2','#d6e7f0','#fbf2e6','#f1d2b4','#e8efe0'];
const ROW=['#f2b8a0','#f6d38c','#a8d4c4','#c4b4e0','#f0a8b0','#9cc8e8','#f8e0a8','#b8dca0','#f4c4a0'];
const ROOFS=['#d0704e','#c45c48','#b8604c','#6a7686','#4f8a8b','#8a6a5a','#5b6470','#d98a5a'];
const AWN=[['#e8604c','#fbf4ea'],['#3f9c8c','#fbf4ea'],['#3f78c0','#fbf4ea'],['#f0b43c','#fbf4ea'],['#d0507a','#fbf4ea'],['#5a9a4a','#fbf4ea']];
const LAWN=['#9ccc74','#a5d17c','#93c46b','#a9cf86'],PAVE='#ddd6c8',ASPH='#b9b4aa';
const GLASS_W=['#cfe0ea','#d8e2e8','#c4d6e4','#e2e6ea','#bcd0dc','#d4dfe6'];
const TREES=['#6fae4e','#5e9e46','#82ba56','#4f8f48','#93c25c','#d9a24a','#c97c3c'];

export function tree(g,x,z,s=1,seed=1,col){const r=rng(seed*733+11);col=col||pick(r,TREES.slice(0,5));
 g.cyl(x,0,z,.025*s,.02*s,.14*s,5,'#7a5a40',{noTop:1});g.blob(x,.2*s,z,.12*s,.13*s,.12*s,col,0,.18,seed);if(r()<.5)g.blob(x+.04*s,.27*s,z-.02*s,.08*s,.08*s,.08*s,col,0,.2,seed+3);}
function bush(g,x,z,s,col='#6aa84f',seed=1){g.blob(x,s*.5,z,s,s*.7,s,col,0,.25,seed);}
function hedge(g,x0,z0,x1,z1,h=.06,col='#5f9e4a'){g.box(x0,0,z0,x1,h,z1,col);}
function car(g,x,z,ry,col){const sw=Math.abs(Math.sin(ry))>.5,L=.16,Wd=.08;// small parked car
 g.cbox(x,.012,z,sw?L:Wd,.045,sw?Wd:L,col);g.cbox(x+(sw?-.01:0),.057,z+(sw?0:-.01),sw?L*.5:Wd*.85,.035,sw?Wd*.85:L*.5,'#2d3440');}
function bench(g,x,z,ry=0){const sw=Math.abs(Math.sin(ry))>.5;g.cbox(x,.03,z,sw?.04:.12,.012,sw?.12:.04,'#a8743c');g.cbox(x,0,z,sw?.025:.1,.03,sw?.1:.025,'#555');}
function stripes(g,x0,x1,y0,z0,depth,drop,cols,n=6){// striped awning: n slats sloping down to the front
 const w=(x1-x0)/n;for(let i=0;i<n;i++){const xa=x0+i*w,xb=xa+w,C=cols[i%2];g.quadN([xa,y0-drop,z0+depth],[xb,y0-drop,z0+depth],[xb,y0,z0],[xa,y0,z0],C);g.quadN([xa,y0,z0],[xb,y0,z0],[xb,y0-drop,z0+depth],[xa,y0-drop,z0+depth],C);
  g.box(xa,y0-drop-.025,z0+depth-.004,xb,y0-drop,z0+depth+.004,C);}}
function parapet(g,x0,z0,x1,z1,y,h=.03,col='#e8e2d6',t=.025){g.box(x0,y,z0,x1,y+h,z0+t,col);g.box(x0,y,z1-t,x1,y+h,z1,col);g.box(x0,y,z0,x0+t,y+h,z1,col);g.box(x1-t,y,z0,x1,y+h,z1,col);}
function roofjunk(g,r,x0,z0,x1,z1,y){const n=1+(r()*3|0);for(let i=0;i<n;i++){const x=x0+.08+r()*(x1-x0-.16),z=z0+.08+r()*(z1-z0-.16);if(r()<.4)g.cyl(x,y,z,.04,.04,.07,8,'#9aa4ac',{top:'#7f8a94'});else g.cbox(x,y,z,.07+r()*.05,.04,.06,'#c9c6c0');}}
const fl=n=>n*FLOOR;

export function zoneBuilding(g,ty,lvl,seed,out){const r=rng(seed*2654435761%4294967295+lvl*7);
 const wall=pick(r,WALLS),roof=pick(r,ROOFS),lawn=pick(r,LAWN);
 if(ty===2){// ---------- homes ----------
  if(lvl<=2){g.pad(-.48,-.48,.48,.48,.006,lawn);g.pad(-.05,.12,.05,.48,.009,'#efe4cc');
   const two=lvl===2,w=two?.5:.44,d=two?.4:.34,h=fl(two?2:1)+.02,z0=-.26;
   g.box(-w/2,0,z0,w/2,h,z0+d,wall,{st:ST.HOUSE});
   const rh=two?.2:.17;if(r()<.6||!two)g.gable(-w/2,z0,w/2,z0+d,h,rh,roof,'x',.035,wall);else g.hip(-w/2,z0,w/2,z0+d,h,rh,roof,.035);
   g.cbox(0,0,z0+d+.004,.07,.13,.012,'#7c5a42');g.cbox(0,.135,z0+d+.02,.12,.012,.05,roof);// door + canopy
   g.cbox(w*.3,h+.04,z0+d*.35,.05,.16,.05,'#b9705a');
   if(two&&r()<.6){g.box(w/2,0,z0+d-.2,w/2+.18,.15,z0+d,wall);g.box(w/2,.15,z0+d-.2,w/2+.18,.165,z0+d,roof);g.pad(w/2+.02,z0+d,w/2+.16,.48,.009,'#d9d2c2');car(g,w/2+.09,z0+d+.16,0,pick(r,['#e05a4a','#4a7ac0','#f2f2ee','#3a3f48','#f0c24a']));}
   hedge(g,-.47,-.47,-.43,.4);hedge(g,.43,-.47,.47,.4);hedge(g,-.47,-.47,.47,-.43);
   tree(g,-.32+(r()<.5?0:.64),-.34,.9+r()*.4,seed);if(r()<.6)bush(g,-.3,.3,.05,'#7ab65a',seed+1);if(r()<.5)bush(g,.3,.32,.045,'#e48aa8',seed+2);
  }else if(lvl===3){// canal-style row houses with stepped gables
   g.pad(-.48,-.48,.48,.48,.006,'#cfc8b8');g.pad(-.48,.3,.48,.48,.008,lawn);
   const n=3,uw=.92/n;for(let k=0;k<n;k++){const x0=-.46+k*uw,h=fl(3)+(r()*2|0)*fl(1)*.5+.02,c=pick(r,ROW),d=.56;
    g.box(x0+.005,0,-.3,x0+uw-.005,h,-.3+d,c,{st:ST.HOUSE});g.gable(x0+.005,-.3,x0+uw-.005,-.3+d,h,.16,pick(r,ROOFS),'z',.01,c);
    g.cbox(x0+uw/2,0,-.3+d+.005,.06,.12,.01,'#6a4c3a');g.cbox(x0+uw/2,h-.02,-.3+d+.01,uw-.02,.02,.012,'#fbf6ee');}
   if(r()<.7)tree(g,.3,.4,.8,seed);bush(g,-.3,.4,.04,'#7ab65a',seed);
  }else if(lvl===4){// apartment block
   g.pad(-.48,-.48,.48,.48,.006,'#d8d1c2');g.pad(-.48,.26,-.1,.48,.008,lawn);g.pad(.1,.26,.48,.48,.008,lawn);
   const fls=5+(r()*3|0),h=fl(fls),st=r()<.45?ST.BRICK:ST.APT,c=st===ST.BRICK?pick(r,['#e0a088','#d89478','#e8b49a','#c98e7a']):wall;
   g.box(-.39,0,-.36,.39,h,.22,c,{st});parapet(g,-.39,-.36,.39,.22,h,.035,'#efe8dc');g.box(-.37,h,-.34,.37,h+.004,.2,'#a9a49c');
   g.cbox(-.18,h,-.1,.14,.09,.12,'#d6d0c4');g.cyl(.2,h,-.18,.06,.06,.1,10,'#8a6a5a',{top:'#6b5244'});g.box(.17,h+.1,-.21,.23,h+.12,-.15,'#6b5244');
   g.cbox(0,.13,.26,.22,.012,.08,'#4f5a66');tree(g,-.34,.38,.8,seed);tree(g,.34,.38,.8,seed+5);
  }else{// residential tower on a podium
   g.pad(-.48,-.48,.48,.48,.006,'#d8d1c2');
   const pc=pick(r,['#efe6d6','#e4dccf','#f2e8d8']);g.box(-.44,0,-.42,.44,fl(2),.3,pc,{st:ST.SHOP});g.box(-.44,fl(2),-.42,.44,fl(2)+.012,.3,'#b8b2a6');
   const fls=11+(r()*6|0),h=fl(2)+fl(fls),tc=pick(r,GLASS_W.concat(WALLS.slice(0,4)));
   g.box(-.3,fl(2),-.32,.3,h,.18,tc,{st:r()<.5?ST.APT:ST.TOWER});
   g.box(-.31,h,-.33,.31,h+.06,.19,'#efeae0');g.pad(-.27,-.29,.27,.15,h+.061,'#8fc46a');bush(g,-.15,-.1,.05,'#6aa84f',seed);bush(g,.12,-.05,.06,'#7ab65a',seed+1);
   stripes(g,-.4,.4,fl(1)+.02,.3,.07,.03,pick(r,AWN),8);
  }
 }else if(ty===3){// ---------- shops & offices ----------
  if(lvl<=2){g.pad(-.48,-.48,.48,.48,.006,PAVE);
   const units=lvl===1?1:2,uw=lvl===1?.62:.46;for(let k=0;k<units;k++){const x0=units===1?-.31:-.47+k*.47,c=pick(r,WALLS),h=fl(lvl===1?1:2)+.04;
    g.box(x0,0,-.3,x0+uw,h,.18,c,{st:ST.SHOP});parapet(g,x0,-.3,x0+uw,.18,h,.04,c);g.box(x0+.02,h,-.28,x0+uw-.02,h+.004,.16,'#b5afa4');
    stripes(g,x0+.03,x0+uw-.03,fl(1)-.02,.18,.11,.05,pick(r,AWN),6);
    if(r()<.7)g.cbox(x0+uw/2,h+.04,.17,uw*.6,.07,.015,pick(r,['#ff4d00','#2f7ad0','#e8c040','#3a9a6a','#d04a6a']));
    if(lvl===2&&r()<.5)g.gable(x0,-.3,x0+uw,.18,h,.14,pick(r,ROOFS),'z',.01,c);}
   bench(g,-.25,.38);g.cyl(.25,0,.38,.04,.035,.05,8,'#c9a27a');bush(g,.25,.38,.035,'#6aa84f',seed);
  }else if(lvl===3){g.pad(-.48,-.48,.48,.48,.006,PAVE);const c=wall,h=fl(4)+.02;
   g.box(-.44,0,-.38,.44,h,.2,c,{st:ST.SHOP});parapet(g,-.44,-.38,.44,.2,h,.04,'#f4efe4');roofjunk(g,r,-.44,-.38,.44,.2,h);
   stripes(g,-.42,-.02,fl(1)-.02,.2,.1,.045,pick(r,AWN),5);stripes(g,.02,.42,fl(1)-.02,.2,.1,.045,pick(r,AWN),5);
   for(const x of[-.3,0,.3]){g.cyl(x,0,.38,.008,.008,.12,4,'#666',{noTop:1});g.cone(x,.1,.38,.09,.05,8,pick(r,['#fbf4ea','#e8604c','#3f9c8c']));}
   g.cbox(0,h+.03,-.1,.5,.12,.02,pick(r,['#ff4d00','#2f7ad0','#e8604c']));
  }else if(lvl===4){g.pad(-.48,-.48,.48,.48,.006,'#d4cfc6');const fls=6+(r()*4|0),h=fl(1)+fl(fls),c=pick(r,GLASS_W);
   g.box(-.45,0,-.42,.45,fl(1)+.02,.3,'#ece6da',{st:ST.SHOP});g.box(-.36,fl(1)+.02,-.34,.36,h,.22,c,{st:ST.OFFICE});
   g.box(-.37,h,-.35,.37,h+.05,.23,'#e8e4dc');roofjunk(g,r,-.36,-.34,.36,.22,h+.05);tree(g,-.38,.4,.7,seed);tree(g,.38,.4,.7,seed+2);
  }else{g.pad(-.48,-.48,.48,.48,.006,'#d4cfc6');const c=pick(r,GLASS_W),fls=14+(r()*8|0),t1=fl(fls*.55|0),t2=fl(fls),st=r()<.5?ST.TOWER:ST.OFFICE;
   g.box(-.44,0,-.42,.44,fl(2),.32,'#efe8dc',{st:ST.SHOP});g.box(-.34,fl(2),-.34,.34,t1,.24,c,{st});g.box(-.36,t1,-.36,.36,t1+.03,.26,'#eae6de');
   g.box(-.26,t1+.03,-.26,.26,t2,.16,c,{st});
   const crown=r();if(crown<.4){g.hip(-.26,-.26,.26,.16,t2,.35,'#5c6c7c',.0);g.cyl(0,t2+.33,-.05,.012,.004,.35,4,'#ccc',{noTop:1});}
   else if(crown<.7){g.box(-.2,t2,-.2,.2,t2+.12,.1,'#eae6de');g.cyl(0,t2+.12,-.05,.015,.004,.5,4,'#ddd',{noTop:1});}
   else{g.box(-.27,t2,-.27,.27,t2+.05,.17,'#e6e1d6');g.cyl(.1,t2+.05,-.05,.07,.07,.04,12,'#3f6a8a',{top:'#5aa0c8'});}
   out.beacon=[0,t2+.5,-.05];
  }
 }else{// ---------- industry ----------
  g.pad(-.48,-.48,.48,.48,.006,lvl>=5?'#d6d2c8':ASPH);
  const mc=pick(r,['#d8d4cc','#c9cfd4','#e0d6c4','#cdd8d0','#e2ccb8']),rc=pick(r,['#7a8a98','#8a9aa6','#6c7c88','#a07a5a']);
  if(lvl===1){g.box(-.38,0,-.34,.38,.2,.16,mc,{st:ST.FACTORY});for(let k=0;k<3;k++){const x0=-.38+k*.2533;g.quadN([x0,.2,.16],[x0+.2533,.2,.16],[x0+.2533,.32,-.09],[x0,.32,-.09],rc);g.box(x0,.2,-.34,x0+.2533,.32,-.09,'#cfe0ea');}
   for(let k=0;k<4;k++)g.cbox(-.3+k*.09,0,.34,.07,.06+(k%2)*.04,.07,'#b98a58');
  }else if(lvl===2){g.box(-.42,0,-.36,.42,.3,.2,mc,{st:ST.FACTORY});g.gable(-.42,-.36,.42,.2,.3,.08,rc,'x',.02,mc);
   g.box(-.2,0,.2,.2,.08,.3,'#9a958c');car(g,.3,.34,0,'#e8e2d6');g.cbox(.3,.012,.34,.09,.1,.18,'#f2f0ea');g.cyl(-.34,0,.36,.08,.08,.18,12,'#e6e0d4',{top:'#cfc9bd'});
  }else if(lvl<=4){const big=lvl===4;g.box(-.44,0,-.4,big?.2:.3,big?.42:.34,.12,mc,{st:ST.FACTORY});g.box(-.44,big?.42:.34,-.4,big?.2:.3,(big?.42:.34)+.01,.12,rc);
   const ch=(x,z,h,r0)=>{g.cyl(x,0,z,r0,r0*.75,h,10,'#c8c2b8',{noTop:1});g.cyl(x,h*.8,z,r0*.82,r0*.78,h*.07,10,'#d0504a',{noTop:1});g.cyl(x,h-.02,z,r0*.78,r0*.76,.02,10,'#4a4a4a');out.em.push([x,h+.02,z]);};
   ch(.34,-.3,big?1.15:.9,.055);if(big)ch(.18,-.36,.95,.05);
   g.cyl(.36,0,.24,.1,.1,.26,12,'#e8e2d6',{top:'#bdb6aa'});if(big){g.cyl(.12,0,.32,.09,.09,.22,12,'#e8e2d6',{top:'#bdb6aa'});g.box(-.4,.18,.2,.4,.2,.22,'#9aa0a6');}
   for(let k=0;k<3;k++)g.cbox(-.36+k*.1,0,.38,.08,.06,.08,'#b98a58');
  }else{// clean high-tech campus
   g.box(-.42,0,-.38,.1,.34,.1,'#f2f0ec',{st:ST.OFFICE});g.box(.14,0,-.38,.44,.22,.3,'#e4ecf0',{st:ST.FACTORY});
   for(let k=0;k<4;k++)g.quadN([.16,.225,-.36+k*.165+.14],[.42,.225,-.36+k*.165+.14],[.42,.27,-.36+k*.165],[.16,.27,-.36+k*.165],'#2e4a6a');
   g.pad(-.42,.16,.1,.46,.009,'#9ccc74');tree(g,-.3,.32,.7,seed);tree(g,-.05,.34,.6,seed+1);g.cyl(-.16,.34,-.14,.07,.07,.06,10,'#ff4d00');
  }
 }
}

// ---------- services and landmarks (local space centred on the footprint, size s tiles) ----------
export function serviceBuilding(g,def,s,seed,out){const r=rng(seed*7+3),H=s/2-.04;
 const lawn=()=>g.pad(-H,-H,H,H,.006,'#9fcd76');const paved=(c='#d9d3c6')=>g.pad(-H,-H,H,H,.006,c);
 switch(def){
  case'wind':lawn();g.cyl(0,0,0,.05,.022,1.25,8,'#f4f4f0',{noTop:1});g.cbox(0,1.22,0,.07,.07,.16,'#f0f0ea');g.cyl(0,0,0,.12,.12,.03,10,'#cfc9be');out.anim.push({k:'rotor',x:0,y:1.255,z:.09,r:.55});break;
  case'coal':paved('#bdb8ae');g.box(-.85,0,.05,.1,.42,.8,'#c9c2b6',{st:ST.FACTORY});g.gable(-.85,.05,.1,.8,.42,.1,'#7a6a62','x',.02,'#c9c2b6');
   for(const[x,z]of[[.45,-.45],[-.35,-.5]]){const pts=10;for(let k=0;k<pts;k++){const y0=k*.09,y1=y0+.09,f=t=>.36-.16*Math.sin(Math.min(1,t/.9)*Math.PI*.62);g.cyl(x,y0,z,f(y0),f(y1),.09,14,k%5===4?'#e8e2d8':'#ddd6ca',{noTop:1});}out.em.push([x,.92,z,1]);}
   g.cyl(.55,0,.45,.07,.05,1.5,10,'#d0c8bc',{noTop:1});g.cyl(.55,1.2,.45,.056,.054,.08,10,'#d0504a',{noTop:1});out.em.push([.55,1.52,.45]);
   g.box(.2,0,.15,.8,.06,.8,'#3a3a3e');for(let k=0;k<5;k++)g.blob(.35+k*.1,.09,.45+(k%2)*.15,.08,.05,.08,'#2a2a2e',0,.2,k);break;
  case'solar':lawn();for(let a=0;a<4;a++)for(let b=0;b<3;b++){const x=-.7+b*.5,z=-.72+a*.42;g.cyl(x,0,z,.01,.01,.08,4,'#888',{noTop:1});
    g.quadN([x-.2,.07,z+.14],[x+.2,.07,z+.14],[x+.2,.17,z-.06],[x-.2,.17,z-.06],'#2f4f7a');g.quadN([x-.2,.17,z-.06],[x+.2,.17,z-.06],[x+.2,.07,z+.14],[x-.2,.07,z+.14],'#9aa');}
   g.box(.55,0,.55,.85,.16,.85,'#eeeae2',{st:ST.SOLID});break;
  case'water':lawn();for(const[x,z]of[[-.18,-.18],[.18,-.18],[-.18,.18],[.18,.18]])g.cyl(x,0,z,.025,.02,.7,5,'#8aa4b8',{noTop:1});
   g.cyl(0,.7,0,.27,.3,.3,16,'#9fd0ea',{noTop:1});g.cyl(0,1,0,.3,.04,.14,16,'#5f9fc8');g.cyl(0,.66,0,.24,.27,.04,16,'#8aa4b8');break;
  case'pump':paved('#cfd6d6');g.box(-.8,0,.2,-.1,.28,.8,'#e9eef0',{st:ST.FACTORY});g.box(-.8,.28,.2,-.1,.3,.8,'#6f8a9a');
   for(const[x,z]of[[.38,-.38],[-.4,-.42],[.4,.4]]){g.cyl(x,0,z,.3,.3,.08,20,'#c8d0d2',{noTop:1});g.cyl(x,.075,z,.27,.27,.005,20,'#3f8fb4',{top:'#4aa0c8'});}break;
  case'school':{lawn();const c='#e0a088';g.box(-.85,0,-.85,.85,fl(2)+.02,-.3,c,{st:ST.BRICK});g.box(-.85,0,-.3,-.4,fl(2)+.02,.3,c,{st:ST.BRICK});
   parapet(g,-.85,-.85,.85,-.3,fl(2)+.02,.04,'#f4ecdc');g.box(-.85,fl(2)+.02,-.3,-.4,fl(2)+.06,.3,'#f4ecdc');
   g.pad(-.25,-.15,.85,.85,.009,'#7fb860');parapet(g,-.15,-.05,.8,.8,.009,.004,'#ffffff',.012);g.box(.3,.009,-.05,.31,.013,.8,'#fff');
   g.cyl(-.6,0,.6,.01,.01,.6,4,'#ddd',{noTop:1});g.box(-.6,.48,.598,-.43,.58,.602,'#ff4d00');g.cbox(0,fl(1)-.04,-.29,.3,.012,.06,'#f4ecdc');
   g.cbox(0,fl(2)+.02,-.6,.24,.14,.2,'#f4ecdc');g.cbox(0,fl(2)+.16,-.6,.06,.12,.06,'#c45c48');tree(g,.6,.4,.9,seed);tree(g,-.7,.75,.8,seed+1);break;}
  case'clinic':{paved();const c='#f8f8f6';g.box(-.8,0,-.8,.8,fl(3)+.02,.1,c,{st:ST.APT});g.box(-.8,0,.1,-.2,fl(1)+.02,.6,c,{st:ST.SHOP});
   parapet(g,-.8,-.8,.8,.1,fl(3)+.02,.04,'#e8ecef');g.cyl(.35,fl(3)+.02,-.35,.26,.26,.01,20,'#3a4048',{top:'#3a4048'});
   g.cbox(.35,fl(3)+.035,-.35,.05,.004,.24,'#ffffff');g.cbox(.35,fl(3)+.035,-.35,.18,.004,.05,'#ffffff');
   g.cbox(-.4,fl(3)+.02,-.4,.28,.012,.08,'#e64848');g.cbox(-.4,fl(3)+.02,-.4,.08,.012,.28,'#e64848');g.cbox(-.4,fl(3)+.02,-.4,.06,.18,.06,'#eee');
   g.cbox(-.5,fl(2)+.2,.105,.09,.28,.01,'#e64848');g.cbox(-.5,fl(2)+.2,.105,.28,.09,.01,'#e64848');
   g.cbox(.4,.12,.25,.5,.012,.3,'#e64848');for(const x of[.2,.6])g.cyl(x,0,.38,.012,.012,.12,4,'#ccc',{noTop:1});tree(g,.6,.65,.7,seed);break;}
  case'police':{paved();const c='#dfe6ee';g.box(-.75,0,-.75,.75,fl(2)+.02,.1,c,{st:ST.APT});parapet(g,-.75,-.75,.75,.1,fl(2)+.02,.04,'#2f5aa0');
   g.box(-.751,fl(1)-.03,.1,.751,fl(1),.105,'#2f5aa0');g.cbox(0,fl(2)+.08,-.3,.04,.04,.04,'#3a7ad8');
   for(let k=0;k<3;k++){car(g,-.45+k*.35,.45,0,'#f4f6f8');g.cbox(-.45+k*.35,.105,.45,.03,.012,.03,k%2?'#e64848':'#3a7ad8');}
   g.cyl(.6,0,-.6,.01,.01,.75,4,'#ccc',{noTop:1});break;}
  case'fire':{paved();const c='#d8705a';g.box(-.75,0,-.75,.45,fl(2)+.04,.15,c,{st:ST.BRICK});parapet(g,-.75,-.75,.45,.15,fl(2)+.04,.04,'#f4ecdc');
   for(let k=0;k<3;k++)g.cbox(-.55+k*.4,0,.152,.3,.26,.008,'#e8443a');g.box(.45,0,-.75,.75,1.1,-.45,c,{st:ST.BRICK});g.hip(.45,-.75,.75,-.45,1.1,.12,'#5b6470',.02);
   g.cbox(-.15,fl(2)+.06,.13,.7,.08,.02,'#f4ecdc');car(g,.5,.5,0,'#e8443a');g.cbox(.5,.012,.5,.1,.1,.2,'#e8443a');break;}
  case'park':lawn();g.pad(-.06,-H,.06,H,.009,'#efe4cc');g.pad(-H,-.06,H,.06,.009,'#efe4cc');
   tree(g,-.25,-.25,1.1,seed);tree(g,.27,-.22,.9,seed+1);tree(g,-.22,.27,.95,seed+2);bush(g,.25,.25,.06,'#e48aa8',seed);bench(g,.12,.18,0);bench(g,-.18,-.12,Math.PI/2);break;
  case'plaza':paved('#e8dcc8');for(let k=0;k<8;k++){const a=k/8*Math.PI*2;g.pad(Math.cos(a)*.38-.04,Math.sin(a)*.38-.04,Math.cos(a)*.38+.04,Math.sin(a)*.38+.04,.01,'#cdbfa8');}
   g.cyl(0,0,0,.22,.22,.06,16,'#d8ccb6',{noTop:1});g.cyl(0,.05,0,.2,.2,.005,16,'#5ab0d8',{top:'#6cc0e4'});g.cyl(0,0,0,.04,.03,.18,8,'#d8ccb6');out.anim.push({k:'fountain',x:0,y:.2,z:0});
   for(const[x,z]of[[-.38,-.38],[.38,-.38],[-.38,.38],[.38,.38]])tree(g,x,z,.7,seed+x*9);break;
  case'bigpark':lawn();g.pad(-.35,-.6,.45,.15,.004,'#78b8d8');g.blob(0.05,-.03,-.22,.42,.05,.4,'#5aa8d0',1,.15,seed);
   for(let k=0;k<9;k++){const a=r()*6.28,d=.5+r()*.35;tree(g,Math.cos(a)*d,Math.sin(a)*d,.9+r()*.5,seed+k);}
   g.cyl(.45,0,.5,.18,.18,.03,8,'#efe4cc');for(let k=0;k<6;k++){const a=k/6*6.28;g.cyl(.45+Math.cos(a)*.15,0,.5+Math.sin(a)*.15,.01,.01,.18,4,'#fff',{noTop:1});}g.cone(.45,.18,.5,.22,.12,6,'#d0704e');
   g.pad(-H,.7,H,.78,.009,'#efe4cc');break;
  case'wheel':paved('#e4d8c4');g.box(-.15,0,-.5,.15,.4,-.4,'#c8c0b0');g.box(-.15,0,.4,.15,.4,.5,'#c8c0b0');
   for(const z of[-.45,.45]){g.quadN([-.4,0,z-.02],[0,1.15,z-.02],[0,1.15,z+.02],[-.4,0,z+.02],'#f4f2ec');g.quadN([0,1.15,z-.02],[.4,0,z-.02],[.4,0,z+.02],[0,1.15,z+.02],'#f4f2ec');}
   g.box(-.6,0,.6,.6,.2,.9,'#f0d090',{st:ST.SHOP});stripes(g,-.58,.58,.2,.9,.06,.03,['#e8604c','#fbf4ea'],10);out.anim.push({k:'wheel',x:0,y:1.15,z:0,r:.95});break;
  case'stadium':{paved('#cfc8b8');const R=1.35;for(let k=0;k<5;k++){const y=k*.11;g.cyl(0,y,0,R-k*.02,R-k*.02,.11,32,k%2?'#e8e4dc':'#f4f2ec',{noTop:1});}
   for(let k=0;k<4;k++)g.cyl(0,.05+k*.12,0,R-.12-k*.12,R-.02-k*.13,.03,32,k%2?'#ff4d00':'#2f5aa0',{noTop:1});
   g.cyl(0,0,0,.7,.7,.06,32,'#6fb050',{noTop:1});g.blob(0,.04,0,.68,.03,.42,'#79bd57',1,.02,1);g.box(-.02,.06,-.4,.02,.065,.4,'#fff');
   for(const[x,z]of[[-1.2,-1.2],[1.2,-1.2],[-1.2,1.2],[1.2,1.2]]){g.cyl(x,0,z,.03,.025,1.1,6,'#d8d8d8',{noTop:1});g.cbox(x,1.1,z,.18,.1,.04,'#e8e8e8');out.anim.push({k:'flood',x,y:1.12,z});}break;}
  case'uni':{lawn();const c='#ead8b8';g.box(-.6,0,-1.35,.6,.7,-.6,c,{st:ST.BRICK});g.box(-1.35,0,-1.35,-.6,.45,.4,c,{st:ST.BRICK});g.box(.6,0,-1.35,1.35,.45,.4,c,{st:ST.BRICK});
   g.gable(-1.35,-1.35,-.6,.4,.45,.18,'#5b6470','z',.03,c);g.gable(.6,-1.35,1.35,.4,.45,.18,'#5b6470','z',.03,c);g.box(-.62,.7,-1.37,.62,.74,-.58,'#f4ecdc');
   for(let k=0;k<6;k++)g.cyl(-.5+k*.2,0,-.52,.035,.035,.62,8,'#fbf6ee',{noTop:1});g.box(-.6,.62,-.6,.6,.7,-.45,'#f4ecdc');g.quadN([-.6,.7,-.45],[.6,.7,-.45],[0,.9,-.5],[0,.9,-.5],'#f4ecdc');
   g.cyl(0,.74,-.98,.24,.24,.18,16,'#f4ecdc',{noTop:1});g.blob(0,.92,-.98,.25,.26,.25,'#7fb0a8',1,.0,1);g.cyl(0,1.16,-.98,.01,.01,.15,4,'#ffd060',{noTop:1});
   g.pad(-.08,-.4,.08,1.4,.009,'#efe4cc');g.pad(-1.3,.55,1.3,.65,.009,'#efe4cc');for(let k=0;k<6;k++)tree(g,(k%2?1:-1)*(.35+(k>>1)*.35),.25+(k>>1)*.35,1,seed+k);break;}
  case'tower':{paved('#e0dace');g.cyl(0,0,0,.6,.5,.25,8,'#f4f2ec',{st:ST.SHOP});g.cyl(0,.25,0,.5,.5,.02,8,'#ff4d00');
   const seg=10;for(let k=0;k<seg;k++){const y0=.27+k*.42,r0=.3-k*.018,r1=.3-(k+1)*.018;g.cyl(0,y0,0,r0,r1,.42,8,k%3===2?'#e4e0d8':'#f6f4ee',{noTop:1});}
   const top=.27+seg*.42;g.cyl(0,top,0,.42,.5,.22,12,'#7fb8d8',{st:ST.TOWER});g.cyl(0,top+.22,0,.5,.3,.12,12,'#f4f2ec');g.cyl(0,top+.34,0,.05,.01,1.2,6,'#e0e0e0',{noTop:1});
   out.anim.push({k:'beacon',x:0,y:top+1.56,z:0});out.beacon=[0,top+1.56,0];break;}
 }
}
// rubble left by a fire
export function rubble(g,seed){const r=rng(seed);g.pad(-.46,-.46,.46,.46,.008,'#8a8278');for(let k=0;k<9;k++)g.blob(-.3+r()*.6,.02,-.3+r()*.6,.06+r()*.08,.03+r()*.05,.06+r()*.08,k%3?'#6e655c':'#4a4440',0,.3,seed+k);}
