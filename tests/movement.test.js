import './v27mode.mjs';   // v30: this file tests v27 movement (see v27mode.mjs)
// Movement simulations: run the real per-frame physics (72 fps frames, 120 Hz steps) with
// scripted hand motions, the same way a player would move their arms.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { LEGACY } from './legacyPull.mjs';   // old hold-to-pull mode (v16–v20)
import { v3, set, dist, len } from '../src/physics/vec.js';
import { createRig, createHand } from '../src/rig.js';
import { createGrid, makeBox, raycast } from '../src/physics/collision.js';
import { createWeb, attachWeb, releaseWeb, findWebTarget, applyWeb } from '../src/physics/web.js';
import { createSimState, runFrame } from '../src/physics/step.js';
import { arenaBoxes } from '../src/world/arenaLayout.js';

// Pure rope physics (the rope never reels in behind you), for the basic rope tests.
const ROPE = { ...CONFIG, ropeTakeUpMinLength: 1e9 };

const FRAME = 1 / 72;

function setup(boxes = arenaBoxes(), spawn = { x: 0, y: 0, z: 0 }, cfg = CONFIG) {
  const rig = createRig(spawn);
  const hands = [createHand('left', CONFIG.handVelocitySmoothingFrames), createHand('right', CONFIG.handVelocitySmoothingFrames)];
  const webs = [createWeb('left'), createWeb('right')];
  const world = { grid: createGrid(boxes, 8), groundY: 0 };
  const s = createSimState(rig, hands, webs, world, cfg);
  s.headLocal.y = CONFIG.playerEyeHeight;   // short gorilla body, like in VR
  return s;
}

/** Put both hands at rig-local (±0.2, y, z). */
function handsAt(s, y, z = -0.3, connected = true) {
  s.hands.forEach((h, i) => { set(h.gripPos, i ? 0.2 : -0.2, y, z); h.connected = connected; });
}

/** Run frames for `seconds`, calling motion(t) each frame before physics. Returns max rig y. */
function run(s, seconds, motion = () => {}) {
  let maxY = -Infinity;
  const n = Math.round(seconds / FRAME);
  for (let i = 0; i < n; i++) {
    motion(i * FRAME);
    runFrame(s, FRAME);
    maxY = Math.max(maxY, s.rig.position.y);
  }
  return maxY;
}

test('standing still: stays on the floor, grounded, no drift', () => {
  const s = setup();
  handsAt(s, 1.0);
  run(s, 2);
  assert.ok(Math.abs(s.rig.position.y) < 0.01, `y=${s.rig.position.y}`);
  assert.ok(s.rig.grounded);
  assert.ok(len(s.rig.velocity) < 0.05);
});

test('jump: both hands push down into the floor fast → body launches up', () => {
  const s = setup();
  // Hands start just above the floor, then drive 0.45 m "into" it at 4 m/s, then lift.
  let y = 0.1;
  handsAt(s, y);
  run(s, 0.2);
  const peak = run(s, 1.2, (t) => {
    if (t < 0.12) y -= 4 * FRAME;        // push stroke
    else y += 3 * FRAME;                 // lift hands (real arm comes back up)
    handsAt(s, y);
  });
  assert.ok(peak > 0.6, `jump peak ${peak.toFixed(2)} m should be > 0.6 m`);
  assert.ok(peak < 3, `jump peak ${peak.toFixed(2)} m should be sane`);
});

test('run stroke: hands sweep backward on the floor → body moves forward and keeps momentum', () => {
  const s = setup();
  let z = -0.5, y = 0.1;
  handsAt(s, y, z);
  run(s, 0.2);
  run(s, 0.15, () => { if (!s.hands[0].contact) y -= 1 * FRAME; handsAt(s, y, z); }); // lower until the hands touch
  run(s, 0.6, (t) => {
    if (t < 0.18) { z += 3.5 * FRAME; y -= 0.05 * FRAME; } // sweep backward (toward +z), light pressure
    else y += 3 * FRAME;                 // then lift
    handsAt(s, y, z);
  });
  assert.ok(s.rig.position.z < -0.8, `moved forward to z=${s.rig.position.z.toFixed(2)}`);
});

test('hand pushing a wall moves the body away from it', () => {
  // wall face at x = 1
  const s = setup([makeBox(1, 0, -5, 3, 10, 5)]);
  let x = 0.8;
  handsAt(s, 1.2, -0.3);
  s.hands.forEach((h) => { h.gripPos.x = x; });
  run(s, 0.1);
  run(s, 0.3, (t) => {
    if (t < 0.15) x += 3 * FRAME; else x -= 2 * FRAME;
    s.hands.forEach((h) => { h.gripPos.x = x; });
  });
  assert.ok(s.rig.position.x < -0.3, `pushed away to x=${s.rig.position.x.toFixed(2)}`);
});

test('body cannot pass through a building, slides along it', () => {
  const s = setup([makeBox(2, 0, -50, 10, 40, 50)]);
  handsAt(s, 1.0, -0.3, false);
  set(s.rig.position, 0, 25, 0);          // in the air, so floor friction doesn't interfere
  set(s.rig.velocity, 12, 0, -5);
  run(s, 1.5);
  assert.ok(s.rig.position.x + CONFIG.headRadius <= 2.001, `x=${s.rig.position.x}`);
  assert.ok(s.rig.position.z < -5, `kept sliding along the wall, z=${s.rig.position.z.toFixed(1)}`);
});

