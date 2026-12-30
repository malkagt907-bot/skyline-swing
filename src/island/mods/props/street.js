// Street furniture. Every prop stands on y = 0, front +Z.
import { C, cell, face, pic, post, sagPts, rope, two, leaves, ball } from './util.js';
const P = Math.PI, H = P / 2;

/** One chunky signal head hanging from y (top), lenses towards +X and -X. */
function head(b, y, z) {
  b.box(0, y - 1.36, z, 0.5, 1.36, 0.5, { c: C.yellow, t: 'metal', bevel: 0.07 });
  for (const s of [1, -1]) {
    b.at(s * 0.262, y - 0.68, z, s * H, () => pic(b, 0, 0, 0, 0.4, 1.22, { c: C.dark }));
    [[0xff4a33, 0.95], [0xffb52e, 0.55], [0x3fe07a, 0.95]].forEach(([c, glow], i) => {
      const Y = y - 0.27 - i * 0.4;
      face(b, s * 0.29, Y, z, s * H, () => { b.disc(0, 0, 0, 0.145, { c, glow, seg: 7 }); });
      b.box(s * 0.36, Y + 0.14, z, 0.2, 0.045, 0.36, { c: C.yellowD, no: s > 0 ? 'w' : 'e' });
    });
  }
}
/** Pile of round fruit in a wooden tray (w x d), top of the tray front edge at y. */
function tray(b, x, y, z, w, d, col, kind) {
  b.box(x, y, z, w, 0.22, d, { t: 'wood', c: C.woodL, no: 'b', ao0: 0.7 });
  b.blob(x, y + 0.18, z, w * 0.43, 0.2, d * 0.42, { half: true, seg: 6, rings: 2, c: col, ao: 0.62 });
  const put = (u, v, h, s = 1) => { if (kind === 'banana') { const X = x + u * w, Z = z + v * d; b.tube([[X - 0.15, y + h + 0.06, Z], [X, y + h, Z + 0.05], [X + 0.15, y + h + 0.08, Z]], (t) => 0.055 - Math.abs(t - 0.5) * 0.05, { c: col, seg: 4 }); } else ball(b, x + u * w, y + h, z + v * d, 0.11 * s, { c: col, ao0: 0.6, seg: 5, rings: 3 }); };
  for (const [u, v, h] of [[-0.28, 0.25, 0.3], [0.02, 0.28, 0.31], [0.3, 0.24, 0.3], [-0.16, -0.02, 0.4], [0.16, 0, 0.41], [-0.28, -0.26, 0.31], [0.04, -0.26, 0.34], [0.3, -0.24, 0.31]]) put(u, v, h);
}
/** Striped awning sloping down towards +Z with a short scalloped front. White parts stay white. */
function awning(b, x, y, z, w, d, drop, c, o = {}) {
  const S = { t: 'stripe', c, m: 0.7, ...o }, a = [x - w / 2, y - drop, z + d], e = [x + w / 2, y - drop, z + d], f = [x + w / 2, y, z], g = [x - w / 2, y, z];
  b.quad(a, e, f, g, S); b.quad([a[0], a[1] - 0.03, a[2]], [g[0], g[1] - 0.03, g[2]], [f[0], f[1] - 0.03, f[2]], [e[0], e[1] - 0.03, e[2]], { c, ao: 0.6 });
  two(b, [[a[0], a[1] - 0.22, a[2]], [e[0], e[1] - 0.22, e[2]], e, a], S);
}

