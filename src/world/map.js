// Map picker + glue for main.js. Two maps:
//   'city'  (default) = lobby room (spawn) + portal → city rooftop; a portal on that roof leads back.
//   'arena' = the old movement test street (link ?map=arena), exactly as before.
// main.js only needs: boxes (collision), spawn, respawnPoint(pos), update(dt, pos) → teleport target.

import { CONFIG } from '../config.js';
import { arenaBoxes } from './arenaLayout.js';
import { buildArena } from './arena.js';
import { generateCity, onIsland } from './cityGen.js';
import { lobbyLayout, inPortal } from './lobbyLayout.js';
import { buildCityView } from './cityMapView.js';
import { buildLobbyView } from './lobbyView.js';
import { createPortal } from '../render/portal.js';
import { applySunnyDay } from '../render/daySky.js';

export function pickMapName(search = (typeof location !== 'undefined' ? location.search : '')) {
  const m = /[?&]map=(city|arena)(?![\w-])/.exec(search || '');
  return m ? m[1] : CONFIG.city.defaultMap;
}

export function createMap(scene, name = pickMapName()) {
  if (name === 'arena') {
    const boxes = arenaBoxes();
    buildArena(scene, boxes);
    return { name, boxes, spawn: CONFIG.spawn, respawnPoint: () => CONFIG.spawn, update: () => null };
  }

  const cfg = CONFIG.city;
  const city = generateCity(cfg);
  const lobby = lobbyLayout(cfg.lobby);
  const cityView = buildCityView(scene, city, cfg);
  const lobbyView = buildLobbyView(scene, lobby, city, { ...cfg.lobby, root: CONFIG });
  const roofPortal = createPortal(cityView.group, city.portal, 'LOBBY', [0xffb347, 0xff4f7a]);
  applySunnyDay(scene, cfg);

  const inLobby = (p) => p.z > lobby.bounds.z0 - 60;
  let t = 0;
  return {
    name, city, lobby,
    /** main.js hands the lobby what its settings buttons need: { toggleHud(), pulse(handIndex, strength, ms) }. */
    setHooks: (h) => lobbyView.setHooks(h),
    boxes: [...city.boxes, ...lobby.boxes],
    spawn: lobby.spawn,
    respawnPoint: (p) => (inLobby(p) ? lobby.spawn : city.spawn),
    /** Per frame: show only the area you are in, animate portals. Returns a teleport target or null. */
    update(dt, p, hands) {
      t += dt;
      const lob = inLobby(p);
      lobbyView.group.visible = lob;
      cityView.group.visible = !lob;
      if (!lob) cityView.update(p);
      lobbyView.update(t, lob ? p : null, lob ? hands : null); roofPortal.update(t);
      if (lob && inPortal(p, lobby.portal)) return city.spawn;
      if (!lob && inPortal(p, city.portal)) return lobby.spawn;
      if (!lob && p.y < 3 && !onIsland(city.shape, p.x, p.z, 60) && !city.islets.some((it) => Math.hypot(p.x - it.x, p.z - it.z) < it.r + 30)) return city.spawn;   // swam out to sea
      return null;
    },
  };
}
