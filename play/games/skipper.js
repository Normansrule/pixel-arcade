// STONE SKIPPER: a lake at golden hour. Two throwers take turns: pick a stone from the three at your feet (flat ones skip,
// round ones sink), aim against the wind, stop the tilt needle and the power needle, and watch the stone skip across real
// reflective water. The skip physics follows what experiments on stone skipping found: about 20 degrees of tilt and a
// low, fast throw skip the most; a steep entry or a slow stone digs in and sinks.
import {THREE,canvasTex,fbm,mixPose,walkPose} from '../stage.js';
function mergeG(gs){let pos=[],nor=[],idx=[],o=0;for(const g0 of gs){const g=g0.index?g0:g0;const p=g.attributes.position.array,n=g.attributes.normal.array;pos.push(...p);nor.push(...n);const ix=g.index?Array.from(g.index.array):[...Array(p.length/3).keys()];idx.push(...ix.map(i=>i+o));o+=p.length/3;}const r=new THREE.BufferGeometry();r.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));r.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));r.setIndex(idx);return r;}
const V=THREE.Vector3,rnd=(a=1)=>Math.random()*a,rs=(a=1)=>(Math.random()*2-1)*a,cl=(x,a,b)=>Math.max(a,Math.min(b,x)),D2R=Math.PI/180;
let land=null,S,ui,scene,cam,water,P=[],stones=[],flight=null,ripples=[],splash=null,ducks=[],turn=0,phase='pick',pick=1,needle=0,nt=0,tilt=20,power=.7,aim=0,wind=0,
 tot=[0,0],best=[0,0],throws=[0,0],dist=[0,0],opts,cpuT=0,wait=0,camMode='thrower',t=0,attractA=0,throwAnim=0,stoneMesh=null,gaugeEl=null,log=[];
const THROWS=5,NAMES=()=>[opts.mode==='2p'?'PLAYER 1':'YOU',opts.mode==='2p'?'PLAYER 2':'RIVAL'];
const STONES=[{n:'FLAT SLATE',flat:1,mass:.9,col:0x5a5f66},{n:'RIVER DISC',flat:.85,mass:1,col:0x8a8478},{n:'SANDSTONE',flat:.6,mass:1.1,col:0xa8865a},{n:'ROUND PEBBLE',flat:.35,mass:1.2,col:0x6e6a62},{n:'BASALT CHIP',flat:.75,mass:1.25,col:0x2e3034}];

function stoneGeo(flat){const g=new THREE.SphereGeometry(.05,24,12);const p=g.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i)*(1.05-flat*.75),x=p.getX(i),z=p.getZ(i),n=1+Math.sin(x*80+z*60)*.04;p.setXYZ(i,x*n,y,z*n*1.08);}g.computeVertexNormals();return g;}
const stoneTex=canvasTex(256,256,(x,w,h)=>{const f=fbm(4,3);const im=x.createImageData(w,h);for(let j=0;j<h;j++)for(let i=0;i<w;i++){const v=f(i/w,j/h),k=(j*w+i)*4,s=150+v*100;im.data[k]=s;im.data[k+1]=s;im.data[k+2]=s*.97;im.data[k+3]=255;}x.putImageData(im,0,0);
 x.strokeStyle='rgba(255,255,255,.25)';x.lineWidth=1;for(let i=0;i<6;i++){x.beginPath();x.moveTo(rnd(w),0);x.bezierCurveTo(rnd(w),h/3,rnd(w),h*.6,rnd(w),h);x.stroke();}});

