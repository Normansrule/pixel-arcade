/* Save backup as QR codes (hub, #you "Save backup" card).
   SHOW: the save (A.backupData) is deflated, base64url-coded and split into parts of PART characters; each part is a QR
   code holding a link to the arcade, <site>#pxq=<id>.<i>.<n>.<data>. The dialog cycles through the codes.
   RECEIVE, two ways: (1) point a phone's own camera at each code: every link opens the arcade, which keeps the part in
   localStorage (pxq_<id>_<i>, outside the backup prefix) and restores once it has them all; (2) "Scan QR codes" in the
   arcade reads the codes through the camera with jsQR (vendor/jsQR.js, loaded only then).
   Very big saves (Cubeholm worlds, Rivertown cities) would need dozens of codes: the largest items are left out above
   MAXPARTS and the dialog says so; the file backup still carries everything. */
(function(){
 const $=id=>document.getElementById(id);if(!$('qrsave')||!window.A)return;
 const PART=900,MAXPARTS=14,SITE=()=>{try{if(/^https?:$/.test(location.protocol)&&!/^(localhost|127\.|\[::1\])/.test(location.hostname))return location.origin+location.pathname;}catch(e){}return'https://normansrule.github.io/pixel-arcade/';};
 const b64=u8=>{let s='';for(let i=0;i<u8.length;i+=8192)s+=String.fromCharCode.apply(null,u8.subarray(i,i+8192));return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');};
 const unb64=s=>{s=s.replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u;};
 const CS=typeof CompressionStream!=='undefined';
 async function pipe(u8,T){const s=new Blob([u8]).stream().pipeThrough(new T('deflate-raw'));return new Uint8Array(await new Response(s).arrayBuffer());}
 async function pack(obj){const raw=new TextEncoder().encode(JSON.stringify(obj));return(CS?'z':'j')+b64(CS?await pipe(raw,CompressionStream):raw);}
 async function unpack(s){const u=unb64(s.slice(1));const raw=s[0]==='z'?await pipe(u,DecompressionStream):u;return JSON.parse(new TextDecoder().decode(raw));}

 /* ---------- build the code set ---------- */
 async function buildSet(){const full=A.backupData();let keys=Object.entries(full.keys).sort((a,b)=>b[1].length-a[1].length);let dropped=[];
  for(;;){const data=await pack({...full,keys:Object.fromEntries(keys),qr:1});if(Math.ceil(data.length/PART)<=MAXPARTS||!keys.length){
    const id=Math.random().toString(36).slice(2,6),n=Math.max(1,Math.ceil(data.length/PART)),parts=[];for(let i=0;i<n;i++)parts.push(`${SITE()}#pxq=${id}.${i+1}.${n}.${data.slice(i*PART,(i+1)*PART)}`);
    return{parts,items:keys.length,dropped};}
   // leave out the biggest items first (built worlds, cities), one at a time while they are big; medals, profile and
   // settings are kept to the end
   const keep=k=>/^pxd_(medals|medal_|profile|access|lvl|daily|favs)/.test(k);const order=keys.filter(k=>!keep(k[0]));const pool=order.length?order:keys;
   const cut=pool[0][1].length>2000?1:Math.max(1,Math.ceil(pool.length*.05));const gone=new Set(pool.slice(0,cut).map(k=>k[0]));dropped=dropped.concat([...gone]);keys=keys.filter(k=>!gone.has(k[0]));}}
 // version 23 codes from this encoder do not read back (checked with jsQR), so they are bumped to version 24
 function makeQR(text){let q=qrcode(0,'L');q.addData(text,'Byte');q.make();if(q.getModuleCount()===17+4*23){q=qrcode(24,'L');q.addData(text,'Byte');q.make();}return q;}
 function draw(canvas,text){const q=makeQR(text);const n=q.getModuleCount(),qz=3,cell=Math.max(3,Math.ceil(560/(n+qz*2))),sz=cell*(n+qz*2),off=qz*cell;canvas.width=canvas.height=sz;const x=canvas.getContext('2d');
  x.fillStyle='#fff';x.fillRect(0,0,sz,sz);x.fillStyle='#000';for(let r=0;r<n;r++)for(let c=0;c<n;c++)if(q.isDark(r,c))x.fillRect(off+c*cell,off+r*cell,cell,cell);return n;}

 /* ---------- show dialog ---------- */
 let set=null,idx=0,timer=0,playing=true;
 function show(i){if(!set)return;idx=(i+set.parts.length)%set.parts.length;draw($('qr-canvas'),set.parts[idx]);$('qr-part').textContent=set.parts.length>1?`Code ${idx+1} of ${set.parts.length}`:'One code';
  $('qr-dots').innerHTML=set.parts.map((_,k)=>`<i class="${k===idx?'on':''}"></i>`).join('');}
 function play(on){playing=on;clearInterval(timer);if(on&&set&&set.parts.length>1)timer=setInterval(()=>show(idx+1),1600);$('qr-play').textContent=on?'Pause':'Play';$('qr-play').hidden=!set||set.parts.length<2;}
 async function openShow(){const d=$('qrsave');mode('show');if(d.showModal&&!d.open)d.showModal();else d.setAttribute('open','');$('qr-info').textContent='Making your codes…';
  try{set=await buildSet();}catch(e){$('qr-info').textContent='Could not make the codes: '+e.message;return;}
  show(0);play(true);
  const N=set.parts.length,D=set.dropped.length;
  $('qr-info').textContent=(N===1?'Scan this code ':N===2?'Scan both codes, in either order, ':`Scan all ${N} codes, in any order, `)+'with the other device. Its camera app opens the arcade, which keeps each part; or press "Scan QR codes" on that device.'+(D?` ${D===1?'One very large item (a built world or city) is':D+' very large items (built worlds and cities) are'} too big for codes: use "Save to a file" for ${D===1?'it':'those'}.`:'');}

 /* ---------- receive: parts from links and the scanner ---------- */
 const store=(id,i,n,data)=>{try{localStorage.setItem(`pxq_${id}_${i}`,data);localStorage.setItem(`pxq_${id}_n`,String(n));}catch(e){}};
 function have(id){const n=+localStorage.getItem(`pxq_${id}_n`)||0;const got=[];for(let i=1;i<=n;i++)if(localStorage.getItem(`pxq_${id}_${i}`)!=null)got.push(i);return{n,got};}
 function clearParts(){const ks=[];for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(/^pxq_/.test(k))ks.push(k);}ks.forEach(k=>localStorage.removeItem(k));}
 function parse(text){const m=/#pxq=([a-z0-9]{2,8})\.(\d+)\.(\d+)\.([A-Za-z0-9_-]+)$/.exec(text||'');if(!m)return null;const i=+m[2],n=+m[3];if(!(n>=1&&n<=64&&i>=1&&i<=n))return null;return{id:m[1],i,n,data:m[4]};}
 let pending=null;
 async function took(p){store(p.id,p.i,p.n,p.data);const h=have(p.id);
  if(h.got.length<h.n){status(`Got code ${p.i} of ${p.n}. ${h.n-h.got.length} to go: scan the ${h.n-h.got.length===1?'last one':'next one'}.`,h);return false;}
  let s='';for(let i=1;i<=h.n;i++)s+=localStorage.getItem(`pxq_${p.id}_${i}`);
  try{const obj=await unpack(s);pending=obj;stopCam();mode('confirm');$('qr-ask').textContent=`All ${h.n} code${h.n>1?'s':''} read: ${Object.keys(obj.keys||{}).length} items (scores, medals, unlocks and settings). Restore them on this device? Items you already have are replaced.`;}
  catch(e){status('Those codes did not fit together. Show them again on the first device and rescan.',h);clearParts();}
  return true;}
 function status(t,h){$('qr-scanmsg').textContent=t;if(h)$('qr-got').innerHTML=Array.from({length:h.n},(_,k)=>`<i class="${h.got.includes(k+1)?'on':''}"></i>`).join('');}
 function mode(m){const d=$('qrsave');d.dataset.mode=m;$('qr-showv').hidden=m!=='show';$('qr-scanv').hidden=m!=='scan';$('qr-confv').hidden=m!=='confirm';$('qr-h').textContent=m==='show'?'Save as QR codes':m==='scan'?'Scan QR codes':'Restore from QR codes';if(m!=='show')play(false);}

 /* ---------- camera scanner ---------- */
 let stream=null,scanT=0;
 function loadJsQR(){return window.jsQR?Promise.resolve():new Promise((ok,no)=>{const s=document.createElement('script');s.src='vendor/jsQR.js';s.onload=ok;s.onerror=()=>no(new Error('scanner did not load'));document.head.appendChild(s);});}
 async function openScan(){const d=$('qrsave');mode('scan');if(d.showModal&&!d.open)d.showModal();else d.setAttribute('open','');status('Starting the camera…');
  try{await loadJsQR();stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment',width:{ideal:1280}},audio:false});}
  catch(e){status('No camera here (or it was blocked). On a phone, point the camera app at the codes instead.');return;}
  const v=$('qr-video');v.srcObject=stream;await v.play().catch(()=>{});status('Point the camera at the codes on the other screen.');
  const c=document.createElement('canvas'),x=c.getContext('2d',{willReadFrequently:true});
  const tick=async()=>{if(!stream)return;if(v.videoWidth){const s=Math.min(1,720/Math.max(v.videoWidth,v.videoHeight));c.width=v.videoWidth*s|0;c.height=v.videoHeight*s|0;x.drawImage(v,0,0,c.width,c.height);
    const r=window.jsQR(x.getImageData(0,0,c.width,c.height).data,c.width,c.height,{inversionAttempts:'dontInvert'});const p=r&&parse(r.data);
    if(p&&localStorage.getItem(`pxq_${p.id}_${p.i}`)==null){if(await took(p))return;}}
   scanT=setTimeout(tick,140);};tick();}
 function stopCam(){clearTimeout(scanT);if(stream){stream.getTracks().forEach(t=>t.stop());stream=null;}}

 /* ---------- wiring ---------- */
 $('bk-qr').onclick=openShow;$('bk-scan').onclick=openScan;
 $('qr-prev').onclick=()=>{play(false);show(idx-1);};$('qr-next').onclick=()=>{play(false);show(idx+1);};$('qr-play').onclick=()=>play(!playing);
 $('qr-close').onclick=()=>$('qrsave').close();$('qrsave').addEventListener('close',()=>{stopCam();play(false);});
 $('qr-no').onclick=()=>{pending=null;clearParts();$('qrsave').close();};
 $('qr-yes').onclick=()=>{if(!pending)return;try{const n=A.backupImport(JSON.stringify(pending));clearParts();$('qr-ask').textContent=`Restored ${n} items. Reloading…`;setTimeout(()=>location.reload(),900);}catch(e){$('qr-ask').textContent=e.message;}};
 // a part arriving by link (phone camera app opened the arcade)
 async function fromHash(){const p=parse(location.hash);if(!p)return;try{history.replaceState(null,'',location.pathname+location.search);}catch(e){}
  const d=$('qrsave');mode('scan');$('qr-video').hidden=true;if(d.showModal&&!d.open)d.showModal();else d.setAttribute('open','');
  if(!await took(p))$('qr-scanmsg').textContent+=' Point your camera app at the next code, or press "Use this camera" below.';}
 $('qr-cam').onclick=()=>{$('qr-video').hidden=false;openScan();};
 if(document.readyState==='complete')fromHash();else addEventListener('load',fromHash);
 addEventListener('hashchange',fromHash);
 window.PXQR={makeQR,buildSet,pack,unpack,parse,took,have,clearParts,get pending(){return pending;}};
})();
