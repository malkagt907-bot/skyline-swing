// The skeleton of a monkey as numbers (PURE, no three.js), for true hitboxes and the limp body (doll.js). For EVERY monkey made by tools/folkBake.
// It reads the same recorded poses that the graphics chip draws (folk.bin), so a hitbox stands exactly where the picture stands.
// Nine parts: hips, chest, head and per arm upper arm, forearm, hand. Our monkeys have no legs. Shapes and joints: assets/npcs/doll.json (tools/folkDoll.mjs measures them).
export const HIPS = 0, CHEST = 1, HEAD = 2, NAMES = ['hips', 'chest', 'head', 'armR', 'foreR', 'handR', 'armL', 'foreL', 'handL'], PARENT = [1, -1, 1, 1, 3, 4, 1, 6, 7];
const half = (h) => { const s = h >> 15 ? -1 : 1, e = (h >> 10) & 31, f = h & 1023; return e ? s * (1 + f / 1024) * 2 ** (e - 15) : s * f * 2 ** -24; };

/** The back can bend: points of the trunk that lie low hang on a new bone (number `n`), with a soft passage over ± soft around the waist. Changes bone and wei (4 per point) in place. pos in model units × scale. */
export function splitWaist(pos, bone, wei, trunk, n, waist, soft, scale = 1) {
  for (let v = 0; v < bone.length; v += 4) for (let i = 0; i < 4; i++) {
    if (bone[v + i] !== trunk || !wei[v + i]) continue; const t = Math.min(1, Math.max(0, (waist + soft - pos[v / 4 * 3 + 1] * scale) / (2 * soft))), of = wei[v + i]; let low = Math.round(of * t * t * (3 - 2 * t)); if (low < 3) break; if (of - low < 3) low = of;   // no crumbs: the shader stops at the first weight under 2/255
    let j = 0; while (j < 4 && wei[v + j] >= 2) j++; if (j > 3) { if (low > wei[v + i] / 2) bone[v + i] = n; break; }      // no free place: all or nothing
    if (low === wei[v + i]) bone[v + i] = n; else { bone[v + j] = n; wei[v + j] = low; wei[v + i] -= low; } break;
  }
}

/** v91: the model has single points of shirt and hair that hang almost wholly on the head while their neighbour hangs on the chest: a bent neck pulls them out into flat triangles. The weights flow a little into each other there.
 * Only where trunk, head and shoulders meet, only on edges that jump. bone, wei (4 per point) change in place. S = { skinRounds, skinJump }. */
export function calmSkin(pos, bone, wei, idx, d, S, scale = 1) {
  const N = bone.length / 4, at = new Map(), id = new Int32Array(N), list = []; for (let v = 0; v < N; v++) { const k = pos[v * 3] + ',' + pos[v * 3 + 1] + ',' + pos[v * 3 + 2]; let g = at.get(k); if (g === undefined) { at.set(k, g = list.length); list.push(v); } id[v] = g; }   // points that lie on each other stay together
  const slot = new Map(), names = [], G = list.length; for (let i = 0; i < bone.length; i++) if (wei[i] >= 2 && !slot.has(bone[i])) { slot.set(bone[i], names.length); names.push(bone[i]); } const B = names.length; let w = new Float32Array(G * B); list.forEach((v, g) => { for (let i = 0; i < 4; i++) { const x = wei[v * 4 + i]; if (x < 2) break; w[g * B + slot.get(bone[v * 4 + i])] += x / 255; } });
  const heads = names.map((b, i) => (d.of[b] === HEAD ? i : -1)).filter((i) => i >= 0), head = (g) => { let s = 0; for (const i of heads) s += w[g * B + i]; return s; }, next = Array.from({ length: G }, () => []), E = []; for (let i = 0; i < idx.length; i += 3) for (let k = 0; k < 3; k++) { const a = id[idx[i + k]], b = id[idx[i + (k + 1) % 3]]; if (a !== b) { next[a].push(b); next[b].push(a); E.push(a, b); } }
  const near = new Uint8Array(G); for (let i = 0; i < E.length; i += 2) { const a = E[i], b = E[i + 1], u = list[a] * 3, v = list[b] * 3, l = Math.hypot(pos[u] - pos[v], pos[u + 1] - pos[v + 1], pos[u + 2] - pos[v + 2]) * scale; if (Math.abs(head(a) - head(b)) * l > S.skinJump) near[a] = near[b] = 1; }
  for (let r = 0; r < S.skinWide; r++) { const was = near.slice(); for (let i = 0; i < E.length; i += 2) if (was[E[i]] || was[E[i + 1]]) near[E[i]] = near[E[i + 1]] = 1; }
  for (let r = 0; r < S.skinRounds; r++) { const o = w.slice(); for (let g = 0; g < G; g++) { if (!near[g] || !next[g].length) continue; for (let i = 0; i < B; i++) { let s = 0; for (const n of next[g]) s += w[n * B + i]; o[g * B + i] = w[g * B + i] * 0.4 + s / next[g].length * 0.6; } } w = o; }
  let changed = 0; for (let v = 0; v < N; v++) { const g = id[v]; if (!near[g]) continue; changed++; const best = Array.from({ length: B }, (_, i) => i).sort((a, b) => w[g * B + b] - w[g * B + a]).slice(0, 4).filter((i) => w[g * B + i] > 0.012), all = best.reduce((s, i) => s + w[g * B + i], 0); let left = 255; for (let i = 0; i < 4; i++) { const n = best.length - 1 - i, x = i < best.length ? (n ? Math.min(left, Math.round(w[g * B + best[i]] / all * 255)) : left) : 0; left -= x; bone[v * 4 + i] = i < best.length ? names[best[i]] : 0; wei[v * 4 + i] = x; } }
  return changed;
}

