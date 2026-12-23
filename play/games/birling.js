// BIRLING: log rolling on a mountain lake on a bright morning. Two rollers stand on a peeled cedar log and run it. Your feet
// drive the log and the log drives your feet: if your steps don't match the surface speed you start to tip, and the more
// you tip the faster you go. Your rival does the same, so the fight is to change the log's speed faster than they can
// follow: reverse hard, or dig in and stop it dead, then keep your own balance. Three falls lose.
import {THREE,canvasTex,fbm} from '../stage.js';
const V=THREE.Vector3,rnd=(a=1)=>Math.random()*a,rs=(a=1)=>(Math.random()*2-1)*a,cl=(x,a,b)=>Math.max(a,Math.min(b,x)),gauss=()=>{let s=0;for(let i=0;i<4;i++)s+=Math.random();return(s-2)/.58;};
const R=.23,LEN=4.2,WMAX=9,FALLS=3,G=9.81;
let S,ui,scene,cam,water,log,P=[],R2=[],opts,phase='ready',omega=0,wait=0,falls=[0,0],t=0,camMode='attract',splash=null,crowd=[],ripples=[],AC=null,bout=0,boutT=0,longest=0,gEls=[];
const NAMES=()=>[opts&&opts.mode==='2p'?'PLAYER 1':'YOU',opts&&opts.mode==='2p'?'PLAYER 2':'RIVAL'];

function snd(kind){try{AC=AC||new AudioContext();const a=AC,t0=a.currentTime,len=kind==='splash'?1.2:.08,b=a.createBuffer(1,a.sampleRate*len,a.sampleRate),d=b.getChannelData(0);
 for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,kind==='splash'?2:5);const n=a.createBufferSource();n.buffer=b;const f=a.createBiquadFilter();f.type=kind==='splash'?'lowpass':'bandpass';f.frequency.value=kind==='splash'?1400:300;
 const g=a.createGain();g.gain.value=kind==='splash'?.5:.18;n.connect(f);f.connect(g);g.connect(a.destination);n.start();}catch(e){}}

function mergeG(gs){let pos=[],nor=[],idx=[],o=0;for(const g of gs){pos.push(...g.attributes.position.array);nor.push(...g.attributes.normal.array);idx.push(...Array.from(g.index.array).map(i=>i+o));o+=g.attributes.position.count;}
 const r=new THREE.BufferGeometry();r.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));r.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));r.setIndex(idx);return r;}

function logTex(){return canvasTex(1024,256,(x,W,H)=>{const f=fbm(4,12);const im=x.createImageData(W,H);// peeled cedar: warm, long grain, knots, darker where it is wet
 for(let j=0;j<H;j++)for(let i=0;i<W;i++){const u=i/W,v=j/H,g=f(u*.4,v*3)+Math.sin(v*60+f(u,v)*12)*.06,k=(j*W+i)*4;im.data[k]=196*(.7+g*.5);im.data[k+1]=140*(.7+g*.5);im.data[k+2]=96*(.7+g*.5);im.data[k+3]=255;}
 x.putImageData(im,0,0);for(let i=0;i<14;i++){const cx=rnd(W),cy=rnd(H),r=4+rnd(9);const gr=x.createRadialGradient(cx,cy,0,cx,cy,r*2);gr.addColorStop(0,'rgba(70,40,20,.9)');gr.addColorStop(.5,'rgba(110,70,40,.5)');gr.addColorStop(1,'rgba(110,70,40,0)');x.fillStyle=gr;x.beginPath();x.ellipse(cx,cy,r*2.5,r,0,0,7);x.fill();}
 const gb=x.createLinearGradient(0,0,0,H);gb.addColorStop(0,'rgba(60,40,25,0)');gb.addColorStop(.45,'rgba(60,40,25,.35)');gb.addColorStop(.55,'rgba(60,40,25,.35)');gb.addColorStop(1,'rgba(60,40,25,0)');x.fillStyle=gb;x.fillRect(0,0,W,H);});}