function buildWorld(T){
 // pebble beach: a sand / gravel blend with scattered stones (instanced), wet darker band at the waterline
 const beach=canvasTex(1024,1024,(x,w,h)=>{const f=fbm(8,11);const im=x.createImageData(w,h);for(let j=0;j<h;j++)for(let i=0;i<w;i++){const v=f(i/w,j/h),k=(j*w+i)*4,g=(Math.random()*.25);im.data[k]=120+v*80-g*60;im.data[k+1]=104+v*70-g*55;im.data[k+2]=80+v*60-g*50;im.data[k+3]=255;}x.putImageData(im,0,0);
  for(let i=0;i<2600;i++){const r=1+rnd(4),c=60+rnd(110)|0;x.fillStyle=`rgb(${c+10},${c+6},${c})`;x.beginPath();x.ellipse(rnd(w),rnd(h),r,r*.7,rnd(3),0,7);x.fill();x.fillStyle='rgba(255,255,255,.18)';x.beginPath();x.ellipse(0,0,0,0,0,0,7);}},1);
 beach.repeat.set(10,10);
 const shoreG=new THREE.PlaneGeometry(120,40,120,40);const sp=shoreG.attributes.position;for(let i=0;i<sp.count;i++){const x=sp.getX(i),y=sp.getY(i);// y runs inland
  const z=18-y;sp.setZ(i,Math.max(-.8,(z-.6)*.07+Math.sin(x*.3)*.03*Math.max(0,z)+Math.sin(x*.07+z*.2)*.4*Math.max(0,(z-8)/12)));}
 shoreG.computeVertexNormals();const shore=new THREE.Mesh(shoreG,new THREE.MeshStandardMaterial({map:beach,roughness:.92,color:0xd8ccb8}));shore.rotation.x=-Math.PI/2;shore.position.set(0,0,18);shore.receiveShadow=true;scene.add(shore);
 // loose stones on the beach
 const pg=new THREE.DodecahedronGeometry(.06,1);const pm=new THREE.MeshStandardMaterial({map:stoneTex,roughness:.7});const peb=new THREE.InstancedMesh(pg,pm,600);const m=new THREE.Matrix4(),q=new THREE.Quaternion(),s=new V();
 for(let i=0;i<600;i++){const x=rs(14),z=2.2+rnd(10);q.setFromEuler(new THREE.Euler(rnd(3),rnd(3),rnd(3)));const k=.4+rnd(1.6);s.set(k,k*.5,k*1.1);m.compose(new V(x,(z-.6)*.07-.01,z),q,s);peb.setMatrixAt(i,m);peb.setColorAt(i,new THREE.Color().setHSL(.08,.08,.25+rnd(.35)));}
 peb.castShadow=peb.receiveShadow=true;scene.add(peb);
 // reeds and grass tufts at the edges of the beach
 const rg=new THREE.ConeGeometry(.012,1,3);rg.translate(0,.5,0);const rm=new THREE.MeshStandardMaterial({color:0x6a7a3a,roughness:.8});const reeds=new THREE.InstancedMesh(rg,rm,900);
 for(let i=0;i<900;i++){const side=i%2?1:-1,x=side*(9+rnd(10)),z=.6+rnd(5);q.setFromEuler(new THREE.Euler(rs(.25),rnd(6),rs(.25)));const h=.6+rnd(1.2);m.compose(new V(x,(z-.6)*.07-.05,z),q,new V(1,h,1));reeds.setMatrixAt(i,m);reeds.setColorAt(i,new THREE.Color().setHSL(.16+rnd(.06),.45,.22+rnd(.18)));}
 reeds.castShadow=true;scene.add(reeds);
 // far shore: a forested ridge with conifers, then blue mountains in the haze
 const ridge=new THREE.PlaneGeometry(1400,140,200,20);const rp=ridge.attributes.position;const f=fbm(6,5);for(let i=0;i<rp.count;i++){const x=rp.getX(i),y=rp.getY(i);const u=(x+700)/1400;rp.setZ(i,Math.max(0,(y+70)/140)*(18+f(u,.3)*40));}
 ridge.computeVertexNormals();const rmesh=new THREE.Mesh(ridge,new THREE.MeshStandardMaterial({color:0x2e3a26,roughness:1}));rmesh.rotation.x=-Math.PI/2;rmesh.position.set(0,-1,-330);scene.add(rmesh);
 const tg=(()=>{const parts=[];for(let k=0;k<4;k++){const c=new THREE.ConeGeometry(1-k*.2,.42,9,1,true);c.translate(0,.2+k*.22,0);parts.push(c);}const tr=new THREE.CylinderGeometry(.05,.07,.25,5);tr.translate(0,.05,0);parts.push(tr);return mergeG(parts);})();const tm=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.95,side:THREE.DoubleSide});const trees=new THREE.InstancedMesh(tg,tm,2600);let n=0;
 for(let i=0;i<2600;i++){const x=rs(650),z=-270-rnd(110);const u=(x+700)/1400,y0=-1+Math.max(0,(-(z+330)+70)/140)*(18+f(u,.3)*40)*0;const hgt=7+rnd(9);
  const ground=-1+Math.max(0,((330+z)*-1+70)/140)*(18+f(u,.3)*40);q.setFromEuler(new THREE.Euler(0,rnd(6),0));m.compose(new V(x,ground-.5,z),q,new V(hgt*.28,hgt,hgt*.28));trees.setMatrixAt(n,m);trees.setColorAt(n,new THREE.Color().setHSL(.27+rnd(.07),.3+rnd(.15),.07+rnd(.06)));n++;}
 trees.count=n;scene.add(trees);
 const mt=new THREE.PlaneGeometry(3000,500,160,20);const mp=mt.attributes.position;const f2=fbm(5,9);for(let i=0;i<mp.count;i++){const x=mp.getX(i),y=mp.getY(i);const u=(x+1500)/3000,v=(y+250)/500;mp.setZ(i,Math.max(0,v)*(60+f2(u,.5)*240)+f2(u*9,v*3)*25*v);}
 mt.computeVertexNormals();const mm=new THREE.Mesh(mt,new THREE.MeshStandardMaterial({color:0x56627a,roughness:1,flatShading:true}));mm.rotation.x=-Math.PI/2;mm.position.set(0,-2,-900);scene.add(mm);
 // a wooden jetty to the right, for scale and reflection
 const wood=new THREE.MeshStandardMaterial({color:0x6a4a32,roughness:.85});const jet=new THREE.Group();for(let i=0;i<14;i++){const pl=new THREE.Mesh(new THREE.BoxGeometry(2.2,.08,.28),wood);pl.position.set(0,.55,-i*.34);pl.rotation.y=rs(.02);pl.castShadow=pl.receiveShadow=true;jet.add(pl);}
 for(let i=0;i<5;i++)for(const sx of[-1,1]){const po=new THREE.Mesh(new THREE.CylinderGeometry(.09,.1,2,8),wood);po.position.set(sx*1,-.3,-i*1.15);po.castShadow=true;jet.add(po);}
 jet.position.set(11,0,1.5);jet.rotation.y=-.2;scene.add(jet);
}

