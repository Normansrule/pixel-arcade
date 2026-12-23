// CRATE WORKSHOP page: build a Crate Pusher room, test it here, let the solver check it, watch the answer,
// share it as a code or link, save it on this device, or play it in the arcade (js/workshoproom.js opens it there).
import { T, MAX_W, MAX_H, gridFromRoom, roomFromGrid, check, encode, decode, solve, roomId, cleanName, FACTORY } from './core.js';

const $ = id => document.getElementById(id);
const S = 44, GW = MAX_W, GH = MAX_H, DPR = 2;
const cv = $('cv'), ctx = cv.getContext('2d');
cv.width = GW * S * DPR; cv.height = GH * S * DPR;
const LS_DRAFT = 'pxd_workshop_draft', LS_ROOMS = 'pxd_workshop_rooms', LS_BY = 'pxd_workshop_by';
const rd = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
const wr = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

/* ------------------------------------------------------------------ state */
const blank = () => Array.from({ length: GH }, () => new Array(GW).fill(T.VOID));
let grid = blank(), undo = [], redo = [], tool = T.WALL, mode = 'build', sol = null, solGen = 0, code = null;
const TOOLS = [[T.WALL, 'Wall'], [T.FLOOR, 'Floor'], [T.BAY, 'Bay'], [T.CRATE, 'Crate'], [T.MAN, 'Worker'], [T.VOID, 'Erase']];

/** Put room strings in the middle of the editing grid. */
function place(rows) {
  const g = gridFromRoom(rows), h = g.length, w = g[0].length, out = blank();
  const ox = Math.max(0, (GW - w) >> 1), oy = Math.max(0, (GH - h) >> 1);
  g.forEach((r, y) => r.forEach((t, x) => { if (y + oy < GH && x + ox < GW) out[y + oy][x + ox] = t; }));
  return out;
}
const snap = () => grid.map(r => r.slice());
function commit(prev) { undo.push(prev); if (undo.length > 200) undo.shift(); redo = []; changed(); }
function changed() { $('undo').disabled = !undo.length; $('redo').disabled = !redo.length; sol = null; refresh(); saveDraft(); }

/* ------------------------------------------------------------------ painting */
function paint(x, y, t) {
  const cur = grid[y][x];
  const isBay = cur === T.BAY || cur === T.CRATE_BAY || cur === T.MAN_BAY;
  let nt = t;
  if (t === T.CRATE) nt = isBay ? T.CRATE_BAY : T.CRATE;
  else if (t === T.MAN) { nt = isBay ? T.MAN_BAY : T.MAN; grid.forEach(r => r.forEach((v, i) => { if (v === T.MAN) r[i] = T.FLOOR; if (v === T.MAN_BAY) r[i] = T.BAY; })); }
  else if (t === T.BAY) nt = cur === T.CRATE || cur === T.CRATE_BAY ? T.CRATE_BAY : cur === T.MAN || cur === T.MAN_BAY ? T.MAN_BAY : T.BAY;
  if (grid[y][x] === nt) return false;
  grid[y][x] = nt; return true;
}
let drag = null;
const cellAt = e => { const r = cv.getBoundingClientRect(); return [Math.floor((e.clientX - r.left) / r.width * GW), Math.floor((e.clientY - r.top) / r.height * GH)]; };
cv.addEventListener('contextmenu', e => { if (mode === 'build') e.preventDefault(); });
cv.addEventListener('pointerdown', e => {
  const [x, y] = cellAt(e); if (x < 0 || y < 0 || x >= GW || y >= GH) return;
  if (mode === 'test') { playClick(x, y); return; }
  if (mode !== 'build') return;
  cv.setPointerCapture(e.pointerId);
  const t = e.button === 2 ? T.VOID : tool;
  // dragging a crate-ish tool paints only one cell per press, walls and floor paint a stroke
  drag = { t, prev: snap(), any: false, one: t === T.MAN };
  if (paint(x, y, t)) { drag.any = true; draw(); }
});
cv.addEventListener('pointermove', e => {
  if (!drag || drag.one) { hover = mode === 'build' ? cellAt(e) : null; draw(); return; }
  const [x, y] = cellAt(e); if (x < 0 || y < 0 || x >= GW || y >= GH) return;
  if (paint(x, y, drag.t)) { drag.any = true; draw(); }
});
cv.addEventListener('pointerleave', () => { hover = null; draw(); });
const endDrag = () => { if (drag && drag.any) commit(drag.prev); drag = null; };
cv.addEventListener('pointerup', endDrag); cv.addEventListener('pointercancel', endDrag);
let hover = null;

