// Rope wrapping around building corners (PURE, no Three.js). v17.
//
// A web is a chain of straight pieces: anchor → wrap 1 → … → wrap n → you. Only the LAST piece
// (from the last wrap point, the "pivot", to your chest) moves; the earlier pieces lie still against
// the buildings. So the rope physics (web.js) just swings you around the pivot with the FREE length
// (web.length = total rope − the still part, web.wrapLen).
//
// Every physics step:
//  • UNWRAP: if you've swung back so the rope at the last wrap would bend the other way (and the
//    straight line from the wrap before it to you is clear), the wrap is removed.
//  • WRAP: if the last piece now passes through a building, the rope catches on the edge of that
//    building nearest to where the rope was a moment ago (it can only have swept over an edge). The
//    wrap point sits ropeWrapOffset outside the edge. Up to ropeMaxWraps corners.
// Rope length is kept continuous: wrapping moves rope from the free part to the still part, never
// shortening it below the real distance (no jerk); unwrapping gives it back. Velocity is never touched.

import { v3, set, copy, sub, dot, len, dist } from './vec.js';
import { raycast } from './collision.js';

export const MAX_WRAPS = 6;

export function createWraps() {
  const w = [];
  for (let i = 0; i < MAX_WRAPS; i++) w.push({ p: v3(), e: v3(), s: 1 });
  return w;
}

/** Where the free part of the rope starts: the last wrap point, or the anchor. */
export const ropePivot = (web) => (web.nWraps > 0 ? web.wraps[web.nWraps - 1].p : web.anchor);

const _dir = v3(), _o = v3(), _hit = { point: v3(), normal: v3(), t: 0, boxIndex: -1 };
const _a = v3(), _b = v3(), _c = v3(), _best = v3(), _q = v3(), _bestE = v3();

/** Is the straight line from a to b (stopping `short` m before b) free of buildings? */
function clear(grid, a, b, short) {
  sub(_dir, b, a);
  const L = len(_dir);
  if (L <= short + 0.1) return true;
  _dir.x /= L; _dir.y /= L; _dir.z /= L;
  set(_o, a.x + _dir.x * 0.05, a.y + _dir.y * 0.05, a.z + _dir.z * 0.05);
  return !raycast(grid, _o, _dir, L - short - 0.05, null, _hit);
}

/** Turn direction of the rope at W (from P, toward C) around edge direction e. */
function turn(P, W, C, e) {
  const ux = W.x - P.x, uy = W.y - P.y, uz = W.z - P.z, vx = C.x - W.x, vy = C.y - W.y, vz = C.z - W.z;
  return (uy * vz - uz * vy) * e.x + (uz * vx - ux * vz) * e.y + (ux * vy - uy * vx) * e.z;
}

/** Closest points between segments p1-q1 and p2-q2 (Ericson). Writes the point on segment 2 to out; returns distance². */
function segSeg(p1, q1, p2, q2, out) {
  const d1x = q1.x - p1.x, d1y = q1.y - p1.y, d1z = q1.z - p1.z;
  const d2x = q2.x - p2.x, d2y = q2.y - p2.y, d2z = q2.z - p2.z;
  const rx = p1.x - p2.x, ry = p1.y - p2.y, rz = p1.z - p2.z;
  const a = d1x * d1x + d1y * d1y + d1z * d1z, e = d2x * d2x + d2y * d2y + d2z * d2z, f = d2x * rx + d2y * ry + d2z * rz;
  let s, t;
  if (a < 1e-9) { s = 0; t = Math.min(1, Math.max(0, f / e)); }
  else {
    const c = d1x * rx + d1y * ry + d1z * rz;
    const b = d1x * d2x + d1y * d2y + d1z * d2z, den = a * e - b * b;
    s = den > 1e-12 ? Math.min(1, Math.max(0, (b * f - c * e) / den)) : 0;
    t = (b * s + f) / e;
    if (t < 0) { t = 0; s = Math.min(1, Math.max(0, -c / a)); }
    else if (t > 1) { t = 1; s = Math.min(1, Math.max(0, (b - c) / a)); }
  }
  const x1 = p1.x + d1x * s, y1 = p1.y + d1y * s, z1 = p1.z + d1z * s;
  set(out, p2.x + d2x * t, p2.y + d2y * t, p2.z + d2z * t);
  return (x1 - out.x) ** 2 + (y1 - out.y) ** 2 + (z1 - out.z) ** 2;
}

