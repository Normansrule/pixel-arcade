// Put a realistic skinned person (js/human3d.js) on an operator-style segment rig: hips > spine > neck, arms as
// shoulder > upper > lower pivots driven by two-bone IK, legs as thigh > knee > ankle. Used by Breach Point, Exfil and
// Siege. The rig keeps all its animation code; the person's bones follow its pivots every frame (sync), and the limbs
// are aligned (see link align in human3d.js) so hands land exactly where the IK puts them, on the gun's grips.
// Tactical gear that the cloth shader can't draw (helmet, cap, beanie, pouches, knee pads, radio) is small rigid
// geometry merged per pivot into one vertex-coloured mesh.
import * as THREE from '../../vendor/three.module.min.js';
import {makeHuman,humanBone,humanHeight,humanEye} from '../human3d.js';

const C=c=>new THREE.Color(c);
const MAT=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.78,metalness:.06,envMapIntensity:.7});
function merge(list){let n=0;for(const p of list)n+=p.g.attributes.position.count;const pos=new Float32Array(n*3),nor=new Float32Array(n*3),col=new Float32Array(n*3);let k=0;
 for(const p of list){const pa=p.g.attributes.position.array,na=p.g.attributes.normal.array,c=p.c;pos.set(pa,k*3);nor.set(na,k*3);const m=pa.length/3;
  for(let i=0;i<m;i++){const sh=p.ao?1-p.ao*Math.max(0,-na[i*3+1]):1;col[(k+i)*3]=c.r*sh;col[(k+i)*3+1]=c.g*sh;col[(k+i)*3+2]=c.b*sh;}k+=m;p.g.dispose();}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('normal',new THREE.BufferAttribute(nor,3));g.setAttribute('color',new THREE.BufferAttribute(col,3));g.computeBoundingSphere();return g;}
const mtx=(x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1)=>new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),new THREE.Vector3(sx,sy,sz));
// rounded box: a box with bevelled edges reads as fabric or moulded plastic instead of a block
function rbox(w,h,d,r=.008){const g=new THREE.BoxGeometry(w,h,d,3,3,3),P=g.attributes.position,v=new THREE.Vector3();const hx=w/2-r,hy=h/2-r,hz=d/2-r;
 for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i);const c=new THREE.Vector3(Math.max(-hx,Math.min(hx,v.x)),Math.max(-hy,Math.min(hy,v.y)),Math.max(-hz,Math.min(hz,v.z)));const d2=v.clone().sub(c);if(d2.lengthSq()>1e-12)d2.setLength(r);P.setXYZ(i,c.x+d2.x,c.y+d2.y,c.z+d2.z);}
 g.computeVertexNormals();return g;}

/* o: {female, skin, hair, iris, top (shirt), sleeve, pants, boots, gloves, vest, belt, head:'helmet'|'cap'|'beanie'|'none',
       headC, pouches (colour), kneepads (colour), radio, lod} */
export function humanize(R,o={}){const K=o.female?'f':'m';const covered=o.head==='helmet'||o.head==='beanie';
 if(o.top!=null&&o.skin!=null){const a=C(o.top),b=C(o.skin);if(Math.abs(a.r-b.r)+Math.abs(a.g-b.g)+Math.abs(a.b-b.b)<.35)o={...o,top:a.multiplyScalar(.55).getHex()};}
 const hu=makeHuman({body:K,lod:o.lod??'hi',shorts:!!o.shorts,skin:o.skin,hair:o.hair,iris:o.iris,hairStyle:covered?'bald':o.hairStyle??'crop',
  shirt:o.top,sleeve:o.sleeve??'long',pants:o.pants,boots:o.boots??0x1e1e22,gloves:o.gloves??null,belt:o.belt??null,tuck:!!o.vest,jacket:o.jacket??null,jacketHem:o.jacketHem,jacketV:o.jacketV,shade:o.shade,shadeKey:o.shadeKey});
 R.root.add(hu.root);R.hipY=hu.hipY;R.hk=hu.height/1.7381;R.hips.position.y=hu.hipY;// rigs set the hips height from hipY (shorter bodies stand lower)
 const L=a=>a.s>0,armL=R.arms.find(L),armR=R.arms.find(a=>!L(a)),legL=R.legs.find(l=>l.th.position.x>0),legR=R.legs.find(l=>l.th.position.x<0);
 hu.link({hips:R.hips,spine:R.spine,neck:R.neck,armL:armL.up,foreL:armL.lo,armR:armR.up,foreR:armR.lo,legL:legL.th,kneeL:legL.kn,legR:legR.th,kneeR:legR.kn,...(legL.an?{footL:legL.an,footR:legR.an}:{})},{fitRoot:false,align:true});
 // the shoulder groups carry the joint position (IK reads it from sh), the upper-arm pivots sit on them
 for(const a of R.arms){a.sh.position.copy(a.up.position);a.up.position.set(0,0,0);}
 R.gunDy=R.hk-(hu.hipY+humanBone(K,'spine').h[1]-humanBone(K,'hips').h[1]);// keep held guns where the old 1.0 m spine had them (scaled to this body)
 R.ua=hu.lens.armL;R.la=hu.lens.foreL+.075;R.th=hu.lens.legL;R.shin=hu.lens.kneeL;
 R.hu=hu;R.gear=buildGear(K,o,hu,{head:hu.b.head,chest:R.spine,kneeL:legL.kn,kneeR:legR.kn});
 return hu;}

