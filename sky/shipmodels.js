// SKY LANCERS — Blender-built warships (js/chars3d/ships.js from tools/blender/shipkit.py): the carrier CV-07, the escort
// destroyer and the patrol boat. Decodes the rigid parts, paints them per material class (friendly haze grey or enemy
// olive grey) times the baked ambient occlusion, maps the flight deck with a procedural marking texture and hangs the
// rotating radars, CIWS mounts and gun houses on their pivots.
import * as THREE from '../vendor/three.module.min.js';
import {SHIPS,SHIP_META} from '../js/chars3d/ships.js';
import {hazeMat,DECK_Y} from './world.js';
const C=THREE.Color;
const raw=b=>{const s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u;};
// class palette (see SHIP_CLASSES): hull, deck grey, antifouling, boot top, dark metal, glass, white, soot, light grey,
// flight deck, safety yellow, bright metal, five jersey colours, skin, trousers, lamp
const BASE=[0x6f777e,0x3e4144,0x7c2b22,0x1b1c1e,0x2b2e32,0x18212a,0xdcdcd4,0x151515,0x848c93,0xffffff,0xd8a820,0xa4aab0,
 0xe8c21c,0xc4261a,0x2c8c3c,0x2852b4,0x7a38a4,0xb07a58,0x3a3c36,0xffc870];
const ENEMY={0:0x62665f,8:0x767a72,1:0x424541};
const GLASS_K=5,LAMP_K=19;
const GEO=new Map();
function partGeo(key,enemy){const ck=key+(enemy?'|e':'');if(GEO.has(ck))return GEO.get(ck);
 const d=SHIPS[key],n=d.n,q=new Int16Array(raw(d.p).buffer),N=new Int8Array(raw(d.N).buffer),A=raw(d.a),K=raw(d.k),I=new Uint16Array(raw(d.i).buffer);
 const P=new Float32Array(n*3),NN=new Float32Array(n*3),Cc=new Float32Array(n*3),pal=BASE.map((h,i)=>new C(enemy&&ENEMY[i]!==undefined?ENEMY[i]:h));pal[LAMP_K].multiplyScalar(4);
 for(let i=0;i<n;i++){for(let k=0;k<3;k++){P[i*3+k]=d.lo[k]+(q[i*3+k]+32768)/65535*(d.hi[k]-d.lo[k]);NN[i*3+k]=N[i*3+k]/127;}
  const c=pal[K[i]]||pal[0],ao=K[i]===LAMP_K?1:.28+.72*Math.pow(A[i]/255,1.15);Cc[i*3]=c.r*ao;Cc[i*3+1]=c.g*ao;Cc[i*3+2]=c.b*ao;}
 // triangles grouped by material: 0 painted steel, 1 glass, 2 lamps
 const buckets=[[],[],[]];for(let t=0;t<I.length;t+=3){const k=K[I[t]];buckets[k===GLASS_K?1:k===LAMP_K?2:0].push(I[t],I[t+1],I[t+2]);}
 const idx=new Uint16Array(I.length);let o=0;const g=new THREE.BufferGeometry();
 buckets.forEach((b,m)=>{idx.set(b,o);if(b.length)g.addGroup(o,b.length,m);o+=b.length;});
 g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(NN,3));g.setAttribute('color',new THREE.BufferAttribute(Cc,3));g.setIndex(new THREE.BufferAttribute(idx,1));
 g.computeBoundingSphere();GEO.set(ck,g);return g;}
let MATS=null;
function mats(){return MATS||(MATS=[hazeMat(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.66,metalness:.22}),'ship'),
 hazeMat(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.08,metalness:.7,envMapIntensity:1.6}),'shipglass'),
 new THREE.MeshBasicMaterial({vertexColors:true})]);}
function part(ship,name,enemy,shadow=true){const M=SHIP_META[ship].parts[name],g=new THREE.Group();g.position.fromArray(M.pv);
 const m=new THREE.Mesh(partGeo(ship+'.'+name,enemy),mats());m.castShadow=shadow;m.receiveShadow=true;g.add(m);return g;}

