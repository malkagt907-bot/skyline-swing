// v66 probe: a human haul: the arm travels len m in dur s, starting wait s after the shot; the trigger is let go rel s after the haul began.
import { open } from './v57cases.mjs';
import { runFrame } from '../src/physics/step.js';
import { releaseWeb } from '../src/physics/web.js';
const F = 1 / 72;
/** ev = pulls felt, dv = how much it changed your speed 1.3 s after the shot (m/s) */
export function humanHaul(cfg, { wait = 0.25, len = 0.3, dur = 0.3, rel = 0.5, dir = [0, 0, 1], hands = [1], ...o } = {}) {
  const fly = (pull) => {
    const { s } = open(cfg, { pitch: 30, sp: 15, ...o, hands }); let ev = 0; const l = Math.hypot(...dir);
    for (let k = 0; k < 72 * 1.3; k++) {
      const t = k * F;
      if (pull && t >= wait && t < wait + dur) { const m = len * (Math.PI / 2) * Math.sin(Math.PI * (t - wait) / dur) / dur * F / l; for (const i of hands) { const h = s.hands[i].gripPos; h.x += dir[0] * m; h.y += dir[1] * m; h.z += dir[2] * m; } }
      if (t >= wait + rel) for (const i of hands) if (s.webs[i].active) releaseWeb(s.webs[i], s.rig.velocity, s.cfg, s.rig);
      runFrame(s, F); if (s.zipEvent >= 0) ev++;
    }
    return { ev, v: { ...s.rig.velocity } };
  };
  const a = fly(true), b = fly(false); return { ev: a.ev, dv: +Math.hypot(a.v.x - b.v.x, a.v.y - b.v.y, a.v.z - b.v.z).toFixed(1) };
}
/** All normal arm movements: how many are a pull, and the weakest one. */
export function hauls(cfg, o = {}) {
  let n = 0, felt = 0, weak = 99; const miss = [];
  for (const dir of [[0, 0, 1], [0, -0.7, 1], [0, -1, 0.3], [0.6, 0, 0.8], [-1, 0, 0.2], [1, 0, 0.2], [0, 1, 0.2]]) for (const wait of [0.05, 0.15, 0.25, 0.4]) for (const rel of [0.1, 0.2, 0.5]) for (const len of [0.3, 0.45, 0.6]) for (const dur of [0.2, 0.3]) {
    const r = humanHaul(cfg, { dir, wait, rel, len, dur, ...o }); n++; if (r.ev === 1) { felt++; weak = Math.min(weak, r.dv); } else miss.push(JSON.stringify({ dir, wait, rel, len, dur, ev: r.ev }));
  }
  return { n, felt, weak, miss };
}
if (process.argv[1]?.endsWith('v66cases.mjs')) {
  const { CONFIG: N } = await import('../src/config.js'), { CONFIG: O } = await import('./pre65.mjs');
  for (const [k, c] of [['v64', O], ['now', N]]) for (const [w, o] of [['air', {}], ['standing', { y: 0, floor: 0, sp: 0 }]]) { const r = hauls(c, o); console.log(k, w, `${r.felt} of ${r.n} pulls felt, weakest ${r.weak} m/s`, r.miss.slice(0, 4).join(' ')); }
}
