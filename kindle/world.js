// KINDLEWILD — the island: a seeded heightmap with five biomes (Saltglass Shore, Hearthmeadow, Whisperwood, Greyback
// Ridge, Cinderfields) and a smoking crater, a living sky with sun, moon and stars, an animated sea, wind-blown grass
// around the player, and every gatherable thing (trees, rocks, ember ore, berry bushes, fibre tufts) as instanced
// resource nodes that can be harvested and grow back.
import * as THREE from '../vendor/three.module.min.js';
import { Sky } from '../vendor/jsm/objects/Sky.js';
import { SimplexNoise } from '../vendor/jsm/math/SimplexNoise.js';

export const SIZE = 300, HALF = SIZE / 2, SEA = 0;
const mulberry = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const rnd = mulberry(4821);
const NZ = new SimplexNoise({ random: rnd });
const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const fbm = (x, z, o = 4, f = 1) => { let s = 0, a = 1, n = 0; for (let i = 0; i < o; i++) { s += NZ.noise(x * f, z * f) * a; n += a; a *= .5; f *= 2.03; } return s / n; };

export const VOLCANO = { x: 76, z: -80, r: 64, h: 40, crater: 12 };
export const START = { x: -18, z: 46 };
/* ground height (sea level 0) */
function hExact(x, z) {
  const d = Math.hypot(x, z) / HALF, warp = fbm(x * .006 + 7, z * .006 - 3, 3) * .22;
  const mask = sm(1.0, .62, d + warp);
  let h = -6 + mask * 9 + fbm(x * .012, z * .012, 5) * 5 * mask + fbm(x * .04, z * .04, 3) * 1.1 * mask;
  // Greyback Ridge to the north-west
  const ridge = sm(-10, -90, z + x * .25) * sm(1.0, .5, d) * (12 + 10 * Math.abs(fbm(x * .02 + 30, z * .02, 4)));
  h += ridge;
  // the volcano and its crater
  const vd = Math.hypot(x - VOLCANO.x, z - VOLCANO.z);
  const cone = VOLCANO.h * Math.pow(sm(VOLCANO.r, 4, vd), 1.15);
  const bowl = sm(VOLCANO.crater + 3, VOLCANO.crater - 7, vd) * 9;
  h += cone - bowl + fbm(x * .05, z * .05, 2) * 1.2 * sm(VOLCANO.r, 10, vd);
  // the meadow around the start is gentle
  const sd = Math.hypot(x - START.x, z - START.z);
  h = h * (1 - .55 * sm(40, 6, sd)) + 3.2 * sm(40, 6, sd);
  return h;
}
export function moisture(x, z) { return fbm(x * .009 + 50, z * .009 + 90, 3); }
function biomeExact(x, z, h) {
  const vd = Math.hypot(x - VOLCANO.x, z - VOLCANO.z);
  if (vd < VOLCANO.crater + 4) return 'crater';
  if (vd < VOLCANO.r * .95) return 'ash';
  if (h < 1.7) return 'beach';
  if (h > 11 || (z + x * .25 < -40 && h > 7)) return 'highland';
  if (moisture(x, z) > .12 && Math.hypot(x - START.x, z - START.z) > 26) return 'forest';
  return 'meadow';
}
/* everything in the game asks the island through a 1 m grid built once at load: bilinear height, nearest biome */
const GR = 1, GN = SIZE / GR + 1, HG = new Float32Array(GN * GN), BG = new Uint8Array(GN * GN);
export const BIOME_IDS = ['beach', 'meadow', 'forest', 'highland', 'ash', 'crater'];
for (let j = 0; j < GN; j++) for (let i = 0; i < GN; i++) { const x = -HALF + i * GR, z = -HALF + j * GR, h = hExact(x, z); HG[j * GN + i] = h; BG[j * GN + i] = BIOME_IDS.indexOf(biomeExact(x, z, h)); }
export function terrainH(x, z) {
  const fx = (x + HALF) / GR, fz = (z + HALF) / GR; if (!(fx >= 0 && fz >= 0 && fx < GN - 1 && fz < GN - 1)) return -8;
  const i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, k = j * GN + i;
  return (HG[k] * (1 - u) + HG[k + 1] * u) * (1 - v) + (HG[k + GN] * (1 - u) + HG[k + GN + 1] * u) * v;
}
export function biomeAt(x, z) { const i = Math.round((x + HALF) / GR), j = Math.round((z + HALF) / GR); if (i < 0 || j < 0 || i >= GN || j >= GN) return 'beach'; return BIOME_IDS[BG[j * GN + i]]; }
export const inBounds = (x, z) => Math.hypot(x, z) < HALF - 8;
export const walkable = (x, z) => terrainH(x, z) > -.6;

