// IRONCLAD — hulls, guns and shells; detailed procedural tank models (instanced track links running over sprung road wheels,
// sprockets and idlers; welded, cast and wedge turrets with mantlets, cupolas, hatches, stowage, smoke dischargers and
// decals) and the simulation: driving, turret traverse, ballistic elevation, reload and shell types, module damage.
import * as THREE from '../vendor/three.module.min.js';
import {V3,cl,lerp,angDiff,wrapA,merge,M} from './util.js';
import {camoTex,PAINTS,decalTex,grilleTex,rustTex} from './tex.js';
import {obbPush,B} from './maps.js';

// arm = hull armour [front, side, rear, top] in mm; tarm scales the turret's own armour for the hull class
export const HULLS=[
 {id:'kestrel',n:'KESTREL',cls:'LIGHT HULL',hp:150,speed:18.5,acc:22,turn:2.0,arm:[45,30,20,15],tarm:.65,L:5.2,W:3.0,H:.82,r:.4,wheels:5,mass:1,mod:.8,cost:1200,d:'Fast scout. Thin plates: flank, spot and hit sides.'},
 {id:'bulwark',n:'BULWARK',cls:'MEDIUM HULL',hp:230,speed:13.5,acc:14,turn:1.45,arm:[95,55,40,20],tarm:1,L:6.1,W:3.3,H:1.0,r:.46,wheels:6,mass:1.6,mod:1,cost:0,d:'Balanced all-rounder. Angle the glacis and it bounces.'},
 {id:'behemoth',n:'BEHEMOTH',cls:'HEAVY HULL',hp:340,speed:9.6,acc:8.5,turn:.98,arm:[165,90,60,30],tarm:1.35,L:7.1,W:3.7,H:1.2,r:.52,wheels:7,mass:2.6,mod:1.3,cost:2500,d:'Rolling fortress with skirts. Front plate shrugs off most guns.'}];
export const TURRETS=[
 {id:'talon',n:'TALON 40',cls:'AUTOCANNON',mag:5,rof:.22,reload:3.2,trav:1.9,disp:.010,bloom:.007,aim:1.0,arm:[70,40,30,18],cost:0,
  shells:{ap:{pen:78,dmg:24,speed:175,n:60},he:{pen:18,dmg:34,speed:160,splash:2.4,n:30},smoke:{speed:120,n:4}},d:'Five-round bursts. Shreds light armour and flanks.'},
 {id:'maul',n:'MAUL 122',cls:'HEAVY GUN',mag:1,rof:0,reload:4.4,trav:.95,disp:.008,bloom:.022,aim:1.6,arm:[130,75,50,25],cost:1800,
  shells:{ap:{pen:150,dmg:96,speed:125,n:26},he:{pen:48,dmg:150,speed:110,splash:6,n:16},smoke:{speed:105,n:4}},d:'Big shell, slow loader. HE rounds blow craters and walls.'},
 {id:'lance',n:'LANCE 90',cls:'HIGH-VELOCITY GUN',mag:1,rof:0,reload:3.5,trav:1.25,disp:.0035,bloom:.014,aim:1.9,arm:[115,65,45,22],cost:3000,
  shells:{ap:{pen:215,dmg:82,speed:250,n:30},he:{pen:32,dmg:110,speed:190,splash:4,n:12},smoke:{speed:150,n:4}},d:'Flat, fast and precise. Punches through heavy front plates.'}];
export const SHELLS=[{k:'ap',n:'AP',full:'ARMOUR-PIERCING'},{k:'he',n:'HE',full:'HIGH-EXPLOSIVE'},{k:'smoke',n:'SMK',full:'SMOKE'}];
export const MODS=[{k:'trackL',n:'LEFT TRACK',s:'TRK L',hp:70,fix:7},{k:'trackR',n:'RIGHT TRACK',s:'TRK R',hp:70,fix:7},{k:'engine',n:'ENGINE',s:'ENGINE',hp:80,fix:9},
 {k:'turret',n:'TURRET RING',s:'TURRET',hp:70,fix:8},{k:'gun',n:'GUN',s:'GUN',hp:60,fix:8},{k:'ammo',n:'AMMO RACK',s:'AMMO',hp:60,fix:10},{k:'fuel',n:'FUEL TANK',s:'FUEL',hp:60,fix:8}];
export const MAXLV=4;
export const UPCOST=lv=>350+lv*300;
export function hullStats(h,lv=0){return{...h,hp:Math.round(h.hp*(1+.08*lv)),speed:h.speed*(1+.03*lv),turn:h.turn*(1+.03*lv),arm:h.arm.map(a=>Math.round(a*(1+.04*lv)))};}
export function turretStats(t,lv=0){const sh={};for(const k in t.shells){const s=t.shells[k];sh[k]={...s,dmg:s.dmg?s.dmg*(1+.06*lv):0,pen:s.pen?s.pen*(1+.04*lv):0};}return{...t,shells:sh,reload:t.reload*(1-.05*lv),trav:t.trav*(1+.06*lv)};}
export const TEAMC=[{n:'BLUE',css:'#3d8bff',c:new THREE.Color(.25,.55,1.6)},{n:'RED',css:'#ff3b30',c:new THREE.Color(1.7,.25,.18)}];
export const G=15.5; // shell gravity

/* ---------------- shared materials ---------------- */
const MAT={};
function mats(){if(MAT.dark)return MAT;const S=(c,r,m,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m,...o});
 MAT.dark=S(0x2a2a28,.55,.6);MAT.steel=S(0x4c4d4b,.38,.8);MAT.link=S(0x3b3935,.62,.78);MAT.rubber=S(0x1a1a19,.9,.05);
 MAT.lamp=S(0xffffff,.2,0,{emissive:0xfff0cc,emissiveIntensity:2.2});MAT.wreck=S(0x1c1916,1,.25);MAT.glass=S(0x0c1a24,.08,.9,{envMapIntensity:1.6});
 MAT.wheel=S(0xffffff,.62,.35,{vertexColors:true});MAT.rust=new THREE.MeshStandardMaterial({map:rustTex(),roughness:.95,metalness:.3});MAT.grille=new THREE.MeshStandardMaterial({map:grilleTex(),roughness:.8,metalness:.5});
 MAT.skin=S(0xc89a78,.7,0);MAT.cloth=S(0x3a4230,.95,0);MAT.wreckGlow=S(0x1a1410,1,.2,{emissive:0xff5010,emissiveIntensity:0});return MAT;}
export function wreckMat(){return mats().wreck;}
const paintCache={};
function paintMat(pid,vc){const k=pid+(vc?'v':'');return paintCache[k]||(paintCache[k]=new THREE.MeshStandardMaterial({map:camoTex(pid),roughness:.66,metalness:.3,envMapIntensity:.8,vertexColors:!!vc}));}
const teamMats=[];function teamMat(team){return teamMats[team]||(teamMats[team]=new THREE.MeshStandardMaterial({color:0x111111,emissive:TEAMC[team].c,emissiveIntensity:1,roughness:.4}));}

