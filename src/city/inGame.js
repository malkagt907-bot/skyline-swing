// The real game in the big city (config.js bigMap, or ?map=big; with ?map=test main.js never loads this file). &at=Park meadow starts at a place of
// places.js, &hour=14 stops the clock there. It gives main.js the solid world (gameGrid.js), draws the city around you, moves you through the
// portals and brings you back when you fell out of the world. Your movement itself (src/physics) is not touched and knows nothing about it.
import { makePace } from './pace.js';
import { turns } from '../turns.js';
import * as THREE from 'three';
import { CityWorld, Mute, SHADE } from './world.js';
import { plan } from './modules.js';
import { startPaint, buildCityView } from './view.js';
import { fillCity } from './ready.js';
import { marked, SIZES } from '../marks.js';
import { inTurn } from '../turns.js';
import { markedWorker } from '../markedWorker.js';
import { loadBaked } from './bake.js';
import { groundY } from './ground.js';
import { WALK, HOME } from './places.js';
import { createGameGrid } from './gameGrid.js';
import { makeTeleporter, lost, inLobby } from './lobby/teleport.js';
import { waterTop } from './waters.js';
import { createCrowdPool } from './crowdPool.js';
import { LOBBY, POOLS } from './lobby/plan.js';
import { makeRide } from './lobby/ride.js';
import { shopHands } from './lobby/shopHands.js';
import { createWear } from '../render/playerWear.js';
import { MIRROR_LAYER } from '../render/playerModel.js';
import { makeSoundscape } from './soundscape.js';
import { createCitySounds } from '../citySounds.js';
import { makeMaterialAt } from './materials.js';
import { citySkin, behind, solidAs } from './touch.js';
import { CONFIG } from '../config.js';
import { featureOn } from '../physics/features.js';

/** What carries you: the ground, and (until there is swimming) the water of the lakes, the sea and the fountains. */
const floor = (x, z) => { const y = groundY(x, z), t = waterTop(x, y + 1, z); return t !== null && t > y ? t : y; }, ground = floor;
const REACH = 70, ONMAP = ['Fountain square', 'Train station', 'Building site', 'Beach', 'Harbour', 'Park meadow', 'South towers', 'Shopping street'];   // m: cars and trains nearer than this are solid; names on the map page
/** A picture over the page (and over the VR button) until the city is there. */
function curtain() {
  const d = document.createElement('div'); d.style.cssText = 'position:fixed;inset:0;z-index:99;display:grid;place-items:center;background:#8fc9ea;color:#17324a;font:600 22px system-ui,sans-serif'; document.body.append(d);
  const times = []; return { times, say: (t) => { times.push([t, Math.round(performance.now())]); d.textContent = t; return new Promise((r) => setTimeout(r, 0)); }, off: () => d.remove() };
}

/** The finished city, unpacked beside the main program. first = its parts (null: it did not come, then the city is built here), ask(cell) = its small details, came = who gets them. */
function readyCity() {
  const R = { came: null, first: null, ask: null }, asked = new Map(), files = new Map(), at = (f) => marked(new URL('../../assets/city/' + f, import.meta.url)); let n = 0, w;
  R.first = new Promise((done) => {
    const no = (e) => { console.warn('the finished city did not come: ' + (e && e.message || e)); done(null); };
    markedWorker(new URL('./readyWorker.js', import.meta.url)).then((q) => { w = q; w.onerror = no; w.onmessage = ({ data: q }) => { if (q.part) return R.part?.(q.part); if (q.city) return done(q.city); if (q.file) { if (q.error) console.warn(q.file + ': ' + q.error); files.get(q.file)?.(!q.error); return; } if (q.cell === undefined) { if (q.error) no(q.error); return; } const c = asked.get(q.cell); asked.delete(q.cell); if (q.error) console.warn('details: ' + q.error); R.came?.(c, q.b, q.d); };
    w.postMessage({ city: at('city.bin'), area: SHADE }); }).catch(no);
  });
  R.ask = (c) => { asked.set(++n, c); w.postMessage({ cell: n, away: c.away, layer: c.layer }); };
  /** Downloads the trims or the details when it is their turn; have() = they are here. */
  R.later = (file, name, have) => inTurn(name, () => new Promise((r) => { files.set(file, (ok) => { r(); if (ok) have(); }); w.postMessage({ file, url: at(file + '.bin') }); })); return R;
}

