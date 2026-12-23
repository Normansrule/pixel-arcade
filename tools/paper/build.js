#!/usr/bin/env node
// Pixel Arcade Paper Edition: builds paper/index.html, a printable book that keeps the arcade playable with no
// computer: pencil puzzles and paper duels made from the arcade's own games, cut-out boards, colouring pages,
// the full catalogue of every game, and an answer key. Every puzzle is generated from a fixed seed and checked
// to have exactly one solution.   node tools/paper/build.js   then   node tools/paper/pdf.js
'use strict';
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const P = require('./puzzles.js'), ART = require('./art.js');
const ROOT = path.join(__dirname, '..', '..'), OUT = path.join(ROOT, 'paper');
const reg = JSON.parse(execFileSync(process.execPath, [path.join(ROOT, 'tools', 'registry.js')], { maxBuffer: 64 << 20 }).toString());
const GAMES = reg.games, byId = Object.fromEntries(GAMES.map(g => [g.id, g]));
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const cap = s => String(s).toLowerCase().replace(/(^|[.!?]\s+)([a-z])/g, (m, a, b) => a + b.toUpperCase()).replace(/\b(cpu|ai|hp|xp|ko|ufo|tv|2d|3d|ii|iii|fps|mvp|gp|ok|x2|ttt)\b/g, m => m.toUpperCase());
const title = s => String(s).toLowerCase().replace(/\b[a-z]/g, m => m.toUpperCase());
const INK = '#16151a', MID = '#8a867c', LIGHT = '#cfcabd', ORANGE = '#ff4d00';
const wordsOf = (file, re) => { const m = re.exec(fs.readFileSync(path.join(ROOT, file), 'utf8')); return m ? m[1].split(/\s+/).filter(Boolean) : []; };
const WORDBANK = wordsOf('games/popular2.js', /const WORDS='([A-Z ]+)'/);