/* ---------------- geometry helpers ---------------- */
function extrudeSide(pts,depth,bevel=.05){const sh=new THREE.Shape();sh.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)sh.lineTo(pts[i][0],pts[i][1]);
 const g=new THREE.ExtrudeGeometry(sh,{depth:depth-bevel*2,bevelEnabled:bevel>0,bevelThickness:bevel,bevelSize:bevel,bevelSegments:1});g.translate(0,0,-(depth-bevel*2)/2);g.rotateY(-Math.PI/2);scaleUV(g,.22);return g;}
function extrudeTop(pts,h,bevel=.06){const sh=new THREE.Shape();sh.moveTo(pts[0][0],-pts[0][1]);for(let i=1;i<pts.length;i++)sh.lineTo(pts[i][0],-pts[i][1]);
 const g=new THREE.ExtrudeGeometry(sh,{depth:h-bevel*2,bevelEnabled:bevel>0,bevelThickness:bevel,bevelSize:bevel,bevelSegments:2});g.translate(0,0,bevel);g.rotateX(-Math.PI/2);scaleUV(g,.22);return g;}
// pull the upper part of a geometry inwards (sloped turret walls)
function taper(g,k,h){const p=g.attributes.position;for(let i=0;i<p.count;i++){const f=1-(1-k)*cl(p.getY(i)/h,0,1);p.setX(i,p.getX(i)*f);p.setZ(i,p.getZ(i)*(1-(1-f)*.6));}g.computeVertexNormals();return g;}
function scaleUV(g,k){const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*k,uv.getY(i)*k);}
const sym=a=>[...a,...a.slice().reverse().map(([x,z])=>[-x,z])];
const cyl=(r1,r2,h,seg=12)=>new THREE.CylinderGeometry(r1,r2,h,seg);
const box=(w,h,d)=>new THREE.BoxGeometry(w,h,d);
const RX=Math.PI/2;
function mk(g,mat,x=0,y=0,z=0,rx=0,ry=0,rz=0){const o=new THREE.Mesh(g,mat);o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.castShadow=true;return o;}

/* ---------------- running gear geometry (cached per hull + paint) ---------------- */
const GEO={};
function wheelGeo(rw,tw,paintHex){const k='w'+rw+tw+paintHex;if(GEO[k])return GEO[k];const P=new THREE.Color(paintHex),RB=new THREE.Color(.05,.05,.05),DK=new THREE.Color(.09,.09,.085),ST=new THREE.Color(.3,.3,.28);
 const gap=.07,ww=(tw*.86-gap)/2,parts=[];
 const oc=(r1,r2,h,seg)=>new THREE.CylinderGeometry(r1,r2,h,seg,1,true);
 for(const s of[-1,1]){const xc=s*(gap/2+ww/2),xo=s*(gap/2+ww);parts.push([oc(rw,rw,ww,16),M(xc,0,0,0,0,RX),RB],[oc(rw*.97,rw*.97,ww*.25+.004,16),M(xc+s*ww*.45,0,0,0,0,RX),RB]);
  parts.push([cyl(rw*.8,rw*.8,.03,16),M(xo+s*.01,0,0,0,0,RX),P],[cyl(rw*.62,rw*.66,.03,14),M(xo+s*.022,0,0,0,0,RX),DK]);
  for(let i=0;i<6;i++){const a=i/6*Math.PI*2;parts.push([cyl(rw*.11,rw*.11,.02,6),M(xo+s*.036,Math.cos(a)*rw*.44,Math.sin(a)*rw*.44,0,0,RX),P.clone().multiplyScalar(.7)]);}
  parts.push([cyl(rw*.26,rw*.3,.07,10),M(xo+s*.05,0,0,0,0,RX),P]);}
 parts.push([cyl(rw*.2,rw*.2,gap+.02,10),M(0,0,0,0,0,RX),DK]);return GEO[k]=merge(parts);}
function sprocketGeo(rs,tw,paintHex){const k='s'+rs+tw+paintHex;if(GEO[k])return GEO[k];const P=new THREE.Color(paintHex),DK=new THREE.Color(.1,.1,.095),ST=new THREE.Color(.28,.28,.26);const parts=[];
 for(const s of[-1,1]){const x=s*tw*.3;parts.push([cyl(rs*.82,rs*.82,.06,24),M(x,0,0,0,0,RX),DK]);for(let i=0;i<13;i++){const a=i/13*Math.PI*2;parts.push([box(.06,.1,.1),M(x,Math.cos(a)*rs*.86,Math.sin(a)*rs*.86,a,0,0),ST]);}}
 parts.push([cyl(rs*.45,rs*.5,tw*.7,14),M(0,0,0,0,0,RX),P],[cyl(rs*.22,rs*.22,tw*.8,10),M(0,0,0,0,0,RX),DK]);return GEO[k]=merge(parts);}
function linkGeo(tw,pitch,thk){const k='l'+tw+pitch;if(GEO[k])return GEO[k];const parts=[[box(tw,thk*.7,pitch*.9)],[box(tw*.94,.035,.055),M(0,-thk*.35-.016,0)],[box(tw*.94,.03,.04),M(0,-thk*.35-.014,pitch*.3)],
 [box(.05,.085,pitch*.46),M(0,thk*.35+.04,0)],[cyl(.024,.024,tw*1.04,6),M(0,0,pitch*.45,0,0,RX)]];return GEO[k]=merge(parts);}

