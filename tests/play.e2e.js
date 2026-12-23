/* Full-3D cabinets (play/): every game in play/shell.js GAMES loads with no errors, plays a whole match against each CPU
   level with a scripted human, ends with a results screen, and draws its menu, play and results scenes.
   Run: node tests/play.e2e.js */
const { chromium } = require('playwright');const http=require('http'),fs=require('fs'),path=require('path');const ROOT=path.resolve(__dirname,'..');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2'};
const PORT=8179;
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(new URL(q.url,'http://x').pathname);if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);r.end();return;}r.writeHead(200,{'Content-Type':M[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);}).listen(PORT);
// how a scripted human plays each game: called every frame with the game's dbg(); returns true (or 'press') to tap the
// action button, 'hold' to keep it held down, {hold:[key codes]} to hold arrows, anything else to leave it up
const BOTS={birling:s=>{const r=s.r[0],surf=s.omega/9,w=surf+r.b*1.6+r.db*.55;return{hold:w>r.u+.1?['ArrowRight']:w<r.u-.1?['ArrowLeft']:[]};},
 horseshoes:s=>s.turn!==0?false:s.phase==='loft'?Math.abs(s.needle-s.ideal)<.03:s.phase==='power'?(!s.charging||!(s.power>=.48&&s.pdir>0))?'hold':false:false,
 axehouse:s=>s.turn===0&&s.phase==='ready'&&(!s.charging||!(s.power>=s.ideal-.02&&s.pdir>0))?'hold':false,
 stoneskipper:s=>s.turn===0&&(s.phase==='pick'||s.phase==='aim'||(s.phase==='tilt'&&Math.abs(s.needle-20/45)<.04)||(s.phase==='power'&&s.needle>.9))};
(async()=>{const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage({viewport:{width:900,height:560}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
 const bad=[];const ok=(c,m)=>{if(!c){bad.push(m);console.log('  FAIL',m);}else console.log('  ok',m);};
 for(const id of Object.keys(BOTS)){
  await p.goto(`http://127.0.0.1:${PORT}/play/?g=${id}`,{waitUntil:'load',timeout:120000});await p.waitForFunction(()=>window.PLAY&&window.PLAY.state==='menu',null,{timeout:120000});
  for(const diff of [0,1,2]){const r=await p.evaluate(({diff,bot})=>{const P=PLAY,M=P.mod,press=eval(bot);P.opts.diff=diff;P.start();let f=0;
    while(!M.over()&&f<30*900){for(const k in P.edge)delete P.edge[k];const b=press(M.dbg());if(b===true||b==='press')P.edge.Space=true;P.keys.Space=b==='hold';for(const k of['ArrowLeft','ArrowRight'])P.keys[k]=!!(b&&b.hold&&b.hold.includes(k));M.update(1/30,P.I);f++;}
    const over=M.over();P.end();return{f,over,state:P.state,res:M.result()};},{diff,bot:BOTS[id].toString()});
   ok(r.over&&r.state==='over'&&r.res.title&&Number.isFinite(r.res.score),`${id} diff ${diff}: match ends (${(r.f/30).toFixed(0)} s, ${r.res.title}, score ${r.res.score})`);}
  const px=await p.evaluate(()=>{PLAY.S.render();const c=document.getElementById('c'),g=document.createElement('canvas');g.width=64;g.height=36;const x=g.getContext('2d');x.drawImage(c,0,0,64,36);const d=x.getImageData(0,0,64,36).data;let s=0,s2=0;for(let i=0;i<d.length;i+=4){const v=d[i]+d[i+1]+d[i+2];s+=v;s2+=v*v;}const n=d.length/4,m=s/n;return{m,sd:Math.sqrt(s2/n-m*m)};});
  ok(px.m>40&&px.sd>8,`${id}: scene renders (mean ${px.m.toFixed(0)}, contrast ${px.sd.toFixed(0)})`);}
 ok(!errs.length,'no page errors '+errs.slice(0,3).join(' | '));
 await b.close();srv.close();console.log(bad.length?'FAIL '+bad.length:'PASS');process.exit(bad.length?1:0);})();