/* ---------- small SVG helpers (units are millimetres) ---------- */
const svg = (w, h, body, extra = '') => `<svg class="fig" viewBox="0 0 ${w} ${h}" width="${w}mm" height="${h}mm" ${extra}>${body}</svg>`;
const line = (x1, y1, x2, y2, sw = .3, col = INK, more = '') => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${col}" stroke-width="${sw}" ${more}/>`;
const rect = (x, y, w, h, fill = 'none', stroke = INK, sw = .3, rx = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" rx="${rx}"/>`;
const circ = (x, y, r, fill = 'none', stroke = INK, sw = .3) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
const txt = (x, y, s, size = 4, anchor = 'middle', weight = 700, fill = INK, fam = 'Atk') => `<text x="${x}" y="${y}" font-size="${size}" text-anchor="${anchor}" dominant-baseline="central" font-weight="${weight}" fill="${fill}" font-family="${fam === 'Mono' ? 'JetBrains Mono, monospace' : fam === 'Disp' ? 'Anton, Impact, sans-serif' : 'Atkinson Hyperlegible Next, sans-serif'}">${esc(s)}</text>`;
const gridLines = (x, y, cols, rows, c, sw = .25, col = INK) => { let o = ''; for (let i = 0; i <= cols; i++) o += line(x + i * c, y, x + i * c, y + rows * c, sw, col); for (let j = 0; j <= rows; j++) o += line(x, y + j * c, x + cols * c, y + j * c, sw, col); return o; };

/* ---------- page model ---------- */
const pages = []; // {html, toc?:{section,label}}
let puzzleNo = 0; const answers = [];
const SECTIONS = [];
const section = (key, name, blurb) => SECTIONS.push({ key, name, blurb, page: pages.length + 1 });
function sheet({ kicker, head, from, rules, body, cls = '', toc }) {
  const fromTag = from ? `<span class="from">${[].concat(from).map(id => byId[id] ? `<b>${esc(title(byId[id].name))}</b>` : `<b>${esc(id)}</b>`).join(' · ')}<i>in the arcade</i></span>` : '';
  pages.push({ toc, html: `<section class="sheet ${cls}">${head ? `<header class="sh"><p class="kick">${esc(kicker || '')}</p><h2>${esc(head)}</h2>${fromTag}${rules ? `<p class="rules">${rules}</p>` : ''}</header>` : ''}<div class="body">${body}</div><footer class="pf"><span>Pixel Arcade · Paper Edition</span><span class="pn">${pages.length + 1}</span></footer></section>` });
}
const box = (label, inner, w = '') => `<figure class="pz"${w ? ` style="width:${w}"` : ''}><figcaption>${label}</figcaption>${inner}</figure>`;
const newPuzzle = (kind, solHtml) => { puzzleNo++; answers.push({ no: puzzleNo, kind, html: solHtml }); return `<b class="no">#${puzzleNo}</b>`; };

/* ---------- renderers ---------- */
function drawSudoku(p, size, showSol) {
  const { n, bw, bh } = p, c = size / n, g = showSol ? p.solution : p.puzzle; let o = '';
  for (let i = 0; i < n * n; i++) if (g[i]) o += txt((i % n + .5) * c, (((i / n) | 0) + .5) * c, g[i], c * .58, 'middle', showSol && !p.puzzle[i] ? 400 : 700, showSol && !p.puzzle[i] ? MID : INK);
  o += gridLines(0, 0, n, n, c, .2);
  for (let i = 0; i <= n; i += bw) o += line(i * c, 0, i * c, size, .8); for (let j = 0; j <= n; j += bh) o += line(0, j * c, size, j * c, .8);
  return svg(size, size, o);
}
function drawSky(p, size, showSol) {
  const { n, clues } = p, c = size / (n + 2); let o = '';
  for (let i = 0; i < n; i++) {
    if (clues.top[i]) o += txt((i + 1.5) * c, c * .5, clues.top[i], c * .5); if (clues.bottom[i]) o += txt((i + 1.5) * c, (n + 1.5) * c, clues.bottom[i], c * .5);
    if (clues.left[i]) o += txt(c * .5, (i + 1.5) * c, clues.left[i], c * .5); if (clues.right[i]) o += txt((n + 1.5) * c, (i + 1.5) * c, clues.right[i], c * .5);
  }
  if (showSol) for (let i = 0; i < n * n; i++) o += txt((i % n + 1.5) * c, (((i / n) | 0) + 1.5) * c, p.solution[i], c * .55, 'middle', 400, MID);
  o += gridLines(c, c, n, n, c, .3) + rect(c, c, n * c, n * c, 'none', INK, .8);
  return svg(size, size, o);
}
function drawMath(p, size, showSol) {
  const { n, cages } = p, c = size / n, cageOf = []; cages.forEach((cg, k) => cg.cells.forEach(x => cageOf[x] = k)); let o = gridLines(0, 0, n, n, c, .15, LIGHT);
  for (let i = 0; i < n * n; i++) { const R = (i / n) | 0, C = i % n;
    if (C + 1 < n && cageOf[i] !== cageOf[i + 1]) o += line((C + 1) * c, R * c, (C + 1) * c, (R + 1) * c, .7);
    if (R + 1 < n && cageOf[i] !== cageOf[i + n]) o += line(C * c, (R + 1) * c, (C + 1) * c, (R + 1) * c, .7); }
  for (const cg of cages) { const x = cg.cells[0]; o += txt((x % n) * c + 1, ((x / n) | 0) * c + 2.6, cg.target + (cg.op === 'x' ? '×' : cg.op === '/' ? '÷' : cg.op === '-' ? '−' : cg.op), c * .26, 'start', 700); }
  if (showSol) for (let i = 0; i < n * n; i++) o += txt((i % n + .55) * c, (((i / n) | 0) + .6) * c, p.solution[i], c * .5, 'middle', 400, MID);
  o += rect(0, 0, size, size, 'none', INK, .9); return svg(size, size, o);
}
function drawBin(p, size, showSol) {
  const { n } = p, c = size / n; let o = gridLines(0, 0, n, n, c, .3);
  for (let i = 0; i < n * n; i++) { const v = showSol ? p.solution[i] : p.puzzle[i]; if (v < 0) continue; const given = p.puzzle[i] >= 0;
    o += v ? circ((i % n + .5) * c, (((i / n) | 0) + .5) * c, c * .3, given ? INK : 'none', given ? INK : MID, .6) : circ((i % n + .5) * c, (((i / n) | 0) + .5) * c, c * .3, 'none', given ? INK : MID, .6); }
  o += rect(0, 0, size, size, 'none', INK, .8); return svg(size, size, o);
}
const REGION_FILL = ['#ffe0cc', '#d9ecff', '#e3f5d6', '#fff1b8', '#eadcff', '#ffd6e2', '#d4f3ef', '#f0e6d8', '#e0e0e0', '#f9d9b8'];
function drawQueens(p, size, showSol) {
  const { n, region } = p, c = size / n; let o = '';
  for (let i = 0; i < n * n; i++) o += rect((i % n) * c, ((i / n) | 0) * c, c, c, REGION_FILL[region[i] % REGION_FILL.length], 'none', 0);
  o += gridLines(0, 0, n, n, c, .15, MID);
  for (let i = 0; i < n * n; i++) { const R = (i / n) | 0, C = i % n;
    if (C + 1 < n && region[i] !== region[i + 1]) o += line((C + 1) * c, R * c, (C + 1) * c, (R + 1) * c, .9);
    if (R + 1 < n && region[i] !== region[i + n]) o += line(C * c, (R + 1) * c, (C + 1) * c, (R + 1) * c, .9); }
  if (showSol) p.solution.forEach((C, R) => o += txt((C + .5) * c, (R + .5) * c, '♛', c * .62, 'middle', 400, INK));
  o += rect(0, 0, size, size, 'none', INK, 1); return svg(size, size, o);
}
function drawLight(p, size, showSol) {
  const { n, wall, num } = p, c = size / n; let o = gridLines(0, 0, n, n, c, .3);
  for (let i = 0; i < n * n; i++) if (wall[i]) { o += rect((i % n) * c, ((i / n) | 0) * c, c, c, INK, INK, .3); if (num[i] >= 0) o += txt((i % n + .5) * c, (((i / n) | 0) + .5) * c, num[i], c * .55, 'middle', 700, '#fff'); }
  if (showSol) p.solution.forEach(i => o += circ((i % n + .5) * c, (((i / n) | 0) + .5) * c, c * .28, '#ffcf3f', INK, .4));
  o += rect(0, 0, size, size, 'none', INK, .8); return svg(size, size, o);
}
function drawBridges(p, size, showSol) {
  const { n, islands } = p, c = size / n; let o = '';
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) o += circ((j + .5) * c, (i + .5) * c, .25, LIGHT, 'none', 0);
  if (showSol) for (const e of p.solution) { const x0 = (e.c0 + .5) * c, y0 = (e.r0 + .5) * c, x1 = (e.c1 + .5) * c, y1 = (e.r1 + .5) * c;
    if (e.w === 1) o += line(x0, y0, x1, y1, .6, MID); else { const dx = e.h ? 0 : .9, dy = e.h ? .9 : 0; o += line(x0 - dx, y0 - dy, x1 - dx, y1 - dy, .5, MID) + line(x0 + dx, y0 + dy, x1 + dx, y1 + dy, .5, MID); } }
  for (const s of islands) o += circ((s.c + .5) * c, (s.r + .5) * c, c * .36, '#fff', INK, .6) + txt((s.c + .5) * c, (s.r + .5) * c, s.v, c * .42);
  return svg(size, size, o);
}
function drawMines(p, size, showSol) {
  const { n, shown } = p, c = size / n; let o = '';
  for (let i = 0; i < n * n; i++) { const x = (i % n) * c, y = ((i / n) | 0) * c;
    if (shown[i] >= 0) o += rect(x, y, c, c, '#ece8de', 'none', 0) + (shown[i] ? txt(x + c / 2, y + c / 2, shown[i], c * .55) : '');
    else if (showSol && p.solution[i]) o += circ(x + c / 2, y + c / 2, c * .26, INK, INK, .2); }
  o += gridLines(0, 0, n, n, c, .3) + rect(0, 0, size, size, 'none', INK, .8); return svg(size, size, o);
}
const SYM = ['●', '▲', '■', '◆', '★', '✚'];
function drawCode(p, w, showSol) {
  const rows = p.rows.length + 1, c = 8; let o = '';
  p.rows.forEach((row, k) => { row.g.forEach((v, i) => o += rect(i * c, k * c, c, c, 'none', LIGHT, .25) + txt(i * c + c / 2, k * c + c / 2, SYM[v], 4.6, 'middle', 400));
    o += txt(4 * c + 3, k * c + c / 2, `${row.s[0]} exact · ${row.s[1]} near`, 2.9, 'start', 700); });
  const k = p.rows.length; for (let i = 0; i < 4; i++) o += rect(i * c, k * c + 2, c, c, showSol ? '#fff6dd' : 'none', INK, .5) + (showSol ? txt(i * c + c / 2, k * c + 2 + c / 2, SYM[p.solution[i]], 4.6, 'middle', 400) : '');
  o += txt(4 * c + 3, k * c + 2 + c / 2, showSol ? 'the code' : '← the code?', 2.9, 'start', 400, MID);
  return svg(w, rows * c + 3, o);
}
function drawWG(p, showSol) {
  const c = 7.2; let o = '';
  p.rows.forEach((row, k) => [...row.g].forEach((ch, i) => { const m = +row.m[i];
    o += rect(i * (c + 1), k * (c + 1), c, c, m === 2 ? INK : m === 1 ? '#bdb8ab' : '#fff', INK, .35) + txt(i * (c + 1) + c / 2, k * (c + 1) + c / 2, ch, 4, 'middle', 700, m === 2 ? '#fff' : INK); }));
  const k = p.rows.length; for (let i = 0; i < 5; i++) o += rect(i * (c + 1), k * (c + 1) + 2, c, c, 'none', ORANGE, .5) + (showSol ? txt(i * (c + 1) + c / 2, k * (c + 1) + 2 + c / 2, p.solution[i], 4, 'middle', 700) : '');
  return svg(5 * (c + 1), (k + 1) * (c + 1) + 3, o);
}
function drawWS(p, size, showSol) {
  const { w, h, grid } = p, c = size / w; let o = '';
  if (showSol) for (const q of p.placed) o += line((q.C + .5) * c, (q.R + .5) * c, (q.eC + .5) * c, (q.eR + .5) * c, c * .7, '#ffd9c4', 'stroke-linecap="round"');
  for (let i = 0; i < w * h; i++) o += txt((i % w + .5) * c, (((i / w) | 0) + .5) * c, grid[i], c * .58, 'middle', 600, INK, 'Mono');
  return svg(size, size * h / w, o);
}
function drawMaze(m, W, showSol) {
  const c = W / m.w, H = c * m.h; let o = rect(0, 0, W, H, 'none', INK, .9);
  for (let i = 0; i < m.w * m.h; i++) { const R = (i / m.w) | 0, C = i % m.w;
    if (C + 1 < m.w && !(m.open[i] & 1)) o += line((C + 1) * c, R * c, (C + 1) * c, (R + 1) * c, .5, INK, 'stroke-linecap="square"');
    if (R + 1 < m.h && !(m.open[i] & 2)) o += line(C * c, (R + 1) * c, (C + 1) * c, (R + 1) * c, .5, INK, 'stroke-linecap="square"'); }
  o += line(0, 0, 0, c, 1.4, '#fff') + line(W, H - c, W, H, 1.4, '#fff');
  o += txt(-1, c / 2, 'START ▸', 2.6, 'end', 800, ORANGE) + txt(W + 1, H - c / 2, '▸ EXIT', 2.6, 'start', 800, ORANGE);
  if (showSol) o += `<polyline points="${m.path.map(i => `${(i % m.w + .5) * c},${(((i / m.w) | 0) + .5) * c}`).join(' ')}" fill="none" stroke="${ORANGE}" stroke-width="${c * .3}" stroke-linejoin="round"/>`;
  return svg(W + 16, H, `<g transform="translate(8,0)">${o}</g>`);
}
function drawTheta(t, R) {
  const { rings, cells, links, id } = t, ring = R / (rings + 1); let o = '';
  const has = (a, b) => links.has([a, b].sort((x, y) => x - y).join('-'));
  const pol = (r, a) => [R + 2 + r * Math.cos(a), R + 2 + r * Math.sin(a)];
  for (let k = 1; k <= rings; k++) {
    const nk = cells[k], r0 = k * ring, r1 = (k + 1) * ring;
    for (let i = 0; i < nk; i++) {
      const a0 = i / nk * 2 * Math.PI, a1 = (i + 1) / nk * 2 * Math.PI;
      // inner arc: wall unless linked to the cell inside
      const ratio = nk / cells[k - 1], inner = k === 1 ? 0 : Math.floor(i / ratio);
      const linkIn = k === 1 ? has(id(1, i), 0) : has(id(k, i), id(k - 1, inner));
      if (!linkIn) { const [x0, y0] = pol(r0, a0), [x1, y1] = pol(r0, a1); o += `<path d="M${x0} ${y0} A${r0} ${r0} 0 0 1 ${x1} ${y1}" fill="none" stroke="${INK}" stroke-width=".5"/>`; }
      // radial wall between i and i+1
      if (!has(id(k, i), id(k, (i + 1) % nk))) { const [x0, y0] = pol(r0, a1), [x1, y1] = pol(r1, a1); o += line(x0, y0, x1, y1, .5); }
    }
  }
  // outer wall with a gap at cell (rings,0)
  const ro = (rings + 1) * ring, nk = cells[rings], [x0, y0] = pol(ro, 1 / nk * 2 * Math.PI), [x1, y1] = pol(ro, 2 * Math.PI - .0001);
  o += `<path d="M${x0} ${y0} A${ro} ${ro} 0 1 1 ${x1} ${y1}" fill="none" stroke="${INK}" stroke-width=".9"/>`;
  o += circ(R + 2, R + 2, ring * .55, ORANGE, 'none', 0) + txt(R + 2, R + 2, '★', ring * .7, 'middle', 400, '#fff');
  return svg(2 * R + 4, 2 * R + 4, o);
}
function drawNono(rows, cell, showSol) {
  const h = rows.length, w = rows[0].length, rc = rows.map(r => P.clues(r)), cc = P.range(w).map(x => P.clues(rows.map(r => r[x])));
  const mr = Math.max(...rc.map(r => r.length)), mc = Math.max(...cc.map(c => c.length)), lw = mr * cell * .62, th = mc * cell * .62; let o = '';
  rc.forEach((r, y) => r.forEach((v, k) => o += txt(lw - (r.length - k - .5) * cell * .62, th + (y + .5) * cell, v, cell * .5, 'middle', 700)));
  cc.forEach((c, x) => c.forEach((v, k) => o += txt(lw + (x + .5) * cell, th - (c.length - k - .5) * cell * .62, v, cell * .5, 'middle', 700)));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (showSol && rows[y][x]) o += rect(lw + x * cell, th + y * cell, cell, cell, INK, 'none', 0); if (!showSol && (x + y) % 2 === 0) o += rect(lw + x * cell, th + y * cell, cell, cell, '#f6f3ec', 'none', 0); }
  o += gridLines(lw, th, w, h, cell, .2, MID);
  for (let x = 0; x <= w; x += 5) o += line(lw + x * cell, th, lw + x * cell, th + h * cell, .7); for (let y = 0; y <= h; y += 5) o += line(lw, th + y * cell, lw + w * cell, th + y * cell, .7);
  o += rect(lw, th, w * cell, h * cell, 'none', INK, .9);
  return svg(lw + w * cell + 1, th + h * cell + 1, o);
}

