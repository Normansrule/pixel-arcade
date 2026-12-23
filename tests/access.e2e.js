/* Accessibility pack (js/access.js + hub dialog) and QR save backup (js/qrsave.js).
   Checks: colour filters reach game canvases in the hub and a 3D world, calm mode reports reduced motion, bigger text,
   key remapping re-sends keys, the QR set round-trips through real QR images read by jsQR, and parts arriving by link
   (#pxq=) restore the save. Run: node tests/access.e2e.js  (screenshots /tmp/ax-*.png) */
const { chromium } = require('playwright');const http=require('http'),fs=require('fs'),path=require('path');const ROOT=path.resolve(__dirname,'..');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2','.webmanifest':'application/manifest+json'};
const PORT=8164;
http.createServer((q,r)=>{let p=decodeURIComponent(new URL(q.url,'http://x').pathname);if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);r.end();return;}r.writeHead(200,{'Content-Type':M[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);}).listen(PORT);
(async()=>{const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});const ctx=await b.newContext({viewport:{width:1280,height:900}});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
const bad=[];const ok=(c,m)=>{if(!c){bad.push(m);console.log('  FAIL',m);}};const U=`http://127.0.0.1:${PORT}/`;
await p.goto(U,{waitUntil:'load',timeout:120000});await p.waitForFunction(()=>window.A&&A.ready&&window.PXAccess&&window.PXQR,null,{timeout:60000});await p.waitForTimeout(800);
// seed a save
await p.evaluate(()=>{localStorage.setItem('pxd_medals',JSON.stringify({snake:3,pong:2}));for(let i=0;i<120;i++)localStorage.setItem('pxd_hs_game'+i,String(1000+i*37));let w='';for(let i=0;i<60000;i++)w+=String.fromCharCode(33+Math.random()*90|0);localStorage.setItem('cubeholm_world1',w);});
// dialog + settings
await p.click('#accessBtn');await p.waitForTimeout(400);await p.click('#ax-cvd button:nth-child(2)');await p.click('#ax-text button:nth-child(3)');await p.check('#ax-calm');
await p.selectOption('#ax-from','Space');await p.click('#ax-listen');await p.keyboard.press('KeyJ');await p.waitForTimeout(200);
await p.screenshot({path:'/tmp/ax-dialog.png'});
const st=await p.evaluate(()=>{const S=PXAccess.get();const cv=document.querySelector('canvas');return{S,filter:cv&&getComputedStyle(cv).filter,font:document.documentElement.style.fontSize,rm:matchMedia('(prefers-reduced-motion: reduce)').matches,Arm:A.rm,svg:!!document.getElementById('pxa-deutan')};});
console.log('settings',JSON.stringify(st));
ok(st.S.cvd==='deutan'&&/url/.test(st.filter)&&st.svg,'colour filter not on canvas');ok(st.font==='130%','text size');ok(st.rm&&st.Arm,'calm mode reduced motion');ok(st.S.keys.KeyJ==='Space','key map not stored');
await p.click('#ax-close');
const got=await p.evaluate(async()=>{const seen=[];const f=e=>seen.push(e.type+':'+e.code+':'+e.key);addEventListener('keydown',f);addEventListener('keyup',f);window.__seen=seen;return true;});
await p.keyboard.press('KeyJ');await p.waitForTimeout(100);const seen=await p.evaluate(()=>window.__seen);console.log('remap',seen.join(' '));
ok(seen.includes('keydown:Space: ')&&seen.includes('keyup:Space: ')&&!seen.some(s=>s.includes('KeyJ')),'remap did not re-send Space');
// QR: build, draw each part, read back with jsQR, feed to took()
const qr=await p.evaluate(async()=>{const set=await PXQR.buildSet();await new Promise((ok,no)=>{const s=document.createElement('script');s.src='vendor/jsQR.js';s.onload=ok;s.onerror=no;document.head.appendChild(s);});
 const c=document.createElement('canvas');c.width=c.height=640;const out=[];PXQR.clearParts();let done=false;
 for(const part of set.parts){const q=PXQR.makeQR(part);const n=q.getModuleCount(),cell=Math.floor(640/(n+8)),x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,640,640);x.fillStyle='#000';for(let r=0;r<n;r++)for(let k=0;k<n;k++)if(q.isDark(r,k))x.fillRect(32+k*cell,32+r*cell,cell,cell);
  const r=jsQR(x.getImageData(0,0,640,640).data,640,640);const pp=r&&PXQR.parse(r.data);out.push({ver:(n-17)/4,read:!!pp,same:r&&r.data===part,raw:r?r.data.slice(0,60)+' / '+r.data.length+' vs '+part.length:'none'});if(pp)done=await PXQR.took(pp);}
 return{n:set.parts.length,dropped:set.dropped,items:set.items,out,done,pend:PXQR.pending&&Object.keys(PXQR.pending.keys).length};});
