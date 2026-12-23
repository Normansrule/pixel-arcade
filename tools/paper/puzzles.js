// Pixel Arcade Paper Edition: seeded puzzle generators with uniqueness-checking solvers.
// Every puzzle printed in the book has exactly one solution; each generator returns {puzzle, solution}.
'use strict';

/* ---------- seeded random ---------- */
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const shuffle = (a, r) => { for (let i = a.length - 1; i > 0; i--) { const j = (r() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const range = n => [...Array(n).keys()];

/* ---------- Sudoku (9x9 with 3x3 boxes, 6x6 with 2x3 boxes) ---------- */
function sudokuSolve(g, n, bw, bh, limit = 2) {
  const box = i => (((i / n) | 0) / bh | 0) * (n / bw) + ((i % n) / bw | 0);
  const rows = range(n).map(() => 0), cols = range(n).map(() => 0), boxes = range(n).map(() => 0), all = (1 << n) - 1;
  for (let i = 0; i < n * n; i++) if (g[i]) { const b = 1 << (g[i] - 1); rows[(i / n) | 0] |= b; cols[i % n] |= b; boxes[box(i)] |= b; }
  let count = 0, sol = null; const a = g.slice();
  const rec = () => {
    let best = -1, bm = 0, bc = 99;
    for (let i = 0; i < n * n; i++) if (!a[i]) { const m = all & ~(rows[(i / n) | 0] | cols[i % n] | boxes[box(i)]); const c = popc(m); if (c < bc) { bc = c; best = i; bm = m; if (c <= 1) break; } }
    if (best < 0) { count++; if (!sol) sol = a.slice(); return count >= limit; }
    if (!bc) return false;
    const r = (best / n) | 0, c = best % n, bx = box(best);
    for (let v = 0; v < n; v++) if (bm & (1 << v)) {
      const b = 1 << v; a[best] = v + 1; rows[r] |= b; cols[c] |= b; boxes[bx] |= b;
      if (rec()) return true;
      rows[r] &= ~b; cols[c] &= ~b; boxes[bx] &= ~b; a[best] = 0;
    }
    return false;
  };
  rec(); return { count, sol };
}
const popc = m => { let c = 0; while (m) { m &= m - 1; c++; } return c; };
function sudoku(seed, n = 9, clues = 28) {
  const r = rng(seed), bw = n === 9 ? 3 : 3, bh = n === 9 ? 3 : 2;
  // full grid: fill by randomized backtracking
  const g = Array(n * n).fill(0);
  const box = i => (((i / n) | 0) / bh | 0) * (n / bw) + ((i % n) / bw | 0);
  const ok = (i, v) => { const R = (i / n) | 0, C = i % n; for (let k = 0; k < n * n; k++) if (g[k] === v && ((k / n | 0) === R || k % n === C || box(k) === box(i))) return false; return true; };
  const fill = i => { if (i === n * n) return true; for (const v of shuffle(range(n).map(x => x + 1), r)) if (ok(i, v)) { g[i] = v; if (fill(i + 1)) return true; g[i] = 0; } return false; };
  fill(0); const solution = g.slice(), puzzle = g.slice();
  // remove symmetric pairs while the solution stays unique
  for (const i of shuffle(range(n * n), r)) {
    const j = n * n - 1 - i; if (!puzzle[i]) continue;
    const keep = [puzzle[i], puzzle[j]]; puzzle[i] = 0; puzzle[j] = 0;
    if (puzzle.filter(Boolean).length < clues || sudokuSolve(puzzle, n, bw, bh).count !== 1) { puzzle[i] = keep[0]; puzzle[j] = keep[1]; }
  }
  return { n, bw, bh, puzzle, solution };
}

/* ---------- Latin squares (for Skyscrapers and Math Grid) ---------- */
function latin(n, r) {
  const g = Array(n * n).fill(0);
  const fill = i => { if (i === n * n) return true; const R = (i / n) | 0, C = i % n;
    for (const v of shuffle(range(n).map(x => x + 1), r)) { let bad = false; for (let k = 0; k < n; k++) if (g[R * n + k] === v || g[k * n + C] === v) { bad = true; break; } if (!bad) { g[i] = v; if (fill(i + 1)) return true; g[i] = 0; } }
    return false; };
  fill(0); return g;
}
function perms(n) { const out = []; const p = range(n).map(x => x + 1); const rec = k => { if (k === n) { out.push(p.slice()); return; } for (let i = k; i < n; i++) { [p[k], p[i]] = [p[i], p[k]]; rec(k + 1); [p[k], p[i]] = [p[i], p[k]]; } }; rec(0); return out; }
const seen = line => { let m = 0, c = 0; for (const v of line) if (v > m) { m = v; c++; } return c; };

/* ---------- Skyscrapers ---------- */
// clues: top[c], bottom[c], left[r], right[r]; 0 = no clue. Some given digits allowed.
function skySolve(n, cl, given, limit = 2) {
  const P = perms(n), g = Array(n * n).fill(0); let count = 0, sol = null;
  const rowOk = (p, r) => (!cl.left[r] || seen(p) === cl.left[r]) && (!cl.right[r] || seen(p.slice().reverse()) === cl.right[r]) && p.every((v, c) => !given[r * n + c] || given[r * n + c] === v);
  const cand = range(n).map(r => P.filter(p => rowOk(p, r)));
  const colCheck = (rowsDone) => {
    for (let c = 0; c < n; c++) {
      const col = range(rowsDone).map(r => g[r * n + c]);
      if (new Set(col).size !== col.length) return false;
      if (rowsDone === n) { if (cl.top[c] && seen(col) !== cl.top[c]) return false; const rv = col.slice().reverse(); if (cl.bottom[c] && seen(rv) !== cl.bottom[c]) return false; }
      else if (cl.top[c]) { // partial: visible count so far can't already exceed, and n placed must be consistent
        let m = 0, s = 0; for (const v of col) if (v > m) { m = v; s++; } if (s > cl.top[c]) return false; if (cl.top[c] === 1 && col[0] !== n) return false;
      }
    }
    return true;
  };
  const rec = r => { if (r === n) { count++; if (!sol) sol = g.slice(); return count >= limit; }
    for (const p of cand[r]) { for (let c = 0; c < n; c++) g[r * n + c] = p[c]; if (colCheck(r + 1) && rec(r + 1)) return true; }
    for (let c = 0; c < n; c++) g[r * n + c] = 0; return false; };
  rec(0); return { count, sol };
}
function skyscrapers(seed, n = 5) {
  for (let tries = 0; tries < 200; tries++) {
    const r = rng(seed + tries * 7919), s = latin(n, r);
    const col = c => range(n).map(k => s[k * n + c]), row = k => s.slice(k * n, k * n + n);
    const cl = { top: range(n).map(c => seen(col(c))), bottom: range(n).map(c => seen(col(c).reverse())), left: range(n).map(k => seen(row(k))), right: range(n).map(k => seen(row(k).reverse())) };
    const given = Array(n * n).fill(0);
    if (skySolve(n, cl, given).count !== 1) continue;
    const keys = shuffle([...['top', 'bottom', 'left', 'right'].flatMap(k => range(n).map(i => [k, i]))], r);
    for (const [k, i] of keys) { const v = cl[k][i]; cl[k][i] = 0; if (skySolve(n, cl, given).count !== 1) cl[k][i] = v; }
    return { n, clues: cl, given, solution: s };
  }
  throw new Error('skyscrapers');
}

/* ---------- Math Grid (cages with + - x / targets) ---------- */
function cageOptions(cage, n, op, target) {
  // all value tuples for the cage cells that hit the target
  const out = [], k = cage.length, t = Array(k).fill(1);
  const test = () => { if (op === '+') return t.reduce((a, b) => a + b, 0) === target; if (op === 'x') return t.reduce((a, b) => a * b, 1) === target;
    if (op === '-') return Math.abs(t[0] - t[1]) === target; if (op === '/') return Math.max(t[0], t[1]) === target * Math.min(t[0], t[1]); return t[0] === target; };
  const rec = i => { if (i === k) { if (test()) out.push(t.slice()); return; } for (let v = 1; v <= n; v++) { t[i] = v; rec(i + 1); } };
  rec(0); return out;
}
function mathSolve(n, cages, limit = 2) {
  const g = Array(n * n).fill(0), cageOf = Array(n * n); cages.forEach((c, i) => c.cells.forEach(x => cageOf[x] = i));
  const opts = cages.map(c => cageOptions(c.cells, n, c.op, c.target));
  let count = 0, sol = null;
  const order = cages.map((_, i) => i).sort((a, b) => opts[a].length - opts[b].length);
  const rec = k => {
    if (k === order.length) { count++; if (!sol) sol = g.slice(); return count >= limit; }
    const ci = order[k], cells = cages[ci].cells;
    for (const o of opts[ci]) {
      let ok = true;
      for (let j = 0; j < cells.length && ok; j++) { const x = cells[j], R = (x / n) | 0, C = x % n, v = o[j];
        for (let q = 0; q < n; q++) if (g[R * n + q] === v || g[q * n + C] === v) { ok = false; break; }
        if (ok) for (let m = 0; m < j; m++) { const y = cells[m]; if (o[m] === v && (((y / n) | 0) === R || y % n === C)) { ok = false; break; } } }
      if (!ok) continue;
      cells.forEach((x, j) => g[x] = o[j]);
      if (rec(k + 1)) return true;
      cells.forEach(x => g[x] = 0);
    }
    return false;
  };
  rec(0); return { count, sol };
}
function mathgrid(seed, n = 5) {
  for (let tries = 0; tries < 400; tries++) {
    const r = rng(seed + tries * 104729), s = latin(n, r), owner = Array(n * n).fill(-1), cages = [];
    for (const start of shuffle(range(n * n), r)) {
      if (owner[start] >= 0) continue;
      const want = r() < .15 ? 1 : r() < .7 ? 2 : 3, cells = [start]; owner[start] = cages.length;
      while (cells.length < want) {
        const nb = []; for (const x of cells) for (const [dr, dc] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) { const R = ((x / n) | 0) + dr, C = x % n + dc; if (R >= 0 && R < n && C >= 0 && C < n && owner[R * n + C] < 0) nb.push(R * n + C); }
        if (!nb.length) break; const y = nb[(r() * nb.length) | 0]; owner[y] = cages.length; cells.push(y);
      }
      const v = cells.map(x => s[x]); let op, target;
      if (cells.length === 1) { op = ''; target = v[0]; }
      else if (cells.length === 2) { const [a, b] = [Math.max(...v), Math.min(...v)]; const ch = r();
        if (a % b === 0 && ch < .4) { op = '/'; target = a / b; } else if (ch < .7) { op = '-'; target = a - b; } else if (ch < .85) { op = '+'; target = a + b; } else { op = 'x'; target = a * b; } }
      else { if (r() < .55) { op = '+'; target = v.reduce((a, b) => a + b, 0); } else { op = 'x'; target = v.reduce((a, b) => a * b, 1); } }
      cages.push({ cells: cells.sort((a, b) => a - b), op, target });
    }
    if (mathSolve(n, cages).count === 1) return { n, cages, solution: s };
  }
  throw new Error('mathgrid');
}

/* ---------- Binary Grid (0/1, equal counts, no three in a row, no equal lines) ---------- */
function binOk(g, n, full) {
  const line = (i, row) => range(n).map(k => row ? g[i * n + k] : g[k * n + i]);
  const lines = [];
  for (let i = 0; i < n; i++) for (const row of [true, false]) {
    const L = line(i, row); let z = 0, o = 0;
    for (let k = 0; k < n; k++) { if (L[k] === 0) z++; if (L[k] === 1) o++; if (k >= 2 && L[k] >= 0 && L[k] === L[k - 1] && L[k] === L[k - 2]) return false; }
    if (z > n / 2 || o > n / 2) return false;
    if (z + o === n) { const key = (row ? 'r' : 'c') + L.join(''); if (lines.includes(key)) return false; lines.push(key); }
  }
  return true;
}
function binSolve(p, n, limit = 2) {
  const g = p.slice(); let count = 0, sol = null;
  const rec = i => { while (i < n * n && g[i] >= 0) i++; if (i === n * n) { if (binOk(g, n, true)) { count++; if (!sol) sol = g.slice(); } return count >= limit; }
    for (const v of [0, 1]) { g[i] = v; if (binOk(g, n) && rec(i + 1)) return true; } g[i] = -1; return false; };
  rec(0); return { count, sol };
}
function binarygrid(seed, n = 8) {
  const r = rng(seed), g = Array(n * n).fill(-1);
  const fill = i => { if (i === n * n) return true; for (const v of shuffle([0, 1], r)) { g[i] = v; if (binOk(g, n) && fill(i + 1)) return true; } g[i] = -1; return false; };
  fill(0); const solution = g.slice(), puzzle = g.slice();
  for (const i of shuffle(range(n * n), r)) { const v = puzzle[i]; puzzle[i] = -1; if (binSolve(puzzle, n).count !== 1) puzzle[i] = v; }
  return { n, puzzle, solution };
}

/* ---------- Queens (one per row, column and colour region; queens never touch, even diagonally) ---------- */
function queensSolve(n, region, limit = 2) {
  const col = Array(n).fill(false), reg = Array(n).fill(false), pos = []; let count = 0, sol = null;
  const rec = r => { if (r === n) { count++; if (!sol) sol = pos.slice(); return count >= limit; }
    for (let c = 0; c < n; c++) { const g = region[r * n + c]; if (col[c] || reg[g]) continue; if (r && Math.abs(pos[r - 1] - c) <= 1) continue;
      col[c] = reg[g] = true; pos[r] = c; if (rec(r + 1)) return true; col[c] = reg[g] = false; }
    return false; };
  rec(0); return { count, sol };
}
function queens(seed, n = 8) {
  for (let tries = 0; tries < 3000; tries++) {
    const r = rng(seed + tries * 15485863);
    // place n non-touching queens
    const pos = []; const place = row => { if (row === n) return true; for (const c of shuffle(range(n), r)) { if (pos.includes(c) || (row && Math.abs(pos[row - 1] - c) <= 1)) continue; pos[row] = c; if (place(row + 1)) return true; } pos.length = row; return false; };
    if (!place(0)) continue;
    const region = Array(n * n).fill(-1); pos.forEach((c, row) => region[row * n + c] = row);
    // grow regions randomly from each queen
    let left = n * n - n;
    while (left) {
      const front = [];
      for (let i = 0; i < n * n; i++) if (region[i] < 0) for (const [dr, dc] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) { const R = ((i / n) | 0) + dr, C = i % n + dc; if (R >= 0 && R < n && C >= 0 && C < n && region[R * n + C] >= 0) front.push([i, region[R * n + C]]); }
      const [i, g] = front[(r() * front.length) | 0]; region[i] = g; left--;
    }
    if (queensSolve(n, region).count === 1) return { n, region, solution: pos };
  }
  throw new Error('queens');
}

/* ---------- Light Up (bulbs light rows/columns until a wall; numbered walls count adjacent bulbs) ---------- */
function lightSolve(n, wall, num, limit = 2) {
  // wall[i]: true for black cells; num[i]: -1 or 0..4
  const cells = range(n * n).filter(i => !wall[i]), bulb = Array(n * n).fill(0); let count = 0, sol = null;
  const rays = {}; for (const i of cells) { const out = [i]; for (const [dr, dc] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) { let R = ((i / n) | 0) + dr, C = i % n + dc; while (R >= 0 && R < n && C >= 0 && C < n && !wall[R * n + C]) { out.push(R * n + C); R += dr; C += dc; } } rays[i] = out; }
  const nbs = i => [[0, 1], [1, 0], [0, -1], [-1, 0]].map(([dr, dc]) => [((i / n) | 0) + dr, i % n + dc]).filter(([R, C]) => R >= 0 && R < n && C >= 0 && C < n).map(([R, C]) => R * n + C);
  const numbered = range(n * n).filter(i => wall[i] && num[i] >= 0);
  const lit = () => { const L = Array(n * n).fill(false); for (const i of cells) if (bulb[i]) for (const x of rays[i]) L[x] = true; return L; };
  const numOk = final => numbered.every(i => { const ns = nbs(i).filter(x => !wall[x]); const b = ns.filter(x => bulb[x] === 1).length, u = ns.filter(x => bulb[x] === 0).length; return final ? b === num[i] : b <= num[i] && b + u >= num[i]; });
  // decide cells in order: 1 = bulb, 2 = no bulb
  const rec = k => {
    if (k === cells.length) { const L = lit(); if (cells.every(i => L[i]) && numOk(true)) { count++; if (!sol) sol = bulb.slice(); } return count >= limit; }
    const i = cells[k];
    // a bulb is allowed only if no other bulb sees it
    const canBulb = rays[i].every(x => x === i || bulb[x] !== 1);
    for (const v of canBulb ? [1, 2] : [2]) {
      bulb[i] = v;
      if (numOk(false)) {
        // prune: any cell already fully decided along its rays without light is dead
        let dead = false;
        if (v === 2) for (const x of rays[i]) { if (bulb[x] === 1) break; }
        for (let q = 0; q <= k && !dead; q++) { const y = cells[q]; if (bulb[y] === 1) continue; if (rays[y].every(z => bulb[z] === 2)) dead = true; }
        if (!dead && rec(k + 1)) return true;
      }
    }
    bulb[i] = 0; return false;
  };
  rec(0); return { count, sol };
}
function lightup(seed, n = 7) {
  for (let tries = 0; tries < 2000; tries++) {
    const r = rng(seed + tries * 2654435761);
    const wall = Array(n * n).fill(false), num = Array(n * n).fill(-1);
    for (let i = 0; i < n * n; i++) if (r() < .2) { wall[i] = true; wall[n * n - 1 - i] = true; }
    // greedy bulbs
    const cells = range(n * n).filter(i => !wall[i]);
    const ray = i => { const out = [i]; for (const [dr, dc] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) { let R = ((i / n) | 0) + dr, C = i % n + dc; while (R >= 0 && R < n && C >= 0 && C < n && !wall[R * n + C]) { out.push(R * n + C); R += dr; C += dc; } } return out; };
    const bulbs = new Set(), lit = new Set();
    for (const i of shuffle(cells.slice(), r)) if (!lit.has(i)) { bulbs.add(i); ray(i).forEach(x => lit.add(x)); }
    const nb = i => [[0, 1], [1, 0], [0, -1], [-1, 0]].map(([dr, dc]) => [((i / n) | 0) + dr, i % n + dc]).filter(([R, C]) => R >= 0 && R < n && C >= 0 && C < n).map(([R, C]) => R * n + C);
    for (let i = 0; i < n * n; i++) if (wall[i]) num[i] = nb(i).filter(x => bulbs.has(x)).length;
    if (lightSolve(n, wall, num).count !== 1) continue;
    for (const i of shuffle(range(n * n).filter(i => wall[i]), r)) { const v = num[i]; num[i] = -1; if (lightSolve(n, wall, num).count !== 1) num[i] = v; }
    return { n, wall, num, solution: [...bulbs] };
  }
  throw new Error('lightup');
}

/* ---------- Bridges (link islands with 1 or 2 straight bridges; no crossings; all connected) ---------- */
function bridgesSolve(n, isl, limit = 2) {
  // isl: [{r,c,v}]; candidate edges between visible neighbours
  const at = {}; isl.forEach((s, i) => at[s.r * n + s.c] = i);
  const edges = [];
  isl.forEach((s, i) => { for (const [dr, dc] of [[0, 1], [1, 0]]) { let R = s.r + dr, C = s.c + dc; while (R < n && C < n && at[R * n + C] === undefined) { R += dr; C += dc; } if (R < n && C < n) edges.push({ a: i, b: at[R * n + C], h: dr === 0, r0: s.r, c0: s.c, r1: R, c1: C }); } });
  const cross = (e, f) => { if (e.h === f.h) return false; const H = e.h ? e : f, V = e.h ? f : e; return V.c0 > H.c0 && V.c0 < H.c1 && H.r0 > V.r0 && H.r0 < V.r1; };
  const X = edges.map((e, i) => edges.map((f, j) => i !== j && cross(e, f)));
  const inc = isl.map((_, i) => edges.map((e, k) => (e.a === i || e.b === i) ? k : -1).filter(k => k >= 0));
  const val = Array(edges.length).fill(-1), sum = isl.map(() => 0); let count = 0, sol = null;
  const connected = () => { const seen = new Set([0]), st = [0]; while (st.length) { const i = st.pop(); for (const k of inc[i]) if (val[k] > 0) { const j = edges[k].a === i ? edges[k].b : edges[k].a; if (!seen.has(j)) { seen.add(j); st.push(j); } } } return seen.size === isl.length; };
  const feasible = () => isl.every((s, i) => { let lo = 0, hi = 0; for (const k of inc[i]) { if (val[k] >= 0) { lo += val[k]; hi += val[k]; } else { let m = 2; for (let j = 0; j < edges.length; j++) if (X[k][j] && val[j] > 0) { m = 0; break; } hi += m; } } return lo <= s.v && hi >= s.v; });
  const rec = k => {
    if (k === edges.length) { if (isl.every((s, i) => sum[i] === s.v) && connected()) { count++; if (!sol) sol = val.slice(); } return count >= limit; }
    let blocked = false; for (let j = 0; j < k; j++) if (X[k][j] && val[j] > 0) { blocked = true; break; }
    for (const v of blocked ? [0] : [0, 1, 2]) { val[k] = v; sum[edges[k].a] += v; sum[edges[k].b] += v; if (feasible() && rec(k + 1)) return true; sum[edges[k].a] -= v; sum[edges[k].b] -= v; }
    val[k] = -1; return false;
  };
  rec(0); return { count, sol, edges };
}
function bridges(seed, n = 9, target = 16) {
  for (let tries = 0; tries < 3000; tries++) {
    const r = rng(seed + tries * 999331), grid = Array(n * n).fill(0); // 1 island, 2 h-bridge, 3 v-bridge
    const isl = [{ r: (r() * n) | 0, c: (r() * n) | 0, v: 0 }]; grid[isl[0].r * n + isl[0].c] = 1; const links = [];
    for (let guard = 0; isl.length < target && guard < 600; guard++) {
      const from = isl[(r() * isl.length) | 0], [dr, dc] = [[0, 1], [1, 0], [0, -1], [-1, 0]][(r() * 4) | 0], len = 2 + ((r() * 4) | 0);
      let ok = true; for (let k = 1; k < len; k++) { const R = from.r + dr * k, C = from.c + dc * k; if (R < 0 || R >= n || C < 0 || C >= n || grid[R * n + C]) { ok = false; break; } }
      const R = from.r + dr * len, C = from.c + dc * len; if (!ok || R < 0 || R >= n || C < 0 || C >= n || grid[R * n + C]) continue;
      // no island directly beside the new one (keeps it readable)
      if ([[0, 1], [1, 0], [0, -1], [-1, 0]].some(([a, b]) => { const y = R + a, x = C + b; return y >= 0 && y < n && x >= 0 && x < n && grid[y * n + x] === 1; })) continue;
      for (let k = 1; k < len; k++) grid[(from.r + dr * k) * n + from.c + dc * k] = dr ? 3 : 2;
      grid[R * n + C] = 1; const to = { r: R, c: C, v: 0 }; isl.push(to); const w = r() < .45 ? 2 : 1; from.v += w; to.v += w; links.push([from, to, w]);
    }
    if (isl.length < target) continue;
    // extra bridges between visible pairs make it less tree-like
    const res = bridgesSolve(n, isl);
    if (res.count === 1) return { n, islands: isl.map(s => ({ r: s.r, c: s.c, v: s.v })), solution: res.edges.map((e, k) => ({ ...e, w: res.sol[k] })).filter(e => e.w > 0) };
  }
  throw new Error('bridges');
}

/* ---------- Mines (numbers count mines around a cell; shade every mine) ---------- */
function minesSolve(n, shown, total, limit = 2) {
  // shown[i] = -1 hidden, else number (cell is safe). Hidden cells: mine or safe. Total mines fixed.
  const hidden = range(n * n).filter(i => shown[i] < 0), st = Array(n * n).fill(0); // 0 unknown, 1 mine, 2 safe
  const nb = i => { const out = []; const R = (i / n) | 0, C = i % n; for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) if (dr || dc) { const y = R + dr, x = C + dc; if (y >= 0 && y < n && x >= 0 && x < n) out.push(y * n + x); } return out; };
  const nums = range(n * n).filter(i => shown[i] >= 0).map(i => ({ i, v: shown[i], ns: nb(i).filter(x => shown[x] < 0) }));
  const watch = {}; nums.forEach((q, k) => q.ns.forEach(x => (watch[x] = watch[x] || []).push(k)));
  // order hidden cells: constrained ones first
  hidden.sort((a, b) => (watch[b] ? watch[b].length : 0) - (watch[a] ? watch[a].length : 0));
  let count = 0, sol = null, mines = 0;
  const ok = x => (watch[x] || []).every(k => { const q = nums[k]; let m = 0, u = 0; for (const y of q.ns) { if (st[y] === 1) m++; else if (!st[y]) u++; } return m <= q.v && m + u >= q.v; });
  const rec = k => {
    const leftCells = hidden.length - k;
    if (mines > total || mines + leftCells < total) return false;
    if (k === hidden.length) { count++; if (!sol) sol = st.slice(); return count >= limit; }
    const x = hidden[k];
    for (const v of [1, 2]) { st[x] = v; if (v === 1) mines++; if (ok(x) && rec(k + 1)) return true; if (v === 1) mines--; }
    st[x] = 0; return false;
  };
  rec(0); return { count, sol };
}
function mines(seed, n = 9, m = 14) {
  for (let tries = 0; tries < 500; tries++) {
    const r = rng(seed + tries * 31337), mine = Array(n * n).fill(false);
    shuffle(range(n * n), r).slice(0, m).forEach(i => mine[i] = true);
    const cnt = i => { const R = (i / n) | 0, C = i % n; let k = 0; for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) { const y = R + dr, x = C + dc; if ((dr || dc) && y >= 0 && y < n && x >= 0 && x < n && mine[y * n + x]) k++; } return k; };
    const shown = range(n * n).map(i => mine[i] ? -1 : cnt(i));
    if (minesSolve(n, shown, m).count !== 1) continue;
    for (const i of shuffle(range(n * n).filter(i => !mine[i]), r)) { const v = shown[i]; shown[i] = -1; if (minesSolve(n, shown, m).count !== 1) shown[i] = v; }
    return { n, m, shown, solution: mine };
  }
  throw new Error('mines');
}

/* ---------- Code Breaker deduction (6 symbols, 4 slots, repeats allowed) ---------- */
function score(code, guess) { let b = 0, w = 0; const cc = {}, gc = {}; for (let i = 0; i < 4; i++) { if (code[i] === guess[i]) b++; else { cc[code[i]] = (cc[code[i]] || 0) + 1; gc[guess[i]] = (gc[guess[i]] || 0) + 1; } } for (const k in gc) w += Math.min(gc[k], cc[k] || 0); return [b, w]; }
function codebreaker(seed) {
  const r = rng(seed), all = []; for (let i = 0; i < 1296; i++) all.push([i % 6, ((i / 6) | 0) % 6, ((i / 36) | 0) % 6, ((i / 216) | 0) % 6]);
  for (let tries = 0; tries < 400; tries++) {
    const code = all[(r() * 1296) | 0], rows = []; let pool = all;
    while (pool.length > 1 && rows.length < 7) {
      const g = all[(r() * 1296) | 0], s = score(code, g); if (s[0] === 4) continue;
      const np = pool.filter(c => { const t = score(c, g); return t[0] === s[0] && t[1] === s[1]; });
      if (np.length === pool.length) continue; rows.push({ g, s }); pool = np;
    }
    if (pool.length === 1 && rows.length >= 4 && rows.length <= 6) return { rows, solution: code };
  }
  throw new Error('codebreaker');
}

/* ---------- Word Guess deduction ---------- */
function marks(target, guess) { const out = Array(5).fill(0), left = {}; for (let i = 0; i < 5; i++) if (guess[i] === target[i]) out[i] = 2; else left[target[i]] = (left[target[i]] || 0) + 1; for (let i = 0; i < 5; i++) if (!out[i] && left[guess[i]]) { out[i] = 1; left[guess[i]]--; } return out.join(''); }
function wordguess(seed, words) {
  const r = rng(seed);
  for (let tries = 0; tries < 500; tries++) {
    const target = words[(r() * words.length) | 0], rows = []; let pool = words;
    while (pool.length > 1 && rows.length < 5) {
      const g = words[(r() * words.length) | 0]; if (g === target || rows.some(x => x.g === g)) continue;
      const m = marks(target, g), np = pool.filter(w => marks(w, g) === m); if (np.length === pool.length) continue; rows.push({ g, m }); pool = np;
    }
    if (pool.length === 1 && rows.length >= 3) return { rows, solution: target };
  }
  throw new Error('wordguess');
}

/* ---------- Word Search ---------- */
function wordsearch(seed, words, w = 15, h = 15) {
  const r = rng(seed), g = Array(w * h).fill(''), placed = [];
  const dirs = [[0, 1], [1, 0], [1, 1], [-1, 1], [0, -1], [-1, 0], [-1, -1], [1, -1]];
  for (const word of words.slice().sort((a, b) => b.length - a.length)) {
    const W = word.replace(/[^A-Z]/g, ''); let done = false;
    for (let t = 0; t < 400 && !done; t++) {
      const [dr, dc] = dirs[(r() * (t < 200 ? 4 : 8)) | 0], R = (r() * h) | 0, C = (r() * w) | 0, eR = R + dr * (W.length - 1), eC = C + dc * (W.length - 1);
      if (eR < 0 || eR >= h || eC < 0 || eC >= w) continue;
      let ok = true; for (let k = 0; k < W.length; k++) { const c = g[(R + dr * k) * w + C + dc * k]; if (c && c !== W[k]) { ok = false; break; } }
      if (!ok) continue; for (let k = 0; k < W.length; k++) g[(R + dr * k) * w + C + dc * k] = W[k];
      placed.push({ word, R, C, eR, eC }); done = true;
    }
  }
  const AZ = 'ABCDEFGHIJKLMNOPRSTUWY'; const sol = g.slice();
  for (let i = 0; i < w * h; i++) if (!g[i]) g[i] = AZ[(r() * AZ.length) | 0];
  return { w, h, grid: g, words: placed.map(p => p.word).sort(), placed, sol };
}

/* ---------- Mazes ---------- */
function maze(seed, w, h) {
  // walls: for each cell, bit 1 = east open, 2 = south open
  const r = rng(seed), open = Array(w * h).fill(0), seen = Array(w * h).fill(false), st = [0]; seen[0] = true;
  while (st.length) {
    const i = st[st.length - 1], R = (i / w) | 0, C = i % w, nb = [];
    if (C + 1 < w && !seen[i + 1]) nb.push([i + 1, 'e']); if (C > 0 && !seen[i - 1]) nb.push([i - 1, 'w']);
    if (R + 1 < h && !seen[i + w]) nb.push([i + w, 's']); if (R > 0 && !seen[i - w]) nb.push([i - w, 'n']);
    if (!nb.length) { st.pop(); continue; }
    const [j, d] = nb[(r() * nb.length) | 0]; seen[j] = true; st.push(j);
    if (d === 'e') open[i] |= 1; else if (d === 'w') open[j] |= 1; else if (d === 's') open[i] |= 2; else open[j] |= 2;
  }
  // path from top-left to bottom-right (BFS)
  const prev = Array(w * h).fill(-1), q = [0]; prev[0] = 0;
  while (q.length) { const i = q.shift(), R = (i / w) | 0, C = i % w; const go = j => { if (prev[j] < 0) { prev[j] = i; q.push(j); } };
    if (open[i] & 1) go(i + 1); if (open[i] & 2) go(i + w); if (C > 0 && open[i - 1] & 1) go(i - 1); if (R > 0 && open[i - w] & 2) go(i - w); }
  const path = []; for (let i = w * h - 1; i !== 0; i = prev[i]) path.push(i); path.push(0);
  return { w, h, open, path: path.reverse() };
}
// circular maze: rings of cells; ring k has cells[k] cells; returns open links
function thetaMaze(seed, rings = 10) {
  const r = rng(seed), cells = [1]; for (let k = 1; k <= rings; k++) cells.push(k === 1 ? 6 : cells[k - 1] * (Math.round(2 * Math.PI * k / (2 * Math.PI * (k - 1) / cells[k - 1])) >= 2 && cells[k - 1] < 6 * k ? 2 : 1));
  const id = (k, i) => cells.slice(0, k).reduce((a, b) => a + b, 0) + i, N = cells.reduce((a, b) => a + b, 0);
  const nbrs = (k, i) => { const out = []; if (k > 0) { out.push([k, (i + 1) % cells[k]], [k, (i + cells[k] - 1) % cells[k]]); const ratio = cells[k] / cells[k - 1]; out.push([k - 1, Math.floor(i / ratio)]); }
    if (k < rings) { const ratio = cells[k + 1] / cells[k]; for (let j = 0; j < ratio; j++) out.push([k + 1, i * ratio + j]); } if (k === 0) { for (let j = 0; j < cells[1]; j++) out.push([1, j]); } return out; };
  const seen = new Set([id(rings, 0)]), st = [[rings, 0]], links = new Set();
  while (st.length) { const [k, i] = st[st.length - 1]; const nb = nbrs(k, i).filter(([a, b]) => !seen.has(id(a, b))); if (!nb.length) { st.pop(); continue; }
    const [a, b] = nb[(r() * nb.length) | 0]; seen.add(id(a, b)); links.add([id(k, i), id(a, b)].sort((x, y) => x - y).join('-')); st.push([a, b]); }
  return { rings, cells, links, id, N };
}

/* ---------- Nonogram clues + line solver uniqueness check ---------- */
function clues(line) { const out = []; let k = 0; for (const v of line) { if (v) k++; else if (k) { out.push(k); k = 0; } } if (k) out.push(k); return out.length ? out : [0]; }
function lineSolve(len, cl, known) {
  // known: array of -1/0/1; returns forced values or null if contradiction
  const blocks = cl[0] === 0 ? [] : cl, res = Array(len).fill(null); let any = false;
  const place = (bi, pos, cur) => {
    if (bi === blocks.length) { for (let i = pos; i < len; i++) if (known[i] === 1) return; for (let i = pos; i < len; i++) cur[i] = 0;
      any = true; for (let i = 0; i < len; i++) res[i] = res[i] === null ? cur[i] : (res[i] === cur[i] ? res[i] : -1); return; }
    const b = blocks[bi]; let restMin = 0; for (let j = bi + 1; j < blocks.length; j++) restMin += blocks[j] + 1;
    for (let s = pos; s + b + restMin <= len; s++) {
      let ok = true; for (let i = pos; i < s; i++) if (known[i] === 1) { ok = false; break; } if (!ok) break;
      for (let i = s; i < s + b; i++) if (known[i] === 0) { ok = false; break; } if (!ok) continue;
      if (s + b < len && known[s + b] === 1) continue;
      for (let i = pos; i < s; i++) cur[i] = 0; for (let i = s; i < s + b; i++) cur[i] = 1; if (s + b < len) cur[s + b] = 0;
      place(bi + 1, Math.min(len, s + b + 1), cur);
    }
  };
  place(0, 0, Array(len).fill(0));
  return any ? res : null;
}
function nonogramUnique(rows) {
  const h = rows.length, w = rows[0].length, g = rows.map(r => Array(w).fill(-1));
  const rc = rows.map(r => clues(r)), cc = range(w).map(c => clues(rows.map(r => r[c])));
  let changed = true;
  while (changed) { changed = false;
    for (let y = 0; y < h; y++) { const f = lineSolve(w, rc[y], g[y]); if (!f) return false; f.forEach((v, x) => { if (v >= 0 && g[y][x] < 0) { g[y][x] = v; changed = true; } }); }
    for (let x = 0; x < w; x++) { const col = g.map(r => r[x]), f = lineSolve(h, cc[x], col); if (!f) return false; f.forEach((v, y) => { if (v >= 0 && g[y][x] < 0) { g[y][x] = v; changed = true; } }); }
  }
  return g.every(r => r.every(v => v >= 0));
}

/* ---------- Snakes and ladders layout ---------- */
function snakesLadders(seed) {
  const r = rng(seed), used = new Set([1, 100]), snakes = [], ladders = [];
  const row = s => ((s - 1) / 10) | 0;
  while (ladders.length < 6) { const a = 2 + ((r() * 80) | 0), b = a + 10 + ((r() * 30) | 0); if (b >= 100 || used.has(a) || used.has(b) || row(a) === row(b)) continue; used.add(a); used.add(b); ladders.push([a, b]); }
  while (snakes.length < 6) { const a = 20 + ((r() * 79) | 0), b = a - 10 - ((r() * 35) | 0); if (b < 2 || a >= 100 || used.has(a) || used.has(b) || row(a) === row(b)) continue; used.add(a); used.add(b); snakes.push([a, b]); }
  return { snakes, ladders };
}

module.exports = { rng, shuffle, range, sudoku, skyscrapers, mathgrid, binarygrid, queens, lightup, bridges, mines, codebreaker, wordguess, wordsearch, maze, thetaMaze, clues, nonogramUnique, snakesLadders, score, marks };
