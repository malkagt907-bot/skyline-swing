// Makes sounds/hits/*.mp3: node sounds/build-hits.cjs <raw> (from the project folder). <raw> = folder with w1raw/ (our own earlier recordings, not in the repo); sounds/takes* are the same kind.
// Every file = pieces of our own recordings (cut, pitch, filter, volume) + a low, dull body made here from noise. Nothing comes from another game or from a video.
const fs = require('fs'), { execFileSync } = require('child_process'), RAW = process.argv[2], OUT = 'sounds/hits', SR = 44100; fs.mkdirSync(OUT, { recursive: true });
const cache = {}, load = (f) => cache[f] ??= (() => { const b = execFileSync('ffmpeg', ['-v', 'error', '-i', f.startsWith('takes') ? `sounds/${f}.mp3` : `${RAW}/w1raw/${f}.1.mp3`, '-ac', '1', '-ar', '44100', '-f', 'f32le', '-'], { maxBuffer: 1 << 28 }); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); })();
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
/** Filter: type lp / hp, 12 dB per octave. */
function f(x, type, hz, q = 0.707) { const w = 2 * Math.PI * hz / SR, c = Math.cos(w), a = Math.sin(w) / 2 / q, k = type === 'lp' ? 1 - c : 1 + c, b0 = k / 2, b1 = type === 'lp' ? k : -k, a0 = 1 + a; let x1 = 0, x2 = 0, y1 = 0, y2 = 0; return x.map((v) => { const y = (b0 * v + b1 * x1 + b0 * x2 + 2 * c * y1 - (1 - a) * y2) / a0; x2 = x1; x1 = v; y2 = y1; return (y1 = y); }); }
const peak = (x) => x.reduce((m, v) => Math.max(m, Math.abs(v)), 1e-9), norm = (x, p = 1) => { const k = p / peak(x); return x.map((v) => v * k); };
/** A piece of a recording from t s on, len s long: rate = pitch, lp / hp = filters, out = share that fades out. Loudest point = 1. */
function p(name, t, len, { rate = 1, lp, hp, out = 0.5, inn = 0.002 } = {}) {
  const d = load(name), a = Math.round(t * SR), L = Math.round(len * SR); let o = new Float32Array(L); for (let i = 0; i < L; i++) { const q = a + i * rate, j = q | 0; if (j + 1 >= d.length) break; o[i] = d[j] * (1 - q + j) + d[j + 1] * (q - j); }
  if (hp) o = f(o, 'hp', hp); if (lp) o = f(f(o, 'lp', lp), 'lp', lp); const F = Math.round(out * L), I = Math.round(inn * SR); for (let i = 0; i < F; i++) o[L - 1 - i] *= Math.sin(i / F * Math.PI / 2) ** 2; for (let i = 0; i < I; i++) o[i] *= i / I; return norm(o);
}
/** The weight of a body: rough low noise lo..hi Hz, full after `up` s, held, gone at `end`. */
function mass(lo, hi, up, hold, end) { let x = new Float32Array(Math.round(end * SR)).map(() => rnd() * 2 - 1); x = f(f(f(f(x, 'lp', hi), 'lp', hi), 'hp', lo), 'hp', lo); return norm(x.map((v, i) => { const t = i / SR; return v * (t < up ? Math.sin(t / up * Math.PI / 2) : Math.exp(-(((t - up) / hold) ** 1.6)) * Math.min(1, (end - t) / 0.05)); })); }
/** Short rattle / rustle: noise in a band with an uneven swell. */
function rustle(lo, hi, len) { let x = new Float32Array(Math.round(len * SR)).map(() => rnd() * 2 - 1); x = f(f(f(x, 'lp', hi), 'hp', lo), 'hp', lo); const n = 9, e = Array.from({ length: n + 1 }, () => 0.35 + 0.65 * rnd()); return norm(x.map((v, i) => { const u = i / x.length, k = u * n, j = k | 0; return v * Math.sin(Math.PI * Math.min(1, u * 1.5 + 0.02) ** 0.8) ** 1.3 * (1 - u) ** 0.7 * (e[j] * (1 - k + j) + e[Math.min(n, j + 1)] * (k - j)); })); }
const mix = (len, ...l) => { const o = new Float32Array(Math.round(len * SR)); for (const [t, g, x] of l) { const a = Math.round(t * SR); for (let i = 0; i < x.length && a + i < o.length; i++) o[a + i] += x[i] * g; } const F = Math.round(0.03 * SR); for (let i = 0; i < F; i++) o[o.length - 1 - i] *= i / F; return o; };
const files = {}, add = (id, top, ...takes) => takes.forEach((x, i) => { files[`${id}_${i + 1}`] = norm(x, top); });

