// Roof props, rope bridges, things that hang. Every prop stands on y = 0, front +Z.
import { C, cell, face, pic, post, sagPts, rope, two, leaves, ball } from './util.js';
const P = Math.PI, H = P / 2;

/** Rope bridge of any length along X, centred, ends at y = 0, the middle hangs `sag` lower. Returns its solids. */
export function bridge(w, name, len, sag, width = 1.5) {
  const n = Math.max(4, Math.round(len / 1.1)), Y = (x) => -sag * (1 - (2 * x / len) ** 2), hw = width / 2, HR = 0.98, R = (x) => Y(x) * 1.25 + HR - 0.12 * (1 - (2 * x / len) ** 2);
  const ends = [-1, 1].map((s) => s * (len / 2 + 0.12)), solids = [];
  for (let i = 0; i < n; i++) { const a = -len / 2 + (len * i) / n, c = a + len / n, t = (Y(a) + Y(c)) / 2; solids.push([a, t - 0.16, -hw, c, t, hw]); for (const s of [-1, 1]) { const r = (R(a) + R(c)) / 2; solids.push([a, r - 0.08, s * hw - 0.07, c, r + 0.06, s * hw + 0.07]); } }
  for (const x of ends) for (const s of [-1, 1]) solids.push([x - 0.11, -0.05, s * hw - 0.11, x + 0.11, 1.25, s * hw + 0.11]);
  w.prefab(name, {
    base(b) {
      const k = len > 8 ? 6 : 4, S = { shadow: false };
      for (let i = 0; i < k; i++) { const a = -len / 2 + (len * i) / k, c = a + len / k, o = { t: 'wood', c: C.woodD, ...S }; two(b, [[a, Y(a) - 0.1, hw - 0.1], [c, Y(c) - 0.1, hw - 0.1], [c, Y(c) - 0.1, -hw + 0.1], [a, Y(a) - 0.1, -hw + 0.1]], o); }
      for (const s of [-1, 1]) rope(b, Array.from({ length: k + 1 }, (_, i) => { const x = ends[0] + ((ends[1] - ends[0]) * i) / k; return [x, R(x), s * hw]; }), 0.06);
    },
    near(b) {
      const m = Math.round(len / 0.5);
      for (let i = 0; i < m; i++) { const x = -len / 2 + (len * (i + 0.5)) / m, g = ((i * 7) % 5) / 5; b.push().move(x, Y(x) - 0.08, (g - 0.4) * 0.07).rotZ(Math.atan((4 * sag * 2 * x) / (len * len)) * 1).rotY((g - 0.4) * 0.07); b.box(0, 0, 0, 0.43, 0.08, width + 0.16, { no: 'b', t: 'wood', m: 1.6, c: [C.woodL, 0xa87a48, 0xc39a66, C.wood, 0xae8350][(i * 3) % 5], shadow: false }); b.pop(); }
      for (const s of [-1, 1]) {
        rope(b, Array.from({ length: n + 1 }, (_, i) => { const x = -len / 2 + (len * i) / n; return [x, Y(x) - 0.09, s * (hw - 0.02)]; }), 0.065);
        const q = Math.round(len / 1); for (let i = 1; i < q; i++) { const x = -len / 2 + (len * i) / q; rope(b, [[x, Y(x) - 0.06, s * (hw + 0.02)], [x, R(x) + 0.02, s * hw]], 0.035, { seg: 3 }); }
        for (const x of ends) { post(b, x, -0.05, s * hw, 0.2, 1.2, { c: C.woodD }); b.box(x, 1.15, s * hw, 0.25, 0.09, 0.25, { t: 'wood', c: C.woodL }); b.box(x, 0.86, s * hw, 0.25, 0.18, 0.25, { t: 'rope', c: C.rope, no: 'tb' }); }
      }
    },
    solids,
  });
  return solids;
}

