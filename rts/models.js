// SHARDWAR — procedural low-poly models, no model or image files. Every model is a set of pivot parts; each part is merged
// into three geometries: solid (vertex colours), team (white, tinted per instance with the owner's colour) and glow (unlit).
// Units are drawn with InstancedMesh per (type, part, layer) and animated by pose(): legs swing, guns recoil, rotors spin.
// Buildings are one merged mesh set each (they are few) with optional turret/spinner parts.
import * as THREE from '../vendor/three.module.min.js';
import {hasKitUnit,hasKitBld,kitUnit,kitBld} from './kit.js';

const C=new THREE.Color(),M4=new THREE.Matrix4(),Q=new THREE.Quaternion(),E=new THREE.Euler(),Vs=new THREE.Vector3(),Vp=new THREE.Vector3();
const G={box:new THREE.BoxGeometry(1,1,1),sph:new THREE.IcosahedronGeometry(.5,1),sph2:new THREE.IcosahedronGeometry(.5,2),ico:new THREE.IcosahedronGeometry(.5,0),dod:new THREE.DodecahedronGeometry(.5,0),
 cyl:new THREE.CylinderGeometry(.5,.5,1,12),cyl6:new THREE.CylinderGeometry(.5,.5,1,6),cyl8:new THREE.CylinderGeometry(.5,.5,1,8),cone:new THREE.ConeGeometry(.5,1,10),cone4:new THREE.ConeGeometry(.5,1,4),cone6:new THREE.ConeGeometry(.5,1,6),oct:new THREE.OctahedronGeometry(.5,0),
 tor:new THREE.TorusGeometry(.5,.07,6,24),tcyl:new THREE.CylinderGeometry(.36,.5,1,10),tcyl6:new THREE.CylinderGeometry(.3,.5,1,6),hemi:new THREE.SphereGeometry(.5,14,8,0,Math.PI*2,0,Math.PI/2),cap:new THREE.CapsuleGeometry(.5,1,3,8),
 wedge:new THREE.CylinderGeometry(0,.5,1,3),ring:new THREE.TorusGeometry(.5,.035,4,32)};
for(const k in G)G[k]=G[k].index?G[k].toNonIndexed():G[k];
// item: [geo, colour, [x,y,z], [sx,sy,sz], [rx,ry,rz]]; colour 'T' (or 'T.6') = team colour at that brightness
function merge(list){if(!list.length)return null;let n=0;for(const it of list)n+=G[it[0]].attributes.position.count;const P=new Float32Array(n*3),N=new Float32Array(n*3),Cc=new Float32Array(n*3);let o=0;const nm=new THREE.Matrix3();
 for(const[g,col,p=[0,0,0],s=[1,1,1],r=[0,0,0]]of list){const geo=G[g],pa=geo.attributes.position,na=geo.attributes.normal;if(col[0]==='T'){const v=col.length>1?+col.slice(1):1;C.setRGB(v,v,v);}else C.set(col);
  E.set(r[0],r[1],r[2]);Q.setFromEuler(E);M4.compose(Vp.set(p[0],p[1],p[2]),Q,Vs.set(s[0],s[1],s[2]));nm.getNormalMatrix(M4);
  for(let i=0;i<pa.count;i++){Vp.fromBufferAttribute(pa,i).applyMatrix4(M4);P[o*3]=Vp.x;P[o*3+1]=Vp.y;P[o*3+2]=Vp.z;Vp.fromBufferAttribute(na,i).applyMatrix3(nm).normalize();N[o*3]=Vp.x;N[o*3+1]=Vp.y;N[o*3+2]=Vp.z;
   const sh=.84+.16*Math.max(0,Vp.y);Cc[o*3]=C.r*sh;Cc[o*3+1]=C.g*sh;Cc[o*3+2]=C.b*sh;o++;}}
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(P,3));geo.setAttribute('normal',new THREE.BufferAttribute(N,3));geo.setAttribute('color',new THREE.BufferAttribute(Cc,3));geo.computeBoundingSphere();return geo;}
function split(items){const s=[],t=[];for(const it of items)(it[1][0]==='T'?t:s).push(it);return{s:merge(s),t:merge(t)};}
// rim light so units read against the ground from above
function rim(m,k=.45){m.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <dithering_fragment>','#include <dithering_fragment>\n{vec3 vn=normalize(vNormal);float rm=pow(1.-abs(dot(vn,normalize(vViewPosition))),2.4);gl_FragColor.rgb+=vec3(.6,.68,.85)*rm*'+k.toFixed(2)+';}');};m.customProgramCacheKey=()=>'rim'+k;return m;}
export const MAT={body:rim(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.55,metalness:.15})),team:rim(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.4,metalness:.25}),.55),
 glow:new THREE.MeshBasicMaterial({vertexColors:true,toneMapped:false}),bld:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.7,metalness:.1}),bldT:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.45,metalness:.2})};
