// FRONTLINE OPS — weapon stats, recoil patterns, attachments, the first-person viewmodel (Blender-modelled guns from
// js/chars3d/guns.js with moving mags, bolts, pumps and slides, gloved hands and sleeves, ejected brass) and world gun models.
import * as THREE from '../vendor/three.module.min.js';
import {merge,prof} from './world.js';
import {GUNS} from '../js/chars3d/guns.js';
import {geo as kitGeo} from '../js/head3d.js';
export const GM=GUNS.meta;
// decoded Blender part with box-projected UVs so the gun finish textures (wear, stipple) can tile over it
const GC=new Map();
export function gunGeo(name){if(GC.has(name))return GC.get(name);const d=GUNS[name];if(!d){GC.set(name,null);return null;}const g=kitGeo(d,'acc').clone(),p=g.attributes.position,n=g.attributes.normal,uv=new Float32Array(p.count*2);
 for(let i=0;i<p.count;i++){const ax=Math.abs(n.getX(i)),ay=Math.abs(n.getY(i)),az=Math.abs(n.getZ(i));let a,b;if(ax>=ay&&ax>=az){a=p.getZ(i);b=p.getY(i);}else if(ay>=az){a=p.getX(i);b=p.getZ(i);}else{a=p.getX(i);b=p.getY(i);}uv[i*2]=a*4;uv[i*2+1]=b*4;}
 g.setAttribute('uv',new THREE.BufferAttribute(uv,2));GC.set(name,g);return g;}
const V=THREE.Vector3,PI=Math.PI,cl=(v,a,b)=>v<a?a:v>b?b:v;
const M4=(x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1)=>new THREE.Matrix4().compose(new V(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),new V(sx,sy,sz));

// dmg [near, far] over range [start falloff, end falloff] (m); spread in degrees; recoil [vertical, horizontal] degrees per shot
export const WEAPONS={
 ar:{id:'ar',name:'HAVOC-4',cls:'ASSAULT RIFLE',dmg:[31,23],range:[30,65],rpm:740,auto:1,mag:30,res:150,reload:2.0,reloadE:2.6,ads:.22,adsZoom:1.45,hip:3.0,adsSpr:.06,move:2.6,recoil:[.62,.24],kick:1,speed:1,sway:.22,head:1.5,att:['reddot','holo','acog','supp','comp','grip','agrip','laser','ext'],snd:{f:1700,b:95,len:.16}},
 smg:{id:'smg',name:'WASP-9',cls:'SUBMACHINE GUN',dmg:[26,15],range:[12,32],rpm:900,auto:1,mag:32,res:192,reload:1.7,reloadE:2.15,ads:.17,adsZoom:1.3,hip:2.2,adsSpr:.14,move:1.4,recoil:[.44,.3],kick:.8,speed:1.08,sway:.18,head:1.4,att:['reddot','holo','supp','comp','grip','agrip','laser','ext'],snd:{f:2300,b:120,len:.11}},
 lmg:{id:'lmg',name:'MAULER-60',cls:'LIGHT MACHINE GUN',dmg:[33,25],range:[35,75],rpm:640,auto:1,mag:60,res:180,reload:3.9,reloadE:4.5,ads:.32,adsZoom:1.4,hip:4.2,adsSpr:.1,move:3.2,recoil:[.55,.34],kick:1.15,speed:.9,sway:.32,head:1.4,att:['reddot','holo','acog','supp','comp','grip','laser','ext'],snd:{f:1300,b:80,len:.2}},
 sniper:{id:'sniper',name:'LONGBOW .338',cls:'SNIPER RIFLE',dmg:[110,96],range:[70,140],rpm:52,auto:0,bolt:1,mag:5,res:30,reload:2.7,reloadE:3.2,ads:.36,adsZoom:4.5,hip:7.5,adsSpr:0,move:6,recoil:[3.4,.7],kick:2.6,speed:.93,sway:1.1,head:3,scope:1,att:['supp','grip','laser','ext'],snd:{f:900,b:60,len:.42}},
 shotgun:{id:'shotgun',name:'BREACHER-12',cls:'SHOTGUN',dmg:[17,4],range:[7,22],rpm:78,auto:0,pump:1,pellets:9,mag:7,res:35,reload:.5,shell:1,ads:.2,adsZoom:1.2,hip:4.6,adsSpr:3.4,move:1,recoil:[2.8,.9],kick:2.2,speed:.98,sway:.2,head:1.3,att:['reddot','holo','grip','agrip','laser','ext'],snd:{f:1100,b:70,len:.3}},
 pistol:{id:'pistol',name:'P-11',cls:'PISTOL',dmg:[34,21],range:[12,30],rpm:420,auto:0,mag:12,res:72,reload:1.45,reloadE:1.8,ads:.15,adsZoom:1.25,hip:2.2,adsSpr:.35,move:1.2,recoil:[1.3,.45],kick:1.4,speed:1.1,sway:.15,head:1.6,att:['supp','laser'],snd:{f:2000,b:110,len:.13}}};