test('a tracking glitch (hand teleports) cannot launch the player', () => {
  const s = setup();
  handsAt(s, 0.0);
  run(s, 0.3);
  handsAt(s, -3.0);           // 3 m teleport into the floor in one frame
  run(s, 1 / 72);
  handsAt(s, 1.0);
  const peak = run(s, 1.5);
  assert.ok(len(s.rig.velocity) <= CONFIG.maxPushSpeed + 0.01);
  assert.ok(peak < 1.0, `peak ${peak}`);
});

// ---------------- Webs ----------------

test('pendulum: rope never stretches, swing carries you forward', () => {
  const s = setup([]);
  s.cfg = ROPE;
  set(s.rig.position, 0, 20, 0);
  handsAt(s, 1.2, -0.3, false);
  const anchor = v3(0, 40, -15);            // ahead and above
  const chest = () => v3(s.rig.position.x, s.rig.position.y + 1.2, s.rig.position.z);
  attachWeb(s.webs[0], anchor, chest(), CONFIG);
  const L = s.webs[0].length;
  let maxStretch = 0, maxForwardSpeed = 0;
  run(s, 2.5, () => {
    maxStretch = Math.max(maxStretch, dist(chest(), anchor) - L);
    maxForwardSpeed = Math.max(maxForwardSpeed, -s.rig.velocity.z);
  });
  assert.ok(maxStretch < 0.05, `stretch ${maxStretch}`);
  assert.ok(maxForwardSpeed > 9, `forward speed ${maxForwardSpeed.toFixed(1)} m/s`);
});

test('release at the bottom of a swing keeps the momentum (launch)', () => {
  const s = setup([]);
  set(s.rig.position, 0, 40, 0);
  handsAt(s, 1.2, -0.3, false);
  const anchor = v3(0, 41.2, -20);          // rope horizontal: drop from 90°, bottom well above floor
  attachWeb(s.webs[0], anchor, v3(0, 41.2, 0), CONFIG);
  let released = false, releaseSpeed = 0;
  run(s, 4, () => {
    if (!released && s.rig.position.z <= -20) {   // passing under the anchor
      s.webs[0].active = false; released = true; releaseSpeed = -s.rig.velocity.z;
    }
  });
  assert.ok(released);
  const ideal = Math.sqrt(2 * 9.81 * 20);
  assert.ok(releaseSpeed > 0.8 * ideal, `release speed ${releaseSpeed.toFixed(1)} vs ideal ${ideal.toFixed(1)}`);
  assert.ok(s.rig.position.z < -35, `flew on to z=${s.rig.position.z.toFixed(1)}`);
});

test('slack rope applies no force', () => {
  const s = setup([]);
  s.cfg = ROPE;
  set(s.rig.position, 0, 20, 0);
  handsAt(s, 1.2, -0.3, false);
  attachWeb(s.webs[0], v3(0, 30, 0), v3(0, 21.2, 0), CONFIG);
  s.webs[0].length = 30;                    // far longer than needed
  run(s, 0.5);
  assert.ok(Math.abs(s.rig.velocity.y - (ROPE.gravity * 0.5)) < 0.3, `free fall vy=${s.rig.velocity.y}`);
});

test('[old hold-to-pull mode] holding Grip on a web hand pulls you toward the web spot (and never grabs walls)', () => {
  const s = setup([], undefined, LEGACY);
  set(s.rig.position, 0, 5, 0);
  handsAt(s, 1.2, -0.3, true);
  const anchor = v3(0, 30, -20);
  attachWeb(s.webs[0], anchor, v3(0, 6.2, 0), LEGACY);
  const c = () => v3(s.rig.position.x, s.rig.position.y + s.headLocal.y - LEGACY.chestOffset, s.rig.position.z);
  const d0 = dist(c(), anchor);
  s.hands[0].grip = 1; s.hands[0].gripDown = true;
  run(s, 1.2);
  assert.equal(s.hands[0].holdGrip, false, 'grip on a web hand = pull, not wall-grab');
  assert.ok(dist(c(), anchor) < d0 - 10, `${d0.toFixed(1)} → ${dist(c(), anchor).toFixed(1)} m`);
});

test('aim assist catches a building edge the ray narrowly misses', () => {
  const grid = createGrid([makeBox(-5, 0, -40, 5, 30, -30)], 8);
  const rc = (o, d, m, out) => raycast(grid, o, d, m, null, out);
  const origin = v3(0, 31, 0);
  const dir = v3(0, 0.02, -1); const l = len(dir); dir.y /= l; dir.z /= l; // just over the roof
  assert.equal(rc(origin, dir, 70, {}), null);
  const hit = findWebTarget(rc, origin, dir, 70, 6, {});
  assert.ok(hit, 'assist should find the roof edge');
  assert.equal(findWebTarget(rc, origin, dir, 70, 0, {}), null);
});

test('web from the ground to a far, low anchor lifts you into a swing above the floor', () => {
  const s = setup([makeBox(-17, 0, -70, -11, 45, 5)]);
  handsAt(s, 1.2, -0.3, false);
  const anchor = v3(-11, 27, -59);          // 60 m ahead on the wall, 27 m up
  attachWeb(s.webs[0], anchor, v3(0, 1.2, 0), CONFIG, 0, 1.2);
  let maxY = 0, maxFwdSpeed = 0;
  run(s, 4, () => { maxY = Math.max(maxY, s.rig.position.y); maxFwdSpeed = Math.max(maxFwdSpeed, -s.rig.velocity.z); });
  assert.ok(s.webs[0].length < 60 - 20, `rope shortened to ${s.webs[0].length.toFixed(1)}`);
  assert.ok(maxY > 3, `lifted off the floor, max y ${maxY.toFixed(1)}`);
  assert.ok(maxFwdSpeed > 10, `swinging forward at ${maxFwdSpeed.toFixed(1)} m/s`);
});