/* ---------------- turret designs ---------------- */
// returns parts lists in turret space plus gun mount, cupola, decal and hit-box data
function turretDesign(tid){const tp=[],tdk=[],tgl=[];let D;
 const smokeRack=(x,z,y,ry)=>{for(let i=0;i<3;i++)tdk.push([cyl(.06,.06,.32,8),M(x,y+i*.02,z+i*.12,-.5,ry,0)]);tdk.push([box(.12,.08,.42),M(x,y-.07,z+.12,0,ry,0)]);};
 if(tid==='talon'){const h=.64;tp.push([taper(extrudeTop(sym([[.5,1.05],[.95,.35],[.95,-.85],[.6,-1.25]]),h,.06),.8,h)]);
  tp.push([box(.32,.3,.66),M(.84,.3,-.2)],[box(1.5,.1,.5),M(0,.06,-1.2)]);smokeRack(.78,.55,.42,.3);smokeRack(-.78,.55,.42,-.3);
  tdk.push([box(.34,.22,.3),M(-.42,h+.11,.42)]);tgl.push([box(.3,.12,.02),M(-.42,h+.14,.58)]);
  for(let i=0;i<5;i++)tdk.push([box(.04,.36,.04),M(-.7+i*.35,.3,-1.47)],[box(1.45,.03,.03),M(0,.46,-1.47)]);
  D={h,gun:[0,.33,.95],len:2.75,cup:[.38,h,-.35],decal:[.9,.3,-.15,.25],tb:{hx:.95,hz:1.15,h:.64,cz:-.1},
   barrel(b,m,paint){b.add(mk(cyl(.085,.095,2.3,12),m.steel,0,0,1.4,RX));b.add(mk(cyl(.13,.13,.62,12),paint,0,0,.4,RX));for(let i=0;i<6;i++)b.add(mk(cyl(.1,.1,.05,10),m.dark,0,0,.95+i*.24,RX));b.add(mk(cyl(.11,.09,.32,10),m.dark,0,0,2.6,RX));b.add(mk(cyl(.03,.03,.5,6),m.dark,.24,.02,.5,RX));},
   mantlet:[box(.74,.48,.44),M(0,0,.1)]};}
 else if(tid==='maul'){const dome=new THREE.SphereGeometry(1,24,12,0,Math.PI*2,0,Math.PI/2);dome.scale(1.36,.98,1.72);dome.translate(0,.08,-.25);tp.push([dome],[cyl(1.34,1.4,.14,24),M(0,.07,-.25,0,0,0,1,1,1.25)]);
  tp.push([box(1.7,.55,.9),M(0,.42,-1.85)],[box(1.82,.08,.98),M(0,.72,-1.85)]);smokeRack(1.05,.6,.62,.5);smokeRack(-1.05,.6,.62,-.5);
  tdk.push([cyl(.36,.38,.24,14),M(-.52,1.02,-.55)],[cyl(.3,.3,.18,12),M(.55,.98,-.7)]);for(let i=0;i<6;i++){const a=i/6*Math.PI*2;tgl.push([box(.08,.06,.03),M(-.52+Math.cos(a)*.33,1.1,-.55+Math.sin(a)*.33,0,-a+Math.PI/2,0)]);}
  for(const s of[-1,1])for(let i=0;i<3;i++)tdk.push([box(.04,.14,.42),M(s*1.28,.42,-.6+i*.46,0,0,s*.3)]);
  D={h:1.05,gun:[0,.45,1.38],len:4.9,cup:[-.52,1.14,-.55],decal:[1.3,.42,-.5,.45],tb:{hx:1.35,hz:1.7,h:.98,cz:-.25},
   barrel(b,m,paint){b.add(mk(cyl(.135,.175,4.3,16),m.steel,0,0,2.35,RX));b.add(mk(cyl(.23,.23,.72,16),paint,0,0,2.9,RX));b.add(mk(cyl(.2,.23,.1,16),m.dark,0,0,2.52,RX));b.add(mk(cyl(.2,.23,.1,16),m.dark,0,0,3.28,RX));
    b.add(mk(box(.5,.3,.22),m.dark,0,0,4.38));b.add(mk(box(.5,.3,.22),m.dark,0,0,4.72));b.add(mk(cyl(.17,.17,.36,12),m.dark,0,0,4.55,RX));b.add(mk(cyl(.29,.29,.6,16),paint,0,0,.5,RX));},
   mantlet:[cyl(.52,.52,1.3,18),M(0,0,.12,0,0,RX)]};}
 else{const h=.68;tp.push([taper(extrudeTop(sym([[.22,1.6],[1.12,.45],[1.15,-1.05],[.72,-1.62]]),h,.04),.76,h)]);tp.push([taper(extrudeTop(sym([[.36,.55],[.78,.1],[.8,-.95],[.5,-1.25]]),.22,.02),.85,.22),M(0,h,0)]);
  tp.push([box(1.5,.42,.6),M(0,.32,-1.75)]);smokeRack(1.02,.5,.48,.45);smokeRack(-1.02,.5,.48,-.45);
  tdk.push([box(.36,.3,.5),M(.55,h+.18,.4)]);tgl.push([box(.3,.18,.02),M(.55,h+.22,.66)]);tdk.push([cyl(.3,.32,.2,14),M(-.42,h+.3,-.45)]);
  D={h:.9,gun:[0,.38,1.2],len:4.45,cup:[-.42,h+.4,-.45],decal:[1.0,.34,-.4,.32],tb:{hx:1.15,hz:1.4,h:.72,cz:-.1},
   barrel(b,m,paint){b.add(mk(cyl(.085,.11,4.0,14),m.steel,0,0,2.2,RX));for(let i=0;i<3;i++)b.add(mk(cyl(.13,.13,.55,14),paint,0,0,1.0+i*.85,RX));b.add(mk(cyl(.15,.15,.4,14),m.dark,0,0,2.9,RX));
    b.add(mk(box(.34,.2,.36),m.dark,0,0,4.25));b.add(mk(cyl(.2,.24,.55,14),paint,0,0,.45,RX));},
   mantlet:[box(.86,.52,.5),M(0,0,.1)]};}
 return{tp,tdk,tgl,...D};}

