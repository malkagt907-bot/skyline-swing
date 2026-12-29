// v101: a monkey in both webs: how it hangs, which way it looks, where it passes your head, how it is put down. node tests/v101cases.mjs
import { play } from './twoWebs.mjs'; import { K100, K101 } from './v100cases.mjs'; import { flight } from './v99cases.mjs';
export { K100, K101, flight };
const DT = 1 / 72;
/** hold = s both webs stay on after the haul, then you let go. Gives: low = lowest chest while held, up = how upright it is (1 = straight) at the end of the hold, looks = degrees it looks past you, front = share of the hold the web sits on your side of it,
 *  near = m its nearest part came to your eyes, state / stood = after letting go, s until it stands, sink = m it moved while it hung. */
export function hang({ K = K101, far = 8, hold = 3, lie = false, after = 1.5, turned = 0, swing = null } = {}) {
  const a = play({ far, K, lie, head: true, let: hold === 0 }), n = a.n, eye = { x: (a.h[0].gripPos.x + a.h[1].gripPos.x) / 2, y: 1.4, z: a.h[1].gripPos.z - 0.504 + 0.3 }, B = n.body; let near = 9, low = 9, fronts = 0, k = 0, last = null, sink = 0, stood = 0, t = 0; const base = a.h.map((x) => ({ ...x.gripPos }));
  const look = () => { if (!B.P) return; for (let i = 0; i < 3; i++) { const p = B.P; near = Math.min(near, Math.hypot(p[i * 3] - eye.x, p[i * 3 + 1] - eye.y, p[i * 3 + 2] - eye.z)); } };
  const axis = (v) => { const p = B.world(1, { x: 0, y: 0, z: 0 }, {}), q = B.world(1, v, {}); return { x: q.x - p.x, y: q.y - p.y, z: q.z - p.z }; };
  if (hold) a.go(hold, 0, () => { t += DT; look(); if (swing) for (const i of [0, 1]) a.h[i].gripPos.x = base[i].x + swing * Math.max(0, Math.min(1, (t - 1.2) / 0.2) - Math.max(0, Math.min(1, (t - 1.5) / 0.5))) ; if (t > 1.4) { k++; low = Math.min(low, n.p.y); const p = n.bait.p, X = B.P; if ((p.x - X[3]) * (eye.x - X[3]) + (p.z - X[5]) * (eye.z - X[5]) > 0) fronts++; if (last) sink = Math.max(sink, Math.hypot(n.p.x - last.x, n.p.y - last.y, n.p.z - last.z)); last ||= { ...n.p }; } });
  const f = axis({ x: 0, y: 0, z: 1 }), u = axis({ x: 0, y: 1, z: 0 }), ex = eye.x - n.p.x, ez = eye.z - n.p.z, looks = Math.abs(Math.atan2(f.z * ex - f.x * ez, f.x * ex + f.z * ez)) * 57.3, at = { ...n.p }; for (const i of [0, 1]) a.h[i].triggerDown = false; t = 0;
  a.go(after, 0, () => { t += DT; look(); if (!stood && n.state === 'stand') stood = t; }); const r = (x) => +x.toFixed(2);
  return { low: r(low), up: r(u.y), looks: Math.round(looks), front: k ? r(fronts / k) : null, sink: r(sink), near: r(near), x: r(at.x), away: r(eye.z - at.z), state: n.state, stood: r(stood) };
}
if (process.argv[1]?.endsWith('v101cases.mjs')) for (const [name, K] of [['v100', K100], ['v101', K101]]) {
  console.log('==', name); for (const lie of [false, true]) { for (const far of [4, 8, 15]) console.log(lie ? 'lies  ' : 'stands', far + ' m, held 3 s', JSON.stringify(hang({ K, far, lie }))); for (const far of [4, 8, 15]) console.log(lie ? 'lies  ' : 'stands', far + ' m, let go at once', JSON.stringify(hang({ K, far, lie, hold: 0, after: 2 }))); }
  console.log('swung to the side', JSON.stringify(hang({ K, hold: 4, swing: 0.5 }))); for (const far of [3, 6, 10, 20, 40]) console.log('fly', far + ' m', JSON.stringify(flight(K, far)));
}
