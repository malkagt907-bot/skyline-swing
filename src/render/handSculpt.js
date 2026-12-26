// The monkey hand, sculpted in code as ONE continuous surface (no separate pieces): palm, pads, knuckles,
// thumb muscle, tapered fingers and a thick wrist melt into each other, then the shape is turned into a
// mesh once at load. PURE (no three.js), so it can be tested in Node. LEFT hand; the right is mirrored.
// Hand space: wrist at the origin, fingers point -Y, thumb +Z, palm faces -X.

// base, direction, 3 bone lengths, radius at base → tip
export const FINGERS = {
  index:  { base: [0.004, -0.1, 0.0445], dir: [0, -1, 0.1], len: [0.044, 0.032, 0.023], r: [0.0168, 0.0134] },
  middle: { base: [0.007, -0.106, 0.0085], dir: [0, -1, 0.0], len: [0.048, 0.035, 0.025], r: [0.0174, 0.0138] },
  pinky:  { base: [0.004, -0.097, -0.027], dir: [0, -1, -0.12], len: [0.04, 0.029, 0.021], r: [0.0156, 0.0124] },
  thumb:  { base: [-0.012, -0.04, 0.04], dir: [-0.4, -0.7, 0.59], len: [0.036, 0.03, 0.021], r: [0.0182, 0.0142] },
};
const unit = (a) => { const l = Math.hypot(a[0], a[1], a[2]); return [a[0] / l, a[1] / l, a[2] / l]; };
for (const f of Object.values(FINGERS)) { f.dir = unit(f.dir); f.total = f.len[0] + f.len[1] + f.len[2]; }

const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
const step = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const ball = (x, y, z, cx, cy, cz, rx, ry, rz) => {        // ellipsoid (approximate distance)
  const a = (x - cx) / rx, b = (y - cy) / ry, c = (z - cz) / rz, k = Math.hypot(a, b, c);
  return (k - 1) * Math.min(rx, ry, rz);
};
// finger: distance to its axis minus a radius that tapers, bony at the joints, lean in between
function fingerD(f, x, y, z) {
  const px = x - f.base[0], py = y - f.base[1], pz = z - f.base[2], d = f.dir;
  const s = px * d[0] + py * d[1] + pz * d[2], t = Math.min(f.total, Math.max(0, s));
  const bump = (at, w) => Math.exp(-(((s - at) / w) ** 2));
  const r = f.r[0] + (f.r[1] - f.r[0]) * (t / f.total)
    + 0.0019 * bump(f.len[0], 0.0075) + 0.0012 * bump(f.len[0] + f.len[1], 0.0065) - 0.0011 * bump(f.len[0] * 0.5, 0.011) - 0.0006 * bump(f.len[0] + f.len[1] * 0.5, 0.008);
  return Math.hypot(px - d[0] * t, py - d[1] * t, pz - d[2] * t) - r;
}

/** Signed distance to the hand (negative = inside). palmOnly = without the fingers and the thumb. */
export function handD(x, y, z, palmOnly = false) {
  // palm: a rounded slab, a little wider at the knuckles
  const w = 0.0365 + 0.012 * step(-0.03, -0.095, y);
  const qx = Math.max(Math.abs(x - 0.003) - 0.0055, 0), qy = Math.max(Math.abs(y + 0.058) - 0.036, 0), qz = Math.max(Math.abs(z - 0.01) - (w - 0.0155), 0);
  let d = Math.hypot(qx, qy, qz) - 0.0185;
  // wrist + forearm end: as thick as the arm, slightly flattened at the wrist
  const n = step(0.045, -0.005, y), ty = Math.max(y + 0.012, 0) - Math.max(y - 0.07, 0);
  const ex = x / (1 - 0.2 * n), ez = (z - 0.004 * n) / (1 - 0.07 * n);
  d = smin(d, (Math.hypot(ex, y + 0.012 - ty, ez) - 0.047) * 0.85, 0.035);
  d = smin(d, ball(x, y, z, -0.0135, -0.042, 0.0345, 0.0155, 0.033, 0.0165), 0.015);    // thumb muscle
  d = smin(d, ball(x, y, z, -0.0125, -0.046, -0.021, 0.0125, 0.036, 0.0125), 0.013);    // outer palm pad
  d = smin(d, ball(x, y, z, -0.0115, -0.094, 0.009, 0.0105, 0.0105, 0.038), 0.01);    // pad under the fingers
  if (palmOnly) return d;
  let fing = 1;
  for (const k in FINGERS) {
    const f = FINGERS[k], fd = fingerD(f, x, y, z);
    fing = Math.min(fing, k === 'thumb' ? 1 : fd);
    if (k === 'thumb') d = smin(d, fd, 0.02);
    else {
      d = smin(d, ball(x, y, z, f.base[0] + 0.0115, f.base[1] + 0.001, f.base[2], 0.0115, 0.0125, 0.0115), 0.007);       // bony knuckle
      // tendon: a ridge on the back of the hand from the knuckle to the middle of the wrist
      const ax = f.base[0] + 0.0155, ay = f.base[1] + 0.006, bx = 0.0225, by = -0.012, bz = f.base[2] * 0.45 + 0.003;
      const vx = bx - ax, vy = by - ay, vz = bz - f.base[2], h = Math.min(1, Math.max(0, ((x - ax) * vx + (y - ay) * vy + (z - f.base[2]) * vz) / (vx * vx + vy * vy + vz * vz)));
      d = smin(d, Math.hypot(x - ax - vx * h, y - ay - vy * h, z - f.base[2] - vz * h) - 0.0062, 0.006);
    }
  }
  return smin(d, fing, 0.011);
}

