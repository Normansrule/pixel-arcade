/* Shared ghost links: for Critter Kart, Kart Grand Prix and Runline, a Time Trial ghost is shared from the results
   screen (button copies a #ghost= link), then the link opens in a fresh browser profile and must start a Time Trial on
   the same track with the friend's ghost loaded, frames matching to the centimetre. Run: node tests/ghostshare.e2e.js */
const { chromium } = require('playwright');const http=require('http'),fs=require('fs'),path=require('path');const ROOT=path.resolve(__dirname,'..');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.jpg':'image/jpeg','.png':'image/png','.woff2':'font/woff2','.ogg':'audio/ogg','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.glb':'model/gltf-binary'};
const PORT=8167,ORIGIN=`http://127.0.0.1:${PORT}`;
http.createServer((q,r)=>{let p=decodeURIComponent(new URL(q.url,'http://x').pathname);if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);r.end();return;}r.writeHead(200,{'Content-Type':M[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);}).listen(PORT);
const ONLY=(process.env.GAMES||'kart,gp,runline').split(',');
(async()=>{const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});const bad=[];const ok=(c,m)=>{if(!c){bad.push(m);console.log('  FAIL',m);}else console.log('  ok',m);};
async function page(){const ctx=await b.newContext({viewport:{width:1100,height:640}});await ctx.grantPermissions(['clipboard-read','clipboard-write'],{origin:ORIGIN});const p=await ctx.newPage();
 p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/favicon|404|Failed to load resource/.test(m.text()))p.errs.push(m.text());});return p;}
async function clickShare(p,id){await p.waitForSelector('#'+id+':not([hidden])',{timeout:20000});await p.click('#'+id);await p.waitForFunction(id=>/COPIED/.test(document.getElementById(id).textContent),id,{timeout:10000});
 const url=await p.evaluate(()=>navigator.clipboard.readText());ok(url.includes('#ghost=z'),`${id} copied a compressed link (${url.length} chars)`);return url;}
async function arrive(url,hook,cond,sender){if(sender)await sender.goto('about:blank');const q=await page();await q.goto(url,{waitUntil:'domcontentloaded',timeout:120000});
 await q.waitForFunction(([h,c])=>window[h]&&eval(c),[hook,cond],{timeout:90000});await q.waitForTimeout(800);return q;}
const near=(a,b)=>a.length===b.length&&a.every((v,i)=>Math.abs(v-b[i])<0.006);

if(ONLY.includes('kart')){console.log('Critter Kart');const p=await page();await p.goto(ORIGIN+'/kart/',{waitUntil:'load',timeout:120000});await p.waitForFunction(()=>window.KART&&KART.app==='menu',null,{timeout:90000});
 await p.evaluate(()=>KART.startRace('snowdrift',{mode:'tt',humans:1,cc:2}));await p.waitForFunction(()=>KART.app==='race',null,{timeout:30000});
 const seed=await p.evaluate(()=>{const fr=[];for(let i=0;i<400;i++){const a=i/400*6.283;fr.push([+(Math.cos(a)*60).toFixed(2),+(2+Math.sin(i/9)).toFixed(2),+(Math.sin(a)*60).toFixed(2),+(a+1.5708).toFixed(3),+(Math.sin(i/7)*.1).toFixed(3),0]);}
  const rec={t:58.321,d:5,laps:[19.5,39.1,58.321],fr};localStorage.setItem('pxd_critterkart_ghost_snowdrift_'+KART.cc.n,JSON.stringify(rec));
  const pr=JSON.parse(localStorage.getItem('pxd_profile')||'{}');pr.user='Tester';localStorage.setItem('pxd_profile',JSON.stringify(pr));return rec;});
 await p.evaluate(()=>{KART.skipIntro();KART.endNow(true);});
 const url=await clickShare(p,'gshare');ok(p.errs.length===0,'kart sender no errors '+p.errs.slice(0,2).join(' | '));
 const q=await arrive(url,'KART',"KART.app==='race'&&KART.friend&&KART.ghost",p);
 const got=await q.evaluate(()=>({mode:KART.mode,track:KART.C&&KART.racers&&KART.opt.track,cc:KART.cc.n,who:KART.ghost.who,t:KART.ghost.t,fr:KART.ghost.fr.flat(),hash:location.hash,banner:document.querySelector('.pxgh-banner')?.textContent||''}));
 console.log('  arrived',JSON.stringify({...got,fr:got.fr.length}));
 ok(got.mode==='tt'&&got.track==='snowdrift','kart starts Time Trial on snowdrift');ok(got.who==='TESTER','kart ghost carries the sender name');ok(Math.abs(got.t-58.321)<1e-6,'kart ghost time kept');
 ok(near(got.fr,seed.fr.flat()),'kart ghost frames match');ok(got.hash==='','kart link cleared from address');ok(/TESTER/.test(got.banner),'kart banner shown');
 await q.evaluate(()=>{KART.skipIntro();for(let t=0;t<3;t+=1/60)KART.step(1/60);KART.render();});await q.screenshot({path:'/tmp/ghost-kart.png'});
 ok(await q.evaluate(()=>KART.ghost.g.visible!==false&&KART.ghost.g.parent!=null),'kart friend ghost in scene');
 ok(await q.evaluate(()=>!localStorage.getItem('pxd_critterkart_ghost_snowdrift_'+KART.cc.n)),'friend ghost not written as own best');
 ok(q.errs.length===0,'kart receiver no errors '+q.errs.slice(0,2).join(' | '));await p.context().close();await q.context().close();}

