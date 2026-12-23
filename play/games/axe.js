// AXE HOUSE: an outdoor axe-throwing range in a pine clearing at dusk, under string lights. Two throwers take turns at one
// lane, ten throws each. The axe spins at a steady rate, so whether it sticks depends on how far you stand and how hard you
// throw: one full turn on the way and the blade bites; a quarter turn either way and the handle slaps the board and the axe
// drops. Step forward or back to suit your throw, steady the sway on the target, hold to swing and let go in the spin zone.
// On your tenth throw you may call a CLUTCH: aim for one of the small blue dots, worth 8, or nothing.
import {THREE,canvasTex,fbm} from '../stage.js';
const V=THREE.Vector3,rnd=(a=1)=>Math.random()*a,rs=(a=1)=>(Math.random()*2-1)*a,cl=(x,a,b)=>Math.max(a,Math.min(b,x)),gauss=()=>{let s=0;for(let i=0;i<4;i++)s+=Math.random();return(s-2)/.58;};
const THROWS=10,OMEGA=10,BZ=-4.2,BY=1.52,LINE=-1.1,G=9.81,HALF=.6;
const RINGS=[[.075,6],[.18,4],[.29,3],[.4,2],[.55,1]],CLUTCH=[[-.42,.42],[.42,.42]],CLR=.045;
let S,ui,scene,cam,P=[],axe,board,marks=[],chips,opts,turn=0,phase='ready',dist=3.66,aim=new V(),sway=new V(),swT=0,power=0,pdir=1,charging=false,
 swing=0,flight=null,stuck=[],tot=[0,0],throws=[0,0],hits=[0,0],bulls=[0,0],clutchCall=false,wait=0,cpu=null,camMode='attract',t=0,shake=0,slow=1,last=null,gEl=null,lights=[],AC=null;
const NAMES=()=>[opts&&opts.mode==='2p'?'PLAYER 1':'YOU',opts&&opts.mode==='2p'?'PLAYER 2':'RIVAL'];

/* ---------- sound: a woody thunk, a steel clang, a whoosh ---------- */
function snd(kind){try{AC=AC||new AudioContext();const a=AC,t0=a.currentTime,o=a.createGain();o.connect(a.destination);
 const n=a.createBufferSource(),len=kind==='whoosh'?.35:.25,b=a.createBuffer(1,a.sampleRate*len,a.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,kind==='thunk'?6:2);n.buffer=b;
 const f=a.createBiquadFilter();f.type=kind==='clang'?'bandpass':'lowpass';f.frequency.value=kind==='thunk'?380:kind==='clang'?2400:900;f.Q.value=kind==='clang'?8:1;n.connect(f);f.connect(o);
 o.gain.setValueAtTime(kind==='whoosh'?.12:.7,t0);o.gain.exponentialRampToValueAtTime(.001,t0+len);n.start();
 if(kind==='thunk'){const s=a.createOscillator();s.frequency.setValueAtTime(140,t0);s.frequency.exponentialRampToValueAtTime(60,t0+.15);const g=a.createGain();g.gain.setValueAtTime(.5,t0);g.gain.exponentialRampToValueAtTime(.001,t0+.18);s.connect(g);g.connect(a.destination);s.start();s.stop(t0+.2);}
 if(kind==='clang'){for(const fr of[1870,2930]){const s=a.createOscillator();s.frequency.value=fr;const g=a.createGain();g.gain.setValueAtTime(.06,t0);g.gain.exponentialRampToValueAtTime(.001,t0+.6);s.connect(g);g.connect(a.destination);s.start();s.stop(t0+.6);}}}catch(e){}}

/* ---------- textures ---------- */
const woodTex=(w,h,base,lines)=>canvasTex(w,h,(x,W,H)=>{const f=fbm(3,5);const im=x.createImageData(W,H);for(let j=0;j<H;j++)for(let i=0;i<W;i++){const v=f(i/W*.6,j/H*4)+Math.sin(i/W*lines+f(i/W,j/H)*6)*.08,k=(j*W+i)*4;
 im.data[k]=base[0]*(.75+v*.5);im.data[k+1]=base[1]*(.75+v*.5);im.data[k+2]=base[2]*(.75+v*.5);im.data[k+3]=255;}x.putImageData(im,0,0);});
