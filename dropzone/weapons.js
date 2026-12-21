// DROPZONE — weapon data (5 platforms x 5 rarity tiers with attachments), procedural gun models shared by the first-person viewmodel and loot, and the animated viewmodel.
import * as THREE from '../vendor/three.module.min.js';
import * as TR from '../js/trooper3d.js';
import {roundBox} from '../js/kit3d/rbox.js';
const V=THREE.Vector3;

export const RAR=[{n:'COMMON',c:'#b4b8bc',h:0xb4b8bc},{n:'UNCOMMON',c:'#5fd36a',h:0x5fd36a},{n:'RARE',c:'#4aa3ff',h:0x4aa3ff},{n:'EPIC',c:'#c27bff',h:0xb46bff},{n:'LEGENDARY',c:'#ffc53d',h:0xffb020}];
// dmg per bullet · rpm · mag · hip/ads spread (deg) · kick (vertical deg/shot) · hk horizontal · ergo (ADS time) · range [full dmg, min dmg] · head multiplier
export const WPN={
 p9:{n:'P-9 WARDEN',cls:'PISTOL',ammo:'light',dmg:24,rpm:420,mag:15,hip:1.7,ads:.35,kick:.9,hk:.3,ergo:.14,range:[20,50],reload:1.4,head:1.6,auto:false,eyeZ:.4,slots:['mag','muzzle'],loud:90},
 vx9:{n:'VEX-9',cls:'SMG',ammo:'light',dmg:21,rpm:860,mag:32,hip:2.1,ads:.42,kick:.4,hk:.4,ergo:.19,range:[16,42],reload:2,head:1.4,auto:true,eyeZ:.42,slots:['optic','mag','grip','muzzle'],loud:100},
 ark:{n:'ARK-5 TALON',cls:'ASSAULT',ammo:'rifle',dmg:27,rpm:690,mag:30,hip:2.7,ads:.18,kick:.6,hk:.45,ergo:.25,range:[40,100],reload:2.3,head:1.5,auto:true,eyeZ:.44,slots:['optic','mag','grip','muzzle'],loud:140},
 hrn:{n:'HERON DMR',cls:'MARKSMAN',ammo:'rifle',dmg:64,rpm:250,mag:10,hip:3.3,ads:.04,kick:1.7,hk:.4,ergo:.32,range:[90,220],reload:2.6,head:2.1,auto:false,eyeZ:.48,slots:['optic','mag','grip','muzzle'],loud:170},
 stk:{n:'STOKER 12',cls:'SHOTGUN',ammo:'shell',dmg:15,pel:8,rpm:72,mag:6,hip:3.4,ads:2.7,kick:3,hk:.6,ergo:.26,range:[8,24],reload:.52,head:1.25,auto:false,eyeZ:.42,slots:['optic','grip'],tube:true,loud:150},
};
export const AMMO={light:{n:'LIGHT',max:300},rifle:{n:'RIFLE',max:240},shell:{n:'SHELLS',max:42}};
const MAGX={p9:'p9x',vx9:'vx50',ark:'ark60',hrn:'hrn20'};
export const MODN={dot:'REFLEX SIGHT',x4:'4X SCOPE',sup:'SUPPRESSOR',comp:'COMPENSATOR',grip:'FOREGRIP',mag:'EXTENDED MAG'};
// deterministic recoil patterns
for(const id in WPN){let s=[...id].reduce((a,c)=>a*31+c.charCodeAt(0),7)>>>0;const r=()=>(s=(s*1664525+1013904223)>>>0)/4294967296;const p=[];let x=0;for(let i=0;i<40;i++){x+=(r()-.5)*.9+(i<6?.12:i<14?-.08:0);x*=.86;p.push(Math.max(-1,Math.min(1,x)));}WPN[id].pat=p;}

