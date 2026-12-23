// v65 probes: where does a haul take you? The hand moves any way, the web sits anywhere. node tests/v65cases.mjs ['"aimPullWeb":0.4']
import { runFrame } from '../src/physics/step.js';
import { open } from './v57cases.mjs';
const F = 1 / 72, R = Math.PI / 180, r1 = (q) => +q.toFixed(1);
/** hand = { x, y, z } direction the hand moves (x right, y up, z back). Change of speed against the same flight without the haul, after t s. */
export function haulTest(cfg, { hand, speed = 4, N = 14, t = 0.6, hands = [1], off = null, ...o }) {
  const l = Math.hypot(hand.x, hand.y, hand.z), go = (pull) => {
    const { s } = open(cfg, { ...o, hands }); let ev = 0, g = 0, first = null; for (let k = 0; k < 11; k++) runFrame(s, F); const v0 = { ...s.rig.velocity }, y0 = s.rig.position.y; let pv = { ...v0 };
    for (let k = 0; k < t / F; k++) {
      if (pull && k < N) for (const i of hands) { const h = s.hands[i].gripPos, m = Math.sin(Math.PI * (k + 0.5) / N) * speed * F / l; h.x += hand.x * m; h.y += hand.y * m; h.z += hand.z * m; }
      runFrame(s, F); if (s.zipEvent >= 0) ev++; const v = s.rig.velocity, q = Math.hypot(v.x - pv.x, v.y - pv.y, v.z - pv.z) / F / 9.81; g = Math.max(g, q); pv = { ...v }; if (first === null && ev) first = k * F;
    }
    return { v: { ...s.rig.velocity }, v0, ev, g, y: s.rig.position.y - y0, first };
  };
  const a = go(true), b = go(false), sp = (q) => Math.hypot(q.x, q.y, q.z);
  return { pulls: a.ev, right: r1(a.v.x - b.v.x), up: r1(a.v.y - b.v.y), ahead: r1(b.v.z - a.v.z), was: r1(sp(b.v)), now: r1(sp(a.v)), vy: r1(a.v.y), g: r1(a.g), g0: r1(b.g), y: r1(a.y - b.y) };
}
export const HANDS = { back: { x: 0, y: 0, z: 1 }, down: { x: 0, y: -1, z: 0.3 }, up: { x: 0, y: 1, z: 0.3 }, left: { x: -1, y: 0, z: 0.3 }, right: { x: 1, y: 0, z: 0.3 }, 'down back': { x: 0, y: -1, z: 1 } };
export const WEBS = { 'ahead up 30': { pitch: 30 }, 'ahead level': { pitch: 0 }, 'roof below 25': { pitch: -25, dist: 30 }, 'right wall': { yaw: 40, pitch: 25 } };
/** Over the roofs as in the video: a haul on two roof webs every 1.6 s. Do you stay up? Height change and speed after T s. */
export function overRoofs(cfg, { T = 8, every = 1.6, hand = { x: 0, y: -0.6, z: 1 }, speed = 4, sp = 18, back = null } = {}) {
  return import('./v50cases.mjs').then(async ({ start, chestOf }) => {
    const { attachWeb, releaseWeb } = await import('../src/physics/web.js'), { createGrid } = await import('../src/physics/collision.js');
    const s = start(cfg, { map: 'city', x: 0, y: 40, z: 0, sp }); s.world = { grid: createGrid([], 8), groundY: 0 }; const n = Math.round(every / F), rest = s.hands.map((h) => ({ ...h.gripPos })), l = Math.hypot(hand.x, hand.y, hand.z); let low = 99, pulls = 0;
    for (let k = 0; k < T / F; k++) {
      const q = k % n;
      if (q === 0) for (const i of [0, 1]) { Object.assign(s.hands[i].gripPos, rest[i]); const c = chestOf(s); attachWeb(s.webs[i], { x: c.x + (i ? 5 : -5), y: 20, z: c.z - 32 }, c, s.cfg, 0, 0.3, { x: 0, y: 1, z: 0 }, s.rig.velocity, false, s.headFwd, s.world.grid); }
      if (q >= 14 && q < 28) for (const i of [0, 1]) { const h = s.hands[i].gripPos, m = Math.sin(Math.PI * (q - 13.5) / 14) * speed * F / l; h.x += hand.x * m; h.y += hand.y * m; h.z += hand.z * m; }
      if (q === 36) for (const i of [0, 1]) if (s.webs[i].active) releaseWeb(s.webs[i], s.rig.velocity, s.cfg, s.rig);
      runFrame(s, F); if (s.zipEvent >= 0) pulls++; low = Math.min(low, s.rig.position.y);
    }
    const v = s.rig.velocity; return { pulls, y: r1(s.rig.position.y - 40), low: r1(low), sp: r1(Math.hypot(v.x, v.y, v.z)) };
  });
}
if (process.argv[1]?.endsWith('v65cases.mjs')) {
  const { CONFIG: C } = await import('../src/config.js'), o = JSON.parse('{' + (process.argv[2] || '') + '}');
  const c = { ...C, features: { ...C.features, ...(o.off ? { pullAim360: false } : {}) }, featureValues: { ...C.featureValues, pullAim360: { ...C.featureValues.pullAim360, ...o } } };
  console.log(process.argv[2] || 'now'); for (const [w, wo] of Object.entries(WEBS)) for (const [h, hand] of Object.entries(HANDS)) console.log(w.padEnd(14), ('hand ' + h).padEnd(15), JSON.stringify(haulTest(c, { hand, ...wo })));
  console.log('slow hand', JSON.stringify(haulTest(c, { hand: HANDS.back, speed: 1.6, N: 30 })), '\nover the roofs', JSON.stringify(await overRoofs(c)));
}
