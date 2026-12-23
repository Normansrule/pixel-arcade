// CRATE WORKSHOP core: share codes round-trip and catch typos, the room check finds broken rooms, and the solver
// solves every Crate Pusher factory room with a path that really works (checked by replaying it).
//   node tests/workshop.test.mjs
import { FACTORY, encode, decode, solve, replay, check, gridFromRoom } from '../workshop/core.js';
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('  FAIL', m); } };
for (const [i, r] of FACTORY.entries()) {
  const code = encode(r); ok(JSON.stringify(decode(code)) === JSON.stringify(r), 'round trip ' + i);
  ok(JSON.stringify(decode(code.toLowerCase().replace(/-/g, ' '))) === JSON.stringify(r), 'lower case and spaces ' + i);
  ok(check(gridFromRoom(r)).length === 0, 'factory room ' + i + ' fails the check');
  const s = await solve(r); ok(s.ok && replay(r, s.path), 'solve factory ' + i); console.log(`room ${i + 1}: ${code}  ${s.pushes} pushes, ${s.path.length} steps`);
}
const c0 = encode(FACTORY[0]); for (let k = 6; k < c0.length; k++) { if (c0[k] === '-') continue; const t = c0.slice(0, k) + (c0[k] === '7' ? '8' : '7') + c0.slice(k + 1); ok(decode(t) === null, 'typo not caught at ' + k); }
ok(decode('hello') === null && decode('') === null && decode('CRATE-') === null, 'junk codes');
ok((await solve(['#######', '#@ $ .#', '# $## #', '#.  # #', '#######'])).ok === false, 'impossible room');
const open = ['##############', '#            #', '# $ $ $ $ $  #', '#            #', '#  ......    #', '#     $   @  #', '#            #', '##############'];
const so = await solve(open); ok(so.ok && replay(open, so.path), 'open six-crate room');
ok(check(gridFromRoom(['#####', '#@$.', '#####'])).some(p => /walls/.test(p)), 'open wall not found');
ok(check(gridFromRoom(['#####', '#@$$#', '#.  #', '#####'])).some(p => /bay/.test(p)), 'crate/bay count');
console.log(fails ? fails + ' FAILED' : 'workshop core checks passed'); process.exit(fails ? 1 : 0);
