/* KINDLEWILD end to end: start a run and play every system through the test hook. Punch a tree for wood, build a full
   camp, craft tools and Bond Stones, befriend a weakened Kindling, watch the partner beat a fierce one, send Kindlings home
   and see them produce, survive nightfall (Gloomlings spawn away from the fire), sleep to morning, then befriend the
   Ashdrake for the win and check the results screen. No page errors allowed.
   Run: node tests/kindlewild.e2e.js   (screenshots in /tmp/kw-*.png) */
const { chromium } = require('playwright');const http=require('http'),fs=require('fs'),path=require('path');const ROOT=path.resolve(__dirname,'..');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.jpg':'image/jpeg','.png':'image/png','.woff2':'font/woff2','.webmanifest':'application/manifest+json'};
http.createServer((q,r)=>{let p=decodeURIComponent(new URL(q.url,'http://x').pathname);if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);r.end();return;}r.writeHead(200,{'Content-Type':M[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);}).listen(8152);
const GL=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'];
(async()=>{const b=await chromium.launch({args:GL});const p=await b.newPage({viewport:{width:1280,height:720}});const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text());});
await p.addInitScript(()=>localStorage.setItem('pxd_gfx','1'));
await p.goto('http://127.0.0.1:8152/kindle/',{waitUntil:'load',timeout:120000});await p.waitForFunction(()=>window.KINDLE&&KINDLE.state==='menu',null,{timeout:90000});
const r=await p.evaluate(()=>{const K=KINDLE,o={};K.start({});const run=K.run;o.state=K.state;o.wild=K.WILD.length;o.alphas=K.ALPHAS.length;o.lead=!!K.LEAD;
 let n=null;for(let i=0;i<40&&!n;i++){const c=K.hitNearest();if(c&&['oak','birch','pine'].includes(c.kind))n=c;else K.teleport(K.P.pos.x+6,K.P.pos.z-6);}
 K.teleport(n.x-1.6,n.z,Math.PI/2);for(let i=0;i<6;i++){K.swing();K.wait(.6);}o.wood=run.inv.wood;o.felled=n.gone>0;
 for(const k of['wood','stone','fiber','berry','ore'])K.give(k,60);K.teleport(-18,46);
 for(const[dx,dz,id]of[[0,4,'campfire'],[4,8,'bench'],[-6,10,'den'],[6,2,'lumber'],[8,-2,'quarry'],[-4,0,'garden'],[2,12,'bed'],[-2,4,'torch']])K.build(id,-18+dx,46+dz);
 o.built=Object.keys(run.built).length;K.teleport(-14,54);for(const id of['bond','axe','pick','salve','great','spear'])K.craft(id);o.tool=run.tool;o.bond=run.inv.bond;
 K.teleport(-18,40,Math.PI);const a=K.spawn('mossmunk',3,4);K.hurt(a,.92);K.wait(.2);let t=0;while(!run.caughtN&&t++<6){if(!a.cap&&!a.dead){a.k.hp=1;K.throwAt(a);}K.wait(3.5);}o.caught=run.caughtN;
 K.teleport(-30,30,Math.PI);const f=K.spawn('frostmane',2,6);K.wait(9);o.partnerFought=f.k.hp<f.k.max;
 for(const sp of['lumbrook','pebblepaw','blossoe'])K.addKin(sp,5);run.home.push(...run.party.splice(1,3));K.syncBase();o.working=run.workingN;const w0=run.inv.wood+run.inv.stone+run.inv.fiber+run.inv.berry;K.teleport(-14,50,0);K.wait(25);o.produced=run.inv.wood+run.inv.stone+run.inv.fiber+run.inv.berry-w0;
 K.setHour(21.5);K.teleport(-60,40,0);run.hp=100;K.wait(14);o.gloom=K.WILD.filter(x=>x.gloom).length;o.night=run.night;
 K.teleport(-16,57,0);K.sleep();K.wait(2.5);o.morning=K.hour>5.5&&K.hour<7;o.nights=run.nights;
 const s=K.ALPHAS.find(x=>x.sp==='ashdrake');K.give('great',30);t=0;while(!run.drake&&t++<30){run.hp=100;if(s.a&&!s.a.cap&&!s.a.dead){K.teleport(s.x-7,s.z,Math.PI/2);s.a.k.hp=1;K.throwAt(s.a);}K.wait(3.5);}
 o.drake=run.drake;K.wait(6);o.end=K.state;o.score=K.score;o.goals=run.goals.size;return o;});
console.log(JSON.stringify(r));await p.screenshot({path:'/tmp/kw-results.png'});
const bad=[];const need=(c,m)=>{if(!c)bad.push(m);};
need(r.state==='play'&&r.lead&&r.wild>=6&&r.alphas===4,'start');need(r.wood>=2&&r.felled,'tree');need(r.built===8,'build');need(r.tool==='spear'&&r.bond>=3,'craft');
need(r.caught>=1,'befriend');need(r.partnerFought,'partner');need(r.working>=3&&r.produced>0,'workers');need(r.gloom>0&&r.night,'night');need(r.morning&&r.nights===1,'sleep');
need(r.drake&&r.end==='over'&&r.score>3000&&r.goals>=7,'finale');need(!errs.length,'errors: '+errs.slice(0,3).join(' | '));
console.log(bad.length?'FAIL '+bad.join(', '):'kindlewild e2e ok');await b.close();process.exit(bad.length?1:0);})();
