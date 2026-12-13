// Movement scenarios (the 10 from the 2026-12-11 movement brief), run through the REAL per-frame
// physics (runFrame: 72 fps frames, 120 Hz steps). Each returns measurements, never pass/fail:
// scenarios.test.js holds the limits.   CLI report:  node tests/scenarios.mjs
//
// Measurements per run:
//   maxG      hardest felt acceleration (g), gravity removed — jolts / kicks show up here
//   maxJerkG  biggest change of felt acceleration between two frames (g) — "sharp" vs "smooth"
//   pen       deepest the head/feet were ever inside a building (m) — tunnelling
//   nan       any NaN/Infinity in position or velocity
//   dE        energy gained per kg (J/kg, speed + height) without any pull — hidden pushes

import { CONFIG } from '../src/config.js';
import { LEGACY } from './legacyPull.mjs';
import { v3, set, len, dist } from '../src/physics/vec.js';
import { createRig, createHand } from '../src/rig.js';
import { createGrid, makeBox, sphereVsWorld } from '../src/physics/collision.js';
import { createWeb, attachWeb, releaseWeb } from '../src/physics/web.js';
import { attachRope, releaseRope } from '../src/physics/rope.js';
import { createSimState, runFrame } from '../src/physics/step.js';

export const FRAME = 1 / 72;
const G = -CONFIG.gravity;   // the one gravity (v20); run() uses each sim's own (v28: legacy 13.5, rope2 9.8)

export function makeSim(cfg = CONFIG, boxes = [], spawn = { x: 0, y: 30, z: 0 }, vel = { x: 0, y: 0, z: 0 }) {
  const rig = createRig(spawn); set(rig.velocity, vel.x, vel.y, vel.z);
  const hands = [createHand('left', cfg.handVelocitySmoothingFrames), createHand('right', cfg.handVelocitySmoothingFrames)];
  const webs = [createWeb('left'), createWeb('right')];
  const world = { grid: createGrid(boxes, 8), groundY: 0 };
  const s = createSimState(rig, hands, webs, world, cfg);
  s.headLocal.y = cfg.playerEyeHeight;
  hands.forEach((h, i) => { set(h.gripPos, i ? 0.25 : -0.25, cfg.playerEyeHeight - 0.25, -0.3); h.connected = true; });
  const m = { s, cfg, t: 0, maxG: 0, maxJerkG: 0, impact: 0, pen: 0, nan: false, maxSp: 0, minY: 1e9, maxY: -1e9, log: [],
    _pv: { ...rig.velocity }, _pa: null, _h: [{ ...rig.velocity }] };
  return m;
}

export const chest = (m) => v3(m.s.rig.position.x + m.s.headLocal.x, m.s.rig.position.y + m.s.headLocal.y - m.cfg.chestOffset, m.s.rig.position.z + m.s.headLocal.z);
export const energy = (m) => 0.5 * len(m.s.rig.velocity) ** 2 - m.cfg.gravity * m.s.rig.position.y;

/** Attach web i (0 left, 1 right) at `anchor` (on a surface with `normal`), like main.js does. */
export function web(m, i, anchor, normal = v3(0, -1, 0)) {
  if (m.cfg.webModel === 'rope2') {   // v28: held by that hand
    const r = m.s.rig.position, g = m.s.hands[i].gripPos;
    return attachRope(m.s.webs[i], anchor, normal, v3(r.x + g.x, r.y + g.y, r.z + g.z), m.cfg);
  }
  attachWeb(m.s.webs[i], anchor, chest(m), m.cfg, m.s.world.groundY, m.s.headLocal.y - m.cfg.chestOffset, normal, m.s.rig.velocity, m.s.rig.grounded);
}
export function release(m, i) { if (m.cfg.webModel === 'rope2') releaseRope(m.s.webs[i], m.s.rig, m.cfg); else releaseWeb(m.s.webs[i]); }

