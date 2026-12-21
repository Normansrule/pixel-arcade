// IRONCLAD — sky and time of day: an analytic atmosphere dome (horizon glow, sun or moon disc, lit two-layer clouds, stars),
// keyframed light palettes for dawn, midday, dusk and night, and a slow sun drift over the match.
import * as THREE from '../vendor/three.module.min.js';
import {V3,cl,lerp} from './util.js';

export const TODS=[{id:'dawn',n:'DAWN'},{id:'day',n:'MIDDAY'},{id:'dusk',n:'DUSK'},{id:'night',n:'NIGHT'}];
// elevation in degrees, drift = degrees added over a full match
const KEY={
 dawn:{el:8,drift:9,sun:0xffb784,sunI:2.3,zen:0x46639e,hor:0xf2b48c,hemi:[0xa9badf,0x5a4a3c,.85],fog:0xdcb39a,fogD:1.15,exp:1.04,cloud:[0xffc8a8,0x6a6078],night:0},
 day:{el:52,drift:-8,sun:0xfff3e0,sunI:3.1,zen:0x3a6cba,hor:0xcadbea,hemi:[0xbcd2ff,0x6a6050,1.0],fog:0xc9d6e2,fogD:1,exp:.94,cloud:[0xffffff,0x8a96a8],night:0},
 dusk:{el:8,drift:-4,sun:0xff8848,sunI:2.1,zen:0x2b3a72,hor:0xf08c5c,hemi:[0x9aa6d8,0x5a4838,.95],fog:0xc08a72,fogD:1.2,exp:1.15,cloud:[0xff9a6a,0x4a3a58],night:.15},
 night:{el:34,drift:0,sun:0x9fb6ff,sunI:.62,zen:0x050a1a,hor:0x1a2742,hemi:[0x3e4f80,0x121418,.42],fog:0x1a2232,fogD:1.25,exp:1.4,cloud:[0x40506e,0x0a0e18],night:1}};
const C=h=>new THREE.Color(h);
// theme tint: maps keep their character at every hour (desert warm, snow pale, port hazy, fields lush)
const TINT={desert:{hor:[1.06,1,.9],fog:[1.08,1,.86],fogD:.8},snow:{hor:[.98,1.02,1.08],fog:[1.04,1.06,1.1],fogD:1.35},port:{hor:[1.04,.96,.92],fog:[1,.94,.9],fogD:1.1},fields:{hor:[.98,1.02,1],fog:[.96,1.02,1],fogD:.9}};
export function todState(T,tod,prog=0){const K=KEY[tod]||KEY.day,tn=TINT[T.id]||TINT.fields;
 const az=Math.atan2(T.sun[0],T.sun[2]);const el=(K.el+K.drift*prog)*Math.PI/180;const sunDir=new V3(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el)).normalize();
 const tint=(c,k)=>{const o=C(c);o.r*=k[0];o.g*=k[1];o.b*=k[2];return o;};
 return{tod,sunDir,sunCol:C(K.sun),sunI:K.sunI*(T.sunK||1),zen:C(K.zen),hor:tint(K.hor,tn.hor),hemi:[C(K.hemi[0]),C(K.hemi[1]),K.hemi[2]*(T.hemiK||1)],fog:tint(K.fog,tn.fog),fogD:T.fogD*K.fogD*tn.fogD,exp:K.exp*(T.expK||1),cloud:[C(K.cloud[0]),C(K.cloud[1])],night:K.night};}
export function skyMesh(){const U={uZen:{value:new THREE.Color()},uHor:{value:new THREE.Color()},uSun:{value:new V3(0,1,0)},uSunC:{value:new THREE.Color()},uT:{value:0},uNight:{value:0},uCl:{value:new THREE.Color()},uCd:{value:new THREE.Color()},uCov:{value:.5}};
 const m=new THREE.Mesh(new THREE.SphereGeometry(1400,40,20),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:U,
 vertexShader:'varying vec3 vP;void main(){vP=position;vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=p.xyww;}',
 fragmentShader:`uniform vec3 uZen,uHor,uSun,uSunC,uCl,uCd;uniform float uT,uNight,uCov;varying vec3 vP;
 float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
 float fb(vec2 p){float a=0.,m=.5;for(int i=0;i<5;i++){a+=n(p)*m;p=p*2.07+vec2(1.7,9.2);m*=.5;}return a;}
 void main(){vec3 d=normalize(vP);float y=d.y;float hz=pow(1.-max(y,0.),5.);
  vec3 c=mix(uHor,uZen,pow(smoothstep(-.03,.62,y),.55));
  float s=max(0.,dot(d,uSun));float low=1.-smoothstep(.0,.45,uSun.y);
  c+=uSunC*(pow(s,6.)*.42*low*hz+pow(s,2.)*.08*(1.-uNight));
  // disc: sun by day, smaller paler moon by night
  float disc=smoothstep(mix(.99955,.99985,uNight),mix(.99975,.99992,uNight),s);c+=uSunC*disc*mix(14.,2.2,uNight)+uSunC*pow(s,180.)*mix(1.2,.25,uNight);
  if(uNight>0.){vec2 sp=vec2(atan(d.z,d.x)*120.,y*260.);vec2 ci=floor(sp);float st=h(ci);float tw=.6+.4*sin(uT*2.+st*40.);c+=vec3(.8,.85,1.)*step(.9965,st)*smoothstep(.0,.25,y)*uNight*tw*1.6;
   c+=vec3(.12,.1,.2)*uNight*smoothstep(.3,0.,abs(dot(d,normalize(vec3(.4,.6,-.7)))-.2))*.25;}
  if(y>0.){vec2 cp=d.xz/(y+.1);float t=uT*.006;float a=fb(cp*1.3+vec2(t,t*.3));float b=fb(cp*3.1-vec2(t*1.7,0.));float cov=smoothstep(1.-uCov,1.05-uCov*.6,a*.75+b*.35);
   float lit=clamp(.55+.45*dot(normalize(vec3(d.x,.25,d.z)),uSun)+pow(s,8.)*.8,0.,1.6);vec3 cc=mix(uCd,uCl,lit);cc+=uSunC*pow(s,12.)*.6*(1.-uNight);
   c=mix(c,cc,cov*smoothstep(0.,.18,y)*.92);}
  c=mix(c,uHor*.86,smoothstep(.0,-.22,y));gl_FragColor=vec4(c,1.);}`}));m.renderOrder=-10;m.frustumCulled=false;return{mesh:m,U};}
export function applySky(sky,S,cov=.5){const U=sky.U;U.uZen.value.copy(S.zen);U.uHor.value.copy(S.hor);U.uSun.value.copy(S.sunDir);U.uSunC.value.copy(S.sunCol);U.uNight.value=S.night;U.uCl.value.copy(S.cloud[0]);U.uCd.value.copy(S.cloud[1]);U.uCov.value=cov;}
// a pre-filtered environment map of the current sky for reflections on paint and water
export function envFromSky(R,S,cov){const s=new THREE.Scene();const sk=skyMesh();applySky(sk,S,cov);sk.mesh.material.depthTest=false;s.add(sk.mesh);
 const g=new THREE.Mesh(new THREE.PlaneGeometry(4000,4000),new THREE.MeshBasicMaterial({color:S.hor.clone().multiplyScalar(.38)}));g.rotation.x=-Math.PI/2;g.position.y=-30;s.add(g);
 const pm=new THREE.PMREMGenerator(R);const rt=pm.fromScene(s,.03);pm.dispose();sk.mesh.geometry.dispose();sk.mesh.material.dispose();return rt.texture;}