function doUndo() { if (!undo.length || mode !== 'build') return; redo.push(snap()); grid = undo.pop(); $('undo').disabled = !undo.length; $('redo').disabled = false; sol = null; refresh(); saveDraft(); }
function doRedo() { if (!redo.length || mode !== 'build') return; undo.push(snap()); grid = redo.pop(); $('redo').disabled = !redo.length; $('undo').disabled = false; sol = null; refresh(); saveDraft(); }
$('undo').onclick = doUndo; $('redo').onclick = doRedo;
$('clear').onclick = () => { const p = snap(); grid = blank(); commit(p); };
$('wrap').onclick = () => {
  // floor every void cell inside the room's bounding box that touches the worker's area, then wall the rim
  const p = snap(); let changedAny = false;
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
    const t = grid[y][x]; if (t === T.VOID || t === T.WALL) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue; if (grid[ny][nx] === T.VOID) { grid[ny][nx] = T.WALL; changedAny = true; } }
  }
  if (changedAny) commit(p); else flash('sh-msg', 'Nothing to wrap: paint some floor first.');
};

/* ------------------------------------------------------------------ drawing */
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
const lg = (c, x0, y0, x1, y1, st) => { const g = c.createLinearGradient(x0, y0, x1, y1); st.forEach((s, i) => g.addColorStop(i / (st.length - 1), s)); return g; };
const solidAt = (g, x, y) => { const t = (g[y] || [])[x]; return t === T.WALL; };
function floor(c, x, y, s) {
  c.fillStyle = lg(c, x, y, x + s, y + s, [((x / s + y / s) | 0) % 2 ? '#5c5664' : '#56505e', '#4a4452']); c.fillRect(x, y, s, s);
  c.fillStyle = 'rgba(255,255,255,.06)'; c.fillRect(x, y, s, s * .04); c.fillRect(x, y, s * .04, s);
  c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(x, y + s - s * .04, s, s * .04); c.fillRect(x + s - s * .04, y, s * .04, s);
}
function bay(c, x, y, s, t) {
  rr(c, x + s * .14, y + s * .14, s * .72, s * .72, s * .08); c.fillStyle = 'rgba(255,207,63,.13)'; c.fill();
  c.strokeStyle = '#e8b830'; c.lineWidth = s * .065; c.lineCap = 'round';
  for (const [sx, sy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const cx = x + s * .16 + sx * s * .68, cy = y + s * .16 + sy * s * .68, dx = sx ? -1 : 1, dy = sy ? -1 : 1;
    c.beginPath(); c.moveTo(cx + dx * s * .2, cy); c.lineTo(cx, cy); c.lineTo(cx, cy + dy * s * .2); c.stroke(); }
  const pu = .55 + .25 * Math.sin(t * .004 + x * .1);
  c.fillStyle = `rgba(232,184,48,${pu})`; c.beginPath(); c.moveTo(x + s * .38, y + s * .4); c.lineTo(x + s * .62, y + s * .4); c.lineTo(x + s * .5, y + s * .56); c.fill();
}
function wallT(c, g, gx, gy, x, y, s) {
  const wh = s * .22, front = !solidAt(g, gx, gy + 1);
  if (front) { c.fillStyle = lg(c, 0, y + s - wh, 0, y + s, ['#6a4a3a', '#3e2a22']); c.fillRect(x, y + s - wh, s, wh); c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(x, y + s - wh * .45, s, s * .02); c.fillRect(x + ((gy & 1) ? s * .3 : s * .7), y + s - wh, s * .03, wh * .5); }
  const top = front ? s - wh : s;
  c.fillStyle = lg(c, x, y, x, y + top, ['#7f7990', '#5e586c']); c.fillRect(x, y - (solidAt(g, gx, gy - 1) ? 0 : 0), s, top);
  c.fillStyle = 'rgba(255,255,255,.16)'; if (!solidAt(g, gx, gy - 1)) c.fillRect(x, y, s, s * .05); if (!solidAt(g, gx - 1, gy)) c.fillRect(x, y, s * .05, top);
  c.fillStyle = 'rgba(0,0,0,.25)'; if (!solidAt(g, gx + 1, gy)) c.fillRect(x + s - s * .05, y, s * .05, top);
  const k = ((gx * 2654435761) ^ (gy * 40503)) >>> 0;
  if (k % 5 === 0) { c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(x + s * .2, y + s * .2, s * .28, s * .16); }
  if (k % 9 === 2) { for (let q = 0; q < 3; q++) { c.fillStyle = q % 2 ? 'rgba(20,16,24,.6)' : 'rgba(255,207,63,.6)'; c.beginPath(); c.moveTo(x + s * (.12 + q * .26), y + top - s * .08); c.lineTo(x + s * (.26 + q * .26), y + top - s * .08); c.lineTo(x + s * (.32 + q * .26), y + top - s * .28); c.lineTo(x + s * (.18 + q * .26), y + top - s * .28); c.fill(); } }
}
function shadowWall(c, g, gx, gy, x, y, s) { if (solidAt(g, gx, gy - 1)) { c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(x, y, s, s * .2); c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(x, y + s * .2, s, s * .12); } if (solidAt(g, gx - 1, gy)) { c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(x, y, s * .12, s); } }
function crate(c, x, y, s, on, glow) {
  const p = s * .09, w = s - p * 2, fh = s * .2, X0 = x + p, Y0 = y + p - s * .1;
  c.fillStyle = 'rgba(0,0,0,.4)'; c.beginPath(); c.ellipse(x + s / 2, y + s * .9, w * .5, s * .1, 0, 0, 7); c.fill();
  c.fillStyle = lg(c, 0, Y0 + w - fh, 0, Y0 + w + fh * .3, on ? ['#5a8a4a', '#2e5a2a'] : ['#8a5a2a', '#5a3814']); c.fillRect(X0, Y0 + w - fh, w, fh + s * .06);
  c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(X0 + w / 3, Y0 + w - fh, s * .03, fh); c.fillRect(X0 + 2 * w / 3, Y0 + w - fh, s * .03, fh);
  const th = w - fh;
  c.fillStyle = lg(c, X0, Y0, X0 + w, Y0 + th, on ? ['#c4f09c', '#7ab860'] : ['#e8b878', '#b8823c']); c.fillRect(X0, Y0, w, th);
  c.fillStyle = 'rgba(0,0,0,.16)'; for (let k = 1; k < 4; k++) c.fillRect(X0, Y0 + k * th / 4, w, s * .02);
  c.strokeStyle = on ? '#2a4a24' : '#5a3a14'; c.lineWidth = s * .055; c.strokeRect(X0 + s * .04, Y0 + s * .04, w - s * .08, th - s * .08);
  c.beginPath(); c.moveTo(X0 + s * .06, Y0 + s * .06); c.lineTo(X0 + w - s * .06, Y0 + th - s * .06); c.stroke();
  c.fillStyle = '#a4a4b2'; for (const [cx, cy] of [[X0, Y0], [X0 + w - s * .1, Y0], [X0, Y0 + th - s * .1], [X0 + w - s * .1, Y0 + th - s * .1]]) c.fillRect(cx, cy, s * .1, s * .1);
  c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(X0 + s * .03, Y0 + s * .03, w - s * .06, s * .03);
  if (on) { c.save(); c.globalCompositeOperation = 'lighter'; const r = c.createRadialGradient(x + s / 2, y + s / 2, 0, x + s / 2, y + s / 2, s * (.6 + glow)); r.addColorStop(0, 'rgba(61,255,139,.28)'); r.addColorStop(1, 'rgba(61,255,139,0)'); c.fillStyle = r; c.fillRect(x - s, y - s, s * 3, s * 3); c.restore(); }
}
function worker(c, x, y, s, face, step) {
  const cx = x + s / 2, by = y + s * .86, sw = Math.sin(step) * s * .05;
  c.fillStyle = 'rgba(0,0,0,.45)'; c.beginPath(); c.ellipse(cx, by, s * .26, s * .08, 0, 0, 7); c.fill();
  // legs, overalls, arms, head with a hard hat
  c.fillStyle = '#2a3a5a'; c.fillRect(cx - s * .13, by - s * .24 + sw, s * .1, s * .22); c.fillRect(cx + s * .03, by - s * .24 - sw, s * .1, s * .22);
  c.fillStyle = '#1a1a22'; c.fillRect(cx - s * .15, by - s * .05 + sw, s * .13, s * .05); c.fillRect(cx + s * .02, by - s * .05 - sw, s * .13, s * .05);
  rr(c, cx - s * .17, by - s * .5, s * .34, s * .3, s * .08); c.fillStyle = lg(c, 0, by - s * .5, 0, by - s * .2, ['#ffb050', '#e07820']); c.fill();
  c.fillStyle = '#2a3a5a'; c.fillRect(cx - s * .12, by - s * .34, s * .24, s * .14);
  c.fillStyle = '#e8c070'; c.fillRect(cx - s * .1, by - s * .48, s * .04, s * .16); c.fillRect(cx + s * .06, by - s * .48, s * .04, s * .16);
  c.strokeStyle = '#e07820'; c.lineWidth = s * .08; c.lineCap = 'round'; c.beginPath(); c.moveTo(cx + face * s * .14, by - s * .45); c.lineTo(cx + face * s * .27, by - s * .34 + sw); c.stroke();
  c.fillStyle = '#f0c8a0'; c.beginPath(); c.arc(cx + face * s * .28, by - s * .33 + sw, s * .045, 0, 7); c.fill();
  c.fillStyle = lg(c, 0, by - s * .76, 0, by - s * .5, ['#f8d4b0', '#e0a880']); c.beginPath(); c.arc(cx, by - s * .62, s * .14, 0, 7); c.fill();
  c.fillStyle = '#1a1210'; c.beginPath(); c.arc(cx + face * s * .06, by - s * .63, s * .022, 0, 7); c.fill();
  c.fillStyle = lg(c, 0, by - s * .84, 0, by - s * .66, ['#ffe070', '#e8b020']); c.beginPath(); c.ellipse(cx, by - s * .69, s * .17, s * .12, 0, Math.PI, 0); c.fill();
  c.fillRect(cx - s * .2 + (face > 0 ? s * .06 : 0), by - s * .7, s * .34, s * .04);
  c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(cx - s * .07, by - s * .79, s * .08, s * .03);
}
function voidT(c, x, y, s) { c.fillStyle = '#0c0a10'; c.fillRect(x, y, s, s); c.fillStyle = 'rgba(255,255,255,.07)'; c.fillRect(x + s / 2 - 1, y + s / 2 - 1, 2, 2); }

/** Draws a whole grid (editor or thumbnail). items: optional {man:{x,y,f,st}, crates:[{x,y}]} overriding the grid's own. */
function render(c, g, s, t, items, editor) {
  const h = g.length, w = g[0].length;
  const isMan = v => v === T.MAN || v === T.MAN_BAY, isCrate = v => v === T.CRATE || v === T.CRATE_BAY, isBay = v => v === T.BAY || v === T.CRATE_BAY || v === T.MAN_BAY;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = g[y][x], X0 = x * s, Y0 = y * s;
    if (v === T.VOID) { if (editor) voidT(c, X0, Y0, s); else { c.fillStyle = '#0c0a10'; c.fillRect(X0, Y0, s, s); } continue; }
    if (v === T.WALL) continue; floor(c, X0, Y0, s); shadowWall(c, g, x, y, X0, Y0, s); if (isBay(v)) bay(c, X0, Y0, s, t); }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) if (g[y][x] === T.WALL) wallT(c, g, x, y, x * s, y * s, s);
    if (items) {
      for (const b of items.crates) if (Math.round(b.y) === y) crate(c, b.x * s, b.y * s, s, isBay(g[Math.round(b.y)][Math.round(b.x)]) && Math.abs(b.x - Math.round(b.x)) < .05 && Math.abs(b.y - Math.round(b.y)) < .05, b.gl || 0);
      if (Math.round(items.man.y) === y) worker(c, items.man.x * s, items.man.y * s, s, items.man.f, items.man.st);
    } else for (let x = 0; x < w; x++) { const v = g[y][x]; if (isCrate(v)) crate(c, x * s, y * s, s, v === T.CRATE_BAY, 0); if (isMan(v)) worker(c, x * s, y * s, s, 1, 0); }
  }
}

