// Shared Blender-made hands and boots (tools/blender/bodykit.py -> js/chars3d/body.js) with baked ambient occlusion.
// makeHand(side,colour): wrist at the origin, hanging down -y, hand length 1, side 1 = left, -1 = right (palm faces the body).
// makeBoot(colour,soleColour): ankle at the origin, toe toward +z, foot length about 1.
import * as THREE from '../vendor/three.module.min.js';
import {BODY} from './chars3d/body.js';
import {LIMB} from './chars3d/limbs.js';
import {geo,mat} from './head3d.js';
export function makeHand(side,col,o={}){const m=new THREE.Mesh(geo(side>0?BODY.handL:BODY.handR,'acc'),mat('body',col,{r:o.r??.6}));m.castShadow=true;return m;}
export function makeBoot(col,sole=0x1e1612,o={}){const g=new THREE.Group();const b=new THREE.Mesh(geo(BODY.boot,'acc'),mat('body',col,{r:o.r??.62}));const s=new THREE.Mesh(geo(BODY.sole,'acc'),mat('body',sole,{r:.85}));
 b.castShadow=s.castShadow=true;g.add(b,s);return g;}
// geometry with the colour baked into its vertex colours (AO x colour), for rigs that merge parts into one vertex-coloured mesh
const TINT=new Map();
const part=name=>BODY[name]||LIMB[name];
export function kitPart(name,col){const key=name+col;if(TINT.has(key))return TINT.get(key);const g=geo(part(name),'acc').clone(),c=new THREE.Color(col),a=g.attributes.color;
 for(let i=0;i<a.count;i++)a.setXYZ(i,a.getX(i)*c.r,a.getY(i)*c.g,a.getZ(i)*c.b);TINT.set(key,g);return g;}
export const kitGeo=name=>geo(part(name),'acc');
// Sculpted limb segments (tools/blender/limbkit.py -> js/chars3d/limbs.js): uarm, farm, thigh, shin (bare or tight) and
// sleeve, pant, pantL (cloth with folds and a cuff). Each hangs from its top joint at the origin down to y = -1 with
// radius R at the top: limbScale(name,len,r) gives the [sx,sy,sz] that makes it len long and r thick.
export const limbScale=(name,len,r)=>{const k=r/LIMB[name].R;return[k,len,k];};
/* a fresh (unshared) limb geometry already scaled, for rigs that bake transforms into merged meshes */
export function limbGeo(name,len,r){const[sx,sy,sz]=limbScale(name,len,r);const g=geo(LIMB[name],'acc').clone().scale(sx,sy,sz);
 // wrap-around UVs (around the limb, then down it) so tiled cloth and leather textures follow the surface
 const p=g.attributes.position,uv=new Float32Array(p.count*2);for(let i=0;i<p.count;i++){uv[i*2]=(Math.atan2(p.getX(i),p.getZ(i))/(2*Math.PI)+.5)*2;uv[i*2+1]=-p.getY(i)*3;}
 g.setAttribute('uv',new THREE.BufferAttribute(uv,2));return g;}
