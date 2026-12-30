// Which monkeys of the crowd get a real body now (PURE, no three.js). The crowd (src/island/npcSim.js) runs all 3,600; only the few you can touch, reach with a web or hit are real.
export const POOL = {
  most: 8,        // so many of the nearest
  extra: 6,       // and so many more where you aim or where something flies
  reach: 9,       // m: nearer than this (also on another floor) = real
  keep: 12,       // m: it stays real up to here
  aimFar: 30,     // m: as far as a web reaches a monkey (folkPull.bodyFar)
  aimWide: 0.34,  // rad beside your hand's aim
  gunFar: 70,     // m along the barrel of a gun you hold
  gunWide: 0.09,  // rad
  linger: 1.2,    // s it stays real after you stopped aiming at it
  calm: 1.6,      // s of quiet before the crowd leads it again
  away: 25,       // m: a hurt one is given back only further away than this and out of your sight, or from
  gone: 75,       // m on, seen or not
  lie: 15,        // s one that is hurt or lies keeps its real body while you look away
  back: 20,       // s until one that vanished comes back to its place (never in front of you)
};
const angle = (x, y, z, l, d) => Math.acos(Math.max(-1, Math.min(1, (x * d.x + y * d.y + z * d.z) / l)));

/** list = monkeys { x, y, z, height } close enough to matter; eye = your eyes; lines = [{ o, d, far, wide }] where your hands point; points = [{ x, y, z, r }] where things fly.
 *  Gives the wanted ones, the most important first (they are never more than most + extra). */
export function choose(list, eye, lines = [], points = [], P = POOL) {
  const near = [], aimed = [];
  for (const o of list) {
    const x = o.x, y = o.y + o.height * 0.55, z = o.z, d = Math.hypot(x - eye.x, y - eye.y, z - eye.z);
    if (d < (o.real ? P.keep : P.reach)) near.push([d - (o.real ? 0.6 : 0), o]);
    let best = 1; for (const l of lines) { const a = x - l.o.x, b = y - l.o.y, c = z - l.o.z, r = Math.hypot(a, b, c); if (r > l.far || r < 0.2) continue; best = Math.min(best, angle(a, b, c, r, l.d) / (l.wide + 0.5 * o.height / r)); }
    for (const p of points) { const r = Math.hypot(x - p.x, y - p.y, z - p.z); if (r < p.r) best = Math.min(best, r / p.r * 0.9); }
    if (best < 1) aimed.push([best, o]);
  }
  const by = (a, b) => a[0] - b[0], out = near.sort(by).slice(0, P.most).map((e) => e[1]); let more = P.extra;
  for (const [, o] of aimed.sort(by)) { if (more <= 0) break; if (!out.includes(o)) { out.push(o); more--; } }
  return out;
}
/** Can you see this place now? A wide view: a headset shows about 50 degrees to each side, the corners more. fwd = where your eyes point. */
export function inView(eye, fwd, p, wide = 1.15) { const x = p.x - eye.x, y = p.y - eye.y, z = p.z - eye.z, l = Math.hypot(x, y, z); return l < 2 || angle(x, y, z, l, fwd) < wide; }
/** The free place of its group nearest to a point, not on another floor. { p, d } or null. */
export function nearestSpot(o, x, y, z) { let p = null, d = 1e9; for (const q of (o.G && o.G.all) || []) { if (Math.abs(q.y - y) > 0.6) continue; const e = Math.hypot(q.x - x, q.z - z); if (e < d) { d = e; p = q; } } return p && { p, d }; }