function boardTex(){return canvasTex(1024,1024,(x,W,H)=>{const f=fbm(6,21);const im=x.createImageData(W,H);
 // five vertical planks of soft pine, end-grain rings faint, darker seams, chewed up around the centre by old throws
 for(let j=0;j<H;j++)for(let i=0;i<W;i++){const pl=Math.floor(i/(W/5)),u=i/W,v=j/H,g=f(u*.5+pl*.3,v*2.5),gr=Math.sin((u*5%1)*40+g*9)*.5+.5,k=(j*W+i)*4;
  const d=Math.hypot(u-.5,v-.5),wear=Math.max(0,.36-d)*1.2*(.6+f(u*8,v*8));const c=[214,176,128].map((c,n)=>c*(.82+g*.3+gr*.05-wear*.5)-(n===2?wear*30:0));
  im.data[k]=c[0];im.data[k+1]=c[1];im.data[k+2]=c[2];im.data[k+3]=255;}
 x.putImageData(im,0,0);x.fillStyle='rgba(60,38,20,.55)';for(let p=1;p<5;p++)x.fillRect(p*W/5-2,0,4,H);
 const c=W/2,s=W/1.2;// 1.2 m board -> pixels per metre
 const ring=(r,col,lw)=>{x.strokeStyle=col;x.lineWidth=lw;x.beginPath();x.arc(c,c,r*s,0,7);x.stroke();};
 x.globalAlpha=.88;x.fillStyle='#b8201c';x.beginPath();x.arc(c,c,.075*s,0,7);x.fill();
 for(const[r]of RINGS.slice(1))ring(r,'#141210',7);ring(.075,'#141210',6);
 x.fillStyle='#1d56b8';for(const[cx,cy]of CLUTCH){x.beginPath();x.arc(c+cx*s,c-cy*s,CLR*s,0,7);x.fill();}
 x.globalAlpha=.7;x.fillStyle='#141210';x.font='bold 34px sans-serif';x.textAlign='center';x.textBaseline='middle';
 [['4',.13],['3',.235],['2',.345],['1',.475]].forEach(([n,r])=>x.fillText(n,c,c-r*s));x.globalAlpha=1;
 // old cuts
 x.strokeStyle='rgba(40,25,12,.6)';x.lineWidth=3;for(let i=0;i<160;i++){const a=rnd(7),r=Math.pow(rnd(1),.7)*.5*s,px=c+Math.cos(a)*r,py=c+Math.sin(a)*r;x.beginPath();x.moveTo(px-12,py+rs(2));x.lineTo(px+12,py+rs(2));x.stroke();}});}
function chainTex(){return canvasTex(128,128,(x,W,H)=>{x.clearRect(0,0,W,H);x.strokeStyle='rgba(190,195,200,1)';x.lineWidth=3;for(let k=-1;k<3;k++){x.beginPath();x.moveTo(k*64,0);x.lineTo(k*64+128,128);x.stroke();x.beginPath();x.moveTo(k*64+128,0);x.lineTo(k*64,128);x.stroke();}},6);}

