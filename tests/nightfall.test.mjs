// NIGHTFALL undead check (no browser): every Blender body type decodes and skins onto a corpse, the AI walks it toward a
// survivor without NaN, a leg shot away makes it crawl, and every kind of death settles on the ground and dissolves.
//   node tests/nightfall.test.mjs
import * as THREE from '../vendor/three.module.min.js';
import {UNDEAD} from '../js/chars3d/undead.js';
import {buildCorpse,KINDS} from '../zombies/corpse.js';
import {Zombie,ZT} from '../zombies/undead.js';
const V=THREE.Vector3;let fails=0;const ok=(c,m)=>{if(!c){fails++;console.log('FAIL',m);}};
const BONES=['hips','spine','chest','neck','head','jaw','shL','elL','haL','shR','elR','haR','thL','knL','ftL','thR','knR','ftR'];
for(const k of KINDS){ok(BONES.every(b=>UNDEAD[k][b]),k+' has every part');const c=buildCorpse(k);const n=c.mesh.geometry.attributes.position.count;
 ok(n>1500&&n<12000,k+' vertex count '+n);const col=c.mesh.geometry.attributes.color.array;ok(col.every(Number.isFinite),k+' colours finite');
 const box=new THREE.Box3().setFromBufferAttribute(c.mesh.geometry.attributes.position);ok(box.max.y>1.6&&box.max.y<2.1&&box.min.y>-.12&&box.min.y<.1,k+' stands 1.7-2 m tall ('+box.min.y.toFixed(2)+'..'+box.max.y.toFixed(2)+')');}
// a tiny stand-in for the game: an open field with one survivor
const map={idx:(x,z)=>x<0||z<0||x>=40||z>=40?-1:(z|0)*40+(x|0),collide(){return false;},floorAt:()=>0,los:()=>true,blocked:()=>false,descend:()=>false,windows:[],areas:[]};
const fx={dirt(){},crumble(){},smoke:{emit(){}},sparks:{burst(){}},debris:{add(m,v,w,l,o){o&&o.done&&o.done();}},blood(){},pool(){}};
const player={pos:new V(20,0,20),y:0,downed:false};let hurt=0;
const G={map,fx,player,fieldP:null,fieldA:null,targets:()=>[player],hurt:()=>{hurt++;},time:0};
for(const type of Object.keys(ZT)){const z=new Zombie(type,{hp:500,speed:type==='runner'||type==='lurker'?4:1.2,dmg:40,pos:new V(10,0,10),state:'chase'},G);
 const d0=z.pos.distanceTo(player.pos);for(let i=0;i<120;i++)z.update(1/30,G);
 ok([z.pos.x,z.pos.z,z.yaw].every(Number.isFinite),type+' moves without NaN');ok(z.pos.distanceTo(player.pos)<d0-.5,type+' closes in ('+d0.toFixed(1)+' -> '+z.pos.distanceTo(player.pos).toFixed(1)+')');
 for(const s of z.spheres())ok(Number.isFinite(s.p.x+s.p.y+s.p.z),type+' hit sphere '+s.part+' finite');
 if(type!=='boss'){z.damage(G,z.hpMax*.45,'legL','bullet',new V(0,0,1));ok(z.crawl,type+' crawls after losing a leg');for(let i=0;i<60;i++)z.update(1/30,G);ok(Number.isFinite(z.pos.x),type+' crawls without NaN');
  ok(z.center().y<.8,type+' crawler is low to the ground');}
 for(const [kind,part] of [['bullet','head'],['bullet','body'],['splash','body']]){const y=new Zombie(type,{hp:300,speed:1,dmg:40,pos:new V(5,0,5),state:'chase'},G);y.update(1/30,G);
  y.damage(G,9999,part,kind,new V(1,0,0));ok(!y.alive,type+' dies to '+kind+' '+part);for(let i=0;i<180&&!y.gone;i++)y.update(1/30,G);
  ok(y.gone,type+' '+kind+' corpse dissolves');ok(y.root.position.y>-.1&&y.root.position.y<1,type+' '+kind+' corpse rests on the ground ('+y.root.position.y.toFixed(2)+')');}}
if(fails){console.log(fails+' check(s) failed');process.exit(1);}else console.log('nightfall undead: every body type builds, walks, crawls and falls cleanly');
