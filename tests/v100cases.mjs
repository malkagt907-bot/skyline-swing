// v100, as in the user's Quest video of 29 December: two webs on a monkey, one yank after the other while it is already close. node tests/v100cases.mjs
import { play } from './twoWebs.mjs'; import { CONFIG } from '../src/config.js'; import { twoWebs } from '../src/physics/goTo.js'; import { flight } from './v99cases.mjs';
const off = (...k) => ({ ...CONFIG, features: { ...CONFIG.features, ...Object.fromEntries(k.map((x) => [x, false])) } });
export const DT = 1 / 72, K101 = twoWebs(CONFIG), K100 = twoWebs(off('pullHold', 'goEven', 'airTug')), K99 = twoWebs(off('pullTrue', 'goQuick'));
/** Yank, then `tugs` more every `every` s with the webs on. up = m your hands go up after the first yank (as in the video), way = where the later yanks go: back (towards you), up, down, side.
 *  Gives: there = s until it is in front of you, fast = m/s on the way, high = highest over your hands, over = s it was higher than your eyes and nearer than 2.5 m, behind = s behind you, end = where it is. */
export function juggle({ K = K100, far = 8, lie = true, tugs = 0, every = 0.8, wait = 0, way = 'back', time = 4, up = 0 } = {}) {
  const a = play({ far, K, lie, head: true }), n = a.n, h = a.h, base = h.map((x) => ({ ...x.gripPos })); let t = 0, there = 0, fast = 0, high = -9, over = 0, behind = 0; const log = [], first = [];
  a.go(time, 0, () => { t += DT; const u = t - wait, k = Math.floor(u / every), f = u / every - k, e = u > 0 && k < tugs ? (f < 0.35 ? f / 0.35 : Math.max(0, 1 - (f - 0.35) / 0.5)) * 0.45 : 0;
    for (const i of [0, 1]) { const g = h[i].gripPos; g.x = base[i].x + (way === 'side' ? e : 0); g.y = base[i].y + up * Math.min(1, t / 0.4) + (way === 'up' ? e : way === 'down' ? -e : 0); g.z = base[i].z + (way === 'back' ? e : 0); }
    const z = a.you() - n.p.z, v = Math.hypot(n.vel.x, n.vel.y, n.vel.z); fast = Math.max(fast, v); high = Math.max(high, n.p.y - 0.9); if (!there && z < 1.3) there = t; if (n.p.y > 1.6 && Math.abs(z) < 2.5) over += DT; if (z < -0.2) behind += DT; if (Math.round(t / DT) % 9 === 0) log.push(`${n.p.x.toFixed(1)},${n.p.y.toFixed(1)},${z.toFixed(1)}`); });
  const r = (x) => +x.toFixed(2); return { there: r(there), fast: r(fast), high: r(high), over: r(over), behind: r(behind), end: log.at(-1), log };
}
if (process.argv[1]?.endsWith('v100cases.mjs')) for (const [name, K] of [['v100', K100], ['v101', K101]]) {
  console.log('==', name); for (const far of [4, 8, 15, 25]) { const r = juggle({ K, far }); console.log(far + ' m, one yank', JSON.stringify({ ...r, log: undefined })); }
  for (const lie of [true, false]) for (const wait of [0, 0.9]) { const r = juggle({ K, lie, wait, tugs: 4, up: 0.9, way: 'down' }); console.log(lie ? 'lies  ' : 'stands', 'as in the video: hands up, 4 yanks after', wait, JSON.stringify({ ...r, log: undefined }), process.env.LOG ? r.log.join(' ') : ''); }
  for (const lie of [true]) for (const way of ['back', 'up', 'down', 'side']) for (const wait of [0, 0.9]) { const r = juggle({ K, lie, way, wait, tugs: 4 }); console.log(lie ? 'lies  ' : 'stands', '8 m, 4 more yanks', way, 'after', wait, JSON.stringify({ ...r, log: undefined }), process.env.LOG ? r.log.join(' ') : ''); }
  for (const far of [3, 6, 10, 20, 40]) console.log('fly', far + ' m', JSON.stringify(flight(K, far)));
}
