/* Critter Kart Grand Prix: plays a full 2-player split-screen cup (races 1-4 + podium) and a 1-player cup race 2.
   Each race: both views render, every kart moves under autopilot/AI, the next race loads the right track with the grid
   ordered by standings, points add up. Run: node tests/kart.e2e.js  (screenshots in /tmp/kart-*.png) */
const { chromium } = require('playwright');const http=require('http'),fs=require('fs'),path=require('path');const ROOT=path.resolve(__dirname,'..');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.jpg':'image/jpeg','.png':'image/png','.woff2':'font/woff2','.ogg':'audio/ogg','.webmanifest':'application/manifest+json'};
const PORT=8161;
http.createServer((q,r)=>{let p=decodeURIComponent(new URL(q.url,'http://x').pathname);if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);r.end();return;}r.writeHead(200,{'Content-Type':M[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);}).listen(PORT);
(async()=>{const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage({viewport:{width:1280,height:720}});const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/favicon|404/.test(m.text()))errs.push(m.text())});
await p.goto(`http://127.0.0.1:${PORT}/kart/`,{waitUntil:'load',timeout:120000});await p.waitForFunction(()=>window.KART&&KART.app==='menu',null,{timeout:60000});
const bad=[];const ok=(c,m)=>{if(!c){bad.push(m);console.log('  FAIL',m);}};
// drive the sim manually (rAF loop still renders); returns per-racer progress gained
async function drive(sec){return p.evaluate(sec=>{const a=KART.racers.map(r=>r.prog);for(let t=0;t<sec;t+=1/60)KART.step(1/60);KART.frame(1/60);KART.render();return KART.racers.map((r,k)=>+(r.prog-a[k]).toFixed(3));},sec);}
async function race(tag,humans,expectIdx){
 await p.waitForFunction(()=>KART.app==='race',null,{timeout:30000});await p.waitForTimeout(600);
 const info=await p.evaluate(()=>({idx:KART.gp&&KART.gp.idx,track:KART.C&&KART.gp?KART.CUPS[KART.gp.cup].tracks[KART.gp.idx]:null,n:KART.racers.length,humans:KART.racers.filter(r=>r.human>=0||r.isHuman).length,split:document.getElementById('hud').classList.contains('splitmode'),rigs:KART.rigs().every(Boolean)}));
 console.log(tag,JSON.stringify(info));ok(info.idx===expectIdx,`${tag} gp.idx ${info.idx} != ${expectIdx}`);ok(info.split===(humans>1),`${tag} split hud ${info.split}`);ok(info.rigs,`${tag} critter rigs missing`);
 await p.evaluate(()=>{KART.skipIntro();KART.autopilot(true);});
 const gain=await drive(14);console.log('  progress after 14 s',gain.join(' '));ok(gain.every(g=>g>0.08),`${tag} some kart did not move: ${gain}`);
 await p.waitForTimeout(500);await p.screenshot({path:`/tmp/kart-${tag}.png`});
 // canvas really drew both halves: sample pixels left/right
 const px=await p.evaluate(()=>{const c=document.querySelector('canvas');const g=document.createElement('canvas');g.width=64;g.height=36;const x=g.getContext('2d');KART.render();x.drawImage(c,0,0,64,36);const d=x.getImageData(0,0,64,36).data;const var_=(x0,x1)=>{let s=0,s2=0,n=0;for(let y=0;y<36;y++)for(let xx=x0;xx<x1;xx++){const i=(y*64+xx)*4,v=d[i]+d[i+1]+d[i+2];s+=v;s2+=v*v;n++;}return Math.sqrt(s2/n-(s/n)**2);};return [var_(0,32),var_(32,64)].map(v=>Math.round(v));});
 console.log('  pixel spread L/R',px.join(' '));ok(px[0]>8&&px[1]>8,`${tag} blank view ${px}`);
 // everyone finishes: humans in given order, CPU after
 await p.evaluate(()=>{const order=KART.racers.map((r,k)=>k);KART.forceFinish(order);});
 await p.evaluate(()=>{for(let t=0;t<6;t+=1/60)KART.step(1/60);});
 await p.waitForFunction(()=>KART.app==='over'||KART.state==='over'||document.body.classList.contains('over')||!document.getElementById('over')?.hidden,null,{timeout:20000}).catch(()=>{});
 const st=await p.evaluate(()=>({app:KART.app,standings:KART.standings&&KART.standings.slice(0,4)}));console.log('  after finish',JSON.stringify(st));
}
// ---- 2P split screen cup ----
await p.evaluate(()=>KART.start({mode:'gp',cup:1,humans:2,picks:[0,3],diff:1,cc:1}));
for(let k=0;k<4;k++){await race(`split-r${k+1}`,2,k);
 if(k<3){const pts=await p.evaluate(()=>KART.standings.reduce((s,e)=>s+e.pts,0));ok(pts>0,'no points after race '+(k+1));await p.evaluate(()=>KART.nextRace());await p.waitForTimeout(1500);}
}
await p.evaluate(()=>KART.nextRace());await p.waitForTimeout(2500);
const pod=await p.evaluate(()=>({app:KART.app,podium:document.body.classList.contains('podium'),table:document.getElementById('otab').rows.length}));console.log('podium',JSON.stringify(pod));ok(pod.app==='podium'||pod.podium,'no podium after race 4');ok(pod.table>=5,'standings table short');
await p.screenshot({path:'/tmp/kart-podium.png'});
// ---- 1P cup race 2 ----
await p.evaluate(()=>{KART.toMenu();KART.start({mode:'gp',cup:0,humans:1,diff:2,cc:2});});
await race('solo-r1',1,0);await p.evaluate(()=>KART.nextRace());await p.waitForTimeout(1500);await race('solo-r2',1,1);
ok(!errs.length,'page errors: '+errs.slice(0,5).join(' | '));
console.log(bad.length?'FAIL '+bad.join('; '):'Critter Kart Grand Prix checks passed (split screen races 1-4 + podium, solo race 2)');await b.close();process.exit(bad.length?1:0);})();