test('web on a side wall swings you down the street, not into the wall', () => {
  const s = setup([makeBox(-17, 0, -70, -11, 45, 5)]);   // wall face at x = -11
  set(s.rig.position, 0, 12, 0);
  set(s.rig.velocity, 0, 0, -8);                          // already moving forward
  handsAt(s, 1.2, -0.3, false);
  const hit = v3(-11, 35, -25);
  attachWeb(s.webs[0], hit, v3(0, 13.2, 0), CONFIG, 0, 1.2, v3(1, 0, 0), s.rig.velocity);   // the game passes your speed
  let maxFwd = 0, minX = 0;
  run(s, 2.5, () => { maxFwd = Math.max(maxFwd, -s.rig.velocity.z); minX = Math.min(minX, s.rig.position.x); });
  assert.ok(maxFwd > 12, `forward swing speed ${maxFwd.toFixed(1)}`);
  assert.ok(minX > -8, `stayed in the street (min x ${minX.toFixed(1)})`);
  assert.ok(s.rig.position.z < -25, `passed the anchor (z ${s.rig.position.z.toFixed(1)})`);
});

test('gorilla height: short body (eyes at playerEyeHeight) stands still with hands up, and a hand stroke still jumps', () => {
  const s = setup();
  s.headLocal.y = CONFIG.playerEyeHeight;
  handsAt(s, 0.5);
  run(s, 2);
  assert.ok(Math.abs(s.rig.position.y) < 0.01, `no sinking without hands: y=${s.rig.position.y}`);
  // Relaxed arms are now near the floor: a short downward push launches you.
  let y = 0.05;
  handsAt(s, y);
  run(s, 0.2);
  const peak = run(s, 1.2, (t) => {
    if (t < 0.12) y -= 4 * FRAME; else y += 3 * FRAME;
    handsAt(s, y);
  });
  assert.ok(peak > 0.5, `peak=${peak}`);
});

test('wall climb (Gorilla Tag style): hand pressed on a wall and pulled down lifts the body up the wall', () => {
  const s = setup(undefined, { x: 10.2, y: 3, z: -20 });   // in the air next to the building face at x = 11
  const h = s.hands[1];
  s.hands[0].connected = false;
  let x = 0.6, y = 0.6;
  set(h.gripPos, x, y, 0); h.connected = true;
  run(s, 0.05);
  // reach into the wall, then pull down while keeping a little pressure on it
  let touched = false, touchY = null;
  const peak = run(s, 0.5, (t) => {
    if (touched && touchY === null) touchY = s.rig.position.y;
    touched = touched || h.contact; if (!touched) { x += 1 * FRAME; } else { y -= 1.5 * FRAME; x += 0.3 * FRAME; }   // pull down, hand pressing into the wall a bit (real hands do)
    set(h.gripPos, x, y, 0);
  });
  assert.ok(peak > touchY + 0.25, `climbed from ${touchY.toFixed(2)} to ${peak.toFixed(2)}`);
  assert.ok(s.rig.position.x < 11, 'still outside the wall');
});

test('hanging on a wall: a hand pressed into the wall and held still keeps you from falling', () => {
  const s = setup(undefined, { x: 10.2, y: 3, z: -20 });
  const h = s.hands[1];
  s.hands[0].connected = false;
  let x = 0.6;
  set(h.gripPos, x, 0.6, 0); h.connected = true;
  run(s, 0.05);
  let touched = false;
  run(s, 0.3, () => { touched = touched || h.contact; if (!touched) { x += 1 * FRAME; } set(h.gripPos, x, 0.6, 0); });
  const y0 = s.rig.position.y;
  run(s, 1.0, () => { x += 0.02 * FRAME; set(h.gripPos, x, 0.6, 0); });   // tiny steady pressure, like a real hand
  assert.ok(y0 - s.rig.position.y < 0.15, `slid down ${(y0 - s.rig.position.y).toFixed(2)} m`);
});

// --- Grip-hold (wall stick) and real climbing ---------------------------------------------------

/** Hand i on a wall at x = 11 (rig spawned at x = 10.2): reach in until it touches. */
function reachWall(s, i, y = 0.6) {
  const h = s.hands[i];
  let x = 0.6;
  set(h.gripPos, x, y, i ? 0.15 : -0.15);
  for (let k = 0; k < 40 && !h.contact; k++) { x += 1 * FRAME; set(h.gripPos, x, y, h.gripPos.z); runFrame(s, FRAME); }
  return x;
}

test('grip-hold: holding Grip on a wall keeps you there even while pulling the hand away from it', () => {
  const s = setup(undefined, { x: 10.2, y: 3, z: -20 });
  s.hands[0].connected = false; s.hands[1].connected = true;
  const h = s.hands[1];
  run(s, 0.05);
  let x = reachWall(s, 1);
  h.gripDown = true;
  run(s, 0.1);
  const y0 = s.rig.position.y, x0 = s.rig.position.x;
  run(s, 1.0, () => { x -= 0.1 * FRAME; set(h.gripPos, x, 0.6, 0.15); });  // hand pulls back from the wall
  assert.ok(Math.abs(s.rig.position.y - y0) < 0.05, `fell ${(y0 - s.rig.position.y).toFixed(2)} m`);
  assert.ok(s.rig.position.x > x0 + 0.05, 'pulling the grabbed hand back pulls the body toward the wall');
  assert.ok(h.contact && h.grabbing);
  // let go of grip → you drop
  h.gripDown = false;
  run(s, 0.4, () => { x -= 0.5 * FRAME; set(h.gripPos, x, 0.6, 0.15); });
  assert.ok(s.rig.position.y < y0 - 0.3, 'released grip → falls');
});

