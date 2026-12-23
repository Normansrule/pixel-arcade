// HORSESHOES: a back garden late on a summer afternoon. Two pits twelve metres apart, steel stakes in sand. Each inning
// both players pitch two shoes. A shoe turns over at a steady rate set by your grip, so the arc you choose decides how far
// it has turned when it lands: land it open toward the stake and it rings on. Power sets the distance. Ringers score 3,
// a shoe within a hand's width scores 1, and an opponent's ringer cancels yours. First to 21, or most when the clock ends.
import {THREE,canvasTex,fbm} from '../stage.js';
const V=THREE.Vector3,rnd=(a=1)=>Math.random()*a,rs=(a=1)=>(Math.random()*2-1)*a,cl=(x,a,b)=>Math.max(a,Math.min(b,x)),gauss=()=>{let s=0;for(let i=0;i<4;i++)s+=Math.random();return(s-2)/.58;};
const SZ=-12.2,G=9.81,TO=15,NEAR=.15,GRIPS=[{n:'ONE TURN',rate:2*Math.PI*.73},{n:'TWO TURN',rate:2*Math.PI*1.46}];
let S,ui,scene,cam,P=[],opts,shoes=[],live=null,turn=0,shoe=0,phase='ready',grip=1,loft=.5,lofted=false,power=0,pdir=1,charging=false,needle=0,nt=0,aimX=0,sway=0,swT=0,
 score=[0,0],ringers=[0,0],innings=0,wait=0,cpu=null,camMode='attract',t=0,gEl=null,swing=0,AC=null,lastMsg='';
const NAMES=()=>[opts&&opts.mode==='2p'?'PLAYER 1':'YOU',opts&&opts.mode==='2p'?'PLAYER 2':'RIVAL'];
const SHOECOL=[0xb8402a,0x2a5aa8];

function snd(kind){try{AC=AC||new AudioContext();const a=AC,t0=a.currentTime;
 if(kind==='clank'||kind==='ring'){for(const fr of kind==='ring'?[1240,1910,2770]:[880,1430]){const s=a.createOscillator();s.type='triangle';s.frequency.value=fr*(1+rs(.02));const g=a.createGain();g.gain.setValueAtTime(kind==='ring'?.12:.08,t0);g.gain.exponentialRampToValueAtTime(.001,t0+(kind==='ring'?1.1:.35));s.connect(g);g.connect(a.destination);s.start();s.stop(t0+1.2);}}
 const n=a.createBufferSource(),len=kind==='thud'?.3:.12,b=a.createBuffer(1,a.sampleRate*len,a.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,3);n.buffer=b;
 const f=a.createBiquadFilter();f.type='lowpass';f.frequency.value=kind==='thud'?500:2500;const g=a.createGain();g.gain.value=kind==='thud'?.6:.25;n.connect(f);f.connect(g);g.connect(a.destination);n.start();}catch(e){}}

function grassTex(){return canvasTex(1024,1024,(x,W,H)=>{const f=fbm(6,4);const im=x.createImageData(W,H);for(let j=0;j<H;j++)for(let i=0;i<W;i++){const v=f(i/W,j/H),k=(j*W+i)*4,g=rnd(.18);
 im.data[k]=58+v*40-g*30;im.data[k+1]=96+v*54-g*40;im.data[k+2]=34+v*20-g*20;im.data[k+3]=255;}x.putImageData(im,0,0);
 for(let i=0;i<24000;i++){const c=rnd(1);x.strokeStyle=c<.5?`rgba(${120+rnd(40)},${150+rnd(50)},${60+rnd(20)},.5)`:`rgba(30,60,20,.5)`;x.lineWidth=1;const px=rnd(W),py=rnd(H);x.beginPath();x.moveTo(px,py);x.lineTo(px+rs(2),py-3-rnd(5));x.stroke();}},1);}
function sandTex(){return canvasTex(512,512,(x,W,H)=>{const f=fbm(6,8);const im=x.createImageData(W,H);for(let j=0;j<H;j++)for(let i=0;i<W;i++){const v=f(i/W,j/H),k=(j*W+i)*4,g=rnd(.25);
 im.data[k]=196+v*40-g*50;im.data[k+1]=172+v*34-g*46;im.data[k+2]=128+v*26-g*40;im.data[k+3]=255;}x.putImageData(im,0,0);});}