/* ---------- the range ---------- */
function buildWorld(){
 const dirt=canvasTex(1024,1024,(x,W,H)=>{const f=fbm(8,3);const im=x.createImageData(W,H);for(let j=0;j<H;j++)for(let i=0;i<W;i++){const v=f(i/W,j/H),k=(j*W+i)*4,g=rnd(.2);im.data[k]=92+v*60-g*40;im.data[k+1]=74+v*48-g*36;im.data[k+2]=54+v*36-g*30;im.data[k+3]=255;}x.putImageData(im,0,0);
  for(let i=0;i<3000;i++){const c=70+rnd(90)|0;x.fillStyle=`rgba(${c+20},${c+12},${c},.8)`;x.beginPath();x.ellipse(rnd(W),rnd(H),1+rnd(3),1+rnd(2),rnd(3),0,7);x.fill();}
  x.fillStyle='rgba(60,80,30,.5)';for(let i=0;i<900;i++){x.fillRect(rnd(W),rnd(H),1,3+rnd(5));}},1);dirt.repeat.set(16,16);
 const gnd=new THREE.Mesh(new THREE.PlaneGeometry(200,200),new THREE.MeshStandardMaterial({map:dirt,roughness:.95}));gnd.rotation.x=-Math.PI/2;gnd.receiveShadow=true;scene.add(gnd);
 // deck under the lane
 const deckT=woodTex(512,512,[150,110,74],60);deckT.wrapS=deckT.wrapT=THREE.RepeatWrapping;deckT.repeat.set(3,6);
 const deck=new THREE.Mesh(new THREE.BoxGeometry(3.4,.12,7.6),new THREE.MeshStandardMaterial({map:deckT,roughness:.8}));deck.position.set(0,.06,-1.6);deck.receiveShadow=true;deck.castShadow=true;scene.add(deck);
 // throw line
 const ln=new THREE.Mesh(new THREE.PlaneGeometry(3.2,.06),new THREE.MeshStandardMaterial({color:0xd8d0b0,roughness:.6}));ln.rotation.x=-Math.PI/2;ln.position.set(0,.125,LINE);scene.add(ln);
 // board: a frame of posts, a backing of heavy boards, and the target face
 const postM=new THREE.MeshStandardMaterial({map:woodTex(256,512,[110,78,50],30),roughness:.85});
 const back=new THREE.Mesh(new THREE.BoxGeometry(1.8,2.6,.16),postM);back.position.set(0,1.3,BZ-.16);back.castShadow=back.receiveShadow=true;scene.add(back);
 board=new THREE.Mesh(new THREE.BoxGeometry(1.2,1.2,.08),[postM,postM,postM,postM,new THREE.MeshStandardMaterial({map:boardTex(),roughness:.86}),postM]);board.position.set(0,BY,BZ-.04);board.castShadow=board.receiveShadow=true;scene.add(board);
 // side walls: posts, rails and chain-link, a roof beam with string lights
 const ch=new THREE.MeshStandardMaterial({map:chainTex(),transparent:true,alphaTest:.4,side:THREE.DoubleSide,metalness:.8,roughness:.4});ch.map.repeat.set(18,7);
 for(const sx of[-1.6,1.6]){for(let i=0;i<4;i++){const p=new THREE.Mesh(new THREE.BoxGeometry(.14,2.9,.14),postM);p.position.set(sx,1.45,BZ-.1+i*1.75);p.castShadow=true;scene.add(p);}
  const net=new THREE.Mesh(new THREE.PlaneGeometry(5.4,2.2),ch);net.rotation.y=Math.PI/2;net.position.set(sx,1.3,BZ+2.6);scene.add(net);
  const rail=new THREE.Mesh(new THREE.BoxGeometry(.1,.1,5.6),postM);rail.position.set(sx,2.85,BZ+2.6);rail.castShadow=true;scene.add(rail);}
 for(let i=0;i<4;i++){const beam=new THREE.Mesh(new THREE.BoxGeometry(3.4,.14,.12),postM);beam.position.set(0,2.9,BZ-.1+i*1.75);beam.castShadow=true;scene.add(beam);}
 // string lights: two sagging strands with warm bulbs; a few real point lights carry the glow
 const bulbM=new THREE.MeshStandardMaterial({color:0xffe0a0,emissive:0xffb050,emissiveIntensity:2.2});const wireM=new THREE.LineBasicMaterial({color:0x1a1410});
 for(const sx of[-1.2,1.2]){const pts=[];for(let i=0;i<=24;i++){const u=i/24,z=BZ+.2+u*6.2,y=2.78-Math.sin(u*Math.PI*3%Math.PI)*.22-.04;pts.push(new V(sx,y,z));if(i%2===0){const b=new THREE.Mesh(new THREE.SphereGeometry(.035,10,8),bulbM);b.position.set(sx,y-.06,z);scene.add(b);}}
  scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),wireM));}
 for(const z of[BZ+.6,BZ+3.2,BZ+5.6]){const L=new THREE.PointLight(0xffb868,9,8,1.5);L.position.set(0,2.55,z);scene.add(L);lights.push(L);}
 const spot=new THREE.SpotLight(0xfff0d8,9,10,.36,.6,1.2);spot.position.set(0,2.75,BZ+2.2);spot.target=board;spot.castShadow=true;spot.shadow.mapSize.set(1024,1024);scene.add(spot);
 // a stump with spare axes, a lantern and a bench at the back
 const stump=new THREE.Mesh(new THREE.CylinderGeometry(.28,.32,.5,18),new THREE.MeshStandardMaterial({map:woodTex(256,128,[100,72,46],20),roughness:.9}));stump.position.set(-1.1,.37,1.2);stump.castShadow=true;scene.add(stump);
 for(let i=0;i<2;i++){const a=makeAxe();a.position.set(-1.1+rs(.06),.75,1.2+i*.08-.04);a.rotation.set(-.2+i*.15,rs(.5),.1);scene.add(a);}
 const benchM=new THREE.MeshStandardMaterial({map:woodTex(256,64,[120,86,56],10),roughness:.85});const bench=new THREE.Group();const top=new THREE.Mesh(new THREE.BoxGeometry(1.6,.07,.36),benchM);top.position.y=.45;bench.add(top);
 for(const sx of[-.7,.7]){const l=new THREE.Mesh(new THREE.BoxGeometry(.08,.45,.3),benchM);l.position.set(sx,.22,0);bench.add(l);}bench.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true;});bench.position.set(1.0,0,2.4);scene.add(bench);
 // pine forest all round
 const tg=(()=>{const g=new THREE.BufferGeometry(),parts=[];for(let k=0;k<4;k++){const c=new THREE.ConeGeometry(1-k*.2,.42,9,1,true);c.translate(0,.2+k*.22,0);parts.push(c);}const tr=new THREE.CylinderGeometry(.05,.07,.3,6);tr.translate(0,.02,0);parts.push(tr);
  let pos=[],nor=[],idx=[],o=0;for(const p of parts){pos.push(...p.attributes.position.array);nor.push(...p.attributes.normal.array);idx.push(...Array.from(p.index.array).map(i=>i+o));o+=p.attributes.position.count;}
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setIndex(idx);return g;})();
 const trees=new THREE.InstancedMesh(tg,new THREE.MeshStandardMaterial({color:0xffffff,roughness:.95,side:THREE.DoubleSide}),700);const m=new THREE.Matrix4(),q=new THREE.Quaternion();let n=0;
 for(let i=0;i<700;i++){const a=rnd(Math.PI*2),r=16+Math.pow(rnd(1),.6)*80,x=Math.cos(a)*r,z=Math.sin(a)*r-2;const h=9+rnd(13);q.setFromEuler(new THREE.Euler(0,rnd(6),0));m.compose(new V(x,0,z),q,new V(h*.27,h,h*.27));trees.setMatrixAt(n,m);trees.setColorAt(n,new THREE.Color().setHSL(.27+rnd(.07),.3+rnd(.15),.06+rnd(.05)));n++;}
 trees.castShadow=true;scene.add(trees);
 chips=makeChips();}