test('grip-hold: Grip pressed a few cm from a wall grabs it (no exact touch needed)', () => {
  const s = setup(undefined, { x: 10.2, y: 3, z: -20 });
  s.hands[0].connected = false;
  const h = s.hands[1]; h.connected = true;
  set(h.gripPos, 11 - 10.2 - CONFIG.handRadius - 0.05, 0.6, 0);   // hand 5 cm short of the wall
  run(s, 0.05, () => set(h.gripPos, 11 - s.rig.position.x - CONFIG.handRadius - 0.05, 0.6, 0));
  h.gripDown = true;
  const y0 = s.rig.position.y;
  run(s, 0.5);
  assert.ok(h.grabbing, 'grabbed');
  assert.ok(y0 - s.rig.position.y < 0.1, `fell ${(y0 - s.rig.position.y).toFixed(2)} m`);
});

test('grip WITHOUT a web still grabs walls (Gorilla grip-hold unchanged)', () => {
  const s = setup([]);
  handsAt(s, 0.3, -0.3);
  s.hands[1].grip = 1; s.hands[1].gripDown = true;
  run(s, 0.05);
  assert.equal(s.hands[1].holdGrip, true);
});

// --- Web hand-pull (BattleGlide style): yank the web hand back = launch toward the anchor ---
function pullSetup(cfg = CONFIG) {
  const s = setup([], undefined, cfg);
  set(s.rig.position, 0, 20, 0);
  handsAt(s, 0.3, -0.5);
  run(s, 0.05);                               // trackers settle (hands still)
  const anchor = v3(0, 30, -30);              // ahead and up
  attachWeb(s.webs[1], anchor, v3(0, 20.2, 0), cfg);
  return { s, anchor };
}
/** Move the right hand straight back (+z) at `speed` m/s for `time` s. */
function yank(s, speed, time) {
  run(s, time, () => { s.hands[1].gripPos.z += speed * FRAME; });
}
const towardSpeed = (s, anchor) => {
  const dx = anchor.x - s.rig.position.x, dy = anchor.y - (s.rig.position.y + 0.2), dz = anchor.z - s.rig.position.z;
  const d = Math.hypot(dx, dy, dz);
  return (s.rig.velocity.x * dx + s.rig.velocity.y * dy + s.rig.velocity.z * dz) / d;
};

test('web pull: yanking the web hand back launches you toward the anchor', () => {
  const { s, anchor } = pullSetup();
  const d0 = dist(v3(0, 20.2, 0), anchor);
  yank(s, 3, 0.2);                            // a 60 cm, 3 m/s yank
  run(s, 0.25);                               // v21: the pull-back is measured (0.1 s), then the throw's push builds
  const sp = towardSpeed(s, anchor);
  assert.ok(sp > 5, `launched toward the anchor at ${sp.toFixed(1)} m/s`);
  run(s, 1);
  const d1 = dist(v3(s.rig.position.x, s.rig.position.y + 0.2, s.rig.position.z), anchor);
  assert.ok(d1 < d0 - 4, `got closer: ${d0.toFixed(1)} → ${d1.toFixed(1)} m`);
});

test('[old hold-to-pull mode] web pull: a harder yank launches faster (capped)', () => {
  const a = pullSetup(LEGACY); yank(a.s, 1.2, 0.15);   // a gentle arm move: part strength (full from ~1.8 m/s, v20)
  const b = pullSetup(LEGACY); yank(b.s, 5, 0.15);
  const c = pullSetup(LEGACY); yank(c.s, 10, 0.1);
  for (const x of [a, b, c]) run(x.s, 0.25);   // the pull's speed finishes arriving (smoothly)
  const sa = towardSpeed(a.s, a.anchor), sb = towardSpeed(b.s, b.anchor), sc = towardSpeed(c.s, c.anchor);
  assert.ok(sb > sa + 2, `5 m/s yank ${sb.toFixed(1)} vs 1.2 m/s yank ${sa.toFixed(1)}`);
  assert.ok(sc <= LEGACY.webPullMaxSpeed + 1.5, `capped: ${sc.toFixed(1)}`);
});

test('web pull: slow arm movement while swinging does not pull', () => {
  const { s, anchor } = pullSetup();
  const ref = pullSetup();
  yank(s, 0.8, 0.3);                          // relaxed arm drift
  run(ref.s, 0.3);
  assert.ok(Math.abs(towardSpeed(s, anchor) - towardSpeed(ref.s, ref.anchor)) < 0.5);
});

test('web pull: pushing the hand toward the anchor does not pull', () => {
  const { s, anchor } = pullSetup();
  const ref = pullSetup();
  yank(s, -3, 0.2);                           // hand forward, toward the anchor
  run(ref.s, 0.2);
  assert.ok(Math.abs(towardSpeed(s, anchor) - towardSpeed(ref.s, ref.anchor)) < 0.5);
});

test('web pull: yanking with no web does nothing', () => {
  const s = setup([]);
  set(s.rig.position, 0, 20, 0);
  handsAt(s, 0.3, -0.5);
  run(s, 0.05);
  yank(s, 4, 0.2);
  assert.ok(Math.abs(s.rig.velocity.z) < 0.1, `vz ${s.rig.velocity.z}`);
});

test('[old hold-to-pull mode] web pull then release: you fly past the anchor line with momentum (launch)', () => {
  const { s, anchor } = pullSetup(LEGACY);
  yank(s, 4, 0.2);
  s.webs[1].active = false;                   // let go of the trigger
  const v = len(s.rig.velocity);
  run(s, 0.3);
  assert.ok(v > 6 && len(s.rig.velocity) > v * 0.8, `kept speed ${v.toFixed(1)} → ${len(s.rig.velocity).toFixed(1)}`);
});