console.log('qr',JSON.stringify({n:qr.n,dropped:qr.dropped,items:qr.items,versions:qr.out.map(o=>o.ver),raw:qr.out.map(o=>o.raw),allRead:qr.out.every(o=>o.read&&o.same),pending:qr.pend}));
ok(qr.out.every(o=>o.read&&o.same),'a QR code did not read back');ok(qr.done&&qr.pend===qr.items,'parts did not reassemble');ok(qr.dropped.includes('cubeholm_world1'),'big world save should be left out of codes');
await p.evaluate(()=>{const d=document.getElementById('qrsave');d.close&&d.close();});
// show dialog renders
await p.click('#bk-qr');await p.waitForTimeout(1500);await p.screenshot({path:'/tmp/ax-qr.png'});await p.click('#qr-close');
// link route: a fresh device gets the parts through #pxq= links
const parts=await p.evaluate(async()=>(await PXQR.buildSet()).parts);
const p2=await (await b.newContext({viewport:{width:390,height:844}})).newPage();p2.on('pageerror',e=>errs.push('p2 '+e.message));
for(let i=0;i<parts.length;i++){const u=parts[i].replace(/^https:\/\/[^#]+/,U);await p2.goto(u,{waitUntil:'load',timeout:120000});await p2.waitForFunction(()=>window.PXQR,null,{timeout:60000});await p2.waitForTimeout(900);
 const m=await p2.evaluate(()=>({mode:document.getElementById('qrsave').dataset.mode,msg:document.getElementById('qr-scanmsg').textContent,ask:document.getElementById('qr-ask').textContent,hash:location.hash}));console.log(' link',i+1,JSON.stringify(m).slice(0,200));}
await p2.screenshot({path:'/tmp/ax-qr-phone.png'});
await p2.click('#qr-yes');await p2.waitForTimeout(2500);const rest=await p2.evaluate(()=>({medals:localStorage.getItem('pxd_medals'),hs:localStorage.getItem('pxd_hs_game7'),left:Object.keys(localStorage).filter(k=>/^pxq_/.test(k)).length}));
console.log('restored',JSON.stringify(rest));ok(rest.medals&&rest.hs==='1259'&&rest.left===0,'link restore failed');
// 3D world picks up colour help and text size
const p3=await ctx.newPage();p3.on('pageerror',e=>errs.push('kart '+e.message));await p3.goto(U+'kart/',{waitUntil:'load',timeout:120000});await p3.waitForFunction(()=>window.KART&&window.PXAccess,null,{timeout:60000});await p3.waitForTimeout(1500);
const k=await p3.evaluate(()=>({filter:getComputedStyle(document.querySelector('canvas')).filter,zoom:[...document.body.children].filter(e=>e.style.zoom==='1.3').length}));console.log('kart',JSON.stringify(k));
ok(/url/.test(k.filter),'3D world canvas filter');ok(k.zoom>0,'3D world HUD text size');await p3.screenshot({path:'/tmp/ax-kart.png'});
// rumble: a fake pad records effects; a bass thump through Web Audio and the canvas engine's shake both trigger it
await p.goto(U,{waitUntil:'load'});await p.waitForFunction(()=>window.A&&A.ready&&window.PXRumble,null,{timeout:60000});
const rb=await p.evaluate(async()=>{const fx=[];const pad={connected:true,id:'fake',axes:[0,0,0,0],buttons:[],vibrationActuator:{type:'dual-rumble',playEffect:(t,o)=>{fx.push(o);return Promise.resolve('complete');}}};navigator.getGamepads=()=>[pad];
 const ac=new AudioContext();await ac.resume();await new Promise(r=>setTimeout(r,300));const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=55;g.gain.value=0;o.connect(g);g.connect(ac.destination);o.start();
 g.gain.setValueAtTime(0,ac.currentTime+.2);g.gain.linearRampToValueAtTime(.9,ac.currentTime+.22);g.gain.linearRampToValueAtTime(.9,ac.currentTime+.8);g.gain.linearRampToValueAtTime(0,ac.currentTime+.85);
 await new Promise(r=>setTimeout(r,1500));const fromSound=fx.length;A.shake=9;await new Promise(r=>setTimeout(r,300));A.shake=0;
 return{peek:PXRumble.peek(),st:PXRumble.settings,state:ac.state,taps:PXRumble.taps(),fromSound,total:fx.length,first:fx[0]};});
console.log('rumble',JSON.stringify(rb));ok(rb.fromSound>=1,'sound thump did not rumble');ok(rb.total>rb.fromSound,'screen shake did not rumble');
await p.evaluate(()=>PXAccess.reset());
ok(!errs.length,'page errors: '+errs.slice(0,4).join(' | '));
console.log(bad.length?'FAIL '+bad.join('; '):'accessibility and QR backup checks passed');await b.close();process.exit(bad.length?1:0);})();
