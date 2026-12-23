// v64 probes (user 2026-12-23 on v63: "on the first web boom, full speed … you need to build it, earn it … not enough momentum = half a
// circle, a quarter … cuts sharper, less taking you back").
import { start, shootWeb, chestOf } from './v50cases.mjs';
import { runFrame } from '../src/physics/step.js';
import { releaseWeb } from '../src/physics/web.js';
const F = 1 / 72;
const speed = (s) => { const v = s.rig.velocity; return Math.hypot(v.x, v.y, v.z); };
/** A chain of webs, alternating hands, each held through the bottom and let go on the way up (like a person). Top speed in each swing. */
export function chain(cfg, { n = 7, sp = 5, y = 22, yaw = 25, pitch = 32, gap = 0.25, most = 2.2, log = null } = {}) {
  const s = start(cfg, { map: 'arena', x: 0, y, z: -5, sp, vy: 0, look: 0 }), out = [], fwd = []; let low = 99, t = 0; s.world = { ...s.world };
  for (let k = 0; k < n; k++) {
    const i = k & 1; if (!shootWeb(s, i, i ? yaw : -yaw, pitch)) break; let top = 0, held = 0, down = false;
    while (held < most) { runFrame(s, F); held += F; t += F; top = Math.max(top, speed(s)); if (log && Math.round(held / F) % 9 === 0) { const p = s.rig.position, v = s.rig.velocity, w = s.webs[i], c = chestOf(s); log.push(`${k + 1} t${held.toFixed(2)} y${p.y.toFixed(1)} z${p.z.toFixed(1)} v${speed(s).toFixed(1)} fwd${(-v.z).toFixed(1)} vy${v.y.toFixed(1)} T${w.tension.toFixed(0)} L${w.length.toFixed(0)} got${w.got?.toFixed(0)} E${Math.sqrt(speed(s) ** 2 + 19.6 * p.y).toFixed(1)}`); } low = Math.min(low, s.rig.position.y); if (s.rig.velocity.y < -1) down = true; if ((down || held > 0.8) && s.rig.velocity.y > 5) break; }
    releaseWeb(s.webs[i], s.rig.velocity, s.cfg, s.rig); out.push(+top.toFixed(1)); fwd.push(+(-s.rig.velocity.z).toFixed(1));
    for (let q = 0; q < gap / F; q++) { runFrame(s, F); t += F; }
    s.rig.position.z = -5; if (s.rig.position.y > 26) s.rig.position.y = 26;      // (the test street is short: the same piece again, roofs are 45 m)
  }
  return { top: out, fwd, low: +low.toFixed(1), t: +t.toFixed(1) };
}
/** One web in open air, held on: how far round for each speed you bring? No walls, no street. */
export async function rounds(cfg, speeds = [4, 6, 8, 10, 12, 14, 16, 18, 20], webs = [[18, 45], [25, 45], [35, 40]]) {
  const { circle } = await import('./v61cases.mjs'); return webs.map(([dist, pitch]) => speeds.map((sp) => circle(cfg, { dist, pitch, sp, vy: -2 }).around));
}
if (process.argv[1]?.endsWith('v64cases.mjs')) {
  const { CONFIG } = await import('../src/config.js'), o = JSON.parse('{' + (process.argv[2] || '') + '}'), c = { ...CONFIG, featureValues: { ...CONFIG.featureValues, circleWeb: { ...CONFIG.featureValues.circleWeb, ...o } } };
  console.log(process.argv[2] || 'now'); for (const sp of [0, 5, 12]) console.log('  chain from', sp, JSON.stringify(chain(c, { sp }))); console.log('  round at 4..20 m/s', (await rounds(c)).map((r) => r.join(' ')).join(' | '));
}