/* ================= COVER ================= */
const worlds = GAMES.filter(g => g.href), canvas = GAMES.filter(g => !g.href);
{
  const pick = ['kart', 'abyss', 'novaarena', 'rivertown', 'pressagain', 'lanternstreet', 'blockbeasts', 'hollowmanor', 'skylancers'].map(n => `docs/cards/${n}.jpg`).filter(f => fs.existsSync(path.join(ROOT, f)));
  pages.push({ html: `<section class="sheet cover"><div class="cv-top"><p class="cv-k">The arcade, on paper</p><h1>Pixel<br>Arcade</h1><p class="cv-ed">Paper Edition<span>Round 48 · ${GAMES.length} games</span></p></div>
  <div class="cv-wall">${pick.map((f, i) => `<img src="../${f}" alt="" style="--i:${i}">`).join('')}</div>
  <div class="cv-foot"><p>Pencil puzzles, paper duels and cut-out boards made from the arcade's own games. A catalogue of every cabinet. No screen, no batteries, no internet.</p><ul><li><b>__PUZZLES__</b>puzzles with one solution each</li><li><b>20</b>games for two players</li><li><b>${GAMES.length}</b>games catalogued</li></ul></div></section>` });
}
const tocAt = pages.length; pages.push(null); // filled in at the end

/* ================= A: PENCIL PUZZLES ================= */
section('A', 'Pencil puzzles', 'Solo puzzles made from the arcade\'s puzzle cabinets. Each has exactly one answer; answers are at the back.');
{ // Sudoku 6
  const ps = [101, 102, 103, 104].map(s => P.sudoku(s, 6, 12));
  sheet({ kicker: 'A1 · Pencil puzzles · Warm-up', head: 'Sudoku Six', from: 'sudoku6', rules: 'Fill every row, column and 2×3 box with the numbers 1 to 6. No number repeats in a row, column or box.',
    body: `<div class="g2">${ps.map(p => box(newPuzzle('Sudoku Six', drawSudoku(p, 38, true)) + ' Sudoku Six', drawSudoku(p, 76, false))).join('')}</div>` });
}
for (const [pg, seeds, clues] of [[1, [201, 202], 30], [2, [203, 204], 26]]) {
  const ps = seeds.map(s => P.sudoku(s, 9, clues));
  sheet({ kicker: `A2 · Pencil puzzles · ${pg === 1 ? 'Medium' : 'Hard'}`, head: 'Sudoku Nine', from: 'sudoku6', rules: 'The full-size version: fill every row, column and 3×3 box with 1 to 9, no repeats.',
    body: `<div class="g1">${ps.map(p => box(newPuzzle('Sudoku Nine', drawSudoku(p, 45, true)) + ' Sudoku Nine', drawSudoku(p, 94, false))).join('')}</div>` });
}
{ // Nonograms
  const big = ['cabinet', 'rocket', 'critter'], small = ['heart', 'crown', 'kart', 'ghost'];
  const rows = k => ART[k].map(s => [...s].map(c => c === '#' ? 1 : 0));
  sheet({ kicker: 'A3 · Pencil puzzles · Picture logic', head: 'Nonogram', from: 'nonogram', rules: 'The numbers are the runs of filled squares in that row or column, in order, with at least one gap between runs. Fill squares, mark sure-empty ones with a dot, and a picture appears.',
    body: `<div class="g2">${small.map(k => box(newPuzzle('Nonogram', drawNono(rows(k), 3.4, true)) + ' 10 × 10', drawNono(rows(k), 6.4, false))).join('')}</div>` });
  for (const k of big) sheet({ kicker: 'A3 · Pencil puzzles · Picture logic', head: 'Nonogram', from: 'nonogram', rules: 'A bigger picture. Thick lines every five squares help you count.',
    body: `<div class="g1">${box(newPuzzle('Nonogram', drawNono(rows(k), 3.2, true)) + ' 15 × 15', drawNono(rows(k), 8.6, false))}</div>` });
}
{
  const ps = [[301, 7, 11], [302, 9, 15]].map(([s, n, t]) => P.bridges(s, n, t));
  sheet({ kicker: 'A4 · Pencil puzzles', head: 'Bridges', from: 'bridges', rules: 'Join the islands with straight bridges, across or down. Each island\'s number is how many bridges touch it. Two islands share at most two bridges, bridges never cross, and every island must link into one network.',
    body: `<div class="g1">${ps.map(p => box(newPuzzle('Bridges', drawBridges(p, 54, true)) + ` ${p.n} × ${p.n}`, drawBridges(p, p.n * 11.5, false))).join('')}</div>` });
}
{
  const ps = [[401, 4], [402, 5], [403, 5], [404, 6]].map(([s, n]) => P.mathgrid(s, n));
  sheet({ kicker: 'A5 · Pencil puzzles', head: 'Math Grid', from: 'mathgrid', rules: 'Fill each row and column with 1 to the grid size, no repeats. The small target in each outlined cage is what its numbers make with the sign shown: + add, − difference, × multiply, ÷ divide (bigger by smaller).',
    body: `<div class="g2">${ps.map(p => box(newPuzzle('Math Grid', drawMath(p, 40, true)) + ` ${p.n} × ${p.n}`, drawMath(p, 78, false))).join('')}</div>` });
}
{
  const ps = [501, 502, 503, 504].map(s => P.skyscrapers(s, 5));
  sheet({ kicker: 'A6 · Pencil puzzles', head: 'Skyscrapers', from: 'skyscrapers', rules: 'Each square holds a tower 1 to 5 storeys tall; every row and column has one of each. A clue on the edge says how many towers you can see from there: taller towers hide shorter ones behind them.',
    body: `<div class="g2">${ps.map(p => box(newPuzzle('Skyscrapers', drawSky(p, 40, true)) + ' 5 × 5', drawSky(p, 78, false))).join('')}</div>` });
}
{
  const ps = [[601, 7], [602, 7], [603, 10]].map(([s, n]) => P.lightup(s, n));
  sheet({ kicker: 'A7 · Pencil puzzles', head: 'Light Up', from: 'lightup', rules: 'Draw bulbs in white squares. A bulb lights its whole row and column until a black wall. Light every white square. No bulb may shine on another, and a number on a wall says exactly how many bulbs touch it (above, below, left, right).',
    body: `<div class="g2">${ps.slice(0, 2).map(p => box(newPuzzle('Light Up', drawLight(p, 38, true)) + ' 7 × 7', drawLight(p, 74, false))).join('')}</div><div class="g1">${box(newPuzzle('Light Up', drawLight(ps[2], 44, true)) + ' 10 × 10', drawLight(ps[2], 100, false))}</div>` });
}
{
  const ps = [[701, 7], [702, 8]].map(([s, n]) => P.queens(s, n));
  sheet({ kicker: 'A8 · Pencil puzzles', head: 'Queens', from: 'queens', rules: 'Place one crown in every row, every column and every coloured region. Crowns may not touch each other, not even corner to corner. Mark squares that can\'t hold a crown with an X.',
    body: `<div class="g1">${ps.map(p => box(newPuzzle('Queens', drawQueens(p, 44, true)) + ` ${p.n} × ${p.n}`, drawQueens(p, p.n * 12.4, false))).join('')}</div>` });
}
{
  const ps = [[801, 6], [802, 6], [803, 8], [804, 8]].map(([s, n]) => P.binarygrid(s, n));
  sheet({ kicker: 'A9 · Pencil puzzles', head: 'Binary Grid', from: 'binarygrid', rules: 'Fill every square with a dark or a light disc. Each row and column has as many of each; no three of the same in a line; no two rows (or two columns) are identical.',
    body: `<div class="g2">${ps.map(p => box(newPuzzle('Binary Grid', drawBin(p, 38, true)) + ` ${p.n} × ${p.n}`, drawBin(p, 74, false))).join('')}</div>` });
}
{
  const ps = [[901, 8, 10], [902, 9, 14]].map(([s, n, m]) => P.mines(s, n, m));
  sheet({ kicker: 'A10 · Pencil puzzles', head: 'Mine Field', from: 'mines', rules: 'Shaded squares are safe and show how many mines touch them (all eight neighbours). Find every mine. The total number of mines is given under each field.',
    body: `<div class="g1">${ps.map(p => box(newPuzzle('Mine Field', drawMines(p, 46, true)) + ` ${p.n} × ${p.n} · ${p.m} mines`, drawMines(p, p.n * 9.4, false))).join('')}</div>` });
}
{
  const ps = [1001, 1002, 1003, 1004, 1005, 1006].map(s => P.codebreaker(s));
  sheet({ kicker: 'A11 · Pencil puzzles · Deduction', head: 'Code Breaker', from: 'codebreaker', rules: `Each secret code is four symbols from ${SYM.join(' ')} (repeats allowed). Every guess is marked: <b>exact</b> = right symbol in the right slot, <b>near</b> = right symbol in a different slot. Only one code fits all the marks.`,
    body: `<div class="g2">${ps.map(p => box(newPuzzle('Code Breaker', drawCode(p, 72, true)) + ' Crack the code', drawCode(p, 78, false))).join('')}</div>` });
}
{
  const ps = [1101, 1102, 1103, 1104].map(s => P.wordguess(s, WORDBANK));
  sheet({ kicker: 'A12 · Pencil puzzles · Deduction', head: 'Word Guess', from: 'wordguess', rules: 'Someone already made these guesses. A black square is the right letter in the right spot, grey is in the word but somewhere else, white is not in the word at all. Find the code word, which is one from the word bank below.',
    body: `<div class="g2">${ps.map(p => box(newPuzzle('Word Guess', drawWG(p, true)) + ' Find the word', drawWG(p, false))).join('')}</div><p class="bank"><b>Word bank</b> ${WORDBANK.join(' · ')}</p>` });
}
{
  const themes = [
    ['Board and card cabinets', ['CHESS', 'CHECKERS', 'MANCALA', 'GOMOKU', 'HEX', 'NIM', 'DOMINOES', 'LUDO', 'BACKGAMMON', 'HEARTS', 'KLONDIKE', 'FREECELL', 'PYRAMID', 'YACHT', 'AMAZONS', 'CLOBBER', 'MORRIS', 'SNAP']],
    ['Big box worlds', worlds.map(g => g.name.replace(/[^A-Z ]/g, '')).filter(n => n.replace(/ /g, '').length <= 12).slice(0, 18).map(n => n.replace(/ /g, ''))],
  ];
  themes.forEach(([name, words], k) => { const p = P.wordsearch(1201 + k, words, 15, 15);
    sheet({ kicker: 'A13 · Pencil puzzles', head: 'Word Search', from: 'wordsearch', rules: `Theme: <b>${esc(name)}</b>. Words run in any of eight directions, forwards or backwards. Spaces are left out.`,
      body: `<div class="g1">${box(newPuzzle('Word Search', drawWS(p, 70, true)) + ' 15 × 15', drawWS(p, 128, false))}</div><ul class="words">${p.words.map(w => `<li>${esc(title(w))}</li>`).join('')}</ul>` }); });
}
{
  const m1 = P.maze(1301, 16, 20), m2 = P.maze(1302, 26, 34), t = P.thetaMaze(1303, 9);
  sheet({ kicker: 'A14 · Pencil puzzles', head: 'Maze Dash', from: 'maze', rules: 'Find the way from START to EXIT without crossing a wall. Time yourself: in the arcade each maze gets bigger and the clock keeps running.',
    body: `<div class="g1">${box(newPuzzle('Maze', drawMaze(m1, 60, true)) + ' Level 1', drawMaze(m1, 128, false))}</div>` });
  sheet({ kicker: 'A14 · Pencil puzzles', head: 'Maze Dash · Level 2', from: 'maze', rules: 'Bigger and twistier.',
    body: `<div class="g1">${box(newPuzzle('Maze', drawMaze(m2, 64, true)) + ' Level 2', drawMaze(m2, 152, false))}</div>` });
  sheet({ kicker: 'A14 · Pencil puzzles', head: 'Corn Maze Night', from: 'cornmaze', rules: 'A round maze. Start at the gap in the outer wall and reach the lantern star in the middle.',
    body: `<div class="g1">${box(newPuzzle('Round maze', '<p class="mini">The way in is unique: trace it back from the centre.</p>') + ' Round maze', drawTheta(t, 78))}</div>` });
}
{ // Brain warm-up: magic squares, sequences, quick math
  const r = P.rng(1401), seqs = []; for (let k = 0; k < 8; k++) { const a = 1 + ((r() * 9) | 0), d = 2 + ((r() * 7) | 0), kind = k % 4;
    const s = kind === 0 ? [0, 1, 2, 3, 4].map(i => a + d * i) : kind === 1 ? [0, 1, 2, 3, 4].map(i => a * 2 ** i) : kind === 2 ? [0, 1, 2, 3, 4].map(i => (i + 1) ** 2 + a) : (() => { const f = [a, a + 1]; while (f.length < 6) f.push(f[f.length - 1] + f[f.length - 2]); return f.slice(0, 5); })();
    const next = kind === 0 ? a + d * 5 : kind === 1 ? a * 32 : kind === 2 ? 36 + a : (() => { const f = [a, a + 1]; while (f.length < 6) f.push(f[f.length - 1] + f[f.length - 2]); return f[5]; })(); seqs.push([s, next]); }
  const sums = []; for (let k = 0; k < 24; k++) { const a = 3 + ((r() * 60) | 0), b = 2 + ((r() * 30) | 0), op = '+−×'[k % 3]; sums.push([`${a} ${op} ${op === '×' ? b % 12 + 2 : b}`, op === '+' ? a + b : op === '−' ? a - b : a * (b % 12 + 2)]); }
  const ms = [[2, 7, 6, 9, 5, 1, 4, 3, 8], [8, 1, 6, 3, 5, 7, 4, 9, 2]]; const mask = [[0, 4, 8], [1, 3]];
  const msq = (m, keep, sol) => svg(36, 36, m.map((v, i) => rect((i % 3) * 12, ((i / 3) | 0) * 12, 12, 12, 'none', INK, .4) + (keep.includes(i) || sol ? txt((i % 3) * 12 + 6, ((i / 3) | 0) * 12 + 6, v, 6, 'middle', keep.includes(i) ? 700 : 400, keep.includes(i) ? INK : MID) : '')).join(''));
  const no1 = newPuzzle('Brain warm-up', `<p class="mini">Magic squares: ${ms.map(m => m.join(' ')).join(' / ')}. Next numbers: ${seqs.map(s => s[1]).join(', ')}. Quick math: ${sums.map(s => s[1]).join(', ')}.</p>`);
  sheet({ kicker: 'A15 · Pencil puzzles · Warm-up', head: 'Brain Warm-up', from: ['magicsquare', 'sequence', 'math'], rules: 'Three arcade quick-fire games on one page. Race a friend or time yourself: the arcade gives you 60 seconds per round.',
    body: `<div class="g2"><div>${box(no1 + ' Magic squares', `<p class="mini">Use 1 to 9 once each so every row, column and diagonal adds to 15.</p><div class="row">${ms.map((m, i) => msq(m, mask[i], false)).join('')}</div>`)}${box('Next number', `<ol class="seq">${seqs.map(s => `<li>${s[0].join(', ')}, <span class="blank"></span></li>`).join('')}</ol>`)}</div>
      <div>${box('Quick math · 60 seconds', `<ol class="sums">${sums.map(s => `<li>${s[0]} = <span class="blank"></span></li>`).join('')}</ol>`)}</div></div>` });
}

