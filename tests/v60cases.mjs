// v60 probe: the SHAPE of the flight. In every reference clip (docs/VIDEO_ANALYSIS_v60_swing_shape.md) a swing goes from roof
// height down close to the street and up again; v59 only went 4 m up and down on a web, at one constant speed, however good its other numbers were.
import { fly } from './v56cases.mjs';
const med = (a) => a.length ? +[...a].sort((x, y) => x - y)[a.length >> 1].toFixed(1) : 0;
/** Tops and bottoms of a flight (at least `h` metres apart). */
export function waves(y, h = 2) {
  const e = []; let hi = 0, lo = 0, dir = 0;
  for (let i = 1; i < y.length; i++) {
    if (y[i] > y[hi]) hi = i; if (y[i] < y[lo]) lo = i;
    if (dir >= 0 && y[hi] - y[i] > h) { e.push({ i: hi, y: y[hi], top: true }); dir = -1; lo = i; } else if (dir <= 0 && y[i] - y[lo] > h) { e.push({ i: lo, y: y[lo], top: false }); dir = 1; hi = i; }
  }
  return e;
}
export function shape(cfg, N = 40, opt = {}) {
  const fall = [], rise = [], low = [], down = [], up = [], gain = [];
  for (let k = 0; k < N; k++) {
    const L = []; fly(cfg, k * 6007 + 3, { hold: [1.5, 3], gap: [0.3, 1], ...opt, log: L });
    const y = L.map((l) => +l.match(/ y(-?[\d.]+)/)[1]), v = L.map((l) => l.match(/ v(-?[\d.]+),(-?[\d.]+),(-?[\d.]+)/).slice(1).map(Number)), sp = v.map((q) => Math.hypot(...q)), e = waves(y);
    for (let i = 1; i < e.length; i++) { const a = e[i - 1], b = e[i], s = v.slice(a.i, b.i + 1).map((q) => q[1]); if (b.top) { rise.push(b.y - a.y); up.push(Math.max(...s)); } else { fall.push(a.y - b.y); down.push(-Math.min(...s)); low.push(b.y); gain.push(sp[b.i] - sp[a.i]); } }
  }
  return { swings: rise.length, fall: med(fall), rise: med(rise), down: med(down), up: med(up), low: med(low), gain: med(gain), bigPct: rise.length ? Math.round(100 * rise.filter((q) => q > 10).length / rise.length) : 0 };
}
if (process.argv[1]?.endsWith('v60cases.mjs')) {
  const { CONFIG } = await import(process.argv[3] ? '../' + process.argv[3] : '../src/config.js'), o = process.argv[2] ? JSON.parse('{' + process.argv[2] + '}') : {};
  const c = { ...CONFIG, featureValues: { ...CONFIG.featureValues, trueWeb: { ...CONFIG.featureValues.trueWeb, ...o } } }, { flyLike } = await import('./v56cases.mjs');
  const f = flyLike(c, 60, { hold: [1.5, 3], gap: [0.3, 1] }), g = flyLike(c, 60, { hold: [1.5, 4], gap: [0.3, 0.9], skill: 0.6 });
  console.log((process.argv[2] || 'now').slice(0, 150), '\n  ', JSON.stringify(shape(c)), '\n   timed release', JSON.stringify(shape(c, 40, { hold: [1.5, 4], skill: 0.6 })), '\n   fwd', f.fwd, 'hits', f.hits, 'street', f.street, 'jolt', f.jolt, 'whip', f.whipPct, 'y', f.y, '| timed: fwd', g.fwd, 'hits', g.hits, 'street', g.street, 'jolt', g.jolt, 'y', g.y);
}
