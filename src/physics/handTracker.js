// Hand velocity tracker (PURE). Brief §4.8: short moving average + per-sample cap,
// so tracking jitter / glitches never launch the player.

import { v3, set, sub, scale, clampLen, copy } from './vec.js';

export function createHandTracker(frames = 3) {
  return {
    frames: Math.max(1, frames),
    samples: Array.from({ length: Math.max(1, frames) }, () => v3()),
    count: 0,           // valid samples stored (≤ frames)
    head: 0,            // ring buffer write index
    lastPos: v3(),
    hasLast: false,
    velocity: v3(),     // smoothed velocity (output)
  };
}

const _tmp = v3();

/**
 * Feed one hand position sample (rig-local space) taken `dt` seconds after the previous one.
 * Updates and returns tracker.velocity.
 */
export function updateHandTracker(t, pos, dt, cap) {
  if (t.hasLast && dt > 0) {
    sub(_tmp, pos, t.lastPos);
    scale(_tmp, _tmp, 1 / dt);
    clampLen(t.samples[t.head], _tmp, cap);
    t.head = (t.head + 1) % t.frames;
    if (t.count < t.frames) t.count++;
  }
  copy(t.lastPos, pos);
  t.hasLast = true;

  set(t.velocity, 0, 0, 0);
  for (let i = 0; i < t.count; i++) {
    t.velocity.x += t.samples[i].x; t.velocity.y += t.samples[i].y; t.velocity.z += t.samples[i].z;
  }
  if (t.count > 0) scale(t.velocity, t.velocity, 1 / t.count);
  return t.velocity;
}

/** Forget history (e.g. after respawn or when tracking is lost) so no fake velocity spike appears. */
export function resetHandTracker(t) {
  t.count = 0; t.head = 0; t.hasLast = false; set(t.velocity, 0, 0, 0);
}