function duck(){const g=new THREE.Group(),body=new THREE.MeshStandardMaterial({color:0x6a5a48,roughness:.7}),head=new THREE.MeshStandardMaterial({color:0x1f5a3a,roughness:.35,metalness:.1});
 const b=new THREE.Mesh(new THREE.SphereGeometry(.16,16,10),body);b.scale.set(1,.62,1.5);b.position.y=.05;g.add(b);const tail=new THREE.Mesh(new THREE.ConeGeometry(.06,.14,8),body);tail.rotation.x=-1.9;tail.position.set(0,.1,-.24);g.add(tail);
 const h=new THREE.Mesh(new THREE.SphereGeometry(.075,14,10),head);h.position.set(0,.2,.18);g.add(h);const bk=new THREE.Mesh(new THREE.ConeGeometry(.025,.08,8),new THREE.MeshStandardMaterial({color:0xe8b030,roughness:.5}));bk.rotation.x=Math.PI/2;bk.position.set(0,.19,.28);g.add(bk);
 const ring=new THREE.Mesh(new THREE.TorusGeometry(.07,.008,6,16),new THREE.MeshStandardMaterial({color:0xf2f2f2}));ring.rotation.x=Math.PI/2;ring.position.set(0,.14,.15);g.add(ring);g.traverse(x=>{if(x.isMesh)x.castShadow=true;});return g;}