/* ---------------- tank model ---------------- */
let DECALN=100;
export function makeTankModel(hid,tid,pid,team){const H=HULLS.find(h=>h.id===hid),m=mats(),paint=paintMat(pid),paintV=paintMat(pid,true),PH=(PAINTS.find(p=>p.id===pid)||PAINTS[0]).c[0];
 const root=new THREE.Group(),body=new THREE.Group();root.add(body);
 const L=H.L,W=H.W,R=H.r+.06,tw=W*.25,tx=W/2-tw/2,thk=.075,rw=H.r*.86,a=L*.47-R,y0=2.05*R,y1=y0+H.H,nw=H.wheels;
 const zw=[];for(let i=0;i<nw;i++)zw.push(lerp(-a*.84,a*.74,i/(nw-1)));
 const zI=a+R*.2,yI=R*1.14,rI=R*.68,zS=-a-R*.06,yS=R*1.2,rS=R*.74,rr=R*.19,yT=Math.max(yI+rI,yS+rS)+thk/2;
 const zr=[-a*.5,0,a*.5];const yr=yT-thk/2-rr;const pitch=hid==='behemoth'?.19:hid==='kestrel'?.15:.17;
 /* hull: upper body over the sponsons, lower hull between the tracks, glacis */
 const gl=H.H*1.25,hp=[];
 hp.push([extrudeSide([[-L/2,y0-.02],[-L/2,y1-.3],[-L/2+.32,y1],[L/2-gl,y1],[L/2,y0+.32],[L/2-.16,y0-.02]],W,.05)]);
 hp.push([extrudeSide([[-L*.44,.42],[-L*.44,y0],[L/2-.12,y0],[L*.4,.42]],W-2*tw-.06,.03)]);
 // fenders, mud guards, side skirts
 for(const s of[-1,1]){hp.push([box(tw+.14,.05,L*.98),M(s*tx,y0+.02,0)],[box(tw+.14,.05,.55),M(s*tx,y0-.1,L*.49+.2,-.45,0,0)],[box(tw+.14,.05,.4),M(s*tx,y0-.06,-L*.49-.14,.35,0,0)]);
  if(hid==='behemoth')for(let i=0;i<4;i++)hp.push([box(.05,.62,L*.235),M(s*(W/2+.04),y0-.27,-L*.36+i*L*.24,0,0,s*.03*(i%2?1:-1))]);
  else hp.push([box(.04,.2,L*.9),M(s*(W/2+.03),y0-.08,0)]);
  // stowage bins and a tool box on the fenders
  hp.push([box(tw*.82,.38,L*.2),M(s*(tx+.02),y0+.22,-L*.18)],[box(tw*.7,.3,L*.12),M(s*(tx+.02),y0+.18,L*.1)]);}
 hp.push([box(W*.62,.1,L*.32),M(0,y1+.05,-L*.3)],[cyl(.3,.32,.1,14),M(W*.24,y1+.05,L/2-gl-.38)],[cyl(.28,.3,.1,14),M(-W*.06,y1+.05,L/2-gl-.5)]);
 for(let i=0;i<3;i++)hp.push([box(.22,.44,.32),M(-W*.3+i*.26,y0+.08,-L/2-.18)]);
 const hg=merge(hp);{const p=hg.attributes.position,c=new Float32Array(p.count*3);for(let i=0;i<p.count;i++){const t=cl((p.getY(i)-.2)/(y0+.5),0,1),k=t*t*(3-2*t);c[i*3]=lerp(.72,1,k);c[i*3+1]=lerp(.64,1,k);c[i*3+2]=lerp(.52,1,k);}hg.setAttribute('color',new THREE.BufferAttribute(c,3));}
 const hullMesh=new THREE.Mesh(hg,paintV);hullMesh.castShadow=hullMesh.receiveShadow=true;body.add(hullMesh);
 // dark hardware: exhausts are rust, the rest steel-dark
 const dk=[],rs=[],lp=[],gls=[];
 for(const s of[-1,1]){rs.push([cyl(.13,.13,.62,10),M(s*W*.26,y1-.12,-L/2+.25,0,0,RX)],[cyl(.07,.07,.3,8),M(s*W*.26,y1-.12,-L/2-.12,RX,0,0)]);
  dk.push([box(.2,.18,.3),M(s*W*.32,y0+.05,L/2+.02)],[box(.12,.2,.18),M(s*W*.32,.55,-L*.44-.08)]);
  dk.push([cyl(.13,.13,.18,10),M(s*W*.36,y0+.5,L/2-.14,RX-.5,0,0)],[box(.32,.03,.03),M(s*W*.36,y0+.66,L/2-.06)]);lp.push([new THREE.CircleGeometry(.1,12),M(s*W*.36,y0+.5+.04,L/2-.14+.08,-.5,0,0)]);
  dk.push([cyl(.025,.025,L*.7,5),M(s*(W/2-.02),y0+.5,-.1,RX,0,0)]);
  dk.push([box(.04,.04,1.1),M(s*(tx+.1),y0+.07,L*.3)],[box(.18,.02,.26),M(s*(tx+.1),y0+.07,L*.3+.62)]);}
 for(let i=0;i<4;i++)dk.push([linkGeo(tw*.9,pitch,thk),M(-W*.15+(i%2)*W*.3,y0+.32+(i>1?.18:0),L/2-.34-(i>1?.24:0),-.95+RX*0,0,0)]);
 dk.push([new THREE.SphereGeometry(.14,10,8),M(-W*.24,y0+.46,L/2-.3)],[cyl(.03,.03,.45,6),M(-W*.24,y0+.5,L/2-.1,RX-.4,0,0)]);
 for(let i=0;i<2;i++)gls.push([box(.16,.08,.04),M(W*.24-.12+i*.24,y1+.1,L/2-gl-.08)]);
 const gr=new THREE.Mesh(new THREE.PlaneGeometry(W*.5,L*.24),m.grille);gr.rotation.x=-RX;gr.position.set(0,y1+.105,-L*.32);gr.receiveShadow=true;body.add(gr);
 const dkMesh=new THREE.Mesh(merge(dk),m.dark);dkMesh.castShadow=true;body.add(dkMesh);const rsMesh=new THREE.Mesh(merge(rs),m.rust);rsMesh.castShadow=true;body.add(rsMesh);
 const lampMesh=new THREE.Mesh(merge(lp),m.lamp);body.add(lampMesh);const glMesh=new THREE.Mesh(merge(gls),m.glass);body.add(glMesh);
 /* running gear: instanced road wheels + rollers + idlers, sprockets, track links */
 const nWheel=2*(nw+3+1),wheels=new THREE.InstancedMesh(wheelGeo(rw,tw,PH),m.wheel,nWheel);wheels.castShadow=false;wheels.frustumCulled=false;root.add(wheels);
 const spro=new THREE.InstancedMesh(sprocketGeo(rS,tw,PH),m.wheel,2);spro.castShadow=false;spro.frustumCulled=false;root.add(spro);
 const run={zw,zI,yI,rI,zS,yS,rS,zr,yr,rr,yT,rw,thk,pitch,nw,tx,pz:new Float32Array(64),py:new Float32Array(64),pc:new Float32Array(64),np:0,len:0,nL:0};
 const sus=[new Float32Array(nw),new Float32Array(nw)];trackPath(run,sus[0]);run.nL=Math.round(run.len/pitch);
 const links=new THREE.InstancedMesh(linkGeo(tw,pitch,thk),m.link,run.nL*2);links.castShadow=true;links.receiveShadow=true;links.frustumCulled=false;root.add(links);
 /* turret */
 const sc={kestrel:.86,bulwark:1,behemoth:1.14}[hid];const D=turretDesign(tid);const tur=new THREE.Group();tur.position.set(0,y1,-L*.04+(tid==='maul'?-.1:0));tur.scale.setScalar(sc);body.add(tur);
 const tMesh=new THREE.Mesh(merge(D.tp),paint);tMesh.castShadow=tMesh.receiveShadow=true;tur.add(tMesh);
 const tdMesh=new THREE.Mesh(merge(D.tdk),m.dark);tdMesh.castShadow=true;tur.add(tdMesh);if(D.tgl.length)tur.add(new THREE.Mesh(merge(D.tgl),m.glass));
 const gun=new THREE.Group(),barrel=new THREE.Group(),muzzle=new THREE.Object3D();gun.position.set(...D.gun);gun.add(barrel);tur.add(gun);
 const mant=new THREE.Mesh(merge([D.mantlet]),paint);mant.castShadow=true;gun.add(mant);D.barrel(barrel,m,paint);muzzle.position.set(0,0,D.len);barrel.add(muzzle);
 // cupola with an open hatch and the commander standing in it; team ring around the cupola
 const tm=teamMat(team);const cup=new THREE.Group();cup.position.set(...D.cup);tur.add(cup);
 cup.add(mk(cyl(.3,.33,.2,16),paint,0,.1,0));cup.add(mk(new THREE.TorusGeometry(.31,.028,6,20),tm,0,.2,0,RX));
 for(let i=0;i<6;i++){const a=i/6*Math.PI*2;cup.add(mk(box(.09,.07,.04),m.glass,Math.cos(a)*.3,.14,Math.sin(a)*.3,0,-a+RX,0));}
 const hatch=new THREE.Group();hatch.position.set(0,.22,-.28);hatch.rotation.x=-1.9;hatch.add(mk(cyl(.27,.27,.05,14),paint,0,0,.28));cup.add(hatch);
 const cmd=new THREE.Group();cmd.position.y=.18;cmd.add(mk(cyl(.17,.2,.42,10),m.cloth,0,.1,0));cmd.add(mk(new THREE.SphereGeometry(.12,10,8),m.skin,0,.42,.02));
 const helm=new THREE.SphereGeometry(.14,10,6,0,Math.PI*2,0,Math.PI/2);cmd.add(mk(helm,m.cloth,0,.45,0));cmd.add(mk(box(.3,.05,.05),m.dark,0,.42,0));cup.add(cmd);
 // decals: tactical number + insignia on both turret sides
 const dm=new THREE.MeshStandardMaterial({map:decalTex(team,DECALN++%900+100),transparent:true,roughness:.7,metalness:.1,polygonOffset:true,polygonOffsetFactor:-2,depthWrite:false});
 const[dx,dy,dz,dt]=D.decal;for(const s of[-1,1]){const p=new THREE.Mesh(new THREE.PlaneGeometry(.92,.46),dm);p.position.set(s*dx,dy,dz);p.quaternion.setFromUnitVectors(new V3(0,0,1),new V3(s*Math.cos(dt),Math.sin(dt),0).normalize());tur.add(p);}
 // antenna with a team pennant
 const ant=new THREE.Group();ant.position.set(.55*(D.cup[0]>0?-1:1),D.h,-.95);ant.add(mk(cyl(.012,.02,2.6,4),m.dark,0,1.3,0));const pen=mk(new THREE.PlaneGeometry(.42,.2),tm,.21,2.45,0);pen.material=tm;ant.add(pen);ant.add(mk(cyl(.05,.06,.12,8),m.dark,0,.06,0));tur.add(ant);
 // gun-mounted MG on the cupola for the heavy
 if(tid==='maul')cup.add(mk(cyl(.025,.025,.7,6),m.dark,.18,.3,.3,RX));
 const all=[];root.traverse(o=>{if(o.isMesh)all.push([o,o.material]);});
 const tb=D.tb;return{root,body,tur,gun,barrel,muzzle,wheels,spro,links,run,sus,cup,cmd,hatch,ant,pen,teamM:tm,all,
  dims:{L,W,R,tw,tx,a,y0,y1,len:D.len,turY:y1,turZ:tur.position.z,sc,gunY:y1+D.gun[1]*sc,gunZ:tur.position.z+D.gun[2]*sc,tlen:D.len*sc,tb:{hx:tb.hx*sc,hz:tb.hz*sc,h:tb.h*sc,cz:tb.cz*sc}}};}

