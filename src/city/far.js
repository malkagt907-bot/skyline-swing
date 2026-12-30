// Far cities across the water, where the bridges land: a low green shore and pale towers. Scenery only (except the landings).
import { rng, BRIDGES, RAIL } from './layout.js';
const PALE = [0xb9cbdc, 0xc9d5df, 0xaac0d6, 0xd3d6da, 0xbfd0d4, 0xd8d2cc], TILES = ['win_glass', 'win_office', 'win_stone'];
const CITIES = [
  { x: -160, z: -1540, ax: 'x', out: [0, -1], half: 620, deep: 380, n: 59 },
  { x: -1500, z: 0, ax: 'z', out: [-1, 0], half: 640, deep: 360, n: 63 },
  { x: 1500, z: 0, ax: 'z', out: [1, 0], half: 640, deep: 360, n: 63 },
  { x: -900, z: 2420, ax: 'x', out: [0, 1], half: 420, deep: 300, n: 41 },
  { x: 950, z: 2340, ax: 'x', out: [0, 1], half: 420, deep: 300, n: 41 },
];
export function build(w) {
  const r = rng(91);
  CITIES.forEach((C, ci) => {
    // u along the shore, v inland
    const P = (u, v) => (C.ax === 'x' ? [C.x + u, C.z + C.out[1] * v] : [C.x + C.out[0] * v, C.z + u]);
    const H = C.half, D = C.deep, coast = [P(-H, 0), P(H, 0), P(H + 90, D * 0.35), P(H + 40, D * 0.8), P(H * 0.55, D), P(0, D * 1.12), P(-H * 0.6, D), P(-H - 60, D * 0.75), P(-H - 100, D * 0.3)];
    const mid = P(0, D / 2), b = w.base(mid[0], mid[1]);
    b.prism(coast, -6, -0.12, { c: 0xd9cfae, t: 'stone', top: { t: 'grass', c: 0xa9c49a }, shadow: false });
    for (let i = 0; i < 9; i++) { const [x, z] = P((i / 8 - 0.5) * H * 2.1 + (r() - 0.5) * 40, D * (0.72 + r() * 0.28)); b.blob(x, -2, z, 55 + r() * 50, 16 + r() * 30, 55 + r() * 40, { seg: 7, rings: 3, half: true, lump: 0.2, seed: i + ci, c: 0x9dbb9c, t: 'leaf', m: 30, shadow: false }); }
    for (let i = 0; i < C.n; i++) {
      const col = i % 2, u = ((i + r() * 0.8) / C.n - 0.5) * H * 2, v = 30 + col * 70 + r() * (D * 0.45), [x, z] = P(u, v);
      const tall = Math.exp(-((u / (H * 0.5)) ** 2)), h = 26 + r() * 46 + tall * (40 + r() * 95), s = 17 + r() * 17, d = 17 + r() * 17, c = PALE[Math.floor(r() * PALE.length)], kind = Math.floor(r() * 6);
      const o = { t: TILES[Math.floor(r() * 3)], c, bay: 9, floor: 9.6, shadow: false }, roof = { t: 'plain', c, shadow: false };
      const block = (y0, y1, sx, sz) => { b.facadeBox(x - sx / 2, z - sz / 2, x + sx / 2, z + sz / 2, y0, y1, o); b.quad([x - sx / 2, y1, z + sz / 2], [x + sx / 2, y1, z + sz / 2], [x + sx / 2, y1, z - sz / 2], [x - sx / 2, y1, z - sz / 2], roof); };
      if (kind === 0) block(-0.2, h, s, d);
      else if (kind === 1) { block(-0.2, h * 0.65, s, d); block(h * 0.65, h, s * 0.62, d * 0.62); }
      else if (kind === 2) { block(-0.2, h * 0.8, s, d); b.cyl(x, h * 0.8, z, Math.min(s, d) * 0.55, 0.5, h * 0.22 + 8, { seg: 4, c, cap: '', shadow: false }); }
      else if (kind === 3) { const R = Math.min(s, d) * 0.55; b.cyl(x, -0.2, z, R, R * 0.92, h, { seg: 8, t: 'win_office', c, m: 1, bays: 8, cap: 't', top: roof, shadow: false }); b.blob(x, h - 0.2, z, R * 0.9, R * 0.6, R * 0.9, { seg: 6, rings: 2, half: true, c, shadow: false }); }
      else if (kind === 4) { block(-0.2, h * 0.5, s * 1.3, d * 0.8); block(h * 0.5, h * 0.82, s * 0.9, d * 0.7); block(h * 0.82, h, s * 0.45, d * 0.45); b.box(x, h, z, 2.6, 14, 2.6, { ...roof, no: 'b' }); }
      else { block(-0.2, h, s * 0.72, d * 0.72); b.box(x, h, z, s * 0.5, 6, d * 0.5, { ...roof, no: 'b' }); }
    }
  });
  // ---- where the bridges land
  for (const br of BRIDGES) {
    if (br.rail) {
      const x = br.c, z = br.to, b = w.base(x, z - 20);
      b.box(x, -0.3, z - 8, 12, RAIL.y + 0.25, 16, { t: 'stone', c: 0xc9bca2 }); w.solid(x - 6, -0.3, z - 16, x + 6, RAIL.y - 0.05, z, 'landing');
      b.box(x, RAIL.y, z - 13, 14, 9, 5, { t: 'win_stone', c: 0xd3d6da, uv: [0, 0, 4, 2] });
      continue;
    }
    const x0 = br.to, x1 = br.to + br.dir * 60, b = w.base((x0 + x1) / 2, br.c), a = Math.min(x0, x1), e = Math.max(x0, x1);
    b.quad([a, -0.02, br.c + 9.6], [e, -0.02, br.c + 9.6], [e, -0.02, br.c - 9.6], [a, -0.02, br.c - 9.6], { t: 'asphalt', c: 0x8d8f96 });
    w.solid(a, -6, br.c - 11.6, e, -0.02, br.c + 11.6, 'landing');
  }
}
