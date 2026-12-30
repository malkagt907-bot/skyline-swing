// Street lamps of the big city: a slim fluted post with two curved arms and round milk-glass globes; one globe in the park. They replace the island's lamps by name.
// lamps.js (GLOW) holds the light: keep the height of the globes the same there.
const P = Math.PI * 2, IRON = { t: 'metal', c: 0x35504e }, DARK = { t: 'metal', c: 0x263b3b }, BRASS = { t: 'metal', c: 0xd9a950 }, GLASS = { c: 0xffeecb, glow: 0.95 };
/** Globe hanging or standing with a cap over it and a small cup under it. */
const globe = (b, x, y, r, seg, rings) => b.blob(x, y, 0, r, r * 1.06, r, { ...GLASS, seg, rings });
const cap = (b, x, y, r) => { b.lathe(x, y, 0, [[r * 0.98, r * 0.42], [r * 0.9, r * 0.66], [r * 0.5, r * 0.98], [r * 0.2, r * 1.14], [r * 0.16, r * 1.36]], { seg: 12, ...DARK }); b.lathe(x, y, 0, [[0.001, -r * 1.3], [r * 0.16, -r * 1.2], [r * 0.12, -r * 1.08], [r * 0.42, -r * 0.94]], { seg: 10, ...BRASS }); };
const foot = (b, k = 1) => { b.lathe(0, 0, 0, [[0.34 * k, 0], [0.34 * k, 0.12], [0.27 * k, 0.17], [0.25 * k, 0.4], [0.19 * k, 0.5], [0.145 * k, 0.62], [0.13 * k, 1.05], [0.175 * k, 1.1], [0.175 * k, 1.16], [0.1 * k, 1.22]], { seg: 12, ...IRON, ao0: 0.6 }); b.lathe(0, 1.1, 0, [[0.18 * k, 0], [0.185 * k, 0.03], [0.18 * k, 0.06]], { seg: 12, ...BRASS }); };
export function prefabs(w) {
  const arm = (s, n) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n, a = Math.PI * u; return [s * (0.62 * (1 - Math.cos(a)) / 2), 4.42 + 0.62 * Math.sin(a * 0.82), 0]; });
  w.prefab('lamp', {
    base(b) { b.lathe(0, 0, 0, [[0.16, 0], [0.09, 1.2], [0.065, 4.6]], { seg: 6, ...IRON }); for (const s of [-1, 1]) { b.tube(arm(s, 4), 0.034, { seg: 4, ...IRON }); globe(b, s * 0.62, 4.42, 0.24, 9, 6); } },
    near(b) {
      foot(b); for (let i = 0; i < 6; i++) { const a = (i / 6) * P; b.bar([Math.cos(a) * 0.082, 1.2, Math.sin(a) * 0.082], [Math.cos(a) * 0.062, 4.3, Math.sin(a) * 0.062], 0.022, { ...IRON, ends: false }); }
      b.lathe(0, 4.26, 0, [[0.07, 0], [0.13, 0.05], [0.13, 0.1], [0.07, 0.16], [0.06, 0.5], [0.1, 0.56], [0.03, 0.66], [0.075, 0.78], [0.055, 0.88], [0.001, 1.0]], { seg: 10, ...IRON }); b.blob(0, 5.06, 0, 0.075, 0.075, 0.075, { seg: 8, rings: 5, ...BRASS });
      for (const s of [-1, 1]) { cap(b, s * 0.62, 4.42, 0.24); b.tube(Array.from({ length: 12 }, (_, i) => { const a = 0.5 + i * 0.5, r = 0.15 - i * 0.0105; return [s * (0.24 + Math.cos(a) * r), 4.62 + Math.sin(a) * r, 0]; }), 0.017, { seg: 4, ...BRASS }); }
    },
    far(b) { b.cyl(0, 0, 0, 0.12, 0.08, 4.8, { seg: 3, cap: '', c: 0x35504e }); for (const s of [-1, 1]) b.blob(s * 0.62, 4.42, 0, 0.27, 0.27, 0.27, { seg: 4, rings: 3, c: 0xffeecb, glow: 0.8 }); },
    solids: [[-0.13, 0, -0.13, 0.13, 5, 0.13], [-0.86, 4.15, -0.24, 0.86, 4.72, 0.24]],
  });
  w.prefab('lamp_park', {
    base(b) { b.lathe(0, 0, 0, [[0.13, 0], [0.07, 1], [0.055, 3]], { seg: 6, ...IRON }); globe(b, 0, 3.3, 0.27, 10, 7); },
    near(b) { foot(b, 0.8); b.lathe(0, 2.86, 0, [[0.055, 0], [0.11, 0.05], [0.075, 0.1], [0.16, 0.2], [0.2, 0.27]], { seg: 12, ...BRASS }); b.lathe(0, 3.3, 0, [[0.262, 0.115], [0.24, 0.18], [0.13, 0.27], [0.05, 0.31], [0.05, 0.38], [0.001, 0.48]], { seg: 12, ...DARK }); },
    far(b) { b.cyl(0, 0, 0, 0.1, 0.07, 3.05, { seg: 3, cap: '', c: 0x35504e }); b.blob(0, 3.3, 0, 0.29, 0.29, 0.29, { seg: 4, rings: 3, c: 0xffeecb, glow: 0.8 }); },
    solids: [[-0.12, 0, -0.12, 0.12, 3, 0.12], [-0.27, 3, -0.27, 0.27, 3.6, 0.27]],
  });
}