function draw() {
  const now = performance.now();
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.clearRect(0, 0, GW * S, GH * S);
  if (mode === 'build') {
    render(ctx, grid, S, now, null, true);
    if (hover && hover[0] >= 0 && hover[1] >= 0 && hover[0] < GW && hover[1] < GH) { ctx.strokeStyle = '#ff7a3d'; ctx.lineWidth = 2; rr(ctx, hover[0] * S + 2, hover[1] * S + 2, S - 4, S - 4, 6); ctx.stroke(); }
  } else if (play) {
    render(ctx, play.base, S, now, { man: play.man, crates: play.crates });
  }
}

/* ------------------------------------------------------------------ checks, solver and share code */
function refresh() {
  const probs = check(grid), ul = $('checks'); ul.innerHTML = '';
  let men = 0, cr = 0, bays = 0; grid.forEach(r => r.forEach(t => { if (t === T.MAN || t === T.MAN_BAY) men++; if (t === T.CRATE || t === T.CRATE_BAY) cr++; if (t === T.BAY || t === T.CRATE_BAY || t === T.MAN_BAY) bays++; }));
  const goods = [];
  if (men === 1) goods.push('One worker');
  if (cr && cr === bays) goods.push(`${cr} crate${cr > 1 ? 's' : ''} and ${bays} bay${bays > 1 ? 's' : ''}`);
  if (men === 1 && !probs.some(p => /walls|outside/.test(p))) goods.push('Walls closed all round');
  for (const g of goods) { const li = document.createElement('li'); li.textContent = g; ul.appendChild(li); }
  for (const p of probs) { const li = document.createElement('li'); li.className = 'no'; li.textContent = p; ul.appendChild(li); }
  const ok = !probs.length; code = ok ? encode(roomFromGrid(grid)) : null;
  $('code').textContent = code || 'Fix the room check first';
  for (const id of ['copy-code', 'copy-link', 'save', 'arcade']) $(id).disabled = !ok;
  $('watch-tab').disabled = true; document.querySelector('[data-mode=test]').disabled = !ok;
  runSolver(ok);
  draw();
}
function setSolve(cls, txt) { const s = $('solve'); s.className = 'solve ' + cls; $('solve-t').textContent = txt; }
let solveTimer = 0;
function runSolver(ok) {
  const gen = ++solGen; clearTimeout(solveTimer);
  if (!ok) { setSolve('', 'The solver runs once the room check passes'); return; }
  setSolve('busy', 'Checking it can be solved');
  solveTimer = setTimeout(async () => {
    const rows = roomFromGrid(grid);
    const r = await solve(rows, { onTick: n => { if (gen === solGen) setSolve('busy', `Checking it can be solved (${n.toLocaleString()} positions)`); } });
    if (gen !== solGen) return;
    sol = r;
    if (r.ok) { setSolve('ok', r.pushes === 0 ? 'Already solved: every crate starts on a bay' : `Solvable in ${r.pushes} push${r.pushes > 1 ? 'es' : ''}${r.fewest ? ' (fewest possible)' : ''}, ${r.path.length} steps`); $('watch-tab').disabled = !r.path; }
    else if (r.ok === false) setSolve('no', 'No solution: some crate can never reach a bay');
    else setSolve('maybe', 'Too big to check here. It may still work: test it yourself');
    saveDraft();
  }, 350);
}

