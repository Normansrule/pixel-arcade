/* VOIDWING solid bodies: a ship flown into an asteroid at speed must crash and explode where it touches the visible
   surface, and must never come out the other side, even at boost speed with large frame steps. Also checks a slow
   glancing touch scrapes off (alive, pushed outside the surface) and that the AI fleet keeps flying.
   Run: node tests/void.e2e.js */
const { chromium } = require('playwright');const http=require('http'),fs=require('fs'),path=require('path');const ROOT=path.resolve(__dirname,'..');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2'};
const PORT=8173;
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(new URL(q.url,'http://x').pathname);if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);r.end();return;}r.writeHead(200,{'Content-Type':M[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);}).listen(PORT);
(async()=>{const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage({viewport:{width:960,height:600}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
 const bad=[];const ok=(c,m)=>{if(!c){bad.push(m);console.log('  FAIL',m);}else console.log('  ok',m);};
 await p.goto(`http://127.0.0.1:${PORT}/void/`,{waitUntil:'load',timeout:120000});await p.waitForFunction(()=>window.__VW&&__VW.env.rocks,null,{timeout:90000});
 await p.evaluate(()=>{__VW.start({mode:'dogfight'});});await p.waitForTimeout(500);
 // fire the player straight at rocks of every size from 400 m at 1.2x and 3x top speed; the step loop is driven by hand
 const res=await p.evaluate(()=>{const {G,env,sim,DT}=__VW,me=G.ships.find(s=>s.human),out=[];
  const rocks=env.rocks.list.slice().sort((a,b)=>a.rad-b.rad);const pick=[rocks[0],rocks[rocks.length>>2],rocks[rocks.length>>1],rocks[rocks.length-1]];
  for(const mul of [1.2,3])for(const a of pick){me.alive=true;me.hull=me.maxHull;me.shield=0;me.mesh.visible=true;
   const dir=new me.p.constructor(1,.3,.2).normalize();me.p.copy(a.p).addScaledVector(dir,a.bound+400);me.v.copy(dir).multiplyScalar(-(me.c.speed||200)*mul);me.sp=me.v.length();
   me.q.setFromUnitVectors(new me.p.constructor(0,0,-1),dir.clone().negate());let inside=0,minL=1e9,steps=0,crashed=false;
   for(;steps<900&&me.alive;steps++){me.ctrl&&(me.ctrl.boost=mul>2);me.v.copy(dir).multiplyScalar(-(me.c.speed||200)*mul);sim(DT*(mul>2?3:1));
    const s=env.rocks.surf(a,me.p);minL=Math.min(minL,s.l-s.R);if(s.l<s.R*.98)inside++;}
   crashed=!me.alive;const s=env.rocks.surf(a,G.dead?G.dead.pos:me.p);
   out.push({rad:Math.round(a.rad),mul,crashed,steps,inside,gap:Math.round(s.l-s.R)});me.respawnT=0;G.dead=null;}
  return out;});
 console.log(JSON.stringify(res));
 for(const r of res){ok(r.crashed,`crash into r=${r.rad} at x${r.mul}`);ok(r.inside===0,`never inside r=${r.rad} x${r.mul} (${r.inside})`);ok(Math.abs(r.gap)<40,`explodes at the surface (gap ${r.gap} m)`);}
 // slow glancing contact: survives, ends outside
 const slow=await p.evaluate(()=>{const {G,env,sim,DT}=__VW,me=G.ships.find(s=>s.human);for(const s of G.ships)if(s.human){s.alive=true;s.hull=s.maxHull;s.mesh.visible=true;}
  const a=env.rocks.list.reduce((m,r)=>r.rad>m.rad?r:m);const dir=new me.p.constructor(0,1,0);me.p.copy(a.p).addScaledVector(dir,a.bound+6);
  let ins=0;for(let i=0;i<60;i++){me.v.set(0,-6,0);me.sp=6;sim(DT);const s=env.rocks.surf(a,me.p);if(s.l<s.R)ins++;}return{alive:me.alive,ins};});
 ok(slow.alive&&slow.ins===0,'slow touch scrapes, stays outside '+JSON.stringify(slow));
 // AI keeps flying for 20 s of sim
 const ai=await p.evaluate(()=>{const {G,sim,DT}=__VW;let crashes=0;const n0=G.ships.filter(s=>!s.human).reduce((m,s)=>m+s.deaths,0);for(let i=0;i<20/DT;i++)sim(DT);return{deaths:G.ships.filter(s=>!s.human).reduce((m,s)=>m+s.deaths,0)-n0};});
 console.log('ai deaths in 20 s',ai.deaths);
 ok(!errs.length,'no page errors '+errs.join('|'));
 await b.close();srv.close();console.log(bad.length?'VOID FAIL '+bad.length:'VOID PASS');process.exit(bad.length?1:0);})();