/* ---------------- running gear animation ---------------- */
// closed centre-line of one track in hull space (z,y): bottom run under the sprung wheels, idler, sagging top run, sprocket
function trackPath(r,sus){let n=0;const h=r.thk/2,P=(z,y)=>{r.pz[n]=z;r.py[n]=y;n++;};
 for(let i=0;i<r.nw;i++)P(r.zw[i],r.rw+r.thk+sus[i]-r.rw-h);
 for(let k=0;k<=8;k++){const t=-Math.PI/2+Math.PI*k/8;P(r.zI+Math.cos(t)*(r.rI+h),r.yI+Math.sin(t)*(r.rI+h));}
 const tops=[[r.zr[2],r.yr+r.rr+h],[r.zr[1],r.yr+r.rr+h],[r.zr[0],r.yr+r.rr+h]];let pz=r.zI,py=r.yI+r.rI+h;
 for(const[z,y]of tops){P((pz+z)/2,(py+y)/2-.035);P(z,y);pz=z;py=y;}P((pz+r.zS)/2,(py+r.yS+r.rS+h)/2-.03);
 for(let k=0;k<=8;k++){const t=Math.PI/2+Math.PI*k/8;P(r.zS+Math.cos(t)*(r.rS+h),r.yS+Math.sin(t)*(r.rS+h));}
 r.np=n;let s=0;r.pc[0]=0;for(let i=1;i<=n;i++){const a=i%n,b=i-1;s+=Math.hypot(r.pz[a]-r.pz[b],r.py[a]-r.py[b]);r.pc[i]=s;}r.len=s;}
function placeLinks(md,side,dist){const r=md.run,arr=md.links.instanceMatrix.array,x=(side?-1:1)*r.tx,n=r.np,nL=r.nL,L=r.len,step=L/nL;let seg=0;
 let s0=((-dist)%L+L)%L;// first link parameter
 // links are written in increasing s, wrapping once
 const base=side*nL;for(let i=0;i<nL;i++){let s=s0+i*step;if(s>=L)s-=L;
  if(i===0||s<r.pc[seg]){seg=0;}while(seg<n-1&&r.pc[seg+1]<=s)seg++;const a=seg,b=(seg+1)%n;const dz=r.pz[b]-r.pz[a],dy=r.py[b]-r.py[a],sl=r.pc[seg+1]-r.pc[seg]||1,t=(s-r.pc[seg])/sl;
  const z=r.pz[a]+dz*t,y=r.py[a]+dy*t,il=1/(Math.hypot(dz,dy)||1),c=dz*il,sn=-dy*il,o=(base+i)*16;
  arr[o]=1;arr[o+1]=0;arr[o+2]=0;arr[o+3]=0;arr[o+4]=0;arr[o+5]=c;arr[o+6]=sn;arr[o+7]=0;arr[o+8]=0;arr[o+9]=-sn;arr[o+10]=c;arr[o+11]=0;arr[o+12]=x;arr[o+13]=y;arr[o+14]=z;arr[o+15]=1;}}
function setWheel(arr,i,x,y,z,phi,k,side){const c=Math.cos(phi),s=Math.sin(phi),o=i*16;
 if(side===0){arr[o]=k;arr[o+1]=0;arr[o+2]=0;arr[o+4]=0;arr[o+5]=k*c;arr[o+6]=k*s;arr[o+8]=0;arr[o+9]=-k*s;arr[o+10]=k*c;}
 else{arr[o]=-k;arr[o+1]=0;arr[o+2]=0;arr[o+4]=0;arr[o+5]=k*c;arr[o+6]=k*s;arr[o+8]=0;arr[o+9]=k*s;arr[o+10]=-k*c;}
 arr[o+3]=arr[o+7]=arr[o+11]=0;arr[o+12]=x;arr[o+13]=y;arr[o+14]=z;arr[o+15]=1;}
