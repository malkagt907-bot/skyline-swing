// How does a shot monkey fall? Real guns, real shots, measured on the drawn skin.  node tests/hitProbe.mjs
// thick = thickness of the drawn chest / belly / head (front to back, along the part's own axis) lying against standing; long = longest stretched edge of the skin.
import { rigs, tris } from './folkRigs.mjs'; import { createCombat } from '../src/weapons/combat.js'; import { CONFIG } from '../src/config.js';
const F = CONFIG.featureValues, dt = 1 / 120;
export function range(name, over = {}) {
  const { rig, w } = rigs[name], size = 0.9 * w.fit, log = [], f = { ...F.folkDoll, ...F.folkHeavy, ...F.folkStay, ...over }; let s = 7; const random = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const c = createCombat({ boxes: [], sizes: {}, on: (e) => log.push(e), random, drop: CONFIG.weapons.drop, floor: 0, doll: f, blade: { ...F.folkBlade, ...F.folkStab, ...F.folkBlood }, hands: F.folkGrab }); if (!process.env.OLD) Object.assign(c.bodies.how, { collapse: F.folkCollapse, curl: F.folkCurl, rise: F.folkRise, flee: F.folkFlee });
  const n = c.addNpc({ name, x: 0, z: 0, h: w.height * size, yaw: 0, rig, size }); return { c, n, size, log, H: c.createHand(), rig };
}
/** The gun at distance far, from the angle dir (0 = from its front), shoots for `sec`, aimed at height y (of the standing monkey). gap = s between two pulls of the trigger. each() after every step. */
export function fire(r, gun, dir = 0, far = 4, sec = 0.6, y = 0.62, each = () => {}, after = 3, low = null) {
  const { c, n, H } = r; if (H.name !== gun) H.take(gun); const px = Math.sin(dir) * far, pz = Math.cos(dir) * far; let t = 0;
  for (; t < sec + after; t += 1 / 60) { const tx = low ? n.body.com.x : 0, tz = low ? n.body.com.z : 0, a = Math.atan2(px - tx, pz - tz), e = Math.atan2((low || y * n.h) - 0.9, Math.hypot(px - tx, pz - tz)), aim = { x: -Math.sin(a) * Math.cos(e), y: Math.sin(e), z: -Math.cos(a) * Math.cos(e) }, q = { x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) }; H.update(1 / 60, { x: px, y: 0.9, z: pz }, q, t < sec && Math.floor(t * 60) % 8 < 5 || t < sec && H.W.mode === 'auto', aim); c.step(dt); each(t); c.step(dt); each(t + dt); }
}
const quant = (a, k) => a[Math.floor((a.length - 1) * k)];
/** Skin as drawn now, metres. */
export function drawn(r) { const b = r.n.body, S = rigs[r.n.name].skin(b.draw(new Float32Array(b.bones * 24), 0, 0, 0)); for (let i = 0; i < S.length; i++) S[i] *= b.size; return S; }
export function standing(r) { const S = rigs[r.n.name].skin(r.rig.bones({ row: r.rig.idle }).slice()); for (let i = 0; i < S.length; i++) S[i] *= r.size; return S; }
/** Size of chest, belly and head: the points that hang on that part, in three own directions: the smallest one that a real body of points has (Jacobi on their spread). */
export function thick(r, S) {
  const { bone, wei } = rigs[r.n.name], d = r.rig.d, out = {}; for (const [k, i] of [['belly', 0], ['chest', 1], ['head', 2]]) {
    const P = []; for (let v = 0; v < bone.length / 4; v++) { let w = 0; for (let j = 0; j < 4; j++) { const b = bone[v * 4 + j], p = b === r.rig.B ? 0 : b === d.bone[1] ? 1 : d.of[b]; if (p === i || i === 0 && b === r.rig.B) w += wei[v * 4 + j]; } if (w > 150) P.push([S[v * 3], S[v * 3 + 1], S[v * 3 + 2]]); }
    const m = [0, 1, 2].map((a) => P.reduce((s, p) => s + p[a], 0) / P.length); let best = 9; for (let a = 0; a < 40; a++) for (let e = 0; e < 20; e++) { const A = a / 40 * Math.PI * 2, E = e / 20 * Math.PI / 2, u = [Math.cos(A) * Math.cos(E), Math.sin(E), Math.sin(A) * Math.cos(E)], L = P.map((p) => (p[0] - m[0]) * u[0] + (p[1] - m[1]) * u[1] + (p[2] - m[2]) * u[2]).sort((x, y) => x - y); best = Math.min(best, quant(L, 0.98) - quant(L, 0.02)); } out[k] = best; }
  return out;
}
/** Height of the whole lying body over the floor. */
export const tall = (S) => { let y = 0; for (let i = 1; i < S.length; i += 3) y = Math.max(y, S[i]); return y; };
/** Longest growth of one edge of the skin, m. */
export function stretch(r, S, S0) { let e = 0, at = 0; const T = tris[r.n.name]; const L = (s, a, b) => Math.hypot(s[a * 3] - s[b * 3], s[a * 3 + 1] - s[b * 3 + 1], s[a * 3 + 2] - s[b * 3 + 2]); for (let i = 0; i < T.length; i += 3) for (let k = 0; k < 3; k++) { const a = T[i + k], b = T[i + (k + 1) % 3], g = L(S, a, b) - Math.max(L(S0, a, b), L(rigs[r.n.name].pos, a, b) * r.size); if (g > e) { e = g; at = a; } } return { e, at }; }
if (process.argv[1].endsWith('hitProbe.mjs')) for (const name of Object.keys(rigs)) for (const [gun, sec, far] of [['glock', 1.6, 3], ['ak47', 0.8, 5], ['pump_shotgun', 0.4, 3], ['desert_eagle', 1.2, 3]]) for (const dir of [0, 1.5, 3.1]) {
  const r = range(name), S0 = standing(r), a = thick(r, S0); let down = null, lie = null, top = 0, way = 0, first = null; fire(r, gun, dir, far, sec, gun === 'ak47' || gun === 'glock' ? 0.62 : 0.5, (t) => { const n = r.n; if (n.state === 'gone') return; if (n.state !== 'stand' && first === null) first = t; if (first !== null) { way = Math.max(way, Math.hypot(n.body.com.x, n.body.com.z)); top = Math.max(top, n.body.com.y); if (down === null && n.body.P[7] < 0.33 * n.h && n.body.P[4] < 0.33 * n.h) down = t - first; if (lie === null && !n.body.awake) lie = t - first; } });
  if (first === null) { console.log(name, gun, dir, 'stands, hp', r.n.hp.toFixed(0)); continue; } r.n.body.see(); const S = drawn(r), b = thick(r, S), g = stretch(r, S, S0); console.log(name.padEnd(12), gun.padEnd(13), dir.toFixed(1), 'way', way.toFixed(2), 'top', top.toFixed(2), 'down', down?.toFixed(2), 'still', lie?.toFixed(2), 'thick', ['chest', 'belly', 'head'].map((k) => `${k} ${(b[k] * 100).toFixed(0)}/${(a[k] * 100).toFixed(0)}`).join(' '), 'height', tall(S).toFixed(2), 'stretch', g.e.toFixed(3));
}
