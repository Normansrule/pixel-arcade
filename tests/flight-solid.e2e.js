/* Solid world for the flight games (SKY LANCERS sky/ and VANTAGE jet/): a jet flown into a mountainside, a hangar, a
   destroyer hull or the carrier island at 1.3x top speed, with long frame steps, must crash and explode where it meets
   the surface and must never end up inside it. Run: node tests/flight-solid.e2e.js */
const { chromium } = require('playwright');const http=require('http'),fs=require('fs'),path=require('path');const ROOT=path.resolve(__dirname,'..');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2'};
const PORT=8177;
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(new URL(q.url,'http://x').pathname);if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);r.end();return;}r.writeHead(200,{'Content-Type':M[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);}).listen(PORT);
(async()=>{const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage({viewport:{width:900,height:560}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
 const bad=[];const ok=(c,m)=>{if(!c){bad.push(m);console.log('  FAIL',m);}else console.log('  ok',m);};
 for(const [dir,hook,wpath] of [['sky','SKYLANCERS','./world.js'],['jet','VANTAGE','../sky/world.js']]){
  await p.goto(`http://127.0.0.1:${PORT}/${dir}/`,{waitUntil:'load',timeout:120000});await p.waitForFunction(h=>window[h]&&window[h].state==='menu',hook,{timeout:90000});
  const res=await p.evaluate(async([hook,wpath])=>{const H=window[hook],W=await import(wpath),out=[];
   const scen=['mountain','hangar','ship','island'];
   for(const sc of scen){H.brief({mode:'campaign',mi:0});H.launch();for(let i=0;i<5;i++)H.step(1/30);const G=H.G,pl=G.player,V=pl.p.constructor;let T,box=null,surf=null;
    if(sc==='mountain'){const I=W.ISLANDS.slice().sort((a,b)=>W.height(b.x,b.z)-W.height(a.x,a.z))[0];const top=W.height(I.x,I.z);T=new V(I.x,top*.55,I.z);surf='terrain';}
    else if(sc==='hangar'){const A=W.AIRFIELD,at=new V(A.x+70,0,A.z+40);const h=Math.max(0,W.height(at.x,at.z));const s=G.addSite('hangar',at,{team:1});s.mesh.updateMatrixWorld(true);box=new (await import('../vendor/three.module.min.js')).Box3().setFromObject(s.mesh);T=box.getCenter(new V());}
    else if(sc==='ship'){const at=new V(pl.p.x+2500,0,pl.p.z+400);const s=G.addShip(at,new V(0,0,1),0,{team:1});s.mesh.position.copy(s.p);s.mesh.updateMatrixWorld(true);box=new (await import('../vendor/three.module.min.js')).Box3().setFromObject(s.mesh);T=box.getCenter(new V());T.y=Math.min(T.y,6);}
    else{const c=G.carrier;c.speed=0;if(!c.mesh.visible){out.push({sc,skip:true});continue;}c.mesh.updateMatrixWorld(true);
     const ib=G.solidBoxes().islandBox;c.mesh.updateMatrixWorld(true);box=ib.clone().applyMatrix4(c.mesh.matrixWorld);T=box.getCenter(new V());}
    // approach horizontally from 700 m at 1.3x top speed, held on course, with 1/15 s frames
    const d=(sc==='hangar'?new V(1,1.1,.25):new V(1,0,.25)).normalize();pl.p.copy(T).addScaledVector(d,700);if(sc==='mountain'){pl.p.y=T.y;}const sp=(pl.s.vmax||200)*1.3;pl.landed=null;
    pl.q.setFromUnitVectors(new V(0,0,-1),d.clone().negate());let steps=0,inside=0;
    for(;steps<400&&pl.alive&&!pl.doomed;steps++){pl.v.copy(d).multiplyScalar(-sp);pl.sp=sp;pl.q.setFromUnitVectors(new V(0,0,-1),d.clone().negate());H.step(1/15);
     if(surf&&pl.p.y<W.height(pl.p.x,pl.p.z)-.5)inside++;if(box&&sc!=='island'){const sh=box.clone().expandByScalar(-1.5);if(sh.containsPoint(pl.p))inside++;}if(sc==='island'){const l=G.carrier.mesh.worldToLocal(pl.p.clone());if(G.solidBoxes().islandBox.clone().expandByScalar(-1.5).containsPoint(l))inside++;}}
    const crashed=!pl.alive||!!pl.doomed;let gap;if(surf)gap=pl.p.y-W.height(pl.p.x,pl.p.z);else if(sc==='island')gap=G.solidBoxes().islandBox.distanceToPoint(G.carrier.mesh.worldToLocal(pl.p.clone()));else gap=box.distanceToPoint(pl.p);
    out.push({sc,crashed,steps,inside,gap:+gap.toFixed(1),pos:pl.p.toArray().map(Math.round),T:T.toArray().map(Math.round)});}
   return out;},[hook,wpath]);
  for(const r of res){if(r.skip){console.log('  (no carrier in this mission)');continue;}ok(r.crashed,`${dir} ${r.sc}: crashes`);ok(r.inside===0,`${dir} ${r.sc}: never inside (${r.inside})`);ok(Math.abs(r.gap)<6,`${dir} ${r.sc}: explodes at the surface (gap ${r.gap} m) ${r.gap>=6?JSON.stringify(r):''}`);}}
 ok(!errs.length,'no page errors '+errs.slice(0,3).join(' | '));
 await b.close();srv.close();console.log(bad.length?'FLIGHT SOLID FAIL '+bad.length:'FLIGHT SOLID PASS');process.exit(bad.length?1:0);})();