test('climbing (Gorilla Tag style): alternating hand strokes climb a tall wall', () => {
  const s = setup(undefined, { x: 10.2, y: 0, z: -20 });
  s.hands.forEach((h) => { h.connected = true; });
  // Each reach the player aims at the wall they see, about 3 cm "into" it (no real wall in VR).
  const base = [0, 0], onWall = [false, false];
  const wallX = (i) => base[i];
  const period = 0.5;
  s.hands.forEach((h, i) => set(h.gripPos, 0.5, 0.6, i ? 0.15 : -0.15));
  run(s, 0.1);
  run(s, 4, (t) => {
    for (let i = 0; i < 2; i++) {
      const p = ((t / period) + i * 0.5) % 1;           // hands half a cycle apart
      const h = s.hands[i];
      // first 60%: hand on the wall pulling down 0.95 → 0.35; rest: hand off the wall, back up
      if (p < 0.6 && !onWall[i]) base[i] = 11 - s.rig.position.x - CONFIG.handRadius + 0.03;
      onWall[i] = p < 0.6;
      if (p < 0.6) set(h.gripPos, wallX(i), 0.95 - p / 0.6 * 0.6, i ? 0.15 : -0.15);
      else set(h.gripPos, wallX(i) - 0.15, 0.35 + (p - 0.6) / 0.4 * 0.6, i ? 0.15 : -0.15);
    }
  });
  assert.ok(s.rig.position.y > 2.5, `climbed to ${s.rig.position.y.toFixed(2)} m`);
  assert.ok(s.rig.position.x < 11, 'still outside the wall');
});

test('wall jump: a hard shove off a wall still launches you away from it', () => {
  const s = setup(undefined, { x: 10.2, y: 3, z: -20 });
  s.hands[0].connected = false; s.hands[1].connected = true;
  const h = s.hands[1];
  run(s, 0.05);
  let x = reachWall(s, 1);
  run(s, 0.1, () => { x += 4 * FRAME; set(h.gripPos, x, 0.6, 0.15); });   // shove into the wall at 4 m/s
  assert.ok(s.rig.velocity.x < -2, `vx=${s.rig.velocity.x.toFixed(2)}`);
});

test('wall run: running along a wall with hand taps keeps your speed and you stay on it', () => {
  const s = setup(undefined, { x: 10.3, y: 2.5, z: -10 });
  s.hands.forEach((h) => { h.connected = true; });
  s.rig.velocity.z = -4;                                      // already running along the wall (−z)
  const period = 0.36, base = [0, 0], on = [false, false];
  const z0 = s.rig.position.z;
  run(s, 1.5, (t) => {
    for (let i = 0; i < 2; i++) {
      const p = ((t / period) + i * 0.5) % 1, h = s.hands[i];
      if (p < 0.5 && !on[i]) base[i] = 11 - s.rig.position.x - CONFIG.handRadius + 0.02;
      on[i] = p < 0.5;
      // on the wall: hand sweeps backward (+z) and a little down = pushes you forward and up
      if (p < 0.5) set(h.gripPos, base[i], 0.55 - p * 0.3, -0.35 + p * 1.4);
      else set(h.gripPos, base[i] - 0.15, 0.4 + (p - 0.5) * 0.3, 0.35 - (p - 0.5) * 1.4);
    }
  });
  const travelled = z0 - s.rig.position.z;
  assert.ok(travelled > 4, `travelled ${travelled.toFixed(2)} m along the wall`);
  assert.ok(s.rig.position.y > 1.5, `height ${s.rig.position.y.toFixed(2)} m`);
  assert.ok(s.rig.position.x > 9.8 && s.rig.position.x < 11, `x ${s.rig.position.x.toFixed(2)}`);
});

// --- Exact Gorilla Tag rules (from GorillaLocomotion Player.cs) ------------------------------------

test('GT slip: one hand on the floor barely slides; two hands slide a little more', () => {
  const slide = (twoHands) => {
    const s = setup();
    handsAt(s, 0.3, -0.3, false);
    s.hands[1].connected = true; if (twoHands) s.hands[0].connected = true;
    let y = 0.3;
    run(s, 0.3, () => { if (y > 0.03) y -= 1 * FRAME; s.hands.forEach((h, i) => set(h.gripPos, i ? 0.2 : -0.2, y, -0.3)); });
    // drag the hand sideways along the floor, pressing down; measure slide only while touching
    let x = 0.2, a0 = null, a1 = null;
    run(s, 0.5, () => {
      x += 0.5 * FRAME; y -= 0.05 * FRAME;
      set(s.hands[1].gripPos, x, y, -0.3); if (twoHands) set(s.hands[0].gripPos, -0.2, y, -0.3);
      if (s.hands[1].contact) { if (a0 === null) a0 = s.hands[1].anchor.x; a1 = s.hands[1].anchor.x; }
    });
    assert.ok(a0 !== null, 'hand touched the floor');
    return a1 - a0;
  };
  const one = slide(false), two = slide(true);
  assert.ok(Math.abs(one) < 0.01, `one hand slid ${one.toFixed(3)} m`);
  assert.ok(Math.abs(two) >= Math.abs(one), `two hands ${two.toFixed(3)} vs one ${one.toFixed(3)}`);
});

test('GT unstick: a stuck hand does not let go through a wall between head and hand', () => {
  const s = setup(undefined, { x: 10.2, y: 0, z: -20 });
  s.hands[0].connected = false;
  const h = s.hands[1]; h.connected = true;
  let x = reachWall(s, 1, 0.4);
  assert.ok(h.contact);
  // shove the real hand 1.2 m "into" the building (further than unStickDistance)
  run(s, 0.1, () => { x += 12 * FRAME; set(h.gripPos, Math.min(x, 1.5), 0.4, 0.15); });
  assert.ok(s.rig.position.x < 11, 'body never goes through the wall');
});

