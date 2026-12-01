// Builder "Show in code": the Rust generated for every template and a painted design must compile
// (when rustc is installed) and carry the right counts. Run: node tests/rust.test.js
const vm = require('vm'), fs = require('fs'), os = require('os'), path = require('path'), { execFileSync } = require('child_process');
const B = path.join(__dirname, '..', 'builder') + '/';
const ctx = { console, Math, JSON, Object, Array, String, Number, Set, Map }; ctx.window = ctx; ctx.globalThis = ctx; vm.createContext(ctx);
for (const f of ['defs.js', 'rustgen.js']) vm.runInContext(fs.readFileSync(B + f, 'utf8'), ctx, { filename: f });
const PX = ctx.PXB; let fail = 0, n = 0;
const ok = (c, m) => { n++; if (!c) { fail++; console.log('FAIL ' + m); } };
let rustc = null; try { execFileSync('rustc', ['--version'], { stdio: 'ignore' }); rustc = 'rustc'; } catch (e) { }
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pxrs-'));
const build = (file, args) => { try { execFileSync(rustc, ['--edition', '2021', '-D', 'warnings', ...args, file, '-o', file + '.out'], { stdio: 'pipe' }); return true; } catch (e) { console.log(String(e.stderr || e).slice(0, 800)); return false; } };
const px = PX.builtinPixels('slime').slice(); px[0] = '#123456';
const d = PX.rust.design({ name: 'Test "quoted" design', kind: 'enemy', px });
ok(/pub const PIXELS: \[\[u8; WIDTH\]; HEIGHT\]/.test(d), 'design has PIXELS');
ok(d.includes('[18, 52, 86, 255]'), 'design palette has custom colour');
if (rustc) { const f = path.join(dir, 'design.rs'); fs.writeFileSync(f, d); ok(build(f, ['--test']), 'design compiles'); try { execFileSync(f + '.out', { stdio: 'pipe' }); ok(true); } catch (e) { ok(false, 'design test runs'); } }
for (const k of Object.keys(PX.TEMPLATES)) {
  const P = PX.normalize(PX.TEMPLATES[k].build());
  P.sprites = { a: { name: 'Block', kind: 'block', px: PX.builtinPixels('brick'), v: 1 }, b: { name: 'block', kind: 'hero', px: PX.builtinPixels('player'), v: 1 } };
  if (P.entities[0]) P.entities[0].sprite = 'c:a';
  P.settings.tune = { ps: 1.25, stomp: false };
  const g = PX.rust.game(P);
  ok(g.includes(`pub const OBJECTS: [Object; ${P.entities.length}]`), k + ' object count');
  ok(g.includes(`pub const RULES: [Rule; ${P.rules.length}]`), k + ' rule count');
  ok(g.includes('player_speed: 1.25,') && g.includes('stomping: false,'), k + ' tuning');
  if (rustc) { const f = path.join(dir, 'game_' + k + '.rs'); fs.writeFileSync(f, g); ok(build(f, []), k + ' compiles'); }
}
fs.rmSync(dir, { recursive: true, force: true });
console.log(`rust: ${n - fail} of ${n} checks passed${rustc ? '' : ' (rustc not installed, compile step skipped)'}`);
process.exit(fail ? 1 : 0);
