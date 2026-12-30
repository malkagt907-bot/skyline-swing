/** Small fishing hut, 5.2 x 3 m, door to the west, on deck height y. */
export function facadeless(w, x, z, y) {
  const b = w.base(x, z), n = w.near(x, z), W = 4.8, D = 2.8, H = 2.3, c = 0x5f9aa8;
  b.box(x, y, z, W, H, D, { t: 'wood', c, no: 'b', ao0: 0.7 }); w.solid(x - W / 2, y, z - D / 2, x + W / 2, y + H, z + D / 2);
  for (const s of [-1, 1]) b.quad(...(s > 0 ? [[x - W / 2 - 0.35, y + H - 0.12, z + D / 2 + 0.4], [x + W / 2 + 0.35, y + H - 0.12, z + D / 2 + 0.4], [x + W / 2 + 0.35, y + H + 1, z], [x - W / 2 - 0.35, y + H + 1, z]] : [[x + W / 2 + 0.35, y + H - 0.12, z - D / 2 - 0.4], [x - W / 2 - 0.35, y + H - 0.12, z - D / 2 - 0.4], [x - W / 2 - 0.35, y + H + 1, z], [x + W / 2 + 0.35, y + H + 1, z]]), { t: 'rooftile', c: 0xd0664a });
  for (const s of [-1, 1]) { const X = x + s * W / 2, p = [[X, y + H, z + s * D / 2], [X, y + H, z - s * D / 2], [X, y + H + 0.95, z]], i = p.map((q) => b.vert(q, [s, 0, 0], q[2], q[1], { t: 'wood', c: 0xefe2c4 })); b.tri(i[0], i[1], i[2]); }
  w.solid(x - W / 2, y + H, z - 0.9, x + W / 2, y + H + 0.4, z + 0.9); w.solid(x - W / 2, y + H + 0.4, z - 0.35, x + W / 2, y + H + 0.85, z + 0.35);
  n.box(x - W / 2 - 0.04, y + 0.02, z, 0.1, 1.95, 0.95, { t: 'door_apt', c: 0xe6a94a, uv: [0, 0, 1, 1] });
  for (const s of [-1, 1]) for (const k of [-1.2, 1.2]) { n.box(x + k, y + 0.95, z + s * (D / 2 + 0.03), 1.1, 0.95, 0.1, { c: 0xefe2c4 }); n.box(x + k, y + 1.04, z + s * (D / 2 + 0.06), 0.9, 0.77, 0.1, { c: 0x4f86a0 }); n.box(x + k, y + 0.86, z + s * (D / 2 + 0.14), 1.2, 0.1, 0.28, { t: 'wood', c: 0x8c5f39 }); }
}
