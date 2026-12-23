// CRATE WORKSHOP core: rooms, share codes and the solver. No DOM here, so tests can import it in Node.
// A room is an array of equal-length strings in the Crate Pusher alphabet:
//   '#' wall  ' ' floor (or the dark outside)  '.' bay  '$' crate  '*' crate on a bay  '@' worker  '+' worker on a bay
// Share codes are Crockford base 32 (no I, L, O or U, case does not matter, typos are caught by a check letter),
// grouped in fours after the prefix: CRATE-xxxx-xxxx-... Each cell takes 3 bits, after a byte each for width and height.

export const MAX_W = 14, MAX_H = 10, MIN = 3;
const B32 = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const CH = [' ', '#', ' ', '.', '$', '*', '@', '+']; // 0 void and 2 floor both read as ' ' in the game
const T = { VOID: 0, WALL: 1, FLOOR: 2, BAY: 3, CRATE: 4, CRATE_BAY: 5, MAN: 6, MAN_BAY: 7 };
export { T };

/** Editor grid (array of rows of tile numbers) from room strings. Floor is told from the outside by a flood fill from the worker. */
export function gridFromRoom(rows) {
  const h = rows.length, w = Math.max(...rows.map(r => r.length));
  const g = [];
  for (let y = 0; y < h; y++) { const r = []; for (let x = 0; x < w; x++) { const c = rows[y][x] || ' ';
    r.push(c === '#' ? T.WALL : c === '.' ? T.BAY : c === '$' ? T.CRATE : c === '*' ? T.CRATE_BAY : c === '@' ? T.MAN : c === '+' ? T.MAN_BAY : T.VOID); } g.push(r); }
  // spaces the worker can reach are floor, the rest stays void
  const inside = flood(g); for (const k of inside) { const [x, y] = k.split(',').map(Number); if (g[y][x] === T.VOID) g[y][x] = T.FLOOR; }
  return g;
}

/** Room strings from an editor grid, cropped to the walls and everything inside them. */
export function roomFromGrid(g) {
  const b = bounds(g); if (!b) return [];
  const out = [];
  for (let y = b.y0; y <= b.y1; y++) { let s = ''; for (let x = b.x0; x <= b.x1; x++) s += CH[g[y][x]]; out.push(s); }
  return out;
}

function bounds(g) {
  let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
  g.forEach((r, y) => r.forEach((t, x) => { if (t !== T.VOID) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } }));
  return x1 < 0 ? null : { x0, y0, x1, y1 };
}

/** Cells reachable from the worker without crossing walls (crates do not block), as "x,y" keys; leaks out of the grid are marked. */
export function flood(g) {
  const h = g.length, w = g[0] ? g[0].length : 0, seen = new Set(); let start = null;
  g.forEach((r, y) => r.forEach((t, x) => { if (t === T.MAN || t === T.MAN_BAY) start = start || [x, y]; }));
  if (!start) return seen;
  const st = [start]; seen.leak = false;
  while (st.length) { const [x, y] = st.pop(); if (x < 0 || y < 0 || x >= w || y >= h) { seen.leak = true; continue; }
    const k = x + ',' + y; if (seen.has(k) || g[y][x] === T.WALL) continue; seen.add(k); st.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]); }
  return seen;
}

/** Problems that stop a room from being played, in plain words (empty when it is fine). */
export function check(g) {
  const p = [];
  let men = 0, crates = 0, bays = 0;
  g.forEach(r => r.forEach(t => { if (t === T.MAN || t === T.MAN_BAY) men++; if (t === T.CRATE || t === T.CRATE_BAY) crates++; if (t === T.BAY || t === T.CRATE_BAY || t === T.MAN_BAY) bays++; }));
  if (men === 0) p.push('Place the worker.'); if (men > 1) p.push('Only one worker, please.');
  if (crates === 0) p.push('Add at least one crate.');
  if (crates !== bays) p.push(crates > bays ? `Add ${crates - bays} more bay${crates - bays > 1 ? 's' : ''} (${crates} crates, ${bays} bays).` : `Add ${bays - crates} more crate${bays - crates > 1 ? 's' : ''} (${crates} crates, ${bays} bays).`);
  if (men === 1) {
    const f = flood(g);
    const touches = (x, y) => [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => (g[y + dy] || [])[x + dx] === T.VOID && f.has((x + dx) + ',' + (y + dy)));
    if (f.leak || [...f].some(k => { const [x, y] = k.split(',').map(Number); return touches(x, y) && g[y][x] === T.VOID; })) p.push('Close the walls all the way round.');
    let stray = 0; g.forEach((r, y) => r.forEach((t, x) => { if ((t === T.CRATE || t === T.CRATE_BAY || t === T.BAY) && !f.has(x + ',' + y)) stray++; }));
    if (stray) p.push('Some crates or bays are outside the worker\'s room.');
  }
  const b = bounds(g); if (b && (b.x1 - b.x0 + 1 > MAX_W || b.y1 - b.y0 + 1 > MAX_H)) p.push(`Rooms can be up to ${MAX_W} by ${MAX_H}.`);
  return p;
}

