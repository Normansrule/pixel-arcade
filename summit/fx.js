// SUMMIT RUSH — particles and marks in the snow: sun-lit powder spray (carves, landings, wipeouts, deep powder plumes),
// carve trails pressed into the snow behind every board (a groove with a lit berm, fading slowly), chimney smoke and the
// avalanche: a rolling wall of powder that billows across the valley.
import * as THREE from '../vendor/three.module.min.js';

export function makeSpray(scene,SUN,N=2400){const pp=new Float32Array(N*3),pv=new Float32Array(N*3),pa=new Float32Array(N),pl=new Float32Array(N),ps=new Float32Array(N),pk0=new Float32Array(N);let pk=0;
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pp,3));g.setAttribute('a',new THREE.BufferAttribute(pa,1));g.setAttribute('sz',new THREE.BufferAttribute(ps,1));
 const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uSun:{value:SUN},uLit:{value:new THREE.Color(0xfff0e0)},uShade:{value:new THREE.Color(0xb8c4e8)},uH:{value:1}},
  vertexShader:'attribute float a;attribute float sz;varying float vA;varying float vL;uniform vec3 uSun;uniform float uH;void main(){vA=a;vec4 mv=modelViewMatrix*vec4(position,1.);vec3 vd=normalize((modelMatrix*vec4(position,1.)).xyz-cameraPosition);vL=.55+.45*max(0.,dot(vd,normalize(uSun)));gl_PointSize=sz*uH*190./max(.5,-mv.z);gl_Position=projectionMatrix*mv;}',
  fragmentShader:'uniform vec3 uLit;uniform vec3 uShade;varying float vA;varying float vL;void main(){vec2 d=gl_PointCoord-.5;float r=dot(d,d);if(r>.25)discard;float f=1.-r*4.;vec3 c=mix(uShade,uLit,vL+(.5-gl_PointCoord.y)*.4);gl_FragColor=vec4(c*1.08,vA*f*f*.85);}'});
 const pts=new THREE.Points(g,m);pts.frustumCulled=false;scene.add(pts);
 const S={pts,setH:h=>m.uniforms.uH.value=h,
  emit(x,y,z,vx,vy,vz,n,sz=.5,life=1,spread=3){for(let k=0;k<n;k++){const i=pk;pk=(pk+1)%N;pp[i*3]=x+(Math.random()-.5)*.6;pp[i*3+1]=y+Math.random()*.3;pp[i*3+2]=z+(Math.random()-.5)*.6;
   pv[i*3]=vx+(Math.random()-.5)*spread;pv[i*3+1]=vy+Math.random()*2.5;pv[i*3+2]=vz+(Math.random()-.5)*spread;pl[i]=(.6+Math.random()*.7)*life;pk0[i]=pl[i];pa[i]=.85;ps[i]=sz*(.6+Math.random()*.8);}},
  step(dt){for(let i=0;i<N;i++){if(pl[i]<=0){if(pa[i]){pa[i]=0;}continue;}pl[i]-=dt;pv[i*3+1]-=3.6*dt;for(let k=0;k<3;k++){pv[i*3+k]*=1-1.7*dt;pp[i*3+k]+=pv[i*3+k]*dt;}pa[i]=Math.max(0,Math.min(.85,pl[i]/pk0[i]*1.4));ps[i]+=dt*.9;}
   g.attributes.position.needsUpdate=true;g.attributes.a.needsUpdate=true;g.attributes.sz.needsUpdate=true;},
  clear(){pl.fill(0);pa.fill(0);g.attributes.a.needsUpdate=true;}};
 return S;}