const woodTex=(base)=>canvasTex(256,256,(x,W,H)=>{const f=fbm(3,5);const im=x.createImageData(W,H);for(let j=0;j<H;j++)for(let i=0;i<W;i++){const v=f(i/W*.5,j/H*4)+Math.sin(i/W*40+f(i/W,j/H)*6)*.08,k=(j*W+i)*4;
 im.data[k]=base[0]*(.75+v*.5);im.data[k+1]=base[1]*(.75+v*.5);im.data[k+2]=base[2]*(.75+v*.5);im.data[k+3]=255;}x.putImageData(im,0,0);});
function mergeG(gs){let pos=[],nor=[],idx=[],o=0;for(const g of gs){pos.push(...g.attributes.position.array);nor.push(...g.attributes.normal.array);idx.push(...Array.from(g.index.array).map(i=>i+o));o+=g.attributes.position.count;}
 const r=new THREE.BufferGeometry();r.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));r.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));r.setIndex(idx);return r;}

function pit(z){const g=new THREE.Group(),wm=new THREE.MeshStandardMaterial({map:woodTex([120,90,60]),roughness:.85});
 for(const[sx,sz,w,d]of[[0,-.95,1.1,.1],[0,.95,1.1,.1],[-.55,0,.1,2],[.55,0,.1,2]]){const b=new THREE.Mesh(new THREE.BoxGeometry(w,.14,d),wm);b.position.set(sx,.06,sz);b.castShadow=b.receiveShadow=true;g.add(b);}
 const sg=new THREE.PlaneGeometry(1.0,1.8,40,60);const p=sg.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i);p.setZ(i,.02+Math.sin(x*14+y*9)*.006+Math.sin(x*33-y*21)*.003-Math.max(0,.18-Math.hypot(x,y))*.12);}sg.computeVertexNormals();
 const sand=new THREE.Mesh(sg,new THREE.MeshStandardMaterial({map:sandTex(),roughness:.95}));sand.rotation.x=-Math.PI/2;sand.position.y=.04;sand.receiveShadow=true;g.add(sand);
 const stake=new THREE.Mesh(new THREE.CylinderGeometry(.013,.013,.38,12),new THREE.MeshStandardMaterial({color:0x5a5650,metalness:.9,roughness:.45}));stake.position.y=.23;stake.rotation.x=.21;stake.castShadow=true;g.add(stake);
 g.position.z=z;scene.add(g);return g;}

