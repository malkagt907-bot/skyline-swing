// When a builder leaves his work, his workplace stays, and what he had in his hands falls to the ground. PURE (no three.js).
// A tool model is a set of parts ("bones"), every row of `pose` holds a 3 x 4 matrix (12 numbers) per part. This makes one more row: the parts that move while he works lie on the ground,
// everything else is where it always is. The drawing then only has to blend from the row of now to that row and back.
/** pose = Float32Array rows x (bones * 12), vert = { pos (metres), bone (4 per corner), wei (4 per corner, 0-1) }. Returns the new row. */
export function fallenRow(pose, rows, bones, vert) {
  const W = bones * 12, mid = Math.floor(rows / 2) * W, out = pose.slice(mid, mid + W), moves = [];      // from the middle of the work: half a wall, some cracks
  const size = (at) => Math.hypot(pose[at], pose[at + 4], pose[at + 8]);
  for (let b = 0; b < bones; b++) { let far = 0; for (let r = 1; r < rows; r += 3) for (let k = 0; k < 12; k++) far = Math.max(far, Math.abs(pose[r * W + b * 12 + k] - pose[b * 12 + k])); let small = 9, big = 0; for (let r = 0; r < rows; r += 3) { const s = size(r * W + b * 12); small = Math.min(small, s); big = Math.max(big, s); } if (far > 0.02 && big - small < 0.05) moves.push(b); }      // what grows (cracks, sparks, bricks that appear) is no tool
  const gone = [];
  for (const b of moves) {
    const P = []; for (let v = 0; v < vert.pos.length / 3; v++) { let best = 0; for (let q = 1; q < 4; q++) if (vert.wei[v * 4 + q] > vert.wei[v * 4 + best]) best = q; if (vert.bone[v * 4 + best] === b) P.push(vert.pos[v * 3], vert.pos[v * 3 + 1], vert.pos[v * 3 + 2]); } if (!P.length) continue;
    const m = out.slice(b * 12, b * 12 + 12), at = (M, k) => [0, 1, 2].map((q) => M[q * 4] * P[k] + M[q * 4 + 1] * P[k + 1] + M[q * 4 + 2] * P[k + 2] + M[q * 4 + 3]), box = (M) => { const lo = [9, 9, 9], hi = [-9, -9, -9]; for (let k = 0; k < P.length; k += 3) at(M, k).forEach((x, q) => { lo[q] = Math.min(lo[q], x); hi[q] = Math.max(hi[q], x); }); return { lo, hi }; };
    // standing things lie down: turned round the x axis by a quarter when they are taller than deep
    const turn = (M, a) => { const c = Math.cos(a), s = Math.sin(a), n = M.slice(); for (let k = 0; k < 4; k++) { n[4 + k] = M[4 + k] * c - M[8 + k] * s; n[8 + k] = M[4 + k] * s + M[8 + k] * c; } return n; };
    const a = box(m), wide = Math.max(...a.hi.map((x, k) => x - a.lo[k])); if (wide > 0.7) { gone.push(b); continue; }      // the plank he hammers on, the string over the wall: no tool
    if (wide < 0.115) { m[7] += 0.012 - a.lo[1]; out.set(m, b * 12); continue; }      // one piece of a hose: straight down
    const flat = turn(m, Math.PI / 2), f = a.hi[1] - a.lo[1] > a.hi[2] - a.lo[2] ? flat : m, q = box(f), across = (a.lo[0] + a.hi[0]) / 2;
    f[3] += across + (moves.indexOf(b) % 3 - 1) * 0.12 - (q.lo[0] + q.hi[0]) / 2; f[7] += 0.012 - q.lo[1]; f[11] += 0.12 - (q.lo[2] + q.hi[2]) / 2; out.set(f, b * 12);
  }
  return { row: out, moves: moves.filter((b) => !gone.includes(b)) };
}
/** How far the tools have fallen (0 in his hands, 1 on the ground): faster and faster down, calmly up again. */
export const fallen = (t) => { const k = Math.min(1, Math.max(0, t)); return k * k; };