const _wv=new V3();
function animateRunningGear(t,dt,W,full){const md=t.model,r=md.run,d=t.d;md.root.updateMatrix();const mx=md.root.matrix;
 const warr=md.wheels.instanceMatrix.array,sarr=md.spro.instanceMatrix.array;let wi=0;
 for(let side=0;side<2;side++){const sg=side?-1:1,x=sg*r.tx,sus=md.sus[side],dist=t.trackD[side];
  if(full&&t.alive)for(let i=0;i<r.nw;i++){_wv.set(x,0,r.zw[i]).applyMatrix4(mx);const off=cl(W.terrain.height(_wv.x,_wv.z)-_wv.y,-.15,.2);sus[i]+=(off-sus[i])*Math.min(1,dt*16);}
  const broken=t.alive&&t.mods&&t.mods[side?'trackR':'trackL'].hp<=0;
  for(let i=0;i<r.nw;i++)setWheel(warr,wi++,x,r.rw+r.thk+sus[i],r.zw[i],dist/r.rw,1,side);
  for(let k=0;k<3;k++)setWheel(warr,wi++,x,r.yr,r.zr[k],dist/r.rr,r.rr/r.rw,side);
  setWheel(warr,wi++,x,r.yI,r.zI,dist/r.rI,r.rI/r.rw,side);setWheel(sarr,side,x,r.yS,r.zS,dist/r.rS,1,side);
  if(full){trackPath(r,sus);placeLinks(md,side,dist);
   // a broken track: the links of the top run drop off the wheels and lie flat behind
   if(broken){const arr=md.links.instanceMatrix.array,base=side*r.nL;for(let i=0;i<r.nL;i++){const o=(base+i)*16;if(arr[o+13]>r.yT*.5||arr[o+14]>r.zw[r.nw-1]+.1){arr[o+5]=1;arr[o+6]=0;arr[o+9]=0;arr[o+10]=1;arr[o+13]=r.thk/2+.01;arr[o+14]=r.zS-.3-(i%(r.nL/2|0))*r.pitch*.98;}}}}}
 md.wheels.instanceMatrix.needsUpdate=true;md.spro.instanceMatrix.needsUpdate=true;if(full)md.links.instanceMatrix.needsUpdate=true;}

