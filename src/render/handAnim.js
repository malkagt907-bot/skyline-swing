// Hand animation (PURE, no three.js): what every finger joint does, from what the hand is doing.
//   relaxed → a little life (slow finger movement, now and then one finger twitches)
//   Trigger → web-shooting pose (index + pinky out, middle in) with a kick; when the web sticks, the fingers
//             close round it one after another and hold it; letting go flicks them open
//   Grip on a wall → the hand lands flat on it and the fingertips dig in
//   Finger controls (free hand, like Gorilla Tag): Grip = middle + pinky, Trigger = pointer, thumb on A / X = thumb.
//             So Grip + Trigger with the thumb off the buttons = thumbs up; Grip alone with the thumb down = pointing
// Every joint is a small spring, so moves snap, overshoot a tiny bit and settle. RENDER ONLY.
// Fingers in order: index, middle, pinky, thumb; 3 joints each (rad), plus a sideways spread per finger.

import { FINGERS } from './handSculpt.js';

const NAMES = ['index', 'middle', 'pinky', 'thumb'];
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const ease = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
const flat = (o) => NAMES.flatMap((k) => o[k]);

const SPLAY_OPEN = [-0.16, 0, 0.18, 0];       // fingers spread (letting go, landing on a wall)
const SPLAY_SHOOT = [-0.12, 0, 0.16, 0];
const NONE = [0, 0, 0, 0];
const CATCH = [0.06, 0.03, 0, 0.09];          // s: pinky closes round the web first, the thumb locks last

export function createHandAnim(seed = 1) {
  return {
    c: new Float32Array(12), v: new Float32Array(12), s: new Float32Array(4), sv: new Float32Array(4),   // joints + spread (position, speed)
    fresh: true, trig: false, web: false, shootAge: 9, freeAge: 9, grabAge: 9, grab: false, spent: false,
    hold: 0, wall: 0, kick: 0, kickV: 0, t: seed * 7.3, rnd: seed * 9973 + 1, twitchIn: 2 + seed, twitchF: 0, twitchAge: 9,
  };
}
const random = (a) => (a.rnd = (a.rnd * 16807) % 2147483647) / 2147483647;

const _goal = new Float32Array(12), _gs = new Float32Array(4);

/** inp = { trigger, grip, thumb 0..1 (on A / X), indexTouch 0..1 (finger resting on Trigger), web (attached), tension 0..1, grab (Grip holds a surface) }, wallCurl = 12 joint
 *  angles for the flat-on-a-wall hand. Writes a.c / a.s (joints, spread), a.hold (0..1 fist closed on the web),
 *  a.wall (0..1 hand placed on the wall), a.kick (0..~1 recoil). */
