// Pixel Arcade: Blender-made hard-surface armour (tools/blender/armorkit.py -> js/chars3d/armor.js) for the shooter worlds.
// armorGeo(name) gives a fresh geometry in metres (three.js axes, front +z) with baked ambient occlusion in the colour
// attribute and box-projected UVs, so the worlds' tiled panel and normal maps wrap the plates at a steady density.
import * as THREE from '../vendor/three.module.min.js';
import {ARMOR} from './chars3d/armor.js';
import {geo} from './head3d.js';
export const ARMOR_PARTS=Object.keys(ARMOR);
export function armorGeo(name,uvScale=3){const d=ARMOR[name],g=geo(d,'acc').clone().scale(d.S,d.S,d.S);
 const p=g.attributes.position,n=g.attributes.normal,uv=new Float32Array(p.count*2);
 for(let i=0;i<p.count;i++){const ax=Math.abs(n.getX(i)),ay=Math.abs(n.getY(i)),az=Math.abs(n.getZ(i));let u,v;
  if(ay>=ax&&ay>=az){u=p.getX(i);v=p.getZ(i);}else if(ax>=az){u=p.getZ(i);v=p.getY(i);}else{u=p.getX(i);v=p.getY(i);}
  uv[i*2]=u*uvScale;uv[i*2+1]=v*uvScale;}
 g.setAttribute('uv',new THREE.BufferAttribute(uv,2));return g;}
/* give a merged geometry a white colour attribute when it has none, so one vertex-coloured material serves both the
   baked Blender parts and plain primitives merged on another bone */
export function withCol(g){if(!g.attributes.color){const c=new Float32Array(g.attributes.position.count*3).fill(1);g.setAttribute('color',new THREE.BufferAttribute(c,3));}return g;}
/* bake a colour into a kit geometry's ambient-occlusion colours (for worlds that merge vertex-coloured parts) */
export function tint(g,col){g=g.clone();const c=new THREE.Color(col),a=g.attributes.color;if(!a)return g;for(let i=0;i<a.count;i++)a.setXYZ(i,a.getX(i)*c.r,a.getY(i)*c.g,a.getZ(i)*c.b);return g;}
