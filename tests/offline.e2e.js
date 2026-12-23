// End-to-end: the whole arcade works with no internet. Loads the hub over http, presses "Save every game offline",
// waits for the service worker to cache every file in offline.json, then cuts the network and opens the hub,
// canvas games and every 3D world, failing on any request the cache cannot answer.  Needs Playwright with Chromium.
//   node tests/offline.e2e.js            (all worlds)      WORLDS=kart,abyss node tests/offline.e2e.js
const { chromium } = require('playwright');
const path = require('path'), http = require('http'), fs = require('fs');
const ROOT = path.join(__dirname, '..'), WEB = +(process.env.PORT || 8148);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.glb': 'model/gltf-binary', '.bin': 'application/octet-stream', '.pdf': 'application/pdf', '.wasm': 'application/wasm' };
const web = http.createServer((q, r) => {
  let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html';
  const f = path.normalize(path.join(ROOT, p));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
let fails = 0; setTimeout(() => { console.log('FAIL timed out'); process.exit(1); }, 1500000).unref();
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const reg = JSON.parse(require('child_process').execFileSync(process.execPath, [path.join(ROOT, 'tools', 'registry.js')], { maxBuffer: 64 << 20 }).toString());
const worlds = [...new Set(reg.games.filter(g => g.href).map(g => g.href.replace(/^\.?\//, '').split(/[?#]/)[0]))]
  .filter(h => !process.env.WORLDS || process.env.WORLDS.split(',').some(w => h.startsWith(w + '/')));

(async () => {
  await new Promise(r => web.listen(WEB, r));
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1100, height: 760 } });
  const base = `http://127.0.0.1:${WEB}/`;
  const p = await ctx.newPage();
  await p.goto(base, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => navigator.serviceWorker && navigator.serviceWorker.controller, null, { timeout: 60000 }).catch(() => {});
  if (!(await p.evaluate(() => !!navigator.serviceWorker.controller))) { await p.reload({ waitUntil: 'domcontentloaded' }); await p.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 60000 }); }
  ok(true, 'service worker controls the hub');
  const t0 = Date.now();
  await p.evaluate(() => document.getElementById('offlineBtn').click());
  await p.waitForFunction(() => /Saved/.test(document.getElementById('offlineBtn').textContent), null, { timeout: 1200000 });
  const label = await p.evaluate(() => document.getElementById('offlineBtn').textContent.trim());
  ok(label === 'Saved for offline', `save button finished: "${label}" in ${Math.round((Date.now() - t0) / 1000)} s`);

  await ctx.setOffline(true);
  // page-level listeners only: the service worker's own background refreshes fail offline by design
  const misses = new Set();
  const watch = q => { q.on('requestfailed', x => { const u = x.url(); if (u.startsWith(base)) misses.add(u.slice(base.length)); });
    q.on('response', res => { if (res.url().startsWith(base) && res.status() >= 400) misses.add(res.url().slice(base.length) + ' ' + res.status()); }); };
  const titleOf = url => { const f = path.join(ROOT, url.endsWith('/') || !url ? url + 'index.html' : url); const m = fs.existsSync(f) && /<title>([^<]*)<\/title>/.exec(fs.readFileSync(f, 'utf8')); return m ? m[1].trim() : null; };
  const visit = async (url, label, ready) => {
    const q = await ctx.newPage(), errs = []; const before = misses.size; watch(q);
    q.on('pageerror', e => errs.push(e.message));
    try { await q.goto(base + url, { waitUntil: 'domcontentloaded', timeout: 60000 }); if (ready) await q.waitForFunction(ready, null, { timeout: 60000 }); else await sleep(6000); }
    catch (e) { errs.push(String(e.message).split('\n')[0]); }
    const want = titleOf(url), got = (await q.title().catch(() => '')).trim();
    if (want && got !== want) errs.push(`served the wrong page: "${got}" instead of "${want}"`);
    ok(!errs.length && misses.size === before, `offline: ${label}` + (errs.length ? '  errors: ' + errs.slice(0, 2).join(' | ') : '') + (misses.size > before ? '  missing: ' + [...misses].slice(before, before + 4).join(', ') : ''));
    await q.close();
  };
  await visit('', 'hub loads with every game listed', () => window.A && A.games && A.games.length > 500);
  await visit('docs/', 'docs site');
  if (fs.existsSync(path.join(ROOT, 'paper/index.html'))) await visit('paper/', 'Paper Edition page');
  // canvas games run inside the hub: open a handful of different packs
  const h = await ctx.newPage(), herr = []; h.on('pageerror', e => herr.push(e.message));
  await h.goto(base, { waitUntil: 'domcontentloaded' }); await h.waitForFunction(() => window.A && A.games.length > 500);
  for (const id of ['four', 'snake', 'sudoku6', 'chess', 'klondike', 'fruitmerge']) {
    const r = await h.evaluate(id => { const g = A.games.find(x => x.id === id); if (!g) return 'missing'; A.open(g); return 'ok'; }, id).catch(e => e.message);
    await sleep(1500); ok(r === 'ok' && !herr.length, 'offline canvas game ' + id + (herr.length ? ' ' + herr[0] : ''));
    await h.evaluate(() => A.close && A.close()).catch(() => {});
  }
  await h.close();
  for (const w of worlds) await visit(w, 'world ' + w);
  console.log(fails ? `\n${fails} FAILED` : '\nall offline checks passed');
  await browser.close(); web.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('FAIL ' + e.stack); process.exit(1); });