const AX = ['x', 'y', 'z'];
/** The edge of `box` nearest segment P-Q: point on it (+ offset outward) → out, edge direction → outE.
 *  Edges passing right by P are skipped: P is already wrapped on that edge. */
function nearestEdge(box, P, Q, off, out, outE) {
  let best = Infinity;
  for (let a = 0; a < 3; a++) {
    const b = (a + 1) % 3, c = (a + 2) % 3;
    for (let k = 0; k < 4; k++) {
      const hb = k & 1 ? box.max[AX[b]] : box.min[AX[b]], hc = k & 2 ? box.max[AX[c]] : box.min[AX[c]];
      _a[AX[a]] = box.min[AX[a]]; _a[AX[b]] = hb; _a[AX[c]] = hc;
      _b[AX[a]] = box.max[AX[a]]; _b[AX[b]] = hb; _b[AX[c]] = hc;
      if (segSeg(P, P, _a, _b, _q) < (3 * off + 0.05) ** 2) continue;
      const d2 = segSeg(P, Q, _a, _b, _q);
      if (d2 < best) {
        best = d2;
        copy(_best, _q);
        _best[AX[b]] += k & 1 ? off : -off;
        _best[AX[c]] += k & 2 ? off : -off;
        set(_bestE, 0, 0, 0); _bestE[AX[a]] = 1;
      }
    }
  }
  copy(out, _best); copy(outE, _bestE);
  return best < Infinity;
}

/**
 * Wrap / unwrap web's rope for chest position C (call once per physics step, before applyWeb).
 * prev = chest position last step (kept on the web).
 */
export function updateWrap(web, C, grid, cfg) {
  if (!web.active || !(cfg.ropeMaxWraps > 0) || !grid) return;
  if (!web.prevOk) { copy(web.prevChest, C); web.prevOk = true; }
  const short = cfg.ropeWrapBodyGap;
  // UNWRAP (newest first)
  while (web.nWraps > 0) {
    const W = web.wraps[web.nWraps - 1], P = web.nWraps > 1 ? web.wraps[web.nWraps - 2].p : web.anchor;
    if (turn(P, W.p, C, W.e) * W.s > 0 || !clear(grid, P, C, short)) break;
    const seg = dist(P, W.p);
    web.nWraps--;
    web.wrapLen -= seg;
    web.length += seg;
    web.targetLength += seg;
  }
  // WRAP — not while zipping to / held at the web spot, and not on a short rope (v18: a short rope
  // next to its own web spot "wrapped" the edges right beside it and threw you around).
  if (web.zip || web.holding || web.length < cfg.ropeWrapMinFree) { copy(web.prevChest, C); return; }
  for (let iter = 0; iter < 2 && web.nWraps < Math.min(cfg.ropeMaxWraps, MAX_WRAPS); iter++) {
    const P = ropePivot(web);
    sub(_dir, C, P);
    const L = len(_dir);
    if (L < 1) break;
    _dir.x /= L; _dir.y /= L; _dir.z /= L;
    set(_o, P.x + _dir.x * 0.05, P.y + _dir.y * 0.05, P.z + _dir.z * 0.05);
    if (!raycast(grid, _o, _dir, L - short - 0.05, null, _hit)) break;
    const W = web.wraps[web.nWraps];
    if (!nearestEdge(grid.boxes[_hit.boxIndex], P, web.prevChest, cfg.ropeWrapOffset, W.p, W.e)) break;
    const seg = dist(P, W.p);
    const s = turn(P, W.p, C, W.e);
    if (seg < 0.3 || Math.abs(s) < 1e-6) break;   // degenerate: rope along the edge
    W.s = s > 0 ? 1 : -1;
    web.nWraps++;
    web.wrapLen += seg;
    // Free rope: what's left, never shorter than the rope really is (no jerk). If swinging round the
    // new corner is too tight, web.js lets the rope slip out over the edge (no snap here).
    const free = Math.max(web.length - seg, dist(W.p, C));
    web.length = Math.max(cfg.minRopeLength, free);
    web.targetLength = Math.min(web.length, Math.max(cfg.minRopeLength, web.targetLength - seg));
  }
  copy(web.prevChest, C);
}
