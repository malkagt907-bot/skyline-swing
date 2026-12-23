// v62 probe (user 2026-12-22: "the cut isn't good at all, make it more easily"): cuts as a person does them. You fly along a street, web
// a building somewhere to your side (35–90°, not exact), look part of the way there, early or late before the corner, and let go
// a moment too late. ok = you go on down the side street: 50–130° round, no wall run, not dropped 8 m, 0.6 s after letting go.
import { shoot } from './v48ropes.mjs';
import { circle } from './v61cases.mjs';
const rnd = (k) => { let a = (k * 2654435761 + 12345) >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
// kept = % of your speed you still have after it; lag = s until a near web (< 20 m) has turned you 15° (median / slowest tenth).
export function humanCuts(cfg, N = 400, fast = [10, 20]) {
  const o = { n: 0, ok: 0, wall: 0, little: 0, much: 0, drop: 0, by: {} }, sp = [], g = [], lag = [];
  for (let k = 0; k < N; k++) {
    const r = rnd(k >> 1), yaw = (35 + 55 * r()) * (k & 1 ? 1 : -1), off = (r() * 8 - 4) * (k & 1 ? 1 : -1);   // (pairs: left = right)
    const c = { yaw, lk: 0.4 + 0.5 * r(), pitch: 15 + 35 * r(), sp: fast[0] + (fast[1] - fast[0]) * r(), vy: -6 + 10 * r(), before: 1 + 11 * r(), offX: off };
    const q = shoot(cfg, c, null, 60 + 30 * r(), 3.5); if (!q) continue; o.n++;
    const t = q.turned * Math.sign(yaw), b = q.walls > 2 ? 'wall' : t < 50 ? 'little' : t > 130 ? 'much' : q.drop >= 8 ? 'drop' : 'ok', h = `${Math.floor(Math.abs(yaw) / 15) * 15}°`;
    o[b]++; (o.by[h] ??= [0, 0])[1]++; if (b === 'ok') { o.by[h][0]++; sp.push(q.sp / c.sp); if (q.shot < 20) lag.push(q.lag); } g.push(q.peakG);
  }
  const med = (a, p = 0.5, dg = 1) => +a.sort((x, y) => x - y)[Math.floor(a.length * p)]?.toFixed(dg);
  o.pct = Math.round(100 * o.ok / o.n); o.kept = Math.round(100 * med(sp, 0.5, 2)); o.lag = med(lag, 0.5, 2); o.lag9 = med(lag, 0.9, 2); o.g = med(g); o.g9 = med(g, 0.9); o.by = Object.entries(o.by).sort().map(([a, b]) => a + ' ' + b.join('/')).join(', '); return o;
}
/** How much speed does a full circle need? Lowest shot speed (m/s) that takes you 300° round, for webs of several lengths. */
export function circleNeeds(cfg) {
  return [[12, 40], [18, 45], [25, 45], [35, 40]].map(([dist, pitch]) => { for (let sp = 6; sp <= 30; sp += 2) if (circle(cfg, { dist, pitch, sp, vy: -4 }).around >= 300) return sp; return 99; });
}
if (process.argv[1]?.endsWith('v62cases.mjs')) { const { CONFIG } = await import('../src/config.js'); console.log(humanCuts(CONFIG), circleNeeds(CONFIG)); }