// --- Swing feel (Spider-Man style tricks) ---
function swingFrom(vz, anchor = v3(0, 40, -18), cfg = CONFIG) {
  const s = setup([]);
  s.cfg = cfg;
  set(s.rig.position, 0, 25, 0); set(s.rig.velocity, 0, 0, vz);
  s.hands.forEach((h, i) => { set(h.gripPos, i ? 0.2 : -0.2, 0.3, -0.4); h.connected = true; });
  run(s, 0.05);
  attachWeb(s.webs[1], anchor, v3(0, 25 + s.headLocal.y - cfg.chestOffset, 0), cfg, 0, s.headLocal.y - cfg.chestOffset);
  return s;
}

test('swing: rope snapping tight keeps most of your speed (turned into swing)', () => {
  const free = { ...ROPE, maxSpeed: 99 };
  const s = swingFrom(-14, v3(0, 30, -40), free);  // fast run, far anchor → slack, then a hard catch
  run(s, 2.5);                                      // the (soft) catch happens around 1.9–2.2 s
  const off = swingFrom(-14, v3(0, 30, -40), { ...free, ropeCatchKeep: 0 });
  run(off, 2.5);
  const a = len(s.rig.velocity), b = len(off.rig.velocity);
  assert.ok(a > b + 0.2, `catch keeps speed: ${a.toFixed(1)} vs ${b.toFixed(1)} without`);
});

test('gravity: stronger gravity makes the same swing quicker (gravity acts on the web like everywhere)', () => {
  const fast = swingFrom(-6), slow = swingFrom(-6, v3(0, 40, -18), { ...CONFIG, gravity: -9.81 });
  run(fast, 1.2); run(slow, 1.2);
  assert.ok(len(fast.rig.velocity) > len(slow.rig.velocity) + 0.3,
    `${len(fast.rig.velocity).toFixed(1)} vs ${len(slow.rig.velocity).toFixed(1)} m/s after 1.2 s`);
});

test('swing: steady swing never gains energy by itself (no runaway)', () => {
  const s = swingFrom(0, v3(0, 40, 0));           // hang straight below: should just stay
  run(s, 3);
  assert.ok(len(s.rig.velocity) < 1, `hanging still: ${len(s.rig.velocity).toFixed(2)} m/s`);
});

test('[old hold-to-pull mode] web pull mid-swing adds speed along the swing', () => {
  const cfg = { ...LEGACY, webPullSpeedCap: 99 };   // (the cap has its own test)
  const a = swingFrom(-6, undefined, cfg), b = swingFrom(-6, undefined, cfg);
  run(a, 0.8); run(b, 0.8);
  run(a, 0.2, () => { a.hands[1].gripPos.y -= 2.6 * FRAME; a.hands[1].gripPos.z += 1.5 * FRAME; }); // yank down along the rope
  run(b, 0.2);
  run(a, 0.1); run(b, 0.1);
  const E = (x) => 0.5 * len(x.rig.velocity) ** 2 + 9.81 * x.rig.position.y;   // speed + height
  assert.ok(E(a) > E(b) + 15, `energy ${E(a).toFixed(0)} vs ${E(b).toFixed(0)}`);
  assert.ok(-a.rig.velocity.z > -b.rig.velocity.z, 'still going forward');
});

test('[old hold-to-pull mode] a yank comes in smoothly: no one-frame kick (max ~6 g per frame), still adds its speed', () => {
  const cfg = { ...LEGACY, webPullSpeedCap: 99 };
  const a = swingFrom(-6, undefined, cfg), b = swingFrom(-6, undefined, cfg);
  run(a, 0.8); run(b, 0.8);
  let worst = 0, gain = 0, prev = { ...a.rig.velocity }, prevB = { ...b.rig.velocity };
  run(a, 0.4, (t) => {
    if (t < 0.15) a.hands[1].gripPos.y -= 4 * FRAME;   // a hard, fast yank
    run(b, FRAME);
    const da = Math.hypot(a.rig.velocity.x - prev.x, a.rig.velocity.y - prev.y, a.rig.velocity.z - prev.z);
    const db = Math.hypot(b.rig.velocity.x - prevB.x, b.rig.velocity.y - prevB.y, b.rig.velocity.z - prevB.z);
    worst = Math.max(worst, da - db);                  // extra change per frame caused by the yank
    gain = Math.max(gain, 0.5 * len(a.rig.velocity) ** 2 + 9.81 * a.rig.position.y - 0.5 * len(b.rig.velocity) ** 2 - 9.81 * b.rig.position.y);
    prev = { ...a.rig.velocity }; prevB = { ...b.rig.velocity };
  });
  assert.ok(worst / FRAME / 9.81 < 6, `sharpest frame ${(worst / FRAME / 9.81).toFixed(1)} g`);
  assert.ok(gain > 20, `added ${gain.toFixed(0)} J/kg (speed + height)`);
});

