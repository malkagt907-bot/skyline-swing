// Airfield pad with its causeway, and the sand islet.
import { ANCHOR, rng } from '../../layout.js';
import { isletR, isletProfile, isletY, boulder, mixC, ss } from './shape.js';
const CON = 0xc4beb1, CAP = 0xdad4c6;

export function buildPad(w) {
  const A = ANCHOR.airfield, x0 = A.x - A.w / 2, x1 = A.x + A.w / 2, z0 = A.z - A.d / 2, z1 = A.z + A.d / 2, E = 1.2, G = 5;
  w.solid(x0, -5, z0, x1, 0, z1, 'airfield');
  // top: coping strip, grass border, tarmac (cut into cells; nothing overlaps)
  const xs = [x0 + E, x0 + G]; for (let x = x0 + G + 15; x < x1 - G - 6; x += 15) xs.push(x); xs.push(x1 - G, x1 - E);
  const zs = [z0 + E, z0 + G, z0 + 20, z0 + 35, z0 + 50, z0 + 64, z1 - G, z1 - E];
  for (let i = 0; i + 1 < xs.length; i++) for (let j = 0; j + 1 < zs.length; j++) {
    const cx = (xs[i] + xs[i + 1]) / 2, rim = i === 0 || i === xs.length - 2 || j === zs.length - 2 || (j === 0 && Math.abs(cx - A.x) > 15);
    const a = xs[i], b = xs[i + 1], c = zs[j], d = zs[j + 1], o = rim ? { t: 'grass', c: 0x86ad54 } : { t: 'asphalt', c: 0x8d8a88 };
    w.base(cx, (c + d) / 2).quad([a, 0, d], [b, 0, d], [b, 0, c], [a, 0, c], { ...o, u0: a / 8, v0: -d / 8 });
  }
  // quay edge: rounded coping + battered side with buttresses going down into the sea
  const side = (ax, az, bx, bz, nx, nz) => {
    const L = Math.hypot(bx - ax, bz - az), n = Math.round(L / 19), ry = Math.atan2(nx, nz);
    for (let i = 0; i < n; i++) {
      const k = (i + 0.5) / n, x = ax + (bx - ax) * k, z = az + (bz - az) * k, l = L / n;
      if (nz < 0 && Math.abs(x - A.x) < 12) { w.base(x, z).at(x, 0, z, ry, (b) => b.box(0, -0.5, -0.6, l, 0.5, 1.2, { t: 'concrete', c: CAP, no: 'b' })); continue; }
      w.base(x, z).at(x, 0, z, ry, (b) => {
        b.box(0, -0.75, -0.5, l, 1.05, 1.5, { t: 'concrete', c: CAP, bevel: 0.16, no: 'bew' });
        b.quad([-l / 2, -4.5, 0.5], [l / 2, -4.5, 0.5], [l / 2, -0.7, 0.05], [-l / 2, -0.7, 0.05], { t: 'stone', c: 0xb3a893, m: 3.4, ao0: 0.5 });
        for (const q of [-l / 4, l / 4]) b.box(q, -4.5, 0.25, 1.5, 3.95, 0.9, { t: 'concrete', c: CON, bevel: 0.14, no: 'bn', ao0: 0.45 });
      });
      w.near(x, z).at(x, 0, z, ry, (b) => { for (const q of [-l / 4, l / 4]) { b.cyl(q, -1.95, 0.95, 0.34, 0.34, 1.15, { t: 'plain', c: 0x4a4c50, seg: 8, cap: 't' }); b.cyl(q, 0.28, -0.55, 0.2, 0.26, 0.42, { t: 'metal', c: 0x55606a, seg: 8 }); } });
      const c = Math.abs(nx); w.solid(x - (c ? 0.75 : l / 2) - nx * 0.5, -5, z - (c ? l / 2 : 0.75) - nz * 0.5, x + (c ? 0.75 : l / 2) - nx * 0.5, 0.3, z + (c ? l / 2 : 0.75) - nz * 0.5, 'airfield');
    }
  };
  side(x0, z1, x1, z1, 0, 1); side(x1, z1, x1, z0, 1, 0); side(x1, z0, x0, z0, 0, -1); side(x0, z0, x0, z1, -1, 0);
  // causeway
  const cw = 7, za = 160.6, zb = z0 + 0.1, n = 3;
  for (let i = 0; i < n; i++) { const p = za + ((zb - za) * i) / n, q = za + ((zb - za) * (i + 1)) / n; w.base(A.x, p).quad([A.x - cw + 0.8, 0.02, q], [A.x + cw - 0.8, 0.02, q], [A.x + cw - 0.8, 0.02, p], [A.x - cw + 0.8, 0.02, p], { t: 'asphalt', c: 0x8d8a88 }); }
  for (const s of [-1, 1]) { const x = A.x + s * (cw - 0.4), l = zb - za - 0.6; for (let i = 0; i < 2; i++) { const z = za + 0.3 + l * (i + 0.5) / 2; w.base(x, z).box(x, -2.6, z, 1.1, 3.0, l / 2, { t: 'concrete', c: CAP, bevel: 0.14, no: 'b', ao0: 0.5 }); } w.solid(x - 0.55, -3, za, x + 0.55, 0.4, zb, 'airfield'); }
  w.solid(A.x - cw, -3, za, A.x + cw, 0.02, zb, 'airfield');
}