// tactical gear as rigid vertex-coloured meshes: head gear on the head bone, chest gear in spine-pivot space, knee pads on the knee pivots
function buildGear(K,o,hu,P){
 const hb=humanBone(K,'head').h,sp=humanBone(K,'spine').h,ch=humanBone(K,'chest').h,top=humanHeight(K)-hb[1],eye=humanEye(K),f=K==='f';
 const head=[],chest=[],hips=[],kneeL=[],kneeR=[];const add=(list,g,c,m,ao=.35)=>{g=g.toNonIndexed?g.toNonIndexed():g;if(m)g.applyMatrix4(m);list.push({g,c:C(c),ao});};
 const hc=o.headC??0x2c3036,cy=top-.085,cz=-.018;
 if(o.head==='helmet'){add(head,new THREE.SphereGeometry(.128,22,12,0,Math.PI*2,0,Math.PI*.52),hc,mtx(0,cy,cz,0,0,0,1,1,1.12));
  add(head,new THREE.TorusGeometry(.128,.009,6,28),hc,mtx(0,cy+.004,cz,Math.PI/2,0,0,1,1.12,1));
  add(head,rbox(.07,.04,.02,.006),0x15171a,mtx(0,cy+.085,cz+.13,-.5));// night-vision mount
  for(const s of[-1,1])add(head,rbox(.02,.05,.09,.006),0x15171a,mtx(s*.132,cy+.03,cz,0,0,0));// rails
  }
 else if(o.head==='cap'){add(head,new THREE.SphereGeometry(.118,18,10,0,Math.PI*2,0,Math.PI*.5),hc,mtx(0,cy+.022,cz,0,0,0,1,.85,1.08));
  add(head,rbox(.17,.012,.085,.005),hc,mtx(0,cy+.024,cz+.135,-.22));}
 else if(o.head==='beanie'){add(head,new THREE.SphereGeometry(.122,18,10,0,Math.PI*2,0,Math.PI*.56),hc,mtx(0,cy-.012,cz,0,0,0,1,1.08,1.08));
  add(head,new THREE.TorusGeometry(.118,.016,6,26),hc,mtx(0,cy-.04,cz,Math.PI/2,0,0,1,1.08,1));}
 if(o.mask)add(head,new THREE.CylinderGeometry(.108,.1,.09,20,1,true,-Math.PI*.42,Math.PI*.84),o.mask,mtx(0,eye[1]-hb[1]-.075,-.005+(f?.005:0),0,0,0,1,1,1.12),.1);
 const ey=eye[1]-hb[1],ez=eye[2]-hb[2]+eye[3];
 if(o.glasses)for(const x of[-1,1]){add(head,new THREE.TorusGeometry(.019,.003,5,14),0x111111,mtx(x*eye[0],ey,ez+.012));if(x>0)add(head,rbox(.022,.004,.004,.0015),0x111111,mtx(0,ey+.004,ez+.014));}
 if(o.visor!=null)add(head,new THREE.CylinderGeometry(.118,.118,o.face?.15:.07,20,1,true,-Math.PI*.38,Math.PI*.76),o.visor,mtx(0,o.face?ey-.03:ey+.005,cz+.005,0,0,0,1,1,1.12),0);
 if(o.bun)add(head,new THREE.SphereGeometry(.045,10,8),o.hair??0x2a1a10,mtx(0,top-.07,cz-.11));
 if(o.tie!=null){add(chest,rbox(.036,.24,.012,.005),o.tie,mtx(0,ch[1]-sp[1]+.03,(f?.1:.122)+.004,-.1));add(chest,rbox(.04,.03,.02,.006),o.tie,mtx(0,ch[1]-sp[1]+.16,(f?.105:.125)));}
 if(o.badge)add(chest,rbox(.03,.036,.008,.004),0xd8b040,mtx(.085,ch[1]-sp[1]+.06,(o.vest!=null?.16:(f?.12:.13)),-.1));
 // chest gear sits on the vest front (spine pivot space): magazine pouches, a radio on the left strap
 const fz=f?.13:.14,py=ch[1]-sp[1]-.06;
 if(o.vest!=null){// plate carrier: front and back plates in a fabric cover, shoulder straps, side cummerbund
  const w=f?.27:.31,hh=f?.27:.3,cyv=ch[1]-sp[1]-.02,zf=f?.1:.11,zb=f?-.12:-.13;
  add(chest,rbox(w,hh,.05,.018),o.vest,mtx(0,cyv,zf,-.05));add(chest,rbox(w*.96,hh*1.02,.045,.018),o.vest,mtx(0,cyv+.01,zb,.06));
  for(const x of[-1,1]){add(chest,rbox(.055,.03,.26,.01),o.vest,mtx(x*(f?.085:.1),cyv+hh*.5+(f?-.005:.01),(zf+zb)/2,0,0,0));
   add(chest,rbox(.035,hh*.55,.2,.01),o.vest,mtx(x*(w*.5+.005),cyv-hh*.18,(zf+zb)/2));}}
 if(o.pouches!=null){for(const x of[-.075,0,.075])add(chest,rbox(.062,.09,.036,.008),o.pouches,mtx(x,py-.06,fz+.012));
  add(chest,rbox(.2,.022,.03,.006),o.pouches,mtx(0,py-.002,fz+.004));}
 if(o.radio)add(chest,rbox(.04,.08,.025,.006),0x16181a,mtx(.1,py+.11,fz-.01,.2,0,-.1));
 if(o.kneepads!=null){const kn=humanBone(K,'kneeL').h,lg=humanBone(K,'legL').h;
  for(const [list] of[[kneeL],[kneeR]])add(list,new THREE.SphereGeometry(.055,14,8,0,Math.PI*2,0,Math.PI*.5),o.kneepads,mtx(0,0,.048,Math.PI/2,0,0,1,1.2,.6),.15);}
 const out=[];const put=(list,parent,space)=>{if(!list.length)return;const m=new THREE.Mesh(merge(list),MAT);m.castShadow=true;parent.add(m);out.push(m);};
 put(head,P.head);put(chest,P.chest);put(kneeL,P.kneeL);put(kneeR,P.kneeR);
 return out;}

