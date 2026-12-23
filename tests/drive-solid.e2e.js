/* Solid world in NIGHT DRIVE (drive/): a car driven at 1.3x the fastest car's top speed, with long frames, into a lamp
   post, a tree, a highway pillar and a building must stop or bounce off on the near side and never pass through.
   Run: node tests/drive-solid.e2e.js */
const { chromium } = require('playwright');const http=require('http'),fs=require('fs'),path=require('path');const ROOT=path.resolve(__dirname,'..');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2'};
const PORT=8178;
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(new URL(q.url,'http://x').pathname);if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);r.end();return;}r.writeHead(200,{'Content-Type':M[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);}).listen(PORT);
(async()=>{const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage({viewport:{width:900,height:560}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
 const bad=[];const ok=(c,m)=>{if(!c){bad.push(m);console.log('  FAIL',m);}else console.log('  ok',m);};
 await p.goto(`http://127.0.0.1:${PORT}/drive/`,{waitUntil:'load',timeout:120000});await p.waitForFunction(()=>window.DRIVE&&window.DRIVE.state==='menu',null,{timeout:90000});
 const res=await p.evaluate(()=>{const D=window.DRIVE;D.start();const out=[],city=D.city;
  for(const kind of['lamp','tree','pillar','house','bld']){
   const cands=city.solids.filter(s=>s.kind===kind&&s.y0<1&&s.y1>2);if(!cands.length){out.push({kind,skip:true});continue;}
   let done=0;for(const s of cands.slice(0,200)){if(done>=3)break;const cx=(s.x0+s.x1)/2,cz=(s.z0+s.z1)/2,hw=(s.x1-s.x0)/2;
    // approach along +x from 60 m out, only where the 60 m run-up is clear of other solids
    const clear=(x,z)=>!city.solids.some(o=>o!==s&&x>o.x0-1.6&&x<o.x1+1.6&&z>o.z0-1.6&&z<o.z1+1.6);let fine=true;for(let x=cx-60;x<s.x0-1.6;x+=1)if(!clear(x,cz)){fine=false;break;}if(!fine)continue;
    const car=D.car;const y=city.heightAt(cx-60,cz,5);if(Math.abs(y-city.heightAt(cx,cz,5))>.5)continue;car.x=cx-60;car.z=cz;car.y=y;car.vy=0;car.onGround=true;car.a=Math.PI/2;car.w=0;car.dmg=0;
    const sp=(car.spec.max||70)*1.3;let maxX=-1e9,wreck=false;for(let i=0;i<40;i++){if(i<1||car.x<s.x0-3){car.vx=sp;car.vz=0;car.a=Math.PI/2;car.w=0;}const px=car.x,pz=car.z;D.step(.1);if(Math.hypot(car.x-px,car.z-pz)>15){wreck=true;break;}maxX=Math.max(maxX,car.x);}
    out.push({kind,wreck,through:maxX>s.x1,maxX:+(maxX-s.x0).toFixed(2),w:+(s.x1-s.x0).toFixed(2)});done++;}
   if(!done)out.push({kind,skip:true});}
  return out;});
 for(const r of res){if(r.skip){console.log('  (no clear run-up for',r.kind+')');continue;}ok(!r.through,`${r.kind} (${r.w} m wide): stopped on the near side (front of the car ${r.maxX} m from its face${r.wreck?', wrecked and towed':''})`);}
 ok(!errs.length,'no page errors '+errs.slice(0,3).join(' | '));
 await b.close();srv.close();console.log(bad.length?'DRIVE SOLID FAIL '+bad.length:'DRIVE SOLID PASS');process.exit(bad.length?1:0);})();
