// Realistic human kit (tools/blender/humankit.py -> js/chars3d/human.js): skeleton, skin weights, meshes and proportions.
// Run: node tests/humans.test.mjs
import {HUMAN,REG} from '../js/chars3d/human.js';
const bad=[];const need=(c,m)=>{if(!c)bad.push(m);};
const B=s=>Buffer.from(s,'base64');
const NAMES=['hips','spine','chest','neck','head','shL','armL','foreL','handL','legL','kneeL','footL','shR','armR','foreR','handR','legR','kneeR','footR'];
for(const[k,H]of Object.entries(HUMAN)){
 need(H.bones.length===19,k+' has 19 bones');for(const n of NAMES)need(H.bones.some(b=>b.n===n),k+' bone '+n);
 H.bones.forEach((b,i)=>need(b.p<i,k+' parent before child '+b.n));
 const by=n=>H.bones.find(b=>b.n===n).h;
 need(H.height>1.5&&H.height<1.9,k+' height '+H.height);
 need(by('head')[1]>by('neck')[1]&&by('neck')[1]>by('chest')[1]&&by('chest')[1]>by('hips')[1]&&by('hips')[1]>by('kneeL')[1]&&by('kneeL')[1]>by('footL')[1],k+' joints stack head to foot');
 need(by('armL')[0]>0&&by('armR')[0]<0&&Math.abs(by('armL')[0]+by('armR')[0])<.01,k+' arms mirrored, left at +x');
 // arms hang at the sides: hand below the shoulder, close to the body
 for(const s of['L','R']){const a=by('arm'+s),h=by('hand'+s);need(a[1]-h[1]>.38&&Math.abs(h[0]-a[0])<.15,k+' arm '+s+' hangs down');}
 need(H.eyes.L[0]>0&&H.eyes.R[0]<0&&H.eyes.L[2]>by('head')[2],k+' eyes face +z');
 for(const lod of['hi','lo']){const m=H[lod],n=m.n;need(B(m.p).length===n*6,k+lod+' positions');const I=n<65536?new Uint16Array(new Uint8Array(B(m.i)).buffer):null;
  need(I&&I.length%3===0&&I.every(v=>v<n),k+lod+' indices in range');const si=B(m.si),sw=B(m.sw);need(si.length===n*4&&sw.length===n*4,k+lod+' skin attributes');
  let ok=true;for(let i=0;i<n;i++){let s=0;for(let q=0;q<4;q++){s+=sw[i*4+q];if(si[i*4+q]>=19)ok=false;}if(Math.abs(s-255)>1)ok=false;}need(ok,k+lod+' weights sum to 1 and name real bones');
  need(B(m.r).every(v=>Object.values(REG).includes(v)),k+lod+' regions');need(m.lo[1]>-.01&&m.lo[1]<.02,k+lod+' stands on the ground');}
 need(H.hi.n>H.lo.n*3,k+' light body is much lighter');}
console.log(bad.length?'FAIL\n '+bad.join('\n '):`humans ok (${Object.keys(HUMAN).length} bodies, ${HUMAN.m.hi.n} / ${HUMAN.m.lo.n} vertices)`);process.exit(bad.length?1:0);