/* ---------------- colours ---------------- */
const C = c => new THREE.Color(c);
const COL = {
  sand: C(0xe8d4a6), wetsand: C(0xc8b088), meadow: C(0x7ab84a), meadow2: C(0xa8c85a), forest: C(0x3e7a34), forest2: C(0x2e5a2a),
  rock: C(0x8a8478), rock2: C(0x6a665e), snow: C(0xf0f4f8), ash: C(0x4a3a36), ash2: C(0x2a2220), lava: C(0xff5a1a), dirt: C(0x8a6a48),
};
function groundColor(x, z, h, nrmY, out) {
  const b = biomeAt(x, z, h), n = fbm(x * .08, z * .08, 2), n2 = fbm(x * .3, z * .3, 1);
  if (b === 'beach') out.copy(COL.wetsand).lerp(COL.sand, sm(-.4, 1.2, h));
  else if (b === 'meadow') out.copy(COL.meadow).lerp(COL.meadow2, sm(-.4, .6, n)).multiplyScalar(.92 + n2 * .08);
  else if (b === 'forest') out.copy(COL.forest).lerp(COL.forest2, sm(-.3, .6, n)).lerp(COL.dirt, sm(.45, .8, n2) * .35);
  else if (b === 'highland') out.copy(COL.meadow).lerp(COL.rock, sm(9, 16, h)).lerp(COL.snow, sm(24, 30, h + n * 3) * .9);
  else if (b === 'ash' || b === 'crater') out.copy(COL.ash).lerp(COL.ash2, sm(-.2, .6, n)).lerp(COL.meadow, sm(VOLCANO.r * .7, VOLCANO.r * .95, Math.hypot(x - VOLCANO.x, z - VOLCANO.z)) * .6);
  // steep slopes show rock
  out.lerp(b === 'ash' || b === 'crater' ? COL.ash2 : COL.rock2, sm(.86, .66, nrmY) * .85);
  // blend biome edges a little with neighbours' noise
  return out;
}

