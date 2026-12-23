// v67 probe: how strong is a normal pull and does it take you where you haul? node tests/v67cases.mjs ['"aimPullMax":18']
import { open } from './v57cases.mjs';
import { runFrame } from '../src/physics/step.js';
import { releaseWeb } from '../src/physics/web.js';
const F = 1 / 72, r1 = (q) => +q.toFixed(1);
/** One human haul (len m in dur s) while flying; let go rel s after it began (null = keep holding). ahead / right / up = your speed 0.7 s after the haul began,
 *  rise = how much higher than without the haul you get within 2.5 s, g = hardest press. */
export function pull67(cfg, { dir = [0, -0.7, 1], len = 0.45, dur = 0.28, wait = 0.2, rel = 0.35, hands = [0, 1], at = 0.7, T = 2.5, ...o } = {}) {
  const l = Math.hypot(...dir), fly = (pull) => {
    const { s } = open(cfg, { pitch: -25, dist: 45, sp: 18, y: 60, ...o, hands }); let ev = 0, g = 0, top = -1e9, low = 1e9, v1 = null, v0 = null, pv = { ...s.rig.velocity }; const y0 = s.rig.position.y;
    for (let k = 0; k < T / F; k++) {
      const t = k * F; if (!v0 && t >= wait) v0 = { ...s.rig.velocity };
      if (pull && t >= wait && t < wait + dur) { const m = len * (Math.PI / 2) * Math.sin(Math.PI * (t - wait) / dur) / dur * F / l; for (const i of hands) { const h = s.hands[i].gripPos; h.x += dir[0] * m; h.y += dir[1] * m; h.z += dir[2] * m; } }
      if (rel !== null && t >= wait + rel) for (const i of hands) if (s.webs[i].active) releaseWeb(s.webs[i], s.rig.velocity, s.cfg, s.rig);
      runFrame(s, F); if (s.zipEvent >= 0) ev++; const v = s.rig.velocity; if (t < wait + 1) g = Math.max(g, Math.hypot(v.x - pv.x, v.y - pv.y, v.z - pv.z) / F / 9.81); pv = { ...v };
      if (!v1 && t >= wait + at) v1 = { ...v }; top = Math.max(top, s.rig.position.y - y0); low = Math.min(low, s.rig.position.y - y0);
    }
    return { ev, g, top, low, v0, v1 };
  };
  const a = fly(true), b = fly(false);
  return { pulls: a.ev, ahead: r1(-a.v1.z), right: r1(a.v1.x), up: r1(a.v1.y), was: [r1(-a.v0.z), r1(a.v0.x), r1(a.v0.y)], none: [r1(-b.v1.z), r1(b.v1.x), r1(b.v1.y)], g: r1(a.g), top: r1(a.top), low: r1(a.low) };
}
export const WAYS = { 'down back': [0, -0.7, 1], down: [0, -1, 0.2], back: [0, 0, 1], up: [0, 1, 0.2], left: [-1, 0, 0.2], right: [1, 0, 0.2] };
if (process.argv[1]?.endsWith('v67cases.mjs')) {
  const { CONFIG: N } = await import('../src/config.js'), { CONFIG: O } = await import('./pre67.mjs'), x = JSON.parse('{' + (process.argv[2] || '') + '}');
  const n = { ...N, featureValues: { ...N.featureValues, pullStrong: { ...N.featureValues.pullStrong, ...x } } };
  for (const [name, c] of [['v66', O], ['now', n]]) for (const [hn, hands] of [['two', [0, 1]], ['one', [1]]]) for (const rel of [0.35, null]) {
    console.log('\n' + name, hn, 'hands,', rel === null ? 'web kept' : 'let go');
    for (const [k, dir] of Object.entries(WAYS)) console.log(' ', k.padEnd(10), JSON.stringify(pull67(c, { dir, hands, rel })));
    console.log('  web behind, hand forward', JSON.stringify(pull67(c, { dir: [0, 0, -1], yaw: 180, hands, rel })));
    console.log('  small haul', JSON.stringify(pull67(c, { len: 0.25, dur: 0.25, hands, rel })), '\n  falling 15', JSON.stringify(pull67(c, { vy: -15, hands, rel })));
  }
}