const L=(a,b,c)=>[a,b,c];
/* ======================= units ======================= */
// leg helper: a leg part hanging from its hip pivot
const leg=(col,len,w,boot)=>[['box',col,[0,-len*.45,0],[w,len*.9,w*1.1]],['box',boot||col,[0,-len+.06,.06],[w*1.15,.14,w*1.6]]];
const SPEC={
 rigger:{scale:1,parts:{
  body:{at:[0,.82,0],s:[['box','#c08a3a',[0,.3,0],[.62,.62,.42]],['box','T',[0,.32,.2],[.5,.28,.06]],['sph2','#e8c8a0',[0,.82,0],[.38,.38,.38]],['hemi','#f0c030',[0,.9,0],[.48,.34,.48]],['box','#f0c030',[0,.9,.18],[.5,.05,.2]],
   ['box','#5a5048',[0,.35,-.3],[.46,.52,.24]],['box','#8a8478',[.4,.25,.2],[.14,.5,.14]],['box','#8a8478',[-.4,.25,.12],[.14,.5,.14]],['cyl','#6a6a70',[.42,.05,.45],[.08,.55,.08],[1.3,0,0]],['cone','#c8c8d0',[.42,.08,.75],[.1,.22,.1],[1.57,0,0]]],
   g:[['box','#ffd860',[0,.82,.19],[.22,.06,.02]]]},
  legL:{at:[-.16,.82,0],s:leg('#4a4a52',.8,.2,'#2a2a2e')},legR:{at:[.16,.82,0],s:leg('#4a4a52',.8,.2,'#2a2a2e')}}},
 trooper:{scale:1,parts:{
  body:{at:[0,.86,0],s:[['box','#5a6a48',[0,.3,0],[.6,.62,.4]],['box','T',[0,.36,.12],[.64,.36,.24]],['box','T.7',[-.36,.55,0],[.2,.16,.34]],['box','T.7',[.36,.55,0],[.2,.16,.34]],['sph2','#d8b090',[0,.82,0],[.34,.36,.34]],
   ['sph2','#4a5a3a',[0,.9,-.02],[.44,.36,.46]],['box','#3a4030',[0,.3,-.28],[.42,.48,.18]],['box','#5a6a48',[.34,.28,.14],[.14,.42,.14]],['box','#5a6a48',[-.3,.3,.2],[.14,.38,.14]]],
   g:[['box','#9af0ff',[0,.84,.18],[.26,.06,.02]]]},
  gun:{at:[.12,1.06,.3],s:[['box','#2a2a30',[0,0,.25],[.1,.14,.8]],['box','#3a3a40',[0,-.1,.05],[.08,.2,.12]],['cyl','#1a1a20',[0,.02,.72],[.05,.3,.05],[1.57,0,0]]],g:[['box','#ffb040',[0,.08,.3],[.02,.02,.3]]]},
  legL:{at:[-.15,.86,0],s:leg('#3e4a34',.84,.2,'#222')},legR:{at:[.15,.86,0],s:leg('#3e4a34',.84,.2,'#222')}}},
 warden:{scale:1.15,parts:{
  body:{at:[0,.9,0],s:[['box','#7a7a86',[0,.34,0],[.82,.74,.54]],['box','T',[0,.4,.2],[.7,.44,.2]],['sph','#8a8a96',[-.48,.68,0],[.4,.34,.42]],['sph','#8a8a96',[.48,.68,0],[.4,.34,.42]],['sph2','#7a7a86',[0,.94,0],[.46,.46,.46]],['box','#2a2a30',[0,.94,.18],[.36,.08,.14]],['cone','T',[0,1.24,-.04],[.12,.3,.3]],
   ['box','#9aa0a8',[-.5,.38,.42],[.12,1.1,.86]],['box','T',[-.57,.38,.42],[.04,.6,.4]],['box','#c0a050',[-.57,.38,.42],[.05,.14,.66]]],g:[['box','#ff9a50',[0,.95,.26],[.3,.04,.02]]]},
  arm:{at:[.46,1.3,.06],s:[['box','#7a7a86',[0,-.25,0],[.2,.5,.2]],['cyl','#4a3a2a',[0,-.48,.3],[.06,.8,.06],[1.2,0,0]],['dod','#b0b0b8',[0,-.3,.68],[.3,.3,.3]]],g:[]},
  legL:{at:[-.2,.9,0],s:leg('#5a5a66',.88,.26,'#333')},legR:{at:[.2,.9,0],s:leg('#5a5a66',.88,.26,'#333')}}},
 lancer:{scale:1,parts:{
  body:{at:[0,.86,0],s:[['box','#3a4458',[0,.3,0],[.56,.6,.38]],['box','#3a4458',[0,.05,0],[.6,.3,.42]],['box','T',[0,.42,.12],[.58,.24,.22]],['sph2','#d8b090',[0,.8,0],[.32,.34,.32]],['cone6','#2a3040',[0,.95,-.02],[.46,.3,.46]],['box','#2a3040',[0,.95,0],[.6,.04,.6]],
   ['box','#3a4458',[.3,.28,.18],[.13,.42,.13]],['box','#3a4458',[-.28,.3,.22],[.13,.38,.13]]],g:[['box','#9af0ff',[-.1,.82,.16],[.08,.06,.02]]]},
  gun:{at:[.1,1.04,.3],s:[['box','#2a2a34',[0,0,.45],[.12,.16,1.3]],['box','#5a6070',[0,.1,.2],[.08,.08,.5]]],g:[['tor','#5af0ff',[0,0,.55],[.26,.26,.26]],['tor','#5af0ff',[0,0,.8],[.24,.24,.24]],['box','#bff8ff',[0,0,1.12],[.05,.05,.1]]]},
  legL:{at:[-.14,.86,0],s:leg('#2a3040',.84,.2,'#1a1a1e')},legR:{at:[.14,.86,0],s:leg('#2a3040',.84,.2,'#1a1a1e')}}},
 medic:{scale:1,parts:{
  body:{at:[0,.86,0],s:[['box','#e8e8e0',[0,.3,0],[.58,.62,.4]],['box','T',[0,.42,.21],[.44,.14,.04]],['box','#d03030',[0,.42,.22],[.14,.36,.04]],['box','#d03030',[0,.42,.22],[.34,.12,.04]],['sph2','#c89878',[0,.82,0],[.34,.36,.34]],['sph','#e8e8e0',[0,.92,-.03],[.4,.26,.42]],
   ['cyl','#8a8a92',[0,.36,-.3],[.3,.5,.3]],['box','#e8e8e0',[.34,.3,.1],[.13,.42,.13]],['box','#e8e8e0',[-.34,.3,.1],[.13,.42,.13]]],g:[['cyl','#7aff9a',[0,.36,-.3],[.22,.38,.32]],['box','#7aff9a',[-.36,.08,.22],[.06,.06,.06]]]},
  legL:{at:[-.15,.86,0],s:leg('#b8b8b0',.84,.2,'#333')},legR:{at:[.15,.86,0],s:leg('#b8b8b0',.84,.2,'#333')}}},
 bombard:{scale:1.25,parts:{
  hull:{at:[0,1.6,0],s:[['box','#6a6a5a',[0,0,0],[1.5,.7,1.7]],['box','T',[0,.1,-.02],[1.56,.24,1.4]],['box','#4a4a40',[0,-.4,0],[1.1,.2,1.2]],['box','#5a5a4a',[0,.48,-.1],[1,.3,1]],['box','#3a3a34',[.6,0,-.82],[.3,.5,.3]],['cyl','#2a2a2a',[-.5,.5,-.7],[.14,.4,.14]]],g:[['box','#ffb040',[0,.1,.86],[.6,.08,.02]]]},
  gun:{at:[0,2.2,.1],s:[['box','#5a5a4a',[0,0,0],[.8,.5,.9]],['cyl','#3a3a3a',[0,.05,.9],[.26,1.8,.26],[1.57,0,0]],['cyl','#2a2a2a',[0,.05,1.8],[.34,.3,.34],[1.57,0,0]],['box','T',[0,.27,0],[.6,.06,.6]]],g:[]},
  legL:{at:[-.55,1.5,0],s:[['box','#5a5a4a',[0,-.35,.15],[.26,.8,.3],[-.35,0,0]],['box','#4a4a40',[0,-1.05,.12],[.24,.8,.26],[.35,0,0]],['box','#2a2a2a',[0,-1.45,.2],[.36,.12,.6]]]},
  legR:{at:[.55,1.5,0],s:[['box','#5a5a4a',[0,-.35,.15],[.26,.8,.3],[-.35,0,0]],['box','#4a4a40',[0,-1.05,.12],[.24,.8,.26],[.35,0,0]],['box','#2a2a2a',[0,-1.45,.2],[.36,.12,.6]]]}}},
 hawk:{scale:1.2,air:1,parts:{
  hull:{at:[0,0,0],s:[['sph2','#5a6448',[0,0,.2],[1,.8,1.9]],['box','T',[0,.05,-.2],[.9,.4,1]],['cyl','#5a6448',[0,.1,-1.3],[.16,1.6,.16],[1.57,0,0]],['box','T',[0,.35,-2.05],[.06,.5,.4]],['box','#4a5438',[0,0,-2.05],[.8,.06,.25]],
   ['box','#3a3a3a',[.65,-.25,.3],[.5,.12,.5]],['box','#3a3a3a',[-.65,-.25,.3],[.5,.12,.5]],['cyl','#222',[.8,-.3,.6],[.08,.6,.08],[1.57,0,0]],['cyl','#222',[-.8,-.3,.6],[.08,.6,.08],[1.57,0,0]],['cyl','#333',[0,.45,0],[.1,.3,.1]]],
   g:[['sph','#9af0ff',[0,.12,.95],[.55,.4,.5]],['sph','#ff5040',[0,-.3,-1],[.08,.08,.08]]]},
  rotor:{at:[0,.62,0],s:[['box','#6a6a6a',[0,0,0],[3.4,.03,.14]],['box','#6a6a6a',[0,0,0],[.14,.03,3.4]],['cyl','#3a3a3a',[0,0,0],[.2,.1,.2]]],g:[]}}},
 mote:{scale:1.35,parts:{
  core:{at:[0,1,0],s:[['oct','#4a3c6e',[0,0,0],[.7,.9,.7]],['oct','T.8',[0,0,0],[.5,.6,.74]],['cone4','#3a3050',[.3,-.3,.2],[.08,.4,.08],[.5,0,-.6]],['cone4','#3a3050',[-.3,-.3,.2],[.08,.4,.08],[.5,0,.6]]],g:[['oct','#e0a0ff',[0,.05,.22],[.28,.3,.2]],['sph','#ffffff',[0,.05,.3],[.08,.08,.08]]]}}},
 shardling:{scale:.95,parts:{
  body:{at:[0,.7,0],s:[['sph2','#4a3c6e',[0,0,0],[.7,.55,1.1]],['sph2','#4a3c6e',[0,.08,.6],[.5,.46,.6]],['cone4','#5a4a84',[0,-.04,.95],[.14,.4,.14],[1.7,0,0]],['oct','T.8',[0,.32,-.1],[.2,.6,.2],[-.4,0,0]],['oct','T.8',[0,.3,.25],[.18,.5,.18],[-.2,0,0]],['oct','T.8',[0,.24,-.45],[.16,.4,.16],[-.7,0,0]]],
   g:[['oct','#ff8af0',[.15,.18,.82],[.08,.08,.08]],['oct','#ff8af0',[-.15,.18,.82],[.08,.08,.08]],['oct','#d07aff',[0,.4,-.1],[.1,.3,.1],[-.4,0,0]]]},
  legA:{at:[0,.62,0],s:[['cone4','#5a4a84',[.32,-.3,.36],[.1,.62,.1],[0,0,.25]],['cone4','#5a4a84',[-.32,-.3,-.36],[.1,.62,.1],[0,0,-.25]]]},
  legB:{at:[0,.62,0],s:[['cone4','#5a4a84',[-.32,-.3,.36],[.1,.62,.1],[0,0,-.25]],['cone4','#5a4a84',[.32,-.3,-.36],[.1,.62,.1],[0,0,.25]]]}}},
 spiner:{scale:1.05,parts:{
  body:{at:[0,.95,0],s:[['sph2','#4a3c6e',[0,0,0],[.85,.75,1]],['sph2','#4a3c6e',[0,.1,.45],[.5,.5,.5]],['oct','T.85',[0,.6,-.1],[.14,.9,.14],[-.5,0,0]],['oct','T.85',[.25,.5,-.15],[.12,.7,.12],[-.6,0,-.4]],['oct','T.85',[-.25,.5,-.15],[.12,.7,.12],[-.6,0,.4]],['oct','T.7',[0,.36,-.42],[.12,.6,.12],[-1,0,0]]],
   g:[['sph','#ff8af0',[0,.16,.7],[.16,.12,.08]],['oct','#d07aff',[0,.95,-.32],[.1,.25,.1],[-.5,0,0]]]},
  legA:{at:[0,.7,0],s:[['cone4','#5a4a84',[.42,-.3,.3],[.12,.7,.12],[0,0,.35]],['cone4','#5a4a84',[-.42,-.3,-.3],[.12,.7,.12],[0,0,-.35]]]},
  legB:{at:[0,.7,0],s:[['cone4','#5a4a84',[-.42,-.3,.3],[.12,.7,.12],[0,0,-.35]],['cone4','#5a4a84',[.42,-.3,-.3],[.12,.7,.12],[0,0,.35]]]}}},
 carapace:{scale:1.3,parts:{
  body:{at:[0,1.1,0],s:[['sph2','#463a62',[0,0,0],[1.6,1.1,1.9]],['sph2','#56487a',[0,.3,-.1],[1.4,.9,1.6]],['sph2','#463a62',[0,-.05,1],[.8,.7,.6]],['cone4','#e0d8f0',[.3,-.2,1.3],[.12,.5,.12],[1.4,0,0]],['cone4','#e0d8f0',[-.3,-.2,1.3],[.12,.5,.12],[1.4,0,0]],
   ['oct','T.9',[0,.85,.3],[.3,.8,.3],[-.3,0,0]],['oct','T.9',[0,.85,-.35],[.34,.9,.34],[-.5,0,0]],['oct','T.75',[.45,.7,0],[.24,.6,.24],[-.3,0,-.5]],['oct','T.75',[-.45,.7,0],[.24,.6,.24],[-.3,0,.5]]],
   g:[['oct','#ff70e0',[.2,.05,1.28],[.1,.08,.06]],['oct','#ff70e0',[-.2,.05,1.28],[.1,.08,.06]],['oct','#d07aff',[0,.95,-.35],[.16,.5,.16],[-.5,0,0]]]},
  arm:{at:[0,1.1,.8],s:[['cone4','#5a4a84',[.7,-.2,.4],[.22,1.1,.22],[1.2,0,-.4]],['cone4','#5a4a84',[-.7,-.2,.4],[.22,1.1,.22],[1.2,0,.4]]]},
  legA:{at:[0,.8,0],s:[['cone4','#5a4a84',[.75,-.35,.5],[.18,.9,.18],[0,0,.4]],['cone4','#5a4a84',[-.75,-.35,-.5],[.18,.9,.18],[0,0,-.4]]]},
  legB:{at:[0,.8,0],s:[['cone4','#5a4a84',[-.75,-.35,.5],[.18,.9,.18],[0,0,-.4]],['cone4','#5a4a84',[.75,-.35,-.5],[.18,.9,.18],[0,0,.4]]]}}},
 weaver:{scale:1.1,parts:{
  core:{at:[0,1.5,0],s:[['oct','#4a3c6e',[0,0,0],[.8,1.4,.8]],['oct','T.85',[0,0,0],[.6,1.1,.86]],['cone4','#5a4a84',[0,-1,0],[.2,.6,.2],[3.14,0,0]]],g:[['oct','#f0c0ff',[0,0,0],[.36,.8,.36]],['sph','#ffffff',[0,.1,0],[.18,.18,.18]]]},
  ring:{at:[0,1.5,0],s:[['tor','#5a4a84',[0,0,0],[1.6,1.6,1.6],[1.57,0,0]]],g:[['oct','#e0a0ff',[.8,0,0],[.14,.24,.14]],['oct','#e0a0ff',[-.8,0,0],[.14,.24,.14]],['oct','#e0a0ff',[0,0,.8],[.14,.24,.14]],['oct','#e0a0ff',[0,0,-.8],[.14,.24,.14]]]}}},
 lobber:{scale:1.25,parts:{
  body:{at:[0,1,0],s:[['sph2','#463a62',[0,0,0],[1.5,.8,1.6]],['dod','#7a68a0',[0,.75,-.2],[1.2,1.1,1.2]],['dod','T.7',[0,.9,-.2],[1,.8,1.05]],['sph2','#463a62',[0,0,.85],[.6,.5,.5]],['cone4','#5a4a84',[0,.3,.7],[.3,.9,.3],[-.8,0,0]]],
   g:[['dod','#c060ff',[0,.95,-.2],[.7,.7,.7]],['sph','#ff8af0',[0,.05,1.08],[.2,.1,.06]]]},
  legA:{at:[0,.75,0],s:[['cone4','#5a4a84',[.8,-.3,.55],[.16,.9,.16],[0,0,.6]],['cone4','#5a4a84',[-.8,-.3,-.55],[.16,.9,.16],[0,0,-.6]],['cone4','#5a4a84',[.85,-.3,-.1],[.16,.9,.16],[0,0,.6]]]},
  legB:{at:[0,.75,0],s:[['cone4','#5a4a84',[-.8,-.3,.55],[.16,.9,.16],[0,0,-.6]],['cone4','#5a4a84',[.8,-.3,-.55],[.16,.9,.16],[0,0,.6]],['cone4','#5a4a84',[-.85,-.3,-.1],[.16,.9,.16],[0,0,-.6]]]}}},
 glider:{scale:1.2,air:1,parts:{
  body:{at:[0,0,0],s:[['oct','#4a3c6e',[0,0,0],[.7,.45,2]],['oct','T.85',[0,.12,-.1],[.4,.3,1.3]],['cone4','#5a4a84',[0,0,-1.3],[.1,1,.1],[-1.57,0,0]]],g:[['oct','#ff8af0',[0,0,.8],[.2,.14,.3]],['oct','#d07aff',[0,0,-1.6],[.12,.12,.4]]]},
  wingL:{at:[-.25,0,0],s:[['tcyl6','#5a4a84',[-1,0,0],[.6,.06,1.4],[0,0,0]],['oct','T.8',[-1.5,.02,-.2],[1,.08,.6]]],g:[['box','#e0a0ff',[-1.2,.05,.4],[1.4,.02,.04]]]},
  wingR:{at:[.25,0,0],s:[['tcyl6','#5a4a84',[1,0,0],[.6,.06,1.4],[0,0,0]],['oct','T.8',[1.5,.02,-.2],[1,.08,.6]]],g:[['box','#e0a0ff',[1.2,.05,.4],[1.4,.02,.04]]]}}}};
