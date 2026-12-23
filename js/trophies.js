/* PIXEL ARCADE · Trophy cabinet, Daily Challenge and save backup.
   Medals (stored in localStorage 'pxd_medals' as {id: 1|2|3} and 'pxd_medal_meta' as {id: {r, w, pb}}):
   - canvas solo games: BRONZE for finishing a round, SILVER at the js/medalpar.js silver score or any win,
     GOLD at the gold score (or a win that also reaches silver). Lower-is-better games: silver = a win, gold = 3 wins.
   - canvas versus games: BRONZE for a finished match, SILVER for beating the CPU on Normal, GOLD on Hard.
   - 3D worlds (recorded by js/kit3d/score.js): BRONZE for a round, SILVER after 3 rounds, GOLD after 3 new bests.
   Daily Challenge: one solo cabinet per UTC day, the same for everyone, with the game's random numbers seeded from
   the date so every player gets the same layout. It runs under its own id ("daily20261223-snake") so the best
   score of the day and the GitHub leaderboard are separate from normal play.
   Backup: every arcade key in localStorage is exported to a JSON file and can be imported back (checked). */
(function () {
'use strict';
const A = window.A, E = A && A._e; if (!A || !E) return;
const MK = 'pxd_medals', MM = 'pxd_medal_meta', DK = 'pxd_daily';
const rd = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v && typeof v === 'object' ? v : d; } catch (e) { return d; } };
const wr = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
const NAMES = ['', 'BRONZE', 'SILVER', 'GOLD'];
A.medals = () => rd(MK, {});
A.medalOf = id => A.medals()[id] | 0;
A.medalTarget = g => { const p = (window.PXPAR || {})[g.id]; return Array.isArray(p) ? p : null; };
function award(id, m) {
  const all = A.medals(); if ((all[id] | 0) >= m) return false;
  all[id] = m; wr(MK, all); const log = rd('pxd_medal_log', { l: [] }); log.l = [{ id, m, t: Date.now() }].concat(log.l || []).slice(0, 24); wr('pxd_medal_log', log);
  return true;
}
/* called by the cabinet loop when a round ends */
A.medalRound = (cur, g, won) => {
  if (!cur || !g || A.silent) return;
  const base = cur.base || cur.id, meta = rd(MM, {}), m = meta[base] || (meta[base] = { r: 0, w: 0, pb: 0 }); m.r++; if (won) m.w++; wr(MM, meta);
  { const pp = rd('pxd_passport', {}); if (!(base in pp)) { pp[base] = Date.now(); wr('pxd_passport', pp); } } // arcade passport stamp (js/passport.js)
  let got = 1;
  if (cur.vs) { if (E.hot || !A.cpu) got = 1; else if (won) got = A.lvl >= 2 ? 3 : A.lvl >= 1 ? 2 : 1; }
  else if (cur.low) { if (won) got = m.w >= 3 ? 3 : 2; }
  else {
    const t = A.medalTarget(byId(base) || cur), s = typeof g.score === 'number' && isFinite(g.score) ? g.score : 0;
    if (t) { if (s >= t[1] || (won && s >= t[0])) got = 3; else if (s >= t[0] || won) got = 2; }
    else if (won) got = m.w >= 3 ? 3 : 2;
  }
  if (award(base, got)) { A.toast(NAMES[got] + ' MEDAL!'); if (A.sfx) A.sfx('coin'); renderHub(); }
  if (cur.daily) dailyDone(cur, g);
};
const byId = id => A.games.find(x => x.id === id);

