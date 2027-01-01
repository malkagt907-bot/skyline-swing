// Hands on walls (PURE; switch wallHands, v114). There is no wall in your room, so a real hand always goes some centimetres into the one you see.
// Gorilla hands turned that into a push: 2 cm deep climbing worked 37 of 40 times, 5 cm 6 times, 8 cm never: the wall threw you off.
// Now: pressing holds you on the wall, whatever the depth; only a real shove (fast AND a good way) pushes you off it = wall jump.
// And a hand that is drawn back to reach on lets go at once, though it is still "inside" the wall: it does not pull you down again.
// h.wall = { depth, held, deep, sx, sy, sz } while the hand is on a wall; h.off = { nx, ny, nz, plane, low } after it let go, until it is out or presses anew.
import { dot, addScaled } from './vec.js';
export const isWall = (n) => Math.abs(n.y) < 0.5;
/** Contact. c = the move the hand asks of the body (changed: no push off the wall unless it is a shove), n = normal, step = how the real hand moved in this frame (beside your body). Returns true when the hand lets go. */
export function wallTouch(h, c, n, step, dt, cfg, fresh, slips = true) {
  const W = h.wall && !fresh ? h.wall : (h.wall = { depth: 0, held: 0, deep: 0, sx: 0, sy: 0, sz: 0 }), depth = Math.max(0, dot(c, n)), out = dot(step, n), into = -out / dt;
  const tx = step.x - n.x * out, ty = step.y - n.y * out, tz = step.z - n.z * out, along = Math.hypot(tx, ty, tz), back = tx * W.sx + ty * W.sy + tz * W.sz < 0;
  W.deep = Math.max(W.deep, depth);
  if (!fresh && out > cfg.wallLiftSpeed * dt && (back || (out > along && W.deep - depth > cfg.wallLift))) { h.wall = null; return true; }
  const k = 0.8; W.sx = W.sx * k + tx; W.sy = W.sy * k + ty; W.sz = W.sz * k + tz;
  const stroke = along / dt > cfg.wallShove, t = (W.slow = stroke || fresh ? 0 : (W.slow || 0) + dt), most = cfg.wallPress + (cfg.wallStrokePress - cfg.wallPress) * Math.max(0, 1 - t / cfg.wallEase);      // in a stroke, and for a moment after the first touch, it may go in deeper
  W.held = Math.min(depth, into > cfg.wallShove && into * dt > along ? Math.max(Math.min(W.held, most), cfg.wallBit) : most);      // v116: only the few cm a hand always goes too far are held, of a shove next to nothing; everything beyond pushes you off, as in Gorilla Tag (any depth held was too sticky)
  W.still = slips && along < cfg.wallRest * dt ? (W.still || 0) + dt : 0;      // a hand that only rests slips down after a moment; Grip holds for real
  if (W.still > cfg.wallSlipAfter) { const s = Math.min(cfg.wallSlipMost, (W.still - cfg.wallSlipAfter) * cfg.wallSlipGrow) * dt; h.anchor.y -= s; c.y -= s; h.idle = true; }
  addScaled(c, c, n, Math.min(depth, W.held) * -1); W.depth = depth;
  const up = Math.min(-c.y, step.y); if (up > 0) { h.anchor.y += up; c.y += up; h.idle = true; }      // a hand that goes up the wall slides: reaching on never pushes you down (only its own way counts: your body's speed must not feed itself)
  return false;
}
/** Fast beside a wall (out of a swing), no web on: the hand strokes along it. Your speed stays, a stroke down lifts you: so you run on along the wall. n = its normal. */
export function wallStroke(v, n, step, dt, cfg) {
  const into = v.x * n.x + v.z * n.z, down = -step.y / dt; if (into < -cfg.wallAside || down < 0.5) return false;
  if (into < 0) { v.x -= n.x * into; v.z -= n.z * into; }
  const up = Math.min(cfg.wallStrokeMost, down * cfg.pushMultiplier); if (up > v.y) v.y += (up - v.y) * (1 - Math.exp(-cfg.wallStrokeRate * dt)); return true;
}
/** The hand let go inside the wall: remembers the wall's face (at = a point the hand rested on). */
export function wallOff(h, n, at, T) { const plane = dot(at, n); h.off = { nx: n.x, ny: n.y, nz: n.z, plane, low: plane - dot(T, n) }; }
/** Where the hand is drawn while it slips along inside the wall: on its face. o = { nx, ny, nz, plane } */
export function onFace(a, o) { const d = o.plane - (a.x * o.nx + a.y * o.ny + a.z * o.nz); if (d > 0) { a.x += o.nx * d; a.y += o.ny * d; a.z += o.nz * d; } }
/** Every picture while it is off: true = still free; false = out of the wall, or pressing anew (then the usual sweep takes over from the wall's face: from = where to start it). */
export function wallFree(h, T, from, cfg) {
  const o = h.off, d = o.plane - (T.x * o.nx + T.y * o.ny + T.z * o.nz);
  if (d <= 0 || d > cfg.wallGone) { h.off = null; return false; }
  o.low = Math.min(o.low, d); if (d < o.low + cfg.wallAgain) return true;
  from.x = T.x + o.nx * (d + 0.04); from.y = T.y + o.ny * (d + 0.04); from.z = T.z + o.nz * (d + 0.04); h.off = null; return false;
}
