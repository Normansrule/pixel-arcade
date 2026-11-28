// RIVERTOWN — everything the towns put on the board: instanced roads (six junction shapes plus bridge decks), street
// lamps with light pools, zoned lots, instanced trees, buildings merged per 8x8 chunk, construction (scaffold, crane,
// pop-in bounce), fires and rubble, moving parts of services, data overlays and the build cursor/ghost.
import * as THREE from '../vendor/three.module.min.js';
import {W,H,N,WATER,idx,inb,wx,wz} from './map.js';
import {ROAD,RES,COM,IND,BLD,SERV,ZONES} from './defs.js';
import {Geo,buildingMaterial} from './geo.js';
import {zoneBuilding,serviceBuilding,rubble,tree} from './buildings.js';
import {hash2,clamp,rng} from './util.js';

const CH=8,CW=W/CH,CHH=H/CH;
const NB=[[0,-1,1],[1,0,2],[0,1,4],[-1,0,8]];
const rot=m=>((m<<1)|(m>>3))&15;
const CANON=[[0,5],[1,0],[5,1],[3,2],[7,3],[15,4]];// [mask, cell]: single, end(N), straight(NS), corner(NE), T(NES), cross
function variant(m){if(m===0)return[5,0,0];for(const[c,cell]of CANON){let k=c;for(let r=0;r<4;r++){if(k===m)return[cell,r,c];k=rot(k);}}return[0,0,0];}

function roadAtlas(){const S=128,c=document.createElement('canvas');c.width=S*6;c.height=S;const x=c.getContext('2d');
 const walk='#e9e2d2',curb='#cfc6b2',asph='#62666e',line='#f6f1e4';
 const arms=[[1],[1,4],[1,2],[1,2,4],[1,2,4,8],[]];// per cell: which arms (N=1,E=2,S=4,W=8)
 arms.forEach((A,k)=>{const ox=k*S;x.save();x.translate(ox,0);x.fillStyle=walk;x.fillRect(0,0,S,S);
  // paving joints
  x.strokeStyle='rgba(150,140,120,.25)';x.lineWidth=1;for(let i=8;i<S;i+=16){x.beginPath();x.moveTo(i,0);x.lineTo(i,S);x.stroke();x.beginPath();x.moveTo(0,i);x.lineTo(S,i);x.stroke();}
  const a0=S*.2,a1=S*.8,cw=a1-a0;
  const shape=(pad,col)=>{x.fillStyle=col;x.fillRect(a0-pad,a0-pad,cw+pad*2,cw+pad*2);for(const d of A){if(d===1)x.fillRect(a0-pad,0,cw+pad*2,a0);if(d===4)x.fillRect(a0-pad,a1,cw+pad*2,S-a1);if(d===2)x.fillRect(a1,a0-pad,S-a1,cw+pad*2);if(d===8)x.fillRect(0,a0-pad,a0,cw+pad*2);}
   if(A.length===1){x.beginPath();x.arc(S/2,S/2+4,cw/2+pad,0,Math.PI*2);x.fill();}if(!A.length){x.beginPath();x.arc(S/2,S/2,cw/2+pad+6,0,Math.PI*2);x.fill();}};
  shape(3,curb);shape(0,asph);
  // asphalt grain
  {x.save();x.beginPath();x.rect(a0,a0,cw,cw);for(const d of A){if(d===1)x.rect(a0,0,cw,a0);if(d===4)x.rect(a0,a1,cw,S-a1);if(d===2)x.rect(a1,a0,S-a1,cw);if(d===8)x.rect(0,a0,a0,cw);}x.clip();
   const r=rng(k+3);for(let i=0;i<1400;i++){const v=r()<.5?255:0;x.fillStyle=`rgba(${v},${v},${v},.07)`;x.fillRect(r()*S,r()*S,1.5,1.5);}x.restore();}
  x.strokeStyle=line;x.lineWidth=2.4;x.setLineDash([9,9]);
  const cx=S/2;for(const d of A){x.beginPath();if(d===1){x.moveTo(cx,0);x.lineTo(cx,A.length>2?a0-12:cx);}if(d===4){x.moveTo(cx,S);x.lineTo(cx,A.length>2?a1+12:cx);}if(d===2){x.moveTo(S,cx);x.lineTo(A.length>2?a1+12:cx,cx);}if(d===8){x.moveTo(0,cx);x.lineTo(A.length>2?a0-12:cx,cx);}x.stroke();}
  if(A.length===2&&A.includes(1)&&A.includes(2)){x.beginPath();x.moveTo(cx,0);x.quadraticCurveTo(cx,cx,S,cx);x.stroke();}
  x.setLineDash([]);
  if(A.length>=3){x.fillStyle='rgba(246,241,228,.92)';for(const d of A)for(let i=0;i<6;i++){const o=a0+6+i*(cw-12)/5.5;
    if(d===1)x.fillRect(o-2.5,a0-11,5,9);if(d===4)x.fillRect(o-2.5,a1+2,5,9);if(d===2)x.fillRect(a1+2,o-2.5,9,5);if(d===8)x.fillRect(a0-11,o-2.5,9,5);}}
  x.restore();});
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;t.generateMipmaps=true;return t;}
function tileGeo(cell){const g=new THREE.BufferGeometry(),e=.004,u0=cell/6+e,u1=(cell+1)/6-e;
 g.setAttribute('position',new THREE.Float32BufferAttribute([-.5,0,-.5, .5,0,-.5, .5,0,.5, -.5,0,.5],3));g.setAttribute('normal',new THREE.Float32BufferAttribute([0,1,0,0,1,0,0,1,0,0,1,0],3));
 g.setAttribute('uv',new THREE.Float32BufferAttribute([u0,1-e,u1,1-e,u1,e,u0,e],2));g.setIndex([0,2,1,0,3,2]);return g;}