const geoCache={};
export function unitGeo(type){if(hasKitUnit(type))return kitUnit(type);if(geoCache[type])return geoCache[type];const sp=SPEC[type],out={scale:sp.scale,air:!!sp.air,parts:[]};
 for(const n in sp.parts){const p=sp.parts[n],sp2=split(p.s||[]);out.parts.push({n,at:p.at,s:sp2.s,t:sp2.t,g:merge(p.g||[])});}return geoCache[type]=out;}
const _m=new THREE.Matrix4(),_q=new THREE.Quaternion(),_e=new THREE.Euler(),_v=new THREE.Vector3(),_s=new THREE.Vector3(1,1,1);
// local matrix for a part given the animation state a = {t, mv (0..1 walking), ph walk phase, atk 0..1, dead 0..1, carry}
export function partMatrix(type,part,a,out){let rx=0,ry=0,rz=0,dx=0,dy=0,dz=0;const sw=Math.sin(a.ph)*a.mv,n=part.n;
 switch(n){
  case'legL':rx=sw*.7;break;case'legR':rx=-sw*.7;break;
  case'legA':ry=sw*.35;dy=Math.max(0,Math.sin(a.ph))*.08*a.mv;break;case'legB':ry=-sw*.35;dy=Math.max(0,-Math.sin(a.ph))*.08*a.mv;break;
  case'body':case'hull':dy=Math.abs(Math.sin(a.ph))*.06*a.mv;rx=a.atk*(type==='carapace'?.25:-.12);if(type==='lobber')rx=-a.atk*.3;break;
  case'turret':ry=a.aim||0;dz=-a.atk*.18;break;
  case'gun':dz=-a.atk*.22;dy=Math.abs(Math.sin(a.ph))*.06*a.mv;if(type==='bombard'){ry=a.aim||0;dz=-a.atk*.5;}break;
  case'arm':rx=type==='warden'?-a.atk*2.2+.3:a.atk*.6;break;
  case'rotor':ry=a.t*28;break;
  case'core':dy=Math.sin(a.t*2.5+a.id)*.12;ry=type==='weaver'?a.t*.8:0;rx=type==='mote'&&a.atk>0?.4:0;break;
  case'ring':ry=a.t*2.4;rx=.3*Math.sin(a.t*1.3);dy=Math.sin(a.t*2.5+a.id)*.12;break;
  case'wingL':rz=Math.sin(a.t*7+a.id)*.4;break;case'wingR':rz=-Math.sin(a.t*7+a.id)*.4;break;}
 _e.set(rx,ry,rz);_q.setFromEuler(_e);_v.set(part.at[0]+dx,part.at[1]+dy,part.at[2]+dz);return out.compose(_v,_q,_s);}