// a gun of rarity r carries r attachments
export function makeGun(w,r=0,o={}){const d=WPN[w];const mods={};const order=w==='hrn'?['optic','mag','grip','muzzle']:['optic','mag','grip','muzzle'];let n=r;
 for(const sl of order){if(n<=0)break;if(!d.slots.includes(sl))continue;if(sl==='optic')mods.optic={id:w==='hrn'||(w==='ark'&&r>=4&&o.scope)?'x4':'dot'};else if(sl==='mag')mods.mag={id:MAGX[w]};else if(sl==='grip')mods.grip={id:'grip'};else mods.muzzle={id:r>=3?'sup':'comp'};n--;}
 if(w==='hrn'&&!mods.optic&&r>=1)mods.optic={id:'x4'};const it={kind:'gun',w,r,mods};it.mag=wstats(it).mag;return it;}
export function wstats(it){const d=WPN[it.w],m=it.mods||{};const s={...d,rec:1,spr:1,zoom:1.2,scope:false,sup:false,optic:null};
 if(m.optic){s.optic=m.optic.id;if(m.optic.id==='x4'){s.zoom=3.6;s.scope=true;s.ergo+=.08;}else{s.zoom=1.5;}}
 if(m.mag){s.mag=Math.round(d.mag*(it.w==='hrn'?2:1.6));s.ergo+=.03;s.reload*=1.12;}if(m.grip){s.rec*=.78;s.spr*=.85;}if(m.muzzle){if(m.muzzle.id==='sup'){s.sup=true;s.loud*=.35;s.rec*=.92;}else s.rec*=.8;}
 s.dmg=d.dmg*(1+.035*it.r);return s;}
export function gunName(it){return RAR[it.r].n+' '+WPN[it.w].n;}
export function modList(it){return Object.values(it.mods||{}).map(m=>MODN[m.id==='p9x'||m.id==='vx50'||m.id==='ark60'||m.id==='hrn20'?'mag':m.id]);}

let MAT=null;
export function gunMats(){if(MAT)return MAT;const std=o=>new THREE.MeshStandardMaterial(o);
 MAT={steel:std({color:0x3a3d42,roughness:.42,metalness:.6}),black:std({color:0x26282b,roughness:.55,metalness:.35}),poly:std({color:0x222326,roughness:.75,metalness:.1}),tan:std({color:0x8a7656,roughness:.75}),olive:std({color:0x4a5236,roughness:.7}),
  wood:std({color:0x6a3e22,roughness:.55}),brass:std({color:0xb8903a,roughness:.3,metalness:1}),glass:std({color:0x1a2a3a,roughness:.05,metalness:.9,emissive:0x050a12}),red:std({color:0xff2010,emissive:0xff1a08,emissiveIntensity:3}),
  glove:std({color:0x2a2724,roughness:.85}),sleeve:std({color:0x4a5040,roughness:.92}),shell:std({color:0xa02a1a,roughness:.5}),
  flash:new THREE.MeshBasicMaterial({transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,color:new THREE.Color(3,2.2,1.4),side:THREE.DoubleSide})};
 return MAT;}
const box=(w,h,d,m,x=0,y=0,z=0,p)=>{const o=new THREE.Mesh(roundBox(w,h,d),m);o.position.set(x,y,z);p&&p.add(o);return o;};
const cyl=(r,l,m,x=0,y=0,z=0,p,seg=12,r2)=>{const o=new THREE.Mesh(new THREE.CylinderGeometry(r,r2??r,l,seg),m);o.rotation.x=Math.PI/2;o.position.set(x,y,z);p&&p.add(o);return o;};