export function quatOf(m, o, out, at) {   // the turn in a 3 × 4 matrix (rows), its size taken out
  const s = Math.hypot(m[o], m[o + 4], m[o + 8]) || 1, a = m[o] / s, b = m[o + 1] / s, c = m[o + 2] / s, d = m[o + 4] / s, e = m[o + 5] / s, f = m[o + 6] / s, g = m[o + 8] / s, h = m[o + 9] / s, k = m[o + 10] / s, t = a + e + k; let x, y, z, w;
  if (t > 0) { const q = Math.sqrt(t + 1) * 2; w = q / 4; x = (h - f) / q; y = (c - g) / q; z = (d - b) / q; } else if (a > e && a > k) { const q = Math.sqrt(1 + a - e - k) * 2; w = (h - f) / q; x = q / 4; y = (b + d) / q; z = (c + g) / q; } else if (e > k) { const q = Math.sqrt(1 + e - a - k) * 2; w = (c - g) / q; x = (b + d) / q; y = q / 4; z = (f + h) / q; } else { const q = Math.sqrt(1 + k - a - e) * 2; w = (d - b) / q; x = (c + g) / q; y = (f + h) / q; z = q / 4; }
  const l = Math.hypot(x, y, z, w) || 1; out[at] = x / l; out[at + 1] = y / l; out[at + 2] = z / l; out[at + 3] = w / l;
}