/* ------------------------------------------------------------------ test and watch */
let play = null, raf = 0;
function startPlay(path) {
  const base = grid.map(r => r.map(t => t === T.CRATE ? T.FLOOR : t === T.CRATE_BAY ? T.BAY : t === T.MAN ? T.FLOOR : t === T.MAN_BAY ? T.BAY : t));
  const crates = [], man = { x: 0, y: 0, tx: 0, ty: 0, f: 1, st: 0 };
  grid.forEach((r, y) => r.forEach((t, x) => { if (t === T.CRATE || t === T.CRATE_BAY) crates.push({ x, y, tx: x, ty: y, gl: 0 }); if (t === T.MAN || t === T.MAN_BAY) Object.assign(man, { x, y, tx: x, ty: y }); }));
  play = { base, crates, man, hist: [], moves: 0, pushes: 0, won: false, path: path || null, pi: 0, wait: 0, queue: [] };
  $('win').hidden = true; hud();
}
const isBayAt = (x, y) => { const v = play.base[y][x]; return v === T.BAY; };
const blocked = (x, y) => { const v = (play.base[y] || [])[x]; return v === undefined || v === T.WALL || v === T.VOID; };
const crateAt = (x, y) => play.crates.find(b => b.tx === x && b.ty === y);
function step(dx, dy, rec = true) {
  if (!play || play.won) return false;
  const m = play.man, nx = m.tx + dx, ny = m.ty + dy; if (dx) m.f = dx;
  if (blocked(nx, ny)) return false;
  const b = crateAt(nx, ny);
  if (b && (blocked(nx + dx, ny + dy) || crateAt(nx + dx, ny + dy))) return false;
  if (rec) play.hist.push({ m: [m.tx, m.ty], c: play.crates.map(q => [q.tx, q.ty]), mv: play.moves, pu: play.pushes });
  if (b) { b.tx += dx; b.ty += dy; play.pushes++; if (isBayAt(b.tx, b.ty)) b.gl = .6; }
  m.tx = nx; m.ty = ny; m.st += 1.4; play.moves++;
  if (play.crates.every(q => isBayAt(q.tx, q.ty))) { play.won = true; setTimeout(() => { if (play && play.won && mode !== 'build') { $('win-t').textContent = `${play.moves} moves, ${play.pushes} pushes${sol && sol.ok && sol.fewest ? ` · the fewest is ${sol.pushes} push${sol.pushes > 1 ? 'es' : ''}` : ''}`; $('win').hidden = mode === 'watch'; if (mode === 'watch') setTimeout(() => { if (mode === 'watch') { startPlay(sol.path); } }, 1400); } }, 380); }
  hud(); return true;
}
function playUndo() { if (!play || !play.hist.length || mode !== 'test') return; const h = play.hist.pop(); play.man.tx = h.m[0]; play.man.ty = h.m[1]; play.crates.forEach((q, i) => { q.tx = h.c[i][0]; q.ty = h.c[i][1]; }); play.moves = h.mv; play.pushes = h.pu; play.won = false; $('win').hidden = true; hud(); }
function hud() { if (!play) return; const on = play.crates.filter(q => isBayAt(q.tx, q.ty)).length; $('hud-l').textContent = `Moves ${play.moves} · Pushes ${play.pushes}`; $('hud-r').textContent = mode === 'watch' ? `Solution · step ${play.pi} of ${play.path ? play.path.length : 0}` : `Bays ${on}/${play.crates.length}`; }
function playClick(x, y) {
  if (!play || play.won) return; const m = play.man, dx = x - m.tx, dy = y - m.ty;
  if (Math.abs(dx) + Math.abs(dy) === 1) { step(dx, dy); return; }
  // walk to a free floor cell along the shortest path (no pushes)
  if (blocked(x, y) || crateAt(x, y)) return;
  const key = (a, b) => a + ',' + b, prev = new Map([[key(m.tx, m.ty), null]]), q = [[m.tx, m.ty]];
  for (let i = 0; i < q.length; i++) { const [cx, cy] = q[i]; if (cx === x && cy === y) break; for (const [ax, ay] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = cx + ax, ny = cy + ay, k = key(nx, ny); if (prev.has(k) || blocked(nx, ny) || crateAt(nx, ny)) continue; prev.set(k, [cx, cy, ax, ay]); q.push([nx, ny]); } }
  if (!prev.has(key(x, y))) return; const path = []; let k = key(x, y); while (prev.get(k)) { const [px, py, ax, ay] = prev.get(k); path.unshift([ax, ay]); k = key(px, py); }
  play.queue = path;
}
function tick() {
  raf = requestAnimationFrame(tick);
  if (play) {
    const m = play.man, k = .38; m.x += (m.tx - m.x) * k; m.y += (m.ty - m.y) * k;
    for (const b of play.crates) { b.x += (b.tx - b.x) * k; b.y += (b.ty - b.y) * k; if (b.gl > 0) b.gl -= .02; }
    if (play.queue.length && Math.abs(m.x - m.tx) < .2 && Math.abs(m.y - m.ty) < .2) { const [dx, dy] = play.queue.shift(); step(dx, dy); }
    if (mode === 'watch' && play.path && !play.won && ++play.wait >= 7) { play.wait = 0; const c = play.path[play.pi]; if (c) { const [dx, dy] = { u: [0, -1], d: [0, 1], l: [-1, 0], r: [1, 0] }[c.toLowerCase()]; step(dx, dy, false); play.pi++; hud(); } }
  }
  draw();
}