function endTex(){return canvasTex(256,256,(x,W,H)=>{x.fillStyle='#c89a68';x.fillRect(0,0,W,H);for(let r=4;r<128;r+=3+rnd(3)){x.strokeStyle=`rgba(${120+rnd(30)},${80+rnd(20)},50,.6)`;x.lineWidth=1+rnd(1.5);x.beginPath();x.arc(128+rs(2),128+rs(2),r,0,7);x.stroke();}
 x.strokeStyle='rgba(70,45,25,.6)';for(let i=0;i<5;i++){x.beginPath();x.moveTo(128,128);const a=rnd(7);x.lineTo(128+Math.cos(a)*120,128+Math.sin(a)*120);x.stroke();}});}

function buildWorld(){
 // far shore: rocky beach, forested ridge, snowy peaks; a floating boom pen of logs; a dock of spectators
 const f=fbm(6,5),f2=fbm(5,9);
 const ridge=new THREE.PlaneGeometry(1400,160,220,24);const rp=ridge.attributes.position;for(let i=0;i<rp.count;i++){const x=rp.getX(i),y=rp.getY(i);rp.setZ(i,Math.max(0,(y+80)/160)*(20+f((x+700)/1400,.3)*50));}
 ridge.computeVertexNormals();const rm=new THREE.Mesh(ridge,new THREE.MeshStandardMaterial({color:0x2a3a22,roughness:1}));rm.rotation.x=-Math.PI/2;rm.position.set(0,-1,-260);scene.add(rm);
 const tg=mergeG([0,1,2,3].map(k=>{const c=new THREE.ConeGeometry(1-k*.2,.42,9,1,true);c.translate(0,.2+k*.22,0);return c;}));
 const trees=new THREE.InstancedMesh(tg,new THREE.MeshStandardMaterial({color:0xffffff,roughness:.95,side:THREE.DoubleSide}),2400);const m=new THREE.Matrix4(),q=new THREE.Quaternion();let n=0;
 for(let i=0;i<2400;i++){const x=rs(600),z=-200-rnd(110),u=(x+700)/1400,gy=-1+Math.max(0,((260+z)*-1+80)/160)*(20+f(u,.3)*50);const h=8+rnd(10);m.compose(new V(x,gy-.5,z),q.setFromEuler(new THREE.Euler(0,rnd(6),0)),new V(h*.28,h,h*.28));trees.setMatrixAt(n,m);trees.setColorAt(n++,new THREE.Color().setHSL(.28+rnd(.07),.32+rnd(.12),.08+rnd(.06)));}
 scene.add(trees);
 const mt=new THREE.PlaneGeometry(3000,700,200,30);const mp=mt.attributes.position;const col=[];for(let i=0;i<mp.count;i++){const x=mp.getX(i),y=mp.getY(i),u=(x+1500)/3000,v=(y+350)/700,h=Math.max(0,v)*(80+f2(u,.5)*420)+f2(u*9,v*3)*40*v;mp.setZ(i,h);const snow=h>300?1:h>240?(h-240)/60:0;const c=new THREE.Color(0x56627a).lerp(new THREE.Color(0xf2f4f8),snow);col.push(c.r,c.g,c.b);}
 mt.setAttribute('color',new THREE.Float32BufferAttribute(col,3));mt.computeVertexNormals();const mm=new THREE.Mesh(mt,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.9,flatShading:true}));mm.rotation.x=-Math.PI/2;mm.position.set(0,-2,-900);scene.add(mm);
 // the boom pen: chained logs floating in a rectangle around the arena
 const bm=new THREE.MeshStandardMaterial({color:0x6a5440,roughness:.9});
 for(const[x,z,l,ry]of[[0,-7,16,Math.PI/2],[0,7,16,Math.PI/2],[-8,0,14,0],[8,0,14,0]]){for(let k=-l/2+1.2;k<l/2;k+=2.4){const b=new THREE.Mesh(new THREE.CylinderGeometry(.18,.2,2.3,12),bm);b.rotation.x=Math.PI/2;const g=new THREE.Group();g.add(b);g.rotation.y=ry;g.position.set(x+(ry?k:0),.02,z+(ry?0:k));scene.add(g);}}
 // the spectator dock on the near-left with a few people
 const wm=new THREE.MeshStandardMaterial({color:0x8a6a4a,roughness:.85});const dock=new THREE.Group();for(let i=0;i<20;i++){const pl=new THREE.Mesh(new THREE.BoxGeometry(.28,.07,3),wm);pl.position.set(i*.3,.45,0);pl.castShadow=pl.receiveShadow=true;dock.add(pl);}
 for(const sx of[0,5.7])for(const sz of[-1.3,1.3]){const p=new THREE.Mesh(new THREE.CylinderGeometry(.1,.11,1.6,8),wm);p.position.set(sx,-.3,sz);dock.add(p);}dock.position.set(-9.5,0,3.5);dock.rotation.y=.25;scene.add(dock);
 const shirts=[0xd0402a,0x2a6ac8,0xe8c040,0x3a8a4a,0xf0f0f0,0x8a3a8a];for(let i=0;i<6;i++){const h=S.person({lod:'lo',body:i%2?'f':'m',shirt:shirts[i],sleeve:'short',shorts:i%3===0,pants:0x3a3a48,skin:[0xe0b090,0xa06a48,0xc89070][i%3],hairStyle:i%2?'long':'crop'});
  const lp=new V(-9.2+i*.95,.48,3.3+rs(.6)).applyAxisAngle(new V(0,1,0),0);h.root.position.copy(lp);h.root.lookAt(0,.48,0);crowd.push({h,ph:rnd(6)});}
 splash=makeSplash();}