const ringTex=canvasTex(256,256,(x,w,h)=>{const g=x.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.78,'rgba(255,255,255,0)');g.addColorStop(.86,'rgba(255,255,255,.9)');g.addColorStop(.9,'rgba(40,50,60,.5)');g.addColorStop(.96,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,w,h);});
function ripple(p,big){const m=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.MeshBasicMaterial({map:ringTex,transparent:true,opacity:.4,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.set(p.x,.02,p.z);scene.add(m);ripples.push({m,t:0,big});}
const SPL=400;function makeSplash(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(SPL*3),3));const pts=new THREE.Points(g,new THREE.PointsMaterial({color:0xe8f4ff,size:.05,transparent:true,opacity:.9,depthWrite:false}));pts.frustumCulled=false;scene.add(pts);
 return{pts,v:[],n:0,burst(p,k,up){for(let i=0;i<k;i++){const j=this.n++%SPL;this.v[j]={p:p.clone(),v:new V(rs(1),1.5+rnd(up),rs(1)),t:1};}},tick(dt){const a=g.attributes.position.array;for(let j=0;j<SPL;j++){const s=this.v[j];if(!s||s.t<=0){a[j*3+1]=-99;continue;}s.t-=dt;s.v.y-=9.8*dt;s.p.addScaledVector(s.v,dt);if(s.p.y<0)s.t=0;a[j*3]=s.p.x;a[j*3+1]=s.p.y;a[j*3+2]=s.p.z;}g.attributes.position.needsUpdate=true;}};}

/* ----- throwers ----- */
const POSE_IDLE={armL:[0,0,-.08],armR:[0,0,.08],foreL:[-.15,0,0],foreR:[-.15,0,0]};
// side-arm skip throw for a right-hander facing +z (the lake is -z, so the body is turned): windup -> release -> follow
function throwPose(k){// k: 0 set, .5 wound up, .7 release, 1 follow-through
 const wind=cl(k/.5,0,1),rel=cl((k-.5)/.25,0,1),fol=cl((k-.75)/.25,0,1);
 const crouch=wind*.35;
 return{hips:[0,0,0],spine:[.25*wind,-.7*wind+1.3*rel-.3*fol,0],chest:[.1*wind,-.4*wind+.6*rel,0],
  legL:[-.45*wind,0,.1*wind],kneeL:[.5*wind,0,0],legR:[.25*wind+.3*rel,0,-.1],kneeR:[.6*crouch+.3*rel,0,0],
  armR:[.2*wind-.5*rel,0,1.1*wind+.2*rel-.6*fol],foreR:[-.5*wind-.3*rel,0,0],handR:[0,0,.3*wind],
  armL:[-.4*wind,0,-.7*wind],foreL:[-.6*wind,0,0]};}

function makeThrower(i){const hu=S.person({body:i?'f':'m',skin:i?0xc89070:0xe0b090,hair:i?0x2a1a10:0x6a4a2a,shirt:i?0x2a5a9a:0xb8402a,sleeve:'long',pants:i?0x3a3a42:0x4a4034,boots:0x3a2a1e,bootH:.12});
 hu.root.position.set(i?-2.4:0,(2.6-.6)*.07,2.6);hu.root.rotation.y=Math.PI;// face the lake (-z)
 return hu;}

function stoneOptions(){const out=[];const pool=[...STONES];for(let i=0;i<3;i++){const s=pool.splice(Math.floor(rnd(pool.length)),1)[0];out.push({...s,flat:cl(s.flat+rs(.08),.2,1)});}return out;}
function showStones(){for(const s of stones)scene.remove(s.m);stones=[];const opt=stoneOptions(),base=P[turn].root.position;
 opt.forEach((o,i)=>{const m=new THREE.Mesh(stoneGeo(o.flat),new THREE.MeshStandardMaterial({map:stoneTex,color:o.col,roughness:.55,metalness:.02}));m.position.set(base.x-.6+i*.6,base.y+.03-.06,base.z-.9);m.rotation.y=rnd(6);m.castShadow=true;scene.add(m);stones.push({...o,m});});pick=1;}

function gauge(label,val,zone){if(!gaugeEl)gaugeEl=ui.el('g-needle','panel gauge');gaugeEl.style.cssText='left:50%;bottom:64px;transform:translateX(-50%)';
 gaugeEl.innerHTML=`<i>${label}</i><div class="bar">${zone?`<div class="zone" style="left:${zone[0]*100}%;width:${(zone[1]-zone[0])*100}%"></div>`:''}<div class="fill" style="width:${val*100}%"></div><div class="needle" style="left:${val*100}%"></div></div>`;gaugeEl.hidden=false;}