/* ---------- the axe: a hickory handle and a forged head with a bevelled bit ---------- */
function makeAxe(){const g=new THREE.Group();
 const hm=new THREE.MeshStandardMaterial({map:woodTex(64,256,[178,132,84],8),roughness:.55});
 const h=new THREE.Mesh(new THREE.CylinderGeometry(.014,.018,.42,12),hm);h.position.y=-.02;g.add(h);
 const knob=new THREE.Mesh(new THREE.SphereGeometry(.02,10,8),hm);knob.scale.y=.7;knob.position.y=-.23;g.add(knob);
 const sh=new THREE.Shape();sh.moveTo(-.02,-.03);sh.lineTo(.03,-.025);sh.quadraticCurveTo(.07,-.05,.1,-.075);sh.lineTo(.105,.045);sh.quadraticCurveTo(.07,.03,.03,.03);sh.lineTo(-.03,.03);sh.lineTo(-.04,0);sh.closePath();
 const hg=new THREE.ExtrudeGeometry(sh,{depth:.022,bevelEnabled:true,bevelThickness:.006,bevelSize:.004,bevelSegments:2});hg.translate(0,0,-.011);
 const steel=new THREE.MeshStandardMaterial({color:0x6c6e72,metalness:1,roughness:.38});const head=new THREE.Mesh(hg,steel);
 // blade points forward (-z) when the axe stands upright: the shape's +x is turned to -z
 head.rotation.y=Math.PI/2;head.position.y=.2;g.add(head);
 const edge=new THREE.Mesh(new THREE.BoxGeometry(.006,.115,.026),new THREE.MeshStandardMaterial({color:0xd8dade,metalness:1,roughness:.15}));edge.position.set(0,.185,-.103);g.add(edge);
 g.traverse(o=>{if(o.isMesh)o.castShadow=true;});return g;}

const NCH=240;function makeChips(){const g=new THREE.InstancedMesh(new THREE.BoxGeometry(.012,.004,.03),new THREE.MeshStandardMaterial({color:0xd8b884,roughness:.8}),NCH);g.castShadow=true;
 const st=[];for(let i=0;i<NCH;i++)st.push({p:new V(0,-9,0),v:new V(),r:new V(),t:0});scene.add(g);const m=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),one=new V(1,1,1);let k=0;
 return{burst(p,n){for(let i=0;i<n;i++){const s=st[k++%NCH];s.p.copy(p);s.v.set(rs(1.4),.5+rnd(1.8),1+rnd(1.8));s.r.set(rnd(6),rnd(6),rnd(6));s.t=3;}},
  tick(dt){for(let i=0;i<NCH;i++){const s=st[i];if(s.t>0){s.t-=dt;s.v.y-=G*dt;s.p.addScaledVector(s.v,dt);if(s.p.y<.13){s.p.y=.13;s.v.set(0,0,0);}s.r.x+=dt*9;}
   e.set(s.r.x,s.r.y,s.r.z);q.setFromEuler(e);m.compose(s.p,q,one);g.setMatrixAt(i,m);}g.instanceMatrix.needsUpdate=true;}};}