export function stepHandAnim(a, inp, cfg, wallCurl, dt) {
  const P = cfg.handAnim, open = cfg._open || (cfg._open = flat(cfg.handOpen)), fist = cfg._fist || (cfg._fist = flat(cfg.handClosed));
  const shoot = P._s || (P._s = flat(P.shoot)), hold = P._h || (P._h = flat(P.hold)), wide = P._w || (P._w = flat(P.spread));
  a.t += dt; a.shootAge += dt; a.freeAge += dt; a.grabAge += dt; a.twitchAge += dt;
  const pose = inp.pose || null, trig = inp.trigger > 0.5, g = clamp01(inp.grip), th = clamp01(inp.thumb || 0);
  if (trig && !a.trig && !inp.grab) {
    a.shootAge = 0; a.spent = g > 0.5 && !inp.web;            // closing a fist / thumbs up that shot nothing: no shooting pose
    if (!a.spent) a.kickV += P.kick * 60;
  }
  if (a.web && !inp.web) { a.freeAge = 0; a.spent = true; }   // the web is gone: open, also while Trigger is still held
  if (inp.grab && !a.grab) a.grabAge = 0;
  a.trig = trig || !!pose; if (pose) a.spent = true;   // a hand that let a weapon go does not play the web shot
  a.web = inp.web; a.grab = inp.grab;

  // 1) relaxed, with life
  const calm = 1 - clamp01(inp.grip * 2 + inp.trigger * 2 + th * 2);
  a.twitchIn -= dt;
  if (a.twitchIn < 0) { a.twitchIn = P.twitchEvery * (0.5 + random(a)); a.twitchF = Math.floor(random(a) * 4); a.twitchAge = 0; }
  const tw = a.twitchAge < 0.5 ? Math.sin(a.twitchAge / 0.5 * Math.PI) ** 2 : 0;
  for (let f = 0; f < 4; f++) {
    const w = (Math.sin(a.t * 0.9 + f * 1.1) * 0.6 + Math.sin(a.t * 1.63 + f * 2.3) * 0.4) * P.idle + (f === a.twitchF ? tw * P.twitch : 0);
    for (let j = 0; j < 3; j++) { const k = f * 3 + j; _goal[k] = open[k] + calm * w * (j === 0 ? 1 : 0.7); }
    _gs[f] = 0;
  }
  // 2) finger controls. The pointer is all the way closed just before the web fires (Trigger half way), and with
  //    Grip held it is enough to rest the finger on Trigger: thumbs up without shooting
  const touch = clamp01(inp.indexTouch || 0), point = Math.max(clamp01(inp.trigger / 0.45), touch * (P.restCurl + (1 - P.restCurl) * g));
  for (let j = 0; j < 3; j++) {
    _goal[j] += (fist[j] - _goal[j]) * point;
    _goal[3 + j] += (fist[3 + j] - _goal[3 + j]) * g; _goal[6 + j] += (fist[6 + j] - _goal[6 + j]) * g;
    _goal[9 + j] += (P.thumbUp[j] - _goal[9 + j]) * g; _goal[9 + j] += (fist[9 + j] - _goal[9 + j]) * th;
  }
  // 3) letting go of a web: fingers flick wide open, then relax
  const flick = (1 - ease((a.freeAge - 0.1) / 0.2)) * (1 - g);
  if (flick > 0) mix(wide, SPLAY_OPEN, flick);
  // 4) the web-shooting pose; nothing hit: shown for a moment, then the pointer follows Trigger again
  const aim = a.spent ? 0 : inp.web ? 1 : trig ? 1 - ease((a.shootAge - P.missTime) / 0.12) : 0;
  if (aim > 0) mix(shoot, SPLAY_SHOOT, aim);
  // 5) the web is stuck: close round it, finger by finger; squeeze harder the harder it pulls
  let closed = 0;
  if (inp.web) {
    for (let f = 0; f < 4; f++) {
      const q = ease((a.shootAge - P.shootTime - CATCH[f]) / 0.1);
      closed += q / 4;
      for (let j = 0; j < 3; j++) { const k = f * 3 + j; _goal[k] += (hold[k] + P.squeeze * inp.tension - _goal[k]) * q; }
      _gs[f] *= 1 - q;
    }
  }
  a.hold += (closed - a.hold) * (1 - Math.exp(-dt * 40));
  // 6) Grip on a wall: arrive flat and spread, then the fingertips dig in
  a.wall += ((inp.grab ? 1 : 0) - a.wall) * (1 - Math.exp(-dt * (inp.grab ? 32 : 22)));
  if (a.wall < 0.002) a.wall = 0;
  if (inp.grab) { mix(wide, SPLAY_OPEN, 1); mix(wallCurl, SPLAY_OPEN, ease((a.grabAge - 0.05) / 0.1)); }

  // 7) a weapon in the hand: every finger lies on it (src/weapons/grips.js), the pointer squeezes the trigger
  if (pose) { for (let k = 0; k < 12; k++) _goal[k] = pose.c[k]; for (let k = 0; k < 4; k++) _gs[k] = pose.s[k]; const q = inp.squeeze || 0; _goal[1] += q; _goal[2] += q; }

  // springs (small fixed steps: stable at any frame rate)
  if (a.fresh) { a.c.set(_goal); a.s.set(_gs); a.fresh = false; }
  const n = Math.max(1, Math.ceil(Math.min(dt, 0.1) * 240)), h = Math.min(dt, 0.1) / n, w = P.speed, d = 2 * 0.72 * w;
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < 12; k++) { a.v[k] += ((_goal[k] - a.c[k]) * w * w - a.v[k] * d) * h; a.c[k] += a.v[k] * h; }
    for (let k = 0; k < 4; k++) { a.sv[k] += ((_gs[k] - a.s[k]) * w * w - a.sv[k] * d) * h; a.s[k] += a.sv[k] * h; }
    a.kickV += (-a.kick * 24 * 24 - a.kickV * 2 * 0.6 * 24) * h; a.kick += a.kickV * h;
  }
  return a;
}
function mix(pose, splay, q) {
  for (let k = 0; k < 12; k++) _goal[k] += (pose[k] - _goal[k]) * q;
  for (let k = 0; k < 4; k++) _gs[k] += (splay[k] - _gs[k]) * q;
}

// --- The hand flat on a wall -------------------------------------------------------------------
/** Where the hand meets the wall, in (left) hand space: the pad under the fingers. */
export const WALL_POINT = [-0.0235, -0.094, 0.012];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); };
const rot = (v, k, t) => { const c = Math.cos(t), s = Math.sin(t), x = cross(k, v), d = (v[0] * k[0] + v[1] * k[1] + v[2] * k[2]) * (1 - c); return v.map((q, i) => q * c + x[i] * s + k[i] * d); };
/** Bend axis of a finger (left hand): fingers curl to the palm, the thumb swings across it. */
export const curlAxis = (name) => norm(cross(FINGERS[name].dir, name === 'thumb' ? [-0.75, -0.15, -0.65] : [-1, 0, 0]));
/** Centres of the joints + the tip of a finger (left hand) for 3 bend angles. */
export function fingerPoints(name, ang) {
  const f = FINGERS[name], ax = curlAxis(name), out = [f.base.slice()];
  let t = 0;
  for (let j = 0; j < 3; j++) { t += ang[j]; const d = rot(f.dir, ax, t), p = out[j]; out.push(p.map((q, i) => q + d[i] * f.len[j])); }
  return out;
}
/** Height of a hand-space point above the wall when the hand lies on it, heel lifted by `tilt` rad. */
export const wallHeight = (p, tilt) => (p[0] - WALL_POINT[0]) * Math.cos(tilt) + (p[1] - WALL_POINT[1]) * Math.sin(tilt);
/** 12 joint angles with every fingertip pressed on the wall: bent at the 2 outer joints like a climber's. */
export function wallCurls(bend, tilt, dig = 0.003) {
  const out = [];
  for (const name of NAMES) {
    const b = name === 'thumb' ? [bend[0] * 0.4, bend[1] * 0.4] : bend, f = FINGERS[name];
    let lo = -1.2, hi = 1.2;                                 // bigger first-joint bend = tip closer to the wall
    for (let i = 0; i < 30; i++) {
      const m = (lo + hi) / 2;
      if (wallHeight(fingerPoints(name, [m, ...b])[3], tilt) > f.r[1] - dig) lo = m; else hi = m;
    }
    out.push((lo + hi) / 2, ...b);
  }
  return out;
}