const FALL = ['fallB', 3.925], CLOTH = [['umb_hit', 4.97], ['umb_hit', 3.22], ['punch', 2.5]], SLEDGE = [0.61, 2.64, 4.37];
add('body_soft', 0.62, ...[0, 1, 2].map((i) => mix(0.36, [0, 0.8, p(...FALL, 0.2, { rate: [1, 0.9, 1.08][i], lp: 2200 })], [0.002, 0.75, mass(62, [175, 160, 190][i], 0.018, [0.12, 0.135, 0.11][i], 0.34)], [0.004, 0.36, p(...CLOTH[i], 0.3, { lp: 2600, hp: 150 })])));
add('body_hard', 0.85, ...[0, 1, 2].map((i) => mix(0.44, [0, 0.75, p('sledge_hit', SLEDGE[i], 0.24, { rate: 0.92, lp: 1000, hp: 45 })], [0, 0.5, p(...FALL, 0.2, { rate: [0.85, 0.78, 0.92][i], lp: 2000 })], [0.002, 0.85, mass(56, [165, 150, 180][i], 0.016, [0.15, 0.165, 0.14][i], 0.42)], [0.006, 0.34, p(...CLOTH[(i + 1) % 3], 0.32, { lp: 2800, hp: 150 })])));
add('body_limb', 0.5, ...[0, 1, 2].map((i) => mix(0.24, [0, 0.8, p(...FALL, 0.13, { rate: [1.35, 1.22, 1.5][i], lp: 2000 })], [0.002, 0.4, mass(90, [240, 220, 260][i], 0.012, 0.06, 0.2)], [0.003, 0.28, p(...CLOTH[(i + 2) % 3], 0.18, { lp: 1800, hp: 200 })])));
add('floor_grass', 0.4, ...['takes7/grass2', 'takes7/grass4'].map((n, i) => mix(0.3, [0, 1, p(n, 0.15, 0.28, { lp: 5000, rate: 0.85 })], [0, 0.5, mass(80, 200, 0.02, 0.07, 0.2)], [0.02, 0.3, rustle(900, 4500, 0.25)])));
add('floor_stone', 0.4, ...[['takes5/concrete-1', 0.13], ['takes5/concrete-2', 0.2]].map(([n, t]) => mix(0.24, [0, 1, p(n, t, 0.2, { lp: 2600, rate: 0.8 })], [0.03, 0.12, rustle(1200, 3500, 0.2)])));
add('floor_wood', 0.5, ...[['takes3/wood-2', 0.14, 0.75], ['takes5/crate-2', 0.03, 0.8]].map(([n, t, rate]) => mix(0.3, [0, 1, p(n, t, 0.26, { rate, lp: 1300 })])));
add('floor_metal', 0.45, ...[1, 0.88].map((rate) => mix(0.5, [0, 1, p('takes5/sheetmetal-1', 0.04, 0.46, { rate: 0.6 * rate, lp: 1500, out: 0.8 })])));