const _c = v3(), _n = v3();
/** Run `seconds`; motion(m, t) moves the hands each frame. */
export function run(m, seconds, motion = null) {
  const { s, cfg } = m, rig = s.rig, G = -cfg.gravity;
  const n = Math.round(seconds / FRAME);
  for (let k = 0; k < n; k++) {
    if (motion) motion(m, m.t);
    runFrame(s, FRAME);
    m.t += FRAME;
    const v = rig.velocity;
    if (![rig.position.x, rig.position.y, rig.position.z, v.x, v.y, v.z].every(Number.isFinite)) { m.nan = true; return m; }
    // over 3 frames (= exactly 5 steps of 120 Hz): one frame holds 1 or 2 steps (±40% aliasing)
    m._h.push({ x: v.x, y: v.y, z: v.z }); const o = m._h.length > 3 ? m._h.shift() : m._h[0], W = FRAME * m._h.length;
    const a = { x: (v.x - o.x) / W, y: (v.y - o.y) / W + G, z: (v.z - o.z) / W };
    const g = Math.hypot(a.x, a.y, a.z) / G;
    // A frame touching a wall/floor is an IMPACT (recorded as speed lost), not a rope/pull jolt.
    if (rig.grounded || rig.wallHit || s.wallTouch) {
      const dv = Math.hypot(v.x - m._pv.x, v.y - m._pv.y, v.z - m._pv.z);
      if (dv > m.impact) { m.impact = dv; m.impactT = m.t; }
      m._pa = null; m._h.length = 0; m._h.push({ x: v.x, y: v.y, z: v.z });
    } else {
      if (g > m.maxG) { m.maxG = g; m.maxGt = m.t; }
      if (m._pa) { const j = Math.hypot(a.x - m._pa.x, a.y - m._pa.y, a.z - m._pa.z) / G; if (j > m.maxJerkG) { m.maxJerkG = j; m.maxJerkT = m.t; } }
      m._pa = a;
    }
    m._pv = { ...v };
    m.maxSp = Math.max(m.maxSp, len(v)); m.minY = Math.min(m.minY, rig.position.y); m.maxY = Math.max(m.maxY, rig.position.y);
    for (const [r, oy] of [[cfg.feetRadius, cfg.feetRadius], [cfg.headRadius, s.headLocal.y]]) {
      set(_c, rig.position.x + s.headLocal.x, rig.position.y + oy, rig.position.z + s.headLocal.z);
      const d = sphereVsWorld(s.world, _c, r, _n);
      if (d > m.pen) m.pen = d;
    }
  }
  return m;
}

/** Move hand i by (dx,dy,dz) m/s for this frame. */
export const moveHand = (m, i, dx, dy, dz) => { const g = m.s.hands[i].gripPos; g.x += dx * FRAME; g.y += dy * FRAME; g.z += dz * FRAME; };

const WALL = (z0) => [makeBox(-30, 0, z0 - 30, 30, 60, z0)];        // a building face at z = z0 (facing +z)
const STREET = () => [makeBox(-40, 0, -400, -11, 45, 20), makeBox(11, 0, -400, 40, 45, 20)];  // street along -z, walls at x = ±11

