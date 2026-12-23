/* Photo mode (js/photo.js) in 3D worlds: F4 opens it, the game clock freezes, the free camera moves, the shutter saves a
   JPEG to the album (IndexedDB), F4/Esc closes it and the game carries on. Then the hub album lists the pictures.
   Run: node tests/photo.e2e.js   (WORLDS=kart,quest to limit; screenshots in /tmp/photo-*.png) */
const { chromium } = require('playwright');const http=require('http'),fs=require('fs'),path=require('path');const ROOT=path.resolve(__dirname,'..');
const M={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2','.ogg':'audio/ogg','.mp3':'audio/mpeg','.webmanifest':'application/manifest+json','.glb':'model/gltf-binary'};
const PORT=8163;
http.createServer((q,r)=>{let p=decodeURIComponent(new URL(q.url,'http://x').pathname);if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);r.end();return;}r.writeHead(200,{'Content-Type':M[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);}).listen(PORT);
const ALL=['kart','quest','frontline','drift','west','kindle','rivertown','abyss'];
const WORLDS=process.env.WORLDS?process.env.WORLDS.split(','):ALL;
(async()=>{const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});const ctx=await b.newContext({viewport:{width:1280,height:720}});const bad=[];
for(const w of WORLDS){const Tw=Date.now();const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 try{
 await p.goto(`http://127.0.0.1:${PORT}/${w}/`,{waitUntil:'load',timeout:120000});
 await p.waitForFunction(()=>document.querySelector('.pxph-btn'),null,{timeout:60000});await p.waitForTimeout(1500);
 const T0=Date.now();const pre=(await p.screenshot({type:'jpeg',quality:92})).length;
 await p.keyboard.press('F4');await p.waitForTimeout(400);
 const s1=await p.evaluate(()=>({active:PXPhoto.active,st:PXPhoto.state,now:performance.now()}));
 await p.waitForTimeout(700);const now2=await p.evaluate(()=>performance.now());
 // move the camera with keys and drag
 await p.keyboard.down('KeyW');await p.waitForTimeout(600);await p.keyboard.up('KeyW');
 await p.mouse.move(500,360);await p.mouse.down();await p.mouse.move(420,330,{steps:6});await p.mouse.up();
 await p.evaluate(()=>PXPhoto.setFilter(2));await p.waitForTimeout(300);
 const s2=await p.evaluate(()=>PXPhoto.state);
 await p.screenshot({path:`/tmp/photo-${w}.png`});
 const shot=await p.evaluate(async()=>{const bl=await PXPhoto.shoot();return {size:bl&&bl.size,n:await PXAlbum.count()};});
 await p.keyboard.press('Escape');await p.waitForTimeout(500);
 const s3=await p.evaluate(()=>({active:PXPhoto.active,frozen:PXPhoto.state.frozen,hidden:document.querySelectorAll('[data-pxph-hide]').length}));
 const moved=s2.camera&&s1.st.camera&&Math.hypot(...s2.camera.map((v,i)=>v-s1.st.camera[i]));
 console.log(w,((Date.now()-Tw)/1000).toFixed(0)+'s',JSON.stringify({open:s1.active,frozenDt:+(now2-s1.now).toFixed(1),moved:+(moved||0).toFixed(2),yaw:+(s2.yaw-s1.st.yaw).toFixed(2),jpg:shot.size,pre,album:shot.n,after:s3}));
 const f=[];if(!s1.active)f.push('did not open');if(Math.abs(now2-s1.now)>1)f.push('clock ran while frozen');if(!(moved>.2))f.push('camera did not move');if(!(Math.abs(s2.yaw-s1.st.yaw)>.05))f.push('drag did not look');
 if(!(shot.size>Math.min(15000,pre*.45))&&w!=='abyss')f.push('photo too small '+shot.size+' vs screen '+pre);if(s3.active||s3.frozen||s3.hidden)f.push('did not close cleanly');if(errs.length)f.push('errors: '+errs.slice(0,3).join(' | '));
 if(f.length){bad.push(w+': '+f.join(', '));console.log('  FAIL',f.join(', '));}
 }catch(e){bad.push(w+': '+e.message.split('\n')[0]);console.log('  FAIL',e.message.split('\n')[0]);}
 await p.close();}
// hub album
const p=await ctx.newPage();await p.goto(`http://127.0.0.1:${PORT}/`,{waitUntil:'load',timeout:120000});await p.waitForFunction(()=>window.A&&A.ready,null,{timeout:60000});await p.waitForTimeout(1500);
const al=await p.evaluate(async()=>{document.getElementById('you').scrollIntoView();await new Promise(r=>setTimeout(r,800));return {count:document.getElementById('al-count')&&document.getElementById('al-count').textContent,thumbs:document.querySelectorAll('#al-peek img').length};});
console.log('hub album',JSON.stringify(al));
await p.click('#al-open').catch(e=>bad.push('album button: '+e.message.split('\n')[0]));await p.waitForTimeout(900);await p.screenshot({path:'/tmp/photo-album.png'});
const dlg=await p.evaluate(()=>({open:document.getElementById('album').open,items:document.querySelectorAll('#al-grid li').length}));console.log('album dialog',JSON.stringify(dlg));
if(!dlg.open||dlg.items<1)bad.push('hub album empty');
await b.close();console.log(bad.length?'FAIL '+bad.join('; '):'photo mode checks passed ('+WORLDS.join(', ')+' + hub album)');process.exit(bad.length?1:0);})();