function setMode(m) {
  if (m !== 'build' && (!code)) return;
  if (m === 'watch' && !(sol && sol.ok && sol.path)) return;
  mode = m;
  document.querySelectorAll('.modes button').forEach(b => b.setAttribute('aria-selected', String(b.dataset.mode === m)));
  $('tools').hidden = m !== 'build'; $('foot').querySelectorAll('.btn').forEach(b => b.hidden = m !== 'build');
  $('undo').hidden = $('redo').hidden = m !== 'build';
  $('board').classList.toggle('play', m !== 'build'); $('hud').hidden = m === 'build'; $('win').hidden = true;
  $('hint').textContent = m === 'build' ? 'Pick a tile, then click or drag. Right click erases. Keys 1 to 6 pick tiles.' : m === 'test' ? 'Arrow keys or WASD move. Z undoes, R restarts. Click a floor tile to walk there.' : 'The solver\'s answer, step by step. Press Test to try it yourself.';
  if (m === 'build') { play = null; } else startPlay(m === 'watch' ? sol.path : null);
  cv.focus();
}
document.querySelectorAll('.modes button').forEach(b => b.onclick = () => setMode(b.dataset.mode));
$('win-again').onclick = () => setMode('test');
$('win-build').onclick = () => setMode('build');

addEventListener('keydown', e => {
  if (e.target.closest && e.target.closest('input')) return;
  const k = e.key;
  if (mode === 'build') {
    if ((e.ctrlKey || e.metaKey) && (k === 'z' || k === 'Z')) { e.preventDefault(); if (e.shiftKey) doRedo(); else doUndo(); return; }
    if ((e.ctrlKey || e.metaKey) && (k === 'y' || k === 'Y')) { e.preventDefault(); doRedo(); return; }
    const n = +k; if (n >= 1 && n <= TOOLS.length) { pick(TOOLS[n - 1][0]); e.preventDefault(); }
    return;
  }
  if (mode !== 'test') return;
  const d = { ArrowUp: [0, -1], w: [0, -1], W: [0, -1], ArrowDown: [0, 1], s: [0, 1], S: [0, 1], ArrowLeft: [-1, 0], a: [-1, 0], A: [-1, 0], ArrowRight: [1, 0], d: [1, 0], D: [1, 0] }[k];
  if (d) { e.preventDefault(); play.queue = []; step(d[0], d[1]); return; }
  if (k === 'z' || k === 'Z' || k === 'Backspace') { e.preventDefault(); playUndo(); }
  if (k === 'r' || k === 'R') { e.preventDefault(); startPlay(); }
});
// swipes in test mode
let sw = null;
cv.addEventListener('touchstart', e => { if (mode === 'test') { const t = e.touches[0]; sw = [t.clientX, t.clientY]; } }, { passive: true });
cv.addEventListener('touchend', e => { if (mode !== 'test' || !sw) return; const t = e.changedTouches[0], dx = t.clientX - sw[0], dy = t.clientY - sw[1]; sw = null; if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return; if (Math.abs(dx) > Math.abs(dy)) step(Math.sign(dx), 0); else step(0, Math.sign(dy)); });