/** Bone weights of a point: [palm, then index 1-3, middle 1-3, pinky 1-3, thumb 1-3, forearm] (14 numbers). */
export function weights(x, y, z, bend) {
  const w = new Array(14).fill(0);
  const fore = step(bend[0], bend[1], y);
  let best = null, bd = 1, bi = 0, i = 0;
  for (const k in FINGERS) { const d = fingerD(FINGERS[k], x, y, z); if (d < bd) { bd = d; best = FINGERS[k]; bi = i; } i++; }
  const s = (x - best.base[0]) * best.dir[0] + (y - best.base[1]) * best.dir[1] + (z - best.base[2]) * best.dir[2];
  const thumb = bi === 3, on = step(0.014, 0.005, bd);                         // only skin that lies on this finger
  const a = on * (thumb ? step(-0.016, 0.014, s) : step(-0.01, 0.012, s));
  const b = step(best.len[0] - 0.009, best.len[0] + 0.009, s), c = step(best.len[0] + best.len[1] - 0.008, best.len[0] + best.len[1] + 0.008, s);
  w[1 + bi * 3] = a * (1 - b); w[2 + bi * 3] = a * b * (1 - c); w[3 + bi * 3] = a * b * c;
  w[0] = (1 - a) * (1 - fore); w[13] = (1 - a) * fore;
  return w;
}

/** Mesh of the hand up to y = top (the rest is hidden in the cuff), made with surface nets: { pos, nrm, idx, ao } — shared points, smooth normals, soft shading in gaps. */
export function sculptHand(h = 0.0056, top = 0.04) {
  const lo = [-0.09, -0.246, -0.078], n = [Math.ceil(0.156 / h), Math.ceil(0.316 / h), Math.ceil(0.206 / h)];   // box round the hand
  const [nx, ny, nz] = n, at = (i, j, k) => i + nx * (j + ny * k);
  const D = new Float32Array(nx * ny * nz);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) D[at(i, j, k)] = handD(lo[0] + i * h, lo[1] + j * h, lo[2] + k * h);
  const id = new Int32Array(D.length).fill(-1), pos = [], idx = [];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let c = 0, sx = 0, sy = 0, sz = 0;
    for (let a = 0; a < 3; a++) for (let u = 0; u < 2; u++) for (let v = 0; v < 2; v++) {   // the cell's 12 edges
      const p = a === 0 ? [0, u, v] : a === 1 ? [u, 0, v] : [u, v, 0], q = p.slice(); q[a] = 1;
      const A = D[at(i + p[0], j + p[1], k + p[2])], B = D[at(i + q[0], j + q[1], k + q[2])];
      if ((A < 0) === (B < 0)) continue;
      const t = A / (A - B);
      sx += p[0] + (a === 0 ? t : 0); sy += p[1] + (a === 1 ? t : 0); sz += p[2] + (a === 2 ? t : 0); c++;
    }
    if (c) { id[at(i, j, k)] = pos.length / 3; pos.push(lo[0] + (i + sx / c) * h, lo[1] + (j + sy / c) * h, lo[2] + (k + sz / c) * h); }
  }
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const A = D[at(i, j, k)] < 0;
    for (let a = 0; a < 3; a++) {
      const B = D[at(i + (a === 0), j + (a === 1), k + (a === 2))] < 0;
      if (A === B) continue;
      const c = (u, v) => id[a === 0 ? at(i, j - u, k - v) : a === 1 ? at(i - v, j, k - u) : at(i - u, j - v, k)];
      const q = [c(0, 0), c(1, 0), c(1, 1), c(0, 1)];
      if (!A) q.reverse();
      if (q.every((v) => pos[v * 3 + 1] < top)) idx.push(q[0], q[1], q[2], q[0], q[2], q[3]);
    }
  }
  // snap every point onto the exact surface, take the exact slope as its normal, and darken the gaps
  const nrm = [], ao = [], e = 0.0015;
  for (let v = 0; v < pos.length; v += 3) {
    let gx, gy, gz;
    for (let r = 0; r < 3; r++) {
      const [x, y, z] = [pos[v], pos[v + 1], pos[v + 2]];
      gx = handD(x + e, y, z) - handD(x - e, y, z); gy = handD(x, y + e, z) - handD(x, y - e, z); gz = handD(x, y, z + e) - handD(x, y, z - e);
      const l = Math.hypot(gx, gy, gz) || 1; gx /= l; gy /= l; gz /= l;
      if (r === 2) break;
      const d = Math.max(-h / 2, Math.min(h / 2, handD(x, y, z)));
      pos[v] -= gx * d; pos[v + 1] -= gy * d; pos[v + 2] -= gz * d;
    }
    nrm.push(gx, gy, gz);
    const o = 0.011;
    ao.push(Math.min(1, Math.max(0, handD(pos[v] + gx * o, pos[v + 1] + gy * o, pos[v + 2] + gz * o) / o)));
  }
  // drop the points no triangle uses
  const map = new Map(), P = [], N = [], A = [];
  for (let t = 0; t < idx.length; t++) {
    const v = idx[t]; let m = map.get(v);
    if (m === undefined) { m = map.size; map.set(v, m); P.push(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]); N.push(nrm[v * 3], nrm[v * 3 + 1], nrm[v * 3 + 2]); A.push(ao[v]); }
    idx[t] = m;
  }
  return { pos: P, nrm: N, idx, ao: A };
}