/* ================= B: PAPER DUELS ================= */
section('B', 'Paper duels', 'Two-player games from the versus and board cabinets. Grab a pencil each, or two colours.');
const dotGrid = (cols, rows, c) => { let o = ''; for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) o += circ(x * c + 2, y * c + 2, .7, INK, 'none', 0); return svg((cols - 1) * c + 4, (rows - 1) * c + 4, o); };
sheet({ kicker: 'B1 · Paper duels · 2 players', head: 'Dots and Boxes', from: 'dots', rules: 'Take turns drawing one line between two dots next to each other. Close the fourth side of a box and write your initial in it, then go again. When no lines are left, most boxes wins.',
  body: `<div class="g1">${box('Big board · 9 × 9 boxes', dotGrid(10, 10, 13))}</div><div class="g2">${box('Quick game', dotGrid(6, 6, 12))}${box('Quick game', dotGrid(6, 6, 12))}</div>` });
{
  const ttt = s => svg(s, s, line(s / 3, 0, s / 3, s, .8) + line(2 * s / 3, 0, 2 * s / 3, s, .8) + line(0, s / 3, s, s / 3, .8) + line(0, 2 * s / 3, s, 2 * s / 3, .8));
  let u = ''; const S = 90, b = S / 3; for (let i = 0; i < 9; i++) { const x = (i % 3) * b, y = ((i / 3) | 0) * b, s = b - 8; u += `<g transform="translate(${x + 4},${y + 4})">${line(s / 3, 0, s / 3, s, .4) + line(2 * s / 3, 0, 2 * s / 3, s, .4) + line(0, s / 3, s, s / 3, .4) + line(0, 2 * s / 3, s, 2 * s / 3, .4)}</g>`; }
  u += line(b, 0, b, S, 1.2) + line(2 * b, 0, 2 * b, S, 1.2) + line(0, b, S, b, 1.2) + line(0, 2 * b, S, 2 * b, 1.2);
  sheet({ kicker: 'B2 · Paper duels · 2 players', head: 'Tic Tac Toe · Ultimate', from: ['ttt', 'uttt'], rules: 'Classic: three in a row wins, best of five. Ultimate: nine small boards. The square you play in sends your rival to the matching small board. Win a small board to claim its square on the big board; three big squares in a row wins.',
    body: `<div class="g4">${P.range(8).map(() => ttt(30)).join('')}</div><div class="g1">${box('Ultimate board', svg(S, S, u))}</div>` });
}
{
  const four = () => { const c = 9; let o = rect(0, 0, 7 * c, 6 * c, 'none', INK, .8); for (let y = 0; y < 6; y++) for (let x = 0; x < 7; x++) o += circ(x * c + c / 2, y * c + c / 2, c * .38, 'none', INK, .35); for (let x = 0; x < 7; x++) o += txt(x * c + c / 2, 6 * c + 3, 'ABCDEFG'[x], 3, 'middle', 700, MID); return svg(7 * c, 6 * c + 6, o); };
  sheet({ kicker: 'B3 · Paper duels · 2 players', head: 'Four in a Row', from: 'four', rules: 'One player draws O, the other X. On your turn call a column: your mark goes in the lowest empty circle of that column, as if it dropped. Four in a line (across, down or diagonal) wins.',
    body: `<div class="g2">${P.range(6).map(() => four()).join('')}</div>` });
}
{
  const n = 15, c = 8.4; let o = ''; for (let i = 0; i < n; i++) { o += line(c / 2, c / 2 + i * c, c / 2 + (n - 1) * c, c / 2 + i * c, .3); o += line(c / 2 + i * c, c / 2, c / 2 + i * c, c / 2 + (n - 1) * c, .3); }
  for (const [x, y] of [[3, 3], [11, 3], [7, 7], [3, 11], [11, 11]]) o += circ(c / 2 + x * c, c / 2 + y * c, .9, INK, 'none', 0);
  sheet({ kicker: 'B4 · Paper duels · 2 players', head: 'Gomoku', from: 'gomoku', rules: 'Take turns drawing your stone (● and ○) on a crossing. The first to make five in an unbroken line (across, down or diagonal) wins. Also works with coins or beans.',
    body: `<div class="g1">${svg(n * c, n * c, o)}</div>` });
}
{
  const n = 11, s = 7.2, h = s * Math.sqrt(3) / 2; let o = '';
  const hex = (cx, cy) => `<polygon points="${P.range(6).map(k => { const a = Math.PI / 6 + k * Math.PI / 3; return `${cx + s / Math.sqrt(3) * Math.cos(a)},${cy + s / Math.sqrt(3) * Math.sin(a)}`; }).join(' ')}" fill="none" stroke="${INK}" stroke-width=".35"/>`;
  for (let r = 0; r < n; r++) for (let q = 0; q < n; q++) o += hex(8 + q * s + r * s / 2, 8 + r * h * 1.0);
  const W = 8 + (n - 1) * s * 1.5 + 12, H = 8 + (n - 1) * h + 12;
  const TL = [8, 8], TR = [8 + (n - 1) * s, 8], BL = [8 + (n - 1) * s / 2, 8 + (n - 1) * h], BR = [8 + (n - 1) * s * 1.5, 8 + (n - 1) * h], e = 5.4;
  o += line(TL[0] - 2, TL[1] - e, TR[0] + 2, TR[1] - e, 1.8, ORANGE) + line(BL[0] - 2, BL[1] + e, BR[0] + 2, BR[1] + e, 1.8, ORANGE);
  o += line(TL[0] - e, TL[1], BL[0] - e, BL[1], 1.8, INK) + line(TR[0] + e, TR[1], BR[0] + e, BR[1], 1.8, INK);
  sheet({ kicker: 'B5 · Paper duels · 2 players', head: 'Hex', from: 'hex', rules: 'Orange joins the two orange edges; black joins the two black edges. Take turns colouring one hexagon. The first unbroken chain between your two edges wins, and there are never draws.',
    body: `<div class="g1">${svg(W, H, o)}</div>` });
}
{
  const sea = lab => { const n = 8, c = 8.2; let o = ''; for (let i = 0; i < n; i++) { o += txt(c * 1.5 + i * c, c * .5, 'ABCDEFGH'[i], 3, 'middle', 700, MID); o += txt(c * .5, c * 1.5 + i * c, i + 1, 3, 'middle', 700, MID); } o += gridLines(c, c, n, n, c, .3) + rect(c, c, n * c, n * c, 'none', INK, .8); return box(lab, svg((n + 1) * c, (n + 1) * c, o)); };
  const fleet = '<p class="mini">Your fleet: one ship of 4 squares, two of 3, one of 2. Draw them across or down, not touching.</p>';
  for (const who of ['Player 1', 'Player 2']) sheet({ kicker: 'B6 · Paper duels · 2 players', head: `Sea Battle · ${who}`, from: 'battleship', rules: 'Hide this page from your rival. Take turns calling a square like C5. Your rival answers HIT, MISS or SUNK. Mark your shots on the enemy grid. Sink all four enemy ships to win.',
    body: `<div class="g2">${sea('My fleet')}${sea('Enemy waters')}</div>${fleet}<div class="g2">${sea('Rematch: my fleet')}${sea('Rematch: enemy waters')}</div>` });
}
{
  const gal = () => svg(56, 52, line(4, 48, 40, 48, .8) + line(12, 48, 12, 6, .8) + line(12, 6, 34, 6, .8) + line(34, 6, 34, 12, .6) + P.range(9).map(i => rect(42 + (i % 3) * 4.5, 28 + ((i / 3) | 0) * 6, 3.5, 4, 'none', LIGHT, .3)).join(''));
  const blanks = n => `<div class="blanks">${P.range(n).map(() => '<i></i>').join('')}</div>`;
  sheet({ kicker: 'B7 · Paper duels · 2 players', head: 'Hangman', from: 'hangman', rules: 'One player thinks of a word and draws a dash for each letter. The other calls letters. Right letters are written in; each wrong one adds a part to the stick figure. Guess the word before the figure is finished (eight wrong letters).',
    body: `<div class="g2">${P.range(4).map(() => `<div class="hang">${gal()}${blanks(8)}<p class="mini">Wrong letters: ______________</p></div>`).join('')}</div>` });
}
{ // Grid racer: a paper racing game on squared paper
  const c = 4.6, W = 36, H = 41; let o = '';
  for (let x = 0; x <= W; x++) o += line(x * c, 0, x * c, H * c, .12, LIGHT); for (let y = 0; y <= H; y++) o += line(0, y * c, W * c, y * c, .12, LIGHT);
  const outer = 'M 18 8 C 50 0 130 2 150 30 C 166 54 140 70 118 86 C 98 100 132 124 150 150 C 166 178 150 216 110 222 C 66 228 24 220 14 186 C 6 158 40 142 46 118 C 52 96 6 88 6 58 C 6 30 2 14 18 8 Z';
  const inner = 'M 30 26 C 60 18 118 20 128 36 C 138 52 116 62 96 78 C 72 98 112 128 126 152 C 136 172 128 198 104 202 C 72 206 40 200 34 182 C 28 162 62 146 66 120 C 70 92 26 84 26 58 C 26 40 22 30 30 26 Z';
  o += `<g transform="scale(.88)"><path d="${outer}" fill="none" stroke="${INK}" stroke-width="1.1"/><path d="${inner}" fill="#f6f3ec" stroke="${INK}" stroke-width="1.1"/></g>`;
  o += line(8.5 * c, 6 * c, 8.5 * c, 12.5 * c, 1.4, ORANGE) + txt(9.2 * c, 5.2 * c, 'START / FINISH', 2.6, 'start', 800, ORANGE);
  sheet({ kicker: 'B8 · Paper duels · 2 to 4 players', head: 'Grid Racer', from: ['kart', 'kartgp'], rules: 'Each player picks a colour and starts on a crossing on the start line. A move copies your last move (across and down) and may change it by one square either way: that is your speed and steering. Draw a line to your new crossing. Leave the track or hit a car and you crash: skip a turn and restart from a stop. First car round the loop wins.',
    body: `<div class="g1">${svg(W * c, H * c, o)}</div>` });
}
{
  const sheetDice = (name, cats) => `<table class="score"><thead><tr><th>${name}</th>${P.range(4).map(i => `<th>Player ${i + 1}</th>`).join('')}</tr></thead><tbody>${cats.map(c => `<tr><td>${c}</td>${'<td></td>'.repeat(4)}</tr>`).join('')}</tbody></table>`;
  sheet({ kicker: 'B9 · Paper duels · dice', head: 'Yacht Dice score pad', from: ['yacht', 'dicekings'], rules: 'Five dice, up to three rolls a turn, keep any dice between rolls. Then score the roll in one empty row. Each row is used once. Most points after twelve turns wins.',
    body: sheetDice('Yacht', ['Ones (total of 1s)', 'Twos', 'Threes', 'Fours', 'Fives', 'Sixes', 'Full house (3 + 2): total', 'Four of a kind: those 4', 'Little straight 1-5: 30', 'Big straight 2-6: 30', 'Choice: total of all', 'Yacht (5 the same): 50', '<b>TOTAL</b>']) +
      `<h3 class="sub">Pig Dice</h3><p class="mini">${esc(cap(byId.pig ? byId.pig.how : ''))} Roll one die as often as you like; bank whenever you want. First to 100 wins.</p>` + sheetDice('Pig', P.range(10).map(i => 'Turn ' + (i + 1)).concat(['<b>TOTAL</b>'])) });
}
{
  const rows = 10, nims = [3, 5, 7];
  sheet({ kicker: 'B10 · Paper duels · 2 players', head: 'Nim Sticks and Pig Dice', from: ['nim', 'pig'], rules: 'Nim: draw the rows of sticks below. Take turns crossing out one or more sticks from a single row. Whoever crosses out the very last stick wins. Then try the reverse rule: whoever takes the last stick loses.',
    body: `<div class="g2">${P.range(4).map(() => svg(70, 40, nims.map((k, r) => P.range(k).map(i => line(35 - k * 3.5 + i * 7 + 3.5, 4 + r * 12, 35 - k * 3.5 + i * 7 + 3.5, 13 + r * 12, 1.2)).join('')).join(''))).join('')}</div>
    <h3 class="sub">Score card</h3><table class="score"><thead><tr><th>Game</th><th>Player 1</th><th>Player 2</th><th>Winner</th></tr></thead><tbody>${P.range(rows).map(i => `<tr><td>${i + 1}</td><td></td><td></td><td></td></tr>`).join('')}</tbody></table>` });
}