// returns {g, P:{sight, muzzle, hands:[grip,guard], mag, pump, slide, rail}}; gun points down -Z, origin at the trigger
export function gunModel(wid,mods={},flashTex,rar=0){const M=gunMats();const g=new THREE.Group();const P={sight:new V(0,.07,0),muzzle:new V(0,.03,-.4),hands:[new V(0,-.05,.05),new V(0,-.03,-.2)],mag:null,pump:null,slide:null,rail:new V(0,.05,-.05),parts:{}};
 // legendary + epic guns get a coloured furniture finish
 const acc=rar>=3?new THREE.MeshStandardMaterial({color:rar>=4?0xc89a3a:0x6a4a8a,roughness:.35,metalness:.7}):null;const fur=acc||M.olive,wd=acc||M.wood;
 if(wid==='p9'){P.slide=box(.032,.034,.2,M.steel,0,.045,-.04,g);box(.03,.03,.17,M.poly,0,.016,-.03,g);const gr=box(.03,.11,.048,acc||M.poly,0,-.045,.04,g);gr.rotation.x=.22;box(.006,.03,.04,M.poly,0,-.006,-.015,g);
  box(.006,.008,.006,M.black,0,.066,-.13,g);box(.02,.008,.006,M.black,0,.066,.05,g);P.mag=box(.024,.012,.04,M.black,0,-.105,.055,g);P.sight.set(0,.07,0);P.muzzle.set(0,.045,-.15);P.hands=[new V(0,-.05,.05),new V(-.012,-.055,.05)];P.rail.set(0,.065,-.03);P.mzl=new V(0,.045,-.14);}
 else if(wid==='vx9'){box(.05,.07,.3,M.black,0,.01,-.04,g);cyl(.022,.18,M.steel,0,.012,-.27,g);box(.054,.05,.16,acc||M.poly,0,0,-.2,g);const gr=box(.035,.1,.045,M.poly,0,-.07,.05,g);gr.rotation.x=.2;
  box(.012,.012,.2,M.steel,-.02,.01,.2,g);box(.012,.012,.2,M.steel,.02,.01,.2,g);box(.05,.07,.015,M.poly,0,-.005,.3,g);box(.016,.014,.25,M.black,0,.052,-.05,g);box(.006,.02,.006,M.black,0,.07,-.24,g);box(.016,.016,.01,M.black,0,.068,.06,g);
  P.mag=box(.03,.17,.04,M.black,0,-.1,-.06,g);P.mag.rotation.x=.08;P.sight.set(0,.073,0);P.muzzle.set(0,.012,-.37);P.hands=[new V(0,-.06,.055),new V(0,-.03,-.19)];P.rail.set(0,.06,-.03);P.mzl=new V(0,.012,-.36);}
 else if(wid==='ark'){box(.05,.075,.32,M.black,0,.01,-.02,g);box(.056,.064,.3,fur,0,.01,-.32,g);cyl(.012,.24,M.steel,0,.015,-.58,g);box(.016,.016,.06,M.black,0,.03,-.48,g);box(.016,.022,.36,M.black,0,.058,-.08,g);
  box(.045,.08,.26,fur,0,-.005,.29,g);box(.04,.11,.03,M.poly,0,-.01,.42,g);const gr=box(.034,.1,.046,M.poly,0,-.075,.07,g);gr.rotation.x=.28;box(.006,.03,.006,M.black,0,.08,-.44,g);box(.02,.022,.012,M.black,0,.08,.08,g);
  const mag=new THREE.Group();mag.position.set(0,-.04,-.1);g.add(mag);box(.026,.12,.06,M.black,0,-.06,0,mag);const m2=box(.026,.1,.058,M.black,0,-.15,.025,mag);m2.rotation.x=-.3;P.mag=mag;
  P.sight.set(0,.087,0);P.muzzle.set(0,.015,-.7);P.hands=[new V(0,-.065,.07),new V(0,-.025,-.32)];P.rail.set(0,.069,-.06);P.mzl=new V(0,.015,-.7);}
 else if(wid==='hrn'){box(.052,.08,.36,M.steel,0,.012,-.04,g);box(.06,.07,.38,wd,0,.005,-.38,g);cyl(.014,.36,M.steel,0,.02,-.74,g);box(.05,.1,.36,wd,0,-.01,.34,g).rotation.x=.04;box(.044,.12,.03,M.poly,0,-.02,.53,g);
  const gr=box(.036,.1,.05,wd,0,-.075,.09,g);gr.rotation.x=.3;box(.016,.02,.3,M.black,0,.062,-.06,g);box(.006,.028,.006,M.black,0,.085,-.56,g);box(.02,.02,.012,M.black,0,.083,.08,g);
  P.mag=box(.03,.09,.07,M.black,0,-.075,-.1,g);P.sight.set(0,.09,0);P.muzzle.set(0,.02,-.92);P.hands=[new V(0,-.07,.09),new V(0,-.03,-.36)];P.rail.set(0,.072,-.06);P.mzl=new V(0,.02,-.92);}
 else if(wid==='stk'){box(.055,.075,.24,M.black,0,.01,0,g);cyl(.016,.56,M.steel,0,.03,-.4,g);cyl(.015,.44,M.black,0,-.008,-.34,g);P.pump=box(.06,.055,.17,wd,0,-.01,-.34,g);box(.05,.1,.3,wd,0,-.01,.27,g).rotation.x=.05;box(.044,.12,.025,M.poly,0,-.01,.43,g);
  const gr=box(.034,.09,.045,wd,0,-.065,.08,g);gr.rotation.x=.3;box(.006,.012,.006,M.brass,0,.05,-.66,g);for(let k=0;k<4;k++){const s=cyl(.009,.03,M.shell,.03,-.005,-.02+k*.03,g,8);s.rotation.set(0,0,Math.PI/2);}
  P.sight.set(0,.056,0);P.muzzle.set(0,.03,-.69);P.hands=[new V(0,-.06,.07),new V(0,-.035,-.34)];P.rail.set(0,.05,-.02);P.mzl=new V(0,.03,-.68);P.mag=null;}
 // surface detail (round 33): rail teeth, vent slots, serrations, ports, ribs, trigger guards
 const teeth=(y,z0,n,w=.018)=>{for(let k=0;k<n;k++)box(w,.006,.007,M.black,0,y,z0-k*.016,g);};
 const slots=(x,y,z0,n,gap=.034,h=.022)=>{for(const sx of[-1,1])for(let k=0;k<n;k++)box(.004,h,.022,M.black,sx*x,y,z0-k*gap,g);};
 const guard=(y,z)=>{const t=new THREE.Mesh(new THREE.TorusGeometry(.02,.0035,6,12,Math.PI),M.black);t.rotation.set(0,Math.PI/2,Math.PI);t.position.set(0,y,z);g.add(t);box(.005,.022,.007,M.black,0,y+.006,z+.004,g);};
 if(wid==='p9'){for(let k=0;k<6;k++)for(const sx of[-1,1])box(.003,.024,.004,M.black,sx*.0165,.047,.03+k*.009,g);box(.034,.012,.028,M.black,.0,.058,-.07,g);cyl(.0075,.012,M.black,0,.045,-.146,g,10);guard(-.012,0);}
 else if(wid==='vx9'){teeth(.06,.02,10,.015);slots(.0275,.0,-.15,4,.03);box(.014,.012,.03,M.steel,.03,.03,-.02,g);cyl(.024,.012,M.black,0,.012,-.355,g,12);guard(-.032,.0);}
 else if(wid==='ark'){teeth(.072,.06,12);slots(.0285,.012,-.22,5);box(.004,.026,.06,M.black,.026,.03,-.02,g);
  cyl(.018,.05,M.black,0,.015,-.69,g,12);for(const k of[0,1])box(.038,.006,.01,M.steel,0,.015,-.675-k*.02,g);box(.014,.016,.036,M.steel,.03,.036,.04,g);guard(-.035,.02);}
 else if(wid==='hrn'){teeth(.075,.06,14);slots(.0305,.005,-.26,6,.04);box(.04,.03,.14,wd,0,.07,.32,g);for(const z of[-.5,.45])cyl(.006,.022,M.steel,0,-.05,z,g,8).rotation.set(0,0,Math.PI/2);
  cyl(.02,.06,M.black,0,.02,-.9,g,12);box(.014,.016,.036,M.steel,.032,.04,.03,g);guard(-.038,.03);}
 else if(wid==='stk'){for(let k=0;k<6;k++)box(.064,.059,.01,M.black,0,0,-.065+k*.026,P.pump);for(let k=0;k<5;k++)box(.026,.006,.03,M.black,0,.05,-.18-k*.07,g);
  cyl(.019,.03,M.black,0,.03,-.66,g,12);box(.06,.008,.06,M.steel,0,.05,.0,g);guard(-.035,.06);}
 const o=mods.optic&&mods.optic.id;
 const IR={p9:[.05,-.13],vx9:[.06,-.24],ark:[.08,-.44],hrn:[.08,-.56]}[wid];
 if(IR&&!o){const r=P.rail.y,sy=r+.03;for(const sx of[-1,1])box(.005,.034,.008,M.black,sx*.0075,r+.017,IR[0],g);box(.024,.008,.01,M.black,0,r+.004,IR[0],g);box(.004,.03,.004,M.black,0,r+.015,IR[1],g);box(.02,.006,.008,M.black,0,r+.003,IR[1],g);P.sight.set(0,sy,0);}
 const mz=mods.muzzle&&mods.muzzle.id,gp=mods.grip&&mods.grip.id,mg=mods.mag&&mods.mag.id;
 if(o==='dot'){const r=P.rail;const h=new THREE.Group();h.position.copy(r);g.add(h);box(.03,.012,.05,M.black,0,.006,0,h);for(const fz of[-.02,.02]){box(.032,.005,.009,M.black,0,.0445,fz,h);box(.032,.005,.009,M.black,0,.0155,fz,h);for(const sx of[-1,1])box(.005,.034,.009,M.black,sx*.0135,.03,fz,h);}box(.006,.03,.04,M.black,-.014,.03,0,h);box(.006,.03,.04,M.black,.014,.03,0,h);
  const lens=box(.022,.022,.002,M.glass,0,.03,-.02,h);lens.material=lens.material.clone();lens.material.transparent=true;lens.material.opacity=.25;const dot=new THREE.Mesh(new THREE.SphereGeometry(.0012,6,4),M.red);dot.position.set(0,.03,-.019);h.add(dot);P.sight.set(0,r.y+.03,0);P.dotMesh=dot;}
 else if(o==='x4'){const r=P.rail;const h=new THREE.Group();h.position.copy(r);g.add(h);box(.02,.02,.03,M.black,0,.01,.04,h);box(.02,.02,.03,M.black,0,.01,-.05,h);cyl(.016,.2,M.black,0,.04,0,h,14);cyl(.022,.05,M.black,0,.04,-.12,h,14,.016);cyl(.02,.04,M.black,0,.04,.1,h,14);
  cyl(.019,.003,M.glass,0,.04,-.146,h,14);P.sight.set(0,r.y+.04,0);P.scope=true;}
 if(mz==='sup'){const L=.18;cyl(.021,L,M.black,P.muzzle.x,P.muzzle.y,P.muzzle.z-L/2,g,14);P.muzzle.z-=L;P.mzl.z-=L;}
 else if(mz==='comp'){cyl(.016,.05,M.steel,P.muzzle.x,P.muzzle.y,P.muzzle.z-.025,g,10);P.muzzle.z-=.05;P.mzl.z-=.05;}
 if(gp==='grip'){box(.024,.08,.03,M.poly,0,P.hands[1].y-.03,P.hands[1].z,g);P.hands[1].y-=.07;}
 if(mg==='ark60'&&P.mag){P.mag.scale.set(1.6,1.25,1);}if(mg==='vx50'&&P.mag){P.mag.visible=false;const d=cyl(.06,.05,M.black,0,-.1,-.06,g,16);d.rotation.set(0,Math.PI/2,0);P.mag=d;}if((mg==='hrn20'||mg==='p9x')&&P.mag){P.mag.scale.y=1.7;P.mag.position.y-=.02;}
 if(flashTex){const f=new THREE.Group();f.position.copy(P.muzzle);const m=M.flash.clone();m.map=flashTex;for(let k=0;k<2;k++){const pl=new THREE.Mesh(new THREE.PlaneGeometry(.22,.22),m);pl.rotation.y=k*Math.PI/2;f.add(pl);}const fr=new THREE.Mesh(new THREE.PlaneGeometry(.16,.16),m);fr.position.z=-.01;f.add(fr);f.visible=false;g.add(f);P.flash=f;}
 return{g,P};}