/* ======================= buildings ======================= */
const BSPEC={
 hall:s=>({s:[['box','#8a8478',[0,1.2,0],[7.2,2.4,7.2]],['box','#6a6458',[0,2.6,0],[6,.6,6]],['box','#9a948a',[0,3.6,.4],[4,1.6,4]],['box','T',[0,2.5,3.62],[5,.5,.1]],['box','T',[3.62,2.5,0],[.1,.5,5]],['box','T',[-3.62,2.5,0],[.1,.5,5]],
   ['box','#4a4440',[0,.9,3.65],[2.4,1.8,.2]],['cyl','#6a6458',[-2.4,3.6,-2.4],[1.4,3,1.4]],['cone','T',[-2.4,5.6,-2.4],[1.8,1.2,1.8]],['cyl','#3a3a3a',[1.6,5,-1.4],[.08,2.4,.08]],['box','#5a5450',[2.6,.4,2.6],[1.8,.8,1.8]],['box','#5a5450',[-2.6,.4,2.6],[1.8,.8,1.8]],
   ['box','#c8a050',[0,4.45,.4],[4.2,.1,4.2]],['cyl','#5a5450',[.6,4.6,.8],[2.2,.2,2.2]],['cyl','T',[.6,4.72,.8],[1.6,.08,1.6]],['box','#4a4440',[-1.2,4.65,1.9],[.8,.3,.5]],['box','#4a4440',[1.6,2.95,-2.4],[1.2,.3,.8]],['box','#4a4440',[-2.6,2.95,1.8],[.6,.3,1.4]]],g:[['cyl','#ffd890',[.6,4.78,.8],[.8,.04,.8]],['box','#ffd890',[0,3.6,2.42],[3,.3,.05]],['box','#ffd890',[-2.4,4,-1.68],[.6,.3,.05]],['sph','#ff4030',[1.6,6.25,-1.4],[.2,.2,.2]],['box','#ffd890',[0,1.2,3.76],[1.6,.2,.04]]]}),
 depot:s=>({s:[['box','#7a7468',[0,.4,0],[3.4,.8,3.4]],['cyl8','#9a9488',[-.7,1.6,-.6],[1.5,2.2,1.5]],['cyl8','#9a9488',[.8,1.3,.7],[1.2,1.6,1.2]],['box','T',[-.7,1.8,-.6],[1.56,.3,1.56]],['box','T',[.8,1.4,.7],[1.26,.25,1.26]],['box','#c8a050',[1,.95,-1],[1,.7,1]]],g:[['box','#ffd890',[-.7,2.75,-.6],[.9,.1,.9]]]}),
 refinery:s=>({s:[['box','#6a6458',[0,.35,0],[3.6,.7,3.6]],['cyl','#8a8478',[0,1.8,0],[2,2.6,2]],['box','T',[0,2.4,0],[2.06,.3,2.06]],['cyl','#5a5450',[1.3,1.2,1.3],[.4,2,.4]],['cyl','#5a5450',[-1.3,1.6,1.2],[.3,2.8,.3]],['tor','#4a4440',[0,3.2,0],[1.8,1.8,1.8],[1.57,0,0]]],g:[['cyl','#5affb0',[0,3.15,0],[1.2,.1,1.2]],['box','#5affb0',[0,1.6,1.01],[.6,.8,.02]]]}),
 barracks:s=>({s:[['box','#7a7a68',[0,1.1,0],[5.4,2.2,5.4]],['box','#5a5a4a',[0,2.4,0],[5.6,.4,5.6]],['box','#7a7a68',[-1.2,2.7,.8],[2.4,.3,2.6]],['box','T.7',[-1.2,2.88,.8],[2,.06,2.2]],['cyl','#4a4a40',[1.8,2.8,1.6],[.6,.5,.6]],['box','#4a4a40',[0,.9,2.72],[2,1.8,.1]],['box','T',[0,2.05,2.75],[5.4,.3,.1]],['box','#8a8a78',[1.6,2.9,-1.2],[1.6,.8,1.6]],['cyl','#3a3a3a',[-2,3.4,-2],[.06,2,.06]],['box','T',[-1.6,3.9,-2],[.8,.5,.04]],
   ['box','#5a5a4a',[-2.2,.5,2.4],[.8,1,.8]],['box','#5a5a4a',[2.2,.5,2.4],[.8,1,.8]]],g:[['box','#ffd890',[0,1.9,2.78],[1.4,.12,.04]],['box','#ffd890',[-1.6,1.2,2.72],[.4,.3,.04]],['box','#ffd890',[1.6,1.2,2.72],[.4,.3,.04]]]}),
 academy:s=>({s:[['box','#8a8478',[0,.8,0],[5.2,1.6,5.2]],['cyl','#9a948a',[0,1.9,0],[4,1,4]],['hemi','#b0aaa0',[0,2.4,0],[3.6,2.6,3.6]],['box','T',[0,1.5,2.62],[3,.3,.1]],['cyl','#6a6458',[1.4,4,0],[.2,1.6,.2],[0,0,.6]]],g:[['box','#9af0ff',[0,3.1,1.5],[1.6,.6,.04],[-.5,0,0]],['cyl','#9af0ff',[1.85,4.6,0],[.3,.1,.3],[0,0,.6]]]}),
 foundry:s=>({s:[['box','#6a6458',[0,1.3,0],[5.6,2.6,5.6]],['box','#4a4440',[0,1.2,2.82],[3,2.4,.1]],['box','T',[0,2.75,2.84],[5.6,.3,.1]],['cyl','#5a5450',[-1.8,3.8,-1.6],[.8,3,.8]],['cyl','#5a5450',[-.4,3.4,-1.9],[.6,2.2,.6]],['box','#8a8478',[1.6,3,-.6],[2,1,2]],['box','#c8a050',[0,2.62,0],[5.7,.1,5.7]],['box','#5a5450',[1.2,2.8,1.4],[2.6,.3,2.2]],['box','T.7',[1.2,2.98,1.4],[2.2,.06,1.8]]],
   g:[['cyl','#ff8a30',[-1.8,5.3,-1.6],[.6,.06,.6]],['box','#ff8a30',[0,1.2,2.88],[2.4,1.6,.02]]]}),
 airfield:s=>({s:[['box','#5a5a58',[0,.25,0],[5.8,.5,5.8]],['box','#3a3a3a',[0,.52,0],[4.4,.06,4.4]],['box','#d0d0c0',[-1,.56,0],[.3,.02,2.4]],['box','#d0d0c0',[1,.56,0],[.3,.02,2.4]],['box','#d0d0c0',[0,.56,0],[2,.02,.3]],['box','#7a7468',[2.2,1.8,-2.2],[1.2,3,1.2]],['box','T',[2.2,3.5,-2.2],[1.6,.5,1.6]],['box','T',[0,.55,2.8],[5.6,.1,.2]]],
   g:[['box','#9af0ff',[2.2,3.5,-1.38],[1.2,.3,.02]],['sph','#ff4030',[-2.6,.7,-2.6],[.2,.2,.2]],['sph','#40ff60',[2.6,.7,2.6],[.2,.2,.2]],['sph','#40ff60',[-2.6,.7,2.6],[.2,.2,.2]]]}),
 tower:s=>({s:[['cyl8','#7a7468',[0,.4,0],[3.2,.8,3.2]],['tcyl6','#8a8478',[0,2,0],[1.8,3.2,1.8]],['box','T',[0,2.6,0],[1.7,.4,1.7]]],g:[['box','#ffd890',[0,1.6,.85],[.4,.6,.04]]],turret:{at:[0,3.9,0],s:[['box','#6a6458',[0,0,0],[1.4,.8,1.4]],['box','T',[0,.42,0],[1.2,.06,1.2]],['cyl','#2a2a2a',[.25,0,.9],[.12,1.2,.12],[1.57,0,0]],['cyl','#2a2a2a',[-.25,0,.9],[.12,1.2,.12],[1.57,0,0]]],g:[['box','#ffb040',[0,.1,.71],[.8,.1,.02]]]}}),
 heart:s=>({s:[['dod','#463a62',[0,.6,0],[7,2,7]],['oct','#5a4a84',[0,3.4,0],[3,6,3]],['oct','T.85',[2.2,2,1],[1.4,3.6,1.4],[0,0,-.3]],['oct','T.85',[-2,1.8,1.6],[1.2,3,1.2],[.3,0,.3]],['oct','T.85',[-1.2,2,-2.2],[1.4,3.4,1.4],[-.3,0,.2]],['oct','T.7',[1.6,1.4,-2],[1,2.4,1],[-.3,0,-.3]],['oct','#5a4a84',[2.6,1,-.8],[.8,1.8,.8],[0,0,-.5]]],
   g:[['oct','#f0b0ff',[0,3.4,0],[1.8,4.4,1.8]],['sph2','#ffffff',[0,3.2,0],[1,1,1]]],spin:{at:[0,3,0],s:[],g:[['oct','#e090ff',[3.4,0,0],[.4,.8,.4]],['oct','#e090ff',[-3.4,0,0],[.4,.8,.4]],['oct','#e090ff',[0,0,3.4],[.4,.8,.4]]]}}),
 spire:s=>({s:[['dod','#463a62',[0,.3,0],[3,.8,3]],['oct','#5a4a84',[0,2.4,0],[1.3,4.6,1.3]],['oct','T.85',[.7,1.3,.3],[.6,2,.6],[0,0,-.3]],['oct','T.85',[-.6,1.2,-.4],[.6,1.8,.6],[0,0,.3]]],g:[['oct','#f0b0ff',[0,2.6,0],[.6,3,.6]]]}),
 siphon:s=>({s:[['dod','#463a62',[0,.4,0],[3.6,1,3.6]],['tor','#5a4a84',[0,1.2,0],[2.6,2.6,2.6],[1.57,0,0]],['oct','T.85',[1.2,1.6,1.2],[.5,1.8,.5],[0,0,-.4]],['oct','T.85',[-1.2,1.6,-1.2],[.5,1.8,.5],[0,0,.4]],['oct','T.85',[-1.2,1.6,1.2],[.5,1.8,.5],[.4,0,0]]],g:[['cyl','#5affd0',[0,1.1,0],[1.6,.2,1.6]],['oct','#a0ffe8',[0,2,0],[.6,1.4,.6]]]}),
 brood:s=>({s:[['dod','#463a62',[0,.8,0],[5.6,2.4,5.6]],['hemi','#56487a',[0,1.4,0],[4.6,3.6,4.6]],['oct','T.85',[1.8,2.4,1.4],[.8,2.6,.8],[.3,0,-.4]],['oct','T.85',[-1.8,2.6,1],[.8,2.8,.8],[.2,0,.4]],['oct','T.85',[0,3.6,-1],[.9,3,.9],[-.3,0,0]],['oct','T.7',[1.4,2.2,-1.8],[.7,2,.7],[-.3,0,-.3]]],
   g:[['sph2','#ff70e0',[0,1.2,2.25],[1.6,1.4,.4]],['oct','#d07aff',[0,3.9,-1],[.4,1.6,.4],[-.3,0,0]]]}),
 sanctum:s=>({s:[['dod','#463a62',[0,.6,0],[5.4,1.6,5.4]],['cyl6','#5a4a84',[0,1.6,0],[3.6,.6,3.6]],['oct','T.85',[2,1.6,2],[.5,1.6,.5]],['oct','T.85',[-2,1.6,2],[.5,1.6,.5]],['oct','T.85',[2,1.6,-2],[.5,1.6,.5]],['oct','T.85',[-2,1.6,-2],[.5,1.6,.5]]],g:[['ring','#f0b0ff',[0,2,0],[4.4,4.4,4.4],[1.57,0,0]]],
   spin:{at:[0,4,0],s:[['oct','#5a4a84',[0,0,0],[1.8,3,1.8]]],g:[['oct','#f0c0ff',[0,0,0],[1.2,2.2,1.2]],['ring','#e090ff',[0,0,0],[3,3,3],[1.2,0,0]]]}}),
 forge:s=>({s:[['dod','#463a62',[0,.7,0],[5.6,1.8,5.6]],['box','#56487a',[0,2,0],[3.6,1.6,2.6]],['oct','T.85',[-1.8,2.8,-1.4],[1,3.4,1],[-.2,0,.3]],['oct','T.85',[1.8,2.8,-1.4],[1,3.4,1],[-.2,0,-.3]],['dod','#7a68a0',[0,3.2,.4],[1.6,1.6,1.6]]],
   g:[['dod','#c060ff',[0,3.2,.4],[1.1,1.1,1.1]],['box','#ff70e0',[0,1.9,1.32],[2,.6,.04]]]}),
 aerie:s=>({s:[['dod','#463a62',[0,.5,0],[5.6,1.4,5.6]],...[0,1,2,3,4,5].map(i=>{const a=i/6*Math.PI*2;return['oct',i%2?'T.85':'#5a4a84',[Math.sin(a)*2.2,2.6,Math.cos(a)*2.2],[.7,4.4,.7],[Math.cos(a)*-.45,0,Math.sin(a)*.45]];})],g:[['sph2','#d07aff',[0,1.3,0],[2.4,.6,2.4]]]}),
 spine:s=>({s:[['dod','#463a62',[0,.5,0],[3.2,1.2,3.2]],['oct','#5a4a84',[0,1.6,0],[1.6,2.4,1.6]]],g:[['oct','#f0b0ff',[0,1.8,0],[.7,1.4,.7]]],turret:{at:[0,2.8,0],s:[['sph2','#463a62',[0,0,0],[1.4,1,1.4]],['oct','T.85',[0,.2,.6],[.3,1.4,.3],[1.3,0,0]],['oct','T.85',[.4,.3,.3],[.2,1,.2],[1.2,0,-.3]],['oct','T.85',[-.4,.3,.3],[.2,1,.2],[1.2,0,.3]]],g:[['sph','#ff70e0',[0,.1,.65],[.3,.3,.3]]]}})};