/* ================= C: CUT-OUT BOARDS ================= */
section('C', 'Cut-out boards', 'Boards and pieces for the classic board cabinets. Print on card if you can, cut along the lines, and use coins or buttons for anything missing.');
{
  const c = 20; let o = ''; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) o += rect(x * c + 6, y * c + 6, c, c, (x + y) % 2 ? '#3b3a40' : '#f2eee4', 'none', 0);
  for (let i = 0; i < 8; i++) { o += txt(6 + i * c + c / 2, 3, 'abcdefgh'[i], 3, 'middle', 700, MID); o += txt(3, 6 + i * c + c / 2, 8 - i, 3, 'middle', 700, MID); }
  o += rect(6, 6, 8 * c, 8 * c, 'none', INK, 1);
  sheet({ kicker: 'C1 · Cut-out boards', head: 'Chequered board', from: ['chess', 'checkers', 'breakthrough', 'linesofaction'], rules: 'One board, four arcade games: Chess, Checkers, Breakthrough (pawns only: first to the far row wins) and Lines of Action. Light square in the bottom right corner.',
    body: `<div class="g1">${svg(8 * c + 12, 8 * c + 12, o)}</div>` });
  const piece = (lab, dark, glyph) => `<g>${circ(0, 0, 8.4, dark ? '#26252b' : '#fff', INK, .5)}${circ(0, 0, 6.8, 'none', dark ? '#77757c' : LIGHT, .3)}${txt(0, -.4, glyph, 8, 'middle', 400, dark ? '#fff' : INK)}${txt(0, 5.6, lab, 1.9, 'middle', 800, dark ? '#ddd' : MID)}</g>`;
  const set = [['KING', '♚'], ['QUEEN', '♛'], ['ROOK', '♜'], ['ROOK', '♜'], ['BISHOP', '♝'], ['BISHOP', '♝'], ['KNIGHT', '♞'], ['KNIGHT', '♞'], ...P.range(8).map(() => ['PAWN', '♟'])];
  const pcs = dark => P.range(16).map(i => `<g transform="translate(${10 + (i % 8) * 20},${10 + ((i / 8) | 0) * 20})">${piece(set[i][0], dark, set[i][1])}</g>`).join('');
  const chk = dark => P.range(12).map(i => `<g transform="translate(${10 + (i % 8) * 20},${10 + ((i / 8) | 0) * 20})">${circ(0, 0, 8.4, dark ? '#c8371a' : '#fff', INK, .5)}${circ(0, 0, 5.5, 'none', dark ? '#ffb39a' : LIGHT, .5)}</g>`).join('');
  sheet({ kicker: 'C1 · Cut-out boards', head: 'Pieces', from: ['chess', 'checkers'], rules: 'Cut out along the circles. Checkers kings: stack two pieces, or turn one over and draw a crown on the back.',
    body: `<h3 class="sub">Chess · white</h3>${svg(166, 40, pcs(false))}<h3 class="sub">Chess · black</h3>${svg(166, 40, pcs(true))}<h3 class="sub">Checkers · light</h3>${svg(166, 40, chk(false))}<h3 class="sub">Checkers · red</h3>${svg(166, 40, chk(true))}` });
}
{
  const m = 42; let o = ''; for (const s of [1, 2 / 3, 1 / 3]) o += rect(m - m * s + 4, m - m * s + 4, 2 * m * s, 2 * m * s, 'none', INK, .9);
  o += line(4, m + 4, m * 2 / 3 + 4, m + 4, .9) + line(m * 4 / 3 + 4, m + 4, 2 * m + 4, m + 4, .9) + line(m + 4, 4, m + 4, m * 2 / 3 + 4, .9) + line(m + 4, m * 4 / 3 + 4, m + 4, 2 * m + 4, .9);
  for (const s of [1, 2 / 3, 1 / 3]) for (const [a, b] of [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]]) o += circ(m + 4 + a * m * s, m + 4 + b * m * s, 2.2, '#fff', INK, .6);
  const g = 13; let f = ''; const cells = []; for (let y = 0; y < 7; y++) for (let x = 0; x < 7; x++) if ((x >= 2 && x <= 4) || (y >= 2 && y <= 4)) cells.push([x, y]);
  for (const [x, y] of cells) { if (cells.some(([a, b]) => a === x + 1 && b === y)) f += line(x * g + 4, y * g + 4, (x + 1) * g + 4, y * g + 4, .8); if (cells.some(([a, b]) => a === x && b === y + 1)) f += line(x * g + 4, y * g + 4, x * g + 4, (y + 1) * g + 4, .8);
    if ((x + y) % 2 === 0) for (const [dx, dy] of [[1, 1], [1, -1]]) if (cells.some(([a, b]) => a === x + dx && b === y + dy)) f += line(x * g + 4, y * g + 4, (x + dx) * g + 4, (y + dy) * g + 4, .5); }
  for (const [x, y] of cells) f += circ(x * g + 4, y * g + 4, 2, '#fff', INK, .6);
  sheet({ kicker: 'C2 · Cut-out boards', head: 'Nine Men\'s Morris · Fox and Geese', from: ['morris', 'foxgeese'], rules: '<b>Morris</b>: nine coins each. Take turns placing on a dot, then sliding along a line. Three in a line (a mill) lets you remove a rival piece. Down to two pieces loses. <b>Fox and Geese</b>: one fox, thirteen geese. Geese step forward or sideways; the fox moves any way and jumps geese to eat them. Trap the fox, or eat enough geese that they can\'t.',
    body: `<div class="g2">${box('Morris', svg(2 * m + 8, 2 * m + 8, o))}${box('Fox and Geese', svg(6 * g + 8, 6 * g + 8, f))}</div>` });
}
{
  const n = 11, c = 14; let o = gridLines(4, 4, n, n, c, .4);
  const mark = (x, y, col) => o += rect(4 + x * c, 4 + y * c, c, c, col, INK, .4);
  for (const [x, y] of [[0, 0], [10, 0], [0, 10], [10, 10], [5, 5]]) mark(x, y, '#ffd9c4');
  for (const [x, y] of [[3, 0], [4, 0], [5, 0], [6, 0], [7, 0], [5, 1], [3, 10], [4, 10], [5, 10], [6, 10], [7, 10], [5, 9], [0, 3], [0, 4], [0, 5], [0, 6], [0, 7], [1, 5], [10, 3], [10, 4], [10, 5], [10, 6], [10, 7], [9, 5]]) o += circ(4 + x * c + c / 2, 4 + y * c + c / 2, c * .32, '#26252b', 'none', 0);
  for (const [x, y] of [[5, 3], [4, 4], [5, 4], [6, 4], [3, 5], [4, 5], [6, 5], [7, 5], [4, 6], [5, 6], [6, 6], [5, 7]]) o += circ(4 + x * c + c / 2, 4 + y * c + c / 2, c * .32, '#fff', INK, .6);
  o += txt(4 + 5.5 * c, 4 + 5.5 * c, '♚', c * .7, 'middle', 400);
  sheet({ kicker: 'C3 · Cut-out boards', head: 'Hnefatafl', from: 'hnefatafl', rules: 'The starting set-up is drawn on the board: 24 attackers (dark), 12 defenders (light) and the king in the centre. Every piece moves like a rook. Sandwich a piece between two of yours to capture it. The king escapes to a corner to win; attackers win by surrounding the king on four sides.',
    body: `<div class="g1">${svg(n * c + 8, n * c + 8, o)}</div>` });
}
{
  const n = 9, c = 17; let o = ''; for (let i = 0; i < n; i++) { o += line(c / 2 + 4, c / 2 + 4 + i * c, c / 2 + 4 + (n - 1) * c, c / 2 + 4 + i * c, .4); o += line(c / 2 + 4 + i * c, c / 2 + 4, c / 2 + 4 + i * c, c / 2 + 4 + (n - 1) * c, .4); }
  for (const [x, y] of [[2, 2], [6, 2], [4, 4], [2, 6], [6, 6]]) o += circ(c / 2 + 4 + x * c, c / 2 + 4 + y * c, 1.1, INK, 'none', 0);
  sheet({ kicker: 'C4 · Cut-out boards', head: 'Go', from: 'go7', rules: 'The arcade plays on 7 × 7; this 9 × 9 board is the next size up (use the middle 7 × 7 for the arcade game). Place stones on crossings. A group with no empty crossing next to it is captured. When both players pass, count your stones plus the empty crossings only you surround.',
    body: `<div class="g1">${svg(n * c + 8, n * c + 8, o)}</div>` });
}
{
  const sl = P.snakesLadders(1501), c = 16.4; let o = '';
  const cell = s => { const r = ((s - 1) / 10) | 0, k = (s - 1) % 10, x = r % 2 ? 9 - k : k; return [4 + x * c, 4 + (9 - r) * c]; };
  for (let s = 1; s <= 100; s++) { const [x, y] = cell(s); o += rect(x, y, c, c, s % 2 ? '#f6f3ec' : '#fff', LIGHT, .3) + txt(x + 2, y + 2.6, s, 2.6, 'start', 700, MID); }
  for (const [a, b] of sl.ladders) { const [x0, y0] = cell(a), [x1, y1] = cell(b), dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy), nx = -dy / L * 2.2, ny = dx / L * 2.2, cx0 = x0 + c / 2, cy0 = y0 + c / 2, cx1 = x1 + c / 2, cy1 = y1 + c / 2;
    o += line(cx0 + nx, cy0 + ny, cx1 + nx, cy1 + ny, .9, '#8a5a2b') + line(cx0 - nx, cy0 - ny, cx1 - nx, cy1 - ny, .9, '#8a5a2b'); for (let t = .08; t < 1; t += 3.2 / L) o += line(cx0 + dx * t + nx, cy0 + dy * t + ny, cx0 + dx * t - nx, cy0 + dy * t - ny, .7, '#8a5a2b'); }
  for (const [a, b] of sl.snakes) { const [x0, y0] = cell(a), [x1, y1] = cell(b), cx0 = x0 + c / 2, cy0 = y0 + c / 2, cx1 = x1 + c / 2, cy1 = y1 + c / 2, mx = (cx0 + cx1) / 2 + (cy1 - cy0) * .25, my = (cy0 + cy1) / 2 - (cx1 - cx0) * .25;
    o += `<path d="M${cx0} ${cy0} Q${mx} ${my} ${cx1} ${cy1}" fill="none" stroke="#2f8a3a" stroke-width="2.4" stroke-linecap="round"/><path d="M${cx0} ${cy0} Q${mx} ${my} ${cx1} ${cy1}" fill="none" stroke="#bfe7b0" stroke-width=".7" stroke-dasharray="1.2 1.6"/>` + circ(cx0, cy0, 2.2, '#2f8a3a', INK, .3) + circ(cx0 - .7, cy0 - .6, .4, '#fff', 'none', 0) + circ(cx0 + .7, cy0 - .6, .4, '#fff', 'none', 0); }
  sheet({ kicker: 'C5 · Cut-out boards', head: 'Snakes and Ladders', from: 'snakes', rules: 'Everyone starts off the board. Roll one die and move. Land at the foot of a ladder: climb it. Land on a snake\'s head: slide down to its tail. Exactly 100 wins (bounce back if you roll too many).',
    body: `<div class="g1">${svg(10 * c + 8, 10 * c + 8, o)}</div>` });
}
{
  const c = 11.6, cols = ['#e5483a', '#2f8a3a', '#f1c232', '#2b62c9']; let o = '';
  const at = (x, y, fill) => o += rect(4 + x * c, 4 + y * c, c, c, fill, INK, .35);
  for (let y = 0; y < 15; y++) for (let x = 0; x < 15; x++) { const inArm = (x >= 6 && x <= 8) || (y >= 6 && y <= 8); if (inArm && !(x >= 6 && x <= 8 && y >= 6 && y <= 8)) at(x, y, '#fff'); }
  const homes = [[0, 0], [9, 0], [9, 9], [0, 9]]; homes.forEach(([x, y], k) => { o += rect(4 + x * c, 4 + y * c, 6 * c, 6 * c, cols[k], INK, .5) + rect(4 + (x + 1) * c, 4 + (y + 1) * c, 4 * c, 4 * c, '#fff', INK, .4); for (const [a, b] of [[1.5, 1.5], [3.5, 1.5], [1.5, 3.5], [3.5, 3.5]]) o += circ(4 + (x + a + .5) * c, 4 + (y + b + .5) * c, c * .4, 'none', cols[k], .9); });
  for (let i = 1; i <= 5; i++) { at(7, i, cols[1]); at(14 - i, 7, cols[2]); at(7, 14 - i, cols[3]); at(i, 7, cols[0]); }
  at(1, 6, cols[0]); at(8, 1, cols[1]); at(13, 8, cols[2]); at(6, 13, cols[3]);
  o += `<polygon points="${4 + 6 * c},${4 + 6 * c} ${4 + 9 * c},${4 + 6 * c} ${4 + 7.5 * c},${4 + 7.5 * c}" fill="${cols[1]}"/><polygon points="${4 + 9 * c},${4 + 6 * c} ${4 + 9 * c},${4 + 9 * c} ${4 + 7.5 * c},${4 + 7.5 * c}" fill="${cols[2]}"/><polygon points="${4 + 9 * c},${4 + 9 * c} ${4 + 6 * c},${4 + 9 * c} ${4 + 7.5 * c},${4 + 7.5 * c}" fill="${cols[3]}"/><polygon points="${4 + 6 * c},${4 + 9 * c} ${4 + 6 * c},${4 + 6 * c} ${4 + 7.5 * c},${4 + 7.5 * c}" fill="${cols[0]}"/>`;
  sheet({ kicker: 'C6 · Cut-out boards', head: 'Ludo Race', from: 'ludo', rules: 'Four tokens each (coins with a coloured sticker work). Roll a 6 to bring a token onto your coloured start square; a 6 also rolls again. Move clockwise round the track and up your colour lane. Land on a rival to send it home. Get all four home first.',
    body: `<div class="g1">${svg(15 * c + 8, 15 * c + 8, o)}</div>` });
}
{
  const W = 170, H = 120; let o = rect(2, 2, W, H, '#f2e6cf', INK, .8) + line(2 + W / 2, 2, 2 + W / 2, H + 2, 2, INK);
  for (let i = 0; i < 12; i++) { const half = i < 6 ? 0 : 1, k = i % 6, x = 6 + k * 12.6 + half * (W / 2); o += `<polygon points="${x},4 ${x + 12},4 ${x + 6},54" fill="${i % 2 ? '#c8371a' : '#3b3a40'}"/><polygon points="${x},${H} ${x + 12},${H} ${x + 6},${H - 50}" fill="${i % 2 ? '#3b3a40' : '#c8371a'}"/>`; }
  const pits = 'M'; let m = rect(2, 2, 170, 60, '#f2e6cf', INK, .8) + `<rect x="6" y="8" width="18" height="48" rx="9" fill="#fff" stroke="${INK}" stroke-width=".6"/><rect x="150" y="8" width="18" height="48" rx="9" fill="#fff" stroke="${INK}" stroke-width=".6"/>`;
  for (let i = 0; i < 6; i++) for (const y of [18, 46]) m += circ(37 + i * 20, y, 8, '#fff', INK, .6);
  sheet({ kicker: 'C7 · Cut-out boards', head: 'Backgammon · Mancala', from: ['backgammon', 'mancala'], rules: '<b>Backgammon</b>: fifteen coins each; the standard set-up is two on your 24-point, five on 13, three on 8, five on 6. Move by the two dice, hit lone pieces, bear off all fifteen first. <b>Mancala</b>: four beans in each small pit. Pick up a pit on your side and sow one bean per pit anticlockwise, including your store. Last bean in your store: go again. Most beans in your store wins.',
    body: `<div class="g1">${svg(W + 4, H + 4, o)}</div><div class="g1">${svg(174, 64, m)}</div>` });
}
{
  const dom = (a, b) => { const pip = (cx, cy, n) => { const P0 = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] }; return (P0[n] || []).map(([x, y]) => circ(cx + x * 2.6, cy + y * 2.6, .9, INK, 'none', 0)).join(''); };
    return `<g>${rect(0, 0, 11, 22, '#fff', INK, .5, 1.6)}${line(1.5, 11, 9.5, 11, .4)}${pip(5.5, 5.5, a)}${pip(5.5, 16.5, b)}</g>`; };
  let d = '', k = 0; for (let a = 0; a <= 6; a++) for (let b = a; b <= 6; b++) { d += `<g transform="translate(${4 + (k % 14) * 12.2},${4 + ((k / 14) | 0) * 26})">${dom(a, b)}</g>`; k++; }
  const net = (x0, y0, s) => { const f = [[1, 0], [0, 1], [1, 1], [2, 1], [3, 1], [1, 2]], vals = [1, 2, 3, 6, 4, 5]; return f.map(([x, y], i) => `<g transform="translate(${x0 + x * s},${y0 + y * s})">${rect(0, 0, s, s, '#fff', INK, .5)}${(({ 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] })[vals[i]]).map(([a, b]) => circ(s / 2 + a * s * .25, s / 2 + b * s * .25, s * .08, INK, 'none', 0)).join('')}</g>`).join(''); };
  sheet({ kicker: 'C8 · Cut-out boards', head: 'Dominoes and dice', from: ['dominoes', 'pig', 'dicepoker', 'yacht'], rules: 'A full double-six set of 28 dominoes, and two dice nets: cut round the outside, fold along every line, and tape the edges (opposite faces add to 7).',
    body: `<div class="g1">${svg(176, 56, d)}</div><div class="g2">${svg(84, 64, net(2, 2, 20))}${svg(84, 64, net(2, 2, 20))}</div>` });
}
{ // a full deck of cards, 9 per page
  const suits = [['♠', INK], ['♥', '#c8371a'], ['♦', '#c8371a'], ['♣', INK]], ranks = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  const cards = []; for (const [s, col] of suits) for (const r of ranks) cards.push({ r, s, col }); cards.push({ r: '★', s: 'WILD', col: ORANGE }, { r: '★', s: 'WILD', col: ORANGE });
  const card = q => `<div class="card" style="--c:${q.col}"><b>${q.r}<i>${q.s.length > 1 ? '' : q.s}</i></b><span>${q.s.length > 1 ? 'JOKER' : q.s}</span><b class="flip">${q.r}<i>${q.s.length > 1 ? '' : q.s}</i></b></div>`;
  for (let p = 0; p < cards.length; p += 9) sheet({ kicker: `C9 · Cut-out boards · ${p / 9 + 1} of 6`, head: 'Playing cards', from: ['klondike', 'freecell', 'hearts', 'ginrummy', 'gofish', 'eights'], rules: p ? '' : 'A full 54-card deck for every card cabinet: Klondike, FreeCell, Spider, Hearts, Gin Rummy, Go Fish, Crazy Eights, Snap and more. Cut along the grey lines.',
    body: `<div class="cards">${cards.slice(p, p + 9).map(card).join('')}</div>`, cls: 'cardsheet' });
}