const SPL=500;function makeSplash(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(SPL*3),3));const pts=new THREE.Points(g,new THREE.PointsMaterial({color:0xeaf6ff,size:.07,transparent:true,opacity:.9,depthWrite:false}));pts.frustumCulled=false;scene.add(pts);
 const st=[];let k=0;return{burst(p,n,up,side){for(let i=0;i<n;i++){st[k++%SPL]={p:p.clone().add(new V(rs(.3),0,rs(.3))),v:new V(rs(side),1+rnd(up),rs(side)),t:1.5};}},
  tick(dt){const a=g.attributes.position.array;for(let j=0;j<SPL;j++){const s=st[j];if(!s||s.t<=0){a[j*3+1]=-99;continue;}s.t-=dt;s.v.y-=G*dt;s.p.addScaledVector(s.v,dt);if(s.p.y<0)s.t=0;a[j*3]=s.p.x;a[j*3+1]=s.p.y;a[j*3+2]=s.p.z;}g.attributes.position.needsUpdate=true;}};}
const ringTex=canvasTex(256,256,(x,w,h)=>{const g=x.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.8,'rgba(255,255,255,0)');g.addColorStop(.88,'rgba(255,255,255,.8)');g.addColorStop(.96,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,w,h);});
function ripple(p,s0){const m=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.MeshBasicMaterial({map:ringTex,transparent:true,opacity:.4,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.set(p.x,.03,p.z);scene.add(m);ripples.push({m,t:0,s0});}

function makeLog(){const g=new THREE.Group();const lt=logTex();lt.wrapS=lt.wrapT=THREE.RepeatWrapping;lt.repeat.set(2,1);const et=endTex();
 const body=new THREE.Mesh(new THREE.CylinderGeometry(R,R*1.04,LEN,48,8,true),new THREE.MeshStandardMaterial({map:lt,roughness:.55,bumpMap:lt,bumpScale:2}));body.rotation.z=Math.PI/2;body.castShadow=body.receiveShadow=true;g.add(body);
 for(const sx of[-1,1]){const e=new THREE.Mesh(new THREE.CircleGeometry(R*(sx>0?1.04:1),48),new THREE.MeshStandardMaterial({map:et,roughness:.8}));e.rotation.y=sx*Math.PI/2;e.position.x=sx*LEN/2;g.add(e);}
 // a painted stripe so the spin reads at a glance
 const stripe=new THREE.Mesh(new THREE.CylinderGeometry(R*1.006,R*1.04*1.006,.12,48,1,true,0,.5),new THREE.MeshStandardMaterial({color:0xc83a2a,roughness:.5}));stripe.rotation.z=Math.PI/2;g.add(stripe);
 const s2=stripe.clone();s2.position.x=1.3;g.add(s2);const s3=stripe.clone();s3.position.x=-1.3;g.add(s3);
 g.position.y=.03;scene.add(g);return g;}

/* ---------- rollers ----------
 Each roller has a stepping speed u (-1..1, in units of the log's top surface at full speed), a balance lean b (-1..1, sideways,
 past 1 they fall) and its rate db. The log's spin w is driven by both sets of feet through friction and slowed by the water. */
function roller(i){const hu=S.person({body:i?'f':'m',skin:i?0xd8a080:0xc08860,hair:i?0x2a1a10:0x5a3a20,hairStyle:i?'long':'crop',shirt:i?0x2a6ab0:0xc83a2a,sleeve:'short',shorts:true,pants:i?0x1a2a3a:0x2a2a2a,boots:0x8a8a80,bootH:.08});
 hu.root.position.set(i?.9:-.9,2*R*.35+R*.65,0);hu.root.rotation.y=i?-Math.PI/2:Math.PI/2;return{hu,i,u:0,b:0,db:0,ph:0,hop:0,dig:0,fall:0,fp:new V(),fv:new V(),cool:0,ai:{t:0,plan:0,react:0}};}
function poseRoller(r){const h=r.hu,ph=r.ph,s=Math.sin(ph),c=Math.cos(ph),run=Math.min(1,Math.abs(r.u)*1.3+.25),b=r.b;
 if(r.fall>0){const k=Math.min(1,r.fall*2);h.pose({spine:[0,0,b>0?-.6*k:.6*k],armL:[-1.5*k,0,-1.6],armR:[-1.5*k,0,1.6],legL:[.6*k,0,0],legR:[-.4*k,0,0],kneeL:[.8,0,0],kneeR:[.6,0,0]});return;}
 const hopK=r.hop>0?Math.sin(Math.min(1,(.4-r.hop)/.4)*Math.PI):0;
 // facing along the log, so a sideways lean is a roll about the body's forward axis (z of the bones)
 h.pose({hips:[0,0,0],spine:[.18,0,-b*.55],chest:[.05,0,-b*.25],neck:[0,0,b*.4],
  legL:[-.25-s*.35*run-hopK*.5,0,.18+b*.15],legR:[-.25+s*.35*run-hopK*.5,0,-.18+b*.15],kneeL:[.55+Math.max(0,c)*.6*run+hopK*.8,0,0],kneeR:[.55+Math.max(0,-c)*.6*run+hopK*.8,0,0],
  armL:[-.3,0,-1.1-b*.6+Math.sin(t*7+r.i)*.08],armR:[-.3,0,1.1-b*.6+Math.sin(t*6.3+r.i)*.08],foreL:[-.3,0,0],foreR:[-.3,0,0]});}

function placeRollers(){for(const r of R2){r.u=0;r.b=rs(.05);r.db=0;r.fall=0;r.hop=0;r.dig=0;r.hu.root.position.set(r.i?.9:-.9,log.position.y+R,0);r.hu.root.rotation.set(0,r.i?-Math.PI/2:Math.PI/2,0);}omega=0;}
function isCpu(i){return i===1&&opts.mode!=='2p';}
function nextBout(){phase='ready';wait=1.6;placeRollers();boutT=0;camMode='side';ui.banner('BOUT '+(bout+1),`FALLS ${falls[0]} - ${falls[1]} · THREE FALLS LOSE`,1300);}

function stepBout(dt,I){boutT+=dt;let torque=0;
 for(const r of R2){if(r.fall>0)continue;let want=0,dig=false,hop=false;
  if(isCpu(r.i))({want,dig,hop}=cpuThink(r,dt));
  else{const k=r.i===1?I2(I):opts.mode==='2p'?I1(I):I;want=(k.r?1:0)-(k.l?1:0);dig=k.aa;hop=k.ba;}
  r.cool=Math.max(0,r.cool-dt);if(dig&&r.cool<=0&&r.hop<=0){r.dig=.3;r.cool=1.4;snd('step');ui.pop((isCpu(r.i)?NAMES()[1]:NAMES()[r.i])+' DIGS IN','');}
  if(hop&&r.hop<=0&&r.cool<=.7){r.hop=.42;r.cool=Math.max(r.cool,.9);}
  // feet speed follows the input, quickly; digging in plants the feet
  const tgt=r.dig>0?0:want;r.u+=(tgt-r.u)*Math.min(1,dt*(r.dig>0?18:6));
  const surf=omega/WMAX;// the log's top-surface speed in the same units
  if(r.hop>0){r.hop-=dt;}else torque+=(r.u-surf)*(r.dig>0?5.5:2.2);
  // balance: an inverted pendulum that slips sideways when the feet don't keep up with the surface
  const mis=r.hop>0?0:(r.u-surf);// the log gets livelier the longer a bout runs: waves bump it and it is harder to stand still
  const live=1+boutT*.08;r.db+=(r.b*4*live+mis*-6.5*live+(r.dig>0?rs(2):0)+gauss()*1.3*live)*dt;r.db*=Math.exp(-dt*1.6);r.b+=r.db*dt;
  r.dig=Math.max(0,r.dig-dt);r.ph+=dt*(4+Math.abs(r.u)*14);
  if(Math.abs(r.b)>1){r.fall=.001;r.fv.set(0,1.2,Math.sign(r.b)*1.4);r.fp.copy(r.hu.root.position);falls[r.i]++;snd('splash');
   ui.banner(NAMES()[r.i]+' IS IN THE LAKE',`FALLS ${falls[0]} - ${falls[1]}`,1600);longest=Math.max(longest,boutT);phase='splash';wait=2.6;camMode='splash';}}
 omega+=(torque*WMAX*.55-omega*.35)*dt;omega=cl(omega,-WMAX*1.2,WMAX*1.2);}
function I1(I){return{l:I.down('KeyA'),r:I.down('KeyD'),aa:I.hit('Space')||I.hit('KeyF'),ba:I.hit('ShiftLeft')||I.hit('KeyX')};}
function I2(I){// player two: W A S D side of the keyboard is player one already, so player two takes the arrow keys: we read raw keys
 return{l:I.down('ArrowLeft'),r:I.down('ArrowRight'),aa:I.hit('ArrowUp')||I.hit('Enter'),ba:I.hit('ArrowDown')};}

function cpuThink(r,dt){const d=opts.diff,A=r.ai,o=R2[1-r.i];A.react-=dt;A.t-=dt;
 // read the log with a delay; steer the lean back with the feet like a skilled roller; now and then attack
 const surf=omega/WMAX,gain=[.8,1,1.2][d],noise=[.5,.3,.12][d];
 if(A.react<=0){A.react=[.24,.15,.08][d];A.want=cl(surf+(r.b*2.6+r.db*.9)*gain+gauss()*noise*.25,-1,1);}
 let dig=false,hop=false;
 if(A.t<=0){A.t=[4.5,3.2,2.2][d]+rnd(1.5);if(Math.abs(r.b)<.2&&Math.abs(r.db)<.3){if(Math.random()<.55)A.plan=-Math.sign(surf||1)*.8,A.planT=[.25,.35,.45][d];else dig=true;}}
 if(A.planT>0){A.planT-=dt;A.want=cl(A.plan+(r.b*2.6+r.db*.9)*gain,-1,1);}
 // a good roller hops the opponent's dig-in
 if(o.dig>.25&&Math.random()<[.1,.4,.75][d])hop=true;
 return{want:A.want??0,dig,hop};}

export default{id:'birling',name:'BIRLING',title:['BIR','LING'],eye:'LOG ROLLING · MOUNTAIN LAKE',vs:true,time:240,clocks:[[240,'4 MIN'],[420,'7 MIN'],[600,'10 MIN']],
 how:'Two of you on one floating log. Hold <b>left or right</b> to run it: match the log\'s speed or you start to tip, and step toward a lean to catch it. Throw your rival off by reversing hard, or <b>dig in</b> to stop the log dead. <b>Hop</b> over their dig-in. Three falls lose.',
 keys:[['Run the log (and catch a lean)','A D or Left Right'],['Dig in','Space'],['Hop','Shift'],['Player 2: run, dig in, hop','Left Right, Up, Down']],note:'Watch the two balance bars: the needle shows which way each roller is tipping.',
 stage:{sunElev:24,sunAzim:140,turbidity:3,rayleigh:1.2,mie:.003,exposure:.75,sunI:3.4,sunColor:0xfff0dc,hemiI:.45,skyCol:0x8ab4ff,groundCol:0x3a4a3a,fog:0xb8c8dc,fogNear:200,fogFar:2600,shadowBox:6,envGround:0x30404a,bloom:.2,haze:.1,shafts:.08,warm:0,fov:42},
 async init(s,u){S=s;ui=u;scene=S.scene;cam=S.cam;buildWorld();water=S.water(4000,0,{color:0x1a3a4a,distort:2.4,scale:2.6,speed:.45});log=makeLog();R2=[roller(0),roller(1)];placeRollers();S.follow(new V(0,0,0));this.menu();},
 menu(){camMode='attract';for(const g of gEls)g.hidden=true;},
 start(o){opts=o;falls=[0,0];bout=0;longest=0;nextBout();},
 update(dt,I){t+=dt;tick(dt);
  if(phase==='done')return;
  if(phase==='ready'){wait-=dt;for(const r of R2)poseRoller(r);if(wait<=0){phase='roll';ui.banner('ROLL!','',600);}gauges();return;}
  if(phase==='roll'){stepBout(dt,I);gauges();}
  if(phase==='splash'){wait-=dt;if(wait<=0){bout++;if(falls[0]>=FALLS||falls[1]>=FALLS){phase='done';return;}nextBout();}}},
 tick,attract(dt){t+=dt;omega=Math.sin(t*.4)*3;for(const r of R2){r.u=omega/WMAX;r.b=Math.sin(t*.9+r.i*2)*.15;r.ph+=dt*(4+Math.abs(r.u)*14);}tick(dt);},
 hud(){const n=NAMES();return[[n[0],falls[0]+(falls[0]===1?' FALL':' FALLS'),'p1'],[n[1],falls[1]+(falls[1]===1?' FALL':' FALLS'),'p2'],['BOUT',bout+1],['LOG',Math.round(Math.abs(omega)*R*3.6*10)/10+' KM/H']];},
 dbg(){return{phase,omega,falls,bout,r:R2.map(r=>({u:r.u,b:r.b,db:r.db,dig:r.dig,hop:r.hop}))};},
 over(){return phase==='done';},timeUp(){},
 result(){camMode='attract';for(const g of gEls)g.hidden=true;const n=NAMES(),w=falls[0]===falls[1]?-1:falls[0]<falls[1]?0:1;
  return{title:w<0?'DEAD HEAT':w===0?(opts.mode==='2p'?'PLAYER 1 WINS':'YOU WIN'):(opts.mode==='2p'?'PLAYER 2 WINS':'RIVAL WINS'),won:w===0,eye:'FINAL FALLS',
   stats:[[n[0]+' · FALLS',falls[0]],[n[1]+' · FALLS',falls[1]],['LONGEST BOUT',longest.toFixed(1)+' s'],['BOUTS',bout]],score:Math.max(0,(falls[1]-falls[0])*500+Math.round(longest*20)+falls[1]*200)};}};

function gauges(){for(let i=0;i<2;i++){if(!gEls[i])gEls[i]=ui.el('g-bal'+i,'panel gauge');const g=gEls[i],r=R2[i];g.hidden=false;g.style.cssText=`${i?'right':'left'}:24px;bottom:64px;width:220px`;
 const v=cl((r.b+1)/2,0,1);g.innerHTML=`<i>${NAMES()[i]} BALANCE${r.hop>0?' · HOP':r.dig>0?' · DIG':''}</i><div class="bar"><div class="zone" style="left:35%;width:30%"></div><div class="needle" style="left:${v*100}%"></div></div>`;}
 ui.hint(phase==='roll'?'HOLD LEFT / RIGHT TO RUN · SPACE DIGS IN · SHIFT HOPS':'');}

function tick(dt){water.tick(dt);splash.tick(dt);
 if(log){log.rotation.x-=omega*dt;log.position.y=.03+Math.sin(t*1.3)*.012;}
 for(const r of R2){if(r.fall>0){r.fall+=dt;r.fv.y-=G*dt;r.fp.addScaledVector(r.fv,dt);if(r.fp.y<-.2&&!r.splashed){r.splashed=true;splash.burst(new V(r.fp.x,0,r.fp.z),120,3,1.6);ripple(r.fp,2);}
   if(r.fp.y<-1.4){r.fp.y=-1.4;r.fv.set(0,0,0);}r.hu.root.position.copy(r.fp);r.hu.root.rotation.x=(r.fp.z>0?1:-1)*Math.min(1.4,r.fall*2.2)*(r.i?-1:1);}
  else{r.splashed=false;r.hu.root.rotation.x=0;const top=log.position.y+R;r.hu.root.position.y=top+(r.hop>0?Math.sin((.42-r.hop)/.42*Math.PI)*.22:0);r.hu.root.position.z=r.b*.06;}
  poseRoller(r);}
 if(Math.abs(omega)>2&&Math.random()<dt*Math.abs(omega)*.6){splash.burst(new V(rs(LEN/2),0,(omega>0?-1:1)*R*1.1),3,.6,.3);}
 for(const rp of ripples){rp.t+=dt;const s=rp.s0*(.3+rp.t*1.1);rp.m.scale.set(s,s,1);rp.m.material.opacity=Math.max(0,.45-rp.t*.15);}ripples=ripples.filter(rp=>{if(rp.t>3){scene.remove(rp.m);return false;}return true;});
 for(const c of crowd){c.ph+=dt;const cheer=phase==='splash'?1:.15;c.h.pose({armL:[-.2-cheer*Math.max(0,Math.sin(c.ph*6))*2.2,0,-.1],armR:[-.2-cheer*Math.max(0,Math.sin(c.ph*6+1))*2.2,0,.1]});}
 if(camMode==='attract'){const a=t*.05;cam.position.set(Math.sin(a)*3+2,1.5,6.5+Math.cos(a));cam.lookAt(0,.7,0);}
 else if(camMode==='splash'){const f=R2.find(r=>r.fall>0);const p=f?f.fp:new V();cam.position.lerp(new V(p.x+2.2,1.4,p.z+(p.z>0?3.2:4.2)),1-Math.exp(-dt*2));cam.lookAt(p.x,.4,p.z);}
 else{cam.position.lerp(new V(1.2,1.55,4.6),1-Math.exp(-dt*2.5));cam.lookAt(0,1.0,0);}
 S.follow(new V(0,0,0));}