/* The same person on a THREE.Bone rig whose bones use the arcade's standard names (Frontline Ops and Iron Vanguard):
   B = {hips, spine, chest, neck, head, armL, foreL, handL, armR, ..., thighL, shinL, footL, ...}. The person hangs under
   `parent` (the rig's skinned mesh, so whole-body death topples carry it). Sets R.hipY, R.hk, R.ua, R.la like humanize. */
export function humanizeBones(R,B,parent,o={}){const K=o.female?'f':'m';const covered=o.head==='helmet'||o.head==='beanie';
 if(o.top!=null&&o.skin!=null){const a=C(o.top),b=C(o.skin);if(Math.abs(a.r-b.r)+Math.abs(a.g-b.g)+Math.abs(a.b-b.b)<.35)o={...o,top:a.multiplyScalar(.55).getHex()};}
 const hu=makeHuman({body:K,lod:o.lod??'hi',skin:o.skin,hair:o.hair,iris:o.iris,hairStyle:covered?'bald':o.hairStyle??'crop',shorts:!!o.shorts,bootH:o.bootH,
  shirt:o.top,sleeve:o.sleeve??'long',pants:o.pants,boots:o.boots??0x1e1e22,gloves:o.gloves??null,belt:o.belt??null,tuck:!!o.vest,jacket:o.jacket??null,shade:o.shade,shadeKey:o.shadeKey});
 parent.add(hu.root);R.hipY=hu.hipY;R.hk=hu.height/1.7381;B.hips.position.y=hu.hipY;
 const map=Object.fromEntries(Object.entries({hips:B.hips,spine:B.spine,chest:B.chest,neck:B.neck,head:B.head,armL:B.armL,foreL:B.foreL,handL:B.handL,armR:B.armR,foreR:B.foreR,handR:B.handR,
  legL:B.thighL,kneeL:B.shinL,footL:B.footL,legR:B.thighR,kneeR:B.shinR,footR:B.footR}).filter(e=>e[1]));// rigs without a chest, hand or foot pivot leave those bones at rest
 hu.link(map,{fitRoot:false,align:true});
 R.ua=hu.lens.armL;R.la=hu.lens.foreL+.075;
 R.hu=hu;R.gear=buildGear(K,o,hu,{head:hu.b.head,chest:B.spine,kneeL:B.shinL,kneeR:B.shinR});
 return hu;}

export function disposeHuman(R){if(R.hu){R.hu.dispose();R.hu=null;}for(const m of R.gear||[])m.geometry.dispose();R.gear=[];}
