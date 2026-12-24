// v70 probe: "I pulled the web and just fell to the floor", "it reacts to every small pull", "I need more space to take my hand back".
// node tests/v70cases.mjs [config file]
import { open } from './v57cases.mjs';
import { runFrame } from '../src/physics/step.js';
const F = 1 / 72, r1 = (v) => (v === null ? null : +v.toFixed(1));
/** One arm movement (len m in dur s along dir = [right, up, back]) wait s after the shot, the trigger stays held. dh = height won or lost T s
 *  after the arm began, against a free fall without any web; off = the web came off; low = the fastest you fell. */
export function oneHaul(cfg, { len = 0.45, dur = 0.28, dir = [0, 0, 1], wait = 0.4, hands = [1], T = 1.2, pitch = 25, sp = 18, vy = 0, y = 40, ...o } = {}) {
  const { s } = open(cfg, { pitch, sp, y, vy, ...o, hands }), l = Math.hypot(...dir), n = Math.round((wait + T) / F); let ev = 0, off = false, y0 = 0, v0 = null, start = null, low = 0;
  for (let k = 0; k < n; k++) {
    const t = k * F - wait; if (y0 === 0 && t >= -1e-9) { y0 = s.rig.position.y; v0 = { ...s.rig.velocity }; }
    if (t >= -1e-9 && t < dur) { const m = len * (Math.PI / 2) * Math.sin(Math.PI * (t + F / 2) / dur) / dur * F / l; for (const i of hands) { const h = s.hands[i].gripPos; h.x += dir[0] * m; h.y += dir[1] * m; h.z += dir[2] * m; } }
    runFrame(s, F); if (s.zipEvent >= 0) { ev++; if (start === null) start = Math.round((t + F) * 1000); } if (s.dropPull) off = true; if (t > 0) low = Math.min(low, s.rig.velocity.y);
  }
  const v = s.rig.velocity; return { ev, off, start, h: r1(s.rig.position.y - y0), dh: r1(s.rig.position.y - y0 - (v0.y * T - 9.81 * T * T / 2)), vy0: r1(v0.y), vy: r1(v.y), low: r1(low), fwd: r1(-v.z), side: r1(v.x), y: r1(s.rig.position.y) };
}
/** The real ways an arm pulls back: straight, a bit up (elbow up, web low), a bit down, across the body. */
export const DIRS = { back: [0, 0, 1], 'back, bit down': [0, -0.4, 1], 'back, bit up': [0, 0.3, 1], 'back + up': [0, 0.6, 1], 'out + up': [0.6, 0.5, 0.7], down: [0, -1, 0.3], side: [1, 0, 0.3], up: [0, 1, 0.2] };
if (process.argv[1]?.endsWith('v70cases.mjs')) {
  const { CONFIG } = await import(process.argv[2] ? '../' + process.argv[2] : '../src/config.js');
  for (const pitch of [35, 0, -35]) for (const [k, dir] of Object.entries(DIRS)) console.log(`web ${pitch}`.padEnd(8), k.padEnd(15), [[1], [0, 1]].map((hands) => { const r = oneHaul(CONFIG, { dir, pitch, hands }); return `${r.ev ? 'pull' : ' -  '} h ${r.h} (${r.dh}) vy ${r.vy0}→${r.vy} low ${r.low} fwd ${r.fwd}`.padEnd(52); }).join('| '));
  console.log('\nlength × time (one hand back, bit down): pull? web off? height');
  for (const dur of [0.15, 0.25, 0.35, 0.5, 0.7]) console.log(dur, [0.05, 0.08, 0.1, 0.13, 0.16, 0.2, 0.25, 0.3, 0.4, 0.5].map((len) => { const r = oneHaul(CONFIG, { len, dur, dir: DIRS['back, bit down'] }); return `${len}:${r.ev ? 'P' : '-'}${r.off ? 'x' : '.'}${r.dh}`.padEnd(12); }).join(''));
}
/** N random pulls (any web, speed, look, arm way that is not clearly up): how many end lower than falling without any web (= the pull threw you down), and the worst. */
export function fallHunt(cfg, N = 600, { ground = false } = {}) {
  let q = 12345; const rnd = (a, b) => { q = (q * 1103515245 + 12345) & 0x7fffffff; return a + (b - a) * q / 0x7fffffff; };
  const out = { n: 0, pulls: 0, down: 0, weak: 0, worst: [] };
  for (let i = 0; i < N; i++) {
    const up = rnd(-1, 0.55), az = rnd(-1.3, 1.3), c = Math.sqrt(1 - up * up), o = { pitch: rnd(-50, 60), yaw: rnd(-150, 150), dist: rnd(8, 45), sp: ground ? 0 : rnd(0, 24), vy: ground ? 0 : rnd(-18, 8), look: 0, dir: [Math.sin(az) * c, up, Math.cos(az) * c], len: rnd(0.3, 0.6), dur: rnd(0.18, 0.4), wait: rnd(0.1, 1), hands: rnd(0, 1) < 0.4 ? [0, 1] : [1], ...(ground ? { y: 0, floor: 0 } : { y: 100 }) };
    for (const k of ['pitch', 'yaw', 'dist', 'sp', 'vy', 'len', 'dur', 'wait']) o[k] = +o[k].toFixed(2); o.dir = o.dir.map((v) => +v.toFixed(2));
    const r = oneHaul(cfg, o); out.n++; if (!r.ev) continue; out.pulls++; const bad = ground ? 0.3 - r.h : -r.dh;
    if (bad > 0.5) { out.down++; out.worst.push([+bad.toFixed(1), JSON.stringify(o), JSON.stringify(r)]); } else if (!ground && r.dh < 3) out.weak++;
  }
  out.worst.sort((a, b) => b[0] - a[0]); out.worst = out.worst.slice(0, 6); return out;
}
