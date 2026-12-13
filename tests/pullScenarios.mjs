// Web PULL scenarios (v16 rebuild), through the real per-frame physics (runFrame, 72 fps / 120 Hz).
// Each records the distance to the web spot over time, closing speed, felt g and impacts.
// Limits live in pullScenarios.test.js.   CLI report:  node tests/pullScenarios.mjs
//
// Pull input = Grip held on the web hand (hands[i].grip 0..1), exactly what xr.js writes.

import { LEGACY as CONFIG } from './legacyPull.mjs';   // old hold-to-pull mode (see legacyPull.mjs)
import { v3, len, dist, dot, sub } from '../src/physics/vec.js';
import { makeBox } from '../src/physics/collision.js';
import { makeSim, run, web, release, chest, moveHand, FRAME } from './scenarios.mjs';

/** Hold (value 0..1) or let go (0) of Grip on hand i. */
export function grip(m, i, value) { const h = m.s.hands[i]; h.grip = value; h.gripDown = value > 0.5; }

/** Distance from the chest to web i's real spot. */
export const dWeb = (m, i) => dist(chest(m), m.s.webs[i].visualAnchor);

/** Run `seconds` recording the distance to web i every frame. Returns the trace. */
export function track(m, i, seconds, motion = null) {
  const tr = [];
  const n = Math.round(seconds / FRAME);
  for (let k = 0; k < n; k++) { run(m, FRAME, motion); tr.push({ t: m.t, d: dWeb(m, i), v: { ...m.s.rig.velocity }, y: m.s.rig.position.y }); }
  return tr;
}

/** Summary of a pull trace: start/min distance, time to get within `near` m, how often the
 *  distance went UP while pulling (and how much), fastest closing speed. */
export function summarize(tr, d0, near = 2.5) {
  let minD = d0, tNear = null, maxClose = 0, upSteps = 0, worstUp = 0;
  for (let k = 0; k < tr.length; k++) {
    const p = tr[k], prev = k ? tr[k - 1].d : d0;
    minD = Math.min(minD, p.d);
    if (tNear === null && p.d < near) tNear = p.t;
    const close = (prev - p.d) / FRAME;
    maxClose = Math.max(maxClose, close);
    if (p.d > prev + 1e-4 && p.d > near) { upSteps++; worstUp = Math.max(worstUp, p.d - prev); }
  }
  return { d0, minD, tNear, maxClose, upSteps, worstUp };
}

const WALL = (z0, h = 60) => [makeBox(-30, 0, z0 - 30, 30, h, z0)];
const STREET = () => [makeBox(-40, 0, -400, -11, 45, 20), makeBox(11, 0, -400, 40, 45, 20)];

/** Common pull: hold grip on `hand` for `hold` s (with a web at `anchor`), then let go and coast. */
function pullRun(m, hand, anchor, normal, hold, coast = 0.6) {
  web(m, hand, anchor, normal);
  const d0 = dWeb(m, hand);
  const t0 = m.t;
  grip(m, hand, 1);
  const tr = track(m, hand, hold);
  const r = summarize(tr, d0);
  r.trace = tr; r.t0 = t0;
  const vBefore = { ...m.s.rig.velocity };
  grip(m, hand, 0); release(m, hand);
  r.releaseDv = Math.hypot(m.s.rig.velocity.x - vBefore.x, m.s.rig.velocity.y - vBefore.y, m.s.rig.velocity.z - vBefore.z);
  r.releaseSpeed = len(m.s.rig.velocity);
  const p0 = { ...m.s.rig.position };
  run(m, coast);
  r.coast = dist(p0, m.s.rig.position);
  return r;
}