function buildWorld(){const gt=grassTex();gt.repeat.set(30,30);const lawn=new THREE.Mesh(new THREE.PlaneGeometry(160,160),new THREE.MeshStandardMaterial({map:gt,roughness:.95}));lawn.rotation.x=-Math.PI/2;lawn.receiveShadow=true;scene.add(lawn);
 // grass blades near the pits and the lane edges
 const bg=new THREE.PlaneGeometry(.012,.11,1,2);bg.translate(0,.055,0);{const q=bg.attributes.position;for(let i=0;i<q.count;i++)if(q.getY(i)>.1)q.setX(i,0);}const bm=new THREE.MeshStandardMaterial({color:0xffffff,side:THREE.DoubleSide,roughness:.9});const blades=new THREE.InstancedMesh(bg,bm,40000);const m=new THREE.Matrix4(),q=new THREE.Quaternion();
 for(let i=0;i<40000;i++){let x,z;do{x=rs(4.5);z=2-rnd(17);}while(Math.abs(x)<.62&&(Math.abs(z)<1.02||Math.abs(z-SZ)<1.02));q.setFromEuler(new THREE.Euler(rs(.4),rnd(6),rs(.4)));const h=.4+rnd(1);m.compose(new V(x,0,z),q,new V(1,h,1));blades.setMatrixAt(i,m);blades.setColorAt(i,new THREE.Color().setHSL(.2+rnd(.07),.4+rnd(.15),.14+rnd(.14)));}
 scene.add(blades);
 pit(0);pit(SZ);
 // a picket fence at the back, a weathered shed, two big shade trees and a picnic table
 const fm=new THREE.MeshStandardMaterial({color:0xe8e2d4,roughness:.7});const pk=new THREE.BoxGeometry(.08,1.1,.025);const pickets=new THREE.InstancedMesh(pk,fm,260);let n=0;
 for(let i=0;i<130;i++){m.makeTranslation(-13+i*.2,.55,SZ-7);pickets.setMatrixAt(n++,m);}for(let i=0;i<130;i++){m.makeTranslation(9,.55,SZ-7+i*.2);pickets.setMatrixAt(n++,m);}pickets.castShadow=true;scene.add(pickets);
 for(const[x,z,l,r]of[[0,SZ-7,26,0],[9,SZ+6,26,Math.PI/2]])for(const y of[.25,.85]){const rail=new THREE.Mesh(new THREE.BoxGeometry(l,.07,.04),fm);rail.position.set(x,y,z+(r?0:.03));rail.rotation.y=r;rail.castShadow=true;scene.add(rail);}
 const shed=new THREE.Group(),sw=new THREE.MeshStandardMaterial({map:woodTex([110,130,120]),roughness:.8});const body=new THREE.Mesh(new THREE.BoxGeometry(3,2.3,2.4),sw);body.position.y=1.15;shed.add(body);
 const roof=new THREE.Mesh(new THREE.CylinderGeometry(.01,1.9,1,4,1),new THREE.MeshStandardMaterial({color:0x4a3a34,roughness:.8}));roof.rotation.y=Math.PI/4;roof.scale.set(1.15,1,.9);roof.position.y=2.8;shed.add(roof);
 const door=new THREE.Mesh(new THREE.BoxGeometry(.9,1.8,.05),new THREE.MeshStandardMaterial({color:0x7a8a80,roughness:.7}));door.position.set(0,.9,1.21);shed.add(door);shed.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true;});shed.position.set(-7,0,SZ-3);shed.rotation.y=.4;scene.add(shed);
 const bark=new THREE.MeshStandardMaterial({color:0x4a3a2c,roughness:.95}),leaf=new THREE.MeshStandardMaterial({color:0x3a5a24,roughness:.9});
 for(const[x,z,s]of[[6,-4,1.2],[-6.5,-9,1],[11,-16,1.4],[-14,-2,1.3]]){const tr=new THREE.Group();const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.25*s,.4*s,4*s,10),bark);trunk.position.y=2*s;tr.add(trunk);
  for(let k=0;k<14;k++){const c=new THREE.Mesh(new THREE.IcosahedronGeometry((1.2+rnd(.8))*s,3),leaf);c.position.set(rs(2.2)*s,(4.2+rnd(2.2))*s,rs(2.2)*s);c.material=leaf.clone();c.material.color.setHSL(.24+rnd(.05),.4,.16+rnd(.1));tr.add(c);}
  tr.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true;});tr.position.set(x,0,z);scene.add(tr);}
 const tw=new THREE.MeshStandardMaterial({map:woodTex([150,110,70]),roughness:.8});const tab=new THREE.Group();const top=new THREE.Mesh(new THREE.BoxGeometry(1.8,.06,.8),tw);top.position.y=.76;tab.add(top);
 for(const sz of[-.6,.6]){const s=new THREE.Mesh(new THREE.BoxGeometry(1.8,.05,.26),tw);s.position.set(0,.45,sz);tab.add(s);}for(const sx of[-.7,.7])for(const r of[-.5,.5]){const l=new THREE.Mesh(new THREE.BoxGeometry(.07,.8,.07),tw);l.position.set(sx,.38,0);l.rotation.x=r;tab.add(l);}
 const cup=new THREE.Mesh(new THREE.CylinderGeometry(.04,.035,.12,14),new THREE.MeshStandardMaterial({color:0xc83a2a,roughness:.4}));cup.position.set(.4,.85,.1);tab.add(cup);
 tab.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true;});tab.position.set(3.2,0,1.5);tab.rotation.y=-.3;scene.add(tab);
 // hedge line far away
 const hm=new THREE.MeshStandardMaterial({color:0xffffff,roughness:1}),hb=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,2),hm,260);for(let i=0;i<260;i++){const x=-36+i*.28+rs(.2),k=1.1+rnd(.7);m.compose(new V(x,.9+rnd(1),SZ-14+rs(.6)),q.setFromEuler(new THREE.Euler(rnd(3),rnd(3),0)),new V(k,k*1.1,k));hb.setMatrixAt(i,m);hb.setColorAt(i,new THREE.Color().setHSL(.25+rnd(.05),.4,.12+rnd(.08)));}hb.receiveShadow=true;scene.add(hb);}

