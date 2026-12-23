/* VANTAGE strike-fighter sim: every mission briefs and runs, every jet and loadout preset hangs real stores, each store type
   releases in flight, radar missiles need a lock, fuel burns and tanks drop, all three views work, and win/lose reach the
   results screen. Run: node tests/jet.e2e.js */
const { chromium } = require('playwright');const http=require('http'),fs=require('fs'),path=require('path');const ROOT=path.resolve(__dirname,'..');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2'};
const PORT=8175;
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(new URL(q.url,'http://x').pathname);if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);r.end();return;}r.writeHead(200,{'Content-Type':M[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);}).listen(PORT);
(async()=>{const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage({viewport:{width:960,height:600}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
 p.on('response',r=>{if(r.status()>=400)errs.push('HTTP '+r.status()+' '+r.url());});
 const bad=[];const ok=(c,m)=>{if(!c){bad.push(m);console.log('  FAIL',m);}else console.log('  ok',m);};
 await p.goto(`http://127.0.0.1:${PORT}/jet/`,{waitUntil:'load',timeout:120000});await p.waitForFunction(()=>window.VANTAGE&&VANTAGE.state==='menu',null,{timeout:90000});
 const step=(n,dt=1/30)=>p.evaluate(([n,dt])=>{for(let i=0;i<n;i++)VANTAGE.step(dt);},[n,dt]);
 // every mission briefs, launches and runs its objective logic with no errors
 for(let mi=0;mi<8;mi++){const r=await p.evaluate(mi=>{VANTAGE.brief({mode:'campaign',mi});VANTAGE.launch();return VANTAGE.G.mission.name;},mi);await step(90);
  const s=await p.evaluate(()=>({obj:document.getElementById('obj').textContent,alive:VANTAGE.G.player.alive,state:VANTAGE.state,res:VANTAGE.G.result,planes:VANTAGE.G.planes.length,sites:VANTAGE.G.sites.length}));
  ok(s.state==='play'&&s.alive&&!s.res&&s.obj.length>8,`${r}: running · ${s.obj} · ${s.planes} aircraft · ${s.sites} sites`);}
 const ffa=await p.evaluate(()=>{VANTAGE.brief({mode:'ffa'});VANTAGE.launch();return VANTAGE.G.planes.length;});await step(60);ok(ffa>3,'free-for-all spawns '+ffa+' aircraft');
 // hangar: each jet, each preset hangs stores that the weapon list reflects, and payload weight slows the jet
 const hg=await p.evaluate(async()=>{const S=await import('./stores.js');const out=[];for(const t of ['kestrel','lancet','warden']){VANTAGE.brief({mode:'campaign',mi:0,plane:t});const pl=VANTAGE.G.player;
   for(const n of Object.keys(S.PRESETS[t])){VANTAGE.setLoad(S.presetLoad(t,n));out.push({t,n,type:pl.type,ws:VANTAGE.weaponsOf().join(' '),thrust:+(pl.s.thrust/pl.base.thrust).toFixed(3),meshes:pl.stores.length});}}return out;});
 for(const h of hg)ok(h.type===h.t&&h.ws.length&&h.meshes>0&&h.thrust<=1,`${h.t} ${h.n}: ${h.ws} · ${h.meshes} stores · thrust x${h.thrust}`);
 const light=hg.find(h=>h.t==='kestrel'&&h.n==='AIR SWEEP'),heavy=hg.find(h=>h.t==='kestrel'&&h.n==='MUD MOVER');ok(heavy.thrust<light.thrust,'bomb load costs more performance than air-to-air load');
 // release every kind of store from the strike preset in flight
 const rel=await p.evaluate(async()=>{const S=await import('./stores.js');VANTAGE.brief({mode:'campaign',mi:0,plane:'kestrel'});VANTAGE.setLoad(S.presetLoad('kestrel','MUD MOVER'));VANTAGE.launch();for(let i=0;i<30;i++)VANTAGE.step(1/30);
   const o=VANTAGE.ord,out={};for(const w of VANTAGE.weaponsOf()){while(VANTAGE.wsel!==w)VANTAGE.cycleWeapon(1);const c0=VANTAGE.countOf(w),b0=o.bombs.length+o.rockets.length+o.missiles.length;VANTAGE.release();for(let i=0;i<20;i++)VANTAGE.step(1/30);
    out[w]={before:c0,after:VANTAGE.countOf(w),ord:o.bombs.length+o.rockets.length+o.missiles.length-b0};}return out;});
 for(const [w,r] of Object.entries(rel))ok(r.after<r.before&&r.ord>0,`release ${w}: ${r.before}→${r.after}, ${r.ord} in flight`);
 // radar missile needs a lock: refused with none, fired once the target sits in the cone long enough
 const lk=await p.evaluate(async()=>{const S=await import('./stores.js');VANTAGE.brief({mode:'campaign',mi:7,plane:'lancet'});VANTAGE.setLoad(S.presetLoad('lancet','LONG REACH'));VANTAGE.launch();const G=VANTAGE.G,pl=G.player,o=VANTAGE.ord;
   while(VANTAGE.wsel!=='lance')VANTAGE.cycleWeapon(1);const ace=G.planes.find(q=>q.name==='SPECTRE');const f=pl.fwd(new pl.p.constructor());ace.p.copy(pl.p).addScaledVector(f,3000);ace.v.copy(pl.v);
   const c0=VANTAGE.countOf('lance');VANTAGE.release();VANTAGE.step(1/30);const c1=VANTAGE.countOf('lance');
   for(let i=0;i<75;i++){ace.p.copy(pl.p).addScaledVector(pl.fwd(new pl.p.constructor()),3000);VANTAGE.step(1/30);}for(let i=0;i<20;i++)VANTAGE.step(1/30);VANTAGE.release();VANTAGE.step(1/30);
   return{c0,c1,c2:VANTAGE.countOf('lance'),homing:o.missiles.filter(m=>m.owner===pl&&m.target===ace).length};});
 ok(lk.c1===lk.c0,'radar missile refused without lock');ok(lk.c2===lk.c0-1&&lk.homing===1,'radar missile fires and guides once locked '+JSON.stringify(lk));
 // fuel: burner drinks fuel, dry tanks drop off, empty jet flames out
 const fu=await p.evaluate(async()=>{const S=await import('./stores.js');VANTAGE.brief({mode:'campaign',mi:0,plane:'kestrel'});VANTAGE.setLoad(S.presetLoad('kestrel','MUD MOVER'));VANTAGE.launch();const pl=VANTAGE.G.player;
   const f0=pl.fuel,t0=pl.stores.filter(t=>t.w==='tank'&&!t.gone).length;pl.ctrl.ab=true;for(let i=0;i<60;i++)VANTAGE.step(1/30);const f1=pl.fuel;pl.fuel=1.0;for(let i=0;i<5;i++)VANTAGE.step(1/30);
   const t1=pl.stores.filter(t=>t.w==='tank'&&!t.gone).length;pl.fuel=0;for(let i=0;i<30;i++)VANTAGE.step(1/30);return{f0,f1,t0,t1,flame:pl.flameout||pl.thr===0||document.body.textContent.includes('FLAMEOUT')};});
 ok(fu.f1<fu.f0,'afterburner burns fuel '+fu.f0.toFixed(3)+'→'+fu.f1.toFixed(3));ok(fu.t0>0&&fu.t1<fu.t0,'dry drop tank jettisoned');ok(fu.flame,'empty jet flames out');
 // views: chase → cockpit → flyby, cockpit hides the fuselage and shows the instrument panel
 const vw=await p.evaluate(()=>{const out=[];for(const m of ['cockpit','flyby','chase']){VANTAGE.setCam(m);for(let i=0;i<10;i++)VANTAGE.step(1/30);const ud=VANTAGE.G.player.mesh.userData;out.push({m,cam:VANTAGE.camMode,body:ud.parts.body.visible});}return out;});
 ok(vw[0].cam==='cockpit'&&!vw[0].body,'cockpit view hides the airframe');ok(vw[1].cam==='flyby'&&vw[1].body,'flyby view');ok(vw[2].cam==='chase'&&vw[2].body,'chase view');
 // winning: knock out Iron Spike's air defences → mission complete → results screen
 await p.evaluate(()=>{VANTAGE.brief({mode:'campaign',mi:2});VANTAGE.launch();for(const s of VANTAGE.G.sites)if(s.kind==='radar'||s.kind==='sam')s.dead=true;});await step(200);
 const res=await p.evaluate(()=>({state:VANTAGE.state,res:VANTAGE.G.result,t:document.getElementById('o-res').textContent}));ok(res.res==='win'&&res.state==='over'&&/COMPLETE/.test(res.t),'win shows results screen '+JSON.stringify(res));
 // convoy reaching the depot loses Roadblock
 await p.evaluate(()=>{VANTAGE.brief({mode:'campaign',mi:3});VANTAGE.launch();const M=VANTAGE.G.mission;for(const v of M.veh.slice(0,3)){v.pi=M.path.length-1;v.p.copy(M.path[M.path.length-1]);v.delay=0;}});await step(200);
 const lo=await p.evaluate(()=>({res:VANTAGE.G.result,state:VANTAGE.state}));ok(lo.res==='lose','three vehicles at the depot fail the mission '+JSON.stringify(lo));
 ok(!errs.length,'no page errors '+errs.slice(0,5).join(' | '));
 await b.close();srv.close();console.log(bad.length?'VANTAGE FAIL '+bad.length:'VANTAGE PASS');process.exit(bad.length?1:0);})();