export const CLOTHS = [0xd97a6c, 0x5fa9b8, 0xe9c65a, 0xf0e6d2, 0x8fb56a, 0xc98bb0, 0x6b87b8];
export function clothes(b, len, y, sag, seed) {
  const n = Math.round(len / 0.78); rope(b, sagPts([-len / 2, y, 0], [len / 2, y, 0], sag, 4), 0.03, { c: 0xd9cbb0, seg: 3 });
  for (let i = 0; i < n; i++) {
    const x = -len / 2 + (len * (i + 0.5)) / n, t = x / len + 0.5, Y = y - 4 * sag * t * (1 - t), k = (i + seed) % 4, wd = [0.5, 0.36, 0.6, 0.44][k], h = [0.62, 0.8, 0.72, 0.5][k], o = { c: CLOTHS[(i * 3 + seed) % 7], t: k === 2 ? 'stripe' : 'plaster', m: k === 2 ? 0.3 : 4, sway: 0.18, shadow: false };
    const q = (x0, x1, y0, y1, z) => two(b, [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], o);
    if (k === 1) { q(x - wd / 2, x - 0.02, Y - h, Y - 0.2, 0.01); q(x + 0.02, x + wd / 2, Y - h, Y - 0.2, 0.01); q(x - wd / 2, x + wd / 2, Y - 0.22, Y, 0); } else if (k === 0) { q(x - wd / 2, x + wd / 2, Y - h, Y, 0); q(x - wd / 2 - 0.14, x + wd / 2 + 0.14, Y - 0.24, Y - 0.02, 0.012); } else q(x - wd / 2, x + wd / 2, Y - h, Y, 0);
  }
}
export function tireSwing(b, L = 4) {
  for (const s of [-1, 1]) rope(b, [[s * 0.1, 0, 0], [s * 0.2, -L + 0.95, 0]], 0.05);
  b.push().move(0, -L + 0.55, 0); const ring = (r) => Array.from({ length: 10 }, (_, i) => [Math.cos((i / 10) * P * 2) * r, Math.sin((i / 10) * P * 2) * r, 0]);
  b.push().scale(1, 1, 1.35); b.tube(ring(0.4), 0.155, { c: C.rubber, t: 'plaster', m: 1, seg: 6, closed: true }); b.pop(); b.pop();
  for (const s of [-1, 1]) b.box(s * 0.2, -L + 0.9, 0, 0.14, 0.1, 0.46, { t: 'rope', c: C.rope, no: 'b' });
}