function makeShoe(col){const g=new THREE.Group(),steel=new THREE.MeshStandardMaterial({color:new THREE.Color(col).lerp(new THREE.Color(0x404246),.35),metalness:.55,roughness:.45}),paint=new THREE.MeshStandardMaterial({color:col,metalness:.3,roughness:.5});
 const arc=new THREE.Mesh(new THREE.TorusGeometry(.085,.013,10,36,Math.PI*1.55),steel);arc.rotation.x=Math.PI/2;arc.scale.set(1,1.2,.8);g.add(arc);
 // the open end points to -z, toward the stake as the shoe leaves the hand, and again after each whole turn
 arc.rotation.z=-Math.PI/2+(2*Math.PI-Math.PI*1.55)/2;
 const toe=new THREE.Mesh(new THREE.BoxGeometry(.05,.02,.02),paint);toe.position.set(0,-.01,.1);g.add(toe);
 for(const sx of[-1,1]){const c=new THREE.Mesh(new THREE.BoxGeometry(.025,.022,.025),paint);c.position.set(sx*.05,-.012,-.07);g.add(c);}
 g.traverse(o=>{if(o.isMesh)o.castShadow=true;});return g;}

const IDLE={armL:[0,0,-.06],armR:[0,0,.06],foreL:[-.2,0,0],foreR:[-.2,0,0]};
function pitchPose(k){const back=cl(k/.45,0,1),fw=cl((k-.45)/.2,0,1),fo=cl((k-.65)/.35,0,1);const arm=.9*back-2.0*fw-.4*fo;
 return{spine:[.3*back+.1*fw,0,0],chest:[.05,0,0],legL:[-.55*back,0,0],kneeL:[.35*back,0,0],legR:[.2*back,0,0],kneeR:[.5*back,0,0],
  armR:[arm,0,.08],foreR:[-.15-.2*back,0,0],armL:[-.5*back,0,-.2],foreL:[-.8*back,0,0]};}
function makePitcher(i){const hu=S.person({body:i?'f':'m',skin:i?0xe0b090:0x8a5a3a,hair:i?0xa07040:0x1a1410,hairStyle:i?'long':'crop',shirt:i?0xe8e4d8:0x3a6aa0,sleeve:'short',shorts:true,pants:i?0x3a4a6a:0x8a7a5a,boots:0xe8e8e0,bootH:.05});
 const s=makeShoe(SHOECOL[i]);s.visible=false;s.scale.setScalar(.9);hu.b.handR.add(s);hu.held=s;return hu;}

function idealLoft(gr){// loft (0..1 -> 18..48 degrees) at which the shoe has turned a whole number of times + open at landing
 let best=.5,be=9;for(let l=0;l<=1;l+=.005){const tr=turnsAt(l,gr),e=Math.abs(tr-Math.round(tr));if(e<be&&Math.round(tr)>=1){be=e;best=l;}}return best;}
function flightOf(l){const a=(18+l*30)*Math.PI/180,R=.55-(SZ+.05),h=.94,v=Math.sqrt(G*R*R/(2*Math.cos(a)**2*(R*Math.tan(a)+h)));const tt=R/(v*Math.cos(a));return{a,v,tt};}
function turnsAt(l,gr){const f=flightOf(l);return GRIPS[gr].rate*f.tt/(2*Math.PI);}

function placePitchers(){const a=P[turn],b=P[1-turn];a.root.position.set(.0,.0,.9);a.root.rotation.y=Math.PI;b.root.position.set(-1.9,0,1.4);b.root.rotation.y=Math.PI*1.15;b.pose(IDLE);a.held.visible=true;b.held.visible=false;}
function isHuman(){return turn===0||opts.mode==='2p';}
function nextShoe(){if(phase==='done')return;
 phase='loft';lofted=false;charging=false;power=0;swing=0;aimX=0;placePitchers();P[turn].pose(IDLE);camMode='pitcher';nt=-Math.PI/2;needle=0;
 cpu=isHuman()?null:{t:.4+rnd(.4),grip:opts.diff===0?0:1,loft:cl(idealLoft(opts.diff===0?0:1)+gauss()*[.08,.045,.028][opts.diff],0,1),p:cl(.5+gauss()*[.08,.05,.032][opts.diff],0,1),x:gauss()*[.14,.08,.05][opts.diff]};
 if(cpu)grip=cpu.grip;
 ui.banner(NAMES()[turn]+' · SHOE '+(shoe%2+1),`INNING ${innings+1} · ${score[0]} TO ${score[1]}`,1100);}