// merged, vertex-coloured gun mesh for loot on the ground (one draw call per item, geometry cached per configuration)
const LG={},LMAT=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.5,metalness:.45});
export function lootGunGeo(it){const key=it.w+'|'+it.r+'|'+Object.values(it.mods||{}).map(m=>m.id).join(',');if(LG[key])return LG[key];
 const gm=gunModel(it.w,it.mods||{},null,it.r);gm.g.updateMatrixWorld(true);const P=[],N=[],C=[];const v=new V(),nm=new THREE.Matrix3();
 gm.g.traverse(o=>{if(!o.isMesh||!o.visible)return;const geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry;const m=o.matrixWorld;nm.getNormalMatrix(m);const c=o.material.color||new THREE.Color(1,1,1);const p=geo.attributes.position,n=geo.attributes.normal;
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(m);P.push(v.x,v.y,v.z);v.fromBufferAttribute(n,i).applyMatrix3(nm).normalize();N.push(v.x,v.y,v.z);C.push(c.r,c.g,c.b);}});
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.scale(1.6,1.6,1.6);g.computeBoundingSphere();return LG[key]={g,m:LMAT};}

/* ================= first-person viewmodel ================= */
export class Viewmodel{
 constructor(flashTex){const M=gunMats();this.root=new THREE.Group();this.hold=new THREE.Group();this.root.add(this.hold);this.flashTex=flashTex;this.gun=null;this.key='';
  // trooper-kit sleeve + glove (Blender, AO baked) instead of plain cylinders; a cuff band and a watch on the left wrist
  const sm=new THREE.MeshStandardMaterial({color:0x4e5442,roughness:.92,vertexColors:true}),gm=new THREE.MeshStandardMaterial({color:0x2e2a26,roughness:.8,vertexColors:true});
  const arm=side=>{const g=new THREE.Group();const sl=TR.limb('sleeve',.36,.05).clone();sl.rotateZ(Math.PI);sl.translate(0,.04,0);g.add(new THREE.Mesh(sl,sm));
   const cuff=new THREE.Mesh(new THREE.CylinderGeometry(.043,.045,.05,12),gm);cuff.position.y=.05;g.add(cuff);
   const hand=new THREE.Mesh(TR.glove(side),gm);hand.scale.setScalar(.13);hand.position.y=.075;hand.rotation.y=side>0?Math.PI/2:-Math.PI/2;g.add(hand);
   if(side>0){const w=new THREE.Mesh(new THREE.CylinderGeometry(.047,.047,.022,12),M.black);w.position.y=.1;g.add(w);}return g;};
  this.armR=arm(-1);this.armL=arm(1);this.root.add(this.armR,this.armL);
  this.s={ads:0,sprint:0,kick:0,kickX:0,swayX:0,swayY:0,bob:0,reload:0,pump:0,low:0,equip:1,t:0,flashT:0};this._v=new V();this._w=new V();
  // armour plate held during plating
  this.plate=box(.22,.28,.03,new THREE.MeshStandardMaterial({color:0x3a4048,roughness:.5,metalness:.4}),0,0,0,this.root);this.plate.visible=false;}
 set(it){const key=it?it.w+'|'+it.r+'|'+Object.values(it.mods||{}).map(m=>m?m.id:'').join(','):'';if(key===this.key)return;this.key=key;if(this.gun){this.hold.remove(this.gun.g);}this.gun=null;if(!it)return;
  this.gun=gunModel(it.w,it.mods||{},this.flashTex,it.r);this.hold.add(this.gun.g);this.wid=it.w;this.s.equip=1;}
 fire(k){this.s.kick=Math.min(1.6,this.s.kick+k);this.s.kickX=(Math.random()-.5)*k;if(this.gun&&this.gun.P.flash){const f=this.gun.P.flash;f.visible=true;f.rotation.z=Math.random()*6;f.scale.setScalar(.8+Math.random()*.5);this.s.flashT=.045;}if(this.wid==='stk')this.s.pump=1;}
 // st: {dt, ads, adsSpeed, sprint, speed, mdx, mdy, reload(0..1 or -1), low(0..1), eyeZ, onGround, plate}
 update(st){const s=this.s,dt=st.dt;s.t+=dt;const k=n=>1-Math.exp(-dt*n);
  s.ads+=(st.ads-s.ads)*k(st.adsSpeed||14);s.sprint+=((st.sprint?1:0)-s.sprint)*k(8);s.low+=(st.low-s.low)*k(8);s.equip=Math.max(0,s.equip-dt*3.2);
  s.swayX+=(-st.mdx*.0009-s.swayX)*k(9);s.swayY+=(-st.mdy*.0009-s.swayY)*k(9);s.swayX=Math.max(-.06,Math.min(.06,s.swayX));s.swayY=Math.max(-.06,Math.min(.06,s.swayY));
  s.kick*=Math.exp(-dt*14);s.kickX*=Math.exp(-dt*10);s.pump=Math.max(0,s.pump-dt*2.4);if(s.flashT>0){s.flashT-=dt;if(s.flashT<=0&&this.gun&&this.gun.P.flash)this.gun.P.flash.visible=false;}
  if(st.speed>.3&&st.onGround)s.bob+=dt*st.speed*(st.sprint?1.6:2.1);const bobA=Math.min(1,st.speed/4)*(1-s.ads*.85);
  if(!this.gun){this.root.visible=false;return;}this.root.visible=true;const P=this.gun.P,a=s.ads;
  const eyeZ=st.eyeZ||.36;const hipX=.13,hipY=-.065-P.sight.y,hipZ=-.4;const adsX=0,adsY=-P.sight.y,adsZ=-eyeZ;
  let x=hipX+(adsX-hipX)*a,y=hipY+(adsY-hipY)*a,z=hipZ+(adsZ-hipZ)*a;
  x+=Math.sin(s.bob)*.012*bobA+s.swayX*(1-a*.7);y+=-Math.abs(Math.cos(s.bob))*.012*bobA+s.swayY*(1-a*.7)-(1-a)*.004*Math.sin(s.t*1.6);z+=s.kick*.045*(1-a*.4);
  let rx=s.kick*.09*(1-a*.5)+s.swayY*1.2,ry=s.swayX*1.5+s.kickX*.04,rz=s.kickX*.05;
  x+=s.sprint*.04;y-=s.sprint*.06;rx-=s.sprint*.35;ry+=s.sprint*.6;rz+=s.sprint*.25;
  const lw=Math.max(s.low,s.equip);y-=lw*.35;rx-=lw*.6;
  const r=st.reload;if(r>=0){const e=Math.sin(Math.min(1,r)*Math.PI);rz+=e*.5;rx+=e*.18;y-=e*.03;x-=e*.02;
   if(P.mag&&this.wid!=='stk'){const base=P.mag.userData.base||(P.mag.userData.base=P.mag.position.clone());const d=r<.45?Math.min(1,r/.2)*-.3:r<.75?-.3+(r-.45)/.3*.3:0;P.mag.position.copy(base);P.mag.position.y+=d;P.mag.visible=!(r>.25&&r<.5);}}
  else if(P.mag&&P.mag.userData.base){P.mag.position.copy(P.mag.userData.base);P.mag.visible=true;}
  if(P.pump){const pd=s.pump>0?Math.sin(s.pump*Math.PI)*.08:r>=0?Math.max(0,Math.sin(r*Math.PI*2))*.03:0;P.pump.position.z=-.34+pd;}
  if(P.slide){P.slide.position.z=-.04+Math.min(.03,s.kick*.04);}
  this.hold.position.set(x,y,z);this.hold.rotation.set(rx,ry,rz);
  this.hold.updateMatrix();const m=this.hold.matrix;
  const place=(armG,hand,elb)=>{const hp=this._v.copy(hand).applyMatrix4(m);armG.position.copy(hp);const dir=this._w.copy(elb).normalize();armG.quaternion.setFromUnitVectors(new V(0,1,0),dir);};
  const hl=(r>=0&&this.wid!=='stk'&&r>.15&&r<.8)?new V(P.hands[1].x,P.hands[1].y-.12,P.hands[1].z+.15):P.hands[1];
  place(this.armR,P.hands[0],new V(.45,-.55,.7));
  if(st.plate>0){const e=Math.sin(Math.min(1,st.plate)*Math.PI);this.plate.visible=true;this.plate.position.set(-.08,-.2+e*.12,-.32);this.plate.rotation.set(-.6+e*.3,.3,0);this.armL.position.set(-.08,-.27+e*.12,-.3);this.armL.quaternion.setFromUnitVectors(new V(0,1,0),new V(-.5,-.5,.6).normalize());}
  else{this.plate.visible=false;place(this.armL,hl,new V(-.5,-.5,.6));}}
}
