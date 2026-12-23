/* Boot screen (index.html #boot): the Blender-rendered token flies into the cabinet's coin slot, the lamp flashes,
   the CRT powers on with CREDIT 1, the camera pulls back to the whole machine, the loading bar fills and the camera
   dives into the screen before the hub appears. Checks the art decoded, the coin ends edge-on over the slot, the
   phases run in order and the overlay is gone within the time limit; also the reduced-motion and skip paths.
   Run: node tests/boot.e2e.js  (frames /tmp/boot-*.png; SIZE=390x844 for a phone) */
const { chromium } = require('playwright');const http=require('http'),fs=require('fs'),path=require('path');const ROOT=path.resolve(__dirname,'..');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2','.webmanifest':'application/manifest+json'};
const PORT=8171;
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(new URL(q.url,'http://x').pathname);if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);r.end();return;}r.writeHead(200,{'Content-Type':M[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);}).listen(PORT);
const [VW,VH]=(process.env.SIZE||'1280x800').split('x').map(Number);
(async()=>{const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});const bad=[];const ok=(c,m)=>{if(!c){bad.push(m);console.log('  FAIL',m);}else console.log('  ok',m);};
 const U=`http://127.0.0.1:${PORT}/?boot`;
 // 1. full sequence
 {const ctx=await b.newContext({viewport:{width:VW,height:VH}});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  // a paused clock makes the animation deterministic however busy the machine is
  const T0=new Date('2026-12-24T00:00:00Z');await p.clock.install({time:T0});await p.clock.pauseAt(T0);
  await p.goto(U,{waitUntil:'commit'});
  await p.waitForSelector('#boot.rdy',{timeout:15000});
  const art=await p.evaluate(()=>[...document.querySelectorAll('#boot .bt-stage>img')].map(i=>i.naturalWidth));ok(art.every(w=>w>0),'cabinet + door art decoded '+art.join('x'));
  ok(!(await p.$('#boot.noimg')),'no fallback');
  const st=()=>p.evaluate(()=>{const e=document.getElementById('boot');return e?{on:e.classList.contains('on'),cr:e.querySelector('.bt-cr b').textContent,coin:getComputedStyle(e.querySelector('.bt-coin')).display,bg:e.querySelector('.bt-coin').style.backgroundPosition}:null;});
  await p.clock.runFor(400);const a=await st();await p.screenshot({path:`/tmp/boot-${VW}-flight.png`});
  ok(a&&a.coin==='block'&&!a.on,'coin flying before the insert '+JSON.stringify(a));
  await p.clock.runFor(800);const e=await st();ok(e&&/^52\.94/.test(e.bg),'coin edge-on in the slot '+(e&&e.bg));
  await p.clock.runFor(500);const c=await st();ok(c&&c.on&&c.cr==='1'&&c.coin==='none','coin in, screen on with CREDIT 1 '+JSON.stringify(c));
  await p.clock.runFor(1400);await p.screenshot({path:`/tmp/boot-${VW}-machine.png`});
  await p.clock.resume();
  await p.waitForSelector('#boot',{state:'detached',timeout:20000});ok(true,'overlay removed');
  ok(!errs.length,'no page errors '+errs.join('|'));await ctx.close();}
 // 2. reduced motion: no flight, screen on at once
 {const ctx=await b.newContext({viewport:{width:VW,height:VH},reducedMotion:'reduce'});const p=await ctx.newPage();
  await p.goto(U,{waitUntil:'commit'});await p.waitForSelector('#boot.rdy',{timeout:8000});await p.waitForTimeout(200);
  const r=await p.evaluate(()=>({on:document.getElementById('boot').classList.contains('on'),coin:getComputedStyle(document.querySelector('#boot .bt-coin')).display}));
  ok(r.on&&r.coin==='none','calm: screen on, no coin');await p.screenshot({path:`/tmp/boot-${VW}-calm.png`});
  await p.waitForSelector('#boot',{state:'detached',timeout:12000});ok(true,'calm overlay removed');await ctx.close();}
 // 3. skip with a key
 {const ctx=await b.newContext({viewport:{width:VW,height:VH}});const p=await ctx.newPage();
  await p.goto(U,{waitUntil:'commit'});await p.waitForSelector('#boot.rdy',{timeout:8000});const t0=Date.now();await p.keyboard.press('Space');
  await p.waitForSelector('#boot',{state:'detached',timeout:12000});ok(Date.now()-t0<9000,'skip leaves quickly '+(Date.now()-t0)+'ms');await ctx.close();}
 await b.close();srv.close();console.log(bad.length?'BOOT FAIL '+bad.length:'BOOT PASS');process.exit(bad.length?1:0);})();