export const PRIMARIES=['ar','smg','lmg','sniper','shotgun'];
// attachments: one per slot; each one trades handling (see handling()). rank = unlock rank
export const ATT={reddot:{name:'RED DOT',slot:'OPTIC',rank:1,desc:'Reflex optic. Clean sight picture, slightly tighter zoom.'},
 holo:{name:'HOLOGRAPHIC',slot:'OPTIC',rank:3,desc:'Wide window. 6% faster aim-down-sights.'},
 acog:{name:'3X COMBAT SCOPE',slot:'OPTIC',rank:6,desc:'2.3x magnification for range. Slower to aim, more sway.'},
 supp:{name:'SUPPRESSOR',slot:'MUZZLE',rank:3,desc:'Off the enemy radar, no muzzle flash. 15% less range.'},
 comp:{name:'COMPENSATOR',slot:'MUZZLE',rank:2,desc:'22% less vertical recoil, a little more side kick.'},
 grip:{name:'VERTICAL GRIP',slot:'UNDERBARREL',rank:2,desc:'25% less recoil and sway.'},
 agrip:{name:'ANGLED GRIP',slot:'UNDERBARREL',rank:5,desc:'15% faster aim-down-sights, 10% less recoil.'},
 laser:{name:'TAC LASER',slot:'RAIL',rank:4,desc:'Visible beam. 35% tighter hip-fire spread.'},
 ext:{name:'EXTENDED MAG',slot:'MAGAZINE',rank:4,desc:'50% more rounds. Slower reload and aim.'}};
export const SLOTS=['OPTIC','MUZZLE','UNDERBARREL','RAIL','MAGAZINE'];
// handling multipliers for a weapon + its attachments
export function handling(w,att={}){const h={ads:1,rec:1,recV:1,recH:1,sway:1,hip:1,zoom:w.adsZoom,reload:1,range:1};
 if(att.reddot&&!w.scope)h.zoom*=1.08;if(att.holo&&!w.scope){h.zoom*=1.05;h.ads*=.94;}if(att.acog&&!w.scope){h.zoom=2.3;h.ads*=1.22;h.sway*=1.35;}
 if(att.supp)h.range*=.85;if(att.comp){h.recV*=.78;h.recH*=1.12;}if(att.grip){h.rec*=.75;h.sway*=.75;}if(att.agrip){h.ads*=.85;h.rec*=.9;}
 if(att.laser)h.hip*=.65;if(att.ext){h.reload*=1.12;h.ads*=1.05;}return h;}
export const RANKS=['RECRUIT','PRIVATE','PRIVATE 1ST CLASS','SPECIALIST','CORPORAL','SERGEANT','STAFF SERGEANT','SERGEANT 1ST CLASS','MASTER SERGEANT','2ND LIEUTENANT','1ST LIEUTENANT','CAPTAIN','MAJOR','LT. COLONEL','COLONEL','BRIGADIER','COMMANDER'];
export const rankXP=r=>r<=0?0:Math.round(400*r+180*r*r);
export function rankOf(xp){let r=0;while(r<RANKS.length-1&&xp>=rankXP(r+1))r++;return r;}
// deterministic, learnable recoil: [up, side] multipliers for shot i
export function pattern(id,i){if(id==='ar'||id==='lmg'){const H=[0,.3,.6,.8,.5,.1,-.4,-.9,-1.1,-.8,-.3,.3,.8,1.1,.9,.4,-.2,-.7,-1,-.6];return[1+(i<4?.25:0)-(i>14?.25:0),H[i%H.length]*(id==='lmg'?1.2:1)];}
 if(id==='smg')return[.9+Math.sin(i*.7)*.15,Math.sin(i*.55+.3)*1.1+Math.sin(i*1.9)*.35];return[1,Math.sin(i*2.3)*.6];}
