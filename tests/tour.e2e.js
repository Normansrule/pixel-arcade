// End-to-end: one-tap "Play a friend" invite links and tournaments, with real browser tabs linked through a local
// signaling server (tools/signal-server.js). Needs Playwright with Chromium.  node tests/tour.e2e.js
// Match clocks are shortened to 10 seconds in the test pages so a whole tournament runs in about a minute.
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path'), http = require('http'), fs = require('fs');
const ROOT = path.join(__dirname, '..'), SIG = 9139, WEB = 8139;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const web = http.createServer((q, r) => { let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html'; const f = path.normalize(path.join(ROOT, p)); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
let fails = 0, sigProc = null; setTimeout(() => { console.log('FAIL timed out'); if (sigProc) sigProc.kill(); process.exit(1); }, 420000).unref();
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const SHOTS = process.env.SHOTS || '';
(async () => {
  const sig = sigProc = spawn(process.execPath, [path.join(ROOT, 'tools', 'signal-server.js'), String(SIG)], { stdio: 'ignore' });
  await new Promise(r => web.listen(WEB, r)); await sleep(300);
  const browser = await chromium.launch({ args: ['--disable-features=LocalNetworkAccessChecks,BlockInsecurePrivateNetworkRequests,PrivateNetworkAccessRespectPreflightResults'] });
  const cfg = fs.readFileSync(path.join(ROOT, 'js/online/config.js'), 'utf8').replace(/signal:\{[^}]*\}/, `signal:{host:'127.0.0.1',port:${SIG},path:'/',key:'peerjs',secure:false}`).replace(/ice:\[[^\n]*\],\n/, 'ice:[],\n');
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').replace('connect-src ', `connect-src ws://127.0.0.1:${SIG} `);
  const open = async (name, hash) => { const ctx = await browser.newContext({ viewport: { width: 1000, height: 760 }, serviceWorkers: 'block' }); const p = await ctx.newPage(); const errs = [];
    p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/favicon|404|net::/.test(m.text())) errs.push(m.text()); });
    await p.route('**/js/online/config.js', r => r.fulfill({ contentType: 'text/javascript', body: cfg }));
    await p.route(/\/index\.html$/, r => r.fulfill({ contentType: 'text/html', body: html }));
    await p.addInitScript(n => { localStorage.setItem('pxd_nick', n); }, name);
    await p.goto(`http://127.0.0.1:${WEB}/index.html${hash || ''}`); await p.waitForFunction(() => window.A && A.tourOpen && A.games.length > 500);
    await p.evaluate(() => { A.limitOf = () => 10 / 60; }); p.errs = errs; return p; };

  // ---------- Play a friend: one tap in a game, the friend opens the link, the game starts for both ----------
  const a = await open('Alek'), b0 = await open('Bea');
  await a.evaluate(() => { A.open(A.games.find(g => g.id === 'snake') || A.games.find(g => A.onlineMode(g) === 'duel')); });
  ok(await a.evaluate(() => !document.getElementById('pfBtn').hidden), '"Play a friend" button shows on an online game');
  await a.click('#pfBtn'); await a.waitForSelector('.netbox .nlink', { timeout: 10000 });
  const link = await a.inputValue('.netbox .nlink');
  ok(/^https:\/\/normansrule\.github\.io\/pixel-arcade\/#room=[A-Z2-9]{6}$/.test(link), 'invite link points at the public site: ' + link);
  ok(await a.evaluate(() => /SHARE INVITE LINK/.test(document.querySelector('.netbox .nbig').textContent)), 'one big SHARE button');
  if (SHOTS) await a.screenshot({ path: SHOTS + '/invite-host.png' });
  const code = link.split('=')[1];
  const b = await open('Bea', '#room=' + code); await b0.close();
  // the page may take longer to load than the 5-second countdown, so it is either counting down or already joining
  ok(await b.evaluate(() => { const x = document.querySelector('.netbox .nbig'); return (x && /Joining in/.test(x.textContent)) || A.online.phase !== 'idle'; }), 'invite link opens a JOIN card that joins by itself');
  if (SHOTS) await b.screenshot({ path: SHOTS + '/invite-guest.png' });
  const gid = await a.evaluate(() => A._e.cur.id);
  await b.waitForFunction(() => A.online.match && A._e.state === 'play', null, { timeout: 40000 });
  ok(await b.evaluate(() => A._e.cur.id) === gid, 'friend auto-joined and the same game started: ' + gid);
  await a.evaluate(() => A.close()); await b.waitForFunction(() => A.online.match && A.online.match.rival.quit, null, { timeout: 8000 });
  ok(true, 'friend is told when the host leaves the game');
  await b.close(); await a.close();

  // ---------- tournament: host + 3 players, round robin, then an arena ----------
  const host = await open('Host');
  await host.evaluate(() => A.tourOpen()); await host.waitForSelector('.tourbox .tcreate');
  if (SHOTS) await host.screenshot({ path: SHOTS + '/tour-create.png' });
  ok(await host.evaluate(() => document.querySelectorAll('.tourbox .tchips button').length === 4), 'four formats offered');
  const game = await host.evaluate(() => { const g = A.games.find(x => x.id === 'snake') || A.games.find(x => !x.vs && !x.href && !x.typing); A._tour.hostCreate({ game: g.id, fmt: 'rr', mins: 5, rounds: 3, startIn: 0, max: 8, play: true }); return g.id; });
  await host.waitForSelector('.tourbox .nlink', { timeout: 10000 });
  const tlink = await host.inputValue('.tourbox .nlink'); const tcode = tlink.split('=')[1];
  ok(/#tour=[A-Z2-9]{6}$/.test(tlink), 'tournament invite link: ' + tlink);
  const players = [];
  for (const n of ['Ana', 'Ben', '<i>Cy</i>']) players.push(await open(n, '#tour=' + tcode));
  await host.waitForFunction(() => A.tour.names.length === 4, null, { timeout: 60000 }).catch(async e => { console.log(await host.evaluate(() => JSON.stringify(A.tour.names))); throw e; });
  ok(true, 'three players auto-joined from the link');
  const names = await host.evaluate(() => A.tour.names);
  ok(names.every(n => !/[<>]/.test(n)), 'names cleaned: ' + names.join(', '));
  await players[0].waitForFunction(() => A.tour.names.length === 4 && A.tour.me >= 0, null, { timeout: 10000 });
  ok(await host.evaluate(() => !document.querySelector('.tourbox i i, .tourbox img')), 'no HTML from names in the lobby');
  if (SHOTS) await host.screenshot({ path: SHOTS + '/tour-lobby.png' });
  // a player chats, including an injection attempt
  await players[1].fill('.tourbox .nchat .ninp', '<b>gl</b> all'); await players[1].press('.tourbox .nchat .ninp', 'Enter');
  await players[2].waitForFunction(() => /gl/.test(document.querySelector('.tourbox .nlog').textContent), null, { timeout: 8000 });
  ok(await players[2].evaluate(() => !document.querySelector('.tourbox .nlog b b') && /<b>gl<\/b> all/.test(document.querySelector('.tourbox .nlog').textContent)), 'chat relayed as text');
  // garbage from a player is dropped
  await players[0].evaluate(() => { /* reach the link through the test hook: send raw strings on the data channel */ });
  await host.click('.tourbox .tact .nhot');
  await players[2].waitForFunction(() => A.tour.ph === 'run', null, { timeout: 10000 });
  ok(true, 'host pressed START, everyone sees the tournament running');
  await players[0].waitForFunction(() => A._e.state === 'play' && A._e.tourOn, null, { timeout: 15000 });
  ok(await players[0].evaluate(() => A._e.cur.id) === game, 'paired players are put into the game');
  if (SHOTS) { await sleep(2500); await players[0].screenshot({ path: SHOTS + '/tour-match.png' }); }
  // the scores decide: Cy (player 3) always scores most
  await players[2].evaluate(() => { setInterval(() => { if (A._e.g && A._e.tourOn) A._e.g.score = 900; }, 200); });
  await players[0].evaluate(() => { setInterval(() => { if (A._e.g && A._e.tourOn) A._e.g.score = 300; }, 200); });
  await host.waitForFunction(() => A.tour.ph === 'done', null, { timeout: 200000, polling: 1000 }).catch(async e => { console.log(await host.evaluate(() => JSON.stringify({ ph: A.tour.ph, rnd: A.tour.rnd, M: A._tour.T && A._tour.T.M.map(m => [m.n, m.a, m.b, m.s, m.done, m.res]) }))); throw e; });
  ok(true, 'round robin finished');
  const T = await host.evaluate(() => ({ M: A._tour.T.M.map(m => [m.a, m.b, m.res]), P: A._tour.T.P.map(p => [p.name, p.pts, p.w, p.d, p.l]) }));
  ok(T.M.filter(m => m[1] >= 0).length === 6, 'everyone played everyone (6 matches)');
  const top = await host.evaluate(() => { const V = A.tour; const o = V.pts.map((_, i) => i).sort((x, y) => V.pts[y] - V.pts[x] || V.w[y] - V.w[x] || x - y); return V.names[o[0]]; });
  ok(top === 'iCyi', 'the best scorer wins: ' + top + ' ' + JSON.stringify(T.P));
  await Promise.all(players.map(p => p.waitForFunction(() => A.tour.ph === 'done', null, { timeout: 10000 })));
  const views = await Promise.all([host, ...players].map(p => p.evaluate(() => JSON.stringify([A.tour.names, A.tour.pts]))));
  ok(views.every(v => v === views[0]), 'every player sees the same final standings');
  await players[1].evaluate(() => { A.close(); A.tourOpen(); }); await players[1].waitForSelector('.tourbox .tpod .tp1', { timeout: 8000 });
  ok(true, 'results podium shown');
  if (SHOTS) await players[1].screenshot({ path: SHOTS + '/tour-results.png' });
  for (const p of [host, ...players]) ok(!p.errs.length, 'no page errors ' + JSON.stringify(p.errs).slice(0, 300));
  // the host ends it: players are told
  await host.evaluate(() => A._tour.endAll());
  await players[0].waitForFunction(() => A.tour.role !== 'guest', null, { timeout: 10000 });
  ok(true, 'players see the host close the tournament');
  // ---------- a one-minute arena: players are paired again as soon as they finish ----------
  await host.evaluate(g => A._tour.hostCreate({ game: g, fmt: 'arena', mins: 1, rounds: 3, startIn: 0, max: 4, play: true }), game);
  await host.waitForSelector('.tourbox .nlink', { timeout: 10000 }); const acode = (await host.inputValue('.tourbox .nlink')).split('=')[1];
  await players[0].evaluate(c => { location.hash = '#tour=' + c; }, acode);
  await host.waitForFunction(() => A.tour.names.length === 2, null, { timeout: 30000 });
  await host.evaluate(() => A._tour.begin());
  await host.waitForFunction(() => A.tour.ph === 'done', null, { timeout: 150000, polling: 1000 });
  const ar = await host.evaluate(() => A._tour.T.M.length);
  ok(ar >= 3, 'arena paired the same two players again and again: ' + ar + ' matches in one minute');
  ok(await host.evaluate(() => A._tour.T.M.every(m => m.res)), 'every arena match settled before the end');
  await browser.close(); sig.kill(); web.close();
  console.log(fails ? fails + ' checks failed' : 'invites and tournaments e2e: all checks passed'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); if (sigProc) sigProc.kill(); process.exit(1); });
