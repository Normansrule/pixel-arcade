// Pixel Arcade service worker: installable app + offline play. Generated from sw.template.js by tools/make_pwa.py.
const VERSION = '50012e5ed9';
const CORE = ["./", "index.html", "manifest.webmanifest", "shell.css", "style.css", "docs/icons/apple-touch-icon.png", "docs/icons/favicon-64.png", "docs/icons/icon-1024.png", "docs/icons/icon-192.png", "docs/icons/icon-512.png", "docs/icons/maskable-512.png", "fonts/OFL-Anton.txt", "fonts/OFL-AtkinsonHyperlegibleNext.txt", "fonts/OFL-JetBrainsMono.txt", "fonts/anton-400.woff2", "fonts/atkinson-next-400.woff2", "fonts/atkinson-next-700.woff2", "fonts/atkinson-next-800.woff2", "fonts/fonts.css", "fonts/jetbrains-mono-400.woff2", "fonts/jetbrains-mono-700.woff2", "fonts/pa-pixel.woff2", "games/action.js", "games/action2.js", "games/action3.js", "games/advanced1.js", "games/advanced2.js", "games/arcade4.js", "games/arcade5.js", "games/board2.js", "games/cards.js", "games/classics1.js", "games/classics2.js", "games/classics3.js", "games/classics4.js", "games/finale.js", "games/frontier.js", "games/misc6.js", "games/more.js", "games/orchard.js", "games/party.js", "games/popular1.js", "games/popular2.js", "games/popular3.js", "games/popular4.js", "games/popular5.js", "games/powerup.js", "games/puzzle.js", "games/puzzle2.js", "games/puzzle3.js", "games/puzzle4.js", "games/puzzle5.js", "games/retro4.js", "games/retro5.js", "games/roadside.js", "games/rush.js", "games/saga.js", "games/seasons.js", "games/sim.js", "games/skyway.js", "games/solo.js", "games/space1.js", "games/sports1.js", "games/sports2.js", "games/sports3.js", "games/sports4.js", "games/sports5.js", "games/sports6.js", "games/stories.js", "games/tabletop.js", "games/threed.js", "games/threed2.js", "games/threed3.js", "games/threed4.js", "games/threed5.js", "games/townsfolk.js", "games/versus2.js", "games/versus3.js", "games/versus4.js", "games/versus5.js", "games/voyage.js", "js/arcade-scene.js", "js/armor3d.js", "js/body3d.js", "js/cabinet3d.js", "js/carts.js", "js/console.js", "js/face3d.js", "js/filmstrip.js", "js/fx.js", "js/fx3d.js", "js/gx.js", "js/head3d.js", "js/hubnav.js", "js/intro.js", "js/lobby.js", "js/motion.js", "js/net.js", "js/sfxbank.js", "js/spot.js", "js/tour.js", "js/trooper3d.js", "js/anim/loose.js", "js/chars3d/agents.js", "js/chars3d/armor.js", "js/chars3d/beasts.js", "js/chars3d/blockbeasts.js", "js/chars3d/blockers.js", "js/chars3d/body.js", "js/chars3d/brawlers.js", "js/chars3d/champs.js", "js/chars3d/gear.js", "js/chars3d/gpdrivers.js", "js/chars3d/guns.js", "js/chars3d/kit.js", "js/chars3d/lantern.js", "js/chars3d/limbs.js", "js/chars3d/mechs.js", "js/chars3d/nova.js", "js/chars3d/operators.js", "js/chars3d/pals.js", "js/chars3d/pets.js", "js/chars3d/planes.js", "js/chars3d/quest.js", "js/chars3d/racers.js", "js/chars3d/raiders.js", "js/chars3d/royale.js", "js/chars3d/rts.js", "js/chars3d/runners.js", "js/chars3d/sea.js", "js/chars3d/ships.js", "js/chars3d/siegers.js", "js/chars3d/space.js", "js/chars3d/stalker.js", "js/chars3d/summit.js", "js/chars3d/surfers.js", "js/chars3d/troop.js", "js/chars3d/undead.js", "js/chars3d/vanguard.js", "js/chars3d/wardens.js", "js/chars3d/west.js", "js/engine/00-core.js", "js/engine/01-draw.js", "js/engine/02-pseudo3d.js", "js/engine/03-person.js", "js/engine/04-audio.js", "js/engine/05-fx.js", "js/engine/06-input.js", "js/engine/07-session.js", "js/engine/08-scores.js", "js/engine/09-clock.js", "js/engine/10-cards.js", "js/engine/11-loop.js", "js/engine/12-hub.js", "js/engine/13-filter.js", "js/kit3d/audio.js", "js/kit3d/duel.js", "js/kit3d/input.js", "js/kit3d/paint.js", "js/kit3d/place.js", "js/kit3d/rbox.js", "js/kit3d/reflect.js", "js/kit3d/score.js", "js/kit3d/supplies.js", "js/kit3d/ui.js", "js/kit3d/untile.js", "js/online/config.js", "js/online/link.js", "js/online/safe.js", "js/online/tourney.js", "sfx/LICENSE.txt", "sfx/back_001.mp3", "sfx/blaster.mp3", "sfx/blaster_repeater.mp3", "sfx/break.mp3", "sfx/click_001.mp3", "sfx/coin.mp3", "sfx/confirmation_001.mp3", "sfx/confirmation_002.mp3", "sfx/confirmation_003.mp3", "sfx/confirmation_004.mp3", "sfx/drop_001.mp3", "sfx/enemy_destroy.mp3", "sfx/enemy_hurt.mp3", "sfx/engine.mp3", "sfx/error_003.mp3", "sfx/error_005.mp3", "sfx/error_006.mp3", "sfx/explosion_crunch_000.mp3", "sfx/explosion_crunch_001.mp3", "sfx/explosion_crunch_002.mp3", "sfx/explosion_crunch_003.mp3", "sfx/footstep_concrete_000.mp3", "sfx/footstep_concrete_001.mp3", "sfx/footstep_concrete_002.mp3", "sfx/footstep_concrete_003.mp3", "sfx/footstep_grass_000.mp3", "sfx/footstep_grass_001.mp3", "sfx/footstep_grass_002.mp3", "sfx/footstep_grass_003.mp3", "sfx/force_field_000.mp3", "sfx/glass_002.mp3", "sfx/impact.mp3", "sfx/impact_generic_light_000.mp3", "sfx/impact_generic_light_001.mp3", "sfx/impact_glass_medium_000.mp3", "sfx/impact_metal_heavy_000.mp3", "sfx/impact_metal_heavy_001.mp3", "sfx/impact_metal_heavy_002.mp3", "sfx/impact_metal_light_000.mp3", "sfx/impact_plate_light_000.mp3", "sfx/impact_punch_medium_000.mp3", "sfx/impact_punch_medium_001.mp3", "sfx/impact_punch_medium_002.mp3", "sfx/impact_soft_heavy_000.mp3", "sfx/impact_soft_heavy_001.mp3", "sfx/impact_wood_heavy_000.mp3", "sfx/jump.mp3", "sfx/jump_a.mp3", "sfx/jump_b.mp3", "sfx/jump_c.mp3", "sfx/land.mp3", "sfx/laser_retro_000.mp3", "sfx/laser_retro_001.mp3", "sfx/laser_small_000.mp3", "sfx/laser_small_001.mp3", "sfx/laser_small_002.mp3", "sfx/low_frequency_explosion_000.mp3", "sfx/maximize_001.mp3", "sfx/maximize_002.mp3", "sfx/maximize_003.mp3", "sfx/maximize_004.mp3", "sfx/placement-a.mp3", "sfx/placement-b.mp3", "sfx/pluck_001.mp3", "sfx/select_001.mp3", "sfx/select_002.mp3", "sfx/select_003.mp3", "sfx/skid.mp3", "sfx/switch_002.mp3", "sfx/thruster_fire_000.mp3", "sfx/tick_001.mp3", "sfx/tick_002.mp3", "sfx/tile-match.mp3", "sfx/tile-swap.mp3", "sfx/toggle_001.mp3", "sfx/weapon_change.mp3"];
const SHELL = 'pa-shell-' + VERSION, RUNTIME = 'pa-runtime';
self.addEventListener('install', e => {
  e.waitUntil(caches.open(SHELL).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('pa-shell-') && k !== SHELL).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// same-origin GETs: answer from cache straight away, refresh in the background (stale-while-revalidate)
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith((async () => {
    // exact match first; then the same file without its ?v= cache-buster; a folder URL (kart/) is the cached kart/index.html
    const hit = await caches.match(r) || await caches.match(r, { ignoreSearch: true })
      || (u.pathname.endsWith('/') ? await caches.match(u.pathname + 'index.html', { ignoreSearch: true }) : undefined);
    const net = fetch(r).then(async res => {
      if (res.ok && res.type === 'basic') { const c = await caches.open(hit && (await caches.open(SHELL).then(s => s.match(r))) ? SHELL : RUNTIME); c.put(r, res.clone()); }
      return res;
    }).catch(async () => hit || (r.mode === 'navigate' ? (await caches.match('./')) || (await caches.match('index.html', { ignoreSearch: true })) : Response.error()));
    return hit || net;
  })());
});
// "Save every game offline": the page sends {type:'cache-all', files:[...]} and gets progress messages back
self.addEventListener('message', e => {
  if (!e.data || e.data.type !== 'cache-all') return;
  const files = e.data.files || [], src = e.source;
  e.waitUntil((async () => {
    const c = await caches.open(RUNTIME); let done = 0, failed = 0;
    for (let i = 0; i < files.length; i += 8) {
      await Promise.all(files.slice(i, i + 8).map(async f => {
        try { if (!(await caches.match(f))) { const res = await fetch(f); if (res.ok) await c.put(f, res); else failed++; } } catch (_) { failed++; }
        done++;
      }));
      src && src.postMessage({ type: 'cache-progress', done, total: files.length, failed });
    }
    src && src.postMessage({ type: 'cache-done', done, total: files.length, failed });
  })());
});
