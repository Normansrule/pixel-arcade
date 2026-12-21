// ABYSS DIVER — THE GROTTO: a winding sea cave under the northern shoals. An inner rock tube (seen from inside)
// wrapped in a thicker outer shell (seen from outside) so it reads as a rock ridge on the sand; the terrain is its floor.
// Inside: glow-worm ceilings, stalactites, glowing mushrooms, an air pocket trapped in the chamber roof, and the
// collision that keeps the diver either inside the tunnel or outside the ridge.
import * as THREE from '../vendor/three.module.min.js';
import {cl,sm,mulberry,n3,paint} from './util.js';
import {wmat,caster} from './water.js';
import {heightAt} from './world.js';

const V=THREE.Vector3;
export function buildCave(scene){const R=mulberry(913);
 const ctrl=[[22,-148],[40,-160],[58,-184],[80,-196],[102,-186],[118,-198],[136,-214]].map(([x,z])=>new V(x,0,z));
 const spline=new THREE.CatmullRomCurve3(ctrl,false,'centripetal');const N=170,RAD=44;
 const C=[],T=[],S=[],Up=[],RI=[],RO=[];const up=new V(0,1,0);
 // centre line hugs the sea floor; the chamber (t≈.5) is taller
 const chamberT=.5;
 for(let i=0;i<=N;i++){const t=i/N;const p=spline.getPointAt(t);const ch=Math.exp(-Math.pow((t-chamberT)/.07,2));
  let fy=0;for(const[dx,dz]of[[0,0],[2,0],[-2,0],[0,2],[0,-2]])fy+=heightAt(p.x+dx,p.z+dz);fy/=5;
  p.y=fy+1.4+ch*2.4;C.push(p);RI.push(4.3+ch*4.6+Math.sin(t*23)*.4);RO.push(4.3+ch*4.6+3.2+Math.sin(t*17+1)*.8);}
 for(let i=0;i<=N;i++){const a=C[Math.max(0,i-1)],b=C[Math.min(N,i+1)];const tg=b.clone().sub(a).normalize();T.push(tg);const s=new V().crossVectors(tg,up).normalize();S.push(s);Up.push(new V().crossVectors(s,tg).normalize());}
 const ringPt=(i,a,r,out)=>{const k=1+n3(C[i].x*.18+Math.cos(a)*1.3,C[i].y*.18+Math.sin(a)*1.3,C[i].z*.18)*.22+n3(C[i].x*.6+Math.cos(a)*3,Math.sin(a)*3,C[i].z*.6)*.06;
  return out.copy(C[i]).addScaledVector(S[i],Math.cos(a)*r*k).addScaledVector(Up[i],Math.sin(a)*r*k*.86);};
 function tube(radii,colFn){const pos=[],col=[],idx=[];const v=new V(),c=new THREE.Color();
  for(let i=0;i<=N;i++)for(let j=0;j<=RAD;j++){const a=j/RAD*Math.PI*2;ringPt(i,a,radii[i],v);pos.push(v.x,v.y,v.z);colFn(c,v,a,i);col.push(c.r,c.g,c.b);}
  for(let i=0;i<N;i++)for(let j=0;j<RAD;j++){const a=i*(RAD+1)+j,b=a+RAD+1;idx.push(a,a+1,b,b,a+1,b+1);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals();return g;}
 const rockCol=(c,v,a)=>{const n=n3(v.x*.3,v.y*.3,v.z*.3);const top=Math.max(0,Math.sin(a));c.setRGB(.5+n*.1,.47+n*.09,.42+n*.08);
  if(n3(v.x*.9+4,v.y*.9,v.z*.9)>.35)c.setRGB(.42,.3,.38);c.lerp(new THREE.Color(.24,.36,.22),top*.5*sm(.1,.5,n3(v.x*.5,v.y*.5+9,v.z*.5)));};
 const innerCol=(c,v,a)=>{const n=n3(v.x*.35,v.y*.35,v.z*.35);c.setRGB(.3+n*.07,.28+n*.06,.3+n*.07);const band=Math.sin(v.y*2.2+n*3)*.5+.5;c.multiplyScalar(.82+band*.25);
  if(Math.sin(a)>.2&&n3(v.x*.7,v.y*.7+3,v.z*.7)>.25)c.lerp(new THREE.Color(.2,.4,.45),.45);};
 const bump='bh=sin(vWP.x*3.1+sin(vWP.y*2.3))*sin(vWP.z*2.7+vWP.y)*.6+sin(vWP.x*11.+vWP.z*9.)*.25;';
 const outerM=wmat(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.92}),{caus:1,key:'caveO',bump,bumpS:.05});
 const innerM=wmat(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.85,side:THREE.BackSide}),{caus:.25,key:'caveI',bump,bumpS:.05});
 const outer=new THREE.Mesh(tube(RO,rockCol),outerM),inner=new THREE.Mesh(tube(RI,innerCol),innerM);
 outer.castShadow=true;outer.receiveShadow=true;inner.receiveShadow=true;inner.castShadow=false;caster(outer);
 // mouths: rock collars joining the inner tube to the outer shell
 const collar=[];for(const i of[0,N]){const pos=[],idx=[];const v=new V();for(let j=0;j<=RAD;j++){const a=j/RAD*Math.PI*2;ringPt(i,a,RI[i],v);pos.push(v.x,v.y,v.z);ringPt(i,a,RO[i],v);pos.push(v.x,v.y,v.z);}
  for(let j=0;j<RAD;j++){const a=j*2;idx.push(a,a+1,a+2,a+2,a+1,a+3);}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();paint(g,0x4a4442);
  const m=new THREE.Mesh(g,wmat(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95,side:THREE.DoubleSide}),{caus:.8,key:'caveC'}));m.receiveShadow=true;collar.push(m);}
 const group=new THREE.Group();group.add(outer,inner,...collar);
 // glow worms on the ceiling and a scatter of stalactites; glowing mushrooms on the floor around the chamber
 const glowM=wmat(new THREE.MeshStandardMaterial({vertexColors:true,emissive:0xffffff,roughness:.4}),{caus:0,key:'caveGlow',emis:'totalEmissiveRadiance=vColor*vColor*(1.6+.9*sin(uTime*1.7+vWP.x*1.3+vWP.z*.7));'});
 const dot=new THREE.SphereGeometry(.11,6,4),stal=new THREE.ConeGeometry(.35,2.2,6,3);stal.rotateX(Math.PI);stal.translate(0,-1.1,0);paint(stal,0x5a5450);
 const mush=(()=>{const cap=new THREE.SphereGeometry(.5,12,6,0,Math.PI*2,0,Math.PI*.5);cap.scale(1,.55,1);cap.translate(0,.9,0);const st=new THREE.CylinderGeometry(.09,.14,.9,6);st.translate(0,.45,0);
  const g=new THREE.BufferGeometry();const a=cap.toNonIndexed(),b=st.toNonIndexed();const P=new Float32Array([...a.attributes.position.array,...b.attributes.position.array]);g.setAttribute('position',new THREE.BufferAttribute(P,3));
  const col=new Float32Array(P.length);for(let i=0;i<P.length/3;i++){const yy=P[i*3+1];const k=yy>.85?1:.25;col[i*3]=k;col[i*3+1]=k;col[i*3+2]=k;}g.setAttribute('color',new THREE.BufferAttribute(col,3));g.computeVertexNormals();return g;})();
 const nD=420,nS=70,nM=40;const dots=new THREE.InstancedMesh(dot,glowM,nD),stals=new THREE.InstancedMesh(stal,wmat(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.8}),{caus:.2,key:'stal'}),nS),mushes=new THREE.InstancedMesh(mush,glowM,nM);
 const o=new THREE.Object3D(),v=new V(),cc=new THREE.Color();const GC=[0x6affe0,0x80c8ff,0xb0ff80];
 for(let k=0;k<nD;k++){const i=4+(R()*(N-8)|0),a=Math.PI*(.18+R()*.64);ringPt(i,a,RI[i]*.96,v);o.position.copy(v);o.scale.setScalar(.6+R()*1.2);o.rotation.set(0,0,0);o.updateMatrix();dots.setMatrixAt(k,o.matrix);dots.setColorAt(k,cc.setHex(GC[k%3]).multiplyScalar(.8+R()*.5));}
 for(let k=0;k<nS;k++){const i=6+(R()*(N-12)|0),a=Math.PI*(.3+R()*.4);ringPt(i,a,RI[i]*.95,v);o.position.copy(v);o.rotation.set((R()-.5)*.3,R()*6,(R()-.5)*.3);o.scale.set(.6+R()*.8,.5+R()*1.3,.6+R()*.8);o.updateMatrix();stals.setMatrixAt(k,o.matrix);stals.setColorAt(k,cc.setRGB(1,1,1));}
 const mushSpots=[];for(let k=0;k<nM;k++){const i=(N*(.3+R()*.45))|0;const a=Math.PI*(1.15+R()*.7);ringPt(i,a,RI[i]*.7,v);v.y=heightAt(v.x,v.z)-.05;o.position.copy(v);o.rotation.set((R()-.5)*.3,R()*6,(R()-.5)*.3);o.scale.setScalar(.6+R()*1.4);o.updateMatrix();mushes.setMatrixAt(k,o.matrix);mushes.setColorAt(k,cc.setHex([0x60e8ff,0xa070ff,0x60ffb0][k%3]));mushSpots.push(v.clone());}
 group.add(dots,stals,mushes);stals.castShadow=false;
 // the air pocket: a silvery, rippling ceiling of trapped air in the chamber
 const ci=Math.round(N*chamberT),cen=C[ci].clone();const roofY=cen.y+RI[ci]*.86*.78;
 const airM=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{uTime:{value:0}},
  vertexShader:'varying vec2 vP;void main(){vP=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform float uTime;varying vec2 vP;void main(){float r=length(vP);float w=sin(vP.x*2.1+uTime*1.3)*sin(vP.y*1.7-uTime*1.1)+sin((vP.x+vP.y)*3.3+uTime*2.)*.5;float e=smoothstep(4.6,3.2,r);vec3 c=mix(vec3(.3,.55,.62),vec3(.85,.97,1.),smoothstep(.2,1.,.5+.5*w));gl_FragColor=vec4(c*(.6+.35*w),e*(.38+.22*w));}'});
 const air=new THREE.Mesh(new THREE.CircleGeometry(4.8,40),airM);air.rotation.x=Math.PI/2;air.position.set(cen.x,roofY,cen.z);group.add(air);
 scene.add(group);
 const lo=new V(1e9,1e9,1e9),hi=new V(-1e9,-1e9,-1e9);for(let i=0;i<=N;i++){lo.min(C[i]);hi.max(C[i]);}lo.subScalar(14);hi.addScalar(14);
 const near=p=>p.x>lo.x&&p.x<hi.x&&p.z>lo.z&&p.z<hi.z&&p.y>lo.y-8&&p.y<hi.y+8;
 const _d=new V();
 /* nearest centre-line sample, with the point's offset in the ring frame (side, up) */
 function locate(p){let bi=0,bd=1e18;for(let i=0;i<=N;i+=3){const d=C[i].distanceToSquared(p);if(d<bd){bd=d;bi=i;}}for(let i=Math.max(0,bi-3);i<=Math.min(N,bi+3);i++){const d=C[i].distanceToSquared(p);if(d<bd){bd=d;bi=i;}}
  _d.copy(p).sub(C[bi]);const along=_d.dot(T[bi]),ds=_d.dot(S[bi]),du=_d.dot(Up[bi])/.86;return{i:bi,along,ds,du,e:Math.hypot(ds,du)};}
 return{group,C,RI,RO,N,air,mushSpots,cen,roofY,mouths:[C[0].clone(),C[N].clone()],
  sample(t,a,k=.85){const i=Math.round(cl(t,0,1)*N);return ringPt(i,a,RI[i]*k,new V());},
  floorAt(t){const i=Math.round(cl(t,0,1)*N);const p=C[i].clone();p.y=heightAt(p.x,p.z);return p;},
  /* 0 outside .. 1 deep inside the tunnel */
  inside(p){if(!near(p))return 0;const L=locate(p);if((L.i===0&&L.along<0)||(L.i===N&&L.along>0))return 0;if(L.e>RI[L.i])return 0;const ends=Math.min(L.i,N-L.i);return sm(2,14,ends)*sm(RI[L.i],RI[L.i]*.6,L.e);},
  inAir(p){return Math.hypot(p.x-cen.x,p.z-cen.z)<4.2&&p.y>roofY-1.4&&p.y<roofY+3;},
  collide(p,r){if(!near(p))return false;const L=locate(p);if((L.i===0&&L.along<-.2)||(L.i===N&&L.along>.2))return false;const ri=RI[L.i]*.9,ro=RO[L.i]*1.05;
   if(L.e<ri-r||L.e<1e-3)return false;const mid=(ri+ro)/2;const tgt=L.e<mid?ri-r:ro+r;if(L.e>=ro+r)return false;const k=tgt/L.e;const ds=L.ds*k,du=L.du*k;
   const i=L.i;p.copy(C[i]).addScaledVector(T[i],L.along).addScaledVector(S[i],ds).addScaledVector(Up[i],du*.86);return true;},
  update(t){airM.uniforms.uTime.value=t;}};}