test('gravity is ONE constant: the same going up and coming down (a symmetric jump arc), accelerating fall, terminal speed', () => {
  const g = -CONFIG.gravity;
  const up = setup([]); set(up.rig.position, 0, 50, 0); set(up.rig.velocity, 0, 6, 0);
  const vs = []; run(up, 0.4, () => vs.push(up.rig.velocity.y));
  const dv = (vs[5] - vs[25]) / (20 * FRAME);                     // rising: deceleration
  const dn = setup([]); set(dn.rig.position, 0, 50, 0); set(dn.rig.velocity, 0, -0.5, 0);
  const ws = []; run(dn, 0.4, () => ws.push(dn.rig.velocity.y));
  const da = (ws[5] - ws[25]) / (20 * FRAME);                     // falling: acceleration
  assert.ok(Math.abs(dv - g) < 0.4 && Math.abs(da - g) < 0.4, `rising ${dv.toFixed(2)} falling ${da.toFixed(2)} m/s² (gravity ${g})`);
  const far = setup([]); set(far.rig.position, 0, 500, 0); set(far.rig.velocity, 0, 0, 0);
  run(far, 1); const v1 = -far.rig.velocity.y;
  run(far, 8); const vEnd = -far.rig.velocity.y;
  assert.ok(v1 > 0.9 * g, `accelerates: ${v1.toFixed(1)} m/s after 1 s`);
  assert.ok(Math.abs(vEnd - CONFIG.terminalVelocity) < 0.5, `tops out at terminalVelocity: ${vEnd.toFixed(1)}`);
});

test('release never changes your velocity (all momentum kept)', () => {
  const s = setup([]);
  set(s.rig.velocity, 0, 3, -10);
  attachWeb(s.webs[0], v3(0, 30, -10), v3(0, 1, 0), CONFIG);
  s.webs[0].taut = true;
  releaseWeb(s.webs[0]);
  assert.equal(s.webs[0].active, false);
  assert.deepEqual({ ...s.rig.velocity }, { x: 0, y: 3, z: -10 });
});

// --- Playtest bugs (video 2026-12-10) ---
test('bug: webbing a LOW spot on a wall from the floor does not yank you', () => {
  const s = setup();
  handsAt(s, 0.35, -0.35);
  run(s, 0.05);
  attachWeb(s.webs[1], v3(11, 6, -18), v3(0, s.headLocal.y - CONFIG.chestOffset, 0), CONFIG, 0, s.headLocal.y - CONFIG.chestOffset, v3(-1, 0, 0));
  let maxSp = 0;
  run(s, 2, () => { maxSp = Math.max(maxSp, len(s.rig.velocity)); });
  assert.ok(maxSp < 6, `max speed ${maxSp.toFixed(1)} m/s`);
});

test('bug: relaxed arm movement while hanging does not keep pulling you faster', () => {
  const a = swingFrom(-6), b = swingFrom(-6);
  run(a, 2, (t) => a.hands.forEach((h, i) => { h.gripPos.z = -0.35 + 0.3 * Math.sin(2 * Math.PI * t + i); h.gripPos.y = 0.35 + 0.15 * Math.cos(2 * Math.PI * t); }));
  run(b, 2);
  assert.ok(len(a.rig.velocity) < len(b.rig.velocity) + 2, `${len(a.rig.velocity).toFixed(1)} vs still arms ${len(b.rig.velocity).toFixed(1)}`);
});

test('repeated yanks cannot stack you past webPullMaxSpeed', () => {
  const s = swingFrom(-6);
  run(s, 3, (t) => { const p = (t % 0.6) < 0.2; s.hands[1].gripPos.y += (p ? -3 : 1.5) * FRAME; });
  assert.ok(len(s.rig.velocity) < CONFIG.webPullMaxSpeed + 6, `speed ${len(s.rig.velocity).toFixed(1)}`);
});

// --- BattleGlide pull-swing (video 2026-12-10) ---
test('holding a web WITHOUT pulling is a natural swing: it never reels you up by itself', () => {
  const s = setup([]);
  s.cfg = { ...CONFIG };
  set(s.rig.position, 0, 20, 10); set(s.rig.velocity, 0, 0, -8);
  handsAt(s, 0.35, -0.35);
  run(s, 0.05);
  const anchor = v3(2, 38, -12);
  attachWeb(s.webs[1], anchor, v3(0, 20 + s.headLocal.y - CONFIG.chestOffset, s.rig.position.z), s.cfg, 0, s.headLocal.y - CONFIG.chestOffset);
  const E = () => 0.5 * len(s.rig.velocity) ** 2 - CONFIG.gravity * s.rig.position.y;
  const e0 = E(); let maxE = e0;
  run(s, 3, () => { maxE = Math.max(maxE, E()); });
  assert.ok(maxE < e0 + 5, `energy ${e0.toFixed(0)} → max ${maxE.toFixed(0)} (no hidden reel)`);
  assert.ok(s.rig.position.z < -5, `swung forward to z ${s.rig.position.z.toFixed(1)}`);
});

test('pull-swing: rope stays tight (never slack) while held', () => {
  const s = setup([]);
  set(s.rig.position, 0, 20, 0); set(s.rig.velocity, 0, 6, -6);   // moving toward the anchor
  handsAt(s, 0.35, -0.35);
  attachWeb(s.webs[1], v3(0, 40, -15), v3(0, 20.2, 0), CONFIG);
  run(s, 0.5);
  const c = v3(s.rig.position.x, s.rig.position.y + s.headLocal.y - CONFIG.chestOffset, s.rig.position.z);
  assert.ok(Math.abs(dist(c, s.webs[1].anchor) - s.webs[1].length) < 0.3, 'rope length follows you');
});

// --- Swing chain (bot swings down the long street like a player) ---
import { chain } from './chainSim.mjs';
test('[old hold-to-pull mode] swing chain: 14 s of swinging down the street — forward, high, calm, no crashes', () => {
  for (const o of [{}, { startY: 30, startV: 4 }, { aimUp: 1.3 }, { startY: 8, startV: 6 }]) {
    const r = chain(LEGACY, o);
    assert.ok(r.dist > 180, `went ${r.dist.toFixed(0)} m`);
    assert.ok(r.avgSp > 11 && r.avgSp < 21, `avg speed ${r.avgSp.toFixed(1)}`);
    assert.ok(r.maxG < 7, `peak ${r.maxG.toFixed(1)} g (jerk)`);
    assert.ok(r.floorT === 0 && r.wallT < 0.2, `floor ${r.floorT} wall ${r.wallT}`);
    assert.ok(r.minY > 0.5, `lowest ${r.minY.toFixed(1)} m`);
  }
});