export const SCENARIOS = {
  // 1 — Normal swing: step off a roof edge at 6 m/s, web a building ahead, swing, release on the upswing.
  normalSwing(cfg = CONFIG) {
    const m = makeSim(cfg, STREET(), { x: 0, y: 25, z: 0 }, { x: 0, y: 0, z: -6 });
    web(m, 1, v3(11, 42, -20), v3(-1, 0, 0));
    const e0 = energy(m);
    run(m, 1.6);
    m.dEhold = energy(m) - e0;
    const vBefore = { ...m.s.rig.velocity }; release(m, 1); const vAfter = { ...m.s.rig.velocity };
    m.releaseDv = Math.hypot(vAfter.x - vBefore.x, vAfter.y - vBefore.y, vAfter.z - vBefore.z);
    m.releaseSpeed = len(vAfter);
    run(m, 0.8);
    m.flewForward = -m.s.rig.position.z;
    return m;
  },
  // 2 — High speed: 26 m/s, web, hold 2 s.
  highSpeed(cfg = CONFIG) {
    const m = makeSim({ ...cfg }, STREET(), { x: 0, y: 25, z: 0 }, { x: 0, y: -4, z: -26 });
    web(m, 0, v3(-11, 44, -35), v3(1, 0, 0));
    run(m, 2);
    m.stretch = dist(chest(m), m.s.webs[0].anchor) - m.s.webs[0].length;
    return m;
  },
  // 3 — Hanging still: web straight above a standing-still player in mid-air, do nothing for 4 s.
  hangStill(cfg = CONFIG) {
    const m = makeSim(cfg, [], { x: 0, y: 20, z: 0 });
    web(m, 1, v3(0.8, 32, -0.5));
    run(m, 1);                         // the catch
    const p = { ...m.s.rig.position };
    run(m, 3);
    m.endSpeed = len(m.s.rig.velocity);
    m.drift = dist(p, m.s.rig.position);
    m.taut = m.s.webs[1].taut;
    return m;
  },
  // 4 — Pulling: hang, then pull the web hand back + down hard twice.
  pull(cfg = LEGACY) {   // old hold-to-pull mode
    const m = makeSim(cfg, WALL(-8), { x: 0, y: 6, z: 0 });
    web(m, 1, v3(0, 22, -8), v3(0, 0, 1));
    run(m, 0.6);
    const d0 = dist(chest(m), m.s.webs[1].visualAnchor);
    run(m, 0.3, (mm, t) => moveHand(mm, 1, 0, -2, 3));     // pull back and down, 3.6 m/s
    run(m, 0.4, (mm, t) => moveHand(mm, 1, 0, 1, -1.5));   // arm back out (slowly)
    run(m, 0.3, (mm, t) => moveHand(mm, 1, 0, -2, 3));
    run(m, 0.8);
    m.closer = d0 - dist(chest(m), m.s.webs[1].visualAnchor);
    return m;
  },
  // 5 — Two webs at once (left and right buildings), hold both while swinging.
  doubleWeb(cfg = CONFIG) {
    const m = makeSim(cfg, STREET(), { x: 0, y: 22, z: 0 }, { x: 0, y: 0, z: -8 });
    web(m, 0, v3(-11, 40, -22), v3(1, 0, 0));
    web(m, 1, v3(11, 40, -22), v3(-1, 0, 0));
    const e0 = energy(m);
    run(m, 2.5);
    m.dEhold = energy(m) - e0;
    m.sideDrift = Math.abs(m.s.rig.position.x);
    return m;
  },
  // 8 — Free fall after release: heavier fall, no extra kicks.
  freeFall(cfg = CONFIG) {
    const m = makeSim(cfg, [], { x: 0, y: 80, z: 0 }, { x: 0, y: 3, z: -12 });
    run(m, 1.5);
    m.vz = -m.s.rig.velocity.z;
    return m;
  },
  // 9a — Short rope, anchor nearly straight above, fast sideways start.
  shortRope(cfg = CONFIG) {
    const m = makeSim(cfg, [], { x: 0, y: 20, z: 0 }, { x: 0, y: 0, z: -7 });
    web(m, 1, v3(0, 22.6, -0.3));
    run(m, 3);
    return m;
  },
  // 9b — Anchor almost level with you (flat web to a far wall) while falling.
  flatAnchor(cfg = CONFIG) {
    const m = makeSim(cfg, WALL(-40), { x: 0, y: 20, z: 0 }, { x: 0, y: -3, z: -4 });
    web(m, 1, v3(0, 20.5, -40), v3(0, 0, 1));
    run(m, 3);
    return m;
  },
  // 9c — Anchor BELOW you (web shot down at the street).
  anchorBelow(cfg = CONFIG) {
    const m = makeSim(cfg, [], { x: 0, y: 20, z: 0 }, { x: 0, y: 2, z: -6 });
    web(m, 1, v3(0, 0, -15), v3(0, 1, 0));
    run(m, 3);
    return m;
  },
  // 10 — Swing straight into a building at speed: never inside it.
  swingIntoWall(cfg = CONFIG) {
    const m = makeSim(cfg, WALL(-25), { x: 0, y: 15, z: 0 }, { x: 0, y: 0, z: -14 });
    web(m, 1, v3(0, 40, -25), v3(0, 0, 1));
    run(m, 3);
    return m;
  },
  // 10b — Fly at a building fast with no web (tunnelling check).
  flyIntoWall(cfg = CONFIG) {
    const m = makeSim(cfg, WALL(-20), { x: 0, y: 15, z: 0 }, { x: 0, y: 2, z: -32 });
    run(m, 1.5);
    return m;
  },
  // 11 — Zip from standing in the street to a wall (Spider-Man pull from the ground).
  zipFromStreet(cfg = LEGACY) {   // old hold-to-pull mode
    const m = makeSim(cfg, WALL(-7), { x: 0, y: 0, z: 0 });
    run(m, 0.2);
    web(m, 1, v3(0, 14, -7), v3(0, 0, 1));
    run(m, 0.3, (mm) => moveHand(mm, 1, 0, -1.5, 3));
    run(m, 1.5);
    m.reachedWall = m.s.rig.position.z < -6;
    return m;
  },
};