export function dmgAt(w,d,o){const r0=w.range[0]*(o&&o.supp?.85:1),r1=w.range[1]*(o&&o.supp?.85:1);const k=d<=r0?0:d>=r1?1:(d-r0)/(r1-r0);return w.dmg[0]+(w.dmg[1]-w.dmg[0])*k;}

/* ================= viewmodel ================= */
// profile in (u = forward, v = up) → geometry pointing down -z
const P=(pts,w,b=.003)=>{const g=prof(pts,w,b,3);g.rotateY(PI);return g;};
const at=(u,v,x=0,rx=0,ry=0,rz=0)=>M4(x,v,-u,rx,ry,rz);
const BX=(w,h,d)=>new THREE.BoxGeometry(w,h,d),ZC=(r,len,s=14,r2)=>{const g=new THREE.CylinderGeometry(r,r2??r,len,s);g.rotateX(PI/2);return g;},CY=(a,b,h,s=10)=>new THREE.CylinderGeometry(a,b,h,s);
function rbox(w,h,d,r=.004,seg=2){r=Math.min(r,w/2-.0005,h/2-.0005,d/2-.0005);const g=new THREE.BoxGeometry(w,h,d,seg,seg,seg),p=g.attributes.position,n=g.attributes.normal,v=new V(),c=new V(),hw=w/2-r,hh=h/2-r,hd=d/2-r;
 for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);c.set(cl(v.x,-hw,hw),cl(v.y,-hh,hh),cl(v.z,-hd,hd));v.sub(c);if(v.lengthSq()<1e-12)v.fromBufferAttribute(n,i);v.normalize();n.setXYZ(i,v.x,v.y,v.z);p.setXYZ(i,c.x+v.x*r,c.y+v.y*r,c.z+v.z*r);}return g;}
const TOR=(r,t)=>new THREE.TorusGeometry(r,t,8,20);
// rear aperture (ring + ears + base) centred on sight line v at u; front post with wings, top at v
const rearAp=(u,v,base)=>[{geo:TOR(.0058,.0017),m:at(u,v)},{geo:BX(.0034,v-base+.009,.007),m:at(u,(v+base)/2+.0045,.0098)},{geo:BX(.0034,v-base+.009,.007),m:at(u,(v+base)/2+.0045,-.0098)},{geo:BX(.024,.008,.012),m:at(u,base+.004)},{geo:BX(.016,v-.006-base,.006),m:at(u,(base+v-.006)/2)}];
const frontPost=(u,v,base)=>[{geo:BX(.0026,v-base,.004),m:at(u,(v+base)/2)},{geo:BX(.003,v-base+.005,.008),m:at(u,(v+base)/2+.0025,.0085)},{geo:BX(.003,v-base+.005,.008),m:at(u,(v+base)/2+.0025,-.0085)},{geo:BX(.022,.006,.012),m:at(u,base+.003)}];
const rail=(u0,u1,v,w=.022)=>{const L=[{geo:BX(w,.006,u1-u0),m:at((u0+u1)/2,v+.003)}];for(let u=u0+.006;u<u1-.004;u+=.0125)L.push({geo:BX(w+.003,.005,.006),m:at(u,v+.008)});return L;};