/* ------------------------------------------------------------------ share codes */
function checkChar(s) { let a = 7; for (let i = 0; i < s.length; i++) a = (a * 31 + B32.indexOf(s[i]) + 1) % 32; return B32[a]; }

/** Share code for room strings (null when the room is too big to share). */
export function encode(rows) {
  const h = rows.length, w = Math.max(...rows.map(r => r.length));
  if (!h || w > 31 || h > 31) return null;
  const g = gridFromRoom(rows), bits = [];
  const put = (v, n) => { for (let i = n - 1; i >= 0; i--) bits.push((v >> i) & 1); };
  put(w, 5); put(h, 5); g.forEach(r => r.forEach(t => put(t === T.FLOOR ? T.VOID : t, 3)));
  while (bits.length % 5) bits.push(0);
  let s = ''; for (let i = 0; i < bits.length; i += 5) s += B32[bits[i] << 4 | bits[i + 1] << 3 | bits[i + 2] << 2 | bits[i + 3] << 1 | bits[i + 4]];
  s += checkChar(s);
  return 'CRATE-' + s.match(/.{1,4}/g).join('-');
}

/** Room strings from a share code, or null when the code is damaged. Accepts lower case, spaces, and O/I/L typed for 0/1/1. */
export function decode(code) {
  if (typeof code !== 'string') return null;
  let s = code.toUpperCase().replace(/^\s*CRATE/, '').replace(/[\s-]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1');
  if (s.length < 4 || /[^0-9A-Z]/.test(s) || /U/.test(s)) return null;
  const body = s.slice(0, -1); if (checkChar(body) !== s.slice(-1)) return null;
  const bits = []; for (const c of body) { const v = B32.indexOf(c); if (v < 0) return null; for (let i = 4; i >= 0; i--) bits.push((v >> i) & 1); }
  let p = 0; const get = n => { let v = 0; for (let i = 0; i < n; i++) v = v << 1 | (bits[p++] | 0); return v; };
  const w = get(5), h = get(5); if (w < MIN || h < MIN || w > 31 || h > 31 || 10 + w * h * 3 > bits.length) return null;
  const rows = []; for (let y = 0; y < h; y++) { let r = ''; for (let x = 0; x < w; x++) r += CH[get(3)]; rows.push(r); }
  return rows;
}

/** A short id for a room (used for per-room best scores): the code without its prefix, dashes and check letter, hashed. */
export function roomId(code) { let h = 2166136261; for (const c of code) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }

/** Room names: letters, digits, spaces and a little punctuation, up to 24 characters. */
export const cleanName = (s, fb) => (String(s || '').toUpperCase().replace(/[^A-Z0-9 '!?.&-]/g, '').replace(/\s+/g, ' ').trim().slice(0, 24)) || (fb !== undefined ? fb : 'UNTITLED ROOM');

/* ------------------------------------------------------------------ solver */
/** Finds a solution in two passes. First a breadth-first search over pushes, so the answer uses the fewest pushes;
 *  open rooms with many crates can be too big for that, so it then tries a weighted best-first search, which finds
 *  an answer fast but maybe not the shortest (fewest:false). Dead squares (where a crate can never be pulled back to
 *  a bay) and 2x2 frozen blocks are pruned. Runs in slices so a page stays responsive: await it.
 *  Returns {ok:true, pushes, path:'udlr...', fewest} (lower case = walk, upper case = push), {ok:false} when no
 *  solution exists, or {ok:null} when both passes gave up at their node limits. */
export async function solve(rows, opt = {}) {
  const P = prep(rows); if (!P) return { ok: false };
  if (P.dead) return { ok: false };
  const bfs = await search(P, false, opt.limit || 30000, opt);
  if (bfs.ok !== null) return Object.assign(bfs, { fewest: true });
  const gr = await search(P, true, opt.limit2 || 250000, opt);
  if (gr.ok) return Object.assign(gr, { fewest: false });
  return { ok: null, explored: bfs.explored + gr.explored };
}

function prep(rows) {
  const h = rows.length, w = Math.max(...rows.map(r => r.length)), N = w * h;
  const g = gridFromRoom(rows), wall = new Uint8Array(N), goal = new Uint8Array(N);
  let man = -1; const boxes0 = [];
  g.forEach((r, y) => r.forEach((t, x) => { const i = y * w + x;
    if (t === T.WALL || t === T.VOID) wall[i] = 1;
    if (t === T.BAY || t === T.CRATE_BAY || t === T.MAN_BAY) goal[i] = 1;
    if (t === T.CRATE || t === T.CRATE_BAY) boxes0.push(i);
    if (t === T.MAN || t === T.MAN_BAY) man = i; }));
  if (man < 0 || !boxes0.length) return null;
  const D = [[0, -1, 'u'], [0, 1, 'd'], [-1, 0, 'l'], [1, 0, 'r']].map(([dx, dy, c]) => ({ d: dy * w + dx, dx, dy, c }));
  const inb = (i, d) => { const x = i % w + d.dx, y = (i / w | 0) + d.dy; return x >= 0 && y >= 0 && x < w && y < h; };
  // pull each bay's crate backwards wherever the puller fits: dist[i] = fewest pushes from i to the nearest bay (255 = dead square)
  const dist = new Uint8Array(N).fill(255);
  const q = []; for (let i = 0; i < N; i++) if (goal[i]) { dist[i] = 0; q.push(i); }
  for (let qi = 0; qi < q.length; qi++) { const b = q[qi]; for (const d of D) { if (!inb(b, d)) continue; const nb = b + d.d; if (wall[nb] || dist[nb] !== 255) continue; if (!inb(nb, d) || wall[nb + d.d]) continue; dist[nb] = dist[b] + 1; q.push(nb); } }
  return { w, h, N, wall, goal, man, boxes0, D, inb, dist, dead: boxes0.some(b => dist[b] === 255) };
}

async function search(P, greedy, limit, opt) {
  const { w, h, N, wall, goal, man, boxes0, D, inb, dist } = P, slice = opt.slice || 4000, onTick = opt.onTick || null;
  const key = (bs, m) => bs.join(',') + '|' + m;
  const reach = (bs, m) => { const occ = new Uint8Array(N); for (const b of bs) occ[b] = 1; const seen = new Uint8Array(N), st = [m]; seen[m] = 1; let mn = m;
    while (st.length) { const c = st.pop(); if (c < mn) mn = c; for (const d of D) { if (!inb(c, d)) continue; const n = c + d.d; if (seen[n] || wall[n] || occ[n]) continue; seen[n] = 1; st.push(n); } }
    return { seen, mn }; };
  const frozen = (bs, b) => { const occ = new Set(bs);
    const solid = i => wall[i] || occ.has(i);
    for (const [ax, ay] of [[-1, -1], [0, -1], [-1, 0], [0, 0]]) { const x = b % w + ax, y = (b / w | 0) + ay; if (x < 0 || y < 0 || x + 1 >= w || y + 1 >= h) continue;
      const qd = [y * w + x, y * w + x + 1, (y + 1) * w + x, (y + 1) * w + x + 1];
      if (qd.every(solid) && qd.some(i => occ.has(i) && !goal[i])) return true; }
    return false; };
  const H = bs => { let s = 0; for (const b of bs) s += dist[b]; return s; };
  const sorted = a => a.slice().sort((p, q) => p - q);
  const done = bs => bs.every(b => goal[b]);
  const start = sorted(boxes0), r0 = reach(start, man);
  const nodes = [{ bs: start, m: man, par: -1, push: null, g: 0 }];
  if (done(start)) return { ok: true, pushes: 0, path: '', explored: 1 };
  const seen = new Set([key(start, r0.mn)]);
  // frontier: a plain queue for breadth-first, a binary heap on f = 3h + g for best-first
  const heap = [], fv = [];
  const hpush = (i, f) => { heap.push(i); fv.push(f); let k = heap.length - 1; while (k) { const p = (k - 1) >> 1; if (fv[p] <= fv[k]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; [fv[p], fv[k]] = [fv[k], fv[p]]; k = p; } };
  const hpop = () => { const top = heap[0], li = heap.pop(), lf = fv.pop(); if (heap.length) { heap[0] = li; fv[0] = lf; let k = 0; for (;;) { const a = 2 * k + 1, b = a + 1; let m = k; if (a < heap.length && fv[a] < fv[m]) m = a; if (b < heap.length && fv[b] < fv[m]) m = b; if (m === k) break; [heap[m], heap[k]] = [heap[k], heap[m]]; [fv[m], fv[k]] = [fv[k], fv[m]]; k = m; } } return top; };
  let head = 0, popped = 0; if (greedy) hpush(0, 3 * H(start));
  for (;;) {
    let ni; if (greedy) { if (!heap.length) break; ni = hpop(); } else { if (head >= nodes.length) break; ni = head++; }
    if (nodes.length > limit) return { ok: null, explored: nodes.length };
    const n = nodes[ni], { seen: rs } = reach(n.bs, n.m), occ = new Set(n.bs);
    for (let bi = 0; bi < n.bs.length; bi++) { const b = n.bs[bi];
      for (const d of D) { if (!inb(b, d)) continue; const to = b + d.d, from = b - d.d;
        if (from < 0 || from >= N || !rs[from] || wall[to] || dist[to] === 255 || occ.has(to)) continue;
        const nb = n.bs.slice(); nb[bi] = to; const s = sorted(nb);
        if (!goal[to] && frozen(s, to)) continue;
        const r = reach(s, b), k = key(s, r.mn); if (seen.has(k)) continue; seen.add(k);
        nodes.push({ bs: s, m: b, par: ni, push: { b, d }, g: n.g + 1 });
        if (done(s)) { const last = nodes.length - 1; return { ok: true, pushes: nodes[last].g, path: build(last), explored: nodes.length }; }
        if (greedy) hpush(nodes.length - 1, 3 * H(s) + n.g + 1);
      } }
    if (++popped % slice === 0) { if (onTick) onTick(nodes.length); await new Promise(r => setTimeout(r, 0)); }
  }
  return { ok: false, explored: nodes.length };

  function build(i) {
    const chain = []; while (nodes[i].par >= 0) { chain.push(i); i = nodes[i].par; } chain.reverse();
    let m = man, bs = boxes0.slice(), out = '';
    for (const ci of chain) { const { b, d } = nodes[ci].push; out += walk(bs, m, b - d.d); out += d.c.toUpperCase(); bs = bs.map(x => x === b ? b + d.d : x); m = b; }
    return out;
  }
  function walk(bs, a, z) { if (a === z) return ''; const occ = new Set(bs), prev = new Int32Array(N).fill(-1), via = []; prev[a] = a; const qq = [a];
    for (let qi = 0; qi < qq.length; qi++) { const c = qq[qi]; if (c === z) break; for (const d of D) { if (!inb(c, d)) continue; const n = c + d.d; if (prev[n] >= 0 || wall[n] || occ.has(n)) continue; prev[n] = c; via[n] = d.c; qq.push(n); } }
    let s = ''; for (let c = z; c !== a; c = prev[c]) s = via[c] + s; return s; }
}

/** Plays a path ('udlr', upper case pushes) on room strings and says whether every crate ends on a bay (used by the tests). */
export function replay(rows, path) {
  const g = gridFromRoom(rows); let mx = 0, my = 0; const box = new Set(), bay = new Set();
  g.forEach((r, y) => r.forEach((t, x) => { if (t === T.MAN || t === T.MAN_BAY) { mx = x; my = y; } if (t === T.CRATE || t === T.CRATE_BAY) box.add(x + ',' + y); if (t === T.BAY || t === T.CRATE_BAY || t === T.MAN_BAY) bay.add(x + ',' + y); }));
  const solid = (x, y) => !g[y] || g[y][x] === undefined || g[y][x] === T.WALL || g[y][x] === T.VOID;
  for (const c of path) { const [dx, dy] = { u: [0, -1], d: [0, 1], l: [-1, 0], r: [1, 0] }[c.toLowerCase()]; const nx = mx + dx, ny = my + dy; if (solid(nx, ny)) return false;
    const k = nx + ',' + ny; if (box.has(k)) { const k2 = (nx + dx) + ',' + (ny + dy); if (solid(nx + dx, ny + dy) || box.has(k2)) return false; box.delete(k); box.add(k2); } mx = nx; my = ny; }
  return [...box].every(k => bay.has(k));
}

/** The eight factory rooms of Crate Pusher, to remix (kept in step with games/puzzle.js CRATES). */
export const FACTORY = [['#######', '#     #', '# .$@ #', '#     #', '#######'], ['########', '#  .   #', '# $$ . #', '#  @   #', '########'], ['#########', '#   #   #', '# $ # . #', '#   $ . #', '# @ #   #', '#########'], [' #######', '##  .  #', '# $ #$ #', '# .$  .#', '##  @ ##', ' ###### '], ['##########', '#  .  #  #', '# $$$    #', '# .@. #  #', '#     #  #', '##########'],
  ['#######', '#. $  #', '# ### #', '# $ . #', '#  @  #', '#######'], ['#######', '#.    #', '# #$# #', '#. $@ #', '#######'], ['########', '#   #  #', '# $ . $#', '#.$@$ .#', '#  .   #', '########']];