export function roofPrefabs(w) {
  const add = (n, d) => w.prefab(n, d);
  // ---------------------------------------------------------------- water tower (about 7.4 m)
  add('water_tower', {
    base(b) {
      for (const x of [-1, 1]) for (const z of [-1, 1]) b.bar([x * 1.35, 0, z * 1.35], [x * 1.1, 2.7, z * 1.1], 0.24, { t: 'wood', c: C.woodD, ends: false });
      b.lathe(0, 2.85, 0, [[1.72, 0], [1.62, 2.9]], { t: 'bark', m: 1.6, c: 0xb07a48, seg: 10, ao0: 0.8 }); b.lathe(0, 5.7, 0, [[1.98, 0], [0.16, 1.35], [0, 1.4]], { t: 'wood', c: 0x8a5a3a, seg: 10 });
    },
    near(b) {
      b.lathe(0, 2.62, 0, [[1.95, 0], [1.95, 0.24]], { t: 'wood', c: C.woodD, seg: 10 }); b.disc(0, 2.86, 0, 1.95, { t: 'wood', c: C.wood, seg: 10 }); b.disc(0, 2.62, 0, 1.95, { t: 'wood', c: C.woodD, seg: 10, down: true, ao: 0.7 });
      for (const [y, r] of [[3.15, 1.75], [4.15, 1.715], [5.15, 1.68]]) b.lathe(0, y, 0, [[r, 0], [r, 0.13]], { c: C.iron, seg: 10 }); b.lathe(0, 5.56, 0, [[1.64, 0], [2.02, 0.16], [2, 0.24]], { t: 'wood', c: 0x734a30, seg: 10 }); b.lathe(0, 7.0, 0, [[0.2, 0], [0.12, 0.14], [0.14, 0.26], [0, 0.36]], { c: C.iron, seg: 6 });
      for (let i = 0; i < 4; i++) b.at(0, 0, 0, i * H, () => { b.bar([-1.3, 0.35, 1.32], [1.12, 2.45, 1.12], 0.12, { t: 'wood', c: C.wood, ends: false }); b.bar([-1.25, 1.35, 1.24], [1.25, 1.35, 1.24], 0.16, { t: 'wood', c: C.woodD, ends: false }); b.box(1.35, 0, 1.35, 0.44, 0.14, 0.44, { t: 'concrete', c: C.stoneD, no: 'b' }); });
      for (const x of [-0.24, 0.24]) b.bar([x, 0, 1.98], [x, 5.6, 1.82], 0.07, { c: C.iron, ends: false }); for (let i = 1; i < 11; i++) b.box(0, i * 0.5, 1.975 - i * 0.0145, 0.46, 0.055, 0.055, { c: C.metal, no: 'ew' });
      b.cyl(0.5, 0, 0, 0.12, 0.12, 2.65, { c: C.metal, seg: 6, cap: '' });
    },
    solids: [[-1.95, 2.62, -1.95, 1.95, 2.86, 1.95], [-1.65, 2.86, -1.2, 1.65, 5.75, 1.2], [-1.2, 2.86, -1.65, 1.2, 5.75, 1.65], [-1.8, 5.75, -1.5, 1.8, 6, 1.5], [-1.2, 6, -1.2, 1.2, 6.5, 1.2], [-0.55, 6.5, -0.55, 0.55, 6.95, 0.55], ...[-1, 1].flatMap((x) => [-1, 1].map((z) => [x * 1.25 - 0.18, 0, z * 1.25 - 0.18, x * 1.25 + 0.18, 2.62, z * 1.25 + 0.18]))],
  });
  // ---------------------------------------------------------------- machines
  add('ac_unit', {
    base(b) { b.box(0, 0.16, 0, 1.6, 1.1, 0.96, { c: 0xc9cbc4, t: 'metal', no: 'b', ao0: 0.75 }); },
    near(b) {
      b.box(0, 1.22, 0, 1.7, 0.09, 1.06, { c: 0xdcdcd2, t: 'metal' }); for (const x of [-0.6, 0.6]) b.box(x, 0, 0, 0.22, 0.16, 1.1, { t: 'wood', c: C.woodD, no: 'tb' });
      face(b, -0.26, 0.74, 0.515, 0, () => { b.lathe(0, 0, 0, [[0.47, -0.04], [0.45, 0.05], [0.39, 0.05]], { c: C.metal, seg: 9 }); b.disc(0, 0.01, 0, 0.42, { t: 'dial', uv: cell(2, 1), seg: 9 }); });
      for (let i = 0; i < 4; i++) b.box(0.53, 0.42 + i * 0.18, 0.52, 0.34, 0.07, 0.06, { c: 0x8f979b, no: 'nb' }); b.box(0.86, 0.35, -0.15, 0.1, 0.5, 0.34, { c: 0x8f979b, no: 'wb' }); pic(b, 0.53, 1.14, 0.515, 0.24, 0.1, { c: C.teal });
    },
    solids: [[-0.83, 0, -0.51, 0.83, 1.29, 0.56]],
  });
  add('ac_window', {
    near(b) { b.box(0, 0, 0.28, 0.92, 0.6, 0.56, { c: 0xd9d8cc, t: 'metal', bevel: 0.05, ao0: 0.8 }); pic(b, -0.14, 0.3, 0.565, 0.5, 0.44, { c: C.dark }); for (let i = 0; i < 4; i++) b.box(-0.14, 0.11 + i * 0.11, 0.575, 0.5, 0.055, 0.03, { c: 0xb9bcb4, no: 'nbew' }); pic(b, 0.28, 0.38, 0.567, 0.16, 0.16, { c: 0x9aa3a5 }); b.bar([-0.34, -0.22, 0.02], [-0.34, 0, 0.44], 0.07, { c: C.iron }); b.bar([0.34, -0.22, 0.02], [0.34, 0, 0.44], 0.07, { c: C.iron }); },
    solids: [[-0.46, 0, 0, 0.46, 0.6, 0.57]],
  });
  add('vent_pipe', {
    near(b) { b.lathe(0, 0, 0, [[0.4, 0], [0.4, 0.1], [0.23, 0.16], [0.23, 1.0]], { c: C.metalL, t: 'metal', seg: 6, ao0: 0.65 }); b.lathe(0, 1.12, 0, [[0.42, 0], [0.42, 0.12], [0.2, 0.32], [0, 0.35]], { c: C.metal, t: 'metal', seg: 7 }); b.disc(0, 1.12, 0, 0.42, { c: C.dark, seg: 7, down: true }); b.lathe(0, 1, 0, [[0.16, 0], [0.16, 0.13]], { c: C.dark, seg: 6 }); },
    solids: [[-0.3, 0, -0.3, 0.3, 1.45, 0.3]],
  });
  add('vent_box', {      // long low duct with a hood
    base(b) { b.box(0, 0.22, 0, 2.6, 0.72, 0.8, { c: C.metalL, t: 'metal', ao0: 0.75 }); },
    near(b) { for (const x of [-1, 1]) b.box(x, 0, 0, 0.16, 0.22, 0.9, { c: C.iron, no: 'tb' }); for (const x of [-0.86, 0, 0.86]) b.box(x, 0.19, 0, 0.1, 0.78, 0.86, { c: C.metal }); b.box(1.0, 0.94, 0, 0.62, 0.5, 0.7, { c: C.metalL, t: 'metal', no: 'b' }); b.box(1.06, 1.42, 0, 0.94, 0.12, 0.94, { c: C.metal, bevel: 0.03 }); for (let i = 0; i < 3; i++) b.box(1.32, 1.0 + i * 0.13, 0, 0.05, 0.06, 0.6, { c: C.dark, no: 'w' }); face(b, -0.45, 0.6, 0.41, 0, () => b.disc(0, 0, 0, 0.27, { t: 'dial', uv: cell(2, 1), seg: 8 })); },
    solids: [[-1.3, 0, -0.43, 1.3, 0.97, 0.43], [0.59, 0.97, -0.47, 1.53, 1.54, 0.47]],
  });
  add('antenna', {
    base(b) { b.cyl(0, 0, 0, 0.1, 0.06, 5.2, { c: C.metal, seg: 5, cap: '' }); },
    near(b) {
      b.lathe(0, 0, 0, [[0.36, 0], [0.36, 0.14], [0.16, 0.22], [0.13, 0.6]], { c: C.iron, seg: 7, ao0: 0.7 }); for (const [y, l] of [[3.4, 0.95], [3.95, 0.75], [4.5, 0.55]]) { b.box(0, y, 0, l * 2, 0.085, 0.085, { c: C.metalL }); for (const s of [-1, 1]) b.box(s * l, y - 0.16, 0, 0.085, 0.4, 0.085, { c: C.red }); }
      ball(b, 0, 5.28, 0, 0.14, { c: 0xff5a3c, glow: 0.9 }); for (let i = 0; i < 3; i++) { const a = (i / 3) * P * 2; b.bar([0, 1.5, 0], [Math.cos(a) * 0.85, 0, Math.sin(a) * 0.85], 0.075, { c: C.iron, ends: false }); }
      b.push().move(0.1, 2.3, 0.12).rotX(0.95); b.lathe(0, 0.08, 0, [[0.06, 0], [0.4, 0.1], [0.58, 0.26]], { c: 0xc9cbc4, seg: 7 }); b.lathe(0, 0.08, 0, [[0.58, 0.26], [0.4, 0.13], [0.001, 0.05]], { c: C.cream, seg: 7 }); b.cyl(0, 0.1, 0, 0.035, 0.035, 0.42, { c: C.iron, seg: 4 }); ball(b, 0, 0.54, 0, 0.09, { c: C.red }); b.pop();
    },
    solids: [[-0.13, 0, -0.13, 0.13, 5.3, 0.13], [-0.95, 3.4, -0.06, 0.95, 3.5, 0.06]],
  });
  add('solar', {      // one 2 m wide panel, tilted to the sun (+Z)
    base(b) { b.quad([-1, 0.42, 0.62], [1, 0.42, 0.62], [1, 1.24, -0.6], [-1, 1.24, -0.6], { t: 'solar', uv: [0, 0, 1, 1] }); },
    near(b) {
      const sl = (x0, x1, e0, e1, h, c) => { const A = [0.42, 0.62], B = [1.24, -0.6], p = (t) => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t], a = p(e0), d = p(e1); b.quad([x0, a[0] + h, a[1]], [x1, a[0] + h, a[1]], [x1, d[0] + h, d[1]], [x0, d[0] + h, d[1]], c); };
      const F = { c: 0xd5d9da }; sl(-1.06, 1.06, -0.04, 0.02, 0.03, F); sl(-1.06, 1.06, 0.98, 1.04, 0.03, F); sl(-1.06, -0.98, 0.02, 0.98, 0.03, F); sl(0.98, 1.06, 0.02, 0.98, 0.03, F);
      b.quad([1.06, 0.33, 0.6], [-1.06, 0.33, 0.6], [-1.06, 1.17, -0.66], [1.06, 1.17, -0.66], { c: C.metal, ao: 0.7 }); b.quad([-1.06, 0.33, 0.66], [1.06, 0.33, 0.66], [1.06, 0.43, 0.67], [-1.06, 0.43, 0.67], F); b.quad([1.06, 1.17, -0.66], [-1.06, 1.17, -0.66], [-1.06, 1.3, -0.65], [1.06, 1.3, -0.65], F);
      for (const s of [-1, 1]) { const p = [[s * 1.06, 0.33, 0.66], [s * 1.06, 1.17, -0.66], [s * 1.06, 1.3, -0.65], [s * 1.06, 0.43, 0.67]]; s > 0 ? b.quad(p[0], p[1], p[2], p[3], F) : b.quad(p[1], p[0], p[3], p[2], F); b.box(s * 0.75, 0, -0.5, 0.12, 1.1, 0.12, { c: C.iron, no: 'tb' }); b.box(s * 0.75, 0, 0.45, 0.12, 0.45, 0.12, { c: C.iron, no: 'tb' }); b.box(s * 0.75, 0, 0, 0.16, 0.08, 1.3, { c: C.stoneD, no: 'b' }); }
    },
    solids: [[-1.05, 0, 0.2, 1.05, 0.62, 0.66], [-1.05, 0, -0.22, 1.05, 0.9, 0.2], [-1.05, 0, -0.65, 1.05, 1.22, -0.22]],
  });
  add('stair_hut', {      // white walls: tint = the building's paint
    base(b) { b.box(0, 0, 0, 3, 2.75, 3, { t: 'plaster', c: 0xffffff, no: 'tb', ao0: 0.65 }); b.box(0, 2.75, 0, 3.3, 0.24, 3.3, { t: 'concrete', c: C.stone, top: { t: 'rooftar', c: 0xa9a59b } }); },
    near(b) {
       b.box(0, 0, 0, 3.12, 0.22, 3.12, { c: C.stoneD, t: 'concrete', no: 'b' }); b.box(0, 0.1, 1.5, 1.36, 2.3, 0.14, { c: C.stone, no: 'nb' });
      b.box(0, 0.1, 1.55, 1.08, 2.12, 0.1, { c: C.teal, t: 'wood', no: 'nb' }); b.box(0, 1.35, 1.6, 0.6, 0.55, 0.04, { c: 0x4d7a94, no: 'nb' }); b.box(0.4, 1, 1.61, 0.09, 0.16, 0.08, { c: C.ochre, no: 'nb' }); b.box(0, 0, 1.75, 1.5, 0.1, 0.5, { c: C.stone, t: 'concrete', no: 'b' });
      b.push().move(0, 2.42, 1.5).rotX(0.3); b.box(0, 0, 0.42, 1.7, 0.09, 0.9, { c: C.red, t: 'corrugated' }); b.pop(); b.box(0.95, 2.02, 1.56, 0.16, 0.26, 0.16, { c: C.warm, glow: 0.95 }); b.box(0.95, 2.27, 1.57, 0.24, 0.06, 0.24, { c: C.dark });
      face(b, 1.5, 1.6, 0, H, () => { b.lathe(0, 0, 0, [[0.44, 0], [0.44, 0.08], [0.36, 0.08]], { c: C.stoneD, seg: 8 }); b.disc(0, 0.02, 0, 0.37, { t: 'dial', uv: cell(2, 1), seg: 8 }); });
      b.lathe(-0.9, 2.99, -0.9, [[0.2, 0], [0.2, 0.5], [0.32, 0.52], [0, 0.72]], { c: C.metal, seg: 6 });
    },
    solids: [[-1.56, 0, -1.56, 1.56, 2.75, 1.56], [-1.65, 2.75, -1.65, 1.65, 2.99, 1.65]],
  });
  add('chimney', { base(b) { b.box(0, 0, 0, 1.1, 2.1, 0.8, { t: 'brick', c: 0xffffff, no: 'tb', ao0: 0.65 }); b.box(0, 2.1, 0, 1.34, 0.2, 1.04, { t: 'concrete', c: C.stone }); }, near(b) { for (const x of [-0.28, 0.28]) { b.lathe(x, 2.28, 0, [[0.17, 0], [0.14, 0.42], [0.19, 0.46], [0.19, 0.54]], { c: C.clay, seg: 7 }); b.disc(x, 2.78, 0, 0.18, { c: C.dark, seg: 7 }); } }, solids: [[-0.6, 0, -0.45, 0.6, 2.3, 0.45]] });
  // ---------------------------------------------------------------- billboards: 8 x 4 m picture on legs, 1.5 m clear under it
  const bills = [['bill_a', 1], ['bill_a', 0], ['bill_b', 1], ['bill_b', 0]], frames = [C.teal, C.ochre, C.red, C.cream];
  bills.forEach(([t, row], i) => add(i ? `billboard_${i + 1}` : 'billboard', {
    base(b) {
      b.box(0, 1.5, 0, 8, 4, 0.24, { t: 'wood', c: C.wood, no: 's' }); b.quad([-8 / 2, 1.5, 0.12], [4, 1.5, 0.12], [4, 5.5, 0.12], [-4, 5.5, 0.12], { t, uv: [0.006, row * 0.5 + 0.006, 0.994, row * 0.5 + 0.494], glow: 0.12 });
      for (const x of [-2.9, 0, 2.9]) b.box(x, 0, -0.3, 0.28, 5, 0.28, { c: C.iron, no: 'tb', ao0: 0.7 });
    },
    near(b) {
      const F = { c: frames[i], t: 'wood' }; b.box(0, 5.42, 0.02, 8.5, 0.28, 0.46, F); b.box(0, 1.3, 0.02, 8.5, 0.28, 0.46, F); for (const x of [-4.1, 4.1]) b.box(x, 1.5, 0.02, 0.28, 4, 0.44, { ...F, bevel: 0, no: 'tb' });
      b.box(0, 0.98, 0.65, 8, 0.1, 0.9, { t: 'wood', c: C.woodL }); for (const x of [-2.9, 0, 2.9]) { b.box(x, 0.8, 0.35, 0.14, 0.18, 1.4, { c: C.iron }); b.bar([x, 0, -1.7], [x, 3.6, -0.3], 0.17, { c: C.iron, ends: false }); b.box(x, 0, -0.9, 0.5, 0.12, 2.2, { c: C.stoneD, t: 'concrete', no: 'b' }); }
      for (const y of [2.5, 4.3]) b.box(0, y, -0.24, 7.6, 0.2, 0.24, { t: 'wood', c: C.woodD });
      for (const x of [-2.6, 0, 2.6]) { b.bar([x, 5.65, 0.1], [x, 5.95, 1.0], 0.08, { c: C.iron }); b.push().move(x, 5.92, 1.0).rotX(0.5); b.lathe(0, -0.2, 0, [[0.27, 0], [0.12, 0.22], [0, 0.25]], { c: frames[i], seg: 6 }); b.disc(0, -0.18, 0, 0.25, { c: C.warm, glow: 1, seg: 6, down: true }); b.pop(); }
    },
    solids: [[-4.25, 1.3, -0.4, 4.25, 5.7, 0.25], [-4, 0.95, 0.2, 4, 1.08, 1.1], ...[-2.9, 0, 2.9].map((x) => [x - 0.15, 0, -0.45, x + 0.15, 1.3, -0.15])],
  }));
  add('helipad', {
    base(b) { b.lathe(0, 0, 0, [[6, 0], [6, 0.3]], { t: 'concrete', c: 0x7f8b95, seg: 18, ao0: 0.7 }); b.disc(0, 0.3, 0, 6, { t: 'concrete', c: 0x7f8b95, seg: 18 }); b.disc(0, 0.34, 0, 5.2, { r0: 4.7, c: C.yellow, t: 'plaster', seg: 18 }); for (const x of [-1.15, 1.15]) b.quad([x - 0.4, 0.34, 2.1], [x + 0.4, 0.34, 2.1], [x + 0.4, 0.34, -2.1], [x - 0.4, 0.34, -2.1], { c: C.cream, t: 'plaster' }); b.quad([-0.75, 0.34, 0.4], [0.75, 0.34, 0.4], [0.75, 0.34, -0.4], [-0.75, 0.34, -0.4], { c: C.cream, t: 'plaster' }); },
    near(b) { b.lathe(0, 0.02, 0, [[6.12, 0], [6.16, 0.1], [6.12, 0.2], [6, 0.2]], { c: C.yellowD, seg: 18 }); for (let i = 0; i < 9; i++) { const a = (i / 9) * P * 2 + 0.17, x = Math.cos(a) * 5.65, z = Math.sin(a) * 5.65; b.box(x, 0.3, z, 0.3, 0.07, 0.3, { c: C.iron, no: 'b' }); b.box(x, 0.37, z, 0.2, 0.12, 0.2, { c: i % 3 ? 0x7fe0a0 : 0xff7a4a, glow: 0.95, no: 'b' }); } },
    solids: [[-6, 0, -2.3, 6, 0.33, 2.3], [-4.24, 0, -4.24, 4.24, 0.33, 4.24], [-2.3, 0, -6, 2.3, 0.33, 6], [-5.5, 0, -3.3, 5.5, 0.33, 3.3], [-3.3, 0, -5.5, 3.3, 0.33, 5.5]],
  });
  // ---------------------------------------------------------------- play
  add('trampoline', {
    base(b) { b.lathe(0, 0.42, 0, [[2.1, 0], [2.2, 0.48]], { c: C.blue, t: 'plaster', seg: 12 }); b.disc(0, 0.86, 0, 2.2, { c: 0x3a434d, t: 'plaster', m: 1.5, seg: 12 }); },
    near(b) {
      b.tube(Array.from({ length: 16 }, (_, i) => [Math.cos((i / 16) * P * 2) * 2.12, 0.9, -Math.sin((i / 16) * P * 2) * 2.12]), 0.17, { c: 0x4a8fc4, t: 'plaster', seg: 6, closed: true });
      b.disc(0, 0.885, 0, 1.15, { r0: 0.8, c: C.ochre, t: 'plaster', seg: 12 }); b.disc(0, 0.885, 0, 0.28, { c: C.red, t: 'plaster', seg: 8 });
      for (let i = 0; i < 6; i++) { const a = (i / 6) * P * 2; b.bar([Math.cos(a) * 2.05, 0.8, Math.sin(a) * 2.05], [Math.cos(a) * 2.2, 0, Math.sin(a) * 2.2], 0.15, { c: C.yellow }); }
      b.box(0, 0, 2.5, 0.9, 0.42, 0.5, { t: 'wood', c: C.woodL, no: 'b', ao0: 0.7 });
    },
    solids: [[-2.25, 0.4, -0.95, 2.25, 0.89, 0.95], [-0.95, 0.4, -2.25, 0.95, 0.89, 2.25], [-1.65, 0.4, -1.65, 1.65, 0.89, 1.65], [-0.45, 0, 2.27, 0.45, 0.42, 2.75]],
  });
  add('monkey_bars', {
    base(b) { for (const x of [-2, 2]) for (const z of [-0.8, 0.8]) b.cyl(x, 0, z, 0.1, 0.1, 2.5, { c: x < 0 ? C.red : C.blue, seg: 6, cap: '' }); for (const z of [-0.8, 0.8]) b.bar([-2.15, 2.45, z], [2.15, 2.45, z], 0.16, { c: C.yellow }); },
    near(b) {
      const K = [C.red, C.ochre, 0x6aa84a, C.teal, C.blue, C.violet, C.pink]; for (let i = 0; i < 7; i++) { const x = -1.65 + i * 0.55; b.tube([[x, 2.45, -0.8], [x, 2.45, 0.8]], 0.065, { c: K[i], seg: 5 }); }
      for (const x of [-2, 2]) for (const z of [-0.8, 0.8]) { ball(b, x, 2.6, z, 0.16, { c: C.yellow, seg: 6, rings: 4 }); b.box(x, 0, z, 0.36, 0.12, 0.36, { c: C.stoneD, no: 'b' }); } for (let i = 0; i < 4; i++) b.tube([[-2, 0.45 + i * 0.48, -0.8], [-2, 0.45 + i * 0.48, 0.8]], 0.06, { c: K[(i * 2) % 7], seg: 5 });
    },
    solids: [...[-2, 2].flatMap((x) => [-0.8, 0.8].map((z) => [x - 0.11, 0, z - 0.11, x + 0.11, 2.72, z + 0.11])), ...[-0.8, 0.8].map((z) => [-2.15, 2.37, z - 0.09, 2.15, 2.53, z + 0.09]), ...Array.from({ length: 7 }, (_, i) => [-1.72 + i * 0.55, 2.38, -0.8, -1.58 + i * 0.55, 2.52, 0.8]), ...Array.from({ length: 4 }, (_, i) => [-2.07, 0.38 + i * 0.48, -0.8, -1.93, 0.52 + i * 0.48, 0.8])],
  });
  add('tire_swing', { near(b) { tireSwing(b, 4); }, solids: [[-0.56, -4, -0.21, 0.56, -2.9, 0.21]] });
  // ---------------------------------------------------------------- garden and cafe
  add('pergola', {
    base(b) { for (const x of [-1.9, 1.9]) for (const z of [-1.3, 1.3]) b.box(x, 0, z, 0.22, 2.6, 0.22, { t: 'wood', c: C.woodD, no: 'tb', ao0: 0.7 }); for (const z of [-1.3, 1.3]) b.box(0, 2.6, z, 4.7, 0.2, 0.18, { t: 'wood', c: C.woodD }); },
    near(b) { for (let i = 0; i < 9; i++) b.box(-2.16 + i * 0.54, 2.8, 0, 0.17, 0.14, 3.4, { t: 'wood', c: i % 2 ? C.wood : C.woodL }); for (const x of [-1.9, 1.9]) for (const s of [-1, 1]) b.bar([x, 2.1, s * 1.3], [x - Math.sign(x) * 0.55, 2.62, s * 1.3], 0.13, { t: 'wood', c: C.wood, ends: false }); },
    solids: [[-2.35, 2.6, -1.7, 2.35, 2.94, 1.7], ...[-1.9, 1.9].flatMap((x) => [-1.3, 1.3].map((z) => [x - 0.12, 0, z - 0.12, x + 0.12, 2.6, z + 0.12]))],
  });
  add('pot', {      // big terracotta pot, earth at y = 0.62: put a tree or a palm in it
    base(b) { b.lathe(0, 0, 0, [[0.62, 0], [0.82, 0.58], [0.92, 0.58], [0.92, 0.74], [0.78, 0.74]], { c: C.clay, t: 'plaster', seg: 9, flat: true, ao0: 0.65 }); b.disc(0, 0.64, 0, 0.82, { t: 'dirt', c: C.dirt, seg: 9 }); },
    solids: [[-0.72, 0, -0.72, 0.72, 0.74, 0.72]],
  });
  add('pot_plant', { near(b) { b.lathe(0, 0, 0, [[0.2, 0], [0.28, 0.36], [0.33, 0.36], [0.33, 0.46]], { c: C.clay, t: 'plaster', seg: 7, flat: true, ao0: 0.65 }); b.disc(0, 0.42, 0, 0.31, { c: C.dirt, seg: 7 }); leaves(b, 0, 0.4, 0, 8, 0.75); }, solids: [[-0.27, 0, -0.27, 0.27, 0.46, 0.27]] });
  add('string_lights', { near(b) { const p = sagPts([-2.5, 2.7, 0], [2.5, 2.7, 0], 0.4, 6); rope(b, p, 0.03, { c: C.dark, t: 'plain', seg: 3 }); for (const q of p.slice(1, -1)) ball(b, q[0], q[1] - 0.12, 0, 0.11, { c: C.warm, glow: 1, shadow: false }); for (const x of [-2.5, 2.5]) { b.cyl(x, 0, 0, 0.07, 0.06, 2.8, { t: 'wood', c: C.wood, seg: 5 }); b.box(x, 0, 0, 0.36, 0.14, 0.36, { c: C.stoneD, no: 'b' }); } }, solids: [[-2.57, 0, -0.07, -2.43, 2.8, 0.07], [2.43, 0, -0.07, 2.57, 2.8, 0.07]] });
  add('clothes_line', { near(b) { for (const x of [-2.5, 2.5]) { b.cyl(x, 0, 0, 0.09, 0.08, 2.25, { t: 'wood', c: C.wood, seg: 5 }); b.box(x, 2.05, 0, 0.12, 0.12, 0.9, { t: 'wood', c: C.woodL }); b.box(x, 0, 0, 0.42, 0.14, 0.42, { t: 'concrete', c: C.stoneD, no: 'b' }); } clothes(b, 5, 2.1, 0.12, 0); }, solids: [[-2.6, 0, -0.1, -2.4, 2.25, 0.1], [2.4, 0, -0.1, 2.6, 2.25, 0.1]] });
  add('alley_clothes', { near(b) { clothes(b, 5, 0, 0.22, 2); } });      // between two walls 5 m apart, rope ends at y = 0
  add('alley_tires', { near(b) { rope(b, sagPts([-2.5, 0.25, 0], [2.5, 0.25, 0], 0.25, 4), 0.07); b.push().move(-0.75, 0.06, 0); tireSwing(b, 3.4); b.pop(); b.push().move(0.85, 0.06, 0.05); tireSwing(b, 2.7); b.pop(); }, solids: [[-1.31, -3.36, -0.21, -0.19, -2.25, 0.21], [0.29, -2.65, -0.17, 1.41, -1.55, 0.26]] });
  bridge(w, 'rope_bridge', 5, 0.22); bridge(w, 'rope_bridge_long', 14, 0.95, 1.6);
}
/** Pieces only the dressing uses. */
export function dressPrefabs(w) {
  w.prefab('ledge_green', { near(b) { for (const [x, r, s] of [[-0.45, 0.52, 3], [0.42, 0.46, 5]]) b.blob(x, 0.02, 0, r, 0.3, 0.36, { t: 'leaf', c: s === 5 ? C.leafL : C.leaf, seg: 6, rings: 3, lump: 0.25, seed: s, ao0: 0.6, sway: 0.15 }); } });
  w.prefab('step', { near(b) { b.box(0, 0, 0, 1.5, 0.38, 0.62, { t: 'wood', c: C.woodL, no: 'b', ao0: 0.7 }); }, solids: [[-0.75, 0, -0.31, 0.75, 0.38, 0.31]] });
  // ladder 3.4 m, flat against a wall at z = 0
  w.prefab('ladder', { near(b) { for (const x of [-0.3, 0.3]) b.box(x, 0, 0.12, 0.1, 3.7, 0.1, { t: 'wood', c: C.woodD }); for (let i = 0; i < 8; i++) b.box(0, 0.25 + i * 0.44, 0.12, 0.6, 0.08, 0.09, { t: 'wood', c: C.woodL, no: 'ew' }); }, solids: Array.from({ length: 8 }, (_, i) => [-0.35, 0.23 + i * 0.44, 0, 0.35, 0.35 + i * 0.44, 0.18]) });
}