export function buildViewmodel(TX){const std=o=>new THREE.MeshStandardMaterial(o);
 const GF=TX.gun;if(GF){for(const t of[GF.map,GF.roughnessMap,GF.normalMap])t.repeat.set(7,7);GF.stipple.repeat.set(9,9);}
 const phys=o=>new THREE.MeshPhysicalMaterial(o),worn=o=>phys(GF?{map:GF.map,roughnessMap:GF.roughnessMap,normalMap:GF.normalMap,normalScale:new THREE.Vector2(.4,.4),roughness:.82,clearcoat:.35,clearcoatRoughness:.42,...o}:o),stip=o=>std(GF?{normalMap:GF.stipple,normalScale:new THREE.Vector2(.45,.45),...o}:o);
 const M={blk:worn({color:0x575a60,metalness:.3,clearcoat:.2,side:THREE.DoubleSide}),poly:stip({color:0x44474d,roughness:.6,metalness:.04}),fde:stip({color:0x9c8a66,roughness:.72,metalness:.03}),od:stip({color:0x56603e,roughness:.7,metalness:.04}),
  steel:worn({color:0x8a8e94,metalness:.75,roughness:.55,clearcoat:.15}),dark:std({color:0x101113,roughness:.55,metalness:.5}),wood:std({map:TX.wood.map,color:0xb07848,roughness:.5}),brass:std({color:0xd8a848,roughness:.28,metalness:1}),
  glove:stip({color:0x4a4234,roughness:.88}),knuck:std({color:0x2c2a26,roughness:.7}),sleeve:std({map:TX.kitA,roughness:.95,normalMap:TX.fabricN||null,normalScale:new THREE.Vector2(.8,.8)}),cuff:std({color:0x3e4430,roughness:.9}),watch:std({color:0x1a1a1a,roughness:.4,metalness:.4}),
  lens:std({color:0x2a5068,roughness:.05,metalness:.9,transparent:true,opacity:.35,depthWrite:false}),coat:std({color:0x183040,roughness:.04,metalness:1,transparent:true,opacity:.55,depthWrite:false}),dot:new THREE.MeshBasicMaterial({color:new THREE.Color(10,.4,.3)}),
  beam:new THREE.MeshBasicMaterial({color:new THREE.Color(.4,6,.6)}),
  flash:new THREE.MeshBasicMaterial({map:TX.flash,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,color:new THREE.Color(2.4,1.9,1.3),side:THREE.DoubleSide}),
  flashS:new THREE.MeshBasicMaterial({map:TX.flashSide,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,color:new THREE.Color(2.2,1.7,1.1),side:THREE.DoubleSide})};
 const root=new THREE.Group();
 const add=(p,geo,m,mat)=>{const o=new THREE.Mesh(geo,m);if(mat)o.applyMatrix4(mat);p.add(o);return o;};
 const parts=(p,list)=>{for(const[m,geos]of list)if(geos.length)add(p,merge(geos),m);};
 const guns={};
 // Blender guns (js/chars3d/guns.js): each gun sits in an inner group turned to face -z; moving parts hang off their pivots
 const VC={};for(const k of['blk','poly','fde','od','steel']){VC[k]=M[k].clone();VC[k].vertexColors=true;}
 const FUR={ar:VC.fde,smg:VC.poly,lmg:VC.od,sniper:VC.od,shotgun:VC.poly,pistol:VC.poly},MAGM={ar:VC.poly,smg:VC.blk,lmg:VC.od,sniper:VC.blk,pistol:VC.blk};
 const HANDS={ar:[[0,-.06,.035],[0,-.012,-.3]],smg:[[0,-.065,.035],[0,-.03,-.16]],lmg:[[0,-.065,.035],[0,-.006,-.33]],sniper:[[0,-.07,.035],[0,-.04,-.32]],shotgun:[[0,-.065,.035],[0,-.0,-.3]],pistol:[[0,-.06,.03],[-.012,-.075,.035]]};
 const gm=(par,name,mat,pos)=>{const geo=gunGeo(name);if(!geo)return null;const o=new THREE.Mesh(geo,mat);if(pos)o.position.set(pos[0],pos[1],pos[2]);par.add(o);return o;};
 const grp=(par,p=[0,0,0])=>{const o=new THREE.Group();o.position.set(p[0],p[1],p[2]);par.add(o);return o;};
 const optic=(par,kind,pos)=>{const o=grp(par,pos);gm(o,kind,VC.blk);const L=GM[kind].lens;
  if(kind==='reddot'){add(o,new THREE.CircleGeometry(.0165,20),M.lens,M4(0,.031,.024));add(o,new THREE.SphereGeometry(.0011,6,4),M.dot,M4(0,.031,.03));}
  else if(kind==='holo'){add(o,new THREE.PlaneGeometry(.03,.032),M.coat,M4(0,.032,.026));add(o,new THREE.TorusGeometry(.0042,.0004,4,24),M.dot,M4(0,.032,.03));add(o,new THREE.SphereGeometry(.0005,4,3),M.dot,M4(0,.032,.03));}
  else{add(o,new THREE.CircleGeometry(.0195,20),M.coat,M4(0,.038,.081));add(o,new THREE.CircleGeometry(.0155,20),M.lens,M4(0,.038,-.079,0,PI,0));add(o,new THREE.ConeGeometry(.0014,.0034,3),M.dot,M4(0,.0366,.07,0,0,PI));}
  void L;return o;};
 const mkGun=id=>{const g=new THREE.Group();g.visible=false;root.add(g);const u={slots:{}},m=GM[id],inn=grp(g);inn.rotation.y=PI;u.inner=inn;
  for(const k of['m','p','s'])gm(inn,id+'_'+k,k==='p'?FUR[id]:k==='m'?VC.blk:VC.steel);
  if(GUNS[id+'_irons']){u.slots.iron=grp(inn);gm(u.slots.iron,id+'_irons',VC.blk);}
  if(m.mag){u.mag=grp(inn,m.mag);u.magMesh=gm(u.mag,id+'_mag',MAGM[id]);u.magHome=new V(...m.mag);}
  if(m.bolt){u.bolt=grp(inn,m.bolt);u.boltHome=new V(...m.bolt);gm(u.bolt,id+'_bolt',id==='pistol'||id==='lmg'?VC.blk:VC.steel);if(id==='sniper')u.bolt.children[0].scale.x=-1;if(id==='pistol')u.slide=u.bolt;}
  if(m.pump){u.pump=grp(inn,m.pump);u.pumpHome=new V(...m.pump);gm(u.pump,id+'_pump',VC.poly);}
  if(m.optic){const base=id==='lmg'?u.bolt:inn,o=id==='lmg'?m.bolt:[0,0,0];
   u.slots.reddot=optic(base,'reddot',[0,m.rail-o[1],m.optic[0]-o[2]]);u.slots.holo=optic(base,'holo',[0,m.rail-o[1],m.optic[0]-o[2]]);if(id!=='smg'&&id!=='shotgun'&&id!=='sniper')u.slots.acog=optic(base,'acog',[0,m.rail-o[1],m.optic[1]-o[2]]);
   u.sight={iron:m.sight,reddot:m.rail+GM.reddot.sight,holo:m.rail+GM.holo.sight,acog:m.rail+GM.acog.sight};}else u.sight={iron:m.sight};
  if(m.scope){u.sight={scope:m.sight};add(inn,new THREE.CircleGeometry(.024,20),M.lens,M4(0,.13,.311));add(inn,new THREE.CircleGeometry(.02,20),M.lens,M4(0,.13,-.176,0,PI,0));}
  u.slots.supp=grp(inn,[0,m.muzzle[0],m.mdev]);gm(u.slots.supp,'supp',VC.blk);if(id==='pistol')u.slots.supp.scale.setScalar(.85);
  if(id!=='sniper'&&id!=='pistol'){u.slots.comp=grp(inn,[0,m.muzzle[0],m.mdev]);gm(u.slots.comp,'comp',VC.steel);}
  if(m.under){u.slots.grip=grp(inn,[0,m.under[0],m.under[1]]);gm(u.slots.grip,'vgrip',VC.poly);if(id!=='lmg'&&id!=='sniper'){u.slots.agrip=grp(inn,[0,m.under[0],m.under[1]-.04]);gm(u.slots.agrip,'agrip',VC.poly);}}
  u.slots.laser=grp(inn,[-m.laser[0],m.laser[1],m.laser[2]]);if(id==='pistol')u.slots.laser.position.set(0,-.022,.1);gm(u.slots.laser,'laser',VC.blk);u.slots.laser.userData.tip=add(u.slots.laser,new THREE.SphereGeometry(.0028,8,6),M.beam,M4(0,.004,.031));
  if(id==='shotgun'){u.slots.extTube=add(inn,ZC(.0135,.12,14),M.blk,M4(0,.022,.66));}
  u.muzzle=new THREE.Object3D();u.muzzle.position.set(0,m.muzzle[0],-m.muzzle[1]);g.add(u.muzzle);u.mz={base:m.muzzle[1],dev:m.mdev};
  u.hand=HANDS[id].map(h=>new V(...h));u.eject=new V(m.eject[0],m.eject[1],-m.eject[2]);
  const fl=new THREE.Group();u.muzzle.add(fl);add(fl,new THREE.PlaneGeometry(.2,.2),M.flash);for(const r of[0,PI/2]){const s=add(fl,new THREE.PlaneGeometry(.26,.1),M.flashS);s.geometry.translate(-.13,0,0);s.rotation.set(0,PI/2,r);}
  fl.visible=false;u.flash=fl;g.userData=u;guns[id]=g;};
 for(const id of['ar','smg','lmg','sniper','shotgun','pistol'])mkGun(id);
 // 12-gauge shell held by the support hand during shotgun reloads
 const shell=new THREE.Group();shell.visible=false;root.add(shell);gm(shell,'shell_p',std({color:0xb8262a,roughness:.5,vertexColors:true}));gm(shell,'shell_s',(()=>{const b=M.brass.clone();b.vertexColors=true;return b;})());
 // ---- knife + grenade
 const knife=new THREE.Group();knife.visible=false;root.add(knife);parts(knife,[[M.steel,[{geo:P([[0,-.01],[.17,-.004],[.19,.006],[.16,.014],[0,.014]],.004,.0008)}]],[M.poly,[{geo:rbox(.024,.03,.11,.008),m:at(-.055,.002)},{geo:rbox(.034,.04,.008,.003),m:at(-.003,.002)}]]]);
 const nade=new THREE.Group();nade.visible=false;root.add(nade);parts(nade,[[M.od,[{geo:new THREE.SphereGeometry(.032,14,12),m:M4(0,0,0,0,0,0,1,1.15,1)}]],[M.blk,[{geo:CY(.012,.014,.025,10),m:M4(0,.042,0)},{geo:BX(.012,.05,.008),m:M4(.028,.02,0,0,0,-.25)},{geo:new THREE.TorusGeometry(.011,.002,6,14),m:M4(-.006,.058,0,0,PI/2,0)}]]]);
 // ---- arms: sleeve + cuff + gloved hand, re-oriented between joints every frame
 const unitCyl=(r0,r1)=>{const g=CY(r1,r0,1,12);g.translate(0,.5,0);return g;};
 const handGeo=(right)=>{const s=right?1:-1;return merge([{geo:rbox(.058,.03,.07,.012),m:M4(0,0,-.012)},{geo:rbox(.06,.034,.05,.014),m:M4(0,-.022,-.058,.9)},{geo:rbox(.02,.024,.05,.009),m:M4(-s*.032,.004,-.03,.2,s*.5,0)}]);};
 const mkArm=(right)=>{const a=new THREE.Group();root.add(a);const fore=add(a,unitCyl(.036,.03),M.sleeve),upper=add(a,unitCyl(.048,.04),M.sleeve),cuff=add(a,unitCyl(.034,.033),M.cuff),hand=add(a,handGeo(right),M.glove),watch=right?null:add(a,rbox(.044,.016,.034,.004),M.watch);return{a,fore,upper,hand,watch,cuff};};
 const arms=[mkArm(true),mkArm(false)];
 const q=new THREE.Quaternion(),up=new V(0,1,0),d=new V(),w=new V();
 const seg=(m,a,b)=>{d.subVectors(b,a);const l=d.length();m.position.copy(a);m.quaternion.setFromUnitVectors(up,d.multiplyScalar(1/l));m.scale.set(1,l,1);};
 const pose=(arm,hand,elbow,shoulder,handRot)=>{w.lerpVectors(hand,elbow,.16);seg(arm.cuff,hand,w);seg(arm.fore,w,elbow);seg(arm.upper,elbow,shoulder);arm.hand.position.copy(hand);arm.hand.quaternion.copy(handRot||q.identity());
  if(arm.watch){arm.watch.position.lerpVectors(hand,elbow,.2);arm.watch.quaternion.copy(arm.fore.quaternion);}};
 for(const k in guns){const u=guns[k].userData;for(const s in u.slots)u.slots[s].visible=false;}
 // ---- ejected brass (camera space)
 const brassGeo=ZC(.0045,.022,8);const casings=new THREE.InstancedMesh(brassGeo,M.brass,16);casings.count=0;casings.frustumCulled=false;root.add(casings);const cs={list:[],mesh:casings};
 cs.add=(p,v)=>{if(cs.list.length>=16)cs.list.shift();cs.list.push({p:p.clone(),v:v.clone(),r:new THREE.Euler(Math.random()*3,Math.random()*3,0),w:new V(rnd(15),rnd(15),rnd(15)),t:0});};
 const rnd=k=>(Math.random()-.5)*k*2,mm=new THREE.Matrix4(),qq=new THREE.Quaternion(),one=new V(1,1,1);
 cs.update=(dt)=>{let n=0;for(let i=cs.list.length-1;i>=0;i--){const c=cs.list[i];c.t+=dt;if(c.t>.7){cs.list.splice(i,1);continue;}}for(const c of cs.list){c.v.y-=6*dt;c.p.addScaledVector(c.v,dt);c.r.x+=c.w.x*dt;c.r.y+=c.w.y*dt;c.r.z+=c.w.z*dt;mm.compose(c.p,qq.setFromEuler(c.r),one);casings.setMatrixAt(n++,mm);}casings.count=n;casings.instanceMatrix.needsUpdate=true;};
 return{root,guns,knife,nade,arms,pose,M,casings:cs,shell};}