/* ---------------- tank entity ---------------- */
let NID=0;
const _f=new V3(),_v=new V3(),_a=new V3(),_e=new THREE.Euler(0,0,0,'YXZ');
export class Tank{
 constructor(team,name,lo,human=false){this.id=NID++;this.team=team;this.name=name;this.human=human;this.lo={...lo};this.p=new V3();this.vel=new V3();this.slip=new V3();this.yaw=0;this.v=0;this.w=0;
  this.tRel=0;this.gun=0;this.pitch=0;this.roll=0;this.alive=false;this.ctrl={thr:0,steer:0,aim:new V3(),fire:false};this.stats={k:0,d:0,dmg:0,caps:0,cp:0,ret:0,shots:0,hits:0,pens:0,score:0,mods:0,blocked:0};
  this.respawnT=0;this.lastFire=-9;this.hitT=-9;this.lastHitBy=null;this.prot=0;this.trackD=[0,0];this.kits=1;this.fire=0;this.frame=0;
  this.setLoadout(lo);}
 setLoadout(lo){this.lo={...lo};this.H=hullStats(HULLS.find(h=>h.id===lo.hull),lo.hl||0);this.T=turretStats(TURRETS.find(t=>t.id===lo.turret),lo.tl||0);this.max=this.H.hp;this.hp=this.max;
  if(this.model){this.model.root.parent&&this.model.root.parent.remove(this.model.root);}this.model=makeTankModel(lo.hull,lo.turret,lo.paint||'olive',this.team);this.d=this.model.dims;this.hx=this.d.W/2;this.hz=this.d.L/2;
  this.vis={susp:0,suspV:0,roll:0,rec:0,antX:0,antZ:0,antVX:0,antVZ:0,gunVis:0,lv:0};this.resetCombat();}
 resetCombat(){const S=this.T.shells;this.ammo={ap:S.ap.n,he:S.he.n,smoke:S.smoke.n};this.shell='ap';this.loaded='ap';this.mag=this.T.mag;this.reload=0;this.disp=this.T.disp*3;this.kits=1;this.fire=0;
  this.mods={};for(const m of MODS)this.mods[m.k]={hp:m.hp*this.H.mod,max:m.hp*this.H.mod,fixT:0};}
 armour(part,face){const i=face==='front'?0:face==='side'?1:face==='rear'?2:3;return part==='turret'?this.T.arm[i]*this.H.tarm:this.H.arm[i];}
 modState(k){const m=this.mods[k];return m.hp<=0?2:m.hp<m.max*.5?1:0;}
 get immobile(){return this.mods.trackL.hp<=0||this.mods.trackR.hp<=0;}
 hurtModule(k,amt){const m=this.mods[k];if(!m)return 0;const was=this.modState(k);m.hp=Math.max(0,m.hp-amt);if(m.hp<=0&&was<2){m.fixT=MODS.find(x=>x.k===k).fix;return 2;}return this.modState(k)>was?1:0;}
 repairAll(){for(const k in this.mods){this.mods[k].hp=this.mods[k].max;this.mods[k].fixT=0;}this.fire=0;}
 spawn(x,z,yaw,W){this.p.set(x,W.terrain.height(x,z),z);this.yaw=yaw;this.v=0;this.w=0;this.slip.set(0,0,0);this.vel.set(0,0,0);this.tRel=0;this.gun=0;this.hp=this.max;this.alive=true;this.resetCombat();
  this.prot=2.5;this.lastHitBy=null;this.ctrl.aim.set(x+Math.sin(yaw)*50,this.p.y+2,z+Math.cos(yaw)*50);
  for(const[o,mt]of this.model.all)o.material=mt;this.model.tur.position.set(0,this.d.turY,this.d.turZ);this.model.tur.rotation.set(0,0,0);this.model.gun.rotation.set(0,0,0);this.model.root.visible=true;this.model.cmd.visible=true;this.model.hatch.rotation.x=-1.9;this.settle(W,true);
  for(const s of this.model.sus)s.fill(0);}
 fwd(o=new V3()){return o.set(Math.sin(this.yaw),0,Math.cos(this.yaw));}
 get turretYaw(){return wrapA(this.yaw+this.tRel);}
 get gunPitch(){return this.gun+this.pitch*Math.cos(this.tRel)+this.roll*Math.sin(this.tRel);}
 gunDir(o=new V3()){const y=this.turretYaw,p=this.gunPitch;return o.set(Math.sin(y)*Math.cos(p),Math.sin(p),Math.cos(y)*Math.cos(p));}
 muzzle(o=new V3()){const c=Math.cos(this.yaw),s=Math.sin(this.yaw),z=this.d.gunZ;o.set(this.p.x+s*z,this.p.y+this.d.gunY,this.p.z+c*z);return o.addScaledVector(this.gunDir(_a),this.d.tlen);}
 pivot(o=new V3()){const z=this.d.gunZ;return o.set(this.p.x+Math.sin(this.yaw)*z,this.p.y+this.d.gunY,this.p.z+Math.cos(this.yaw)*z);}
 settle(W,snap){const T=W.terrain,f=this.fwd(_f),lx=f.z,lz=-f.x,hl=this.d.L*.42,hw=this.d.W*.42;
  const hF=T.height(this.p.x+f.x*hl,this.p.z+f.z*hl),hB=T.height(this.p.x-f.x*hl,this.p.z-f.z*hl),hL=T.height(this.p.x+lx*hw,this.p.z+lz*hw),hR=T.height(this.p.x-lx*hw,this.p.z-lz*hw),hc=T.height(this.p.x,this.p.z);
  const tp=Math.atan2(hF-hB,2*hl),tr=Math.atan2(hL-hR,2*hw),ty=Math.max(hc,(hF+hB+hL+hR)/4);
  if(snap){this.pitch=tp;this.roll=tr;this.p.y=ty;}else{const k=.25;this.pitch+=(tp-this.pitch)*k;this.roll+=(tr-this.roll)*k;this.p.y=Math.max(ty,this.p.y+(ty-this.p.y)*.5);}}
 // shell selection: switching dumps the loaded round and starts a reload
 select(k,game){if(!this.ammo[k]||k===this.shell)return false;this.shell=k;if(this.reload<=0||this.loaded!==k){this.reload=Math.max(this.reload,this.T.reload*.6*this.reloadMul());this.mag=this.T.mag;this.loaded=k;}if(game&&game.onSelect)game.onSelect(this,k);return true;}
 reloadMul(){const a=this.modState('ammo');return a===2?1.8:a===1?1.3:1;}
 /* physics step */
 step(dt,W,tanks,game){if(!this.alive)return;const H=this.H,Tt=this.T,c=this.ctrl;this.frame++;
  if(game.time-this.hitT>10&&this.hp<this.max&&!this.fire)this.hp=Math.min(this.max,this.hp+this.max*.012*dt);if(this.prot>0)this.prot-=dt;
  // module auto-repair and fire
  for(const k in this.mods){const m=this.mods[k];if(m.hp<=0&&m.fixT>0){m.fixT-=dt;if(m.fixT<=0){m.hp=m.max*.5;if(game.onFixed)game.onFixed(this,k);}}}
  if(this.fire>0){this.fire-=dt;if(game.burn)game.burn(this,this.max*.022*dt);if(!this.alive)return;}
  const ice=W.ice&&Math.hypot(this.p.x-W.ice.x,this.p.z-W.ice.z)<W.ice.r,wet=W.waterY!=null&&this.p.y<W.waterY-.15;
  const eng=this.modState('engine'),imm=this.immobile;
  let vmax=H.speed*(eng===2?.3:eng===1?.72:1)*(imm?0:1)*(wet?.62:1);
  const thr=c.thr;let tgt=thr>0?thr*vmax:thr*vmax*.55;const f=this.fwd(_f);
  const grade=(W.terrain.height(this.p.x+f.x*1.5,this.p.z+f.z*1.5)-W.terrain.height(this.p.x-f.x*1.5,this.p.z-f.z*1.5))/3;
  let acc=H.acc*(ice?.35:1)*(eng===2?.4:1);if(tgt===0||Math.sign(tgt)!==Math.sign(this.v))acc*=1.6;if(imm)acc=H.acc*3;
  this.v+=cl(tgt-this.v,-acc*dt,acc*dt);if(!imm)this.v-=grade*9.8*dt*.55;if(Math.abs(this.v)>vmax*1.15+.1)this.v*=.97;
  const tr=imm?0:H.turn*(eng===2?.5:1)*(1-.22*Math.min(1,Math.abs(this.v)/H.speed));const tw=c.steer*tr*(this.human&&this.v<-.5?-1:1);this.w+=cl(tw-this.w,-dt*(ice?3:7),dt*(ice?3:7));
  const oy=this.yaw;this.yaw=wrapA(this.yaw+this.w*dt);
  this.slip.multiplyScalar(Math.exp(-dt*(ice?.8:9)));if(ice){const ofx=Math.sin(oy),ofz=Math.cos(oy);this.slip.x+=(ofx-Math.sin(this.yaw))*this.v*.9;this.slip.z+=(ofz-Math.cos(this.yaw))*this.v*.9;}
  this.fwd(f);this.vel.set(f.x*this.v+this.slip.x,0,f.z*this.v+this.slip.z);
  this.p.x+=this.vel.x*dt;this.p.z+=this.vel.z*dt;
  const c0=Math.cos(this.yaw),s0=Math.sin(this.yaw);
  for(const o of W.obs){if(!o.alive)continue;const dx=o.x-this.p.x,dz=o.z-this.p.z;if(dx*dx+dz*dz>(o.r+this.hz+1)**2)continue;if(o.y0>this.p.y+2.2||o.y0+o.h<this.p.y+.3)continue;
   const pu=obbPush(this.p.x,this.p.z,this.hx,this.hz,c0,s0,o);if(!pu)continue;
   const sp=Math.abs(this.v)+this.slip.length(),ram=o.ram/Math.pow(H.mass,.8);
   if(o.kind!=='bound'&&sp>ram){game.knock(o,this,_v.set(f.x*Math.sign(this.v),0,f.z*Math.sign(this.v)));this.v*=o.kind==='wall'?.6:o.kind==='house'?.5:.9;continue;}
   this.p.x+=pu.x*pu.d;this.p.z+=pu.z*pu.d;const into=f.x*pu.x+f.z*pu.z;if(into*this.v<0)this.v*=1-Math.min(.9,Math.abs(into)*.9)*Math.min(1,dt*20);this.slip.multiplyScalar(.5);
   if(sp>6&&game.bump)game.bump(this,sp,o);}
  for(const t of tanks){if(t===this||!t.alive)continue;const dx=t.p.x-this.p.x,dz=t.p.z-this.p.z;if(dx*dx+dz*dz>(this.hz+t.hz+1)**2)continue;
   const bx={x:t.p.x,z:t.p.z,hx:t.hx,hz:t.hz,c:Math.cos(t.yaw),s:Math.sin(t.yaw)};const pu=obbPush(this.p.x,this.p.z,this.hx,this.hz,c0,s0,bx);if(!pu)continue;
   const mA=H.mass,mB=t.H.mass,kA=mB/(mA+mB);this.p.x+=pu.x*pu.d*kA;this.p.z+=pu.z*pu.d*kA;t.p.x-=pu.x*pu.d*(1-kA);t.p.z-=pu.z*pu.d*(1-kA);
   const rel=(this.vel.x-t.vel.x)*-pu.x+(this.vel.z-t.vel.z)*-pu.z;if(rel>7&&game.ram)game.ram(this,t,rel);const into=f.x*pu.x+f.z*pu.z;if(into*this.v<0)this.v*=.85;}
  this.p.x=cl(this.p.x,-B-2,B+2);this.p.z=cl(this.p.z,-B-2,B+2);
  this.settle(W,false);
  // turret traverse & gun elevation
  const piv=this.pivot(_a);const want=Math.atan2(c.aim.x-piv.x,c.aim.z-piv.z);const err=angDiff(this.yaw+this.tRel,want);const ts=this.modState('turret');const rate=Tt.trav*(ts===2?.15:ts===1?.6:1);
  const dT=cl(err,-rate*dt,rate*dt);this.tRel=wrapA(this.tRel+dT);this.travV=dT/dt;
  const S=Tt.shells[this.loaded]||Tt.shells.ap,spd=S.speed;const dx=c.aim.x-piv.x,dz=c.aim.z-piv.z,dh=Math.hypot(dx,dz),dy=c.aim.y-piv.y;let el;
  const v2=spd*spd,disc=v2*v2-G*(G*dh*dh+2*dy*v2);el=disc>=0?Math.atan((v2-Math.sqrt(disc))/(G*Math.max(1,dh))):Math.PI/4;
  const hullAlong=this.pitch*Math.cos(this.tRel)+this.roll*Math.sin(this.tRel);const wantRel=cl(el-hullAlong,-.15,.38);this.gun+=cl(wantRel-this.gun,-dt*.9,dt*.9);
  // dispersion
  const gs=this.modState('gun');const mv=Math.min(1,Math.abs(this.v)/H.speed);const tgtD=Tt.disp*(gs===1?1.7:1)*(1+mv*2.6+Math.abs(this.w)*.8+Math.abs(this.travV)*.9);
  if(tgtD>this.disp)this.disp+=(tgtD-this.disp)*Math.min(1,dt*8);else this.disp+=(tgtD-this.disp)*Math.min(1,dt*1.6/Tt.aim/(gs===1?1.5:1));
  // weapon: magazine, reload, out-of-ammo fallback
  if(this.reload>0){this.reload-=dt;if(this.reload<=0){this.reload=0;if(this.mag<=0||this.loaded!==this.shell){this.mag=Tt.mag;this.loaded=this.shell;}if(game.onLoaded)game.onLoaded(this);}}
  if(!this.ammo[this.shell]){const alt=['ap','he','smoke'].find(k=>this.ammo[k]>0);if(alt&&alt!==this.shell)this.select(alt,game);}
  if(c.fire&&this.reload<=0&&this.mag>0&&this.ammo[this.loaded]>0&&gs<2)this.shoot(game);}
 shoot(game){const Tt=this.T;this.mag--;this.ammo[this.loaded]--;const k=this.loaded;if(k==='smoke')this.mag=0;this.reload=this.mag>0?Tt.rof:Tt.reload*this.reloadMul();this.lastFire=game.time;this.prot=0;this.stats.shots++;this.vis.rec=1;
  const S=Tt.shells[k];this.v-=(S.dmg||40)*.004*(this.H.mass<1.5?1.4:.7)*Math.cos(this.tRel);game.fire(this,k);this.disp=Math.min(this.disp+Tt.bloom,.08);
  if(this.ammo[k]<=0){const alt=['ap','he','smoke'].find(x=>this.ammo[x]>0&&x!=='smoke')||(this.ammo.smoke?'smoke':null);if(alt){this.shell=alt;}}}
 // per-frame visuals; far tanks update their tracks less often
 sync(dt,time,W,camPos){const md=this.model,v=this.vis;if(!this.alive&&!this.wreck){md.root.visible=false;return;}md.root.visible=true;
  md.root.position.copy(this.p);_e.set(-this.pitch,this.yaw,this.roll,'YXZ');md.root.quaternion.setFromEuler(_e);
  const far=camPos?this.p.distanceToSquared(camPos):0;const full=!camPos||far<120*120||(this.frame+this.id)%4===0;
  if(this.alive){const lv=this.v,acc=dt>0?(lv-v.lv)/dt:0;v.lv=lv;const lat=this.w*this.v;v.suspV+=(-v.susp*160-v.suspV*11+cl(acc,-30,30)*.9)*dt;v.susp=cl(v.susp+v.suspV*dt,-.12,.12);
   const rr=Math.min(1,dt*6);v.roll+=(cl(-lat*.006,-.05,.05)-v.roll)*rr;const bump=Math.sin(time*18+this.id)*.004*Math.min(1,Math.abs(this.v)/6);
   md.body.rotation.set(-v.susp*.35-v.rec*.04*Math.cos(this.tRel)+bump,0,v.roll+v.rec*.03*Math.sin(this.tRel));md.body.position.y=bump*3;
   const half=this.d.tx;for(let i=0;i<2;i++){const broken=this.mods[i?'trackR':'trackL'].hp<=0;const sp=broken?0:this.v+(i===0?1:-1)*this.w*half;this.trackD[i]+=sp*dt;}
   md.tur.rotation.y=this.tRel;v.gunVis+=(this.gun-v.gunVis)*Math.min(1,dt*20);md.gun.rotation.x=-v.gunVis;v.rec=Math.max(0,v.rec-dt*3.2);md.barrel.position.z=-Math.pow(v.rec,2)*.6;
   v.antVX+=(-v.antX*70-v.antVX*3.5+cl(acc,-30,30)*.25)*dt;v.antVZ+=(-v.antZ*70-v.antVZ*3.5+cl(lat,-40,40)*.12+(this.travV||0)*.6)*dt;v.antX+=v.antVX*dt;v.antZ+=v.antVZ*dt;md.ant.rotation.set(cl(v.antX,-.6,.6),0,cl(v.antZ,-.6,.6));
   md.pen.rotation.y=Math.sin(time*6+this.id)*.4-this.v*.03;
   // commander ducks inside while under fire or reloading a big gun after a hit
   const duck=time-this.hitT<4;md.cmd.position.y+=((duck?-.45:.18)-md.cmd.position.y)*Math.min(1,dt*6);md.hatch.rotation.x+=((duck?-.05:-1.9)-md.hatch.rotation.x)*Math.min(1,dt*5);}
  if(full||this.alive)animateRunningGear(this,dt,W,full&&(this.alive||!this.gearDone));if(!this.alive)this.gearDone=true;}
 kill(){this.alive=false;this.wreck=true;this.gearDone=false;this.fire=0;for(const[o]of this.model.all)o.material=wreckMat();this.model.cmd.visible=false;}
}
export {PAINTS};