/* ---------------- build ---------------- */
export function buildWorld(scene, renderer, gfx) {
  const W = { nodes: [], kinds: {}, lights: [] };
  // terrain
  const N = gfx >= 2 ? 300 : gfx === 1 ? 150 : 100;
  const g = new THREE.PlaneGeometry(SIZE, SIZE, N, N); g.rotateX(-Math.PI / 2);
  const P = g.attributes.position.array, cols = new Float32Array(P.length);
  for (let i = 0; i < P.length; i += 3) P[i + 1] = terrainH(Math.min(HALF - .001, P[i]), Math.min(HALF - .001, P[i + 2]));
  g.computeVertexNormals(); const Nn = g.attributes.normal.array, tc = new THREE.Color();
  for (let i = 0; i < P.length; i += 3) { groundColor(P[i], P[i + 2], P[i + 1], Nn[i + 1], tc); cols[i] = tc.r; cols[i + 1] = tc.g; cols[i + 2] = tc.b; }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  const tmat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .93, metalness: 0 });
  // fine ground detail: a little noise in the shading so large slopes are not flat colour; lava glows in the crater
  W.lavaT = { value: 0 };
  tmat.onBeforeCompile = sh => {
    sh.uniforms.uLT = W.lavaT;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWp=(modelMatrix*vec4(transformed,1.)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vWp;uniform float uLT;float hh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{float n=vn(vWp.xz*1.7)*.6+vn(vWp.xz*6.)*.4;diffuseColor.rgb*=.86+n*.24;}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{float vd=length(vWp.xz-vec2(${VOLCANO.x.toFixed(1)},${VOLCANO.z.toFixed(1)}));float lava=smoothstep(4.5,2.5,vd);float crk=pow(max(0.,1.-abs(vn(vWp.xz*.45)*2.-1.)),14.)*smoothstep(${(VOLCANO.crater - 1).toFixed(1)},4.,vd)*smoothstep(${(terrainH(VOLCANO.x, VOLCANO.z) + 3).toFixed(1)},${(terrainH(VOLCANO.x, VOLCANO.z) + .5).toFixed(1)},vWp.y);lava=max(lava,crk*.6);
 totalEmissiveRadiance+=vec3(1.,.36,.08)*lava*(1.2+.6*sin(vWp.x*.7+vWp.z*.5));
 // lava rivulets running down the cone from the rim
 vec2 dv=vWp.xz-vec2(${VOLCANO.x.toFixed(1)},${VOLCANO.z.toFixed(1)});float ang=atan(dv.y,dv.x);float wob=vn(vWp.xz*.06)*2.2+vn(vWp.xz*.21)*.5;
 float riv=pow(max(0.,1.-abs(sin(ang*4.5+wob))),26.)*smoothstep(${(VOLCANO.crater + 1).toFixed(1)},${(VOLCANO.crater + 5).toFixed(1)},vd)*smoothstep(${(VOLCANO.r * .75).toFixed(1)},${(VOLCANO.r * .3).toFixed(1)},vd);
 float flow=.65+.35*sin(vd*.8-uLT*2.+ang*3.);totalEmissiveRadiance+=vec3(1.,.32,.06)*riv*flow*1.6;
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.12,.06,.04),riv*.8);}`);
  };
  const terrain = new THREE.Mesh(g, tmat); terrain.receiveShadow = true; scene.add(terrain); W.terrain = terrain;

  // sea depth from the height grid: turquoise shallows over sand, foam where the waves reach the beach
  const DN = GN, dd = new Uint8Array(DN * DN); for (let i = 0; i < DN * DN; i++) dd[i] = Math.round(Math.max(0, Math.min(1, -HG[i] / 10)) * 255);
  const depthTex = new THREE.DataTexture(dd, DN, DN, THREE.RedFormat, THREE.UnsignedByteType); depthTex.magFilter = depthTex.minFilter = THREE.LinearFilter; depthTex.needsUpdate = true;
  // sea
  const sg = new THREE.PlaneGeometry(1400, 1400, 1, 1); sg.rotateX(-Math.PI / 2);
  const sea = new THREE.Mesh(sg, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: true,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uT: { value: 0 }, uSun: { value: new THREE.Vector3(0, 1, 0) }, uDay: { value: 1 }, uDeep: { value: new THREE.Color(0x0a3a58) }, uMid: { value: new THREE.Color(0x137f9e) }, uShallow: { value: new THREE.Color(0x4fe0cf) }, uDepth: { value: depthTex } }]),
    vertexShader: `varying vec3 vW;\n#include <fog_pars_vertex>\nvoid main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vec4 mvPosition=viewMatrix*w;gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}`,
    fragmentShader: `uniform float uT,uDay;uniform vec3 uSun,uDeep,uMid,uShallow;uniform sampler2D uDepth;varying vec3 vW;\n#include <fog_pars_fragment>
float hh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}
float wv(vec2 p){return vn(p*.35+uT*vec2(.3,.2))+vn(p*.9-uT*vec2(.2,.5))*.5+vn(p*2.3+uT*vec2(.6,-.4))*.18;}
void main(){vec2 p=vW.xz;float e=.5;
 float h0=wv(p),hx=wv(p+vec2(e,0)),hz=wv(p+vec2(0,e));
 vec3 n=normalize(vec3((h0-hx)*.9,1.,(h0-hz)*.9));vec3 v=normalize(cameraPosition-vW);float fr=pow(1.-max(dot(n,v),0.),4.);
 vec2 uv=(p+${HALF.toFixed(1)})/${SIZE.toFixed(1)};float dep=(uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.)?10.:texture2D(uDepth,uv).r*10.;
 vec3 col=mix(uShallow,uMid,smoothstep(.2,2.6,dep));col=mix(col,uDeep,smoothstep(2.6,9.,dep));col*=(.3+.7*uDay);
 vec3 sky=mix(vec3(.55,.72,.9),vec3(.08,.12,.22),1.-uDay);col=mix(col,sky,fr*.55);
 vec3 hv=normalize(normalize(uSun)+v);col+=vec3(1.,.95,.8)*pow(max(dot(n,hv),0.),160.)*2.2*uDay;
 // surf: bands rolling toward the beach in the shallows, plus scattered whitecaps further out
 float band=sin(dep*6.-uT*1.6+vn(p*.4)*3.);float surf=smoothstep(.55,1.,band)*smoothstep(1.4,.15,dep)*(.6+.4*vn(p*3.+uT));
 float edge=smoothstep(.22,.0,dep)*(.5+.5*vn(p*4.-uT*.8));float caps=smoothstep(.86,.97,vn(p*1.3+uT*.4))*smoothstep(3.,8.,dep)*.25;
 col+=vec3(.9,.95,1.)*(surf*.55+edge*.8+caps)*(.35+.65*uDay);
 float a=mix(.55,.94,smoothstep(.1,2.2,dep))+fr*.05;a=max(a,edge*.9);
 gl_FragColor=vec4(col,clamp(a,0.,1.));\n#include <fog_fragment>\n}`,
  }));
  sea.position.y = SEA; sea.renderOrder = 1; scene.add(sea); W.sea = sea;

  // sky
  const sky = new Sky(); sky.material.uniforms.gain = { value: .6 }; sky.material.fragmentShader = 'uniform float gain;\n' + sky.material.fragmentShader.replace('gl_FragColor = vec4( retColor, 1.0 );', 'gl_FragColor = vec4( retColor * gain, 1.0 );');
  sky.scale.setScalar(4000); scene.add(sky); W.sky = sky;
  const su = sky.material.uniforms; su.turbidity.value = 3; su.rayleigh.value = 1.3; su.mieCoefficient.value = .004; su.mieDirectionalG.value = .82;
  // stars
  const sp = new Float32Array(1600 * 3); for (let i = 0; i < 1600; i++) { const u = rnd() * 2 - 1, a = rnd() * 6.283, r = Math.sqrt(1 - u * u); sp[i * 3] = Math.cos(a) * r * 1800; sp[i * 3 + 1] = Math.abs(u) * 1800 + 60; sp[i * 3 + 2] = Math.sin(a) * r * 1800; }
  const sgeo = new THREE.BufferGeometry(); sgeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const stars = new THREE.Points(sgeo, new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false })); scene.add(stars); W.stars = stars;
  const moon = new THREE.Mesh(new THREE.SphereGeometry(40, 24, 16), new THREE.MeshBasicMaterial({ color: 0xf4f0e0, fog: false })); scene.add(moon); W.moon = moon;

  // volcano smoke
  // soft billows: camera-facing quads with a procedural puff (no texture), turned to face the camera every frame
  const pg = new THREE.PlaneGeometry(1, 1), smoke = [];
  for (let i = 0; i < 30; i++) { const m = new THREE.Mesh(pg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uOp: { value: .5 }, uCol: { value: new THREE.Color(0x6a625e) }, uSeed: { value: rnd() * 50 } },
    vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform float uOp,uSeed;uniform vec3 uCol;varying vec2 vUv;float hh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}void main(){vec2 c=vUv-.5;float d=length(c)*2.;float n=vn(c*5.+uSeed)*.6+vn(c*11.-uSeed)*.4;float a=smoothstep(1.,.25,d+n*.35-.1)*uOp;if(a<.004)discard;gl_FragColor=vec4(uCol*(.8+n*.35),a);}' }));
    m.userData.t = i / 30; m.renderOrder = 3; scene.add(m); smoke.push(m); }
  W.smoke = smoke;
  // the lava pool lights the crater walls and whoever stands near it
  const lavaL = new THREE.PointLight(0xff6a2a, 70, 34, 1.3); lavaL.position.set(VOLCANO.x, terrainH(VOLCANO.x, VOLCANO.z) + 2.5, VOLCANO.z); scene.add(lavaL); W.lavaLight = lavaL;

  buildNodes(scene, W, gfx);
  W.grass = buildGrass(scene, gfx);
  return W;
}