if(ONLY.includes('gp')){console.log('Kart Grand Prix');const p=await page();await p.goto(ORIGIN+'/gp/',{waitUntil:'load',timeout:120000});await p.waitForFunction(()=>window.KARTGP&&KARTGP.app==='menu',null,{timeout:90000});
 await p.evaluate(()=>{localStorage.removeItem('pxd_profile');KARTGP.start({mode:'tt',track:2,cc:1,players:1});});await p.waitForFunction(()=>KARTGP.app==='intro'||KARTGP.app==='race',null,{timeout:60000});
 await p.evaluate(()=>{KARTGP.skipIntro();KARTGP.autopilot(0,true);for(let t=0;t<6;t+=1/60)KARTGP.step(1/60);});
 await p.evaluate(()=>{const k=KARTGP.karts[0];KARTGP.warp(k,2.985);for(let t=0;t<40&&KARTGP.app!=='results';t+=1/60)KARTGP.step(1/60);});
 await p.waitForFunction(()=>KARTGP.app==='results',null,{timeout:30000});
 const own=await p.evaluate(()=>{const g=KARTGP.ghostPayload();return g&&{id:g.id,t:g.t,n:g.f.length,raw:JSON.parse(localStorage.getItem('pxd_kartgp_ghost_'+g.id+'_1')).f};});
 ok(own&&own.n>40,'gp time trial saved a ghost ('+(own&&own.n)+' values)');
 const url=await clickShare(p,'rghost');ok(p.errs.length===0,'gp sender no errors '+p.errs.slice(0,2).join(' | '));
 const q=await arrive(url,'KARTGP',"(KARTGP.app==='intro'||KARTGP.app==='race')&&KARTGP.friend&&KARTGP.ghost",p);
 const got=await q.evaluate(()=>({mode:KARTGP.opt.mode,track:KARTGP.opt.track,who:KARTGP.ghost.who,t:KARTGP.ghost.t,f:KARTGP.ghost.f}));
 ok(got.mode==='tt'&&got.track===2,'gp starts Time Trial on course 3');ok(Math.abs(got.t-own.t)<1e-6,'gp ghost time kept');ok(near(got.f,own.raw),'gp ghost frames match');ok(!!got.who,'gp ghost has a name ('+got.who+')');
 await q.evaluate(()=>{KARTGP.skipIntro();for(let t=0;t<3;t+=1/60)KARTGP.step(1/60);KARTGP.render();});await q.screenshot({path:'/tmp/ghost-gp.png'});
 ok(await q.evaluate(()=>KARTGP.ghost.m.visible),'gp friend ghost visible');ok(q.errs.length===0,'gp receiver no errors '+q.errs.slice(0,2).join(' | '));await p.context().close();await q.context().close();}

if(ONLY.includes('runline')){console.log('Runline');const p=await page();await p.goto(ORIGIN+'/parkour/',{waitUntil:'load',timeout:120000});await p.waitForFunction(()=>window.RUNLINE&&RUNLINE.app==='menu',null,{timeout:90000});
 await p.evaluate(()=>{localStorage.clear();const pr={user:'Mira Fan'};localStorage.setItem('pxd_profile',JSON.stringify(pr));RUNLINE.start({mode:1,level:0});RUNLINE.autopilot(true);});
 await p.evaluate(()=>{for(let t=0;t<5;t+=1/120)RUNLINE.step(1/120);RUNLINE.toDone();});await p.waitForFunction(()=>RUNLINE.app==='done',null,{timeout:20000});
 const own=await p.evaluate(()=>{const g=RUNLINE.ghostPayload();return g&&{id:g.id,t:g.t,raw:JSON.parse(localStorage.getItem('runline_ghost_'+g.id)).d};});
 ok(own&&own.raw.length>10,'runline saved a ghost ('+(own&&own.raw.length)+' values)');
 const url=await clickShare(p,'dghost');ok(p.errs.length===0,'runline sender no errors '+p.errs.slice(0,2).join(' | '));
 const q=await arrive(url,'RUNLINE',"RUNLINE.app==='play'&&RUNLINE.friend&&RUNLINE.ghost",p);
 const got=await q.evaluate(()=>({mode:RUNLINE.opt.mode,lv:RUNLINE.LV.id,who:RUNLINE.ghost.who,t:RUNLINE.ghost.t,d:RUNLINE.ghost.d}));
 ok(got.mode===1&&got.lv===own.id,'runline starts Time Trial on the same course');ok(got.who==='MIRA FAN','runline ghost name');ok(near(got.d,own.raw),'runline ghost frames match');
 await q.evaluate(()=>{for(let t=0;t<1;t+=1/120)RUNLINE.step(1/120);RUNLINE.render();});await q.screenshot({path:'/tmp/ghost-runline.png'});
 ok(await q.evaluate(()=>RUNLINE.ghostFig().g.visible),'runline friend ghost visible');ok(q.errs.length===0,'runline receiver no errors '+q.errs.slice(0,2).join(' | '));await p.context().close();await q.context().close();}

await b.close();console.log(bad.length?'FAILED '+bad.length:'PASS');process.exit(bad.length?1:0);})().catch(e=>{console.error(e);process.exit(1);});