/** w = this monkey in folk.json, d = in doll.json, poses = its recorded poses as they lie in the file (Uint16Array, half numbers). */
export function createRig(w, d, poses) {
  const ready = poses instanceof Float32Array, P = ready ? poses : new Float32Array(poses.length); if (!ready) for (let i = 0; i < P.length; i++) P[i] = half(poses[i]);   // (many of one look share their numbers)
  const B = w.cols / 3, M = new Float64Array((B + 1) * 12), wide = w.cols * 4;
  /** All bone matrices (3 rows of 4) of a drawn pose, in model units: { row, row2, blend, head }. The last one is the new hip bone. */
  function bones(pose) {
    const k = pose.blend ?? 1, r1 = Math.floor(pose.row), f1 = pose.row - r1, r2 = Math.floor(pose.row2 || 0), f2 = (pose.row2 || 0) - r2, a = r1 * wide, b = Math.min(r1 + 1, w.rows - 1) * wide, c = r2 * wide, e = Math.min(r2 + 1, w.rows - 1) * wide;
    for (let i = 0; i < wide; i++) { let x = P[a + i] + (P[b + i] - P[a + i]) * f1; if (k < 1) x = x * k + (P[c + i] + (P[e + i] - P[c + i]) * f2) * (1 - k); M[i] = x; }
    pose1 = pose.head || 0; if (pose.head) { const s = Math.sin(pose.head), q = Math.cos(pose.head), [nx, , nz] = w.neck; for (let n = 0; n < B; n++) if (d.of[n] === HEAD) { const o = n * 12; M[o + 3] -= nx; M[o + 11] -= nz; for (let i = 0; i < 4; i++) { const x = M[o + i], z = M[o + 8 + i]; M[o + i] = x * q + z * s; M[o + 8 + i] = z * q - x * s; } M[o + 3] += nx; M[o + 11] += nz; } }
    if (pose.act) gesture(pose.act); for (let i = 0; i < 12; i++) M[B * 12 + i] = M[d.bone[CHEST] * 12 + i]; return M;
  }
  // v99: a hand that goes up, a nod, a tilted head, on top of the recorded pose (weapons/notice.js)
  const joint = (b) => { const o = d.bone[b] * 12, j = d.joint[b]; return [0, 1, 2].map((k) => M[o + k * 4] * j[0] + M[o + k * 4 + 1] * j[1] + M[o + k * 4 + 2] * j[2] + M[o + k * 4 + 3]); }, share = (n, b) => d.follow.find((f) => f.bone === n && f.b === b)?.k ?? 1;
  const less = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], long = (a) => Math.hypot(a[0], a[1], a[2]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  /** All bones of these parts turn about a point: axis * sin(half), cos(half) = q. */
  function about(list, at, q) {
    for (let n = 0; n < B; n++) {
      if (!list.includes(d.of[n])) continue; let [x, y, z, w] = q; const s = share(n, list[0]); if (s < 1) { x *= s; y *= s; z *= s; w = 1 - s + w * s; const l = Math.hypot(x, y, z, w); x /= l; y /= l; z /= l; w /= l; }
      const o = n * 12; M[o + 3] -= at[0]; M[o + 7] -= at[1]; M[o + 11] -= at[2];
      for (let i = 0; i < 4; i++) { const a = M[o + i], b = M[o + 4 + i], c = M[o + 8 + i], u = 2 * (y * c - z * b), v = 2 * (z * a - x * c), t = 2 * (x * b - y * a); M[o + i] = a + w * u + y * t - z * v; M[o + 4 + i] = b + w * v + z * u - x * t; M[o + 8 + i] = c + w * t + x * v - y * u; }
      M[o + 3] += at[0]; M[o + 7] += at[1]; M[o + 11] += at[2];
    }
  }
  const swing = (a, b) => { const x = a[1] * b[2] - a[2] * b[1], y = a[2] * b[0] - a[0] * b[2], z = a[0] * b[1] - a[1] * b[0], w = long(a) * long(b) + dot(a, b), l = Math.hypot(x, y, z, w) || 1; return [x / l, y / l, z / l, w / l]; };
  /** act = { arm: 0 its right, 1 its left, lift 0..1, place: the wrist in shares of its height (side, up, front), nod, tilt (rad) }. */
  function gesture(act) {
    if (act.lift > 0.004) {
      const u = act.arm ? 6 : 3, side = act.arm ? -1 : 1, S = joint(u), E = joint(u + 1), H = joint(u + 2), T = w.height, k = act.lift, to = act.place.map((p, i) => { const goal = p * T * (i ? 1 : side); return H[i] + (goal - H[i]) * k; }), a = long(less(E, S)), b = long(less(H, E));
      const r = less(to, S), l = Math.max(Math.abs(a - b) + 0.01, Math.min(a + b - 0.005, long(r))), n = long(r) || 1, dir = r.map((x) => x / n), e0 = less(E, S), pole = [side * 0.75, -0.65, -0.15].map((x, i) => x * a * Math.min(1, k * 1.5) + e0[i] * (1 - Math.min(1, k * 1.5))), p1 = dot(pole, dir), perp = pole.map((x, i) => x - dir[i] * p1), pl = long(perp) || 1;
      const along = (a * a + l * l - b * b) / (2 * l), out = Math.sqrt(Math.max(0, a * a - along * along)), E2 = S.map((s, i) => s + dir[i] * along + perp[i] / pl * out), H2 = S.map((s, i) => s + dir[i] * l);
      about([u, u + 1, u + 2], S, swing(e0, less(E2, S))); about([u + 1, u + 2], E2, swing(less(joint(u + 2), E2), less(H2, E2)));
    }
    if (act.nod || act.tilt) { const y = pose1; about([HEAD], w.neck, [Math.sin(act.nod / 2) * Math.cos(y), 0, -Math.sin(act.nod / 2) * Math.sin(y), Math.cos(act.nod / 2)]); if (act.tilt) about([HEAD], w.neck, [Math.sin(act.tilt / 2) * Math.sin(y), 0, Math.sin(act.tilt / 2) * Math.cos(y), Math.cos(act.tilt / 2)]); }
  }
  let pose1 = 0;   // where its head looks (rad): it nods that way
  /** Where the nine parts are in that pose: p (3 numbers each), q (4 each), model units, the monkey standing at 0. */
  function parts(m, p, q) { for (let i = 0; i < 9; i++) { const o = d.bone[i] * 12, c = d.mid[i]; for (let k = 0; k < 3; k++) p[i * 3 + k] = m[o + k * 4] * c[0] + m[o + k * 4 + 1] * c[1] + m[o + k * 4 + 2] * c[2] + m[o + k * 4 + 3]; quatOf(m, o, q, i * 4); } }
  return { w, d, B, bones, parts, height: w.height, idle: w.clips.idle.start, numbers: P };
}