export const PULLS = {
  // Standing in the street, hands RESTING ON THE FLOOR (Gorilla body), web a wall 20 m away, hold grip.
  standingHandsOnFloor(cfg = CONFIG) {
    const m = makeSim(cfg, WALL(-20), { x: 0, y: 0, z: 0 });
    m.s.hands.forEach((h) => { h.gripPos.y = 0.03; });
    run(m, 0.4);
    return { m, r: pullRun(m, 1, v3(0, 12, -20), v3(0, 0, 1), 2.5) };
  },
  // Falling at 10 m/s past a building, then web + pull.
  whileFalling(cfg = CONFIG) {
    const m = makeSim(cfg, WALL(-15), { x: 0, y: 35, z: 0 }, { x: 0, y: -10, z: -2 });
    return { m, r: pullRun(m, 1, v3(0, 30, -15), v3(0, 0, 1), 1.8) };
  },
  // Swinging (1 s on a web), then pull on the SAME web: must get closer and keep the swing's sideways speed.
  whileSwinging(cfg = CONFIG) {
    const m = makeSim(cfg, STREET(), { x: 0, y: 25, z: 0 }, { x: 0, y: 0, z: -8 });
    web(m, 1, v3(11, 42, -22), v3(-1, 0, 0));
    run(m, 1.0);
    const d0 = dWeb(m, 1), sp0 = len(m.s.rig.velocity);
    grip(m, 1, 1);
    const tr = track(m, 1, 1.2);
    const r = summarize(tr, d0); r.trace = tr; r.speedBefore = sp0; r.speedAfter = len(m.s.rig.velocity);
    const vBefore = { ...m.s.rig.velocity };
    grip(m, 1, 0); release(m, 1);
    r.releaseDv = Math.hypot(m.s.rig.velocity.x - vBefore.x, m.s.rig.velocity.y - vBefore.y, m.s.rig.velocity.z - vBefore.z);
    run(m, 0.8);
    return { m, r };
  },
  // Pull and let go half way: you keep flying the way you were going (momentum).
  releaseMidPull(cfg = CONFIG) {
    const m = makeSim(cfg, WALL(-40), { x: 0, y: 10, z: 0 });
    return { m, r: pullRun(m, 1, v3(0, 25, -40), v3(0, 0, 1), 1.0, 0.8) };
  },
  // Two webs (left + right building ahead), pull both.
  twoWebs(cfg = CONFIG) {
    const m = makeSim(cfg, STREET(), { x: 0, y: 15, z: 0 }, { x: 0, y: 0, z: -4 });
    web(m, 0, v3(-11, 30, -25), v3(1, 0, 0));
    web(m, 1, v3(11, 30, -25), v3(-1, 0, 0));
    const d0 = (dWeb(m, 0) + dWeb(m, 1)) / 2;
    grip(m, 0, 1); grip(m, 1, 1);
    const tr = track(m, 1, 2.0);
    const r = summarize(tr, d0); r.trace = tr; r.sideDrift = Math.abs(m.s.rig.position.x);
    return { m, r };
  },
  // A low block stands between you and the web spot: the pull must not take you through it.
  blockInTheWay(cfg = CONFIG) {
    const m = makeSim(cfg, [...WALL(-25), makeBox(-30, 0, -12, 30, 6, -8)], { x: 0, y: 0, z: 0 });
    return { m, r: pullRun(m, 1, v3(0, 20, -25), v3(0, 0, 1), 3.0) };
  },
  // Web spot only 3 m away: no overshoot, no slam.
  shortDistance(cfg = CONFIG) {
    const m = makeSim(cfg, WALL(-3), { x: 0, y: 0, z: 0 });
    run(m, 0.3);
    return { m, r: pullRun(m, 1, v3(0, 2.5, -3), v3(0, 0, 1), 1.5) };
  },
  // Flying sideways at 25 m/s, web a wall ahead-left and pull.
  highSpeed(cfg = CONFIG) {
    const m = makeSim(cfg, STREET(), { x: 0, y: 25, z: 0 }, { x: 0, y: 0, z: -25 });
    return { m, r: pullRun(m, 0, v3(-11, 35, -30), v3(1, 0, 0), 1.2) };
  },
  // A quick yank of the web hand (no grip): a short pull too (BattleGlide style).
  yank(cfg = CONFIG) {
    const m = makeSim(cfg, WALL(-20), { x: 0, y: 0, z: 0 });
    run(m, 0.3);
    web(m, 1, v3(0, 12, -20), v3(0, 0, 1));
    const d0 = dWeb(m, 1);
    const tr = track(m, 1, 1.5, (mm, t) => { if (t - 0.3 < 0.3) moveHand(mm, 1, 0, -1.5, 3); });
    return { m, r: summarize(tr, d0) };
  },
};

/** Pull from 8 / 20 / 40 / 60 m and at angles (web high above, level, below you). */
export function distancesAndAngles(cfg = CONFIG) {
  const out = [];
  for (const D of [8, 20, 40, 60]) for (const [name, h] of [['high', 0.8], ['level', 0], ['below', -0.4]]) {
    const y0 = 30;
    const m = makeSim(cfg, WALL(-D - 0.5, 80), { x: 0, y: y0, z: 0 });
    const cy = y0 + cfg.playerEyeHeight - cfg.chestOffset;
    const r = pullRun(m, 1, v3(0, cy + h * D, -D - 0.5), v3(0, 0, 1), 4.5, 0.1);
    out.push({ D, name, r, maxG: m.maxG, impact: m.impact, pen: m.pen, nan: m.nan });
  }
  return out;
}

const f1 = (x) => (x === null || x === undefined ? '–' : (+x).toFixed(1));
export const fmtPull = (name, m, r) => `${name.padEnd(20)} d ${f1(r.d0)}→${f1(r.minD)} m  near@${f1(r.tNear != null && r.t0 != null ? r.tNear - r.t0 : r.tNear)}s  maxClose ${f1(r.maxClose)} m/s  up ${r.upSteps}  ` +
  `maxG ${f1(m.maxG)}  impact ${f1(m.impact)}  pen ${m.pen.toFixed(3)}  nan ${m.nan}` +
  ['releaseDv', 'releaseSpeed', 'coast', 'speedBefore', 'speedAfter', 'sideDrift'].filter((k) => r[k] !== undefined).map((k) => `  ${k} ${f1(r[k])}`).join('');

if (process.argv[1]?.endsWith('pullScenarios.mjs')) {
  for (const [k, f] of Object.entries(PULLS)) { const { m, r } = f(); console.log(fmtPull(k, m, r)); }
  for (const x of distancesAndAngles()) console.log(`dist ${String(x.D).padStart(2)} ${x.name.padEnd(5)} d ${f1(x.r.d0)}→${f1(x.r.minD)} near@${f1(x.r.tNear - x.r.t0)}s maxClose ${f1(x.r.maxClose)} up ${x.r.upSteps} maxG ${f1(x.maxG)} impact ${f1(x.impact)} pen ${x.pen.toFixed(3)}`);
  if (process.argv.includes('--trace')) {
    const { r } = PULLS.standingHandsOnFloor();
    for (let k = 0; k < r.trace.length; k += 9) { const p = r.trace[k]; console.log((p.t - r.t0).toFixed(2), 'd', p.d.toFixed(1), 'y', p.y.toFixed(1), 'v', len(p.v).toFixed(1)); }
  }
}