/* ================= D: COLOUR AND CREATE ================= */
section('D', 'Colour and create', 'Colour-by-number pixel art, and blank templates to invent your own games and levels.');
const PIX = require('./pixels.js');
const drawPix = (p, cell, filled) => { const keys = Object.keys(p.pal), h = p.art.length, w = p.art[0].length; let o = '';
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const ch = p.art[y][x], k = keys.indexOf(ch);
    o += rect(x * cell, y * cell, cell, cell, filled && k >= 0 ? p.pal[ch][0] : '#fff', filled ? 'none' : LIGHT, filled ? 0 : .25);
    if (!filled && k >= 0) o += txt((x + .5) * cell, (y + .5) * cell, k + 1, cell * .46, 'middle', 600, '#5c5951'); }
  if (!filled) for (let x = 0; x <= w; x += 5) o += line(x * cell, 0, x * cell, h * cell, .45, MID); if (!filled) for (let y = 0; y <= h; y += 5) o += line(0, y * cell, w * cell, y * cell, .45, MID);
  return svg(w * cell, h * cell, o + rect(0, 0, w * cell, h * cell, 'none', INK, .8)); };
for (const p of PIX) { const keys = Object.keys(p.pal);
  sheet({ kicker: 'D1 · Colour by number', head: p.name, from: p.from, rules: 'Colour each square with the pencil or pen for its number. Pixel art the way the arcade draws it: one colour per square.',
    body: `<div class="g1">${box(newPuzzle('Colour by number', drawPix(p, 2.6, true)) + ' ' + esc(p.name), drawPix(p, p.art.length > 22 ? 7.6 : 8.4, false))}</div><ul class="key">${keys.map((k, i) => `<li><b>${i + 1}</b><i style="background:${p.pal[k][0]}"></i>${esc(p.pal[k][1])}</li>`).join('')}</ul>` }); }