function release(){const hu=P[turn];hu.held.visible=false;const f=flightOf(loft),vs=f.v*(.9+.2*power);
 const s=makeShoe(SHOECOL[turn]);s.position.set(.15,1.0,.55);scene.add(s);
 live={m:s,p:s.position.clone(),v:new V((aimX+sway-.15)*vs*Math.cos(f.a)/(.55-SZ),vs*Math.sin(f.a),-vs*Math.cos(f.a)),turn:0,rate:GRIPS[grip].rate,who:turn,landed:false,slide:0};
 shoes.push(live);snd('swish');phase='flight';camMode='flight';}

function stepFlight(dt){const L=live;if(!L.landed){L.p.addScaledVector(L.v,dt);L.p.y-=.5*G*dt*dt;L.v.y-=G*dt;L.turn+=L.rate*dt;L.m.position.copy(L.p);L.m.rotation.set(-L.turn,0,0);
  // the shoe flies flat and flips end over end about its width (x): open end leads at whole turns
  if(L.p.y<=.06){const tau=(.06-L.p.y)/Math.max(.1,-L.v.y);L.p.addScaledVector(L.v,-tau);L.turn-=L.rate*tau;L.landed=true;const st=new V(.0,.0,SZ+.05);const fr=L.turn/(2*Math.PI);const open=Math.abs(fr-Math.round(fr))<.14&&Math.round(fr)>=1;
   const d=Math.hypot(L.p.x-st.x,L.p.z-st.z),inPit=Math.abs(L.p.x)<.5&&Math.abs(L.p.z-SZ)<.9;
   if(d<.13&&open){L.ringer=true;L.p.set(st.x,.05,st.z);snd('ring');ui.pop('RINGER!','gold');}
   else if(d<.13){snd('clank');L.v.set(rs(.6),.6,1.2);L.bounce=true;ui.pop('OFF THE STAKE','');}
   else{snd('thud');L.v.set(L.v.x*.15,0,L.v.z*.15);L.slide=.25;if(!inPit)ui.pop(d>1.5?'WIDE':'SHORT OF THE PIT','bad');}
   L.p.y=.075;L.m.rotation.set(0,rs(.4),0);}}
 else{if(L.bounce){L.v.y-=G*dt;L.p.addScaledVector(L.v,dt);if(L.p.y<.075){L.p.y=.075;L.bounce=false;L.v.set(0,0,0);snd('thud');}}
  else if(L.slide>0){L.slide-=dt;L.p.addScaledVector(L.v,dt*2);}L.m.position.copy(L.p);
  if(!L.bounce&&L.slide<=0){if(L.ringer){L.m.rotation.set(0,rs(.3),0);L.m.position.y=.07;}live=null;shoe++;phase='after';wait=.9;camMode='pit';}}}

function scoreInning(){const st=new V(0,0,SZ+.05);const by=[0,1].map(w=>shoes.filter(s=>s.who===w));const r=by.map(a=>a.filter(s=>s.ringer).length);const net=[r[0]-r[1],r[1]-r[0]].map(x=>Math.max(0,x));
 const pts=[net[0]*3,net[1]*3];ringers[0]+=r[0];ringers[1]+=r[1];
 if(r[0]===r[1]){// closest shoes within a hand's width
  const ds=by.map(a=>a.filter(s=>!s.ringer).map(s=>Math.hypot(s.p.x-st.x,s.p.z-st.z)).sort((a,b)=>a-b));const b0=ds[0][0]??9,b1=ds[1][0]??9;
  if(Math.min(b0,b1)<NEAR){const w=b0<b1?0:1,o=1-w,ob=w?b0:b1;pts[w]+=ds[w].filter(d=>d<NEAR&&d<ob).length;}}
 score[0]+=pts[0];score[1]+=pts[1];innings++;
 lastMsg=pts[0]||pts[1]?`${NAMES()[pts[0]>pts[1]?0:1]} +${Math.max(pts[0],pts[1])}${r[0]&&r[1]?' · RINGERS CANCEL':''}`:(r[0]&&r[0]===r[1]?'RINGERS CANCEL · NO SCORE':'NO SCORE');
 ui.banner(lastMsg,`${score[0]} TO ${score[1]}`,1600);
 if(score[0]>=TO||score[1]>=TO)phase='done';}

