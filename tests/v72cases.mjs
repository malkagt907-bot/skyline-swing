// v72 probes: how fast you get to the middle of the street, how fast you are, how exactly a pull goes where the hand hauls.
// node tests/v72cases.mjs [config file]
import { start, shootWeb } from './v50cases.mjs';
import { open } from './v57cases.mjs';
import { runFrame } from '../src/physics/step.js';
import { releaseWeb } from '../src/physics/web.js';
const F = 1 / 72;
/** Flying close to a side wall of the game's street (x = off, the middle = 0), n webs, one hand after the other (hand 'far' / 'near' / both in turn): how far from the middle at each let-go, and the wall touched. */
export function toMiddle(cfg, { off = 7.5, n = 5, which = 'turn', sp = 14, vx = 0, y = 24, yaw = 25, pitch = 32, most = 1.8 } = {}) {
  const s = start(cfg, { map: 'arena', x: off, y, z: -8, sp, vy: 0, look: 0 }), at = []; s.rig.velocity.x = vx; let wall = 0, miss = 0;
  for (let k = 0; k < n; k++) {
    const far = off > 0 ? 0 : 1, i = which === 'far' ? far : which === 'near' ? 1 - far : k & 1 ? far : 1 - far;
    if (!shootWeb(s, i, i ? yaw : -yaw, pitch)) { miss++; for (let q = 0; q < 10; q++) runFrame(s, F); continue; }
    let held = 0, down = false; while (held < most) { runFrame(s, F); held += F; if (s.wallTouch) wall++; if (s.rig.velocity.y < -2) down = true; if (held > 0.5 && down && s.rig.velocity.y > 2.5) break; }
    releaseWeb(s.webs[i], s.rig.velocity, s.cfg, s.rig); for (let q = 0; q < 0.25 / F; q++) { runFrame(s, F); if (s.wallTouch) wall++; }
    at.push(+s.rig.position.x.toFixed(1));
  }
  return { at, wall, miss };
}
export function middles(cfg) {
  const o = { n: 0, start: 0, one: 0, two: 0, last: 0, wall: 0 }; for (const off of [-8, -5, 5, 8]) for (const which of ['far', 'near', 'turn']) for (const sp of [10, 16]) for (const y of [16, 24]) { const r = toMiddle(cfg, { off, which, sp, y }); if (r.at.length < 3) continue; o.n++; o.start += Math.abs(off); o.one += Math.abs(r.at[0]); o.two += Math.abs(r.at[1]); o.last += Math.abs(r.at.at(-1)); if (r.wall) o.wall++; }
  for (const k of ['start', 'one', 'two', 'last']) o[k] = +(o[k] / o.n).toFixed(1); return o;
}
/** One haul in any direction (never clearly up): degrees between where the hand asked you to go and the change of your speed, without what the same flight does alone. */
export function aimError(cfg, N = 120) {
  let q = 777; const rnd = (a, b) => { q = (q * 1103515245 + 12345) & 0x7fffffff; return a + (b - a) * q / 0x7fffffff; }, e = [];
  for (let i = 0; i < N; i++) {
    const up = rnd(-1, 0.1), az = rnd(-1.4, 1.4), c = Math.sqrt(1 - up * up), d = [Math.sin(az) * c, up, Math.cos(az) * c], o = { pitch: rnd(-10, 45), yaw: rnd(-60, 60), dist: rnd(20, 40), sp: rnd(6, 20), y: 100, hands: [1] }, len = rnd(0.35, 0.5), dur = rnd(0.22, 0.32);
    const fly = (pull) => { const { s } = open(cfg, o); let ev = false; for (let k = 0; k < 58; k++) { const t = k * F - 0.3; if (pull && t >= 0 && t < dur) { const m = len * Math.PI / 2 * Math.sin(Math.PI * (t + F / 2) / dur) / dur * F, h = s.hands[1].gripPos; h.x += d[0] * m; h.y += d[1] * m; h.z += d[2] * m; } if (!pull && t >= 0.02) for (const w of s.webs) if (w.active) releaseWeb(w, { x: 0, y: -99, z: 0 }, { ...s.cfg, webReleaseBoost: 0, webReleaseLift: 0 }, null); runFrame(s, F); if (s.zipEvent >= 0) ev = true; } return { ...s.rig.velocity, ev }; };
    const a = fly(true); if (!a.ev) continue; const b = fly(false), x = a.x - b.x, y = a.y - b.y, z = a.z - b.z, l = Math.hypot(x, y, z) || 1; e.push(Math.acos(Math.max(-1, Math.min(1, -(x * d[0] + y * d[1] + z * d[2]) / l))) * 57.3);
  }
  e.sort((a, b) => a - b); return { n: e.length, mid: Math.round(e[e.length >> 1]), worst10: Math.round(e[Math.floor(e.length * 0.9)]) };
}
if (process.argv[1]?.endsWith('v72cases.mjs')) { const { CONFIG } = await import(process.argv[2] ? '../' + process.argv[2] : '../src/config.js'); console.log(JSON.stringify(middles(CONFIG)), JSON.stringify(aimError(CONFIG))); for (const which of ['far', 'near', 'turn']) console.log(which, JSON.stringify(toMiddle(CONFIG, { which }))); }