export class City3D{
 constructor(sim,world){this.sim=sim;this.w=world;const s=this.root=new THREE.Group();world.scene.add(s);this.t=0;
  this.bmat=buildingMaterial();this.chunks=new Array(CW*CHH).fill(null);this.cdirty=new Set();this.anim=new Map();this.ruins=new Map();this.em=new Map();this.parts=new Map();this.beacons=[];
  // roads
  const rt=roadAtlas();this.rmat=new THREE.MeshStandardMaterial({map:rt,roughness:.92});this.rmat.polygonOffset=true;this.rmat.polygonOffsetFactor=-2;this.rmat.polygonOffsetUnits=-2;
  this.roadIM=[];for(let c=0;c<6;c++){const m=new THREE.InstancedMesh(tileGeo(c),this.rmat,N);m.count=0;m.receiveShadow=true;m.frustumCulled=false;s.add(m);this.roadIM.push(m);}
  {const g=new Geo();g.box(-.5,-.09,-.5,.5,-.004,.5,'#d9d2c4',{bottom:1});g.box(-.5,0,-.5,-.44,.07,.5,'#efe9dc');g.box(.44,0,-.5,.5,.07,.5,'#efe9dc');g.cyl(0,-1.1,0,.12,.12,1.02,8,'#cfc8ba',{noTop:1});
   this.deckIM=new THREE.InstancedMesh(g.geometry(),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.85}),400);this.deckIM.count=0;this.deckIM.castShadow=true;this.deckIM.receiveShadow=true;this.deckIM.frustumCulled=false;s.add(this.deckIM);}
  // tunnel portals where the highways leave the board
  for(const e of sim.map.entries){const ex=e%W,ez=(e/W)|0,g=new Geo(),side=ex===0?-1:1;
   g.box(-.12,0,-.75,.12,.5,-.42,'#cfc6b4');g.box(-.12,0,.42,.12,.5,.75,'#cfc6b4');g.box(-.12,.38,-.75,.12,.55,.75,'#cfc6b4');g.box(-.08,.55,-.8,.08,.6,.8,'#ff4d00');
   const m=new THREE.Mesh(g.geometry(),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.8}));m.position.set(wx(ex)+side*.45,0,wz(ez));m.castShadow=true;s.add(m);}
  // street lamps
  {const g=new Geo();g.cyl(0,0,0,.012,.01,.32,5,'#4a4e58',{noTop:1});g.box(-.005,.3,-.005,.07,.315,.005,'#4a4e58');
   this.lampIM=new THREE.InstancedMesh(g.geometry(),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.6}),N);this.lampIM.count=0;this.lampIM.castShadow=true;this.lampIM.frustumCulled=false;s.add(this.lampIM);
   this.bulbMat=new THREE.MeshBasicMaterial({color:new THREE.Color(1,.8,.5)});this.bulbIM=new THREE.InstancedMesh(new THREE.BoxGeometry(.05,.02,.035),this.bulbMat,N);this.bulbIM.count=0;this.bulbIM.frustumCulled=false;s.add(this.bulbIM);
   const pc=document.createElement('canvas');pc.width=pc.height=64;const x=pc.getContext('2d'),gr=x.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,214,150,1)');gr.addColorStop(.4,'rgba(255,190,120,.45)');gr.addColorStop(1,'rgba(255,170,90,0)');x.fillStyle=gr;x.fillRect(0,0,64,64);
   this.poolMat=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(pc),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:0});
   const pg=new THREE.PlaneGeometry(.9,.9);pg.rotateX(-Math.PI/2);this.poolIM=new THREE.InstancedMesh(pg,this.poolMat,N);this.poolIM.count=0;this.poolIM.frustumCulled=false;this.poolIM.renderOrder=3;s.add(this.poolIM);}
  // zoned lots
  {const lc=document.createElement('canvas');lc.width=lc.height=64;const x=lc.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,64,64);x.strokeStyle='rgba(255,255,255,1)';x.fillStyle='rgba(0,0,0,.12)';x.fillRect(0,0,64,4);x.fillRect(0,60,64,4);x.fillRect(0,0,4,64);x.fillRect(60,0,4,64);
   for(let i=-64;i<64;i+=12){x.fillStyle='rgba(255,255,255,.35)';x.beginPath();x.moveTo(i,64);x.lineTo(i+6,64);x.lineTo(i+70,0);x.lineTo(i+64,0);x.fill();}
   const tex=new THREE.CanvasTexture(lc);tex.colorSpace=THREE.SRGBColorSpace;const g=new THREE.BoxGeometry(.94,.02,.94);
   this.lotIM=new THREE.InstancedMesh(g,new THREE.MeshStandardMaterial({map:tex,roughness:.9}),N);this.lotIM.count=0;this.lotIM.receiveShadow=true;this.lotIM.frustumCulled=false;s.add(this.lotIM);}
  // trees: three shapes
  {const mk=(fn)=>{const g=new Geo();fn(g);return g.geometry();};
   const geos=[mk(g=>{g.cyl(0,0,0,.025,.02,.14,5,'#7a5a40',{noTop:1});g.blob(0,.22,0,.13,.14,.13,'#ffffff',0,.18,1);g.blob(.05,.29,-.02,.08,.08,.08,'#ffffff',0,.2,4);}),
    mk(g=>{g.cyl(0,0,0,.022,.02,.08,5,'#7a5a40',{noTop:1});g.cone(0,.06,0,.12,.2,7,'#ffffff');g.cone(0,.17,0,.09,.18,7,'#ffffff');g.cone(0,.27,0,.06,.14,7,'#ffffff');}),
    mk(g=>{g.cyl(0,0,0,.02,.018,.08,5,'#7a5a40',{noTop:1});g.blob(0,.25,0,.07,.2,.07,'#ffffff',0,.15,7);})];
   this.treeIM=geos.map(g=>{const m=new THREE.InstancedMesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.9}),N*2);m.count=0;m.castShadow=true;m.receiveShadow=true;m.frustumCulled=false;s.add(m);return m;});}
  // overlay + cursor
  this.ovData=new Uint8Array(W*H*4);this.ovTex=new THREE.DataTexture(this.ovData,W,H);this.ovTex.magFilter=THREE.LinearFilter;this.ovTex.minFilter=THREE.LinearFilter;
  {const g=new THREE.PlaneGeometry(W,H);g.rotateX(-Math.PI/2);this.ov=new THREE.Mesh(g,new THREE.MeshBasicMaterial({map:this.ovTex,transparent:true,depthWrite:false,opacity:.78}));this.ov.position.y=.05;this.ov.renderOrder=4;this.ov.visible=false;s.add(this.ov);}
  {const g=new THREE.PlaneGeometry(.96,.96);g.rotateX(-Math.PI/2);this.curMat=new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,vertexColors:false,opacity:.55});
   this.curIM=new THREE.InstancedMesh(g,this.curMat,1200);this.curIM.count=0;this.curIM.renderOrder=5;this.curIM.frustumCulled=false;s.add(this.curIM);}
  {const rg=new THREE.RingGeometry(.97,1,96);rg.rotateX(-Math.PI/2);this.ring=new THREE.Mesh(rg,new THREE.MeshBasicMaterial({color:'#ff4d00',transparent:true,opacity:.9,depthWrite:false}));this.ring.renderOrder=6;this.ring.visible=false;s.add(this.ring);
   const dg=new THREE.CircleGeometry(1,64);dg.rotateX(-Math.PI/2);this.disc=new THREE.Mesh(dg,new THREE.MeshBasicMaterial({color:'#ff4d00',transparent:true,opacity:.1,depthWrite:false}));this.disc.renderOrder=5;this.ring.add(this.disc);}
  this.ghostMat=new THREE.MeshStandardMaterial({vertexColors:true,transparent:true,opacity:.6,roughness:.8,emissive:'#ff7a30',emissiveIntensity:.15});this.ghost=null;this.ghostDef='';
  // rival cursor: a hovering diamond
  {const g=new THREE.OctahedronGeometry(.28,0);g.scale(1,1.5,1);this.rcur=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:'#ff4d00',emissive:'#ff4d00',emissiveIntensity:.6,roughness:.4}));this.rcur.visible=false;s.add(this.rcur);
   const rg=new THREE.RingGeometry(.35,.45,32);rg.rotateX(-Math.PI/2);this.rring=new THREE.Mesh(rg,new THREE.MeshBasicMaterial({color:'#ff4d00',transparent:true,opacity:.6,depthWrite:false}));s.add(this.rring);this.rring.visible=false;}
  this.fullRefresh();}
 fullRefresh(){for(let k=0;k<this.chunks.length;k++)this.cdirty.add(k);this.roadsDirty=true;this.treesDirty=true;this.lotsDirty=true;for(const p of this.parts.values())p.forEach(o=>this.root.remove(o));this.parts.clear();for(const a of this.anim.values())this.root.remove(a.mesh);this.anim.clear();this.ruins.clear();}
 flush(){const s=this.sim;for(const i of s.dirty)this.touch(i);s.dirty.clear();for(const a of this.anim.values())this.root.remove(a.mesh);this.anim.clear();this.rebuildRoads();this.rebuildLots();this.rebuildTrees();for(const k of this.cdirty)this.rebuildChunk(k);this.cdirty.clear();}
 chunkOf(i){const x=i%W,z=(i/W)|0;return((z/CH)|0)*CW+((x/CH)|0);}
 touch(i){this.cdirty.add(this.chunkOf(i));const t=this.sim.type[i];this.lotsDirty=true;this.treesDirty=true;if(t===ROAD||this.wasRoad?.[i])this.roadsDirty=true;}
 // orientation of a lot: face a road
 face(i){const s=this.sim,x=i%W,z=(i/W)|0;let best=-1,bd=99;const ang=[Math.PI,Math.PI/2,0,-Math.PI/2];// toward N,E,S,W (front is +z)
  for(let k=0;k<4;k++){const[dx,dz]=NB[k],X=x+dx,Z=z+dz;if(!inb(X,Z))continue;const j=idx(X,Z);const d=s.type[j]===ROAD?0:s.rd[j];if(d<bd){bd=d;best=k;}}
  if(best<0)best=2;return ang[best];}
 // ---------- events from the sim ----------
 onEvent(e){const s=this.sim;
  if(e.k==='grow'){const i=e.i;if(this.anim.size<36&&this.w.quality>0)this.startAnim(i,e.l);this.touch(i);}
  else if(e.k==='burned'){this.ruins.set(e.i,this.t+7);this.touch(e.i);}
  else if(e.k==='place'){const b=s.blds.get(e.id);if(b){this.popIn(b);}}
  else if(e.k==='unbld'){const p=this.parts.get(e.id);if(p){p.forEach(o=>this.root.remove(o));this.parts.delete(e.id);}}}
 startAnim(i,l){const s=this.sim;const old=this.anim.get(i);if(old)this.root.remove(old.mesh);
  const g=new Geo(),out={em:[],anim:[]};g.begin(s.vari[i]/65535);zoneBuilding(g,s.type[i],l,s.vari[i]+l*31,out);g.end(0,0,this.face(i));
  const grp=new THREE.Group(),m=new THREE.Mesh(g.geometry(),this.bmat);m.castShadow=true;m.receiveShadow=true;grp.add(m);grp.position.set(wx(i%W),0,wz((i/W)|0));
  const dur=Math.max(1,s.cons[i]-s.t);m.geometry.computeBoundingBox();const bb=m.geometry.boundingBox,ht=bb.max.y;
  if(l>=3){// scaffold and maybe a crane
   const sg=new Geo(),sc='#f0b43c';const x0=bb.min.x-.03,x1=bb.max.x+.03,z0=bb.min.z-.03,z1=bb.max.z+.03;
   for(let y=0;y<ht+.1;y+=.2){sg.box(x0,y,z0,x1,y+.012,z0+.012,sc);sg.box(x0,y,z1-.012,x1,y+.012,z1,sc);sg.box(x0,y,z0,x0+.012,y+.012,z1,sc);sg.box(x1-.012,y,z0,x1,y+.012,z1,sc);}
   for(const[x,z]of[[x0,z0],[x1,z0],[x0,z1],[x1,z1]])sg.box(x-.008,0,z-.008,x+.008,ht+.1,z+.008,'#c89a3a');
   if(l>=4){sg.box(x1+.04,0,z0+.02,x1+.08,ht+.5,z0+.06,'#ff4d00');const crane=new Geo();crane.box(-.1,0,-.02,.9,.04,.02,'#ff4d00');crane.box(-.12,-.06,-.03,-.02,0,.03,'#555');
    const cm=new THREE.Mesh(crane.geometry(),new THREE.MeshStandardMaterial({vertexColors:true}));cm.position.set(x1+.06,ht+.5,z0+.04);cm.castShadow=true;grp.add(cm);grp.userData.crane=cm;}
   const sm=new THREE.Mesh(sg.geometry(),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.7}));sm.castShadow=true;grp.add(sm);grp.userData.scaf=sm;}
  m.scale.y=.02;this.root.add(grp);this.anim.set(i,{mesh:grp,b:m,t0:this.t,dur,l,done:false});}
 popIn(b){const p={t0:this.t,b};(this.pops||(this.pops=[])).push(p);}
 // ---------- rebuilds ----------
 rebuildRoads(){const s=this.sim,M=new THREE.Matrix4(),q=new THREE.Quaternion(),Y=new THREE.Vector3(0,1,0),p=new THREE.Vector3(),one=new THREE.Vector3(1,1,1);
  const cnt=[0,0,0,0,0,0];let dk=0,lk=0;this.roadTiles=[];this.wasRoad=new Uint8Array(N);
  for(let i=0;i<N;i++){if(s.type[i]!==ROAD)continue;this.wasRoad[i]=1;const x=i%W,z=(i/W)|0;let m=0;
   for(const[dx,dz,b]of NB){const X=x+dx,Z=z+dz;if(!inb(X,Z)){if(s.map.entries.includes(i)&&dx!==0)m|=b;continue;}if(s.type[idx(X,Z)]===ROAD)m|=b;}
   const[cell,r]=variant(m);const water=s.map.terr[i]===WATER;q.setFromAxisAngle(Y,-r*Math.PI/2);p.set(wx(x),water?.0:.012,wz(z));M.compose(p,q,one);
   this.roadIM[cell].setMatrixAt(cnt[cell]++,M);this.roadTiles.push(i);
   if(water&&dk<400){const r2=(m&5)?0:1;q.setFromAxisAngle(Y,-r2*Math.PI/2);p.set(wx(x),0,wz(z));M.compose(p,q,one);this.deckIM.setMatrixAt(dk++,M);}
   if((x+z)%2===0){const c=Math.cos(-r*Math.PI/2),sn=Math.sin(-r*Math.PI/2),lx=.41,lz=.41;const ox=lx*c+lz*sn,oz=-lx*sn+lz*c;const y0=water?0:.012;
    q.setFromAxisAngle(Y,Math.atan2(-oz,ox)+Math.PI);p.set(wx(x)+ox,y0,wz(z)+oz);M.compose(p,q,one);this.lampIM.setMatrixAt(lk,M);
    const bx=wx(x)+ox-ox/Math.hypot(ox,oz)*.06,bz=wz(z)+oz-oz/Math.hypot(ox,oz)*.06;p.set(bx,y0+.3,bz);M.compose(p,q,one);this.bulbIM.setMatrixAt(lk,M);
    p.set(bx,y0+.02,bz);M.compose(p,q.identity(),one);this.poolIM.setMatrixAt(lk,M);lk++;}}
  this.roadIM.forEach((m,c)=>{m.count=cnt[c];m.instanceMatrix.needsUpdate=true;});this.deckIM.count=dk;this.deckIM.instanceMatrix.needsUpdate=true;
  for(const m of[this.lampIM,this.bulbIM,this.poolIM]){m.count=lk;m.instanceMatrix.needsUpdate=true;}this.roadsDirty=false;}
 rebuildLots(){const s=this.sim,M=new THREE.Matrix4(),c=new THREE.Color();let n=0;
  for(let i=0;i<N;i++){const t=s.type[i];if(t<RES||t>IND||s.lvl[i]>0||this.ruins.has(i)||this.anim.has(i))continue;
   M.makeTranslation(wx(i%W),.012,wz((i/W)|0));this.lotIM.setMatrixAt(n,M);c.set(ZONES[t].col);if(s.rd[i]>3)c.lerp(new THREE.Color('#c8c0b0'),.6);else c.lerp(new THREE.Color('#ffffff'),.12);this.lotIM.setColorAt(n,c);n++;}
  this.lotIM.count=n;this.lotIM.instanceMatrix.needsUpdate=true;if(this.lotIM.instanceColor)this.lotIM.instanceColor.needsUpdate=true;this.lotsDirty=false;}
 rebuildTrees(){const s=this.sim,M=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),p=new THREE.Vector3(),sc=new THREE.Vector3(),c=new THREE.Color();const n=[0,0,0];
  const pal=[['#6fae4e','#5e9e46','#82ba56','#4f8f48','#93c25c','#e0a84a','#cf7a3c','#9ccc5a'],['#3f7f52','#4a8a5a','#36724a','#5a9466'],['#7aba5a','#8cc460','#6aa84f','#c8b450']];
  for(let i=0;i<N;i++){const k=s.tree[i];if(!k||(s.type[i]!==0&&!(s.type[i]>=RES&&s.lvl[i]===0)))continue;const x=i%W,z=(i/W)|0,hill=s.map.terr[i]===2;
   const cnt=hill?2+k:k;const h0=this.w.hgt?1:0;
   for(let j=0;j<cnt;j++){const r1=hash2(i,j*3+1,5),r2=hash2(i,j*3+2,5),r3=hash2(i,j*3+3,5);const ty=hill?(r3<.55?1:0):(r3<.15?1:r3<.3?2:0);
    const px=wx(x)+(r1-.5)*.75,pz=wz(z)+(r2-.5)*.75;const y=this.heightAt(px,pz);const sz=(hill?1.25:1)*(.85+r3*.7);
    p.set(px,y,pz);q.setFromEuler(e.set(0,r1*6.28,0));sc.set(sz,sz*(.9+r2*.3),sz);M.compose(p,q,sc);const m=this.treeIM[ty];m.setMatrixAt(n[ty],M);c.set(pal[ty][(r2*pal[ty].length)|0]).multiplyScalar(.9+r1*.2);m.setColorAt(n[ty],c);n[ty]++;}}
  this.treeIM.forEach((m,k)=>{m.count=n[k];m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;});this.treesDirty=false;}
 heightAt(x,z){const hg=this.w.hgt;if(!hg)return 0;const a=(x+W/2)*2,b=(z+H/2)*2,a0=clamp(Math.floor(a),0,W*2-1),b0=clamp(Math.floor(b),0,H*2-1),u=a-a0,v=b-b0,VW=W*2+1;
  const h=(A,B)=>hg[B*VW+A];return (h(a0,b0)*(1-u)+h(a0+1,b0)*u)*(1-v)+(h(a0,b0+1)*(1-u)+h(a0+1,b0+1)*u)*v;}
 rebuildChunk(k){const s=this.sim,cx=k%CW,cz=(k/CW)|0,g=new Geo(),ems=[];const beacons=[];
  for(let z=cz*CH;z<cz*CH+CH;z++)for(let x=cx*CH;x<cx*CH+CH;x++){const i=idx(x,z),t=s.type[i];
   if(t>=RES&&t<=IND){if(this.anim.has(i))continue;const out={em:[],anim:[]};
    if(s.lvl[i]>0){const seed=(s.vari[i]/65535)%1;g.begin(s.pow[i]?seed:seed+2);zoneBuilding(g,t,s.lvl[i],s.vari[i]+s.lvl[i]*31,out);const ry=this.face(i);g.end(wx(x),wz(z),ry);
     const c=Math.cos(ry),sn=Math.sin(ry);for(const e of out.em)ems.push([e[0]*c+e[2]*sn+wx(x),e[1],-e[0]*sn+e[2]*c+wz(z),i]);if(out.beacon)beacons.push([out.beacon[0]*c+out.beacon[2]*sn+wx(x),out.beacon[1],-out.beacon[0]*sn+out.beacon[2]*c+wz(z)]);}
    else if(this.ruins.has(i)){g.begin(-1);rubble(g,i);g.end(wx(x),wz(z),0);}}
   else if(t===BLD){const b=s.blds.get(s.bid[i]);if(!b||b.x!==x||b.z!==z)continue;const D=SERV[b.def],sz=D.size,out={em:[],anim:[]};
    g.begin(b.active?.37:2.37);serviceBuilding(g,b.def,sz,b.id,out);const ccx=wx(x)+(sz-1)/2,ccz=wz(z)+(sz-1)/2;let ry=0;
    // face the road: check which side of the footprint touches one
    const sides=[[0,1],[1,0],[0,-1],[-1,0]],ang=[0,Math.PI/2,Math.PI,-Math.PI/2];for(let q=0;q<4;q++){let hit=false;for(let a=0;a<sz;a++){const[dx,dz]=sides[q];const X=dx===0?x+a:dx>0?x+sz:x-1,Z=dz===0?z+a:dz>0?z+sz:z-1;if(inb(X,Z)&&s.type[idx(X,Z)]===ROAD)hit=true;}if(hit){ry=ang[q];break;}}
    if(b.def==='wind'||b.def==='stadium'||b.def==='tower'||b.def==='plaza'||b.def==='wheel'&&false)ry=b.def==='wind'?.6:0;
    g.end(ccx,ccz,ry);const c=Math.cos(ry),sn=Math.sin(ry);for(const e of out.em)ems.push([e[0]*c+e[2]*sn+ccx,e[1],-e[0]*sn+e[2]*c+ccz,i,e[3]||0]);
    if(!this.parts.has(b.id))this.makeParts(b,out.anim,ccx,ccz,ry);}}
  const old=this.chunks[k];if(old){this.root.remove(old);old.geometry.dispose();}
  if(g.count){const m=new THREE.Mesh(g.geometry(),this.bmat);m.castShadow=true;m.receiveShadow=true;this.root.add(m);this.chunks[k]=m;}else this.chunks[k]=null;
  this.em.set(k,ems);this.beaconsBy=this.beaconsBy||new Map();this.beaconsBy.set(k,beacons);}
 makeParts(b,list,cx,cz,ry){const objs=[];const c=Math.cos(ry),s=Math.sin(ry);const P=(o)=>[o.x*c+o.z*s+cx,o.y,-o.x*s+o.z*c+cz];
  for(const a of list){const[x,y,z]=P(a);
   if(a.k==='rotor'){const g=new Geo();for(let k=0;k<3;k++){const an=k/3*Math.PI*2;g.begin(0);g.box(-.025,0,-.008,.025,a.r,.008,'#f6f6f2');g.end(0,0,0);const P2=g.p;for(let v=g.mark*3;v<P2.length;v+=3){const X=P2[v],Y=P2[v+1];P2[v]=X*Math.cos(an)-Y*Math.sin(an);P2[v+1]=X*Math.sin(an)+Y*Math.cos(an);}}
    g.cyl(0,-.03,0,.035,.035,.06,8,'#eee');const m=new THREE.Mesh(g.geometry(),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.5,side:THREE.DoubleSide}));
    const piv=new THREE.Group();piv.position.set(x,y,z);piv.rotation.y=ry+.6;piv.add(m);m.castShadow=true;piv.userData={k:'rotor',sp:1.5+Math.random()};objs.push(piv);}
   else if(a.k==='wheel'){const g=new Geo(),R=a.r;for(let k=0;k<24;k++){const a0=k/24*Math.PI*2,a1=(k+1)/24*Math.PI*2;     const p0=[Math.cos(a0)*R,Math.sin(a0)*R],p1=[Math.cos(a1)*R,Math.sin(a1)*R];for(const zz of[-.12,.12]){const q0=[p0[0]*1.04,p0[1]*1.04],q1=[p1[0]*1.04,p1[1]*1.04];g.quadN([p0[0],p0[1],zz],[p1[0],p1[1],zz],[q1[0],q1[1],zz],[q0[0],q0[1],zz],'#f4f2ec');g.quadN([p0[0],p0[1],zz-.02],[q0[0],q0[1],zz-.02],[q1[0],q1[1],zz-.02],[p1[0],p1[1],zz-.02],'#f4f2ec');}
     if(k%2===0){g.quadN([0,0,-.12],[p0[0],p0[1],-.12],[p0[0],p0[1],-.11],[0,0,-.11],'#e8e4dc');g.quadN([0,0,.11],[p0[0],p0[1],.11],[p0[0],p0[1],.12],[0,0,.12],'#e8e4dc');}}
    g.cyl(0,0,-.14,.06,.06,.28,10,'#ff4d00');const ring=new THREE.Mesh(g.geometry(),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.5,side:THREE.DoubleSide}));ring.rotation.x=0;
    const cabG=new THREE.BoxGeometry(.11,.1,.16),cols=['#e8604c','#3f9c8c','#f0b43c','#3f78c0','#d0507a','#5a9a4a'];const cabs=[];
    const piv=new THREE.Group();piv.position.set(x,y,z);piv.rotation.y=ry;const wheel=new THREE.Group();wheel.add(ring);piv.add(wheel);
    for(let k=0;k<12;k++){const cm=new THREE.Mesh(cabG,new THREE.MeshStandardMaterial({color:cols[k%6],roughness:.5,emissive:cols[k%6],emissiveIntensity:0}));cm.castShadow=true;piv.add(cm);cabs.push(cm);}
    ring.castShadow=true;piv.userData={k:'wheel',wheel,cabs,R};objs.push(piv);}
   else if(a.k==='beacon'||a.k==='flood'){const m=new THREE.Mesh(new THREE.SphereGeometry(a.k==='beacon'?.07:.06,8,6),new THREE.MeshBasicMaterial({color:a.k==='beacon'?new THREE.Color(3,.3,.2):new THREE.Color(2.4,2.3,2)}));m.position.set(x,y,z);m.userData={k:a.k};objs.push(m);}
   else if(a.k==='fountain'){const m=new THREE.Mesh(new THREE.ConeGeometry(.08,.22,8,1,true),new THREE.MeshStandardMaterial({color:'#bfe8ff',transparent:true,opacity:.7,roughness:.1,emissive:'#4ab0e0',emissiveIntensity:.2}));m.position.set(x,y+.05,z);m.userData={k:'fountain'};objs.push(m);}}
  for(const o of objs)this.root.add(o);this.parts.set(b.id,objs);}
 // ---------- overlays ----------
 setOverlay(kind,o){this.ovKind=kind;this.ovOwner=o;this.ov.visible=!!kind;if(kind)this.paintOverlay();}
 paintOverlay(){const s=this.sim,d=this.ovData,k=this.ovKind;if(!k)return;
  const ramp=(v,good)=>{v=clamp(v,0,1);if(good)return[lerpC(255,40,v),lerpC(90,200,v),lerpC(60,120,v)];return[lerpC(60,255,v),lerpC(190,80,v),lerpC(110,40,v)];};
  for(let z=0;z<H;z++)for(let x=0;x<W;x++){const i=idx(x,z),o=(z*W+x)*4,own=s.map.own[i];let v=0,a=0,c=[0,0,0];
   if(own>=0&&s.map.terr[i]!==WATER){if(k==='lv'){v=s.lv[i];c=ramp(v,true);a=150;}else if(k==='poll'){v=s.poll[i];c=ramp(v,false);a=40+v*200;}else if(k==='crime'){v=s.crime[i];c=ramp(v,false);a=40+v*200;}
    else if(k==='traffic'){v=s.type[i]===ROAD?s.traffic[i]:0;c=ramp(v,false);a=s.type[i]===ROAD?210:0;}
    else if(k==='power'){const t=s.type[i];if(t>=RES&&t<=IND){c=s.pow[i]?[90,200,255]:[255,70,60];a=200;}}
    else{const f=s.cov[k];if(f){v=f[i];c=[255,77,0];a=v>0?60+v*170:30;if(v<=0)c=[120,110,100];}}}
   d[o]=c[0];d[o+1]=c[1];d[o+2]=c[2];d[o+3]=a;}
  this.ovTex.needsUpdate=true;}
 // ---------- cursor ----------
 setCursor(list){// list of [i, ok]
  const M=new THREE.Matrix4(),c=new THREE.Color();let n=0;for(const[i,ok,col]of list){if(n>=1200)break;M.makeTranslation(wx(i%W),.06,wz((i/W)|0));this.curIM.setMatrixAt(n,M);c.set(col||(ok?'#ffffff':'#ff3a2a'));this.curIM.setColorAt(n,c);n++;}
  this.curIM.count=n;this.curIM.instanceMatrix.needsUpdate=true;if(this.curIM.instanceColor)this.curIM.instanceColor.needsUpdate=true;}
 setGhost(def,x,z,ok,radius){if(!def){if(this.ghost)this.ghost.visible=false;this.ring.visible=false;return;}
  const D=SERV[def],sz=D.size;if(this.ghostDef!==def){if(this.ghost){this.root.remove(this.ghost);this.ghost.geometry.dispose();}const g=new Geo(),out={em:[],anim:[]};g.begin(.5);serviceBuilding(g,def,sz,7,out);g.end(0,0,0);
   this.ghost=new THREE.Mesh(g.geometry(),this.ghostMat);this.ghost.renderOrder=6;this.root.add(this.ghost);this.ghostDef=def;}
  const cx=wx(x)+(sz-1)/2,cz=wz(z)+(sz-1)/2;this.ghost.visible=true;this.ghost.position.set(cx,.02,cz);this.ghostMat.emissive.set(ok?'#ffffff':'#ff2010');this.ghostMat.emissiveIntensity=ok?.12:.6;
  if(radius){this.ring.visible=true;this.ring.position.set(cx,.08,cz);this.ring.scale.setScalar(radius);this.ring.material.color.set(ok?'#ff4d00':'#ff2010');}else this.ring.visible=false;}
 // ---------- per frame ----------
 update(dt,night,rival){this.t+=dt;const s=this.sim;this.bmat.userData.U.uNight.value=night;
  for(const i of s.dirty)this.touch(i);s.dirty.clear();
  for(const[i,t]of this.ruins)if(this.t>t){this.ruins.delete(i);this.touch(i);}
  if(this.roadsDirty)this.rebuildRoads();if(this.lotsDirty)this.rebuildLots();if(this.treesDirty)this.rebuildTrees();
  let budget=3;for(const k of this.cdirty){this.cdirty.delete(k);this.rebuildChunk(k);if(--budget<=0)break;}
  // construction
  for(const[i,a]of this.anim){const u=(this.t-a.t0)/a.dur;let sy;
   if(a.l>=3){sy=u<.85?Math.max(.03,u/.85):1+Math.sin((u-.85)/.15*Math.PI)*.06;if(a.mesh.userData.crane)a.mesh.userData.crane.rotation.y=Math.sin(this.t*.8+i)*1.2;if(a.mesh.userData.scaf)a.mesh.userData.scaf.visible=u<.92;}
   else{const v=Math.min(1,u*1.25);sy=v<.6?v/.6*1.12:1.12-.12*Math.sin((v-.6)/.4*Math.PI*.5);}
   a.b.scale.set(1,Math.max(.02,sy),1);
   if(u>=1&&!a.done){a.done=true;this.cdirty.add(this.chunkOf(i));a.kill=this.t+.15;}
   if(a.kill&&this.t>a.kill){this.root.remove(a.mesh);a.b.geometry.dispose();this.anim.delete(i);this.lotsDirty=true;}}
  // moving parts
  for(const objs of this.parts.values())for(const o of objs){const u=o.userData;
   if(u.k==='rotor')o.children[0].rotation.z+=dt*u.sp;
   else if(u.k==='wheel'){u.wheel.rotation.z+=dt*.18;u.cabs.forEach((c,k)=>{const a=u.wheel.rotation.z+k/12*Math.PI*2;c.position.set(Math.cos(a)*u.R,Math.sin(a)*u.R-.08,0);c.material.emissiveIntensity=night*.9;});}
   else if(u.k==='beacon')o.visible=Math.sin(this.t*3)>0;
   else if(u.k==='flood')o.visible=night>.3;
   else if(u.k==='fountain'){o.scale.y=.8+Math.sin(this.t*7)*.2;}}
  // lamps
  const lit=clamp((night-.15)/.5,0,1);this.bulbMat.color.setRGB(.6+lit*2.6,.5+lit*1.8,.35+lit*.9);this.poolMat.opacity=lit*.62;this.poolIM.visible=lit>.01;
  // rival cursor
  if(rival&&rival.cursor.on>0){const c=rival.cursor;this.rcur.visible=this.rring.visible=true;const tx=wx(c.x),tz=wz(c.z);this.rcur.position.x+=(tx-this.rcur.position.x)*Math.min(1,dt*6);this.rcur.position.z+=(tz-this.rcur.position.z)*Math.min(1,dt*6);
   this.rcur.position.y=1.4+Math.sin(this.t*3)*.15;this.rcur.rotation.y+=dt*2;this.rring.position.set(this.rcur.position.x,.07,this.rcur.position.z);this.rring.material.opacity=Math.min(.7,c.on);this.rcur.scale.setScalar(Math.min(1,c.on*2));}
  else{this.rcur.visible=this.rring.visible=false;}
  this.curMat.opacity=.45+Math.sin(this.t*5)*.12;}
}
const lerpC=(a,b,t)=>Math.round(a+(b-a)*t);