// toggle attachment meshes for a weapon + loadout attachments
export function applyAttachments(g,id,att){const u=g.userData,s=u.slots;for(const k in s)s[k].visible=false;const opt=att.acog&&s.acog?'acog':att.holo&&s.holo?'holo':att.reddot&&s.reddot?'reddot':null;
 if(s.iron)s.iron.visible=!opt;if(opt)s[opt].visible=true;if(s.supp)s.supp.visible=!!att.supp;if(s.comp)s.comp.visible=!!att.comp&&!att.supp;
 if(s.grip)s.grip.visible=!!att.grip;if(s.agrip)s.agrip.visible=!!att.agrip&&!att.grip;if(s.laser)s.laser.visible=!!att.laser;if(s.extTube)s.extTube.visible=!!att.ext;
 if(u.magMesh)u.magMesh.scale.y=att.ext&&id!=='lmg'&&id!=='sniper'?1.32:1;
 u.sightY=u.sight.scope??(opt&&u.sight[opt]?u.sight[opt]:u.sight.iron);u.optic=opt;
 u.muzzle.position.z=-(att.supp&&s.supp?u.mz.dev+GM.supp.len*(id==='pistol'?.85:1):att.comp&&s.comp?u.mz.dev+GM.comp.len:u.mz.base);}