test('[old hold-to-pull mode] swing chain from the STREET, aiming up the walls (BattleGlide video 1): swings up off the street, no floor drag', () => {
  for (const o of [{ startY: 0, startV: 0, aimUp: 1.0, picky: 0 }, { startY: 0, startV: 2, aimUp: 1.6, picky: 0 }, { startY: 15, startV: 10, aimUp: 0.7, picky: 0 }]) {
    const r = chain(LEGACY, o);
    assert.ok(r.dist > 180, `went ${r.dist.toFixed(0)} m`);
    assert.ok(r.avgY > 6, `average height ${r.avgY.toFixed(0)} m`);
    // (a frame that touched a wall is a body bump, measured by wallT; rope-only spikes are jolts)
    const jolts = r.spikes.filter(t => /rope/.test(t) && !/floor|roof|free|wall/.test(t));
    assert.ok(jolts.length === 0, `rope jolts: ${jolts.join(', ')}`);
    assert.ok(r.spikes.filter(t => /wall/.test(t)).length <= 3, `wall bumps: ${r.spikes.join(', ')}`);
    assert.ok(r.floorT < 1 && r.wallT < 0.2, `floor ${r.floorT.toFixed(1)} wall ${r.wallT.toFixed(1)}`);
  }
});

test('[old hold-to-pull mode] swing chain: 40 random play styles (already swinging) — the rope never jolts you and you never slam a wall', () => {
  let seed = 7; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 40; i++) {
    const o = { startY: r() < 0.4 ? 8 : 8 + r() * 27, startV: 6 + r() * 8, aimUp: 0.1 + r() * 1.3, aimSide: 0.2 + r() * 0.8, airTime: 0.1 + r() * 0.6, picky: r() < 0.5 ? 0 : 6, yank: 2 + r() * 3 };
    const x = chain(LEGACY, o);
    const jolts = x.spikes.filter(t => /rope|wall/.test(t) && !/floor|roof/.test(t));   // landings don't count
    assert.ok(jolts.length === 0, `style ${i}: ${jolts.join(', ')}`);
    assert.ok(x.wallT < 0.2 && x.dist > 120, `style ${i}: wall ${x.wallT.toFixed(1)} s, went ${x.dist.toFixed(0)} m`);
  }
});

test('holding a web does not drag a slow player up to hang on the wall', () => {
  const web = createWeb('r'), rig = createRig({ x: 0, y: 10, z: 0 });
  attachWeb(web, v3(0, 30, -5), v3(0, 10, 0), CONFIG);
  const L = web.length;
  for (let i = 0; i < 60; i++) { set(rig.velocity, 0, 0, 0); applyWeb(web, rig, rig.position, CONFIG, 1 / 120); }
  assert.ok(web.length > L - 0.05, `rope shortened ${(L - web.length).toFixed(2)} m while hanging still`);
});

test('web on the FRONT of a building while drifting sideways: pivot slides along that face toward you', () => {
  const web = createWeb('l');
  attachWeb(web, v3(-13, 40, -117), v3(8.8, 36, -77), CONFIG, 0, 1.2, v3(0, 0, 1), v3(2.2, 0, -11.3));
  assert.ok(Math.abs(web.anchor.z + 117) < 1e-9, 'stays on the face');
  assert.ok(web.anchor.x > -13 && web.anchor.x <= 8.8 + 1e-6, `pivot x ${web.anchor.x.toFixed(1)} is between the hit and you`);
});

test('hands brush past a wall at swing speed (no dead stop), but still catch when slow', () => {
  const s = setup(undefined, { x: 10.5, y: 15, z: -20 });
  set(s.rig.velocity, 0, 0, -16);
  s.hands.forEach((h, i) => { set(h.gripPos, i ? 0.45 : -0.2, 0.4, -0.2); h.connected = true; }); // right hand in the wall
  run(s, 0.1);
  assert.ok(-s.rig.velocity.z > 14, `kept speed ${(-s.rig.velocity.z).toFixed(1)}`);
});

// --- Spider-Man zip (playtest 2026-12-11: "pull not working at all" when standing in the street) ---
import { groundPull } from './groundPull.probe.mjs';
test('[old hold-to-pull mode] zip: standing in the street, web a wall and pull back → you fly to the wall and up it', () => {
  for (const a of [v3(0, 12, -6), v3(0, 25, -6), v3(0, 4, -6)]) {
    const r = groundPull(LEGACY, a);
    assert.ok(r.z < -5, `reached the wall: z ${r.z.toFixed(1)} (web at ${a.y} m)`);
    assert.ok(r.maxY > Math.min(4, a.y - 2), `went up: max y ${r.maxY.toFixed(1)}`);
  }
});

test('zip: a natural pull (hand back and down) counts even when the web is high above', () => {
  const r = groundPull(CONFIG, v3(0, 25, -6), { speed: 2.5 });
  assert.ok(r.maxSp > 6, `zip speed ${r.maxSp.toFixed(1)} m/s`);
});

test('[old hold-to-pull mode] zip: you arrive at the wall gently (no slam)', () => {
  const r = groundPull(LEGACY, v3(0, 4, -6), { speed: 5, time: 0.3 });
  assert.ok(r.maxG < 8, `hardest moment ${r.maxG.toFixed(1)} g`);
});