/* ---------------- Daily Challenge ---------------- */
const today = () => new Date().toISOString().slice(0, 10);
const hash = s => { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const pool = () => A.games.filter(g => !g.href && !g.vs && !g.low && !g.typing && Array.isArray((window.PXPAR || {})[g.id]));
A.dailyGame = (date = today()) => { const p = pool(); return p.length ? p[hash('pixel-arcade/' + date) % p.length] : null; };
A.dailyId = (date = today()) => 'daily' + date.replace(/-/g, '');
let realRandom = null;
const seedRandom = seed => { let a = seed >>> 0; if (!realRandom) realRandom = Math.random; Math.random = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const unseed = () => { if (realRandom) { Math.random = realRandom; realRandom = null; } };
A.openDaily = () => {
  const g = A.dailyGame(); if (!g) return;
  const date = today(), d = Object.assign({}, g, { id: A.dailyId(date) + '-' + g.id, base: g.id, daily: date, name: g.name });
  // every round of today's challenge starts from the same seed, so everyone plays the same layout
  d.make = function () { seedRandom(hash('seed/' + date)); return g.make.apply(this, arguments); };
  A.open(d);
};
const open0 = A.open, close0 = A.close;
A.open = game => { if (!game || !game.daily) unseed(); return open0(game); };
A.close = () => { unseed(); return close0(); };
function dailyDone(cur, g) {
  const st = rd(DK, { last: '', streak: 0, best: {} }), date = cur.daily, s = g.score | 0;
  if (st.last !== date) { const y = new Date(Date.parse(date) - 864e5).toISOString().slice(0, 10); st.streak = st.last === y ? (st.streak | 0) + 1 : 1; st.last = date; st.top = Math.max(st.top | 0, st.streak); }
  st.best = st.best || {}; if (!(date in st.best) || s > st.best[date]) st.best[date] = s;
  const keys = Object.keys(st.best).sort(); while (keys.length > 60) delete st.best[keys.shift()];
  wr(DK, st); renderHub();
}
A.dailyState = () => rd(DK, { last: '', streak: 0, best: {} });

/* ---------------- Save backup ---------------- */
// Only the arcade's own keys travel: every key starting with an arcade prefix or a world folder name.
const PREFIX = /^(pxd|pa|px|runline|petbrawl|cubeholm|rivertown|pressagain|kart|abyss|manor|zombies|heist|tanks|west|shadow|drift|dropzone|surf|quest|titans|royale|gp|orbit|arena|frontline|breach|critters|strike|moba|sky|rts|pets|summit|extract|looter|campaign|siege|parkour|festival|monsters|voxel|plaza|tumble|brawl|striker|skate|suspects|rocket|city|ashen|fight|hoops|bastion|links|rescue|courier|bow|builder|drive|ink|void|warfront|heroes|scope)[._-]/;
A.backupData = () => { const out = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (PREFIX.test(k)) out[k] = localStorage.getItem(k); } return { app: 'pixel-arcade', v: 1, at: new Date().toISOString(), keys: out }; };
A.backupExport = () => {
  const data = JSON.stringify(A.backupData()), url = URL.createObjectURL(new Blob([data], { type: 'application/json' })), a = document.createElement('a');
  a.href = url; a.download = 'pixel-arcade-save-' + today() + '.json'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
  return Object.keys(JSON.parse(data).keys).length;
};
// returns the number of keys restored, or throws with a readable message
A.backupImport = text => {
  if (typeof text !== 'string' || text.length > 4e6) throw new Error('That file is too big to be an arcade save.');
  let d; try { d = JSON.parse(text); } catch (e) { throw new Error('That file is not an arcade save (not JSON).'); }
  if (!d || d.app !== 'pixel-arcade' || !d.keys || typeof d.keys !== 'object') throw new Error('That file is not a Pixel Arcade save.');
  const ok = Object.entries(d.keys).filter(([k, v]) => typeof k === 'string' && k.length < 120 && PREFIX.test(k) && typeof v === 'string' && v.length < 1e6);
  if (!ok.length) throw new Error('The save is empty.');
  for (const [k, v] of ok) localStorage.setItem(k, v);
  return ok.length;
};

/* ---------------- hub section ---------------- */
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const tc = s => (E.tc ? E.tc(s) : s);
const thumb = g => g.img || ('docs/thumbs/' + g.id + '.jpg');
function counts() {
  const all = A.medals(), c = [0, 0, 0, 0]; for (const g of A.games) c[all[g.id] | 0]++;
  return { b: c[1], s: c[2], g: c[3], n: A.games.length, pts: c[1] + 2 * c[2] + 3 * c[3] };
}
function untilMidnight() { const n = new Date(), m = Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate() + 1); const s = Math.max(0, (m - n) / 1000 | 0); return `${s / 3600 | 0}h ${String((s % 3600) / 60 | 0).padStart(2, '0')}m`; }
function renderHub() {
  const sec = $('you'); if (!sec) return;
  const g = A.dailyGame(), st = A.dailyState(), date = today(), best = st.best && date in st.best ? st.best[date] : null, t = g && A.medalTarget(g);
  if (g) {
    $('dc-img').src = thumb(g); $('dc-img').alt = tc(g.name);
    $('dc-name').textContent = tc(g.name); $('dc-how').textContent = g.how ? g.how.charAt(0) + g.how.slice(1).toLowerCase() : '';
    $('dc-best').textContent = best === null ? 'Not played yet' : best.toLocaleString();
    $('dc-goal').textContent = t ? t[1].toLocaleString() : 'Win';
    $('dc-streak').textContent = (st.last === date || st.last === new Date(Date.now() - 864e5).toISOString().slice(0, 10)) ? (st.streak | 0) : 0;
    $('dc-clock').textContent = untilMidnight();
  }
  const c = counts();
  $('tc-gold').textContent = c.g; $('tc-silver').textContent = c.s; $('tc-bronze').textContent = c.b; $('tc-total').textContent = c.n;
  const pct = c.n ? c.pts / (3 * c.n) : 0; $('tc-bar').style.setProperty('--p', (pct * 100).toFixed(1) + '%'); $('tc-pct').textContent = (pct * 100).toFixed(pct < .1 ? 1 : 0) + '%';
  const log = rd('pxd_medal_log', { l: [] }).l || [], shelf = $('tc-shelf');
  const seen = new Set(), uniq = log.filter(e => !seen.has(e.id) && seen.add(e.id));
  shelf.innerHTML = uniq.length ? uniq.slice(0, 8).map(e => { const gm = byId(e.id); return gm ? `<li class="cup m${e.m}" title="${esc(NAMES[e.m].toLowerCase())} · ${esc(tc(gm.name))}"><i></i><span>${esc(tc(gm.name))}</span></li>` : ''; }).join('')
    : '<li class="cup empty"><i></i><span>Finish any game to earn your first bronze</span></li>';
}
function room() {
  const dlg = $('troom'); if (!dlg) return; const all = A.medals(), cats = [...new Set(A.games.map(g => g.cat))];
  const sel = $('tr-cat').value || 'ALL', list = A.games.filter(g => sel === 'ALL' || g.cat === sel);
  $('tr-cat').innerHTML = ['ALL', ...cats].map(c => `<option value="${esc(c)}"${c === sel ? ' selected' : ''}>${c === 'ALL' ? 'Every category' : esc(tc(c))}</option>`).join('');
  $('tr-grid').innerHTML = list.map(g => { const m = all[g.id] | 0, t = !g.href && !g.vs && A.medalTarget(g);
    const goal = g.href ? 'Bronze: a round · Silver: 3 rounds · Gold: 3 new bests' : g.vs ? 'Bronze: a match · Silver: beat Normal CPU · Gold: beat Hard CPU' : g.low ? 'Bronze: a round · Silver: a win · Gold: 3 wins' : t ? `Bronze: a round · Silver: ${t[0].toLocaleString()} · Gold: ${t[1].toLocaleString()}` : 'Bronze: a round · Silver: a win · Gold: 3 wins';
    return `<li class="tr m${m}"><button type="button" data-id="${esc(g.id)}"><span class="tr-med" aria-label="${m ? NAMES[m].toLowerCase() + ' medal' : 'no medal yet'}"></span><b>${esc(tc(g.name))}</b><small>${esc(goal)}</small></button></li>`; }).join('');
}
function wire() {
  const sec = $('you'); if (!sec) return;
  $('dc-play').onclick = e => { e.preventDefault(); A.openDaily(); };
  $('dc-board').onclick = async e => { e.preventDefault(); const g = A.dailyGame(), out = $('dc-lb'); out.hidden = false; out.textContent = 'Loading today\'s leaderboard…';
    try { const rows = await A.leaderboard(A.dailyId() + '-' + g.id); out.innerHTML = rows && rows.length ? '<ol>' + rows.slice(0, 10).map(r => `<li><b>${esc(r.user || r.name || '?')}</b><span>${esc(String(r.score))}</span></li>`).join('') + '</ol>' : 'No scores posted yet today. Finish a round and press POST SCORE to be first.'; }
    catch (err) { out.textContent = 'The leaderboard needs an internet connection. Your best today is saved on this device.'; } };
  $('tc-open').onclick = () => { room(); const d = $('troom'); if (d.showModal) d.showModal(); else d.setAttribute('open', ''); };
  $('tr-close').onclick = () => $('troom').close();
  $('tr-cat').onchange = room;
  $('tr-grid').onclick = e => { const b = e.target.closest('button[data-id]'); if (!b) return; const g = byId(b.dataset.id); if (!g) return; $('troom').close(); if (g.href) location.href = g.href; else A.open(g); };
  $('bk-save').onclick = () => { const n = A.backupExport(); $('bk-msg').textContent = `Saved ${n} items to a file. Keep it somewhere safe, or open it on another device.`; };
  $('bk-load').onclick = () => $('bk-file').click();
  $('bk-file').onchange = async () => { const f = $('bk-file').files[0]; if (!f) return; try { const n = A.backupImport(await f.text()); $('bk-msg').textContent = `Restored ${n} items. Reloading…`; setTimeout(() => location.reload(), 900); } catch (err) { $('bk-msg').textContent = err.message; } $('bk-file').value = ''; };
  renderHub(); setInterval(() => { if (E.state === 'hub') { const c = $('dc-clock'); if (c) c.textContent = untilMidnight(); } }, 30000);
}
A.trophiesRender = renderHub;
if (A.ready) wire(); else addEventListener('arcade-ready', wire, { once: true });
})();