/* ================= world models (pickups, racks) ================= */
// one merged mesh per material: body, irons, mag and bolt in place (+z = muzzle, grip at the origin)
const WM=new Map();
export function gunModel(id,o={}){const m=GM[id];const key=id;let geos=WM.get(key);
 if(!geos){const at=(name,p)=>{const g=gunGeo(name);return g?{geo:g,m:p?new THREE.Matrix4().makeTranslation(p[0],p[1],p[2]):null}:null;};
  const metal=[at(id+'_m'),at(id+'_irons'),m.bolt&&id!=='pistol'?at(id+'_bolt',m.bolt):null].filter(Boolean),furn=[at(id+'_p'),m.pump?at(id+'_pump',m.pump):null,m.mag?at(id+'_mag',m.mag):null,id==='pistol'?at('pistol_bolt'):null].filter(Boolean),steel=[at(id+'_s')].filter(Boolean);
  geos=[merge(metal),merge(furn),steel.length?merge(steel):null];WM.set(key,geos);}
 const grp=new THREE.Group(),mats=o.mats||defaultMats();const cols=[mats.metal,id==='ar'?mats.tan:id==='lmg'||id==='sniper'?mats.od:mats.poly,mats.steel];
 geos.forEach((g,i)=>{if(!g)return;const me=new THREE.Mesh(g,cols[i]);me.castShadow=true;grp.add(me);});return grp;}
let DM=null;function defaultMats(){if(DM)return DM;const s=(c,r,mt)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:mt,vertexColors:true});
 DM={metal:s(0x3a3c40,.45,.6),poly:s(0x2c2e30,.7,.05),tan:s(0x9c8a66,.72,.03),od:s(0x56603e,.7,.04),steel:s(0x8a8e94,.4,.8)};return DM;}
