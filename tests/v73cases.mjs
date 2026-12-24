// v73 probes in the test city: cuts at real street corners, also slow ones and shallow ones, eyes ahead or already round the corner.
// node tests/v73cases.mjs [config file]
import { start as start0, shootWeb } from './v50cases.mjs';
import { runFrame } from '../src/physics/step.js';
import { releaseWeb } from '../src/physics/web.js';
import { createGrid } from '../src/physics/collision.js';
import { cityBoxes, block } from '../src/world/testCity.js';
const F = 1 / 72, R = Math.PI / 180, GRID = createGrid(cityBoxes(), 8);
export function startCity(cfg, o) { const s = start0(cfg, { map: 'arena', ...o }); s.world = { grid: GRID, groundY: 0 }; return s; }
/** One cut: `before` m before the corner of the middle avenue, web `yaw`° to the side, eyes `look` × yaw. You let go once you fly down the side street (75°) or after 2.4 s. */
export function cut(cfg, { before = 8, yaw = 60, sp = 8, x = 0, y = 20, look = 1, pitch = 28, vy = 0, r = 2, trace = null, most = 2.4 } = {}) {
  const edge = block(2, r - 1).z0, s = startCity(cfg, { x, y, z: edge + before, sp, vy, look: 0 }), i = yaw > 0 ? 1 : 0, sg = Math.sign(yaw);
  s.headFwd.x = Math.sin(yaw * look * R); s.headFwd.z = -Math.cos(yaw * look * R);
  if (!shootWeb(s, i, yaw, pitch)) return null; const w = s.webs[i]; if (Math.sign(w.visualAnchor.x - x) !== sg || Math.abs(w.visualAnchor.x - x) < 4) return null;
  let hit = 0, off = 0, peak = sp, t45 = 0, a = 0;
  for (let k = 0; k < 216 && !(off && k > off + 40); k++) {
    runFrame(s, F); const v = s.rig.velocity, h = Math.hypot(v.x, v.z); a = h > 0.5 ? Math.atan2(v.x * sg, -v.z) / R : 0; if (!off) peak = Math.max(peak, -v.z); if (!t45 && a > 45) t45 = k * F; if (s.wallTouch) hit++;
    if (trace && k % 9 === 0) trace.push(`t${(k * F).toFixed(2)} x${(s.rig.position.x * sg).toFixed(1)} y${s.rig.position.y.toFixed(1)} past${(edge - s.rig.position.z).toFixed(1)} side${(v.x * sg).toFixed(1)} fwd${(-v.z).toFixed(1)} vy${v.y.toFixed(1)} T${w.tension?.toFixed(0)} ease${w.ease?.toFixed(2)} L${w.length?.toFixed(0)}`);
    if (!off && (a > 75 || k * F > most)) { releaseWeb(w, v, s.cfg, s.rig); off = k || 1; }
  }
  const v = s.rig.velocity; return { a: Math.round(a), hit, push: +(peak - sp).toFixed(1), t45, end: +(v.x * sg).toFixed(1), y: +s.rig.position.y.toFixed(1), corner: !!w.corner };
}
/** All of them, per speed: ok = you fly down the side street (60–115°) without scraping a wall; fwd = still flying on ahead (< 40°); push = average m/s it pushed you forward on the way. */
export function cityCuts(cfg, { looks = [0, 1], yaws = [35, 50, 65, 80], sps = [2, 5, 8, 12, 17], befores = [4, 8, 12, 17] } = {}) {
  const o = {};
  for (const sp of sps) { const q = o[sp] = { n: 0, ok: 0, fwd: 0, back: 0, wall: 0, push: 0, t45: [], end: 0 };
    for (const before of befores) for (const yaw of yaws) for (const sg of [-1, 1]) for (const x of [-3, 0, 3]) for (const look of looks) {
      const c = cut(cfg, { before, yaw: yaw * sg, sp, x, look }); if (!c) continue; q.n++; q.push += c.push; if (c.hit > 2) q.wall++; if (c.a < 40 && c.a > -90) q.fwd++; if (c.a > 115 || c.a < -90) q.back++; if (c.a >= 60 && c.a <= 115 && c.hit <= 2) { q.ok++; q.t45.push(c.t45); q.end += c.end; } }
    q.push = +(q.push / q.n).toFixed(1); q.end = +(q.end / (q.ok || 1)).toFixed(1); q.t45 = +(q.t45.sort((a, b) => a - b)[q.t45.length >> 1] || 0).toFixed(2); }
  return o;
}
if (process.argv[1]?.endsWith('v73cases.mjs')) {
  const { CONFIG } = await import(process.argv[2] ? '../' + process.argv[2] : '../src/config.js');
  for (const looks of [[0], [1]]) for (const yaws of [[35], [50], [65, 80]]) { const o = cityCuts(CONFIG, { looks, yaws }); console.log(looks[0] ? 'eyes at the web ' : 'eyes ahead      ', yaws.join('/') + '°', Object.entries(o).map(([k, q]) => `| ${k} m/s ok ${q.ok}/${q.n} fwd ${q.fwd} back ${q.back} wall ${q.wall} push ${q.push} t45 ${q.t45} end ${q.end}`).join(' ')); }
  for (const c of [{ sp: 3, yaw: 60 }, { sp: 6, yaw: 45 }, { sp: 6, yaw: 70, before: 12 }]) { const trace = []; const r = cut(CONFIG, { ...c, trace }); console.log('\n' + JSON.stringify(c), JSON.stringify(r)); console.log(trace.join('\n')); }
}