/* ---------------- flight-deck markings: drawn in deck metres (x across, z along; bow at -z) ---------------- */
let DECKTEX=null;
function deckTex(){if(DECKTEX)return DECKTEX;const W=512,H=2048,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');
 const sx=W/55,sz=H/300,M=()=>x.setTransform(sx,0,0,sz,33*sx,150*sz),I=()=>x.setTransform(1,0,0,1,0,0);
 x.fillStyle='#3a3d40';x.fillRect(0,0,W,H);
 for(let i=0;i<26000;i++){const v=Math.random()<.5?0:255;x.fillStyle=`rgba(${v},${v},${v},${.02+Math.random()*.035})`;x.fillRect(Math.random()*W,Math.random()*H,1+Math.random()*2,1+Math.random()*2);}
 M();const meta=SHIP_META.carrier,[ang,l0,l1]=meta.lane,lx=z=>l0-(l1-z)*ang;
 // non-skid panels: faint seams + patchy tone
 for(let i=0;i<90;i++){x.fillStyle=`rgba(${Math.random()<.5?0:90},${Math.random()<.5?0:90},${Math.random()<.5?0:90},.05)`;x.fillRect(-33+Math.random()*55,-150+Math.random()*300,4+Math.random()*10,6+Math.random()*20);}
 x.strokeStyle='rgba(0,0,0,.16)';x.lineWidth=.08;for(let z=-150;z<150;z+=6.1){x.beginPath();x.moveTo(-33,z);x.lineTo(22,z);x.stroke();}for(let X=-33;X<22;X+=4.6){x.beginPath();x.moveTo(X,-150);x.lineTo(X,150);x.stroke();}
 // lane frame: rotated so the lane runs along local y
 const lane=(fn)=>{x.save();x.translate(lx(0),0);x.rotate(-Math.atan(ang)*1);fn();x.restore();};
 // tyre rubber in the touchdown zone
 lane(()=>{for(let i=0;i<220;i++){const z=30+Math.random()*115,w=Math.random()*7-3.5;x.fillStyle=`rgba(8,8,8,${.04+Math.random()*.12})`;x.fillRect(w,z,.25+Math.random()*.5,4+Math.random()*16);}
  for(let i=0;i<30;i++){x.fillStyle=`rgba(40,30,20,${.05+Math.random()*.08})`;x.beginPath();x.ellipse(Math.random()*16-8,-40+Math.random()*180,.6+Math.random()*1.6,1+Math.random()*3,0,0,6.3);x.fill();}
  const zs=lz=>lz/Math.cos(ang);
  // edge lines, dashed centreline, threshold, foul line
  x.fillStyle='#e9e6da';x.fillRect(-10.2,-70,.45,222);x.fillRect(9.75,-70,.45,222);
  for(let z=-66;z<146;z+=6)x.fillRect(-.18,z,.36,3.2);
  for(let i=0;i<8;i++)x.fillRect(-9+i*2.4,146.5,1.3,3.5);
  x.fillStyle='#c8321e';for(let z=-60;z<140;z+=3)x.fillRect(11.6,z,.4,1.5);x.fillStyle='#e9e6da';for(let z=-58.5;z<140;z+=3)x.fillRect(11.6,z,.4,1.5);
  // big hull number in the lane, read from the approach
  x.save();x.translate(0,128);x.scale(1,1.25);x.fillStyle='rgba(233,230,218,.92)';x.font='bold 11px sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('07',0,0);x.restore();
  // wire shadows + pendant marks
  for(const wz of meta.wires){const lz=(wz-0)/1;x.fillStyle='rgba(0,0,0,.35)';x.fillRect(-11.5,zs(wz)-.15+0*lz,23,.3);x.fillStyle='#e0b020';x.fillRect(-12.2,zs(wz)-.5,.7,1);x.fillRect(11.5,zs(wz)-.5,.7,1);}
 });
 // catapults: yellow centre guides behind each shuttle, launch boxes, numbers
 meta.cats.forEach(([x0,z0,x1,z1],i)=>{const L=Math.hypot(x1-x0,z1-z0);x.save();x.translate(x0,z0);x.rotate(Math.atan2(-(x1-x0),z1-z0));
  x.fillStyle='#d8a820';x.fillRect(-.12,-18,.24,18);x.fillRect(-2.6,-1.2,5.2,.25);x.strokeStyle='#e9e6da';x.lineWidth=.3;x.setLineDash([1.6,1.2]);x.strokeRect(-3.4,-14,6.8,13);x.setLineDash([]);
  x.fillStyle='rgba(0,0,0,.4)';x.fillRect(-.6,0,1.2,L);x.fillStyle='#e9e6da';x.font='bold 5px sans-serif';x.textAlign='center';x.save();x.translate(4.6,-6);x.rotate(Math.PI);x.fillText(String(i+1),0,0);x.restore();x.restore();});
 // taxi lines (yellow) from the lane exit to the bow and along the island
 x.strokeStyle='#d8a820';x.lineWidth=.3;
 const curve=(pts)=>{x.beginPath();x.moveTo(pts[0],pts[1]);x.bezierCurveTo(pts[2],pts[3],pts[4],pts[5],pts[6],pts[7]);x.stroke();};
 curve([lx(40)+3,40,6,10,7,-20,7,-48]);curve([lx(20)+2,20,0,-10,-6,-30,-6.5,-52]);curve([lx(60)+4,60,13,40,13,10,12,-40]);
 x.beginPath();x.moveTo(12,-60);x.lineTo(12,-150);x.stroke();
 // island foul zone: hatched yellow/black box
 x.save();x.beginPath();x.rect(15.6,4,2.8,40);x.clip();x.fillStyle='#d8a820';x.fillRect(15.6,4,2.8,40);x.fillStyle='#1a1a1a';for(let z=0;z<50;z+=2){x.beginPath();x.moveTo(15.6,z);x.lineTo(18.4,z+2.8);x.lineTo(18.4,z+3.8);x.lineTo(15.6,z+1);x.fill();}x.restore();
 // elevator edge stripes on the starboard deck edge
 for(const [a,b] of[[-30,-10],[54,74]]){for(let z=a;z<b;z+=1.6){x.fillStyle=(z-a)/1.6%2<1?'#d8a820':'#151515';x.fillRect(17.6,z,.9,1.6);}}
 // deck-edge safety line, bow number
 const PE=[[150,-18.48],[40,-22],[-20,-30.8],[-90,-22.88],[-150,-13.2]],SE=[[-150,13.2],[-60,18.48],[150,18.48]];
 x.strokeStyle='rgba(233,230,218,.75)';x.lineWidth=.22;x.setLineDash([1.2,.9]);x.beginPath();PE.forEach(([z,X],i)=>i?x.lineTo(X+.8,z):x.moveTo(X+.8,z));x.stroke();x.beginPath();SE.forEach(([z,X],i)=>i?x.lineTo(X-.8,z):x.moveTo(X-.8,z));x.stroke();x.setLineDash([]);
 x.save();x.translate(0,-132);x.scale(1,1.3);x.fillStyle='rgba(233,230,218,.9)';x.font='bold 9px sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('07',0,0);x.restore();
 I();const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return DECKTEX=t;}

