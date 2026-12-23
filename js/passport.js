/* PIXEL ARCADE · Arcade passport.
   Every game you finish a round of stamps your passport: one region per category (Sports, Puzzle, ...), one stamp per game.
   Dates come from localStorage 'pxd_passport' {id: time} (written by js/trophies.js for cabinets and js/kit3d/score.js
   for 3D worlds); games played before the passport existed are found in 'pxd_medal_meta' and stamped "EARLY".
   A region visa is issued at a quarter of its games, a gold seal at all of them, and the passport rank grows with stamps.
   Hub card: #pp-* in the #you section. Dialog: #passport. */
(function () {
'use strict';
const A = window.A; if (!A || !A.games) return;
const $ = id => document.getElementById(id); if (!$('pp-card')) return;
const rd = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v && typeof v === 'object' ? v : d; } catch (e) { return d; } };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const tc = s => String(s).toLowerCase().replace(/(^|[\s(-])([a-z])/g, (m, a, b) => a + b.toUpperCase());
const RANKS = [[0, 'Day tripper'], [5, 'Tourist'], [20, 'Traveller'], [60, 'Explorer'], [150, 'Globetrotter'], [300, 'Ambassador'], [500, 'Legend of the arcade']];
// a region per category: its own ink colour and a made-up place name on the visa
const REGION = { SPORTS: ['#1f9d55', 'Stadium Coast'], CLASSICS: ['#d9480f', 'Old Town'], VERSUS: ['#c2255c', 'The Duel Isles'], 'RETRO 3D': ['#1971c2', 'Polygon Heights'], BOARD: ['#7048e8', 'Tabletop Plains'],
  PUZZLE: ['#e8a400', 'Brainpine Hills'], ACTION: ['#e03131', 'Blast Canyon'], CARDS: ['#0c8599', 'Shuffle Bay'], SIM: ['#5c940d', 'Tinker Valley'], PARTY: ['#d6336c', 'Confetti Quay'] };
const regionOf = c => REGION[c] || ['#868e96', tc(c)];
const hash = s => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
let tab = null;

function data() {
  const pp = rd('pxd_passport', {}), meta = rd('pxd_medal_meta', {}), medals = rd('pxd_medals', {});
  const got = {}; let early = 0;
  for (const g of A.games) { const id = g.id; if (id in pp) got[id] = pp[id]; else if ((meta[id] && meta[id].r) || medals[id]) { got[id] = 0; early++; } }
  const cats = [...new Set(A.games.map(g => g.cat))];
  const regions = cats.map(c => { const list = A.games.filter(g => g.cat === c), n = list.filter(g => g.id in got).length; return { c, list, n, total: list.length, visa: n >= Math.ceil(list.length / 4), seal: n === list.length }; });
  const count = Object.keys(got).length, rank = RANKS.filter(r => count >= r[0]).pop(), next = RANKS.find(r => r[0] > count);
  const dates = Object.values(got).filter(t => t > 0), first = dates.length ? Math.min(...dates) : 0;
  return { got, regions, count, rank, next, first, early, total: A.games.length };
}
const fmt = t => t ? new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: '2-digit' }).toUpperCase() : 'EARLY';

