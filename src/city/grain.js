// The close-up layer: what a surface is made of, seen from an arm's length. The big pictures have 512 points per side, which is soft right in front of your eyes;
// twice as big pictures would cost the Quest over 300 MB. So one small picture with four kinds of grain is laid over them, only where a big picture is stretched (material.js, GRAIN).
// PURE (no three.js). Channels: 0 stone (pores, grit), 1 fibre (wood, along U), 2 blades (grass, leaves), 3 brush (paint, plaster, cloth). 4 = fibre along V (bark).
import { TILE, TILE_NAMES } from '../island/tiles.js';
const STONE = 0, WOOD = 1, BLADE = 2, BRUSH = 3, BARK = 4;
/** tile: [kind, strength]; what is not named here gets a little brush, pictures and glass get nothing. */
const KIND = {
  asphalt: [STONE, 0.62], roadlines: [STONE, 0.5], roadmarks: [STONE, 0.5], zebra: [STONE, 0.5], curb: [STONE, 0.42], sidewalk: [STONE, 0.4], pave: [STONE, 0.42], cobble: [STONE, 0.42], concrete: [STONE, 0.4], stone: [STONE, 0.42], rock: [STONE, 0.55], sand: [STONE, 0.5], dirt: [STONE, 0.6], rooftar: [STONE, 0.6], rooftile: [STONE, 0.4], brick: [STONE, 0.5],
  wood: [WOOD, 0.6], lobby_plank: [WOOD, 0.55], crate: [WOOD, 0.55], bark: [BARK, 0.75], thatch: [WOOD, 0.6], rope: [WOOD, 0.4], grass: [BLADE, 0.75], grassedge: [BLADE, 0.75], pitch: [BLADE, 0.6], leaf: [BRUSH, 0.4], leaf_big: [BRUSH, 0.4], palm: [BRUSH, 0.4], blossom: [BRUSH, 0.35],
  plaster: [BRUSH, 0.5], win_blank: [BRUSH, 0.5], stripe: [BRUSH, 0.4], lobby_rug: [BRUSH, 0.6], mural: [BRUSH, 0.3], metal: [BRUSH, 0.25], corrugated: [BRUSH, 0.25], garage: [BRUSH, 0.25], win_brick: [STONE, 0.45], win_arch: [STONE, 0.45], win_loft: [STONE, 0.45], win_stone: [STONE, 0.35], win_deco: [STONE, 0.35], car_tyre: [STONE, 0.25],
  car_paint: null, car_win: null, car_rim: null, car_bits: null, lobby_view: null, lobby_pics_a: null, lobby_pics_b: null, icons: null, dial: null, soon: null, vsign: null, bill_a: null, bill_b: null, win_glass: null, tw_teal: null, solar: null,
};
const BAY = /^(win_|tw_|shop_|door_|garage)/;
/** Per tile: how often the grain repeats inside one picture, kind, strength (negative = only on the wall, not on the window). */
export const grainTable = () => TILE_NAMES.map((n) => { const k = n in KIND ? KIND[n] : [BRUSH, 0.22], bay = BAY.test(n), m = bay ? 3 : TILE[n].m; return k ? [Math.max(1, Math.round(m / 0.75)), k[0], bay ? -k[1] : k[1]] : [1, 0, 0]; });

export function paintGrain(size = 512) {
  let q = 77; const r = () => ((q = (q * 1664525 + 1013904223) >>> 0) / 4294967296), N = size, M = N - 1, out = new Uint8Array(N * N * 4), F = [0, 1, 2, 3].map(() => new Float32Array(N * N));
  /** Soft noise that repeats: a x b cells. */
  const noise = (a, b) => { const g = Float32Array.from({ length: a * b }, () => r() - 0.5), s = (t) => t * t * (3 - 2 * t); return (x, y) => { const u = (x / N) * a, v = (y / N) * b, i = Math.floor(u), j = Math.floor(v), f = s(u - i), h = s(v - j), A = (k, l) => g[((j + l) % b) * a + ((i + k) % a)]; return (A(0, 0) * (1 - f) + A(1, 0) * f) * (1 - h) + (A(0, 1) * (1 - f) + A(1, 1) * f) * h; }; };
  const n1 = noise(40, 40), n2 = noise(128, 128), n3 = noise(256, 256), w1 = noise(5, 90), w2 = noise(12, 230), w3 = noise(3, 28), b1 = noise(26, 26), p1 = noise(22, 120), p2 = noise(120, 30), p3 = noise(256, 256);
  for (let y = 0, k = 0; y < N; y++) for (let x = 0; x < N; x++, k++) { F[0][k] = n1(x, y) * 0.35 + n2(x, y) * 0.5 + n3(x, y) * 0.55; F[1][k] = w1(x, y) * 0.7 + w2(x, y) * 0.75 + w3(x, y) * 0.35; F[2][k] = b1(x, y) * 0.3 - 0.1; F[3][k] = p1(x, y) * 0.55 + p2(x, y) * 0.3 + p3(x, y) * 0.35; }
  const dot = (f, x, y, R, v) => { for (let j = -Math.ceil(R); j <= R; j++) for (let i = -Math.ceil(R); i <= R; i++) { const d = Math.hypot(i, j) / R; if (d < 1) f[((y + j) & M) * N + ((x + i) & M)] += v * (1 - d * d); } };
  for (let i = 0; i < 620; i++) { const x = Math.floor(r() * N), y = Math.floor(r() * N), R = 1.6 + r() ** 3 * 5; if (i % 3) { dot(F[0], x, y, R, -0.55); dot(F[0], x + 1, y + Math.round(R), R * 0.7, 0.3); } else dot(F[0], x, y, R, 0.45); }      // pores with a lit edge, light grit
  for (let i = 0; i < 150; i++) { let x = r() * N, y = Math.floor(r() * N), l = 30 + r() * 110; for (; l > 0; l--, x++) { F[1][(y & M) * N + (Math.floor(x) & M)] -= 0.4 * Math.min(1, l / 20); if (r() < 0.04) y++; } }      // long dark pores of wood
  for (let i = 0; i < 5200; i++) { let x = r() * N, y = r() * N, a = r() * 6.283; const L = 14 + r() * 30, v = (i / 5200) * 0.55 - 0.18 + (r() - 0.5) * 0.35, bend = (r() - 0.5) * 0.05; for (let t = 0; t < L; t += 0.7) { x += Math.cos(a) * 0.7; y += Math.sin(a) * 0.7; a += bend; const w = 1.7 * (1 - t / L) + 0.4; for (let d = -w; d <= w; d += 0.7) { const k = (Math.floor(y + Math.cos(a) * d) & M) * N + (Math.floor(x - Math.sin(a) * d) & M); F[2][k] = v + (t / L) * 0.22 + (Math.abs(d) < 0.5 ? 0.06 : 0); } } }      // blades lying over each other, lighter tips
  F.forEach((f, c) => { let m = 0, s = 0; for (const v of f) m += v; m /= f.length; for (const v of f) s += (v - m) ** 2; s = Math.sqrt(s / f.length); for (let k = 0; k < f.length; k++) out[k * 4 + c] = Math.max(0, Math.min(255, 127.5 + ((f[k] - m) / s) * 42)); });      // mean 0.5: from afar it changes nothing
  return { size: N, data: out };
}