function numberDecal(txt,w,h){const c=document.createElement('canvas');c.width=128;c.height=96;const x=c.getContext('2d');x.font='bold 84px sans-serif';x.textAlign='center';x.textBaseline='middle';
 x.fillStyle='#e6e4da';x.fillText(txt,64,52);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
 return new THREE.Mesh(new THREE.PlaneGeometry(w,h),hazeMat(new THREE.MeshStandardMaterial({map:t,transparent:true,roughness:.7,polygonOffset:true,polygonOffsetFactor:-2,depthWrite:false}),'decal'));}

/* ---------------- builders ---------------- */
export function makeCarrier(){const g=new THREE.Group(),M=SHIP_META.carrier;
 g.add(part('carrier','hull',false));
 // flight deck: AO-coloured grid + marking texture (planar UVs in deck metres)
 const dk=part('carrier','deck',false,false),dm=dk.children[0],geo=dm.geometry;
 if(!geo.attributes.uv){const p=geo.attributes.position,uv=new Float32Array(p.count*2),pv=M.parts.deck.pv;for(let i=0;i<p.count;i++){uv[i*2]=(p.getX(i)+pv[0]+33)/55;uv[i*2+1]=1-(p.getZ(i)+pv[2]+150)/300;}geo.setAttribute('uv',new THREE.BufferAttribute(uv,2));geo.clearGroups();}
 dm.material=hazeMat(new THREE.MeshStandardMaterial({map:deckTex(),vertexColors:true,roughness:.88,metalness:.08}),'deck');g.add(dk);
 const radar=part('carrier','radar',false),radar2=part('carrier','radar2',false);g.add(radar,radar2);
 const ciws=M.ciws.map((p,i)=>{const c=part('carrier','ciws',false);c.position.fromArray(p);c.rotation.y=i%2?0:Math.PI;g.add(c);return c;});
 // landing-lane centreline lights + edge lights (bright, picked up by the bloom at dusk)
 const [ang,l0,l1]=M.lane,lx=z=>l0-(l1-z)*ang,lg=new THREE.BoxGeometry(.35,.12,.9).rotateY(ang),lm=new THREE.MeshBasicMaterial({color:new C(2.2,1.8,.9)});
 const pts=[];for(let z=-56;z<146;z+=9)pts.push([lx(z),z]);const ca=Math.cos(ang),sa=Math.sin(ang);for(let z=-50;z<146;z+=14)for(const sd of[-1,1])pts.push([lx(z)+sd*10.4*ca,z-sd*10.4*sa]);
 const im=new THREE.InstancedMesh(lg,lm,pts.length),o=new THREE.Object3D();pts.forEach(([X,Z],i)=>{o.position.set(X,DECK_Y+.07,Z);o.rotation.y=ang;o.updateMatrix();im.setMatrixAt(i,o.matrix);});g.add(im);
 // hull number on both faces of the island
 for(const sd of[-1,1]){const d=numberDecal('07',6,4.5);d.position.set(22.4+sd*4.0,DECK_Y+4.2,30);d.rotation.y=sd*Math.PI/2;g.add(d);}
 // the hull's pivot children sit at their own pivots; the part meshes are already relative to them
 Object.assign(g.userData,{radar,radar2,ciws,L:M.L,B:M.B,lane:M.lane});return g;}
function warship(type,enemy){const g=new THREE.Group(),M=SHIP_META[type];g.add(part(type,'hull',enemy));const radar=part(type,'radar',enemy);g.add(radar);
 const turrets=M.guns.map((p,i)=>{const t=part(type,'gun',enemy);t.position.fromArray(p);if(i)t.rotation.y=Math.PI;g.add(t);return t;});
 Object.assign(g.userData,{turrets,radar,L:M.L,B:M.B});return g;}
export const makeDestroyer=(enemy=true)=>warship('destroyer',enemy);
export const makePatrol=(enemy=true)=>warship('patrol',enemy);