const METAL = [0.98, 1.21], TOCK = [['clash_soft', 1.81], ['clash_soft', 3.71], ['clash_soft', 5.53]];
add('drop_blade', 0.5, ...[[0, 1], [0, 0.93], [0, 1.07]].map(([m, r], i) => mix(0.14, [0, 1, p('land_metal', METAL[m], 0.13, { rate: 0.8 * r, lp: 6500, out: 0.85 })], [0, 0.35, p(...TOCK[i], 0.06, { rate: 1.3, lp: 4000 })], [[0.052, 0.06, 0.046][i], 0.35, p('land_metal', METAL[m], 0.07, { rate: 0.88 * r, lp: 6000, out: 0.8 })])));
add('drop_wood', 0.62, ...TOCK.map((x, i) => mix(0.3, [0, 1, p(...x, 0.12, { rate: 0.72, lp: 2600 })], [[0.11, 0.13, 0.095][i], 0.38, p(...TOCK[(i + 1) % 3], 0.09, { rate: 0.84, lp: 2400 })], [[0.19, 0.21, 0.165][i], 0.16, p(...x, 0.08, { rate: 0.9, lp: 2200 })])));
const IRON = [['clash_metal', 2.28], ['clash_metal', 5.3], ['clash_metal', 2.28]];
add('drop_gun', 0.66, ...IRON.map((x, i) => mix(0.34, [0, 0.8, p(...x, 0.14, { rate: [0.78, 0.72, 0.7][i], lp: 2600, out: 0.85 })], [0, 0.6, mass(85, 230, 0.006, 0.045, 0.14)], [0, 0.4, p(...TOCK[i], 0.08, { rate: 0.8, lp: 2600 })], [[0.085, 0.1, 0.075][i], 0.3, p('land_metal', 0.98, 0.1, { rate: 0.5, lp: 3500, out: 0.8 })], [[0.16, 0.14, 0.18][i], 0.25, p(...x, 0.1, { rate: 0.95, lp: 3000, out: 0.8 })])));
add('drop_metal', 0.62, ...IRON.map((x, i) => mix(0.42, [0, 1, p(...x, 0.36, { rate: [0.95, 0.9, 1.04][i], lp: 3800, out: 0.9 })], [0, 0.35, mass(100, 260, 0.005, 0.035, 0.1)], [[0.12, 0.14, 0.1][i], 0.3, p(...x, 0.2, { rate: 1.1, lp: 3800, out: 0.9 })])));
add('drop_soft', 0.45, ...[0, 2].map((i) => mix(0.2, [0, 1, p(...FALL, 0.1, { rate: 1.7, lp: 1600 })], [0, 0.4, p(...TOCK[i], 0.07, { rate: 0.8, lp: 1600 })], [0.004, 0.2, p(...CLOTH[i], 0.14, { lp: 2500, hp: 250 })])));

add('body_tick', 0.5, ...[0.1, 1.45, 4.48].map((t, i) => mix(0.13, [0, 0.8, p('bullet_body', t, 0.11, { rate: 0.82, lp: 900, out: 0.8 })], [0, 0.55, p(...FALL, 0.08, { rate: 1.7 + 0.12 * i, lp: 1100, out: 0.8 })])));
add('blade_in', 0.5, ...[1.19, 4.41, 1.36].map((t, i) => mix(0.24, [0, 0.8, p('cknife_hit', t, 0.17, { rate: [1, 1, 0.94][i], lp: 2200 })], [0, 0.18, rustle(1400, 4500, 0.12)], [0.012, 0.45, p(...FALL, 0.09, { rate: 1.5, lp: 900 })])));
add('blade_out', 0.42, ...[0, 1, 2].map((i) => mix(0.26, [0, 0.6, rustle([1100, 1300, 1000][i], [3600, 4200, 3200][i], [0.22, 0.2, 0.24][i])], [0.02, 0.5, p(...CLOTH[i], 0.2, { rate: 1.15, lp: 2200, hp: 200, inn: 0.03 })])));
add('blade_tock', 0.62, ...[[0.56, 1], [3.56, 1], [0.56, 0.9]].map(([t, rate], i) => mix(0.17, [0, 1, p('stickB', t, 0.12, { rate, lp: 3200, out: 0.8 })], [0.015, 0.2, p(...TOCK[i], 0.08, { rate: 0.7, lp: 1800 })])));
add('grab_cloth', 0.36, ...[0, 1, 2].map((i) => mix(0.2, [0, 0.55, rustle([700, 800, 600][i], [3000, 3400, 2800][i], [0.17, 0.15, 0.19][i])], [0, 0.45, p(...CLOTH[i], 0.16, { lp: 1800, hp: 150, inn: 0.015 })])));

let sum = 0; for (const n in files) { const x = files[n], w = `${OUT}/${n}.mp3`; execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', '44100', '-ac', '1', '-i', '-', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', '96k', w], { input: Buffer.from(x.buffer, x.byteOffset, x.byteLength) }); sum += fs.statSync(w).size; }
console.log(Object.keys(files).length, 'files', Math.round(sum / 1000), 'kB');
