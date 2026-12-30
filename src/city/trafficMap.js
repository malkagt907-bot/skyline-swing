// The streets of the big city as a road network for island/trafficSim.js: one crossing per street corner, shore roads, and the four bridges with a turning place at the far end.
import * as L from './layout.js';

const HS = 6, LANES_A = [4.05, 7.75], LANES_S = [1.85];
const hasRow = (j) => j >= 0 && j < L.ROWS.length, B = (i, j) => (i >= 0 && i < L.COLS.length && hasRow(j) ? (L.inPark((L.COLS[i][0] + L.COLS[i][1]) / 2, (L.ROWS[j][0] + L.ROWS[j][1]) / 2) ? 'P' : L.blockAt((L.COLS[i][0] + L.COLS[i][1]) / 2, (L.ROWS[j][0] + L.ROWS[j][1]) / 2) ? '#' : null) : null);
const road = new Map(), R = (kind, c, half) => { const k = kind + c + '|' + half; if (!road.has(k)) road.set(k, { kind, c, half, w: 2 * half + 3.8, lanes: half > 7 ? LANES_A : LANES_S, main: half > 7 }); return road.get(k); };
/** Road between two cells a (west or north) and b (east or south); lo, hi = the edges of the gap. */
function between(kind, a, b, lo, hi) {
  if (a === 'P' && b === 'P') return null; if (a && b) return R(kind, (lo + hi) / 2, (hi - lo) / 2); if (a) return R(kind, lo + HS, HS); if (b) return R(kind, hi - HS, HS); return null;
}
function graph() {
  const nodes = [], edges = [], N = new Map(), C = L.COLS, W = L.ROWS, gap = (A, i) => [i < 0 ? A[0][0] - 24 : A[i][1], i + 1 < A.length ? A[i + 1][0] : A[i][1] + 24];
  for (let i = -1; i < C.length; i++) for (let j = -1; j < W.length; j++) {
    const nw = B(i, j), ne = B(i + 1, j), sw = B(i, j + 1), se = B(i + 1, j + 1), gx = gap(C, i), gz = gap(W, j), arms = { n: between('z', nw, ne, ...gx), s: between('z', sw, se, ...gx), w: between('x', nw, sw, ...gz), e: between('x', ne, se, ...gz) };
    const roads = [...new Set(Object.values(arms).filter(Boolean))]; if (!roads.length) continue; const V = roads.filter((r) => r.kind === 'z'), H = roads.filter((r) => r.kind === 'x'), mid = (l) => (l.find((r) => r.main) || l[0]).c;
    if (!V.length || !H.length) continue;
    const n = { x: mid(V), z: mid(H), roads, light: V.some((r) => r.main) && H.some((r) => r.main) && arms.n && arms.s && arms.w && arms.e && arms.n.main && arms.w.main && arms.s.main && arms.e.main, uturn: false, A: arms }; N.set(i * 100 + j, n); nodes.push(n);
  }
  for (const [k, n] of N) { const e = N.get(k + 100), s = N.get(k + 1); if (e && n.A.e && e.A.w === n.A.e) edges.push({ r: n.A.e, a: n, b: e, ua: n.x, ub: e.x }); if (s && n.A.s && s.A.n === n.A.s) edges.push({ r: n.A.s, a: n, b: s, ua: n.z, ub: s.z }); }
  for (const b of L.BRIDGES) { if (b.rail) continue; const n = nodes.filter((q) => Math.abs(q.z - b.c) < 1).sort((p, q) => (q.x - p.x) * b.dir)[0], r = { kind: 'x', c: b.c, half: 9.6, w: 23, lanes: LANES_A, main: true }, u = { x: b.to - b.dir * 14, z: b.c, roads: [r], uturn: true, light: false }; n.roads.push(r); nodes.push(u); edges.push(b.dir > 0 ? { r, a: n, b: u, ua: n.x, ub: u.x } : { r, a: u, b: n, ua: u.x, ub: n.x }); }
  return { nodes, edges };
}
const RECTS = [...L.BLOCKS, L.PARK], sd = (r, x, z) => { const a = Math.max(r.x0 - x, x - r.x1), b = Math.max(r.z0 - z, z - r.z1); return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0); };
/** asphaltAt for points within 45 m of (x, z), much faster than the one for the whole city. */
function local(X, Z) {
  const near = (r) => sd(r, X, Z) < 80, rects = RECTS.filter(near), land = [...rects, ...L.GAPS.filter(near)], med = L.MEDIANS.map(([x0, x1, z0, z1]) => ({ x0, x1, z0, z1 })).filter(near), G = L.ROUND;
  return (x, z, grow = 0) => {
    for (const b of L.BRIDGES) if (!b.rail && (x - b.from) * b.dir > -8.5 && (x - b.to) * b.dir < 0 && Math.abs(z - b.c) < 9.6 + grow) return true;
    let e = 1e9; for (const r of land) { const v = sd(r, x, z); if (v < e) e = v; } if (e - L.BAND > -L.PROM + grow) return false;
    for (const r of rects) { const v = sd(r, x, z); if (v > -grow) continue; const q = Math.max(0.1, G - grow), dx = Math.max(r.x0 + q - x - grow, x - r.x1 + q - grow), dz = Math.max(r.z0 + q - z - grow, z - r.z1 + q - grow); if (!(dx > 0 && dz > 0 && Math.hypot(dx, dz) > q)) return false; }
    for (const r of med) if (sd(r, x, z) < -grow) return false; return true;
  };
}
/** Height of the road: bridges rise over the sea. */
const yAt = (x, z) => { const s = Math.abs(x) - 594; return s > 0 && Math.abs(Math.abs(z) - 202) < 10 ? L.deckY(s) : 0; };
export const cityMap = { graph, local, yAt };
