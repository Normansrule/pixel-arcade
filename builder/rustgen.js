/* Pixel Arcade Builder — "Show in code": turns a pixel design, or a whole game, into readable Rust.
   Pure functions (no DOM) so they can be tested headless. Exposed as PXB.rust. */
(function () {
'use strict';
const PX = (typeof window !== 'undefined' ? (window.PXB = window.PXB || {}) : (globalThis.PXB = globalThis.PXB || {}));

const KINDS = PX.DESIGN_KINDS = {
  block: { name: 'Block', base: 'stone', tip: 'Solid tile for floors and walls' },
  ledge: { name: 'Ledge', base: 'ledge', tip: 'Jump up through it, land on top' },
  hero: { name: 'Hero', base: 'player', tip: 'Replaces the player character' },
  enemy: { name: 'Walker enemy', base: 'enemy_patrol', tip: 'Walks back and forth; stomp it' },
  flyer: { name: 'Flying enemy', base: 'enemy_chase', tip: 'Floats after the player' },
  item: { name: 'Pickup', base: 'coin', tip: 'Collect it for points' },
  hazard: { name: 'Hazard', base: 'spikes', tip: 'Hurts the player on touch' },
  decor: { name: 'Decoration', base: 'rock', tip: 'Background art with no collision' }
};

const hex2 = n => n.toString(16).padStart(2, '0');
const rgba = h => { const n = parseInt(String(h).slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const ident = (s, fb) => { let o = String(s || '').normalize('NFKD').replace(/[^\w]+/g, '_').replace(/^_+|_+$/g, ''); if (!o) o = fb; if (/^\d/.test(o)) o = '_' + o; return o; };
const SNAKE = s => ident(s, 'design').replace(/([a-z\d])([A-Z])/g, '$1_$2').toLowerCase();
const UPPER = s => SNAKE(s).toUpperCase();
const rstr = s => '"' + String(s == null ? '' : s).replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n') + '"';
const f32 = v => { const n = +v || 0; const s = String(Math.round(n * 1000) / 1000); return /[.e]/.test(s) ? s : s + '.0'; };
const SYM = '.123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';

/* palette + index grid for one 16x16 design */
function indexed(px) {
  const pal = []; const idx = new Array(256).fill(0);
  for (let i = 0; i < 256; i++) { const c = (px[i] || '').toLowerCase(); if (!c) continue; let k = pal.indexOf(c); if (k < 0) { pal.push(c); k = pal.length - 1; } idx[i] = k + 1; }
  return { pal, idx };
}

/* Rust module for one design */
function design(sp, opts = {}) {
  const name = sp.name || 'Design', kind = sp.kind || 'block', K = KINDS[kind] || KINDS.block;
  const { pal, idx } = indexed(sp.px || []);
  const L = [];
  const top = opts.inner ? '' : '//! ';
  if (!opts.inner) {
    L.push(`//! "${name}": a 16x16 ${K.name.toLowerCase()} drawn in the Pixel Arcade Builder.`);
    L.push('//! Plain Rust with no crates. Drop this file in any project and call `draw` with an RGBA frame buffer.');
    L.push('');
  }
  L.push(`/// What this design is used as in the game: ${K.tip.toLowerCase()}.`);
  L.push(`pub const KIND: &str = ${rstr(kind)};`);
  L.push('pub const WIDTH: usize = 16;');
  L.push('pub const HEIGHT: usize = 16;');
  L.push('');
  L.push('/// Colours as [red, green, blue, alpha]. Index 0 is always see-through.');
  L.push(`pub const PALETTE: [[u8; 4]; ${pal.length + 1}] = [`);
  L.push('    [0, 0, 0, 0], // 0 transparent');
  pal.forEach((c, i) => { const [r, g, b] = rgba(c); L.push(`    [${r}, ${g}, ${b}, 255], // ${i + 1} ${c}`); });
  L.push('];');
  L.push('');
  L.push('/// One palette index per pixel, top row first.');
  L.push('#[rustfmt::skip]');
  L.push('pub const PIXELS: [[u8; WIDTH]; HEIGHT] = [');
  const w = pal.length + 1 > 10 ? 2 : 1;
  for (let y = 0; y < 16; y++) { const r = []; for (let x = 0; x < 16; x++) r.push(String(idx[y * 16 + x]).padStart(w, ' ')); L.push('    [' + r.join(', ') + '],' + '  // ' + Array.from({ length: 16 }, (_, x) => SYM[idx[y * 16 + x]] || '#').join('')); }
  L.push('];');
  L.push('');
  L.push('/// Paints the design into an RGBA frame (4 bytes per pixel) at (x, y), each pixel blown up to a `scale` x `scale` square.');
  L.push('/// Pixels that would land outside the frame are skipped, so it is safe to draw near the edges.');
  L.push('pub fn draw(frame: &mut [u8], frame_width: usize, x: i32, y: i32, scale: usize) {');
  L.push('    let frame_height = frame.len() / 4 / frame_width.max(1);');
  L.push('    for (row, line) in PIXELS.iter().enumerate() {');
  L.push('        for (col, &index) in line.iter().enumerate() {');
  L.push('            if index == 0 {');
  L.push('                continue;');
  L.push('            }');
  L.push('            let colour = PALETTE[index as usize];');
  L.push('            for dy in 0..scale {');
  L.push('                for dx in 0..scale {');
  L.push('                    let px = x + (col * scale + dx) as i32;');
  L.push('                    let py = y + (row * scale + dy) as i32;');
  L.push('                    if px < 0 || py < 0 || px as usize >= frame_width || py as usize >= frame_height {');
  L.push('                        continue;');
  L.push('                    }');
  L.push('                    let i = (py as usize * frame_width + px as usize) * 4;');
  L.push('                    frame[i..i + 4].copy_from_slice(&colour);');
  L.push('                }');
  L.push('            }');
  L.push('        }');
  L.push('    }');
  L.push('}');
  if (!opts.inner) {
    L.push('');
    L.push('#[cfg(test)]');
    L.push('mod tests {');
    L.push('    use super::*;');
    L.push('');
    L.push('    #[test]');
    L.push('    fn draws_inside_a_small_frame() {');
    L.push('        let mut frame = vec![0u8; 32 * 32 * 4];');
    L.push('        draw(&mut frame, 32, 0, 0, 2);');
    L.push(`        let painted = frame.chunks(4).filter(|p| p[3] == 255).count();`);
    L.push(`        assert_eq!(painted, ${idx.filter(Boolean).length * 4});`);
    L.push('    }');
    L.push('}');
  }
  return L.join('\n') + '\n';
}

/* Rust for a whole 2D project: settings, rules, custom designs and every object */
const EVENTS = { start: 'Start', touch: 'Touch', every: 'Every', key: 'Key', timeup: 'TimeUp', compare: 'Compare', destroyed: 'Destroyed', fall: 'Fall', collect: 'Collect' };
function game(P) {
  const S = P.settings || {}, tu = Object.assign({}, PX.TUNE_DEF || {}, S.tune || {});
  const L = [];
  L.push(`//! "${S.title || 'Untitled'}": the whole game as Rust data, exported from the Pixel Arcade Builder.`);
  L.push('//! Everything you set up in the editor is here: settings, game rules, your pixel designs and every object in the level.');
  L.push('//! Plain Rust with no crates. Feed it to your own engine, or just read how your game is put together.');
  L.push('');
  L.push('#![allow(dead_code)]');
  L.push('');
  L.push('/// How the player wins. Every game also has a time limit.');
  L.push('#[derive(Debug, Clone, Copy, PartialEq)]');
  L.push('pub enum Win {');
  L.push('    ReachGoal,');
  L.push('    CollectEverything,');
  L.push('    ReachScore(u32),');
  L.push('    SurviveTimer,');
  L.push('}');
  L.push('');
  L.push('pub struct Settings {');
  L.push('    pub title: &\'static str,');
  L.push('    pub description: &\'static str,');
  L.push('    pub category: &\'static str,');
  L.push('    pub win: Win,');
  L.push('    pub lives: u32,');
  L.push('    pub time_limit_secs: u32,');
  L.push('    pub gravity: f32,');
  L.push('    pub level_tiles: (u32, u32),');
  L.push('    pub camera_tiles: u32,');
  L.push('    pub background: &\'static str,');
  L.push('    pub music: (&\'static str, u32),');
  L.push('}');
  L.push('');
  L.push('/// Game-wide rules from Settings, Rules & setup. Speeds and damage are multipliers.');
  L.push('pub struct Tuning {');
  L.push('    pub player_speed: f32,');
  L.push('    pub jump_power: f32,');
  L.push('    pub enemy_speed: f32,');
  L.push('    pub damage_taken: f32,');
  L.push('    pub safety_after_hit: f32,');
  L.push('    pub points: f32,');
  L.push('    pub start_shield_secs: u32,');
  L.push('    pub extra_life_every: u32,');
  L.push('    pub time_per_pickup_secs: u32,');
  L.push('    pub stomping: bool,');
  L.push('}');
  L.push('');
  const win = S.win === 'collect' ? 'Win::CollectEverything' : S.win === 'score' ? `Win::ReachScore(${S.winScore | 0})` : S.win === 'survive' ? 'Win::SurviveTimer' : 'Win::ReachGoal';
  L.push('pub const SETTINGS: Settings = Settings {');
  L.push(`    title: ${rstr(S.title)},`);
  L.push(`    description: ${rstr(S.desc)},`);
  L.push(`    category: ${rstr(S.category)},`);
  L.push(`    win: ${win},`);
  L.push(`    lives: ${Math.max(1, S.lives | 0)},`);
  L.push(`    time_limit_secs: ${Math.max(10, S.timeLimit | 0)},`);
  L.push(`    gravity: ${f32(S.gravity)},`);
  L.push(`    level_tiles: (${S.levelW | 0}, ${S.levelH | 0}),`);
  L.push(`    camera_tiles: ${S.viewH | 0},`);
  L.push(`    background: ${rstr(S.sky)},`);
  L.push(`    music: (${rstr(S.music && S.music.mood)}, ${(S.music && S.music.tempo) | 0}),`);
  L.push('};');
  L.push('');
  L.push('pub const TUNING: Tuning = Tuning {');
  L.push(`    player_speed: ${f32(tu.ps)},`);
  L.push(`    jump_power: ${f32(tu.jump)},`);
  L.push(`    enemy_speed: ${f32(tu.es)},`);
  L.push(`    damage_taken: ${f32(tu.dmg)},`);
  L.push(`    safety_after_hit: ${f32(tu.inv)},`);
  L.push(`    points: ${f32(tu.pts)},`);
  L.push(`    start_shield_secs: ${tu.shield | 0},`);
  L.push(`    extra_life_every: ${tu.lifeEvery | 0},`);
  L.push(`    time_per_pickup_secs: ${tu.timeBonus | 0},`);
  L.push(`    stomping: ${tu.stomp !== false},`);
  L.push('};');
  L.push('');
  // rules
  L.push('/// "When ... do ..." rules from the Rules tab.');
  L.push('pub struct Rule {');
  L.push('    pub when: &\'static str,');
  L.push('    pub then: &\'static [&\'static str],');
  L.push('    pub enabled: bool,');
  L.push('}');
  L.push('');
  const rules = (P.rules || []);
  L.push(`pub const RULES: [Rule; ${rules.length}] = [`);
  for (const r of rules) {
    const ev = r.ev || {}; const when = (EVENTS[ev.type] || ev.type || 'event') + Object.entries(ev).filter(([k]) => k !== 'type').map(([k, v]) => ` ${k}=${v}`).join('');
    const acts = (r.acts || []).map(a => rstr(a.type + Object.entries(a).filter(([k]) => k !== 'type').map(([k, v]) => ` ${k}=${v}`).join('')));
    L.push(`    Rule { when: ${rstr(when)}, then: &[${acts.join(', ')}], enabled: ${!r.off} },`);
  }
  L.push('];');
  L.push('');
  // designs
  const sps = Object.entries(P.sprites || {});
  const modName = {};
  if (sps.length) {
    L.push('/// Your pixel designs, one module each.');
    const used = new Set();
    for (const [id, sp] of sps) {
      let m = SNAKE(sp.name || id); while (used.has(m)) m += '_' + id; used.add(m); modName[id] = m;
      L.push(`pub mod ${m} {`);
      design(sp, { inner: true }).trimEnd().split('\n').forEach(l => L.push(l ? '    ' + l : ''));
      L.push('}');
      L.push('');
    }
  }
  // objects
  L.push('/// Every object in the level. x and y are pixels from the top-left (1 tile = 32 px).');
  L.push('pub struct Object {');
  L.push('    pub kind: &\'static str,');
  L.push('    pub name: &\'static str,');
  L.push('    pub x: f32,');
  L.push('    pub y: f32,');
  L.push('    pub w: f32,');
  L.push('    pub h: f32,');
  L.push('    /// Built-in sprite name, or "design::<module>" for one of your designs.');
  L.push('    pub sprite: &\'static str,');
  L.push('}');
  L.push('');
  const es = (P.entities || []);
  L.push(`pub const OBJECTS: [Object; ${es.length}] = [`);
  for (const e of es) {
    const A = (PX.ASSETS && PX.ASSETS[e.type]) || {};
    const sk = e.sprite && e.sprite.startsWith('c:') ? 'design::' + (modName[e.sprite.slice(2)] || e.sprite.slice(2)) : (e.sprite || A.sprite || '');
    L.push(`    Object { kind: ${rstr(e.type)}, name: ${rstr(e.name || A.name || e.type)}, x: ${f32(e.x)}, y: ${f32(e.y)}, w: ${f32(e.w)}, h: ${f32(e.h)}, sprite: ${rstr(sk)} },`);
  }
  L.push('];');
  L.push('');
  L.push('fn main() {');
  L.push('    println!("{} ({}): {} objects, {} rules", SETTINGS.title, SETTINGS.category, OBJECTS.len(), RULES.len());');
  L.push('}');
  return L.join('\n') + '\n';
}

/* tiny Rust syntax highlighter: returns safe HTML */
const KW = /^(pub|const|fn|let|mut|for|in|if|else|continue|struct|enum|mod|use|super|as|static|impl|match|return|true|false|self|Self)$/;
const TY = /^(u8|u16|u32|u64|i32|i64|f32|f64|usize|isize|str|bool|Vec|Option|String)$/;
function highlight(src) {
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  let out = '';
  const re = /(\/\/[^\n]*)|("(?:\\.|[^"\\])*")|(#!?\[[^\]\n]*\])|(\b\d+(?:\.\d+)?\b)|([A-Za-z_]\w*)|([\s\S])/g;
  let m;
  while ((m = re.exec(src))) {
    if (m[1]) out += '<i class="rc">' + esc(m[1]) + '</i>';
    else if (m[2]) out += '<i class="rs">' + esc(m[2]) + '</i>';
    else if (m[3]) out += '<i class="ra">' + esc(m[3]) + '</i>';
    else if (m[4]) out += '<i class="rn">' + m[4] + '</i>';
    else if (m[5]) out += KW.test(m[5]) ? '<i class="rk">' + m[5] + '</i>' : TY.test(m[5]) ? '<i class="rt">' + m[5] + '</i>' : /^[A-Z][A-Z0-9_]+$/.test(m[5]) ? '<i class="rC">' + m[5] + '</i>' : /^[A-Z]/.test(m[5]) ? '<i class="rt">' + m[5] + '</i>' : m[5];
    else out += esc(m[6]);
  }
  return out;
}

PX.rust = { design, game, highlight, indexed, ident: SNAKE, UPPER, KINDS };
})();