/** An inked stamp as SVG: the shape, tilt and border pattern come from the game id, the ink from its region. */
function stamp(g, t, size) {
  const [ink] = regionOf(g.cat), h = hash(g.id), shape = h % 4, rot = ((h >> 3) % 25) - 12, name = tc(g.name).slice(0, 22);
  const words = name.split(' '), lines = []; let cur = '';
  for (const w of words) { if ((cur + ' ' + w).trim().length > 11 && cur) { lines.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); } lines.push(cur);
  const L = lines.slice(0, 2), fs = L.some(l => l.length > 9) ? 10 : 12;
  let frame;
  if (shape === 0) frame = '<circle cx="50" cy="50" r="44" fill="none" stroke-width="3.5"/><circle cx="50" cy="50" r="38" fill="none" stroke-width="1.3"/>';
  else if (shape === 1) frame = '<rect x="7" y="16" width="86" height="68" rx="9" fill="none" stroke-width="3.5"/><rect x="12" y="21" width="76" height="58" rx="5" fill="none" stroke-width="1.3" stroke-dasharray="3 2"/>';
  else if (shape === 2) frame = '<polygon points="30,6 70,6 94,30 94,70 70,94 30,94 6,70 6,30" fill="none" stroke-width="3.5"/><polygon points="32,12 68,12 88,32 88,68 68,88 32,88 12,68 12,32" fill="none" stroke-width="1.3"/>';
  else frame = '<ellipse cx="50" cy="50" rx="46" ry="36" fill="none" stroke-width="3.5"/><ellipse cx="50" cy="50" rx="40" ry="30" fill="none" stroke-width="1.3" stroke-dasharray="1 3"/>';
  const y0 = 50 - (L.length - 1) * fs * .55;
  return `<svg class="pp-stamp" viewBox="0 0 100 100" width="${size}" height="${size}" style="--ink:${ink};transform:rotate(${rot}deg)" aria-hidden="true"><g stroke="${ink}" fill="${ink}" filter="url(#pp-rough)">${frame}`
    + `<text x="50" y="${shape === 1 ? 32 : 29}" font-size="6.2" text-anchor="middle" letter-spacing=".6" stroke="none">${esc(regionOf(g.cat)[1].toUpperCase())}</text>`
    + L.map((l, i) => `<text x="50" y="${y0 + i * fs * 1.1 + fs * .35}" font-size="${fs}" font-weight="700" text-anchor="middle" stroke="none">${esc(l.toUpperCase())}</text>`).join('')
    + `<text x="50" y="${shape === 1 ? 74 : 76}" font-size="7" font-weight="700" text-anchor="middle" letter-spacing=".5" stroke="none">${esc(fmt(t))}</text></g></svg>`;
}

function card() {
  const d = data(); $('pp-rank').textContent = d.rank[1]; $('pp-n').textContent = d.count; $('pp-total').textContent = d.total;
  $('pp-next').textContent = d.next ? `${d.next[0] - d.count} more stamp${d.next[0] - d.count === 1 ? '' : 's'} to ${d.next[1]}` : 'Every rank earned';
  $('pp-visas').textContent = d.regions.filter(r => r.visa).length + ' of ' + d.regions.length;
  const latest = Object.entries(d.got).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([id, t]) => [A.games.find(g => g.id === id), t]).filter(x => x[0]);
  if (A.grandTour) { const t = A.grandTour();
    $('pp-tour').innerHTML = t.open ? `<b>Grand Tour complete.</b> The secret cabinet is open.<button type="button" class="btn pp-secret" data-secret>Play Night Mail</button>`
      : `<b>Grand Tour:</b> ${t.n} of ${t.total} regions. A stamp in every region unlocks a secret cabinet.<span class="pp-dots">${t.legs.map(l => `<i class="${l.done ? 'on' : ''}" style="--ink:${regionOf(l.c)[0]}" title="${esc(regionOf(l.c)[1])}"></i>`).join('')}</span>`; }
  $('pp-mini').innerHTML = d.regions.map(r => { const [ink, place] = regionOf(r.c); return `<li style="--ink:${ink}"><span>${esc(place)}</span><b>${r.n}/${r.total}</b><i><i style="width:${(r.total ? r.n / r.total * 100 : 0).toFixed(1)}%"></i></i></li>`; }).join('');
  $('pp-peek').innerHTML = latest.length ? latest.map(([g, t]) => `<li title="${esc(tc(g.name))}">${stamp(g, t, 74)}</li>`).join('') : '<li class="ph">Finish a round of any game for your first stamp</li>';
}

