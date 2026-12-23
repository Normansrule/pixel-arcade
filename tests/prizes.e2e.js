/* Prize counter: balance = tokens earned - spent, buying and equipping, level never drops, looks applied to the game
   screen frame, the cartridge shelf and the accent colour, and they survive a reload. Run: node tests/prizes.e2e.js */
const { chromium } = require('playwright');const http=require('http'),fs=require('fs'),path=require('path');const ROOT=path.resolve(__dirname,'..');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2','.webmanifest':'application/manifest+json'};
const PORT=8166;
http.createServer((q,r)=>{let p=decodeURIComponent(new URL(q.url,'http://x').pathname);if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);r.end();return;}r.writeHead(200,{'Content-Type':M[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);}).listen(PORT);
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:900}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
const bad=[];const ok=(c,m)=>{if(!c){bad.push(m);console.log('  FAIL',m);}};const U=`http://127.0.0.1:${PORT}/`;
await p.goto(U,{waitUntil:'load',timeout:120000});await p.waitForFunction(()=>window.A&&A.ready&&window.PXPrizes,null,{timeout:60000});
await p.evaluate(()=>{const pr=JSON.parse(localStorage.getItem('pxd_profile')||'{}');pr.tokens=1000;localStorage.setItem('pxd_profile',JSON.stringify(pr));localStorage.removeItem('pxd_prizes');});
await p.reload({waitUntil:'load'});await p.waitForFunction(()=>window.A&&A.ready&&window.PXPrizes,null,{timeout:60000});
const lv0=await p.evaluate(()=>A.level());
await p.evaluate(()=>document.querySelector('.yc.prize').scrollIntoView());await p.waitForTimeout(600);
// buy woodgrain from the card, then a cart colour and a theme through the API
await p.click('#pz-grid li:nth-child(2) button');
const r=await p.evaluate(()=>{const a=PXPrizes.buy('rainbow'),b2=PXPrizes.buy('laser'),c=PXPrizes.buy('gold');PXPrizes.paint();return{a,b2,c,st:PXPrizes.state,lv:A.level(),
 sig:getComputedStyle(document.documentElement).getPropertyValue('--signal').trim(),cart:getComputedStyle(document.querySelector('.spine')).getPropertyValue('--cc').trim()};});
console.log(JSON.stringify(r));
ok(r.st.balance===1000-150-400-100,'balance after buys');ok(r.c.ok===false,'gold should be too expensive');ok(r.lv===lv0,'level dropped');ok(r.sig==='#2f7bff','theme colour');ok(r.cart==='#ff3b30','rainbow cart colour');
await (await p.$('.yc.prize')).screenshot({path:'/tmp/pz-card.png'});await (await p.$('#lib, #library, .shelf')||p).screenshot({path:'/tmp/pz-shelf.png'}).catch(()=>{});
await p.reload({waitUntil:'load'});await p.waitForFunction(()=>window.A&&A.ready,null,{timeout:60000});
const kept=await p.evaluate(()=>({cab:document.documentElement.dataset.pxpCab,cart:document.documentElement.dataset.pxpCart,theme:document.documentElement.dataset.pxpTheme}));console.log('after reload',JSON.stringify(kept));
ok(kept.cab==='wood'&&kept.cart==='rainbow'&&kept.theme==='laser','looks not kept');
await p.evaluate(()=>A.open(A.games.find(g=>g.id==='snake')));await p.waitForTimeout(1500);await p.screenshot({path:'/tmp/pz-cab.png'});
const bf=await p.evaluate(()=>getComputedStyle(document.querySelector('.cabskin')).display);ok(bf==='block','cabinet frame not drawn');
await p.evaluate(()=>{A.close&&A.close();PXPrizes.reset();const pr=JSON.parse(localStorage.getItem('pxd_profile')||'{}');pr.tokens=0;localStorage.setItem('pxd_profile',JSON.stringify(pr));});
ok(!errs.length,'page errors: '+errs.slice(0,4).join(' | '));
console.log(bad.length?'FAIL '+bad.join('; '):'prize counter checks passed');await b.close();process.exit(bad.length?1:0);})();