function nextTurn(){if(throws[0]>=THROWS&&throws[1]>=THROWS){phase='done';return;}turn=throws[0]>throws[1]?1:throws[1]>throws[0]?0:turn===0&&throws[0]===throws[1]&&throws[0]>0?0:turn;
 if(throws[0]===throws[1])turn=0;else turn=throws[0]<throws[1]?0:1;
 phase='pick';wind=rs(1)*(.5+opts.diff*.4);aim=0;showStones();camMode='thrower';cpuT=.6+rnd(.6);
 ui.banner(turn===0?NAMES()[0]+' TO THROW':NAMES()[1]+' TO THROW',`THROW ${throws[turn]+1} OF ${THROWS} · WIND ${Math.abs(wind*4).toFixed(1)} M/S ${wind>0?'→':'←'}`,1400);}

function launch(){if(gaugeEl)gaugeEl.hidden=true;ui.hint('');const st=stones[pick];const hu=P[turn],base=hu.root.position;const v0=11+power*15,elev=(3+ (1-power)*6)*D2R;
 const dir=new V(Math.sin(aim*D2R),0,-Math.cos(aim*D2R));const m=st.m;m.position.set(base.x+.35,1.0,base.z-.5);
 flight={st,m,p:m.position.clone(),v:dir.clone().multiplyScalar(v0*Math.cos(elev)).add(new V(0,v0*Math.sin(elev),0)),tilt,skips:0,spin:0,from:m.position.clone(),alive:true,t:0,sinkT:0};
 stones=stones.filter(s=>s!==st);for(const s of stones)scene.remove(s.m);stones=[];phase='flight';camMode='chase';}

function stepFlight(dt){const F=flight,st=F.st;if(!F.alive){F.sinkT+=dt;F.m.position.y-=dt*.4;if(F.sinkT>1.6)finishThrow();return;}
 F.t+=dt;F.v.y-=9.81*dt;F.v.x+=wind*.35*dt;F.v.multiplyScalar(1-.015*dt/st.mass);F.p.addScaledVector(F.v,dt);F.spin+=dt*40;
 F.m.position.copy(F.p);F.m.rotation.set(-F.tilt*D2R,F.spin,0);
 for(const d of ducks)if(F.p.distanceTo(d.position)<.35&&F.p.y<.4){ui.pop('QUACK!','bad');splash.burst(F.p,30,2);d.userData.flee=2;F.alive=false;ripple(F.p,true);return;}
 if(F.p.y<=0){const vh=Math.hypot(F.v.x,F.v.z),beta=Math.atan2(-F.v.y,vh)/D2R,q=1-Math.abs(F.tilt-20)/28,ok=beta<24&&vh>3.2&&q>0&&F.tilt>4;
  if(ok&&Math.random()<.97){F.skips++;F.p.y=.001;const keep=.78+.1*q*st.flat;F.v.x*=keep;F.v.z*=keep;F.v.y=Math.abs(F.v.y)*(.32+.25*q*st.flat)+.4*st.flat;ripple(F.p,false);splash.burst(F.p,6,.6);
   if(F.skips>1&&F.skips%5===0)ui.pop(F.skips+' SKIPS','gold');}
  else{F.alive=false;ripple(F.p,true);splash.burst(F.p,40,2.4);F.p.y=0;}}}

function finishThrow(){const F=flight,d=Math.round(Math.hypot(F.p.x-F.from.x,F.p.z-F.from.z));scene.remove(F.m);throws[turn]++;tot[turn]+=F.skips;best[turn]=Math.max(best[turn],F.skips);dist[turn]+=d;
 log.push({who:turn,skips:F.skips,d});land=F.p.clone();camMode='land';const great=F.skips>=12;ui.banner(F.skips===0?'PLOP.':F.skips+(F.skips===1?' SKIP':' SKIPS'),`${d} M${great?' · BEAUTIFUL THROW':''}`,1500);flight=null;phase='wait';wait=1.7;}

function cpuThink(dt){const diff=opts.diff,err=[.75,.35,.1][diff];
 if(phase==='pick'){cpuT-=dt;if(cpuT<=0){pick=stones.reduce((b,s,i)=>s.flat+rs(err)>stones[b].flat?i:b,0);aim=-wind*8*(diff/2)+rs(err*10);phase='tilt';nt=rnd(6);}}
 else if(phase==='tilt'){const goal=(20+rs(err*30))/45;if(Math.abs(needle-goal)<.03){tilt=needle*45;phase='power';nt=rnd(6);}}
 else if(phase==='power'){const goal=cl(.92-err*rnd(1.2),.3,1);if(Math.abs(needle-goal)<.03){power=needle;throwAnim=.001;phase='throw';}}}