export function buildIslet(w) {
  const I = ANCHOR.islet, b = w.base(I.x, I.z), C = 30, F = [40, 31, 26, 24, 21.5, 19, 15, 11.5], r = rng(88);
  const gr = (a) => 9.2 + 1.3 * Math.sin(a * 3 + 1) + 0.8 * Math.sin(a * 5), V = (f, a, n, o) => { const R = isletR(f, a), x = I.x + Math.cos(a) * R, z = I.z - Math.sin(a) * R; return b.vert([x, isletProfile(f), z], n, x / b.mOf(o), -z / b.mOf(o), o); };
  const rings = (fs, opt) => { let prev = null; for (const f0 of fs) { const st = b.vertexCount; for (let j = 0; j <= C; j++) { const a = (j / C) * 6.28319, f = typeof f0 === 'function' ? f0(a) : f0, sl = (isletProfile(f - 0.8) - isletProfile(f + 0.8)) / 1.6, l = Math.hypot(sl, 1); V(f, a, [Math.cos(a) * sl / l, 1 / l, -Math.sin(a) * sl / l], opt(f)); } if (prev !== null) for (let j = 0; j < C; j++) b.tri(prev + j, prev + j + 1, st + j + 1).tri(prev + j, st + j + 1, st + j); prev = st; } };
  rings([...F, gr], (f) => ({ t: 'sand', c: sandC(f + 22) }));
  rings([gr, 5, 0.01], (f) => ({ t: 'grass', c: f > 8 ? 0xa9bb62 : 0x84b050 }));
  for (const [f, y] of [[5.5, 1.7], [9.5, 1.35], [12.5, 0.9], [15, 0.4], [17.5, -0.3], [20, -1.0], [23, -1.8]]) { const R = f; w.solid(I.x - R * 0.92, -3, I.z - R * 0.4, I.x + R * 0.92, y, I.z + R * 0.4, 'islet'); w.solid(I.x - R * 0.7, -3, I.z - R * 0.7, I.x + R * 0.7, y, I.z + R * 0.7, 'islet'); w.solid(I.x - R * 0.4, -3, I.z - R * 0.92, I.x + R * 0.4, y, I.z + R * 0.92, 'islet'); }
  const put = (n, dx, dz, s, sink = 0.05) => w.put(n, I.x + dx, isletY(I.x + dx, I.z + dz) - sink, I.z + dz, r() * 6.28, s);
  for (const [dx, dz, s] of [[-5, -2, 1.05], [-1, 4, 0.9], [4, -3, 1.15], [7, 3, 0.85], [-8, 4, 0.8], [1, -7, 0.95], [11, -2, 0.75]]) put(s > 0.82 ? 'palm' : 'palm_small', dx, dz, s > 0.82 ? s : 1.3);
  for (const [dx, dz, n, s] of [[-3, 1, 'bush', 1.3], [2, 0, 'bush', 1.5], [5, 1, 'fern', 1.4], [-6, 1.5, 'fern', 1.3], [0, -4, 'banana_plant', 1.1], [-3, -5, 'bush', 1.1], [2, 6, 'bush_flower', 1], [7, -1, 'bush', 1]]) put(n, dx, dz, s);
  for (const [dx, dz, s, k] of [[15, 9, 1.5, 3], [17, 7, 0.9, 4], [-17, -8, 1.3, 5], [-24, 13, 2.1, 6], [27, 10, 2.6, 7], [31, 13, 1.4, 8], [-12, -24, 1.9, 9]]) { const x = I.x + dx, z = I.z + dz; boulder(w.base(x, z), x, Math.max(-2.2, isletY(x, z)) + s * 0.15, z, s * 1.35, s, s * 1.1, k, { wet: true, solid: (...q) => w.solid(...q) }); }
}
/** Sand paint by beach coordinate: dry, warm, damp near the water, sea bed. */
export const sandC = (q) => (q < 37 ? mixC(0xf3dcab, 0xeccf98, ss(10, 37, q)) : q < 47 ? mixC(0xeccf98, 0xb8935f, ss(38, 43.5, q)) : mixC(0xb8935f, 0x86a08a, ss(47, 58, q)));