/* ---------------- resource nodes ---------------- */
// geometry helpers: merged pieces with vertex colours
function colored(geo, c, jitter = 0) { const n = geo.attributes.position.count, a = new Float32Array(n * 3), col = new THREE.Color(c); for (let i = 0; i < n; i++) { const k = 1 - jitter * rnd(); a[i * 3] = col.r * k; a[i * 3 + 1] = col.g * k; a[i * 3 + 2] = col.b * k; } geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); return geo; }
function merge(geos) {
  let n = 0, ni = 0; for (const g of geos) { n += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const P = new Float32Array(n * 3), Nn = new Float32Array(n * 3), Cc = new Float32Array(n * 3), I = new Uint32Array(ni); let o = 0, oi = 0;
  for (const g of geos) { const c = g.attributes.position.count; if (!g.attributes.normal) g.computeVertexNormals(); P.set(g.attributes.position.array, o * 3); Nn.set(g.attributes.normal.array, o * 3); Cc.set(g.attributes.color.array, o * 3);
    if (g.index) { const gi = g.index.array; for (let k = 0; k < gi.length; k++) I[oi + k] = gi[k] + o; oi += gi.length; } else { for (let k = 0; k < c; k++) I[oi + k] = o + k; oi += c; } o += c; }
  const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.BufferAttribute(P, 3)); m.setAttribute('normal', new THREE.BufferAttribute(Nn, 3)); m.setAttribute('color', new THREE.BufferAttribute(Cc, 3)); m.setIndex(new THREE.BufferAttribute(I, 1)); return m;
}
function weld(g) { const p = g.attributes.position, map = new Map(), idx = [], keep = []; for (let i = 0; i < p.count; i++) { const k = Math.round(p.getX(i) * 1e4) + ',' + Math.round(p.getY(i) * 1e4) + ',' + Math.round(p.getZ(i) * 1e4); let j = map.get(k); if (j === undefined) { j = keep.length; map.set(k, j); keep.push(i); } idx.push(j); }
  const P = new Float32Array(keep.length * 3); keep.forEach((i, j) => { P[j * 3] = p.getX(i); P[j * 3 + 1] = p.getY(i); P[j * 3 + 2] = p.getZ(i); }); const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.BufferAttribute(P, 3)); o.setIndex(idx); return o; }