function book() {
  const d = data(), user = (A.profile && A.profile.user) || '';
  if (!tab || !d.regions.some(r => r.c === tab)) tab = (d.regions.find(r => r.n) || d.regions[0]).c;
  $('pp-id').innerHTML = `<div class="pp-photo" aria-hidden="true"><i></i></div><dl>`
    + `<div><dt>Holder</dt><dd>${esc(user ? user.toUpperCase() : 'PLAYER ONE')}</dd></div>`
    + `<div><dt>Rank</dt><dd>${esc(d.rank[1].toUpperCase())}</dd></div>`
    + `<div><dt>Issued</dt><dd>${d.first ? fmt(d.first) : 'TODAY'}</dd></div>`
    + `<div><dt>Stamps</dt><dd>${d.count} / ${d.total}</dd></div></dl>`
    + `<p class="pp-mrz" aria-hidden="true">P&lt;ARC${esc((user || 'PLAYERONE').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 14).padEnd(14, '<'))}&lt;&lt;${String(d.count).padStart(4, '0')}&lt;${esc(d.rank[1].toUpperCase().replace(/[^A-Z]/g, '').slice(0, 8).padEnd(8, '<'))}</p>`;
  if (A.grandTour) { const t = A.grandTour();
    $('pp-gt').innerHTML = `<p class="pp-k">The Grand Tour · ${t.n} of ${t.total}</p>` + (t.open ? `<div class="pp-sealed open"><b>Secret cabinet</b><span>NIGHT MAIL: fly the last mail plane over all ten regions.</span><button type="button" class="btn yc-go" data-secret>Play Night Mail</button></div>`
      : `<ol class="pp-legs">${t.legs.map(l => `<li class="${l.done ? 'on' : ''}" style="--ink:${regionOf(l.c)[0]}"><span>${esc(regionOf(l.c)[1])}</span>${l.done ? `<small>${esc(tc(l.game.name))}</small>` : `<button type="button" data-id="${esc(l.game.id)}">Try ${esc(tc(l.game.name))}</button>`}</li>`).join('')}</ol><div class="pp-sealed"><b>Sealed page</b><span>Stamp every region to open a secret cabinet.</span></div>`); }
  $('pp-regions').innerHTML = d.regions.map(r => { const [ink, place] = regionOf(r.c), pct = r.total ? r.n / r.total * 100 : 0;
    return `<li><button type="button" data-c="${esc(r.c)}" aria-pressed="${r.c === tab}" style="--ink:${ink}"><span class="pp-rn"><b>${esc(place)}</b><small>${esc(tc(r.c))}</small></span>`
      + `<span class="pp-rc">${r.seal ? '<i class="seal" title="Every game stamped"></i>' : r.visa ? '<i class="visa" title="Visa issued"></i>' : ''}${r.n}/${r.total}</span><span class="pp-rb"><i style="width:${pct.toFixed(1)}%"></i></span></button></li>`; }).join('');
  const r = d.regions.find(q => q.c === tab), [ink, place] = regionOf(tab);
  $('pp-page-h').innerHTML = `<span style="color:${ink}">${esc(place)}</span> <small>${esc(tc(tab))} · ${r.n} of ${r.total} stamped${r.seal ? ' · gold seal' : r.visa ? ' · visa issued' : ` · visa at ${Math.ceil(r.total / 4)}`}</small>`;
  const list = r.list.slice().sort((a, b) => ((b.id in d.got) - (a.id in d.got)) || (d.got[b.id] || 0) - (d.got[a.id] || 0) || a.name.localeCompare(b.name));
  $('pp-grid').innerHTML = list.map(g => g.id in d.got
    ? `<li class="on"><button type="button" data-id="${esc(g.id)}" aria-label="${esc(tc(g.name))}, stamped ${esc(fmt(d.got[g.id]))}. Play again">${stamp(g, d.got[g.id], 96)}</button></li>`
    : `<li><button type="button" data-id="${esc(g.id)}" aria-label="${esc(tc(g.name))}, not visited yet. Play it"><span class="pp-slot">${esc(tc(g.name))}</span></button></li>`).join('');
}

function openBook() { book(); const dl = $('passport'); if (dl.showModal && !dl.open) dl.showModal(); else dl.setAttribute('open', ''); }
$('pp-open').onclick = openBook;
$('pp-close').onclick = () => $('passport').close();
document.addEventListener('click', e => { const b = e.target.closest('[data-secret]'); if (!b) return; const d = $('passport'); if (d.open) d.close(); A.openSecret && A.openSecret(); });
$('pp-gt').onclick = e => { const b = e.target.closest('button[data-id]'); if (!b) return; const g = A.games.find(x => x.id === b.dataset.id); if (!g) return; $('passport').close(); if (g.href) location.href = g.href; else A.open(g); };
$('pp-regions').onclick = e => { const b = e.target.closest('button[data-c]'); if (!b) return; tab = b.dataset.c; book(); };
$('pp-grid').onclick = e => { const b = e.target.closest('button[data-id]'); if (!b) return; const g = A.games.find(x => x.id === b.dataset.id); if (!g) return; $('passport').close(); if (g.href) location.href = g.href; else A.open(g); };
addEventListener('pageshow', card); document.addEventListener('visibilitychange', () => { if (!document.hidden) card(); });
// back from a cabinet game (the body loses .playing): restamp the card
new MutationObserver(() => { if (!document.body.classList.contains('playing')) card(); }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
card();
A.passport = { data, card, book };
})();