export function streetPrefabs(w) {
  const add = (n, d) => w.prefab(n, d);
  // ---------------------------------------------------------------- lamps
  add('lamp', {
    base(b) { b.cyl(0, 0, 0, 0.11, 0.085, 4.15, { c: C.green, seg: 5, cap: '' }); b.lathe(0, 4.3, 0, [[0.17, 0], [0.29, 0.62]], { c: C.warm, glow: 0.95, seg: 6, flat: true }); b.lathe(0, 4.92, 0, [[0.4, 0], [0.13, 0.26], [0, 0.34]], { c: C.greenD, seg: 6 }); },
    near(b) {
      b.lathe(0, 0, 0, [[0.34, 0], [0.34, 0.22], [0.2, 0.36], [0.17, 0.95], [0.21, 1.02], [0.115, 1.2]], { c: C.green, t: 'metal', seg: 8, ao0: 0.6 });
      b.lathe(0, 3.4, 0, [[0.09, 0], [0.17, 0.07], [0.09, 0.14]], { c: C.greenD, seg: 8 }); b.bar([-0.42, 3.62, 0], [0.42, 3.62, 0], 0.08, { c: C.green });
      b.lathe(0, 4.1, 0, [[0.08, 0], [0.22, 0.1], [0.22, 0.2], [0.05, 0.2]], { c: C.greenD, seg: 6, flat: true }); b.lathe(0, 4.86, 0, [[0.28, 0], [0.41, 0.06], [0.39, 0.1]], { c: C.greenD, seg: 6 });
      for (let i = 0; i < 6; i++) { if (i % 2) continue; const a = (i / 6) * P * 2, c = Math.cos(a), s = Math.sin(a); b.bar([c * 0.175, 4.3, s * 0.175], [c * 0.295, 4.9, s * 0.295], 0.045, { c: C.greenD, ends: false }); }
      ball(b, 0, 5.28, 0, 0.08, { c: C.green });
    },
    solids: [[-0.17, 0, -0.17, 0.17, 4.2, 0.17], [-0.32, 4.2, -0.32, 0.32, 5.2, 0.32]],
  });
  add('lamp_park', {
    base(b) { b.cyl(0, 0, 0, 0.1, 0.075, 2.95, { c: C.greenD, seg: 5, cap: '' }); b.blob(0, 3.3, 0, 0.3, 0.32, 0.3, { c: C.warm, glow: 0.95, seg: 7, rings: 5 }); },
    near(b) {
      b.lathe(0, 0, 0, [[0.28, 0], [0.28, 0.16], [0.15, 0.3], [0.13, 0.7], [0.17, 0.76], [0.1, 0.86]], { c: C.green, t: 'metal', seg: 8, ao0: 0.6 });
      b.lathe(0, 2.82, 0, [[0.07, 0], [0.2, 0.1], [0.23, 0.2], [0.15, 0.24]], { c: C.green, seg: 8 }); b.lathe(0, 3.52, 0, [[0.2, 0], [0.22, 0.05], [0.06, 0.16], [0, 0.26]], { c: C.green, seg: 8 });
    },
    solids: [[-0.14, 0, -0.14, 0.14, 3, 0.14], [-0.28, 3, -0.28, 0.28, 3.65, 0.28]],
  });
  add('lantern', {
    near(b) {
      b.box(0, 0, 0, 0.36, 0.07, 0.36, { c: C.dark, no: 'b' }); b.box(0, 0.07, 0, 0.25, 0.34, 0.25, { c: C.warm, glow: 0.95, no: 'tb' });
      for (const x of [-1, 1]) for (const z of [-1, 1]) b.box(x * 0.14, 0.07, z * 0.14, 0.05, 0.34, 0.05, { c: C.dark, no: 'tb' });
      b.lathe(0, 0.41, 0, [[0.27, 0], [0.08, 0.15], [0, 0.17]], { c: C.redD, seg: 8 }); b.tube([[-0.1, 0.5, 0], [-0.08, 0.68, 0], [0.08, 0.68, 0], [0.1, 0.5, 0]], 0.02, { c: C.dark, seg: 4 });
    },
  });
  // ---------------------------------------------------------------- traffic light: pole at the corner, arm over the road towards +Z
  add('traffic_light', {
    base(b) { b.cyl(0, 0, 0, 0.15, 0.11, 6.5, { c: C.iron, seg: 6, cap: 't' }); b.bar([0, 6.2, 0.05], [0, 6.45, 5.4], 0.17, { c: C.iron }); b.box(0, 4.95, 5.1, 0.4, 1.3, 0.4, { c: C.yellow, no: 'tb' }); },
    near(b) {
      b.lathe(0, 0, 0, [[0.36, 0], [0.36, 0.2], [0.2, 0.34], [0.17, 0.7]], { c: C.iron, t: 'metal', seg: 8, ao0: 0.6 }); b.bar([0, 5.3, 0.08], [0, 6.2, 1.1], 0.1, { c: C.iron, ends: false });
      head(b, 6.3, 5.1); head(b, 6.22, 2.7); b.lathe(0, 6.42, 0, [[0.17, 0], [0.17, 0.12], [0, 0.22]], { c: C.yellow, seg: 6 });
      b.box(0, 2.35, 0.3, 0.3, 0.72, 0.28, { c: C.yellow, t: 'metal', bevel: 0.05 }); for (const s of [1, -1]) { b.push().move(s * 0.155, 2.71, 0.3).rotY(s * H); pic(b, 0, 0.15, 0.005, 0.2, 0.2, { c: 0xff5a3c, glow: 0.8 }); pic(b, 0, -0.15, 0.005, 0.2, 0.2, { c: 0x58e08a, glow: 0.8 }); b.pop(); }
      b.box(0, 1.05, 0.17, 0.16, 0.24, 0.1, { c: C.yellow, bevel: 0.03 }); face(b, 0, 1.18, 0.225, 0, () => b.disc(0, 0, 0, 0.045, { c: C.red, glow: 0.4, seg: 6 }));
    },
    solids: [[-0.2, 0, -0.2, 0.2, 6.5, 0.2], [-0.12, 6.15, 0.2, 0.12, 6.5, 5.45], [-0.28, 4.9, 4.8, 0.28, 6.2, 5.4], [-0.28, 4.85, 2.4, 0.28, 6.15, 3]],
  });
  // ---------------------------------------------------------------- seats
  add('bench', {
    near(b) {
      for (const z of [-0.17, 0.04, 0.25]) b.box(0, 0.42, z, 1.9, 0.07, 0.18, { t: 'wood', c: C.woodL, side: { ao: 0.85 }, no: 'b' });
      for (const y of [0.62, 0.84]) b.at(0, y, -0.3 - (y - 0.6) * 0.22, 0, () => b.box(0, 0, 0, 1.9, 0.17, 0.07, { t: 'wood', c: C.woodL }));
      for (const x of [-0.72, 0.72]) {
        b.bar([x, 0, 0.27], [x, 0.42, 0.2], 0.09, { c: C.iron, ends: false }); b.bar([x, 0, -0.34], [x, 0.44, -0.22], 0.09, { c: C.iron, ends: false }); b.box(x, 0.34, 0.02, 0.09, 0.08, 0.6, { c: C.iron, no: 'tb' });
        b.bar([x, 0.4, -0.31], [x, 1.02, -0.44], 0.08, { c: C.iron }); b.box(x * 1.2, 0.64, 0, 0.09, 0.07, 0.62, { c: C.iron }); b.bar([x * 1.2, 0.42, 0.25], [x * 1.2, 0.66, 0.25], 0.07, { c: C.iron, ends: false });
      }
    },
    solids: [[-0.95, 0, -0.27, 0.95, 0.49, 0.35], [-0.95, 0.49, -0.42, 0.95, 1.01, -0.26]],
  });
  add('bus_stop', {
    base(b) { b.box(0, 2.45, 0, 4.2, 0.2, 1.8, { c: C.teal, t: 'metal', top: { ao: 0.95 } }); b.box(0, 0.35, -0.75, 3.7, 1.95, 0.06, { c: 0x9cc6d2, t: 'plain', no: 'tb' }); for (const x of [-1.95, 1.95]) b.box(x, 0, -0.72, 0.16, 2.45, 0.16, { c: C.iron, no: 'tb' }); },
    near(b) {
      b.box(0, 2.42, 0, 4.3, 0.26, 1.9, { c: C.teal, t: 'metal', bevel: 0.07 }); for (const x of [-1.95, 1.95]) { b.box(x, 0, 0.7, 0.14, 2.45, 0.14, { c: C.iron, no: 'tb', ao0: 0.6 }); b.box(x, 0, -0.72, 0.26, 0.14, 0.3, { c: C.dark, no: 'b' }); }
      for (const y of [0.3, 1.35, 2.26]) b.box(0, y, -0.75, 3.8, 0.09, 0.13, { c: C.iron }); for (const x of [-0.65, 0.65]) b.box(x, 0.35, -0.75, 0.09, 1.95, 0.12, { c: C.iron, no: 'tb' });
      b.box(-0.6, 0.45, -0.42, 2.3, 0.09, 0.46, { t: 'wood', c: C.woodL }); for (const x of [-1.5, 0.3]) b.box(x, 0, -0.42, 0.12, 0.45, 0.34, { c: C.iron, no: 'tb' });
      b.box(1.95, 0.5, 0, 0.16, 1.7, 1.15, { c: C.iron }); for (const s of [1, -1]) { b.push().move(1.95 + s * 0.09, 1.35, 0).rotY(s * H); pic(b, 0, 0, 0, 0.95, 1.45, { t: 'icons', uv: cell(s > 0 ? 1 : 2, 0) }); b.pop(); }
      b.box(0, 2.68, 0.85, 1.5, 0.4, 0.1, { c: C.cream }); pic(b, -0.4, 2.88, 0.905, 0.34, 0.34, { t: 'icons', uv: cell(2, 2) }); b.box(0.22, 2.8, 0.9, 0.7, 0.16, 0.03, { c: C.teal, no: 'nb' });
    },
    solids: [[-2.1, 2.42, -0.95, 2.1, 2.68, 0.95], [-2, 0, -0.82, 2, 2.42, -0.66], [1.85, 0, -0.6, 2.05, 2.42, 0.78], [-2.04, 0, 0.62, -1.87, 2.42, 0.78], [-1.75, 0, -0.66, 0.55, 0.54, -0.19]],
  });
  // ---------------------------------------------------------------- small street things
  add('mailbox', {
    near(b) {
      for (const x of [-0.25, 0.25]) for (const z of [-0.2, 0.2]) b.box(x, 0, z, 0.1, 0.24, 0.1, { c: C.blueD, no: 'tb', ao0: 0.6 });
      b.box(0, 0.2, 0, 0.74, 0.72, 0.64, { c: C.blue, t: 'metal', bevel: 0.06, no: 't' });
      b.push().move(-0.37, 0.9, 0).rotZ(-H); b.lathe(0, 0, 0, [[0.001, 0], [0.32, 0], [0.32, 0.74], [0.001, 0.74]], { c: C.blue, seg: 8, flat: true, arc: [-H, H].map((a) => a + P) }); b.pop();
      b.box(0, 0.86, 0.3, 0.5, 0.07, 0.07, { c: C.dark }); b.box(0, 0.96, 0.3, 0.56, 0.05, 0.1, { c: C.metalL }); pic(b, 0, 0.55, 0.33, 0.36, 0.26, { c: C.cream }); b.tri(b.vert([-0.18, 0.67, 0.336], [0, 0, 1], 0, 0, { c: C.stoneD }), b.vert([0, 0.53, 0.336], [0, 0, 1], 0, 0, { c: C.stoneD }), b.vert([0.18, 0.67, 0.336], [0, 0, 1], 0, 0, { c: C.stoneD }));
    },
    solids: [[-0.37, 0, -0.32, 0.37, 1.2, 0.32]],
  });
  add('hydrant', {
    near(b) {
      b.lathe(0, 0, 0, [[0.24, 0], [0.24, 0.08], [0.15, 0.11], [0.16, 0.55], [0.21, 0.58], [0.21, 0.65], [0.15, 0.78], [0.06, 0.84], [0.06, 0.92], [0, 0.93]], { c: C.red, t: 'metal', seg: 8, ao0: 0.65 });
      for (const a of [H, -H]) face(b, 0, 0.45, 0, a, () => b.cyl(0, 0.1, 0, 0.085, 0.085, 0.15, { c: C.cream, seg: 6 })); face(b, 0, 0.42, 0, 0, () => b.cyl(0, 0.1, 0, 0.115, 0.115, 0.15, { c: C.cream, seg: 8 }));
    },
    solids: [[-0.2, 0, -0.2, 0.2, 0.88, 0.2]],
  });
  add('trash', {
    near(b) {
      b.lathe(0, 0, 0, [[0.27, 0], [0.33, 0.82]], { c: C.green, t: 'corrugated', m: 0.5, seg: 8, ao0: 0.6 }); for (const y of [0.1, 0.74]) b.lathe(0, y, 0, [[0.315 + y * 0.04, 0], [0.315 + y * 0.04, 0.1]], { c: C.greenD, seg: 8 });
      b.lathe(0, 0.84, 0, [[0.37, 0], [0.37, 0.08], [0.2, 0.2]], { c: C.greenD, t: 'metal', seg: 8 }); b.disc(0, 1.0, 0, 0.23, { c: C.dark, seg: 8 });
    },
    solids: [[-0.3, 0, -0.3, 0.3, 1.02, 0.3]],
  });
  add('planter', {
    near(b) {
      b.box(0, 0.06, 0, 1.7, 0.56, 0.74, { t: 'wood', c: C.wood, no: 'tb', ao0: 0.7 }); for (const x of [-0.85, 0.85]) for (const z of [-0.36, 0.36]) b.box(x, 0, z, 0.14, 0.7, 0.14, { t: 'wood', c: C.woodD, no: 'b', ao0: 0.7 });
      b.quad([-0.8, 0.55, 0.35], [0.8, 0.55, 0.35], [0.8, 0.55, -0.35], [-0.8, 0.55, -0.35], { t: 'dirt', c: C.dirt });
      b.blob(-0.48, 0.62, 0, 0.36, 0.3, 0.32, { t: 'leaf', c: C.leaf, seg: 6, rings: 4, lump: 0.25, ao0: 0.55 }); leaves(b, 0.35, 0.55, 0, 7, 0.62);
      for (const [x, y, z, c] of [[-0.62, 0.9, 0.12, C.pink], [-0.35, 0.92, -0.05, C.ochre], [-0.45, 0.82, 0.27, C.cream], [0.05, 0.7, 0.24, C.pink]]) ball(b, x, y, z, 0.075, { c, seg: 5, rings: 2 });
    },
    solids: [[-0.92, 0, -0.43, 0.92, 0.66, 0.43]],
  });
  add('barrier', {
    near(b) {
      for (const x of [-0.65, 0.65]) { b.bar([x, 0, 0.32], [x, 1.02, 0.02], 0.1, { c: C.woodL, t: 'wood' }); b.bar([x, 0, -0.32], [x, 1.02, -0.02], 0.1, { c: C.woodL, t: 'wood' }); }
      for (const y of [0.42, 0.78]) { b.box(0, y, 0, 1.9, 0.24, 0.12, { c: C.cream, no: 'ns', bevel: 0 }); for (const s of [0, P]) { b.push().rotY(s); for (const x of [-0.475, 0.475]) pic(b, x, y + 0.12, 0.061, 0.95, 0.24, { t: 'dial', uv: [0.01, 0.06, 0.24, 0.19] }); b.pop(); } }
      for (const x of [-0.65, 0.65]) ball(b, x, 1.12, 0, 0.1, { c: 0xffa63a, glow: 0.8 });
    },
    solids: [[-0.95, 0, -0.16, 0.95, 1.04, 0.16]],
  });
  add('cone', {
    near(b) { b.box(0, 0, 0, 0.56, 0.07, 0.56, { c: 0xd9652c, no: 'b' }); b.lathe(0, 0.07, 0, [[0.2, 0], [0.155, 0.22]], { c: 0xe0702f, seg: 8 }); b.lathe(0, 0.29, 0, [[0.155, 0], [0.11, 0.2]], { c: C.cream, seg: 8 }); b.lathe(0, 0.49, 0, [[0.11, 0], [0.05, 0.28], [0, 0.29]], { c: 0xe0702f, seg: 8 }); },
    solids: [[-0.2, 0, -0.2, 0.2, 0.7, 0.2]],
  });
  // ---------------------------------------------------------------- stands
  add('news_stand', {
    base(b) { b.box(0, 0, -0.1, 2.4, 2.3, 1.1, { c: C.green, t: 'metal', no: 'tb', ao0: 0.7 }); b.box(0, 2.3, 0, 2.7, 0.16, 1.5, { c: C.greenD }); },
    near(b) {
      b.box(0, 2.28, 0, 2.8, 0.22, 1.6, { c: C.greenD, t: 'metal', bevel: 0.07 }); awning(b, 0, 2.2, 0.45, 2.5, 0.8, 0.35, C.red);
      b.box(0, 1.05, 0.46, 2.1, 1.05, 0.04, { c: C.warm, ao: 0.9, no: 'nb' }); b.box(0, 0.82, 0.62, 2.4, 0.1, 0.42, { t: 'wood', c: C.woodL });
      for (let i = 0; i < 4; i++) { const x = -0.78 + i * 0.52; b.box(x, 1.15, 0.5, 0.42, 0.58, 0.05, { c: [C.cream, C.ochre, C.teal, C.pink][i], no: 'nb' }); pic(b, x, 1.48, 0.53, 0.34, 0.34, { t: 'icons', uv: cell(i, 1) }); }
      for (let i = 0; i < 3; i++) { b.box(-0.75 + i * 0.75, 0.92, 0.62, 0.48, 0.1 + i * 0.03, 0.32, { c: [0xe6dfcf, 0xd9cfb8, 0xe6dfcf][i], no: 'b' }); pic(b, -0.75 + i * 0.75, 0.42, 0.455, 0.6, 0.6, { t: 'icons', uv: cell(i, 0) }); }
    },
    solids: [[-1.4, 2.28, -0.8, 1.4, 2.5, 0.8], [-1.2, 0, -0.65, 1.2, 2.28, 0.45], [-1.2, 0.8, 0.45, 1.2, 0.93, 0.83]],
  });
  add('fruit_stand', {
    base(b) { b.quad([-1.55, 2.2, 1.15], [1.55, 2.2, 1.15], [1.55, 2.65, 0], [-1.55, 2.65, 0], { t: 'stripe', m: 0.7, c: C.red }); b.quad([1.55, 2.2, -1.15], [-1.55, 2.2, -1.15], [-1.55, 2.65, 0], [1.55, 2.65, 0], { t: 'stripe', m: 0.7, c: C.red }); b.box(0, 0, 0, 2.6, 0.75, 1.3, { t: 'wood', c: C.wood, no: 'b', ao0: 0.65 }); },
    near(b) {
      for (const x of [-1.4, 1.4]) { for (const z of [-0.8, 0.8]) b.box(x, 0, z, 0.12, 2.36, 0.12, { t: 'wood', c: C.woodD, no: 'tb', ao0: 0.7 }); b.box(x, 2.2, 0, 0.1, 0.1, 1.7, { t: 'wood', c: C.woodD }); }
      for (const s of [1, -1]) two(b, [[-1.55 * s, 1.97, 1.15 * s], [1.55 * s, 1.97, 1.15 * s], [1.55 * s, 2.2, 1.15 * s], [-1.55 * s, 2.2, 1.15 * s]], { t: 'stripe', m: 0.7, c: C.red });
      b.quad([-1.55, 2.17, 1.14], [-1.55, 2.62, 0], [1.55, 2.62, 0], [1.55, 2.17, 1.14], { c: 0xd8a08c, ao: 0.7 }); b.quad([1.55, 2.17, -1.14], [1.55, 2.62, 0], [-1.55, 2.62, 0], [-1.55, 2.17, -1.14], { c: 0xd8a08c, ao: 0.7 });
      [[0xe08a2c, 0], [0xc94432, 0], [0xeecb45, 'banana'], [0x86b23f, 0]].forEach(([c, k], i) => tray(b, (i - 1.5) * 0.68, 0.75, 0.22, 0.64, 0.86, c, k));
      b.box(0, 0.75, -0.42, 2.6, 0.32, 0.4, { t: 'wood', c: C.woodL, no: 'b' }); for (const [x, c] of [[-1, 0x4d8a3c], [-0.5, 0x4d8a3c], [0.05, C.ochre], [0.5, C.ochre], [1, 0x7a4f8c]]) b.blob(x, 1.2, -0.42, 0.2, 0.17, 0.17, { c, seg: 6, rings: 4, ao0: 0.6 });
      b.box(0, 0.34, 0.66, 0.9, 0.36, 0.04, { c: C.cream, no: 'nb' }); pic(b, -0.22, 0.52, 0.69, 0.32, 0.32, { t: 'icons', uv: cell(0, 0) }); pic(b, 0.22, 0.52, 0.69, 0.32, 0.32, { t: 'icons', uv: cell(1, 0) });
    },
    solids: [[-1.3, 0, -0.65, 1.3, 0.98, 0.65], [-1.55, 2.1, -1.15, 1.55, 2.32, 1.15], [-1.55, 2.32, -0.6, 1.55, 2.6, 0.6], ...[-1.4, 1.4].flatMap((x) => [-0.8, 0.8].map((z) => [x - 0.07, 0, z - 0.07, x + 0.07, 2.1, z + 0.07]))],
  });
  add('kiosk', {
    base(b) { b.box(0, 0, -0.1, 3, 2.7, 2.3, { c: C.teal, t: 'wood', no: 'tb', ao0: 0.65 }); b.lathe(0, 2.75, -0.05, [[2.35, 0], [0.5, 0.8], [0.2, 0.9]], { t: 'stripe', c: C.ochre, seg: 4, bays: 12, flat: true, arc: [P / 4, P / 4 + P * 2], rz: 0.88 }); },
    near(b) {
      b.box(0, 0, -0.1, 3.16, 0.24, 2.46, { t: 'stone', c: C.stone, no: 'b', bevel: 0.05 }); for (const x of [-1.5, 1.5]) for (const z of [-1.25, 1.05]) b.box(x, 0.2, z, 0.2, 2.5, 0.2, { t: 'wood', c: C.cream, no: 'tb' });
      b.box(0, 1.1, 1.06, 2.3, 1.05, 0.05, { c: 0x3a4148, no: 'nb' }); b.box(0, 1.2, 1.085, 1.1, 0.5, 0.02, { c: C.warm, glow: 0.35, no: 'nbtew' }); b.box(0, 0.98, 1.22, 2.6, 0.12, 0.5, { t: 'wood', c: C.woodL, bevel: 0.03 });
      for (const x of [-1.2, 1.2]) b.box(x, 1.08, 1.1, 0.12, 1.1, 0.1, { c: C.cream, no: 'nb' }); b.box(0, 2.15, 1.1, 2.9, 0.1, 0.12, { c: C.cream });
      b.box(0, 2.28, 1.2, 2.5, 0.66, 0.1, { t: 'wood', c: C.woodD, bevel: 0.03 }); pic(b, 0, 2.61, 1.257, 2.34, 0.56, { t: 'soon', uv: [0.01, 0.76, 0.99, 0.99] });
      b.box(0, 2.66, -0.05, 3.5, 0.12, 2.95, { c: C.cream, t: 'wood' }); for (const x of [-0.75, 0.75]) pic(b, x, 0.62, 1.056, 0.55, 0.55, { t: 'icons', uv: cell(x < 0 ? 3 : 0, 0) });
      ball(b, 0, 3.75, -0.05, 0.2, { c: C.red, seg: 8, rings: 5 });
    },
    solids: [[-1.6, 0, -1.33, 1.6, 2.66, 1.13], [-1.75, 2.66, -1.55, 1.75, 2.9, 1.42], [-1.1, 2.9, -0.95, 1.1, 3.25, 0.85], [-0.55, 3.25, -0.5, 0.55, 3.6, 0.4], [-1.3, 0.98, 1.1, 1.3, 1.1, 1.47]],
  });
  // ---------------------------------------------------------------- boxes and barrels
  const CR = { t: 'crate', uv: [0, 0, 1, 1], c: 0xd8b07a, bevel: 0.035, ao0: 0.75, no: 'b' };
  add('crate', { near(b) { b.box(0, 0, 0, 1, 1, 1, CR); }, solids: [[-0.5, 0, -0.5, 0.5, 1, 0.5]] });
  add('crate_stack', {
    near(b) { b.box(-0.56, 0, 0, 1, 1, 1, CR); b.at(0.58, 0, 0.06, 0.1, () => b.box(0, 0, 0, 1, 1, 1, CR)); b.at(0.02, 1, 0, -0.16, () => b.box(0, 0, 0, 0.9, 0.9, 0.9, CR)); },
    far(b) { b.box(0, 0, 0, 2.1, 1, 1, { t: 'wood', c: C.woodL, no: 'b' }); b.box(0, 1, 0, 0.9, 0.9, 0.9, { t: 'wood', c: C.woodL, no: 'b' }); },
    solids: [[-1.06, 0, -0.5, 1.12, 1, 0.55], [-0.48, 1, -0.48, 0.52, 1.9, 0.48]],
  });
  add('barrel', {
    near(b) { b.lathe(0, 0, 0, [[0.3, 0], [0.38, 0.28], [0.38, 0.66], [0.3, 0.94]], { t: 'bark', m: 0.9, c: C.woodL, seg: 9, ao0: 0.65 }); for (const [y, r] of [[0.12, 0.355], [0.74, 0.378]]) b.lathe(0, y, 0, [[r, 0], [r + (y < 0.4 ? 0.03 : -0.03), 0.1]], { c: C.iron, seg: 9 }); b.disc(0, 0.9, 0, 0.31, { t: 'wood', c: C.woodL, seg: 9, ao: 0.8 }); },
    solids: [[-0.34, 0, -0.34, 0.34, 0.94, 0.34]],
  });
  add('dumpster', {
    near(b) {
      const g = C.teal; b.box(0, 0.2, 0, 2.1, 1, 1.15, { c: g, t: 'metal', no: 'tb', ao0: 0.6 }); for (const x of [-0.7, 0, 0.7]) b.box(x, 0.28, 0.6, 0.12, 0.8, 0.08, { c: 0x448d82, no: 'nb' });
      b.box(0, 1.14, 0, 2.24, 0.1, 1.28, { c: 0x3c7d74 }); for (const x of [-0.53, 0.53]) { b.push().move(x, 1.24, -0.6).rotX(x < 0 ? 0 : -0.16); b.box(0, 0, 0.6, 1.02, 0.07, 1.2, { c: 0x3a4148, no: 'b' }); b.pop(); }
      for (const s of [-1, 1]) { b.box(s * 1.1, 0.72, 0, 0.14, 0.14, 0.7, { c: C.dark }); for (const z of [-0.38, 0.38]) face(b, s * 0.82 - 0.06, 0.12, z, H, () => b.cyl(0, 0, 0, 0.12, 0.12, 0.12, { c: C.rubber, seg: 5 })); }
    },
    solids: [[-1.1, 0, -0.62, 1.1, 1.34, 0.62]],
  });
  add('trash_bags', { near(b) { for (const [x, z, r, c] of [[-0.35, 0, 0.36, 0x3d454d], [0.3, 0.06, 0.32, 0x4a5a4e], [0.02, 0.34, 0.27, 0x3d454d]]) { b.blob(x, r * 0.75, z, r, r * 0.85, r, { c, seg: 6, rings: 3, lump: 0.2, seed: x * 9 + 2, ao0: 0.5 }); b.cyl(x, r * 1.45, z, 0.05, 0.1, 0.13, { c, seg: 5, cap: 't' }); } } });
  // ---------------------------------------------------------------- cafe and beach
  add('cafe_table', {
    near(b) {
      b.lathe(0, 0, 0, [[0.3, 0], [0.27, 0.05], [0.06, 0.1], [0.055, 0.72]], { c: C.iron, seg: 6, ao0: 0.7 }); b.lathe(0, 0.72, 0, [[0.5, 0], [0.53, 0.04], [0.5, 0.08]], { c: C.woodL, seg: 10 }); b.disc(0, 0.8, 0, 0.5, { t: 'wood', c: C.woodL, seg: 10 });
      b.cyl(0.15, 0.8, 0.1, 0.05, 0.065, 0.12, { c: C.cream, seg: 6 }); b.cyl(-0.16, 0.8, -0.08, 0.05, 0.06, 0.16, { c: C.ochre, seg: 6 });
      for (const [x, r] of [[-0.85, H], [0.85, -H]]) b.at(x, 0, 0, r, () => { b.box(0, 0.4, 0, 0.46, 0.08, 0.46, { c: C.red, t: 'wood' }); for (const u of [-0.18, 0.18]) { b.box(u, 0, 0.17, 0.07, 0.4, 0.07, { c: C.iron, no: 'tb' }); b.box(u, 0, -0.19, 0.07, 0.92, 0.07, { c: C.iron, no: 'b' }); } b.box(0, 0.66, -0.2, 0.46, 0.24, 0.08, { c: C.red, t: 'wood' }); });
    },
    solids: [[-0.45, 0, -0.45, 0.45, 0.8, 0.45], [-1.08, 0, -0.23, -0.62, 0.48, 0.23], [0.62, 0, -0.23, 1.08, 0.48, 0.23]],
  });
  for (const [n, r, y, h] of [['parasol', 1.5, 2.15, 0.6], ['umbrella_beach', 1.75, 2.1, 0.75]]) add(n, {      // white paint = tint with put(..., { tint }); default warm red
    base(b) { b.lathe(0, y, 0, [[r, 0], [r * 0.55, h * 0.62], [0.04, h]], { t: 'stripe', c: 0xffffff, seg: 8, bays: 8 }); },
    near(b) {
      b.lathe(0, y - 0.2, 0, [[r * 1.01, 0], [r * 1.01, 0.21]], { t: 'stripe', c: 0xffffff, seg: 8, bays: 8 }); b.lathe(0, y - 0.2, 0, [[r * 0.995, 0.2], [r * 0.995, 0]], { t: 'stripe', c: 0xffffff, seg: 8, bays: 8, ao: 0.7 }); b.lathe(0, y - 0.02, 0, [[0.04, h * 0.95], [r, 0]], { c: C.cream, seg: 8, ao: 0.62 });
      b.cyl(0, 0, 0, 0.05, 0.05, y + h, { c: C.woodL, seg: 5, cap: '' }); ball(b, 0, y + h + 0.05, 0, 0.09, { c: C.ochre });
      if (n === 'parasol') b.lathe(0, 0, 0, [[0.32, 0], [0.3, 0.1], [0.07, 0.16]], { c: C.stoneD, t: 'concrete', seg: 8 }); else b.blob(0, 0, 0, 0.35, 0.14, 0.35, { half: true, t: 'sand', c: 0xecd29a, seg: 6, rings: 2 });
    },
    solids: [[-0.06, 0, -0.06, 0.06, y, 0.06], [-r * 0.8, y, -r * 0.8, r * 0.8, y + h * 0.45, r * 0.8], [-r * 0.4, y + h * 0.45, -r * 0.4, r * 0.4, y + h * 0.85, r * 0.4]],
  });
  add('sunbed', {
    near(b) {
      b.box(0, 0.22, 0.25, 0.72, 0.08, 1.45, { t: 'wood', c: C.woodL }); for (const x of [-0.3, 0.3]) for (const z of [-0.35, 0.85]) b.box(x, 0, z, 0.09, 0.22, 0.09, { t: 'wood', c: C.wood, no: 'tb' });
      b.box(0, 0.3, 0.25, 0.64, 0.1, 1.4, { t: 'stripe', m: 0.32, c: 0xffffff, no: 'b' }); b.push().move(0, 0.3, -0.42).rotX(0.75); b.box(0, 0, -0.35, 0.72, 0.07, 0.75, { t: 'wood', c: C.woodL }); b.box(0, 0.07, -0.35, 0.64, 0.1, 0.72, { t: 'stripe', m: 0.32, c: 0xffffff, no: 'b' }); b.box(0, 0.17, -0.55, 0.46, 0.1, 0.22, { c: C.cream, bevel: 0.04 }); b.pop();
    },
    solids: [[-0.36, 0, -0.45, 0.36, 0.4, 0.97], [-0.36, 0, -1, 0.36, 0.72, -0.45]],
  });
  // ---------------------------------------------------------------- fences, harbour bits
  add('fence_wood', {
    near(b) {
      for (const x of [-1, 1]) { b.box(x, 0, 0, 0.2, 1.12, 0.2, { t: 'wood', c: C.wood, no: 'tb', ao0: 0.65 }); b.box(x, 1.12, 0, 0.25, 0.07, 0.25, { t: 'wood', c: C.woodL }); }
      for (const y of [0.35, 0.8]) b.box(0, y, 0, 1.82, 0.17, 0.1, { t: 'wood', c: C.wood, no: 'ew', m: 1 });
    },
    solids: [[-1.1, 0, -0.1, 1.1, 1.17, 0.1]],
  });
  add('fence_park', {
    near(b) {
      for (const x of [-1.5, 1.5]) { b.box(x, 0, 0, 0.2, 1.05, 0.2, { c: C.stone, t: 'stone', no: 'tb', ao0: 0.65 }); b.box(x, 1.05, 0, 0.28, 0.1, 0.28, { c: C.stone }); }
      for (const y of [0.16, 0.78]) b.box(0, y, 0, 2.8, 0.08, 0.07, { c: C.greenD, no: 'ew' }); for (let i = 0; i < 7; i++) b.box(-1.2 + i * 0.4, 0.05, 0, 0.07, 0.9, 0.05, { c: C.green, no: 'b' });
    },
    solids: [[-1.6, 0, -0.1, 1.6, 1.05, 0.1]],
  });
  add('lifebuoy', {      // hangs on a wall or post: back at z = 0, centre 0.45 up
    near(b) { b.push().move(0, 0.45, 0.1); for (let k = 0; k < 8; k++) { const a0 = (k / 8) * P * 2 + 0.2, p = [0, 0.5, 1].map((t) => { const a = a0 + (t * P) / 4; return [Math.cos(a) * 0.32, Math.sin(a) * 0.32, 0]; }); b.tube(p, 0.1, { c: k % 2 ? C.red : C.cream, seg: 5 }); } b.pop(); },
  });
  add('rope_coil', { near(b) { for (let i = 0; i < 3; i++) { const r = 0.36 - i * 0.03; b.tube(Array.from({ length: 9 }, (_, k) => [Math.cos((k / 9) * P * 2) * r, 0.07 + i * 0.12, Math.sin((k / 9) * P * 2) * r]), 0.07, { t: 'rope', c: C.rope, seg: 5, closed: true, ao: 0.75 + i * 0.12 }); } } });
  add('piling', {
    base(b) { b.cyl(0, 0, 0, 0.26, 0.23, 3, { t: 'bark', c: C.wood, seg: 7, ao0: 0.6, top: { t: 'wood', c: C.woodL } }); },
    near(b) { for (const y of [2.35, 2.47]) b.lathe(0, y, 0, [[0.25, 0], [0.31, 0.06], [0.25, 0.12]], { t: 'rope', c: C.rope, seg: 7 }); b.lathe(0, 2.94, 0, [[0.26, 0], [0.26, 0.06]], { c: C.woodD, seg: 7 }); },
    solids: [[-0.23, 0, -0.23, 0.23, 3, 0.23]],
  });
}
