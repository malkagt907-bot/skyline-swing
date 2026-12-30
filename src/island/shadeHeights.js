// How high the city is, seen from above, and how dark it is between the houses. PURE (no three.js): also used by tools/bakeCity.mjs.
/** AREA = { x0, z0, w, d } in metres, step = metres per point. */
export function heights(builders, step, AREA) {
  const W = Math.round(AREA.w / step), D = Math.round(AREA.d / step), H = new Float32Array(W * D).fill(-4);
  for (const b of builders) {
    const P = b.pos, I = b.idx, F = b.fx;
    for (let i = 0; i < I.length; i += 3) {
      const a = I[i], c = I[i + 1], e = I[i + 2]; if (F[a * 4 + 3] >= 128) continue;
      const ya = P[a * 3 + 1], yc = P[c * 3 + 1], ye = P[e * 3 + 1]; if (ya < 0.4 && yc < 0.4 && ye < 0.4) continue;
      const xa = (P[a * 3] - AREA.x0) / step, xc = (P[c * 3] - AREA.x0) / step, xe = (P[e * 3] - AREA.x0) / step, za = (P[a * 3 + 2] - AREA.z0) / step, zc = (P[c * 3 + 2] - AREA.z0) / step, ze = (P[e * 3 + 2] - AREA.z0) / step;
      const det = (zc - ze) * (xa - xe) + (xe - xc) * (za - ze); if (Math.abs(det) < 1e-7) continue;      // upright walls: their roof covers them
      const x0 = Math.max(0, Math.ceil(Math.min(xa, xc, xe) - 0.5)), x1 = Math.min(W - 1, Math.floor(Math.max(xa, xc, xe) - 0.5)), z0 = Math.max(0, Math.ceil(Math.min(za, zc, ze) - 0.5)), z1 = Math.min(D - 1, Math.floor(Math.max(za, zc, ze) - 0.5));
      for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
        const X = x + 0.5, Z = z + 0.5, u = ((zc - ze) * (X - xe) + (xe - xc) * (Z - ze)) / det, v = ((ze - za) * (X - xe) + (xa - xe) * (Z - ze)) / det;
        if (u < -0.001 || v < -0.001 || u + v > 1.001) continue;
        const y = u * ya + v * yc + (1 - u - v) * ye, k = z * W + x; if (y > H[k]) H[k] = y;
      }
    }
  }
  return { H, W, D };
}
export function nearDark(H, W, D, step) {
  // nearby-building darkness: heights blurred over ~9 m
  const B = H.map((v) => Math.max(0, Math.min(v, 45))), R = Math.round(9 / step), tmp = new Float32Array(W * D);
  for (let pass = 0; pass < 2; pass++) {
    for (let z = 0; z < D; z++) { let s = 0; for (let x = -R; x < W; x++) { if (x + R < W) s += B[z * W + x + R]; if (x - R - 1 >= 0) s -= B[z * W + x - R - 1]; if (x >= 0) tmp[z * W + x] = s / (2 * R + 1); } }
    for (let x = 0; x < W; x++) { let s = 0; for (let z = -R; z < D; z++) { if (z + R < D) s += tmp[(z + R) * W + x]; if (z - R - 1 >= 0) s -= tmp[(z - R - 1) * W + x]; if (z >= 0) B[z * W + x] = s / (2 * R + 1); } }
  }
  return B;
}
/** The same darkness as a small picture: every third point, 0-255. */
export function darkPicture(B, W, D) {
  const n = 3, w = Math.ceil(W / n), d = Math.ceil(D / n), a = new Uint8Array(w * d); for (let z = 0; z < d; z++) for (let x = 0; x < w; x++) a[z * w + x] = Math.min(255, (B[Math.min(D - 1, z * n + 1) * W + Math.min(W - 1, x * n + 1)] / 45) * 255); return a;
}