const bCache={};
export function bldModel(type,teamCol){if(hasKitBld(type))return kitBldModel(type,teamCol);if(!bCache[type]){const sp=BSPEC[type](),o={main:split(sp.s),g:merge(sp.g||[])};for(const k of['turret','spin'])if(sp[k])o[k]={at:sp[k].at,...split(sp[k].s),g:merge(sp[k].g||[])};bCache[type]=o;}
 const c=bCache[type],root=new THREE.Group(),inner=new THREE.Group();root.add(inner);const tm=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.4,metalness:.25,color:teamCol});
 const add=(grp,set)=>{if(set.s){const m=new THREE.Mesh(set.s,MAT.bld);m.castShadow=m.receiveShadow=true;grp.add(m);}if(set.t){const m=new THREE.Mesh(set.t,tm);m.castShadow=true;grp.add(m);}if(set.g)grp.add(new THREE.Mesh(set.g,MAT.glow));};
 add(inner,{...c.main,g:c.g});const P={root,inner,tm};for(const k of['turret','spin'])if(c[k]){const g=new THREE.Group();g.position.set(...c[k].at);add(g,c[k]);inner.add(g);P[k]=g;}return P;}
function kitBldModel(type,teamCol){const c=kitBld(type),root=new THREE.Group(),inner=new THREE.Group();root.add(inner);const tm=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.45,metalness:.2,color:teamCol});
 const add=(grp,set)=>{if(set.s){const m=new THREE.Mesh(set.s,MAT.bld);m.castShadow=m.receiveShadow=true;grp.add(m);}if(set.t){const m=new THREE.Mesh(set.t,tm);m.castShadow=true;m.receiveShadow=true;grp.add(m);}if(set.g)grp.add(new THREE.Mesh(set.g,MAT.glow));};
 add(inner,c.main);const P={root,inner,tm};for(const k of['turret','spin'])if(c[k]){const g=new THREE.Group();g.position.set(...c[k].at);add(g,c[k]);inner.add(g);P[k]=g;}return P;}
