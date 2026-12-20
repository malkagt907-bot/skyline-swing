import test from 'node:test';
import assert from 'node:assert/strict';
import { sculptHand, weights } from '../src/render/handSculpt.js';

test('sculpted hand: one closed surface, facing out, cheap enough, good weights', () => {
  const m = sculptHand(), n = m.pos.length / 3, tris = m.idx.length / 3;
  assert.ok(tris > 2000 && tris < 9000, 'triangles ' + tris);
  const edges = new Map(), parent = Int32Array.from({ length: n }, (_, i) => i);
  const find = (x) => { while (parent[x] !== x) x = parent[x]; return x; };
  let out = 0;
  for (let t = 0; t < m.idx.length; t += 3) {
    const q = [m.idx[t], m.idx[t + 1], m.idx[t + 2]];
    for (let i = 0; i < 3; i++) { const a = q[i], b = q[(i + 1) % 3]; const k = Math.min(a, b) * n + Math.max(a, b); edges.set(k, (edges.get(k) || 0) + 1); parent[find(a)] = find(b); }
    const P = (i) => m.pos.slice(q[i] * 3, q[i] * 3 + 3), [A, B, C] = [P(0), P(1), P(2)], u = B.map((v, i) => v - A[i]), w = C.map((v, i) => v - A[i]);
    const N = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    if (N[0] * m.nrm[q[0] * 3] + N[1] * m.nrm[q[0] * 3 + 1] + N[2] * m.nrm[q[0] * 3 + 2] > 0) out++;
  }
  for (const [k, c] of edges) if (c % 2) assert.ok(m.pos[Math.floor(k / n) * 3 + 1] > 0.02, 'a hole outside the cuff');
  assert.equal(new Set(Array.from({ length: n }, (_, i) => find(i))).size, 1, 'one piece');
  assert.ok(out / tris > 0.99, 'faces point out: ' + out / tris);
  for (let i = 0; i < n; i += 7) {
    const w = weights(m.pos[i * 3], m.pos[i * 3 + 1], m.pos[i * 3 + 2], [-0.035, 0.016]);
    assert.ok(Math.abs(w.reduce((a, b) => a + b, 0) - 1) < 1e-6 && w.filter((x) => x > 0).length <= 4);
  }
});