function blob(r, c, x, y, z, sx = 1, sy = 1, sz = 1, detail = 2, bump = .18, smooth = true) {
  const g = smooth ? weld(new THREE.IcosahedronGeometry(r, detail + 1)) : new THREE.IcosahedronGeometry(r, detail), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(p, i), k = 1 + NZ.noise3d(v.x * 2.1 + x * 3, v.y * 2.1 + y * 3, v.z * 2.1 + z) * bump; p.setXYZ(i, v.x * k * sx + x, v.y * k * sy + y, v.z * k * sz + z); }
  g.computeVertexNormals(); return colored(g, c, .12);
}
function trunk(h, r0, r1, c, bend = 0) { const g = new THREE.CylinderGeometry(r1, r0, h, 9, 4); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) + h / 2; p.setY(i, y); p.setX(i, p.getX(i) + bend * (y / h) * (y / h)); } g.computeVertexNormals(); return colored(g, c, .15); }
const GEO = {
  oak: () => merge([trunk(3.2, .42, .26, 0x6a4a32, .2), blob(1.9, 0x4a8a3a, .2, 4.2, 0, 1.2, .9, 1.1), blob(1.5, 0x5a9a42, -1.2, 3.6, .6, 1, .85, 1), blob(1.45, 0x3e7a32, 1.3, 3.7, -.5, 1, .85, 1), blob(1.3, 0x6aaa4a, .3, 5.3, -.3, 1, .8, 1)]),
  pine: () => { const gs = [trunk(2.2, .32, .2, 0x5a3e2a)]; for (let i = 0; i < 4; i++) { const c = new THREE.ConeGeometry(1.9 - i * .38, 2.1, 10, 2); c.translate(0, 2.1 + i * 1.15, 0); const p = c.attributes.position; for (let k = 0; k < p.count; k++) { const y = p.getY(k); p.setY(k, y - (Math.hypot(p.getX(k), p.getZ(k)) > .3 ? .25 : 0) + NZ.noise3d(p.getX(k), y, p.getZ(k)) * .08); } c.computeVertexNormals(); gs.push(colored(c, i % 2 ? 0x2e5a3a : 0x3a6a42, .15)); } return merge(gs); },
  birch: () => merge([trunk(4.2, .26, .16, 0xe8e4dc, -.15), blob(1.3, 0x9ac85a, -.1, 4.6, 0, 1, 1.3, 1), blob(1.0, 0xb8d86a, .6, 4.0, .3, 1, 1.1, 1), blob(.95, 0x8ab84a, -.6, 3.9, -.2, 1, 1.1, 1)]),
  dead: () => { const gs = [trunk(3.4, .34, .12, 0x2a201c, .3)]; for (let i = 0; i < 3; i++) { const b = trunk(1.4, .12, .04, 0x2a201c); b.rotateZ(.9 - i * .9); b.rotateY(i * 2.1); b.translate(0, 2 + i * .45, 0); gs.push(b); } return merge(gs); },
  rock: () => merge([blob(1.1, 0x8a8478, 0, .55, 0, 1.3, .8, 1.1, 2, .32, false), blob(.6, 0x7a766e, .9, .3, .3, 1, .7, 1, 1, .3, false)]),
  ashrock: () => merge([blob(1.0, 0x3a3230, 0, .5, 0, 1.2, .9, 1, 2, .35, false)]),
  ore: () => { const gs = [blob(.95, 0x4a4240, 0, .5, 0, 1.2, .85, 1.1, 2, .3, false)]; for (let i = 0; i < 5; i++) { const c = new THREE.OctahedronGeometry(.32 + rnd() * .2, 0); c.scale(.6, 1.6, .6); c.rotateZ((rnd() - .5) * 1.2); c.rotateX((rnd() - .5) * 1.2); const a = i * 1.26; c.translate(Math.cos(a) * .55, .9 + rnd() * .3, Math.sin(a) * .55); gs.push(colored(c, 0xff8a2a, .1)); } return merge(gs); },
  bush: () => { const gs = [blob(.8, 0x3e8a3a, 0, .65, 0, 1.25, .9, 1.15, 2, .25), blob(.6, 0x4a9a42, .6, .5, .3, 1, .9, 1, 1, .2)]; for (let i = 0; i < 14; i++) { const a = rnd() * 6.28, e = rnd() * 1.2; const b = new THREE.IcosahedronGeometry(.11, 1); b.translate(Math.cos(a) * Math.cos(e) * .95, .65 + Math.sin(e) * .7, Math.sin(a) * Math.cos(e) * .9); gs.push(colored(b, 0x4a3ac8, .2)); } return merge(gs); },
  fiber: () => { const gs = []; for (let i = 0; i < 9; i++) { const b = new THREE.ConeGeometry(.08, 1.4 + rnd() * .5, 4, 1); b.translate(0, .7, 0); b.rotateZ((rnd() - .5) * .5); b.rotateX((rnd() - .5) * .5); b.translate((rnd() - .5) * .5, 0, (rnd() - .5) * .5); gs.push(colored(b, 0xd8c87a, .2)); } return merge(gs); },
};
// what each node kind gives, how many hits it takes, what tool helps, regrow seconds
export const NODE = {
  oak: { give: 'wood', n: 3, hits: 4, tool: 'axe', regrow: 70, r: .7, h: 5 }, pine: { give: 'wood', n: 3, hits: 4, tool: 'axe', regrow: 80, r: .6, h: 5.5 },
  birch: { give: 'wood', n: 2, hits: 3, tool: 'axe', regrow: 60, r: .5, h: 5 }, dead: { give: 'wood', n: 2, hits: 3, tool: 'axe', regrow: 90, r: .5, h: 4 },
  rock: { give: 'stone', n: 3, hits: 4, tool: 'pick', regrow: 80, r: 1.1, h: 1.4 }, ashrock: { give: 'stone', n: 3, hits: 4, tool: 'pick', regrow: 80, r: 1, h: 1.3 },
  ore: { give: 'ore', n: 2, hits: 5, tool: 'pick', need: 'pick', regrow: 120, r: 1, h: 1.6 },
  bush: { give: 'berry', n: 3, hits: 1, regrow: 45, r: .8, h: 1.4, soft: 1 }, fiber: { give: 'fiber', n: 2, hits: 1, regrow: 35, r: .3, h: 1.4, soft: 1 },
};
function buildNodes(scene, W, gfx) {
  const plan = { oak: [], pine: [], birch: [], dead: [], rock: [], ashrock: [], ore: [], bush: [], fiber: [] };
  const tries = 26000;
  for (let i = 0; i < tries; i++) {
    const x = (rnd() - .5) * SIZE * .94, z = (rnd() - .5) * SIZE * .94; if (!inBounds(x, z)) continue;
    const h = terrainH(x, z); if (h < .9) continue; const b = biomeAt(x, z, h), sd = Math.hypot(x - START.x, z - START.z); if (sd < 9) continue;
    const r = rnd(), m = moisture(x, z);
    if (b === 'forest') { if (r < .12) plan[m > .3 ? 'oak' : rnd() < .5 ? 'birch' : 'oak'].push([x, z]); else if (r < .135) plan.bush.push([x, z]); else if (r < .145) plan.fiber.push([x, z]); else if (r < .15) plan.rock.push([x, z]); }
    else if (b === 'meadow') { if (r < .012) plan[rnd() < .6 ? 'oak' : 'birch'].push([x, z]); else if (r < .03) plan.bush.push([x, z]); else if (r < .055) plan.fiber.push([x, z]); else if (r < .062) plan.rock.push([x, z]); }
    else if (b === 'highland') { if (r < .05) plan.pine.push([x, z]); else if (r < .085) plan.rock.push([x, z]); else if (r < .095) plan.ore.push([x, z]); else if (r < .1) plan.fiber.push([x, z]); }
    else if (b === 'ash') { if (r < .02) plan.dead.push([x, z]); else if (r < .05) plan.ashrock.push([x, z]); else if (r < .068) plan.ore.push([x, z]); }
    else if (b === 'beach') { if (r < .008) plan.fiber.push([x, z]); else if (r < .014) plan.rock.push([x, z]); }
  }
  // thin out overlaps
  const taken = []; const ok = (x, z, r) => { for (const t of taken) if ((t[0] - x) ** 2 + (t[1] - z) ** 2 < (r + t[2]) ** 2) return false; return true; };
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, metalness: 0 });
  // tree leaves sway in the wind
  W.seeU = { uP: { value: new THREE.Vector3() } };
  const seeThrough = sh => { sh.uniforms.uP = W.seeU.uP; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSw;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvSw=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uP;varying vec3 vSw;').replace('void main() {', `void main() {
{vec3 c=cameraPosition,d=uP-c;float L=length(d);d/=L;float t=dot(vSw-c,d);float r=length(vSw-c-d*clamp(t,0.,L));
 float k=max(smoothstep(2.6,1.2,length(vSw-c)),t>0.&&t<L-.8?smoothstep(1.9,.9,r):0.);
 ivec2 q=ivec2(mod(gl_FragCoord.xy,4.));int bi=q.x+q.y*4;float B[16]=float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);if(k*1.05>(B[bi]+.5)/16.)discard;}`); };
  mat.onBeforeCompile = sh => { seeThrough(sh); sh.uniforms.uT = W.windT = { value: 0 }; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('#include <begin_vertex>', `#include <begin_vertex>
{vec4 ip=instanceMatrix*vec4(0.,0.,0.,1.);float k=max(0.,transformed.y-2.)*.025;transformed.x+=sin(uT*1.3+ip.x*.3+ip.z*.2)*k;transformed.z+=cos(uT*1.1+ip.z*.3)*k*.7;}`); };
  const oreMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .1, emissive: 0xff5a10, emissiveIntensity: .0 });
  oreMat.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(1.,.45,.1)*smoothstep(.5,.9,vColor.r-vColor.b)*1.4;'); };
  const dummy = new THREE.Object3D();
  for (const [kind, list] of Object.entries(plan)) {
    const info = NODE[kind], keep = []; for (const [x, z] of list) { if (ok(x, z, info.r + .6)) { taken.push([x, z, info.r + .6]); keep.push([x, z]); } }
    if (!keep.length) continue; const geo = GEO[kind]();
    const im = new THREE.InstancedMesh(geo, kind === 'ore' ? oreMat : mat, keep.length); im.castShadow = !info.soft || kind === 'bush'; im.receiveShadow = true;
    keep.forEach(([x, z], i) => {
      const s = (kind === 'fiber' ? .9 : .8) + rnd() * .45, y = terrainH(x, z) - .08, ry = rnd() * 6.28;
      dummy.position.set(x, y, z); dummy.rotation.set(0, ry, 0); dummy.scale.setScalar(s); dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix);
      W.nodes.push({ kind, x, z, y, s, ry, i, im, hp: info.hits, gone: 0, shake: 0, info });
    });
    im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); scene.add(im); W.kinds[kind] = im;
  }
  // a grid for quick neighbour lookups
  W.cell = 8; W.grid = new Map();
  for (const n of W.nodes) { const k = ((n.x / W.cell) | 0) + ',' + ((n.z / W.cell) | 0); if (!W.grid.has(k)) W.grid.set(k, []); W.grid.get(k).push(n); }
  // nodes within r of (x,z): scan the cells (same key as above) that the circle can touch
  W.near = (x, z, r) => { const c = W.cell, out = [], seen = new Set(); for (let dx = -r; dx <= r + c; dx += c) for (let dz = -r; dz <= r + c; dz += c) { const k = (((x + dx) / c) | 0) + ',' + (((z + dz) / c) | 0); if (seen.has(k)) continue; seen.add(k); const L = W.grid.get(k); if (L) for (const n of L) if (!n.gone && (n.x - x) ** 2 + (n.z - z) ** 2 < r * r) out.push(n); } return out; };
  W.setNode = (n, scale) => { dummy.position.set(n.x, n.y, n.z); dummy.rotation.set(n.shake ? Math.sin(n.shake * 40) * .05 * n.shake : 0, n.ry, 0); dummy.scale.setScalar(n.s * scale); dummy.updateMatrix(); n.im.setMatrixAt(n.i, dummy.matrix); n.im.instanceMatrix.needsUpdate = true; };
}

/* ---------------- grass around the player ---------------- */
function buildGrass(scene, gfx) {
  const count = gfx >= 2 ? 26000 : gfx === 1 ? 16000 : 8000, R = gfx >= 2 ? 34 : 26;
  const blade = new THREE.PlaneGeometry(.09, .5, 1, 3); blade.translate(0, .25, 0);
  const p = blade.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / .5; p.setX(i, p.getX(i) * (1 - y * .85)); }
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .9, side: THREE.DoubleSide, vertexColors: false });
  const U = { uT: { value: 0 }, uP: { value: new THREE.Vector2() }, uR: { value: R } };
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT,uR;uniform vec2 uP;attribute vec3 aCol;varying vec3 vCol;varying float vY;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
vec4 ip=instanceMatrix*vec4(0.,0.,0.,1.);float y=position.y/.5;vY=y;vCol=aCol;
float w=sin(uT*1.8+ip.x*.35+ip.z*.22)*.5+sin(uT*3.1+ip.x*.9)*.18;transformed.x+=w*y*y*.28;transformed.z+=w*y*y*.12;
float fade=smoothstep(uR,uR*.7,length(ip.xz-uP));transformed*=fade;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vCol;varying float vY;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=vCol*(.55+.6*vY);');
  };
  const im = new THREE.InstancedMesh(blade, mat, count); im.frustumCulled = false; im.receiveShadow = true;
  const col = new Float32Array(count * 3); im.geometry.setAttribute('aCol', new THREE.InstancedBufferAttribute(col, 3));
  scene.add(im);
  const G = { im, U, R, count, cx: 1e9, cz: 1e9, col, dummy: new THREE.Object3D(), tc: new THREE.Color() };
  G.update = (px, pz, t) => {
    U.uT.value = t; U.uP.value.set(px, pz);
    if (Math.hypot(px - G.cx, pz - G.cz) < 6) return; G.cx = px; G.cz = pz;
    const d = G.dummy; let n = 0; const r2 = mulberry(((px / 6) | 0) * 7919 + ((pz / 6) | 0));
    for (let i = 0; i < count; i++) {
      const a = r2() * 6.283, rr = Math.sqrt(r2()) * R, x = px + Math.cos(a) * rr, z = pz + Math.sin(a) * rr, h = terrainH(x, z), b = biomeAt(x, z, h);
      let s = 0; if (b === 'meadow') s = 1; else if (b === 'forest') s = .8; else if (b === 'highland') s = h < 16 ? .7 : 0; else if (b === 'beach') s = h > 1.2 ? .3 : 0; else if (b === 'ash') s = .15;
      if (r2() > s) { d.scale.setScalar(0); d.position.set(x, -50, z); }
      else { d.position.set(x, h - .03, z); d.rotation.set(0, r2() * 3.14, 0); const k = .55 + r2() * .6; d.scale.set(1, k * (b === 'forest' ? .8 : 1), 1); }
      d.updateMatrix(); im.setMatrixAt(i, d.matrix);
      const c = G.tc.set(b === 'forest' ? 0x4a8a3a : b === 'highland' ? 0x7aa04a : b === 'ash' ? 0x6a5a3a : b === 'beach' ? 0xb8b878 : 0x8ac84a).offsetHSL((r2() - .5) * .04, 0, (r2() - .5) * .1);
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; n++;
    }
    im.instanceMatrix.needsUpdate = true; im.geometry.attributes.aCol.needsUpdate = true;
  };
  return G;
}

/* sky, sun, fog by time of day (0..24) */
export function skyAt(W, hour, LIGHTS, scene) {
  const a = (hour - 6) / 24 * Math.PI * 2, sy = Math.sin(a), sx = Math.cos(a);
  const sunDir = new THREE.Vector3(sx * .8, sy, .45).normalize();
  W.sky.material.uniforms.sunPosition.value.copy(sunDir).multiplyScalar(4000);
  const day = sm(-.12, .25, sy), dusk = sm(.35, 0, Math.abs(sy)) * sm(-.25, .05, sy);
  W.stars.material.opacity = sm(.05, -.25, sy) * .95; W.sky.visible = sy > -.3;
  W.moon.position.copy(sunDir).multiplyScalar(-1500).add(new THREE.Vector3(0, 200, 0)); W.moon.visible = sy < .15;
  LIGHTS.sun.position.copy(LIGHTS.target).add((sy > -.05 ? sunDir : sunDir.clone().negate().setY(Math.abs(sunDir.y) + .3)).normalize().multiplyScalar(60));
  LIGHTS.sun.intensity = sy > -.05 ? 3.0 * day + .2 : .55; LIGHTS.sun.color.setHSL(.09 - dusk * .04, .6 * dusk + .15, .62 + day * .12);
  if (sy <= -.05) LIGHTS.sun.color.setHex(0x9ab0ff);
  LIGHTS.hemi.intensity = .35 + day * 1.25; LIGHTS.hemi.color.setHex(0xc8daf0).lerp(new THREE.Color(0x4a5aa0), 1 - day);
  LIGHTS.hemi.groundColor.setHex(0x6a5a40).lerp(new THREE.Color(0x1a1a2a), 1 - day);
  const fogC = new THREE.Color(0xa8c4e0).lerp(new THREE.Color(0xf0a070), dusk * .7).lerp(new THREE.Color(0x101828), 1 - day);
  scene.fog.color.copy(fogC); if (!W.sky.visible) scene.background = fogC; else scene.background = null;
  W.sea.material.uniforms.uSun.value.copy(sunDir); W.sea.material.uniforms.uDay.value = .25 + day * .75;
  return { day, dusk, sy, night: sy < -.08 };
}