/* ---------- people ---------- */
const IDLE={armL:[0,0,-.06],armR:[0,0,.06],foreL:[-.2,0,0],foreR:[-.2,0,0]};
// a two-handed overhead throw. k: 0 address, .45 axe behind the head, .62 release, 1 follow-through
function throwPose(k){const up=cl(k/.45,0,1),fw=cl((k-.45)/.17,0,1),fo=cl((k-.62)/.38,0,1);
 const arm=-2.6*up+2.0*fw+.5*fo, fore=-1.3*up+1.1*fw+.1*fo;
 return{spine:[-.15*up+.45*fw+.15*fo,0,0],chest:[-.1*up+.2*fw,0,0],neck:[.1*up-.1*fw,0,0],
  legL:[-.35*up-.1*fw,0,0],kneeL:[.15,0,0],legR:[.25*up+.3*fw,0,0],kneeR:[.1+.3*fw,0,0],
  armL:[arm,0,-.25],armR:[arm,0,.25],foreL:[fore-.3,0,0],foreR:[fore-.3,0,0],handL:[0,0,0],handR:[0,0,0]};}
function makeThrower(i){const hu=S.person({body:i?'f':'m',skin:i?0xd8a080:0xc8906a,hair:i?0x6a3a1a:0x2a1a10,hairStyle:i?'long':'crop',shirt:i?0x3a5a3a:0x6a2a24,sleeve:'long',pants:i?0x2a2e38:0x3a3428,boots:0x2a1c12,bootH:.16,belt:0x2a1a10});
 hu.root.position.set(0,.12,LINE+.4);hu.root.rotation.y=Math.PI;
 // the axe rides in the right hand
 const a=makeAxe();a.visible=false;hu.b.handR.add(a);hu.handAxe=a;return hu;}

/* ---------- turn flow ---------- */
function ideal(d){return cl((OMEGA*d/(2*Math.PI)-3.8)/4.5,0,1);}
function placeThrowers(){const a=P[turn],b=P[1-turn];a.root.position.set(0,.12,BZ+dist+.36);a.root.rotation.y=Math.PI;b.root.position.set(1.0,.12,2.4);b.root.rotation.y=Math.PI*.85;b.pose(IDLE);
 a.handAxe.visible=true;b.handAxe.visible=false;}
function nextTurn(){if(throws[0]>=THROWS&&throws[1]>=THROWS){phase='done';return;}turn=throws[0]<=throws[1]?0:1;
 phase='ready';power=0;charging=false;swing=0;flight=null;clutchCall=false;dist=turn===0||opts.mode==='2p'?dist:3.66;aim.set(0,0,0);sway.set(0,0,0);placeThrowers();P[turn].pose(IDLE);camMode='thrower';
 cpu=isHuman()?null:planCpu();
 ui.banner(NAMES()[turn]+(throws[turn]===THROWS-1?' · FINAL THROW':''),`THROW ${throws[turn]+1} OF ${THROWS}${throws[turn]===THROWS-1?' · B CALLS A CLUTCH (8 OR 0)':''}`,1300);}
function isHuman(){return turn===0||opts.mode==='2p';}
function planCpu(){const d=opts.diff,sig=[.2,.11,.05][d],perr=[.1,.05,.025][d];const callC=throws[1]===THROWS-1&&d===2&&tot[1]<=tot[0]+3&&Math.random()<.7;
 const tgt=callC?new V(...CLUTCH[Math.random()<.5?0:1],0):new V(0,0,0);
 return{t:.8+rnd(.6),callC,tgt:tgt.clone().add(new V(gauss()*sig,gauss()*sig,0)),p:cl(ideal(3.66)+gauss()*perr,0,1),charge:0};}