export default{id:'stoneskipper',name:'STONE SKIPPER',title:['STONE','SKIPPER'],eye:'LAKESIDE AT GOLDEN HOUR',vs:true,time:180,clocks:[[180,'3 MIN'],[300,'5 MIN'],[600,'10 MIN']],
 how:'Pick a stone from the three at your feet, aim against the wind, then stop the <b>TILT</b> needle (about 20 degrees skips best) and the <b>POWER</b> needle. Low, fast and flat skips furthest; steep or slow stones dig in and sink. Five throws each: most skips wins. Don\'t hit the ducks.',
 keys:[['Choose a stone','← →'],['Aim','← →'],['Stop a needle / throw','Space Enter Click'],['Go back a step','Shift']],note:'Score: 100 per skip plus a metre for every metre the stones travelled.',
 stage:{sunElev:9,sunAzim:222,turbidity:5,rayleigh:1.8,mie:.005,exposure:.6,haze:.12,shafts:.18,bloom:.25,sunI:3,sunColor:0xffc890,hemiI:.3,fog:0xc9b6a2,fogNear:150,fogFar:2600,shadowBox:8,envGround:0x4a4030,warm:.08},
 async init(s,u){S=s;ui=u;scene=S.scene;cam=S.cam;buildWorld();water=S.water(4000,0,{color:0x16303a,distort:1.6,scale:2.2,speed:.3});
  P=[makeThrower(0),makeThrower(1)];for(let i=0;i<6;i++){const d=duck();d.position.set(rs(30),0,-20-rnd(60));d.rotation.y=rnd(6);d.userData={vx:rs(.3),ph:rnd(6),flee:0};scene.add(d);ducks.push(d);}
  splash=makeSplash();S.follow(new V(0,0,0));this.menu();},
 menu(){camMode='attract';for(const h of P)h.pose(POSE_IDLE);if(gaugeEl)gaugeEl.hidden=true;},
 start(o){opts=o;tot=[0,0];best=[0,0];throws=[0,0];dist=[0,0];log=[];turn=0;flight=null;nextTurn();},
 update(dt,I){t+=dt;tick(dt);const human=turn===0||opts.mode==='2p';
  if(phase==='wait'){wait-=dt;if(wait<=0)nextTurn();return;}if(phase==='flight'){stepFlight(dt);return;}
  if(phase==='throw'){throwAnim+=dt*1.6;P[turn].pose(throwPose(cl(throwAnim,0,1)));if(throwAnim>=.68&&!flight)launch();return;}
  if(phase==='done')return;
  needle=(Math.sin((nt+=dt*(phase==='tilt'?2.1:2.9)))+1)/2;
  if(!human){cpuThink(dt);}
  else{if(phase==='pick'){if(I.la)pick=(pick+2)%3;if(I.ra)pick=(pick+1)%3;if(I.aa){phase='aim';}}
   else if(phase==='aim'){aim=cl(aim+((I.r?1:0)-(I.l?1:0))*dt*14,-20,20);if(I.aa){phase='tilt';nt=-Math.PI/2;}if(I.ba)phase='pick';}
   else if(phase==='tilt'){if(I.aa){tilt=needle*45;phase='power';nt=-Math.PI/2;}if(I.ba)phase='aim';}
   else if(phase==='power'){if(I.aa){power=needle;throwAnim=.001;phase='throw';}if(I.ba)phase='tilt';}}
  // wind up as the power needle climbs
  if(phase==='power')P[turn].pose(throwPose(needle*.5));else if(phase!=='throw')P[turn].pose(POSE_IDLE);
  stones.forEach((s,i)=>{s.m.position.y=P[turn].root.position.y-.03+(i===pick&&phase==='pick'?.08+Math.sin(t*5)*.03:0);});
  if(phase==='pick'){const s=stones[pick];ui.hint(human?`${s.n} · FLATNESS ${Math.round(s.flat*100)}% · ← → CHOOSE · SPACE TAKE IT`:NAMES()[1]+' IS CHOOSING A STONE');gauge('STONE',s.flat,[.7,1]);}
  else if(phase==='aim'){ui.hint(`AIM ${aim>0?'RIGHT':'LEFT'} ${Math.abs(aim).toFixed(0)}° · WIND ${wind>0?'→':'←'} · SPACE TO SET`);gauge('AIM',(aim+20)/40,[.45,.55]);}
  else if(phase==='tilt'){ui.hint(human?'TILT: STOP NEAR 20°':'');gauge(`TILT ${Math.round(needle*45)}°`,needle,[15/45,25/45]);}
  else if(phase==='power'){ui.hint(human?'POWER: STOP IT HIGH':'');gauge(`POWER ${Math.round(needle*100)}%`,needle,[.82,1]);}},
 tick,
 attract(dt){t+=dt;tick(dt);for(const h of P)h.pose(POSE_IDLE);},
 hud(){const n=NAMES();return[[n[0],tot[0]+' SKIPS',turn===0?'p1 on':'p1'],[n[1],tot[1]+' SKIPS',turn===1?'p2 on':'p2'],['THROW',Math.min(THROWS,Math.max(throws[0],throws[1])+ (phase==='done'?0:1))+' / '+THROWS],['WIND',(wind>0?'→ ':'← ')+Math.abs(wind*4).toFixed(1)]];},
 dbg(){return{phase,needle,turn,tot,throws,skips:flight?flight.skips:null,fy:flight?flight.p.y:null,fz:flight?flight.p.z:null};},
 over(){return phase==='done';},
 timeUp(){},
 result(){camMode='attract';const n=NAMES(),w=tot[0]===tot[1]?(dist[0]===dist[1]?-1:dist[0]>dist[1]?0:1):tot[0]>tot[1]?0:1;if(gaugeEl)gaugeEl.hidden=true;ui.hint('');
  return{title:w<0?'DEAD HEAT':w===0?(opts.mode==='2p'?'PLAYER 1 WINS':'YOU WIN'):(opts.mode==='2p'?'PLAYER 2 WINS':'RIVAL WINS'),won:w===0,eye:'FINAL SKIPS',
   stats:[[n[0]+' · TOTAL SKIPS',tot[0]],[n[1]+' · TOTAL SKIPS',tot[1]],[n[0]+' · BEST THROW',best[0]+' skips'],[n[0]+' · DISTANCE',dist[0]+' m']],score:tot[0]*100+dist[0]};}};

