// The menu board as a thing in the world (PURE, no three.js): it opens in front of you, stays where it is when you turn,
// is pointed at with a hand, and is taken by its handle and thrown away: it falls to the ground and disappears.
// While open or held its place is rig-local (it comes along when you fly, it never turns with your head); falling: world.
// Board space: x right, y up, z toward you; (0, 0) = middle of the board, metres.

const mulQ = (a, b) => ({
  w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z, x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y,
  y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x, z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w });
const inv = (q) => ({ x: -q.x, y: -q.y, z: -q.z, w: q.w });
export function turn(q, v) {
  const x = 2 * (q.y * v.z - q.z * v.y), y = 2 * (q.z * v.x - q.x * v.z), z = 2 * (q.x * v.y - q.y * v.x);
  return { x: v.x + q.w * x + q.y * z - q.z * y, y: v.y + q.w * y + q.z * x - q.x * z, z: v.z + q.w * z + q.x * y - q.y * x };
}
const about = (ax, ay, az, a) => { const s = Math.sin(a / 2); return { x: ax * s, y: ay * s, z: az * s, w: Math.cos(a / 2) }; };
const unit = (q) => { const l = Math.hypot(q.x, q.y, q.z, q.w) || 1; return { x: q.x / l, y: q.y / l, z: q.z / l, w: q.w / l }; };
const minus = (a, b) => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
/** The turn that makes the board's front look along d. */
export function facing(d) { const l = Math.hypot(d.x, d.y, d.z) || 1; return mulQ(about(0, 1, 0, Math.atan2(d.x, d.z)), about(1, 0, 0, -Math.asin(d.y / l))); }

export function createMenu() {
  return { mode: 'closed', size: 0, p: { x: 0, y: 0, z: 0 }, q: { x: 0, y: 0, z: 0, w: 1 }, v: { x: 0, y: 0, z: 0 },
    hand: -1, relP: null, relQ: null, trail: [], spin: { x: 1, y: 0, z: 0, s: 0 }, t: 0, landed: false };
}
export const isOpen = (m) => m.mode === 'open' || m.mode === 'held';

/** Opens in front of the eyes (rig-local). room = free metres ahead (a wall): it comes closer then. */
export function openMenu(m, eye, look, C, room = Infinity) {
  const l = Math.hypot(look.x, look.z), fx = l > 0.01 ? look.x / l : 0, fz = l > 0.01 ? look.z / l : -1;
  const d = Math.max(C.nearest, Math.min(C.distance, room - C.wallGap));
  m.p = { x: eye.x + fx * d, y: Math.max(eye.y - C.below, C.height / 2 + C.handleDrop + C.floorGap), z: eye.z + fz * d };
  m.q = facing(minus(eye, m.p));
  m.mode = 'open'; m.size = 0; m.hand = -1; m.trail.length = 0;
}

/** Where a ray meets the board's plane: { x, y, t } in board space, or null (behind you, or from the back). */
export function rayOnBoard(m, o, d) {
  const i = inv(m.q), a = turn(i, minus(o, m.p)), b = turn(i, d);
  if (b.z > -1e-4 || a.z <= 0) return null;
  const t = -a.z / b.z; return { x: a.x + b.x * t, y: a.y + b.y * t, t };
}
export const onBoard = (h, C) => !!h && Math.abs(h.x) <= C.width / 2 && Math.abs(h.y) <= C.height / 2;
export const handleY = (C) => -(C.height / 2 + C.handleDrop);
export const onHandle = (h, C) => !!h && Math.abs(h.x) <= C.handleLength / 2 + C.handleEasy && Math.abs(h.y - handleY(C)) <= C.handleEasy;
/** Is the hand itself at the handle? */
export function handAtHandle(m, p, C) {
  const a = turn(inv(m.q), minus(p, m.p)), dx = Math.max(0, Math.abs(a.x) - C.handleLength / 2);
  return Math.hypot(dx, a.y - handleY(C), a.z) <= C.handleReach;
}

