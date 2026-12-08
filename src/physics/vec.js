// Tiny garbage-free vector helpers on plain {x,y,z} objects.
// Convention: functions write into `out` and return it. Never import Three.js here.

export const v3 = (x = 0, y = 0, z = 0) => ({ x, y, z });

export function set(out, x, y, z) { out.x = x; out.y = y; out.z = z; return out; }
export function copy(out, a) { out.x = a.x; out.y = a.y; out.z = a.z; return out; }
export function add(out, a, b) { out.x = a.x + b.x; out.y = a.y + b.y; out.z = a.z + b.z; return out; }
export function sub(out, a, b) { out.x = a.x - b.x; out.y = a.y - b.y; out.z = a.z - b.z; return out; }
export function scale(out, a, s) { out.x = a.x * s; out.y = a.y * s; out.z = a.z * s; return out; }
/** out = a + b * s */
export function addScaled(out, a, b, s) { out.x = a.x + b.x * s; out.y = a.y + b.y * s; out.z = a.z + b.z * s; return out; }
export function dot(a, b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
export function lenSq(a) { return a.x * a.x + a.y * a.y + a.z * a.z; }
export function len(a) { return Math.sqrt(lenSq(a)); }
export function distSq(a, b) { const dx = a.x - b.x, dy = a.y - b.y, dz = a.z - b.z; return dx * dx + dy * dy + dz * dz; }
export function dist(a, b) { return Math.sqrt(distSq(a, b)); }

export function normalize(out, a) {
  const l = len(a);
  return l > 1e-9 ? scale(out, a, 1 / l) : set(out, 0, 0, 0);
}

/** Clamp vector length to `max` (hard clamp; use for glitch protection, not feel). */
export function clampLen(out, a, max) {
  const l = len(a);
  return l > max ? scale(out, a, max / l) : copy(out, a);
}