/* ------------------------------------------------------------------ tools */
function pick(t) { tool = t; document.querySelectorAll('#tools button').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.t === t))); }
for (const [t, label] of TOOLS) {
  const b = document.createElement('button'); b.type = 'button'; b.dataset.t = t; b.title = label + ' (' + (TOOLS.findIndex(q => q[0] === t) + 1) + ')';
  const c = document.createElement('canvas'); c.width = 60; c.height = 60; const x = c.getContext('2d');
  const mini = [[T.WALL, T.WALL, T.WALL], [T.WALL, t === T.VOID ? T.VOID : t === T.WALL ? T.WALL : t, T.WALL], [T.WALL, T.WALL, T.WALL]];
  x.translate(-30, -30); render(x, mini, 30, 0, null, true);
  b.append(c, document.createTextNode(label)); b.onclick = () => pick(t); $('tools').appendChild(b);
}
pick(T.WALL);

/* ------------------------------------------------------------------ names, share, save, load */
const nameOf = () => cleanName($('name').value);
const byOf = () => cleanName($('by').value, '').slice(0, 16);
$('name').addEventListener('input', () => saveDraft());
$('by').addEventListener('input', () => { wr(LS_BY, $('by').value); });
function linkFor(c) { const u = new URL(location.href); u.hash = 'c=' + c + '&n=' + encodeURIComponent(nameOf()) + (byOf() ? '&b=' + encodeURIComponent(byOf()) : ''); return u.toString(); }
async function copy(txt, msg) { try { await navigator.clipboard.writeText(txt); flash('sh-msg', msg); } catch (e) { flash('sh-msg', 'Copy it by hand: ' + txt); } }
let fl = {}; function flash(id, t) { $(id).textContent = t; clearTimeout(fl[id]); fl[id] = setTimeout(() => { $(id).textContent = ''; }, 4200); }
$('copy-code').onclick = () => code && copy(code, 'Code copied. Anyone can load it in their workshop.');
$('copy-link').onclick = () => code && copy(linkFor(code), 'Link copied. It opens this room in the workshop.');
$('save').onclick = () => {
  if (!code) return; const list = rd(LS_ROOMS, []).filter(r => r.code !== code);
  list.unshift({ code, name: nameOf(), by: byOf(), t: Date.now(), p: sol && sol.ok ? sol.pushes : null }); wr(LS_ROOMS, list.slice(0, 60)); shelf(); flash('sh-msg', 'Saved to my rooms.');
};
$('arcade').onclick = () => {
  if (!code) return; const id = roomId(code);
  try { sessionStorage.setItem('pxd_workshop_play', JSON.stringify({ id, code, name: nameOf(), by: byOf(), rooms: [roomFromGrid(grid)] })); } catch (e) {}
  saveDraft(); location.href = '../#wsroom-' + id;
};
$('load-f').onsubmit = e => { e.preventDefault(); const rows = decode($('load-in').value); if (!rows) { flash('ld-msg', 'That code does not look right. Check each letter and try again.'); return; } open(rows, 'LOADED ROOM'); $('load-in').value = ''; flash('ld-msg', 'Loaded. Press Test to play it.'); };
function open(rows, name, by) { const p = snap(); setMode('build'); grid = place(rows); $('name').value = name || ''; if (by !== undefined) { /* keep the player's own name for their edits */ } commit(p); scrollTo({ top: 0, behavior: 'smooth' }); }
function saveDraft() { wr(LS_DRAFT, { rows: roomFromGrid(grid), name: $('name').value }); }