function release(){const hu=P[turn],a=hu.handAxe;a.visible=false;
 const p0=new V(0,1.95,BZ+.12+dist);const d=dist,v=3.8+4.5*power,vStar=OMEGA*d/(2*Math.PI),tStar=d/vStar;
 const tgt=new V(aim.x+sway.x,BY+aim.y+sway.y,BZ);
 // the thrower aims for a speed they think is right: the arc is set for the ideal speed, so too hard flies high, too soft drops
 const vx=(tgt.x-p0.x)/tStar,vy=(tgt.y-p0.y)/tStar+.5*G*tStar;const sc=v/vStar;
 axe.visible=true;axe.position.copy(p0);axe.rotation.set(0,0,0);
 flight={p:p0.clone(),v:new V(vx*sc,vy*sc-(1-sc)*.8,-v),th:0,t:0,d,done:false};snd('whoosh');phase='flight';camMode='flight';}

function score(x,y){if(clutchCall){for(const[cx,cy]of CLUTCH)if(Math.hypot(x-cx,y-cy)<CLR+.01)return{pts:8,label:'CLUTCH!'};return{pts:0,label:'CLUTCH MISSED'};}
 const r=Math.hypot(x,y);for(const[rr,p]of RINGS)if(r<rr)return{pts:p,label:p===6?'BULLSEYE':p+(p===1?' POINT':' POINTS')};return{pts:0,label:'OFF THE TARGET'};}

function stepFlight(dt){const F=flight;if(F.done)return;F.t+=dt;F.p.addScaledVector(F.v,dt);F.p.y-=.5*G*dt*dt;F.v.y-=G*dt;F.th+=OMEGA*dt;axe.position.copy(F.p);axe.rotation.x=-F.th;
 if(F.p.z<=BZ+.12){const tau=(BZ+.12-F.p.z)/F.v.z;F.p.addScaledVector(F.v,tau);F.th+=OMEGA*tau;F.done=true;const turns=F.th/(2*Math.PI),err=(F.th%(2*Math.PI)+Math.PI)%(2*Math.PI)-Math.PI;// err 0 = blade forward
  const bx=F.p.x,by=F.p.y-BY,onBoard=Math.abs(bx)<HALF&&Math.abs(by)<HALF;
  const stick=onBoard&&Math.abs(err)<.46&&turns>.6&&turns<1.45;
  if(stick){const r=score(bx,by-.0);axe.position.set(F.p.x,F.p.y,BZ+.2);axe.rotation.x=-(Math.round(turns)*2*Math.PI)-.55-err*.3;axe.position.z=BZ+.17;stuck.push(axe.clone());scene.add(stuck[stuck.length-1]);
   const mark=new THREE.Mesh(new THREE.PlaneGeometry(.11,.012),new THREE.MeshBasicMaterial({color:0x2a1a0c,transparent:true,opacity:.75}));mark.position.set(F.p.x,F.p.y,BZ+.002);scene.add(mark);marks.push(mark);
   chips.burst(new V(F.p.x,F.p.y,BZ+.03),26);snd('thunk');shake=.25;slow=.25;
   land(r.pts,r.label,err,turns);}
  else{snd('clang');axe.userData.fall={v:new V(rs(.8),1.2,2.2),w:rs(14)};chips.burst(new V(F.p.x,F.p.y,BZ+.03),6);shake=.12;
   const why=!onBoard?'MISSED THE BOARD':turns<.75||err<0?'UNDER-ROTATED: STEP BACK OR THROW SOFTER':'OVER-ROTATED: STEP IN OR THROW HARDER';land(0,'DROP',err,turns,why);}}}
function land(pts,label,err,turns,why){const k=turn;throws[k]++;tot[k]+=pts;if(pts>0)hits[k]++;if(pts>=6)bulls[k]++;last={pts,label,why};
 ui.pop(label+(pts?' +'+pts:''),pts>=6?'gold':pts?'':'bad');if(why&&isHuman())ui.hint(why);else ui.hint(pts?`${(turns).toFixed(2)} TURNS · BLADE ${Math.round(Math.abs(err)*57)}° OFF`:'');
 phase='landed';wait=pts?2.1:2.4;camMode='board';}