export const fmt = (name, m) => `${name.padEnd(14)} maxG ${m.maxG.toFixed(1).padStart(5)} @${(m.maxGt || 0).toFixed(2)}  jerk ${m.maxJerkG.toFixed(1).padStart(5)} @${(m.maxJerkT || 0).toFixed(2)}  impact ${m.impact.toFixed(1)}m/s  pen ${m.pen.toFixed(3)}  nan ${m.nan}  maxSp ${m.maxSp.toFixed(1)}  y ${m.minY.toFixed(1)}–${m.maxY.toFixed(1)}` +
  ['dEhold', 'releaseDv', 'releaseSpeed', 'flewForward', 'stretch', 'endSpeed', 'drift', 'closer', 'sideDrift', 'vz'].filter(k => m[k] !== undefined).map(k => `  ${k} ${(+m[k]).toFixed(2)}`).join('');

if (process.argv[1]?.endsWith('scenarios.mjs')) {
  for (const [k, f] of Object.entries(SCENARIOS)) console.log(fmt(k, f()));
}

// ---- extra checks: two webs of different length, release one of two, frame-rate independence
SCENARIOS.doubleWebAsym = (cfg = CONFIG) => {
  const m = makeSim(cfg, STREET(), { x: 0, y: 22, z: 0 }, { x: 0, y: 0, z: -9 });
  web(m, 0, v3(-11, 30, -8), v3(1, 0, 0));      // short, near
  web(m, 1, v3(11, 44, -30), v3(-1, 0, 0));     // long, far
  run(m, 2.5);
  return m;
};
SCENARIOS.releaseOneOfTwo = (cfg = CONFIG) => {
  const m = makeSim(cfg, STREET(), { x: 0, y: 22, z: 0 }, { x: 0, y: 0, z: -9 });
  web(m, 0, v3(-11, 40, -20), v3(1, 0, 0));
  web(m, 1, v3(11, 40, -20), v3(-1, 0, 0));
  run(m, 1.0);
  const v0 = { ...m.s.rig.velocity }; release(m, 0);
  m.releaseDv = Math.hypot(m.s.rig.velocity.x - v0.x, m.s.rig.velocity.y - v0.y, m.s.rig.velocity.z - v0.z);
  run(m, 1.5);
  m.stillOn = m.s.webs[1].active;
  return m;
};
/** Same swing at 72 / 90 / 120 fps (and a stuttery mix): where you end up must not depend on frame rate. */
export function frameRateSpread(cfg = CONFIG) {
  const ends = [];
  for (const fps of [72, 90, 120, 'mix']) {
    const m = makeSim(cfg, STREET(), { x: 0, y: 25, z: 0 }, { x: 0, y: 0, z: -6 });
    web(m, 1, v3(11, 42, -20), v3(-1, 0, 0));
    let t = 0, k = 0;
    while (t < 2) { const dt = fps === 'mix' ? [1 / 72, 1 / 45, 1 / 90, 1 / 72][k++ % 4] : 1 / fps; runFrame(m.s, dt); t += dt; }
    ends.push({ ...m.s.rig.position });
  }
  let spread = 0;
  for (const a of ends) for (const b of ends) spread = Math.max(spread, dist(a, b));
  return spread;
}

if (process.argv[1]?.endsWith('scenarios.mjs')) {
  for (const k of ['doubleWebAsym', 'releaseOneOfTwo']) console.log(fmt(k, SCENARIOS[k]()));
  console.log('frame-rate spread (m):', frameRateSpread().toFixed(3));
}

/** Judder: at a steady 20 m/s, how unevenly does the DRAWN position move from frame to frame?
 *  Returns [raw physics position, drawn position] as (max step − min step) / mean step. */
export function judder(cfg = CONFIG) {
  const m = makeSim({ ...cfg, airDrag: 0, maxSpeed: 99, gravity: 0 }, [], { x: 0, y: 30, z: 0 }, { x: 0, y: 0, z: -20 });
  const raw = [], drawn = [];
  let pr = m.s.rig.position.z, pd = m.s.renderPos.z;
  for (let k = 0; k < 60; k++) {
    runFrame(m.s, FRAME);
    raw.push(pr - m.s.rig.position.z); drawn.push(pd - m.s.renderPos.z);
    pr = m.s.rig.position.z; pd = m.s.renderPos.z;
  }
  const u = (a) => { a = a.slice(5); const mean = a.reduce((x, y) => x + y) / a.length; return (Math.max(...a) - Math.min(...a)) / mean; };
  return [u(raw), u(drawn)];
}
if (process.argv[1]?.endsWith('scenarios.mjs')) console.log('judder (uneven frame steps, raw vs drawn):', judder().map(x => x.toFixed(3)).join(' vs '));