/* ------------------------------------------------------------------ shelves */
function thumb(rows) {
  const c = document.createElement('canvas'); c.width = 320; c.height = 200; const x = c.getContext('2d');
  const g = gridFromRoom(rows), w = g[0].length, h = g.length, s = Math.min(300 / w, 180 / h);
  x.fillStyle = '#0c0a10'; x.fillRect(0, 0, 320, 200); x.translate((320 - w * s) / 2, (200 - h * s) / 2); render(x, g, s, 0, null, false); return c;
}
function shelf() {
  const ul = $('mine'), list = rd(LS_ROOMS, []); ul.innerHTML = ''; $('mine-empty').hidden = !!list.length;
  list.forEach(r => { const rows = decode(r.code); if (!rows) return; const li = document.createElement('li'), b = document.createElement('button'); b.className = 'open'; b.type = 'button';
    const t = document.createElement('span'); t.className = 't'; t.textContent = r.name; const sm = document.createElement('small'); sm.textContent = (r.by ? 'by ' + r.by + ' · ' : '') + (r.p != null ? r.p + ' pushes' : 'unchecked'); t.appendChild(sm);
    b.append(thumb(rows), t); b.onclick = () => open(rows, r.name);
    const d = document.createElement('button'); d.className = 'del'; d.type = 'button'; d.textContent = '×'; d.setAttribute('aria-label', 'Delete ' + r.name);
    d.onclick = () => { wr(LS_ROOMS, rd(LS_ROOMS, []).filter(q => q.code !== r.code)); shelf(); };
    li.append(b, d); ul.appendChild(li); });
}
FACTORY.forEach((rows, i) => { const li = document.createElement('li'), b = document.createElement('button'); b.className = 'open'; b.type = 'button';
  const t = document.createElement('span'); t.className = 't'; t.textContent = 'Room ' + (i + 1); const sm = document.createElement('small'); sm.textContent = 'Crate Pusher factory room'; t.appendChild(sm);
  b.append(thumb(rows), t); b.onclick = () => open(rows, 'REMIX OF ROOM ' + (i + 1)); li.appendChild(b); $('factory').appendChild(li); });