sheet({ kicker: 'D2 · Create', head: 'Design a cartridge', rules: 'Invent your own game. Name it, draw the label, and write the rules on the back of the box in under 20 words, like the arcade does.',
  body: `<div class="g2">${P.range(2).map(() => `<div class="cart"><div class="cart-lab"></div><p>Name ________________________</p><p>Genre ______________  Players __</p><p>Rules _____________________________</p><p>__________________________________</p><p>Time limit ____ seconds</p></div>`).join('')}</div>` });
{
  const c = 5; let o = ''; for (let x = 0; x <= 34; x++) o += line(x * c, 0, x * c, 40 * c, x % 5 ? .1 : .3, x % 5 ? LIGHT : MID); for (let y = 0; y <= 40; y++) o += line(0, y * c, 34 * c, y * c, y % 5 ? .1 : .3, y % 5 ? LIGHT : MID);
  sheet({ kicker: 'D3 · Create', head: 'Level designer', from: ['crates', 'maze', 'iceslide'], rules: 'Graph paper for drawing your own maze, crate-pusher level or race track. Swap with a friend and solve each other\'s.',
    body: `<div class="g1">${svg(34 * c, 40 * c, o)}</div>` });
}

/* ================= E: CATALOGUE ================= */
section('E', 'The catalogue', `Every game in the arcade: ${worlds.length} big box worlds and ${canvas.length} cabinets. Tick a box when you have played it and write your best score.`);
const tick = '<span class="tick"><i></i>Played <i></i>Beaten · Best ______</span>';
const players = g => g.vs ? '1-2 players' : '1 player';
const mins = g => g.time ? (g.time >= 60 ? Math.round(g.time / 60) + ' min' : g.time + ' s') : '';
for (let i = 0; i < worlds.length; i += 4) sheet({ kicker: `E1 · Catalogue · Big box worlds · ${i / 4 + 1} of ${Math.ceil(worlds.length / 4)}`, head: i ? '' : 'Big box worlds', rules: i ? '' : 'Full 3D worlds with their own story, characters and campaigns. Open them from the shelf on the website or the desktop app.',
  body: `<div class="wl">${worlds.slice(i, i + 4).map(g => `<article class="w"><img src="../${esc(g.img)}" alt="" loading="lazy"><div><h3>${esc(title(g.name))}</h3><p class="meta">${esc(title(g.cat))} · ${players(g)} · ${mins(g)}</p><p>${esc(cap(g.how))}</p>${tick}</div></article>`).join('')}</div>`, cls: i ? 'cat cont' : 'cat' });