export default{id:'axehouse',name:'AXE HOUSE',title:['AXE','HOUSE'],eye:'OUTDOOR RANGE AT DUSK',vs:true,time:240,clocks:[[240,'4 MIN'],[420,'7 MIN'],[600,'10 MIN']],
 how:'Ten throws each at one lane. The axe spins at a steady rate, so <b>how far you stand</b> and <b>how hard you throw</b> decide whether the blade bites after one turn. Steady the sway on the bullseye, hold to swing, let go in the spin zone. On your last throw you may call a <b>CLUTCH</b>: a blue dot for 8, or nothing.',
 keys:[['Aim (fight the sway)','Arrows'],['Step in / back (before the swing)','W S'],['Hold to swing, let go to throw','Space Enter Click'],['Call a clutch on the last throw','Shift']],note:'Bullseye 6, rings 4 3 2 1, clutch 8. A drop scores nothing.',
 stage:{sunElev:6,sunAzim:250,turbidity:9,rayleigh:2.6,mie:.01,exposure:.85,sunI:2.2,sunColor:0xff9a5a,hemiI:.45,skyCol:0x6a7aa8,groundCol:0x3a2a1c,fog:0x8a7a88,fogNear:40,fogFar:220,shadowBox:7,envGround:0x2a2018,envI:.7,bloom:.28,haze:.15,shafts:.1,warm:.06,fov:46},
 async init(s,u){S=s;ui=u;scene=S.scene;cam=S.cam;buildWorld();axe=makeAxe();axe.visible=false;scene.add(axe);P=[makeThrower(0),makeThrower(1)];
  P[0].root.position.set(-.5,.12,.6);P[1].root.position.set(1,.12,2.4);P[1].root.rotation.y=Math.PI*.85;S.follow(new V(0,0,-1));this.menu();},
 menu(){camMode='attract';for(const h of P)h.pose(IDLE);if(gEl)gEl.hidden=true;},
 start(o){opts=o;tot=[0,0];throws=[0,0];hits=[0,0];bulls=[0,0];dist=3.66;for(const a of stuck)scene.remove(a);for(const m of marks)scene.remove(m);stuck=[];marks=[];axe.visible=false;turn=0;nextTurn();},
 update(dt,I){t+=dt;const sdt=dt*slow;tick(sdt);slow=Math.min(1,slow+dt*1.4);
  if(swing>0&&(phase==='flight'||phase==='landed')){swing=Math.min(1,swing+dt*2.6);P[turn].pose(throwPose(swing));}
  if(phase==='done')return;
  if(phase==='flight'){stepFlight(sdt);return;}
  if(phase==='landed'){wait-=dt;if(axe.userData.fall){const f=axe.userData.fall;f.v.y-=G*sdt;axe.position.addScaledVector(f.v,sdt);axe.rotation.x+=f.w*sdt;if(axe.position.y<.16){axe.position.y=.16;f.v.multiplyScalar(.3);f.v.y=Math.abs(f.v.y)*.3;f.w*=.4;}}
   if(wait<=0){if(axe.userData.fall){axe.userData.fall=null;}axe.visible=false;ui.hint('');nextTurn();}return;}
  // sway: slow drift that the thrower has to hold on target
  swT+=dt;const amp=isHuman()?.085:[.06,.04,.025][opts.diff];sway.set(Math.sin(swT*1.3)*Math.sin(swT*.47+1)*amp,Math.sin(swT*1.7+2)*Math.cos(swT*.31)*amp*.8,0);
  const hu=P[turn];
  if(isHuman()){if(phase==='ready'){if(I.u&&!charging)dist=cl(dist-dt*.6,3.2,4.4);if(I.d&&!charging)dist=cl(dist+dt*.6,3.2,4.4);placeThrowers();
    aim.x=cl(aim.x+((I.r?1:0)-(I.l?1:0))*dt*.35,-.7,.7);if(!charging){}
    if(I.ba&&throws[turn]===THROWS-1){clutchCall=!clutchCall;ui.pop(clutchCall?'CLUTCH CALLED':'CLUTCH OFF','gold');}
    const held=I.a;if(held&&!charging){charging=true;power=0;pdir=1;}
    if(charging){power+=pdir*dt/1.1;if(power>=1){power=1;pdir=-1;}if(power<=0){power=0;pdir=1;}if(!held){phase='swing';swing=.45;}}
    // vertical aim on up/down only while charging (before it they step)
    if(charging){aim.y=cl(aim.y+((I.u?1:0)-(I.d?1:0))*dt*.35,-.7,.7);}}}
  else if(phase==='ready'){const c=cpu;c.t-=dt;// steer the sway back toward the chosen spot, charge, let go near the plan
   const k=Math.min(1,dt*[3,6,12][opts.diff]);aim.x+=((c.tgt.x-sway.x)-aim.x)*k;aim.y+=((c.tgt.y-sway.y)-aim.y)*k;clutchCall=c.callC;
   if(c.t<=0){if(!charging){charging=true;power=0;pdir=1;}power+=pdir*dt/1.1;if(power>=1){power=1;pdir=-1;}if(power>=c.p&&pdir>0){power=c.p;phase='swing';swing=.45;}if(power<=0&&pdir<0){pdir=1;}}}
  if(phase==='swing'){swing+=dt*2.6;hu.pose(throwPose(swing));if(swing>=.62)release();}
  else if(charging)hu.pose(throwPose(power*.45));else hu.pose(throwPose(0));
  gauge();},
 tick,
 attract(dt){t+=dt;tick(dt);},
 hud(){const n=NAMES();return[[n[0],tot[0],turn===0?'p1 on':'p1'],[n[1],tot[1],turn===1?'p2 on':'p2'],['THROW',Math.min(THROWS,throws[turn]+(phase==='done'?0:1))+' / '+THROWS],['STANCE',dist.toFixed(2)+' M']];},
 dbg(){return{phase,turn,power,pdir,charging,dist,ideal:ideal(dist+.0),tot,throws,aim:[aim.x,aim.y],sway:[sway.x,sway.y],last};},
 over(){return phase==='done';},
 timeUp(){},
 result(){camMode='attract';if(gEl)gEl.hidden=true;ui.hint('');const n=NAMES(),w=tot[0]===tot[1]?-1:tot[0]>tot[1]?0:1;
  return{title:w<0?'DEAD HEAT':w===0?(opts.mode==='2p'?'PLAYER 1 WINS':'YOU WIN'):(opts.mode==='2p'?'PLAYER 2 WINS':'RIVAL WINS'),won:w===0,eye:'FINAL SCORE',
   stats:[[n[0]+' · POINTS',tot[0]],[n[1]+' · POINTS',tot[1]],[n[0]+' · STICKS',hits[0]+' / '+throws[0]],[n[0]+' · BULLSEYES',bulls[0]]],score:tot[0]*100+bulls[0]*50};}};