/* ======================= resources and props ======================= */
export function oreGeo(){return merge([['oct','#f0c050',[0,.7,0],[.8,1.6,.8],[.1,0,.15]],['oct','#ffd870',[.5,.45,.3],[.55,1,.55],[.2,0,-.5]],['oct','#e0a838',[-.45,.4,-.2],[.6,1.1,.6],[-.2,0,.5]],['oct','#ffe090',[.1,.35,-.55],[.45,.8,.45],[-.5,0,0]],['dod','#5a5048',[0,.1,0],[1.6,.4,1.4]]]);}
export function ventGeo(){return merge([['dod','#4a4440',[0,.25,0],[4,.6,4]],['tor','#3a3430',[0,.5,0],[2.6,2.6,4],[1.57,0,0]],['cyl','#1a2a24',[0,.52,0],[2.2,.1,2.2]],['dod','#5a5048',[1.6,.4,-1.2],[.9,.7,.8]],['dod','#5a5048',[-1.5,.35,1.3],[.8,.6,.9]]]);}
export function ventGlowGeo(){return merge([['cyl','#2ab890',[0,.56,0],[1.6,.06,1.6]]]);}
export function rockGeo(k){const items=k?[['dod','#6a6258',[0,.5,0],[1.6,1.3,1.4]],['dod','#7a7266',[.6,.3,.5],[.9,.7,.8]]]:[['dod','#5e5850',[0,.7,0],[1.4,1.8,1.3],[.2,0,.1]],['dod','#706a60',[.3,1.5,.2],[.8,.9,.8]]];return merge(items);}
// alien flora: k=1 lantern stalks (tall ribbed stems with drooping fronds), k=0 cap fungus clusters; glow parts separate
export function treeGeo(k){return merge(k?[['cyl6','#3a2a4a',[0,1.6,0],[.3,3.2,.3]],['cyl6','#4a3a5a',[.5,1.1,.2],[.2,2.2,.2],[0,0,-.2]],['cyl6','#4a3a5a',[-.4,.9,-.3],[.18,1.8,.18],[.2,0,.25]],
  ['cone6','#2e5a6a',[0,3.0,0],[1.6,1.2,1.6],[Math.PI,0,0]],['cone6','#3a6a7a',[.6,2.1,.2],[1.1,.9,1.1],[Math.PI,0,0]],['cone6','#3a6a7a',[-.5,1.7,-.3],[1,.8,1],[Math.PI,0,0]],['dod','#3a3046',[0,.2,0],[1.4,.5,1.4]]]
 :[['cyl6','#6a5a7a',[0,.9,0],[.34,1.8,.34]],['hemi','#7a3a6a',[0,1.8,0],[2.2,1.2,2.2]],['cyl6','#6a5a7a',[.8,.6,.4],[.22,1.2,.22],[0,0,-.3]],['hemi','#8a4a5a',[1.0,1.2,.5],[1.3,.8,1.3]],['cyl6','#6a5a7a',[-.6,.5,-.5],[.2,1,.2],[.3,0,.2]],['hemi','#6a3a7a',[-.7,1.0,-.6],[1.1,.7,1.1]],['dod','#3a3046',[0,.15,0],[1.6,.4,1.6]]]);}
export function treeGlowGeo(k){return merge(k?[['sph','#5af0ff',[0,2.5,0],[.55,.7,.55]],['sph','#5af0ff',[.62,1.7,.22],[.36,.46,.36]],['sph','#5af0ff',[-.52,1.35,-.32],[.32,.42,.32]],['sph','#c0ffff',[0,3.35,0],[.2,.3,.2]]]
 :[['cyl','#ff7af0',[0,1.78,0],[1.6,.06,1.6]],['cyl','#ff9af0',[1.0,1.18,.5],[.9,.05,.9]],['cyl','#ff7af0',[-.7,.98,-.6],[.8,.05,.8]],['sph','#ffd0ff',[.4,2.2,.3],[.22,.22,.22]],['sph','#ffd0ff',[-.5,2.1,-.2],[.18,.18,.18]]]);}
export function crystalGeo(){return merge([['oct','#5a8ad0',[0,.6,0],[.5,1.4,.5],[.1,0,.2]],['oct','#8a70c0',[.4,.4,.2],[.35,.9,.35],[.3,0,-.5]],['oct','#6aa0e0',[-.3,.3,-.2],[.25,.7,.25],[-.3,0,.4]]]);}