/* ------------------------------------------------------------------ start */
$('by').value = rd(LS_BY, '') || '';
function fromHash() {
  const h = new URLSearchParams(location.hash.slice(1)); const c = h.get('c'); if (!c) return false;
  const rows = decode(c); try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
  if (!rows) { $('banner').hidden = false; $('banner-t').textContent = 'That shared room link is damaged. Ask for the code instead.'; return false; }
  const nm = cleanName(h.get('n')), by = cleanName(h.get('b'), '').slice(0, 16);
  grid = place(rows); $('name').value = nm; undo = []; redo = [];
  $('banner').hidden = false; $('banner-t').textContent = `${nm}${by ? ' by ' + by : ''} · press Test to play it, or change it and share your own version.`;
  return true;
}
$('banner-x').onclick = () => { $('banner').hidden = true; };
if (!fromHash()) { const d = rd(LS_DRAFT, null); if (d && Array.isArray(d.rows) && d.rows.length) { grid = place(d.rows); $('name').value = d.name || ''; } else { grid = place(FACTORY[1]); $('name').value = ''; } }
addEventListener('hashchange', () => { if (fromHash()) { setMode('build'); changed(); } });
$('undo').disabled = true; $('redo').disabled = true;
refresh(); shelf(); tick();
window.WORKSHOP = { get grid() { return grid; }, get sol() { return sol; }, get code() { return code; }, get mode() { return mode; }, get play() { return play; }, setMode, open, step };
