// v68 probe: how late is the pull? Times in ms from the moment the ARM starts moving. node tests/v68cases.mjs ['"aimPullHit":8']
import { open } from './v57cases.mjs';
import { runFrame } from '../src/physics/step.js';
const F = 1 / 72;
/** start = pull recognised, t10 / t50 / t90 = that share of the whole change of speed is there, off = the web is no longer on your hand, g = hardest press. */
export function lag(cfg, { dir = [0, -0.7, 1], len = 0.45, dur = 0.28, wait = 0.3, hands = [0, 1], turn = 0, ...o } = {}) {
  const l = Math.hypot(...dir), fly = (pull) => {
    const { s } = open(cfg, { pitch: -25, dist: 45, sp: 18, y: 60, ...o, hands }), v = []; let start = null, off = null, g = 0, pv = { ...s.rig.velocity };
    for (let k = 0; k < 72 * 1.6; k++) {
      const t = k * F;
      if (pull && t >= wait - 1e-9 && t < wait + dur) { const m = len * (Math.PI / 2) * Math.sin(Math.PI * (t - wait + F / 2) / dur) / dur * F / l; for (const i of hands) { const h = s.hands[i].gripPos; h.x += dir[0] * m; h.y += dir[1] * m; h.z += dir[2] * m; } }
      runFrame(s, F); const q = s.rig.velocity; v.push({ t: t + F, ...q }); if (s.zipEvent >= 0 && start === null) start = t + F; if (off === null && hands.every((i) => !s.webs[i].active)) off = t + F;
      g = Math.max(g, Math.hypot(q.x - pv.x, q.y - pv.y, q.z - pv.z) / F / 9.81); pv = { ...q };
    }
    return { v, start, off, g };
  };
  const a = fly(true), b = fly(false), d = a.v.map((q, i) => ({ t: q.t, x: q.x - b.v[i].x, y: q.y - b.v[i].y, z: q.z - b.v[i].z }));
  let end = 0; for (const q of d) if (q.t < wait + 0.75) end = Math.max(end, Math.hypot(q.x, q.y, q.z));
  const at = (p) => { const q = d.find((r) => Math.hypot(r.x, r.y, r.z) >= end * p); return q ? Math.round((q.t - wait) * 1000) : null; }, ms = (t) => (t === null ? null : Math.round((t - wait) * 1000));
  return { start: ms(a.start), t10: at(0.1), t50: at(0.5), t90: at(0.9), dv: +end.toFixed(1), off: ms(a.off), g: +a.g.toFixed(1) };
}
if (process.argv[1]?.endsWith('v68cases.mjs')) {
  const { CONFIG: C } = await import('../src/config.js'), x = JSON.parse('{' + (process.argv[2] || '') + '}'), n = { ...C, featureValues: { ...C.featureValues, pullStrong: { ...C.featureValues.pullStrong, ...x }, pullSharp: { ...C.featureValues.pullSharp, ...x } } };
  for (const [k, o] of [['two hands', {}], ['one hand', { hands: [1] }], ['one hand down', { hands: [1], dir: [0, -1, 0.2] }], ['one hand up', { hands: [1], dir: [0, 1, 0.2] }], ['left', { hands: [1], dir: [-1, 0, 0.2] }], ['small', { hands: [1], len: 0.25, dur: 0.25 }], ['hard', { len: 0.6, dur: 0.2 }], ['right after the shot', { wait: 0.05 }], ['0.15 s after the shot', { wait: 0.15 }]]) console.log(k.padEnd(22), JSON.stringify(lag(n, o)));
}
