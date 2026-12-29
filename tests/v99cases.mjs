// v99: the flight to a monkey, the loose swinging and the noticing. node tests/v99cases.mjs
import { startGo, goStep, twoWebs } from '../src/physics/goTo.js'; import { CONFIG } from '../src/config.js'; import { alive } from './v98cases.mjs'; import { room } from './v90cases.mjs';
const off = (...k) => ({ ...CONFIG, features: { ...CONFIG.features, ...Object.fromEntries(k.map((x) => [x, false])) } });
export const K99 = twoWebs(off('pullTrue', 'goQuick')), K98 = twoWebs(off('pullTrue', 'goQuick', 'landNatural', 'folkSwing'));
/** You fly to a monkey `far` m away. brake = s from your best speed (90 %) to a stop, creep = s for the last metre, g = hardest braking, high = m your feet came up. */
export function flight(K, far, dy = 0) {
  const rig = { velocity: { x: 0, y: 0, z: 0 } }, c = { x: 0, y: 0.9 + dy, z: far }, g = startGo({ x: 0, y: 0.45, z: 0 }, c, K, 0.9, () => 0), L = []; let t = 0, was = 0, most = 0, high = 0;
  while (goStep(g, rig, c, K, 1 / 120) && t < 5) { t += 1 / 120; const v = rig.velocity, s = Math.hypot(v.x, v.y, v.z); most = Math.max(most, (was - s) * 120 / 9.81); was = s; c.x += v.x / 120; c.y += v.y / 120; c.z += v.z / 120; high = Math.max(high, c.y - 0.93); L.push([t, s, c.z]); }
  const top = Math.max(...L.map((l) => l[1])), last = L.filter((l) => l[1] > top * 0.9).pop()[0]; return { time: +t.toFixed(2), top: +top.toFixed(1), brake: +(t - last).toFixed(2), creep: +(t - (L.find((l) => l[2] < K.goStop + 1) || [t])[0]).toFixed(2), g: +most.toFixed(1), high: +high.toFixed(2), end: +c.z.toFixed(2), y: +c.y.toFixed(2) };
}
/** You hold a monkey by a shoulder, move the hand 0.5 m aside in 0.3 s and stop: how head, hips and hands (against the hand that holds it) swing afterwards: way = cm, turns = how often they reverse (only swings over 5 mm count), calm = s until all are slower than 8 cm/s. */
export function shaken(K, { lie = false, weak = false } = {}) {
  room.more = { through: true, firm: true, smooth: true, deep: true }; const { c, n, run } = room(); c.bodies.how.two = K; if (lie) { c.bodies.flop(n, { x: 0.8, y: 0.8, z: 0.5 }, { ...n.p }); run(2.5); } const q = c.bodies.place(n), h = c.bodies.seize(n, { x: q.P[9], y: q.P[10] + 0.03, z: q.P[11] }), DT = 1 / 72, y0 = h.to.y; let T = 0;
  run(1.2, () => { T += DT; h.to.y = y0 + Math.min(0.5, T * 0.8); h.left = DT; }); const x0 = h.to.x; T = 0; run(0.3, () => { T += DT; const u = Math.min(1, T / 0.3); h.to.x = x0 + 0.5 * u * u * (3 - 2 * u); h.left = DT; });
  const R = []; run(2.5, () => { h.left = DT; R.push(Array.from(n.body.P)); }); const out = {}; for (const [k, i] of [['head', 2], ['hips', 0], ['hand', 8]]) { let way = 0, turns = 0, calm = 0, from = R[0][i * 3], dir = 0, top = from; for (let j = 1; j < R.length; j++) { const v = Math.hypot(...[0, 1, 2].map((e) => R[j][i * 3 + e] - R[j - 1][i * 3 + e])); way += v; if (v / DT > 0.08) calm = j * DT; const x = R[j][i * 3]; if (!dir) { if (Math.abs(x - top) > 0.005) { dir = Math.sign(x - top); top = x; } } else if ((x - top) * dir > 0) top = x; else if ((top - x) * dir > 0.005) { turns++; dir = -dir; top = x; } } out[k] = { way: Math.round(way * 100), turns, calm: +calm.toFixed(2) }; } return out;
}
if (process.argv[1]?.endsWith('v99cases.mjs')) {
  for (const [name, K] of [['v98', K98], ['v99', K99]]) { console.log('==', name); for (const far of [3, 6, 10, 20, 40]) console.log(far + ' m', JSON.stringify(flight(K, far))); console.log('from 10 m above', JSON.stringify(flight(K, 4, 10)));
    for (const o of [{}, { lie: true }]) console.log('held, shaken', JSON.stringify(o), JSON.stringify(shaken(K, o)));
    for (const o of [{}, { off: true }, { lie: true }]) console.log(JSON.stringify(o), JSON.stringify(alive({ K, ...o }))); }
}