export async function buildBigCity(scene, renderer, camera, Q = new URLSearchParams(location.search)) {
  const page = curtain(), t0 = performance.now(), city = new CityWorld(), ready = featureOn(CONFIG, 'readyCity') && Q.get('build') !== '1' ? readyCity() : null, paint = startPaint(+Q.get('tex') || 512); await page.say(ready ? 'Loading the city …' : 'Building the city …'); const all = (SIZES['city.bin'] / 1e6).toFixed(1); if (ready) ready.part = (n) => page.say(n < 0 ? 'Unpacking the city …' : `Downloading the city: ${(n / 1e6).toFixed(1)} of ${all} MB (only the first time)`); else await loadBaked(); let steps = plan(), store = null;
  if (ready) { const k = steps.findIndex((s) => s[0].endsWith(':build')); for (const s of steps.slice(0, k)) city.run([s]); store = await ready.first; ready.part = null; if (!store) await loadBaked(); steps = store ? fillCity(city, store, steps.slice(k), Mute) : steps.slice(k); }
  for (let i = 0, seen = 0; i < steps.length; i++) { if (performance.now() - seen > 250) { await page.say(`${store ? 'Loading' : 'Building'} the city … ${Math.round(40 + i / steps.length * 40)} %`); seen = performance.now(); } city.run([steps[i]]); }
  if (city.data.lobby) { city.data.lobby.lazy = true; city.data.lobby.hint = 'Trigger'; } await page.say('Almost there … 80 %'); const look = { paint: await Promise.race([paint, new Promise((r) => setTimeout(r, 15000, null))]), askCell: store ? ready.ask : null, texSize: +Q.get('tex') || 512, aniso: 4, nearScale: +Q.get('near') || 1, hour: Q.get('hour') ? +Q.get('hour') : undefined }, view = buildCityView(scene, city, look), pace = makePace(look.nearScale); view.renderer = renderer; if (store) ready.came = (c, b, d) => { view.nearBy.come(c, b, d); }; if (store) { ready.later('mid', 'trims', () => view.nearBy.have('mid')); ready.later('near', 'details', () => view.nearBy.have('near')); } look.paint = null;
  page.times.push(['view made', Math.round(performance.now())]); if (city.errors) console.error(city.errors.join('\n'));
  scene.background = new THREE.Color(0xbfe3f2); camera.near = 0.08; camera.far = 12000; camera.updateProjectionMatrix();   // you see the whole island; 8 cm: your own hands stay whole
  const { traffic: T, npcs: N } = city.data, g = createGameGrid([...city.boxes, ...POOLS.map((p) => ({ min: { x: p.x0, y: LOBBY.y + p.y - 1, z: p.z0 }, max: { x: p.x1, y: LOBBY.y + p.y, z: p.z1 }, tag: 'water' }))], floor, { wet: (x, z) => floor(x, z) > groundY(x, z) + 0.01 }), portals = makeTeleporter(city.data.teleports || []), P = { x: 0, y: 0, z: 0 }, eye = new THREE.Vector3();
  const from = (WALK.find((w) => w[0].toLowerCase() === (Q.get('at') || '').toLowerCase()) || HOME)[1], spawn = { x: from[0], y: from[1] + 0.02, z: from[2] };
  // light for what does not wear the city's own paint: your monkey, the weapons
  const sky = new THREE.HemisphereLight(0xffffff, 0x8a8070, 1), sun = new THREE.DirectionalLight(0xffffff, 1.6); scene.add(sky, sun, sun.target); const U = view.material.uniforms;
  const white = new THREE.Mesh(new THREE.SphereGeometry(0.4, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.BackSide, transparent: true, depthTest: false, depthWrite: false })); white.renderOrder = 999; white.visible = false; white.frustumCulled = false; scene.add(white); let bright = 0, time = 0, glow = 0; const ray = new THREE.Vector3();
  const pool = N && Q.get('real') !== 'off' ? createCrowdPool(N, view, (x, z, y) => { const t = waterTop(x, y + 0.3, z); return t !== null && t > y + 0.3; }) : null;   // &real=off: the crowd stays only pictures (to compare)
  const solid = [], near = (b) => b.min.x < P.x + REACH && b.max.x > P.x - REACH && b.min.z < P.z + REACH && b.max.z > P.z - REACH;
  const big = {
    times: page.times, face: Math.atan2(from[0] - from[3], from[2] - from[5]), city, view, spawn, ground, grid: g.grid, webs: g.webs, world: { grid: g.grid, groundY: g.floorAt(spawn.x, spawn.y, spawn.z), uneven: true, pool }, lost, buildMs: 0,
    houses: city.boxes.filter((b) => b.min.y > -50 && b.max.y - b.min.y > 8 && b.max.x - b.min.x > 9 && b.max.z - b.min.z > 9 && b.max.x - b.min.x < 200),   // for the map page
    places: [{ name: 'Start', x: spawn.x, z: spawn.z, start: true, big: true }, ...WALK.filter((w) => ONMAP.includes(w[0])).map((w) => ({ name: w[0], x: w[1][0], z: w[1][2], big: true }))],
    /** Before the movement of every picture. p = your body (feet), v = its speed. */
    before(dt, p) {
      P.x = p.x; P.y = p.y; P.z = p.z; g.tend(p.x, p.z, 1, p.y > 22 ? 2 : 6); big.world.groundY = g.floorAt(p.x, p.y, p.z);
      const low = inLobby(p.y); solid.length = 0; if (!low) { if (T) T.near(P.x, P.z, REACH, solid); for (const m of city.data.moving || []) for (const b of m()) if (near(b)) solid.push(b); } g.move(solid); if (T) T.setPlayer(P); if (N) N.setPlayer(P);
    },
    /** Slides and trampolines of the lobby (lobby/ride.js), before and after the physics of a picture. */
    ride: featureOn(CONFIG, 'lobbyPlay') && city.data.lobby ? makeRide(city.data.lobby.grabs, LOBBY.y) : null,
    /** After it: { x, y, z } = go there now (a portal, or you fell out of the world), else null. head = your head against your body: the portal takes the middle of you. */
    after(dt, p, head) {
      let to = null; if (lost(p.y)) to = spawn; else { const t = portals.step(dt, p.x + head.x, p.y, p.z + head.z); if (t) to = { x: t.to[0], y: t.to[1] + 0.02, z: t.to[2] }; } if (!to) return null;
      big.byPortal = !lost(p.y); Object.assign(spawn, to); portals.arrived(); bright = 1; return spawn;
    },
    /** Your monkey: wears what you bought, and is the one in the mirror of the mall. */
    dress(player, busy) {
      const D = city.data.lobby; if (!player || !player.ready || !D) return; D.player = player; D.makeWear ||= (kit, ware) => createWear(player, kit, ware, MIRROR_LAYER);
      if (D.wear) { D.wear.dress(D.closet.look(), P.y < LOBBY.below && !busy); if (D.wear.near) D.wear.show(true); }
    },
    /** Your hands press the buttons of the mall (lobby/shopHands.js). */
    shop: (say) => (city.data.lobby?.closet ? shopHands(city.data.lobby, say) : null),
    /** For tests: water close to a place. */
    waterNear(x, z) { for (let r = 3; r < 40; r += 1) for (let a = 0; a < 6.28; a += 0.3) { const p = { x: x + Math.sin(a) * r, z: z + Math.cos(a) * r }, y = groundY(p.x, p.z), t = waterTop(p.x, y + 0.3, p.z); if (t !== null && t > y + 0.6) return p; } return null; },
    /** You were brought somewhere (respawn): portals wait a moment. */
    arrived: () => portals.arrived(),
    draw(dt, camera) {
      if (renderer.xr.isPresenting) { const now = performance.now(); look.nearScale = pace.step((now - (big.seen || now)) / 1000, !!turns.busy || turns.waiting.length > 0); big.seen = now; big.detail = look.nearScale; big.sharp = pace.sharp; }
      time += dt; view.update(time, dt, camera); camera.getWorldPosition(eye); bright = Math.max(0, bright - dt / 0.7); white.visible = bright > 0; white.material.opacity = bright; white.position.copy(eye);
      const n = U.night.value, low = inLobby(eye.y); if (low) city.data.lobby?.wake?.(); if (low) { glow += ((city.data.lobby?.mirrorOn ? 1 : 0) - glow) * Math.min(1, dt * 3); ray.set(0.46 - 1.2 * glow, 0.74, 0.58 - 0.3 * glow).normalize(); }      // the lobby has its own sun; at the mirror the light comes from the glass, on your face (v111: you saw your dark side)
      sun.position.copy(eye).addScaledVector(low ? ray : U.sunDir.value, 50); sun.target.position.copy(eye); sun.intensity = low ? 2.2 : 2.2 * (1 - n) + 0.35; sky.intensity = low ? 2.5 : 1.5 * (1 - n) + 0.6; sky.groundColor.setHex(low ? 0xc9b9a2 : 0x8a8070);
      for (const [lamp, c, k] of [[sun, U.sunCol.value, 0.8], [sky, U.skyCol.value, 0.5]]) { const m = Math.max(c.x, c.y, c.z, 0.001), f = low ? 0 : k; lamp.color.setRGB(1 + (c.x / m - 1) * f, 1 + (c.y / m - 1) * f, 1 + (c.z / m - 1) * f); }      // golden in the evening, blue at night, like the houses
    },
  };
  if (featureOn(CONFIG, 'trueTouch')) { big.world.skin = citySkin(city); view.cellCame = (b, d) => big.world.skin.add(b, d); view.cellGone = (b) => big.world.skin.remove(b); big.world.behind = behind(g.first, g.fixed); if (featureOn(CONFIG, 'trueBody')) big.world.solidAs = solidAs(g.fixed, big.world.skin.tag); }      // v105: your hands meet what is really drawn
  // what the city sounds like: cars, trains, water, building sites, portals; and what every spot is made of (hands, falling weapons and monkeys)
  const materialAt = makeMaterialAt(city); let scape = null; big.world.materialAt = (p, n = null, box = null) => materialAt(p.x, p.y, p.z, n ? n.x : 0, n ? n.y : 1, n ? n.z : 0, box);
  big.hear = (audio, dt, at, yaw) => { if (!scape) { const b = audio.bus?.(); if (!b || !b.city) return; scape = makeSoundscape(city, createCitySounds(b.ctx, b.city), Math.random, { game: true }); } big.scape = scape; scape.update(dt, { x: at.x, y: at.y, z: at.z, yaw }); };
  portals.arrived(); view.update(0, 0.016, camera); page.off(); big.buildMs = Math.round(performance.now() - t0); return big;
}
