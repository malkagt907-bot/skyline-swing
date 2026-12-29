// v98: one web in every direction, and how alive a pulled monkey looks. node tests/v98cases.mjs   (V97=1: as it was)
import { room } from './v90cases.mjs'; import { play } from './twoWebs.mjs'; import { CONFIG } from '../src/config.js'; import { twoWebs } from '../src/physics/goTo.js';
import { createGrab } from '../src/weapons/grab.js'; import { createFetch } from '../src/weapons/fetch.js'; import { createCarry } from '../src/weapons/carry.js';
const F = CONFIG.featureValues, O = { x: 0, y: 0, z: 0 }, Q = { x: 0, y: 0, z: 0, w: 1 };
export const K98 = twoWebs(CONFIG), K97 = twoWebs({ ...CONFIG, features: { ...CONFIG.features, webAround: false, folkAlive: false, pullTrue: false, goQuick: false } });
const rot = (d, yaw, up) => { const c = Math.cos(yaw), s = Math.sin(yaw), l = Math.hypot(d.x, d.z), e = Math.atan2(d.y, l) + up; return { x: (d.x * c + d.z * s) / l * Math.cos(e), y: Math.sin(e), z: (d.z * c - d.x * s) / l * Math.cos(e) }; };

/** You stand `far` m away and look `eyes` rad beside the monkey; your hand points `off` rad beside it (side, up); then a yank: way = 'back', 'left', 'right', 'up', 'none', turn = rad/s you turn. Gives { on, go }. */
export function around({ K = K98, eyes = 0, side = 0, up = 0, far = 8, high = 0, way = 'back', turn = 0, speed = 0, arm = 1.9 } = {}) {
  const { c, n, run } = room(); c.bodies.how.two = K; const said = [], g = createGrab(c, F.folkGrab, () => {}, null, true, K), f = createFetch(c, createCarry(c, CONFIG.weapons), F.webFetch, (w) => said.push(w), F.pullFree, F.folkPull, g, K);
  const head = { x: n.p.x, y: 1.3 + high, z: n.p.z + far }, hand = { x: head.x + 0.2, y: head.y - 0.35, z: head.z - 0.3 }, to = { x: n.p.x - hand.x, y: n.p.y - hand.y, z: n.p.z - hand.z }, l = Math.hypot(to.x, to.y, to.z), u = { x: to.x / l, y: to.y / l, z: to.z / l }, m = Math.hypot(u.x, u.z);
  const look = { head, fwd: rot({ x: u.x, y: 0, z: u.z }, eyes, 0) }, h = { connected: true, gripPos: { ...hand }, gripDown: false, triggerDown: false, triggerPressed: false, aimOrigin: hand, aimDir: rot(u, side, up) }; let was = false;
  const W = { back: [-u.x, -u.y, -u.z], left: [u.z / m, 0, -u.x / m], right: [-u.z / m, 0, u.x / m], up: [0, 1, 0], none: [0, 0, 0] }[way];
  const go = (s, v = 0, t = 0) => run(s, (dt) => { const p = h.gripPos; p.x += W[0] * v * dt; p.y += W[1] * v * dt; p.z += W[2] * v * dt; if (t) { const a = t * dt, x = p.x - head.x, z = p.z - head.z; p.x = head.x + x * Math.cos(a) + z * Math.sin(a); p.z = head.z + z * Math.cos(a) - x * Math.sin(a); look.fwd = rot(look.fwd, a, 0); } h.aimOrigin = { ...p }; h.triggerPressed = h.triggerDown && !was; was = h.triggerDown; f.see?.(look); f.input(0, h, true, speed); f.hold(0, h, dt, { ...p }, Q, O); });
  go(0.1); h.triggerDown = true; go(0.3); const on = !!f.hands[0].item; go(0.3, arm, turn); return { on, go: said.includes('go') };
}
/** Two webs from far m. Gives how the body moves on the way: lean (least, most, deg), how far the hands move against the chest (m), turn (deg), rough = biggest jump of the lean in 1/60 s (deg), miss = m beside its goal. */
export function alive({ K = K98, far = 14, lie = false, off = false } = {}) {
  const up = [], arms = [[], []], yaw = [], T = []; let started = false;
  const watch = (n, dt) => { if (n.state !== 'air' || !n.send && !started) return; started = true; const b = n.body, P = b.P, a = b.world(1, { x: 0, y: 1, z: 0 }, {}), z = b.world(1, { x: 0, y: 0, z: 1 }, {}), x = [a.x - P[3], a.y - P[4], a.z - P[5]]; up.push(x); yaw.push(Math.atan2(z.x - P[3], z.z - P[5])); [5, 8].forEach((h, i) => { const l = b.local(1, P[h * 3], P[h * 3 + 1], P[h * 3 + 2], {}); arms[i].push([l.x, l.y, l.z]); }); T.push({ ...n.p }); };
  const p = play({ far, K, watch, lie, let: off }); p.go(1.8); const d = (a) => Math.acos(Math.max(-1, Math.min(1, a))) * 57.3, lean = up.map((x) => Math.sign(-x[2] || 1) * d(x[1])), way = (l) => l.slice(1).reduce((s, a, i) => s + Math.hypot(a[0] - l[i][0], a[1] - l[i][1], a[2] - l[i][2]), 0), jump = Math.max(0, ...up.slice(2).map((x, i) => d(x[0] * up[i][0] + x[1] * up[i][1] + x[2] * up[i][2])));
  return { lean: [Math.round(Math.min(...lean)), Math.round(Math.max(...lean))], hands: arms.map((a) => +way(a).toFixed(2)), turn: Math.round((Math.max(...yaw) - Math.min(...yaw)) * 57.3), jump: +jump.toFixed(1), near: +Math.min(...T.map((q) => Math.hypot(q.x, q.z - p.you()))).toFixed(2), said: p.said.join(' ') };
}
if (process.argv[1]?.endsWith('v98cases.mjs')) for (const [name, K] of [['v97', K97], ['v98', K98]]) {
  console.log('==', name); const D = Math.PI / 180;
  for (const eyes of [0, 90, 180]) console.log(`eyes ${eyes}° away: web on when the hand points beside by`, [0, 4, 7, 10, 14, 18].map((o) => { let k = 0, m = 0; for (const s of [-1, 1]) for (const far of [4, 8, 15, 25]) for (const v of [0, 1]) { m++; if (around({ K, eyes: eyes * D, side: v ? 0 : s * o * D, up: v ? -Math.abs(s * o * D) * 0.7 : 0, far }).on) k++; } return `${o}°: ${k}/${m}`; }).join('  '));
  console.log('yank', ['back', 'left', 'right', 'up', 'none'].map((way) => way + ' ' + around({ K, way }).go).join(', '), '| only turning round 2.5 rad/s:', around({ K, way: 'none', turn: 2.5 }).go, '| from 12 m above', around({ K, far: 1.5, high: 12 }).go);
  for (const o of [{}, { off: true }, { far: 25 }, { lie: true }, { lie: true, far: 25 }]) console.log(JSON.stringify(o), JSON.stringify(alive({ K, ...o })));
}