// carve trails: a ring of quads per rider (6 vertices each), written as the board moves; faded by age in the shader
export function makeTrails(scene,SUN,N=900){const pos=new Float32Array(N*6*3),uv=new Float32Array(N*6*2),born=new Float32Array(N*6).fill(-999);
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('uv',new THREE.BufferAttribute(uv,2));g.setAttribute('born',new THREE.BufferAttribute(born,1));
 const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4,fog:true,
  uniforms:THREE.UniformsUtils.merge([THREE.UniformsLib.fog,{uT:{value:0},uSun:{value:SUN},uLife:{value:70}}]),
  vertexShader:'attribute float born;varying vec2 vUv;varying float vAge;\n#include <fog_pars_vertex>\nvoid main(){vUv=uv;vAge=born;vec4 mvPosition=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}',
  fragmentShader:'uniform float uT;uniform float uLife;varying vec2 vUv;varying float vAge;\n#include <fog_pars_fragment>\nvoid main(){float age=uT-vAge;if(age>uLife||age<0.)discard;float x=vUv.x*2.-1.;float groove=1.-smoothstep(.0,.8,abs(x));float berm=smoothstep(.65,.92,abs(x))*(1.-smoothstep(.92,1.,abs(x)));\nvec3 c=mix(vec3(.78,.8,.92),vec3(.42,.48,.7),groove);c=mix(c,vec3(1.,.97,.93),berm*step(0.,x));float a=(groove*.42+berm*.22)*(1.-age/uLife);gl_FragColor=vec4(c,a);\n#include <fog_fragment>\n}'});
 const mesh=new THREE.Mesh(g,m);mesh.frustumCulled=false;mesh.renderOrder=1;scene.add(mesh);let head=0;
 const T={mesh,
  // a rider's trail state: {lx,ly,lz,rx,ry,rz} of the last written edge pair
  add(st,x,y,z,hx,hz,w,t){const px=-hz*w,pz=hx*w,ax=x+px,az=z+pz,bx=x-px,bz=z-pz;
   if(st.on){const i=head;head=(head+1)%N;const v=[st.ax,st.ay,st.az,st.bx,st.by,st.bz,bx,y,bz,st.ax,st.ay,st.az,bx,y,bz,ax,y,az],u=[0,0,1,0,1,1,0,0,1,1,0,1];
    for(let k=0;k<18;k++)pos[i*18+k]=v[k];for(let k=0;k<12;k++)uv[i*12+k]=u[k];for(let k=0;k<6;k++)born[i*6+k]=t;
    g.attributes.position.needsUpdate=g.attributes.uv.needsUpdate=g.attributes.born.needsUpdate=true;}
   st.on=true;st.ax=ax;st.ay=y;st.az=az;st.bx=bx;st.by=y;st.bz=bz;},
  clear(){born.fill(-999);g.attributes.born.needsUpdate=true;},
  setT(t){m.uniforms.uT.value=t;}};
 return T;}

// the avalanche: big billowing powder puffs riding a front that sweeps the valley
export function makeAvalanche(scene,tex){const N=700,pp=new Float32Array(N*3),ph=new Float32Array(N),ps=new Float32Array(N);for(let i=0;i<N;i++){ph[i]=Math.random()*100;ps[i]=6+Math.random()*12;}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pp,3));g.setAttribute('ph',new THREE.BufferAttribute(ph,1));g.setAttribute('sz',new THREE.BufferAttribute(ps,1));
 const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,fog:true,uniforms:THREE.UniformsUtils.merge([THREE.UniformsLib.fog,{uT:{value:0},uMap:{value:tex}}]),
  vertexShader:'attribute float ph;attribute float sz;uniform float uT;varying float vS;\n#include <fog_pars_vertex>\nvoid main(){vS=fract(ph*.37);vec3 p=position;p.y+=sin(uT*.6+ph)*1.5;vec4 mvPosition=modelViewMatrix*vec4(p,1.);gl_PointSize=sz*(1.+.25*sin(uT*.9+ph))*420./max(1.,-mvPosition.z);gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}',
  fragmentShader:'uniform sampler2D uMap;varying float vS;\n#include <fog_pars_fragment>\nvoid main(){vec4 t=texture2D(uMap,gl_PointCoord);vec3 c=mix(vec3(.82,.86,.95),vec3(1.,.97,.93),vS+(.5-gl_PointCoord.y)*.6);gl_FragColor=vec4(c,t.a*.55);\n#include <fog_fragment>\n}'});
 const pts=new THREE.Points(g,m);pts.frustumCulled=false;pts.visible=false;scene.add(pts);
 return{pts,place(front,cxf,bh,t){m.uniforms.uT.value=t;for(let i=0;i<N;i++){const r=(ph[i]*7.13)%1,q=(ph[i]*3.71)%1,z=front-q*70-Math.max(0,Math.sin(ph[i]+t*.3))*6,x=cxf(z)+(r-.5)*170;
   pp[i*3]=x;pp[i*3+1]=bh(x,z)+2+q*q*26+((ph[i]*1.9)%1)*8;pp[i*3+2]=z;}g.attributes.position.needsUpdate=true;}};}

// chimney smoke: a few soft puffs rising and drifting
export function makeSmoke(scene,at,tex){const N=40,pp=new Float32Array(N*3),ag=new Float32Array(N);for(let i=0;i<N;i++)ag[i]=i/N*8;
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pp,3));g.setAttribute('ag',new THREE.BufferAttribute(ag,1));
 const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uMap:{value:tex}},
  vertexShader:'attribute float ag;varying float vA;void main(){vA=ag;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=(2.+ag*2.2)*300./max(1.,-mv.z);gl_Position=projectionMatrix*mv;}',
  fragmentShader:'uniform sampler2D uMap;varying float vA;void main(){vec4 t=texture2D(uMap,gl_PointCoord);gl_FragColor=vec4(vec3(.86,.84,.86),t.a*.32*(1.-vA/8.));}'});
 const pts=new THREE.Points(g,m);pts.frustumCulled=false;scene.add(pts);
 return{step(dt){for(let i=0;i<N;i++){ag[i]+=dt;if(ag[i]>8)ag[i]-=8;const a=ag[i];pp[i*3]=at.x+a*1.6+Math.sin(a+i)*.4;pp[i*3+1]=at.y+a*2.2;pp[i*3+2]=at.z+a*.6;}g.attributes.position.needsUpdate=true;g.attributes.ag.needsUpdate=true;}};}
