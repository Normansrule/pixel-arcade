// Tournament rules (js/online/tourney.js): pairing, byes, scoring, timeouts and standings for every format.
// node tests/tourney.test.js
const T = require('../js/online/tourney.js');
const S = require('../js/online/safe.js');
let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fails++; console.log('FAIL ' + m); } };
const rng = S.mulberry(7);
const make = (fmt, k, o) => { const t = T.create(Object.assign({ fmt, code: 'ABCDEF', game: 'x', limit: 60, rounds: 3, mins: 10 }, o)); for (let i = 0; i < k; i++) T.addPlayer(t, 'p' + i, 'P' + i); return t; };
// play every open match: the lower seed scores seedScore(i)
const playAll = (t, now, score) => { for (const m of t.M.filter(m => !m.res)) { T.report(t, m.n, m.a, score(m.a, m), true, now); T.report(t, m.n, m.b, score(m.b, m), true, now); } };

// round robin: everyone meets everyone once, n odd and even
for (const k of [2, 3, 4, 5, 8]) {
  const t = make('rr', k); let now = 0; T.start(t, rng, now);
  for (let guard = 0; t.ph === 'run' && guard < 50; guard++) { playAll(t, now, i => 100 - i); now += 1000; T.pump(t, rng, now); }
  ok(t.ph === 'done', `rr ${k}: finished`);
  const pairs = new Set(t.M.filter(m => m.b >= 0).map(m => [m.a, m.b].sort().join('-')));
  ok(pairs.size === k * (k - 1) / 2 && t.M.filter(m => m.b >= 0).length === pairs.size, `rr ${k}: every pair once (${pairs.size})`);
  ok(T.standings(t)[0] === 0, `rr ${k}: best scorer first`);
  ok(t.P[0].w === k - 1 + (k % 2 ? 0 : 0) || t.P[0].w >= k - 1, `rr ${k}: winner won every game`);
}
// swiss: right number of rounds, no repeat pairings in 3 rounds with 8 players, byes for odd counts go to different players
{
  const t = make('swiss', 8); let now = 0; T.start(t, rng, now);
  for (let guard = 0; t.ph === 'run' && guard < 50; guard++) { playAll(t, now, (i, m) => (i * 37 + m.n * 11) % 50); now += 1000; T.pump(t, rng, now); }
  ok(t.ph === 'done' && t.rnd === 3, 'swiss 8: 3 rounds');
  const keys = t.M.filter(m => m.b >= 0).map(m => [m.a, m.b].sort().join('-')); ok(new Set(keys).size === keys.length, 'swiss 8: no repeat pairing');
  const t5 = make('swiss', 5); now = 0; T.start(t5, rng, now);
  for (let guard = 0; t5.ph === 'run' && guard < 50; guard++) { playAll(t5, now, i => i); now += 1000; T.pump(t5, rng, now); }
  const byes = t5.M.filter(m => m.res === 'bye').map(m => m.a); ok(byes.length === 3 && new Set(byes).size === 3, 'swiss 5: three byes to three players ' + byes);
}
// knockout: 5 players -> 3 byes in round 1, champion is the best scorer, ties go to the higher seed
{
  const t = make('ko', 5); let now = 0; const first = T.start(t, rng, now);
  ok(first.filter(m => m.b < 0).length === 3, 'ko 5: three first-round byes');
  for (let guard = 0; t.ph === 'run' && guard < 50; guard++) { playAll(t, now, i => i * 10); now += 1000; T.pump(t, rng, now); }
  ok(t.ph === 'done' && T.standings(t)[0] === 4, 'ko 5: top scorer wins (' + T.standings(t)[0] + ')');
  ok(t.P.filter(p => !p.out).length === 1, 'ko 5: one player left');
  const t2 = make('ko', 2); T.start(t2, rng, 0); playAll(t2, 0, () => 5); T.pump(t2, rng, 1);
  ok(t2.ph === 'done' && T.standings(t2)[0] === 0 && t2.M[0].tie, 'ko: a tie goes to the higher seed');
}
// arena: streaks, rest time, end time, matches started before the end still count
{
  const t = make('arena', 4, { mins: 2 }); let now = 0; const ms = T.start(t, rng, now);
  ok(ms.length === 2, 'arena 4: two matches at once');
  for (let s = 0; s < 400; s++) { playAll(t, now, i => i === 3 ? 999 : i); now += 1000; T.pump(t, rng, now); }
  ok(t.ph === 'done', 'arena: ends after the time');
  const p3 = t.P[3]; ok(p3.w >= 3 && p3.pts > p3.w * 2, 'arena: streak wins are worth more (' + p3.pts + ' pts, ' + p3.w + ' wins)');
  ok(t.M.every(m => m.res), 'arena: every match settled');
  ok(t.M.filter(m => m.b >= 0).every(m => m.t0 <= t.endAt - 20000), 'arena: no matches start in the last 20 seconds');
}
// low-score games, draws, players who leave, timeouts
{
  const t = make('swiss', 2, { low: true, rounds: 1 }); T.start(t, rng, 0); const m = t.M[0];
  T.report(t, m.n, m.a, 30, true, 0); T.report(t, m.n, m.b, 20, true, 0); ok(m.res === 'b', 'low game: lower score wins');
  const t2 = make('swiss', 2, { rounds: 1 }); T.start(t2, rng, 0); const m2 = t2.M[0];
  T.report(t2, m2.n, m2.a, 7, true, 0); T.report(t2, m2.n, m2.b, 7, true, 0); ok(m2.res === 'd' && t2.P[0].pts === 1 && t2.P[1].pts === 1, 'draw: one point each');
  const t3 = make('swiss', 2, { rounds: 1 }); T.start(t3, rng, 0); const m3 = t3.M[0];
  T.report(t3, m3.n, m3.a, 1, false, 0); T.setOffline(t3, m3.b, 0); T.report(t3, m3.n, m3.a, 1, true, 0); ok(m3.res === 'a', 'a player who leaves loses');
  const t4 = make('swiss', 2, { rounds: 1 }); T.start(t4, rng, 0); const m4 = t4.M[0]; T.report(t4, m4.n, m4.a, 50, true, 0);
  T.pump(t4, rng, 60000); ok(!m4.res, 'match still open inside the time limit');
  T.pump(t4, rng, 200000); ok(m4.res === 'a', 'a player who never finishes loses after the time limit');
  ok(T.report(t4, m4.n, 9, 1, true, 0) === null, 'reports from players not in the match are ignored');
}
// joining: same name comes back to the same place; full; late joins only in arena/swiss
{
  const t = make('rr', 2, { max: 3 }); ok(T.addPlayer(t, 'x', 'New') === 2 && T.addPlayer(t, 'y', 'More') === -1, 'max players enforced');
  T.start(t, rng, 0); T.setOffline(t, 1, 0); ok(T.addPlayer(t, 'p1b', 'P1') === 1 && t.P[1].on, 'rejoin with the same name takes the old place');
  ok(T.addPlayer(t, 'z', 'Late') === -1, 'round robin is closed once it starts');
  const a = make('arena', 2); T.start(a, rng, 0); ok(T.addPlayer(a, 'z', 'Late') === 2, 'arena takes late joiners');
}
// state message fits the size limit with 32 long names
{
  const names = Array.from({ length: 32 }, (_, i) => 'Ж'.repeat(15) + i % 10);
  const tn = S.encode({ t: 'tn', names }); ok(tn.length <= S.MAX_MSG, 'names message fits (' + tn.length + ')');
  const arr = v => Array(32).fill(v);
  const ts = S.encode({ t: 'ts', code: 'ABCDEF', game: 'snake', fmt: 'arena', ph: 'run', mins: 30, rounds: 0, rnd: 0, start: -1, left: 1800, me: 31, max: 32, pts: arr(9999), w: arr(999), d: arr(999), l: arr(999), on: arr(3), fire: arr(99) });
  ok(ts.length <= S.MAX_MSG, 'state message fits (' + ts.length + ')');
  ok(S.parse(JSON.stringify({ t: 'ts', code: 'ABCDEF', game: 'snake', fmt: 'arena', ph: 'run', mins: 3, rounds: 0, rnd: 0, start: -1, left: 1, me: 5, max: 8, pts: [1], w: [1], d: [0], l: [0], on: [1], fire: [0] })) === null, 'state with me out of range rejected');
  ok(S.parse(JSON.stringify({ t: 'tc', name: '<b>x</b>‮', text: 'hi' })).name === 'bxb', 'relayed chat names cleaned');
  ok(S.parse(JSON.stringify({ t: 'tm', n: 1, game: 'a;b', seed: 1, opp: 'x', rnd: 1 })) === null, 'bad game id in a match rejected');
}
console.log(`${n} checks, ${fails} failed`); process.exit(fails ? 1 : 0);