const CATS = [...new Set(canvas.map(g => g.cat))];
for (const cat of CATS) { const list = canvas.filter(g => g.cat === cat).sort((a, b) => a.name.localeCompare(b.name));
  for (let i = 0; i < list.length; i += 12) sheet({ kicker: `E2 · Catalogue · ${title(cat)} · ${i / 12 + 1} of ${Math.ceil(list.length / 12)}`, head: i ? '' : title(cat), rules: i ? '' : `${list.length} cabinets.`,
    body: `<div class="cl">${list.slice(i, i + 12).map(g => `<article class="c"><img src="../docs/thumbs/${esc(g.id)}.jpg" alt="" loading="lazy"><h3>${esc(title(g.name))}</h3><p class="meta">${players(g)} · ${mins(g)}</p><p>${esc(cap(g.how))}</p>${tick}</article>`).join('')}</div>`, cls: i ? 'cat cont' : 'cat' }); }

/* ================= F: ANSWERS ================= */
section('F', 'Answers', 'No peeking until you have really tried.');
for (let i = 0; i < answers.length; i += 9) sheet({ kicker: 'F · Answers', head: i ? '' : 'Answers', body: `<div class="ans">${answers.slice(i, i + 9).map(a => `<figure><figcaption>#${a.no} · ${esc(a.kind)}</figcaption>${a.html}</figure>`).join('')}</div>`, cls: i ? 'cont' : '' });

/* ================= BACK COVER + TOC ================= */
const qr = fs.readFileSync(path.join(OUT, 'qr.svg'), 'utf8').replace(/<\?xml[^>]*>/, '');
pages.push({ html: `<section class="sheet back"><div class="bk"><h2>Back to the screen?</h2><p>Every game in this book is waiting at the arcade, free, with no account. Scan the code or type the address.</p><div class="qr">${qr}</div><p class="url">normansrule.github.io/pixel-arcade</p>
  <p class="fine">Pixel Arcade Paper Edition. Every game and every puzzle is original and made for this arcade. Printed from the website or the desktop app; reprint any page as often as you like. MIT licence.</p></div><footer class="pf"><span>Pixel Arcade · Paper Edition</span><span class="pn">${pages.length + 1}</span></footer></section>` });
pages[tocAt] = { html: `<section class="sheet toc"><header class="sh"><p class="kick">Welcome</p><h2>How to play without a computer</h2></header><div class="body">
  <div class="g2"><div><h3 class="sub">You will need</h3><ul class="need"><li>A pencil and an eraser (puzzles are made to be rubbed out and tried again)</li><li>A friend for the paper duels</li><li>One or two dice, some coins or beans for counters</li><li>Scissors for the cut-out boards, cards and dice</li></ul>
  <h3 class="sub">Good to know</h3><ul class="need"><li>Every puzzle has exactly one answer. Answers are at the back, numbered <b>#1</b>, <b>#2</b> and so on.</li><li>The arcade's games have time limits. Set a kitchen timer to play the same way.</li><li>Each page names the arcade game it comes from, so you can try the screen version later.</li><li>Print the whole book or only the pages you want. A4 or US Letter both fit.</li></ul></div>
  <div><h3 class="sub">Contents</h3><ol class="contents">${SECTIONS.map(s => `<li><b>${s.key}</b><span>${esc(s.name)}<i>${esc(s.blurb)}</i></span><em>${s.page}</em></li>`).join('')}</ol></div></div></div>
  <footer class="pf"><span>Pixel Arcade · Paper Edition</span><span class="pn">2</span></footer></section>` };

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Pixel Arcade · Paper Edition</title>
<meta name="description" content="The whole Pixel Arcade on paper: ${answers.length} pencil puzzles, paper duels, cut-out boards, colouring pages and a catalogue of all ${GAMES.length} games. Print it and play with no computer.">
<link rel="icon" href="../docs/icons/icon-192.png">
<link rel="stylesheet" href="../fonts/fonts.css">
<link rel="stylesheet" href="paper.css">
<script src="paper.js" defer></script>
</head>
<body>
<nav class="bar" aria-label="Paper Edition"><a class="home" href="../">← Pixel Arcade</a><p><b>Paper Edition</b> · ${pages.length} pages · ${answers.length} puzzles</p><span class="acts"><button type="button" id="printBtn">Print</button><a href="pixel-arcade-paper-edition-a4.pdf" download>PDF · A4</a><a href="pixel-arcade-paper-edition-letter.pdf" download>PDF · US Letter</a></span></nav>
<main class="book">
${pages.map(p => p.html).join('\n')}
</main>
</body>
</html>
`;
fs.writeFileSync(path.join(OUT, 'index.html'), html.replace('__PUZZLES__', answers.length));
fs.writeFileSync(path.join(OUT, 'book.json'), JSON.stringify({ pages: pages.length, puzzles: answers.length, games: GAMES.length, sections: SECTIONS.map(s => ({ key: s.key, name: s.name, page: s.page })) }, null, 1) + '\n');
console.log('paper/index.html', pages.length, 'pages,', answers.length, 'puzzles,', GAMES.length, 'games catalogued');