function tick(dt){water.tick(dt);if(splash)splash.tick(dt);
 for(const r of ripples){r.t+=dt;const s=(r.big?1.4:.8)*(.15+r.t*.9);r.m.scale.set(s,s,1);r.m.material.opacity=Math.max(0,.45-r.t*.17);}ripples=ripples.filter(r=>{if(r.t>2.8){scene.remove(r.m);return false;}return true;});
 for(const d of ducks){const u=d.userData;u.ph+=dt;if(u.flee>0){u.flee-=dt;d.position.z-=dt*2.5;}d.position.x+=Math.sin(u.ph*.3)*.25*dt;d.position.y=Math.sin(u.ph*1.7)*.015;d.rotation.y+=Math.sin(u.ph*.2)*.1*dt;if(d.position.z<-90)d.position.z=-25;}
 // camera
 const hu=P[turn]||P[0],base=hu?hu.root.position:new V();
 if(camMode==='attract'){attractA+=dt*.05;cam.position.set(Math.sin(attractA)*3+3.5,2.1,6.5+Math.cos(attractA)*1.2);cam.lookAt(-1.2,.9,-6);}
 else if(camMode==='chase'&&flight){const f=flight.m.position;const want=new V(f.x+1.2,Math.max(.7,f.y+.9),f.z+4.5);cam.position.lerp(want,1-Math.exp(-dt*4));cam.lookAt(f.x,Math.max(0,f.y)*.5,f.z-6);}
 else if(camMode==='land'&&land){const want=new V(land.x+2,2.2,land.z+7);cam.position.lerp(want,1-Math.exp(-dt*2));cam.lookAt(land.x,0,land.z);}
 else{const want=new V(base.x+1.5,base.y+2.3,base.z+3.4);cam.position.lerp(want,1-Math.exp(-dt*3));cam.lookAt(base.x-.6+aim*.1,base.y+.4,base.z-16);}
 S.follow(camMode==='chase'&&flight?flight.m.position:base);}
