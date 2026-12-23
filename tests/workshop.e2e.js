/* Crate Workshop and arcade passport: draw a room with the mouse, the checks and solver react, test it to a win,
   save it, load a shared link and a typed code, play it in the arcade to its results screen; then the passport
   stamps a finished game and the dialog shows it. Run: node tests/workshop.e2e.js */
const { chromium } = require('playwright');const http=require('http'),fs=require('fs'),path=require('path');const ROOT=path.resolve(__dirname,'..');
const M={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2','.webmanifest':'application/manifest+json'};
const PORT=8168;
http.createServer((q,r)=>{let p=decodeURIComponent(new URL(q.url,'http://x').pathname);if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);r.end();return;}r.writeHead(200,{'Content-Type':M[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);}).listen(PORT);
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1300,height:950}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
const bad=[];const ok=(c,m)=>{if(!c){bad.push(m);console.log('  FAIL',m);}};const U=`http://127.0.0.1:${PORT}/`;
await p.goto(U+'workshop/',{waitUntil:'load'});await p.waitForFunction(()=>window.WORKSHOP);
await p.click('#clear');
const bx=await p.locator('#cv').boundingBox();const cell=(x,y)=>[bx.x+(x+.5)*bx.width/14,bx.y+(y+.5)*bx.height/10];const at=async(x,y)=>{const[a,c]=cell(x,y);await p.mouse.click(a,c);};
await p.locator('#cv').focus();
await p.keyboard.press('1');for(let x=3;x<=9;x++){await at(x,2);await at(x,6);}for(let y=3;y<=5;y++){await at(3,y);await at(9,y);}
await p.keyboard.press('2');{const[a,c]=cell(4,3);const[a2,c2]=cell(8,5);await p.mouse.move(a,c);await p.mouse.down();for(let y=3;y<=5;y++)for(let x=4;x<=8;x++){const[q,w]=cell(x,y);await p.mouse.move(q,w);}await p.mouse.up();}
ok(await p.evaluate(()=>!WORKSHOP.code),'room without worker should not get a code');
await p.keyboard.press('4');await at(6,4);await p.keyboard.press('3');await at(7,4);await p.keyboard.press('5');await at(5,4);
await p.waitForFunction(()=>WORKSHOP.sol,null,{timeout:20000});
const st=await p.evaluate(()=>({code:WORKSHOP.code,sol:WORKSHOP.sol}));console.log(JSON.stringify(st));
ok(/^CRATE-/.test(st.code)&&st.sol.ok&&st.sol.pushes===1,'drawn room solved in 1 push');
await p.keyboard.press('Control+z');await p.waitForTimeout(200);ok(await p.evaluate(()=>!WORKSHOP.code),'undo removed the worker');await p.keyboard.press('Control+y');await p.waitForTimeout(200);
ok(await p.evaluate(()=>WORKSHOP.code)===st.code,'redo');
await p.click('[data-mode=test]');await p.keyboard.press('ArrowRight');await p.waitForSelector('#win:not([hidden])',{timeout:5000}).catch(()=>ok(false,'win panel'));
await p.click('#win-build');await p.fill('#name','e2e room');await p.click('#save');
ok((await p.evaluate(()=>JSON.parse(localStorage.getItem('pxd_workshop_rooms'))[0].name))==='E2E ROOM','saved room');
ok(await p.locator('#mine li').count()===1,'my rooms shelf');
await p.fill('#load-in','crate-964j-94j9-0080-28g2-30j0-20r4-hg40-14j9-4j8x');await p.click('#load-f button');await p.waitForFunction(()=>WORKSHOP.sol&&WORKSHOP.sol.ok,null,{timeout:20000});
ok(await p.evaluate(()=>WORKSHOP.sol.pushes)===8,'loaded factory room 3 solved in 8 pushes');
await p.click('[data-mode=watch]');await p.waitForFunction(()=>WORKSHOP.play&&WORKSHOP.play.won,null,{timeout:30000}).catch(()=>ok(false,'watch solution reached a win'));
await p.goto(U+'workshop/#c=CRATE-854J-94J8-1G04-H41G-90C0-0J94-J97&n=Shared%20One&b=Tester',{waitUntil:'load'});await p.waitForFunction(()=>window.WORKSHOP&&WORKSHOP.code);
ok((await p.textContent('#banner-t')).includes('SHARED ONE by TESTER'),'shared link banner');
// play it in the arcade, following the solver's path to the results screen
await p.waitForFunction(()=>WORKSHOP.sol&&WORKSHOP.sol.ok,null,{timeout:20000});const pathS=await p.evaluate(()=>WORKSHOP.sol.path);
await p.click('#arcade');await p.waitForFunction(()=>window.A&&A._e&&A._e.cur&&/^wsroom-/.test(A._e.cur.id),null,{timeout:60000});
ok(await p.evaluate(()=>A._e.cur.name)==='SHARED ONE','arcade room name');
await p.keyboard.press('Enter');await p.waitForTimeout(500);await p.keyboard.press('Enter');await p.waitForFunction(()=>A._e.state==='play'&&A._e.g,null,{timeout:10000}).catch(()=>{});
await p.waitForTimeout(1200);for(const c of pathS){const k=c.toLowerCase();await p.evaluate(k=>{const g=A._e.g;A._set(0,{});A._set(0,{[k]:1});g.update();A._set(0,{});},k);await p.waitForTimeout(40);}
console.log('moved to',await p.evaluate(()=>JSON.stringify(A._e.g._lv().p)));
await p.waitForFunction(()=>A._e.g&&A._e.g.over||A._e.state!=='play',null,{timeout:10000}).catch(()=>{});
const over=await p.evaluate(()=>({over:A._e.g&&A._e.g.over,state:A._e.state}));console.log('arcade',JSON.stringify(over));
ok(/ROOM SOLVED/.test(over.over||''),'arcade room solved');
await p.screenshot({path:'/tmp/ws-arcade.png'});
// passport: a finished cabinet round stamps it
await p.evaluate(()=>{A.close();localStorage.removeItem('pxd_passport');A.medalRound(A.games.find(g=>g.id==='snake'),{score:5},false);A.passport.card();});
const pp=await p.evaluate(()=>({n:+document.getElementById('pp-n').textContent,has:'snake' in JSON.parse(localStorage.getItem('pxd_passport')||'{}'),peek:document.querySelectorAll('#pp-peek svg').length}));console.log('passport',JSON.stringify(pp));
ok(pp.has&&pp.n>=1&&pp.peek>=1,'passport stamp');
await p.click('#pp-open');await p.waitForTimeout(400);ok(await p.locator('#pp-grid li.on').count()>=1,'stamp in the passport dialog');
await p.click('#pp-regions button[data-c="CLASSICS"]').catch(()=>{});await p.waitForTimeout(300);
await (await p.$('#passport')).screenshot({path:'/tmp/ws-passport.png'});
// Grand Tour: locked until every region has a stamp, then NIGHT MAIL opens and plays without errors
await p.evaluate(()=>{const d=document.getElementById('passport');if(d.open)d.close();localStorage.removeItem('pxd_secret');});
ok(await p.evaluate(()=>A.openSecret())===false,'secret cabinet should be locked');
await p.evaluate(()=>{const pp={};for(const c of ['SPORTS','CLASSICS','VERSUS','RETRO 3D','BOARD','PUZZLE','ACTION','CARDS','SIM','PARTY'])pp[A.games.find(g=>g.cat===c).id]=Date.now();localStorage.setItem('pxd_passport',JSON.stringify(pp));});
ok(await p.evaluate(()=>A.grandTour().open&&!A.games.some(g=>g.id==='nightmail')),'tour complete and the secret stays off the shelves');
const soak=await p.evaluate(()=>{const gm=A.secretGame;let g=gm.make(),overs=0,bad=0,hold={};for(let f=0;f<5000;f++){A.t++;if(f%8===0)hold={u:Math.random()<.4,d:Math.random()<.4,a:Math.random()<.2};A._set(0,hold);g.update();g.draw();if(!isFinite(g.score))bad++;if(g.over){overs++;g=gm.make();}}A._set(0,{});return{overs,bad};});
console.log('night mail soak',JSON.stringify(soak));ok(soak.bad===0,'night mail score NaN');
ok(await p.evaluate(()=>A.openSecret()&&A._e.cur.id==='nightmail'),'night mail opens');
ok(!errs.length,'page errors: '+errs.slice(0,4).join(' | '));
console.log(bad.length?'FAIL '+bad.join('; '):'workshop and passport checks passed');await b.close();process.exit(bad.length?1:0);})();