export default{id:'horseshoes',name:'HORSESHOES',title:['HORSE','SHOES'],eye:'BACK GARDEN · LATE SUMMER',vs:true,time:300,clocks:[[300,'5 MIN'],[480,'8 MIN'],[720,'12 MIN']],
 how:'Pitch two shoes an inning. Your <b>grip</b> sets how fast the shoe turns over, the <b>arc</b> you pick sets how long it flies, so together they decide whether it lands open toward the stake and rings on. <b>Power</b> sets the distance. Ringer 3, within a hand\'s width 1; ringers cancel. First to 15.',
 keys:[['Switch grip','W S'],['Aim','A D or Left Right'],['Stop the arc needle, then hold and let go for power','Space Enter Click']],note:'The one-turn grip is easier to time; the two-turn grip flies flatter and lands softer. Easy CPU pitches one-turn.',
 stage:{sunElev:14,sunAzim:235,turbidity:4,rayleigh:1.3,mie:.004,exposure:.78,sunI:3.2,sunColor:0xffd8a8,hemiI:.4,skyCol:0x9ac0e8,groundCol:0x4a5a30,fog:0xc8d4dc,fogNear:60,fogFar:400,shadowBox:14,envGround:0x4a5a30,bloom:.22,haze:.15,shafts:.15,warm:.05,fov:44},
 async init(s,u){S=s;ui=u;scene=S.scene;cam=S.cam;buildWorld();P=[makePitcher(0),makePitcher(1)];P[0].root.position.set(-.6,0,1.2);P[0].root.rotation.y=Math.PI*1.1;P[1].root.position.set(1.4,0,1.6);P[1].root.rotation.y=Math.PI*.85;S.follow(new V(0,0,-6));this.menu();},
 menu(){camMode='attract';for(const h of P)h.pose(IDLE);if(gEl)gEl.hidden=true;},
 start(o){opts=o;score=[0,0];ringers=[0,0];innings=0;shoe=0;for(const s of shoes)scene.remove(s.m);shoes=[];live=null;turn=0;phase='ready';nextShoe();},
 update(dt,I){t+=dt;tick(dt);if(phase==='done')return;const hu=P[turn];
  if(swing>0&&phase!=='loft'&&phase!=='power'){swing=Math.min(1,swing+dt*2.2);hu.pose(pitchPose(swing));}
  if(phase==='flight'){stepFlight(dt);return;}
  if(phase==='after'){wait-=dt;if(wait<=0){if(shoe%2===0)turn=1-turn;if(shoe%4===0){scoreInning();if(phase==='done')return;for(const s of shoes)scene.remove(s.m);shoes=[];phase='between';wait=1.2;return;}nextShoe();}return;}
  if(phase==='between'){wait-=dt;if(wait<=0)nextShoe();return;}
  swT+=dt;sway=Math.sin(swT*1.1)*Math.sin(swT*.37+1)*(isHuman()?.14:[.2,.12,.05][opts.diff]);
  const human=isHuman();
  if(phase==='loft'){needle=(Math.sin(nt+=dt*2.3)+1)/2;
   if(human){if(I.ua||I.da){grip=1-grip;ui.pop(GRIPS[grip].n+' GRIP','');}aimX=cl(aimX+((I.r?1:0)-(I.l?1:0))*dt*.8,-1,1);if(I.aa){loft=needle;lofted=true;phase='power';}}
   else{cpu.t-=dt;aimX=cpu.x-sway*[.6,.85,1][opts.diff];if(cpu.t<=0&&Math.abs(needle-cpu.loft)<.025){loft=needle;phase='power';}}}
  else if(phase==='power'){if(human){aimX=cl(aimX+((I.r?1:0)-(I.l?1:0))*dt*.8,-1,1);const held=I.a;if(held&&!charging){charging=true;power=0;pdir=1;}if(charging){power+=pdir*dt/1.2;if(power>=1){power=1;pdir=-1;}if(power<=0){power=0;pdir=1;}if(!held){phase='swing';swing=.45;}}}
   else{aimX=cpu.x-sway*[.6,.85,1][opts.diff];if(!charging){charging=true;power=0;pdir=1;}power+=pdir*dt/1.2;if(power>=1){power=1;pdir=-1;}if(power>=cpu.p&&pdir>0){power=cpu.p;phase='swing';swing=.45;}}
   hu.pose(pitchPose(power*.45));}
  if(phase==='swing'){swing+=dt*2.2;hu.pose(pitchPose(swing));if(swing>=.62)release();}
  else if(phase==='loft')hu.pose(IDLE);
  gauge();},
 tick,attract(dt){t+=dt;tick(dt);},
 hud(){const n=NAMES();return[[n[0],score[0],turn===0?'p1 on':'p1'],[n[1],score[1],turn===1?'p2 on':'p2'],['INNING',innings+1],['GRIP',grip?'TWO TURN':'ONE TURN'],['TO',TO]];},
 dbg(){return{phase,turn,needle,power,pdir,charging,grip,ideal:idealLoft(grip),score,ringers,innings,shoe};},
 over(){return phase==='done';},timeUp(){},
 result(){camMode='attract';if(gEl)gEl.hidden=true;ui.hint('');const n=NAMES(),w=score[0]===score[1]?-1:score[0]>score[1]?0:1;
  return{title:w<0?'DEAD HEAT':w===0?(opts.mode==='2p'?'PLAYER 1 WINS':'YOU WIN'):(opts.mode==='2p'?'PLAYER 2 WINS':'RIVAL WINS'),won:w===0,eye:'FINAL SCORE',
   stats:[[n[0]+' · POINTS',score[0]],[n[1]+' · POINTS',score[1]],[n[0]+' · RINGERS',ringers[0]],['INNINGS',innings]],score:score[0]*100+ringers[0]*60};}};

