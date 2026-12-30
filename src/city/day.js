// The clock of the city. PURE (no three.js). One whole day = 2 hours of playing: 1.5 hours of light (05:30 - 20:30 on the town clock), half an hour of night.
export const DAY = { seconds: 7200, light: 5400, dawn: 5.5, dusk: 20.5, start: 9 };
const RISE = 5.6, SET = 19.6;
/** Town clock hours that pass in one second of playing, at hour h. */
export const rate = (h) => { const L = DAY.dusk - DAY.dawn; return h >= DAY.dawn && h < DAY.dusk ? L / DAY.light : (24 - L) / (DAY.seconds - DAY.light); };
/** hour + dt seconds of playing (speed = how many times faster). */
export function pass(h, dt, speed = 1) { let s = dt * speed; for (let i = 0; s > 1e-9 && i < 50; i++) { const day = h >= DAY.dawn && h < DAY.dusk, end = day ? DAY.dusk : h < DAY.dawn ? DAY.dawn : 24, r = rate(h), need = (end - h) / r; if (s < need) return h + s * r; s -= need; h = end >= 24 ? 0 : end; } return h; }
// hour, light of the sun (or moon), light from the sky, light from the ground, sky: top, middle, horizon. Colours are linear.
const NOON = [[0.95, 0.8265, 0.6365], [0.47, 0.57, 0.70], [0.40, 0.37, 0.32], [0.065, 0.30, 0.72], [0.20, 0.53, 0.86], [0.521, 0.768, 0.888]];
const NIGHT = [[0.13, 0.19, 0.34], [0.115, 0.165, 0.31], [0.070, 0.082, 0.135], [0.005, 0.011, 0.046], [0.012, 0.030, 0.095], [0.032, 0.062, 0.140]];
const KEYS = [
  [0, ...NIGHT], [4.3, ...NIGHT],
  [5.2, [0, 0, 0], [0.15, 0.19, 0.32], [0.10, 0.10, 0.14], [0.02, 0.05, 0.17], [0.10, 0.14, 0.31], [0.44, 0.27, 0.28]],
  [6.2, [0.55, 0.27, 0.12], [0.29, 0.32, 0.44], [0.25, 0.21, 0.20], [0.05, 0.16, 0.44], [0.30, 0.36, 0.57], [0.95, 0.55, 0.35]],
  [7.6, [0.92, 0.66, 0.42], [0.42, 0.48, 0.60], [0.36, 0.32, 0.27], [0.06, 0.25, 0.63], [0.23, 0.48, 0.77], [0.72, 0.72, 0.68]],
  [9.5, ...NOON], [15.5, ...NOON],
  [17.6, [0.98, 0.68, 0.39], [0.43, 0.49, 0.60], [0.38, 0.33, 0.27], [0.06, 0.25, 0.63], [0.24, 0.47, 0.75], [0.80, 0.70, 0.58]],
  [18.9, [0.80, 0.37, 0.15], [0.35, 0.33, 0.43], [0.31, 0.23, 0.20], [0.06, 0.14, 0.40], [0.40, 0.31, 0.46], [1.0, 0.50, 0.24]],
  [19.8, [0, 0, 0], [0.21, 0.21, 0.35], [0.14, 0.12, 0.16], [0.02, 0.05, 0.20], [0.17, 0.14, 0.32], [0.64, 0.26, 0.24]],
  [20.8, ...NIGHT], [24, ...NIGHT],
];
const ROOMS = [[0, 0.26], [2, 0.17], [4.5, 0.15], [6.2, 0.34], [7.4, 0.05], [17.5, 0.06], [20, 0.40], [22.5, 0.38], [24, 0.26]];
const LAMPS = [[0, 1], [5.3, 1], [6.3, 0], [18.4, 0], [19.5, 1], [24, 1]];
const lerp = (a, b, t) => a + (b - a) * t, ease = (t) => t * t * (3 - 2 * t), at = (K, h) => { let i = 0; while (i + 2 < K.length && h >= K[i + 1][0]) i++; return [K[i], K[i + 1], Math.min(1, Math.max(0, (h - K[i][0]) / (K[i + 1][0] - K[i][0])))]; }, one = (K, h) => { const [a, b, t] = at(K, h); return lerp(a[1], b[1], t); };
const unit = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
export const MOON = unit([0.42, 0.72, 0.55]);
/** Where the sun stands: up in the east (+x), over the south (+z), down in the west. */
export const sunAt = (h) => { const u = ((h - RISE) / (SET - RISE)) * Math.PI; return unit([Math.cos(u), Math.sin(u) * 0.95, 0.42]); };
/** Everything the paint needs at hour h. dir = where the light comes from: the sun, or the moon (they change places in a moment without either). */
export function lookAt(h) {
  const [a, b, t] = at(KEYS, h), k = ease(t), C = [1, 2, 3, 4, 5, 6].map((i) => a[i].map((v, n) => lerp(v, b[i][n], k))), day = h > 5.2 && h < 19.8, sun = sunAt(h), full = (c) => [0, 1, 2].map((n) => c[1][n] + c[0][n] * 0.8), F = full(NOON);
  return { hour: h, day, sun, dir: day ? sun : MOON, light: C[0], sky: C[1], ground: C[2], top: C[3], mid: C[4], low: C[5], tone: full(C).map((v, n) => v / F[n]), lamps: one(LAMPS, h), rooms: one(ROOMS, h), stars: Math.max(0, 1 - Math.max(0, C[4][1] - 0.03) / 0.09) };
}
/** Direction for the shadow picture: never so flat that shadows get endless. */
export const shadowDir = (d) => unit([d[0], Math.max(d[1], 0.16), d[2]]);
export const clock = (h) => { const m = Math.floor(h * 60) % 1440; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