function gauge(){if(!gEl)gEl=ui.el('g-axe','panel gauge');const show=phase==='ready'&&isHuman();gEl.hidden=!show;if(!show)return;const id=ideal(dist),z0=cl(id-.09,0,1),z1=cl(id+.09,0,1);
 gEl.style.cssText='left:50%;bottom:64px;transform:translateX(-50%)';
 gEl.innerHTML=`<i>${charging?'SWING '+Math.round(power*100)+'%':'STANCE '+dist.toFixed(2)+' M · HOLD TO SWING'}</i><div class="bar"><div class="zone" style="left:${z0*100}%;width:${(z1-z0)*100}%"></div><div class="fill" style="width:${power*100}%"></div><div class="needle" style="left:${power*100}%"></div></div>`;
 ui.hint(clutchCall?'CLUTCH CALLED · AIM FOR A BLUE DOT':charging?'UP / DOWN RAISE OR LOWER THE AIM · LET GO IN THE ZONE':'LEFT / RIGHT AIM · W / S STEP IN OR BACK · HOLD SPACE');}

let reticle=null;
function tick(dt){chips.tick(dt);for(const L of lights)L.intensity=9+Math.sin(t*13+L.position.z)*.08;
 if(!reticle){reticle=new THREE.Mesh(new THREE.RingGeometry(.03,.042,32),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.75,depthTest:false}));reticle.renderOrder=9;scene.add(reticle);}
 reticle.visible=phase==='ready'&&opts&&isHuman()&&camMode==='thrower';reticle.position.set(aim.x+sway.x,BY+aim.y+sway.y,BZ+.01);
 shake=Math.max(0,shake-dt*1.2);const sh=shake*shake*.12;
 const base=P[turn]?P[turn].root.position:new V();
 if(camMode==='attract'){const a=t*.06;cam.position.set(Math.sin(a)*1.4-.3,2.4,5.2+Math.cos(a)*.5);cam.lookAt(0,1.3,BZ+.5);}
 else if(camMode==='thrower'){const want=new V(base.x+.7,2.05,base.z+1.6);cam.position.lerp(want,1-Math.exp(-dt*4));cam.lookAt(aim.x*.5,BY+aim.y*.5,BZ);}
 else if(camMode==='flight'&&flight){const f=flight.p,want=new V(f.x+.9,f.y+.35,f.z+1.6);cam.position.lerp(want,1-Math.exp(-dt*5));cam.lookAt(f.x*.5,BY,BZ);}
 else if(camMode==='board'){const want=new V(.75,BY+.25,BZ+1.35);cam.position.lerp(want,1-Math.exp(-dt*3));cam.lookAt(0,BY,BZ);}
 cam.position.x+=rs(sh);cam.position.y+=rs(sh);
 S.follow(new V(0,0,-1.5));}