function gauge(){if(!gEl)gEl=ui.el('g-shoe','panel gauge');const show=isHuman()&&(phase==='loft'||phase==='power');gEl.hidden=!show;if(!show){ui.hint('');return;}gEl.style.cssText='left:50%;bottom:64px;transform:translateX(-50%)';
 if(phase==='loft'){const id=idealLoft(grip);gEl.innerHTML=`<i>ARC ${Math.round(18+needle*30)}° · ${GRIPS[grip].n} GRIP</i><div class="bar"><div class="zone" style="left:${(id-.05)*100}%;width:10%"></div><div class="fill" style="width:${needle*100}%"></div><div class="needle" style="left:${needle*100}%"></div></div>`;
  ui.hint('W / S SWITCH GRIP · LEFT / RIGHT AIM · SPACE STOPS THE ARC IN THE ZONE');}
 else{gEl.innerHTML=`<i>POWER ${Math.round(power*100)}% · ARC ${Math.round(18+loft*30)}°</i><div class="bar"><div class="zone" style="left:46%;width:8%"></div><div class="fill" style="width:${power*100}%"></div><div class="needle" style="left:${power*100}%"></div></div>`;
  ui.hint('HOLD SPACE AND LET GO IN THE MIDDLE · LEFT / RIGHT AIM');}}

let reticle=null;
function tick(dt){if(!reticle){reticle=new THREE.Mesh(new THREE.RingGeometry(.12,.15,40),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.6,depthWrite:false}));reticle.rotation.x=-Math.PI/2;scene.add(reticle);}
 reticle.visible=!!opts&&isHuman()&&(phase==='loft'||phase==='power');reticle.position.set(aimX+sway,.07,SZ+.05);
 if(camMode==='attract'){const a=t*.05;cam.position.set(Math.sin(a)*4+2.5,2.4,3.5+Math.cos(a)*1.5);cam.lookAt(0,.4,SZ*.5);}
 else if(camMode==='pitcher'){cam.position.lerp(new V(.8,1.85,2.6),1-Math.exp(-dt*3));cam.lookAt(aimX*.3,.2,SZ);}
 else if(camMode==='flight'&&live){const f=live.p;cam.position.lerp(new V(f.x+2.2,Math.max(1,f.y+.6),f.z+2.4),1-Math.exp(-dt*4));cam.lookAt(f.x,f.y*.6,f.z-1.5);}
 else if(camMode==='pit'){cam.position.lerp(new V(1.4,1.5,SZ+2.2),1-Math.exp(-dt*2.5));cam.lookAt(0,0,SZ);}
 S.follow(camMode==='pit'||camMode==='flight'?new V(0,0,SZ*.6):new V(0,0,-3));}