export function grab(m, i, hand) {
  const r = inv(hand.q); m.mode = 'held'; m.hand = i; m.trail.length = 0; m.trailT = 0;
  m.relP = turn(r, minus(m.p, hand.p)); m.relQ = mulQ(r, m.q);
}
/** Lets it drop: v in m/s (world), origin = rig position in the world. */
export function drop(m, v, origin, C) {
  m.p = { x: m.p.x + origin.x, y: m.p.y + origin.y, z: m.p.z + origin.z }; m.v = { ...v };
  const l = Math.hypot(v.x, v.z); m.spin = { x: l > 0.05 ? v.z / l : 1, y: 0, z: l > 0.05 ? -v.x / l : 0, s: Math.min(C.spinMost, C.spin * Math.hypot(v.x, v.y, v.z)) };
  m.mode = 'falling'; m.hand = -1; m.t = 0; m.gone = 0; m.landed = false;
}

/** The hand opens: a throw sends it flying (true), a calm hand leaves it hanging there (false). */
export function letGo(m, origin, bodyV, C) {
  const a = m.trail[0], b = m.trail[m.trail.length - 1], dt = a && b ? b.t - a.t : 0;
  const v = dt > 0.01 ? { x: (b.x - a.x) / dt, y: (b.y - a.y) / dt, z: (b.z - a.z) / dt } : { x: 0, y: 0, z: 0 };
  m.hand = -1;
  if (Math.hypot(v.x, v.y, v.z) < C.throwFrom) { m.mode = 'open'; return false; }
  drop(m, { x: v.x * C.throwGain + bodyV.x, y: v.y * C.throwGain + bodyV.y, z: v.z * C.throwGain + bodyV.z }, origin, C);
  return true;
}

/**
 * One picture further. hand = the hand that holds it ({ p, q } rig-local) or null. floorAt(p) = height of the ground
 * under a world point. Returns 'landed' (once), 'gone' (once) or ''.
 */
export function stepMenu(m, dt, hand, floorAt, C) {
  if (m.mode === 'closed') return '';
  if (m.mode !== 'falling') {
    m.size = Math.min(1, m.size + dt / C.openTime);
    if (m.mode === 'held' && hand) {
      const o = turn(hand.q, m.relP); m.p = { x: hand.p.x + o.x, y: hand.p.y + o.y, z: hand.p.z + o.z }; m.q = unit(mulQ(hand.q, m.relQ));
      m.trailT += dt; m.trail.push({ x: m.p.x, y: m.p.y, z: m.p.z, t: m.trailT });
      while (m.trail.length > 2 && m.trailT - m.trail[0].t > C.throwOver) m.trail.shift();
    }
    return '';
  }
  m.t += dt; let event = '';
  if (!m.landed) {
    m.v.y -= C.gravity * dt; m.p.x += m.v.x * dt; m.p.y += m.v.y * dt; m.p.z += m.v.z * dt;
    m.q = unit(mulQ(about(m.spin.x, m.spin.y, m.spin.z, m.spin.s * dt), m.q));
    const floor = floorAt(m.p) + C.lie;
    if (m.p.y <= floor && m.v.y <= 0) { m.p.y = floor; m.landed = true; event = 'landed'; }
  } else {   // it lies down flat, face up
    const f = turn(m.q, { x: 0, y: 1, z: 0 }), flat = mulQ(about(0, 1, 0, Math.atan2(-f.x, -f.z)), about(1, 0, 0, -Math.PI / 2)), k = Math.min(1, dt * 14);
    const s = m.q.x * flat.x + m.q.y * flat.y + m.q.z * flat.z + m.q.w * flat.w < 0 ? -k : k;
    m.q = unit({ x: m.q.x * (1 - k) + flat.x * s, y: m.q.y * (1 - k) + flat.y * s, z: m.q.z * (1 - k) + flat.z * s, w: m.q.w * (1 - k) + flat.w * s });
  }
  if (m.landed || m.t > C.fallMost) { m.gone += dt; m.size = Math.max(0, 1 - Math.max(0, m.gone - (m.landed ? C.lieTime : 0)) / C.goneTime); }
  if (m.size <= 0) { m.mode = 'closed'; return 'gone'; }
  return event;
}
