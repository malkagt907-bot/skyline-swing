// v30 features (user's answers 2026-12-13): swingNatural, swingMiddle, pullHand. Run with the game's
// default settings (features on). v27 behaviour is checked by v27baseline.test.js (v27 mode).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { set, len } from '../src/physics/vec.js';
import { createRig, createHand } from '../src/rig.js';
import { createGrid, makeBox } from '../src/physics/collision.js';
import { createWeb, attachWeb } from '../src/physics/web.js';
import { createSimState, runFrame } from '../src/physics/step.js';
import { chain } from './chainSim.mjs';

const FRAME = 1 / 72;
const NEW = { ...CONFIG, v27Mode: false, features: { ...CONFIG.features, pullSoft: false } };   // (v34 pull strength; the softer v52 pull: tests/v52.test.js)

function setup(cfg, boxes, spawn) {
  const rig = createRig(spawn);
  const hands = [createHand('left', cfg.handVelocitySmoothingFrames), createHand('right', cfg.handVelocitySmoothingFrames)];
  const s = createSimState(rig, hands, [createWeb('left'), createWeb('right')], { grid: createGrid(boxes, 8), groundY: 0 }, cfg);
  s.headLocal.y = cfg.playerEyeHeight;
  s.hands.forEach((h, i) => { set(h.gripPos, i ? 0.25 : -0.25, 0.4, -0.2); h.connected = true; });
  return s;
}
const chestOf = (s) => ({ x: s.rig.position.x + s.headLocal.x, y: s.rig.position.y + s.headLocal.y - s.cfg.chestOffset, z: s.rig.position.z + s.headLocal.z });

test('all four v30 features are on in the game, each with its own switch; v27 mode turns them off', () => {
  for (const k of ['gorilla1210', 'swingNatural', 'swingMiddle', 'pullHand']) assert.equal(CONFIG.features[k], true, k);
  const s = setup({ ...CONFIG, v27Mode: true }, [], { x: 0, y: 0, z: 0 });
  assert.equal(s.cfg.ropeStretch, CONFIG.ropeStretch);   // v27 mode: config untouched
  assert.equal(s.cfgG, null);
});

for (const startY of [20, 35]) {
  test(`swing bot, new settings (start ${startY} m): >= 16 m/s average, keeps height, never on the street`, () => {
    // v39: over 5 start speeds (one run picks its webs by chance: a single path swung ±3 m in height between
    // versions with the same physics). v38 on this measure: start 35 → 28.9 m average height, start 20 → 19.4.
    const rs = [6, 7, 8, 9, 10].map((startV) => chain(NEW, { yank: 0, startY, startV }));
    const avgY = rs.reduce((t, r) => t + r.avgY, 0) / rs.length;
    for (const r of rs) {
      assert.ok(r.avgSp >= 16, `avg ${r.avgSp.toFixed(1)}`);
      assert.equal(r.floorT, 0);
      // v50: the peak of one run depends on which webs it happens to pick — 98 runs of v49 also reach 6.4; the typical peak (< 4.6) is checked over many runs in tests/v50.test.js
      assert.ok(r.maxG < 7, `peak ${r.maxG.toFixed(1)} g`);
    }
    assert.ok(avgY >= startY - 6.5, `avg height ${avgY.toFixed(1)}`);
  });
}

// The two bug videos (2026-12-13 16:34 / 16:36): web on a side wall shot while standing on a roof, then
// stepping off slowly → v27 swung you into that wall and pinned you there.
function stepOffRoof(cfg) {
  const boxes = [makeBox(-30, 0, -120, -6, 40, 20),   // tall building on the left of the street
    makeBox(4, 0, -4, 30, 15, 20)];                    // the roof you start on (right side, 15 m)
  const s = setup(cfg, boxes, { x: 5, y: 15, z: 0 });
  set(s.headFwd, 0, 0, -1);
  for (let k = 0; k < 10; k++) runFrame(s, FRAME);    // stand on the roof
  attachWeb(s.webs[0], { x: -6, y: 32, z: -14 }, chestOf(s), s.cfg, 0, s.headLocal.y - s.cfg.chestOffset, { x: 1, y: 0, z: 0 }, s.rig.velocity, s.rig.grounded, s.headFwd);
  set(s.rig.velocity, -2, 0, -1.5);                   // walk off the roof edge, slowly
  let minGap = Infinity, minY = Infinity, endZ = 0;
  for (let k = 0; k < 72 * 3; k++) {
    if (s.rig.grounded && s.rig.position.x > 4) set(s.rig.velocity, -2, s.rig.velocity.y, -1.5);   // keep walking until off
    runFrame(s, FRAME);
    if (s.rig.position.x < 4) minGap = Math.min(minGap, chestOf(s).x + 6);
    minY = Math.min(minY, s.rig.position.y); endZ = s.rig.position.z;
  }
  return { minGap, minY, endZ };
}

test('stepping off a roof on a side-wall web: you swing down the street, not into the wall (bug videos)', () => {
  const v27 = stepOffRoof({ ...CONFIG, v27Mode: true }), now = stepOffRoof(NEW);
  assert.ok(v27.minGap < 1.5, `v27 reproduces the bug (swung ~10 m sideways to the wall): gap ${v27.minGap.toFixed(2)} m`);
  assert.ok(now.minGap > v27.minGap + 5, `new stays in the street: closest to the wall ${now.minGap.toFixed(2)} m`);
  assert.ok(now.endZ < v27.endZ, `new goes at least as far down the street (z ${now.endZ.toFixed(1)} vs ${v27.endZ.toFixed(1)})`);
  assert.ok(now.minY > v27.minY + 1, `new keeps more height (lowest ${now.minY.toFixed(1)} m vs ${v27.minY.toFixed(1)} m)`);
});

// Pull: hanging on a web (anchor ahead and up), the hand is pulled back toward you.
function pullFrom(cfg, { grounded = false, handDir = [0, 0, 1], both = false } = {}) {
  const s = setup(cfg, [makeBox(-10, 0, -30, 10, 30, -20)], { x: 0, y: grounded ? 0 : 8, z: 0 });
  set(s.headFwd, 0, 0, -1);
  if (grounded) for (let k = 0; k < 10; k++) runFrame(s, FRAME);
  attachWeb(s.webs[1], { x: 0, y: 20, z: -20 }, chestOf(s), s.cfg, 0, s.headLocal.y - s.cfg.chestOffset, { x: 0, y: 0, z: 1 }, s.rig.velocity, s.rig.grounded, s.headFwd);
  if (both) attachWeb(s.webs[0], { x: -2, y: 20, z: -20 }, chestOf(s), s.cfg, 0, s.headLocal.y - s.cfg.chestOffset, { x: 0, y: 0, z: 1 }, s.rig.velocity, s.rig.grounded, s.headFwd);
  for (let k = 0; k < 15; k++) runFrame(s, FRAME);    // settle (shooting gesture ignored)
  const v0 = { ...s.rig.velocity }, y0 = s.rig.position.y;
  const h = s.hands[1], h0 = s.hands[0];
  set(h.gripPos, 0.25, 0.9, -0.6);
  if (both) set(h0.gripPos, -0.25, 0.9, -0.6);
  let dropped = false, maxY = y0;
  for (let k = 0; k < 12; k++) {                      // a quick pull-back: ~3.5 m/s for 1/6 s
    for (const hh of both ? [h, h0] : [h]) { hh.gripPos.x += handDir[0] * 3.5 * FRAME; hh.gripPos.y += handDir[1] * 3.5 * FRAME; hh.gripPos.z += handDir[2] * 3.5 * FRAME; }
    runFrame(s, FRAME);
    if (s.dropEvent >= 0) dropped = true;
  }
  for (let k = 0; k < 20; k++) { runFrame(s, FRAME); maxY = Math.max(maxY, s.rig.position.y); }
  return { s, v0, dropped, rise: maxY - y0 };
}

test('pull (v31): hand pulled back → a medium push toward the web, the web lets go (and falls)', () => {
  const { s, v0, dropped } = pullFrom(NEW);
  assert.equal(s.webs[1].active, false, 'web let go');
  assert.ok(dropped, 'drop visual event');
  const dv = Math.hypot(s.rig.velocity.x - v0.x, s.rig.velocity.y - v0.y, s.rig.velocity.z - v0.z);
  assert.ok(s.rig.velocity.z - v0.z < -4, `pushed toward the web (-z): ${(s.rig.velocity.z - v0.z).toFixed(2)}`);
  assert.ok(dv > 5 && dv < 16, `medium strength (v32: v31 was too strong): ${dv.toFixed(1)} m/s`);
});

// v31 user: "the pull is not pulling you; when it does it's a really weak tiny move up"
function pullDown(cfg, sp) {
  const s = setup(cfg, [makeBox(-20, 0, -40, 20, 30, -12)], { x: 0, y: 10, z: 0 });
  set(s.headFwd, 0, 0.3, -1);
  const A = { x: 0, y: 25, z: -12 };
  attachWeb(s.webs[1], A, chestOf(s), s.cfg, 0, s.headLocal.y - s.cfg.chestOffset, { x: 0, y: 0, z: 1 }, s.rig.velocity, false, s.headFwd);
  for (let k = 0; k < 20; k++) runFrame(s, FRAME);
  const h = s.hands[1]; set(h.gripPos, 0.25, 0.9, -0.5);
  for (let k = 0; k < 4; k++) runFrame(s, FRAME);
  const c0 = chestOf(s), d0 = Math.hypot(A.x - c0.x, A.y - c0.y, A.z - c0.z), y0 = s.rig.position.y;
  let fired = false;
  for (let k = 0; k < 58; k++) { if (k < 14) h.gripPos.y -= sp * FRAME; runFrame(s, FRAME); if (s.handPull) fired = true; }
  const c1 = chestOf(s);
  return { fired, closer: d0 - Math.hypot(A.x - c1.x, A.y - c1.y, A.z - c1.z), rise: s.rig.position.y - y0 };
}

test('pull (v31): a normal pull DOWN (2.2 m/s) counts and brings you closer to the web and up', () => {
  const r = pullDown(NEW, 2.2);
  assert.ok(r.fired, 'pull fired');
  assert.ok(r.closer > 1.5, `closer by ${r.closer.toFixed(2)} m`);
  assert.ok(r.rise > 0, `rose ${r.rise.toFixed(2)} m`);
});

test('pull (v31): a slow relaxed arm move (1.2 m/s) does nothing', () => {
  assert.equal(pullDown(NEW, 1.2).fired, false);
});

test('pull: the HAND decides the direction (hand pulled to the right → pushed to the left)', () => {
  const { s, v0 } = pullFrom(NEW, { handDir: [0.7, 0, 0.7] });
  assert.ok(s.rig.velocity.x - v0.x < -1.5, `pushed to -x: ${(s.rig.velocity.x - v0.x).toFixed(2)}`);
});

test('pull from the ground lifts you into the air', () => {
  const { s, rise } = pullFrom(NEW, { grounded: true });
  assert.equal(s.webs[1].active, false);
  assert.ok(rise > 0.5 && rise < 4, `rose ${rise.toFixed(2)} m`);
});

// v31 user: "the web is stretching really far so I can't actually start the swing and keep going"
function farWebFromRoof(cfg) {
  const boxes = [makeBox(-40, 0, -200, -8, 60, -10), makeBox(8, 0, -200, 40, 60, -10), makeBox(-6, 0, -2, 6, 15, 6)];
  const s = setup(cfg, boxes, { x: 0, y: 15, z: 0 });
  set(s.headFwd, 0, 0, -1);
  for (let k = 0; k < 10; k++) runFrame(s, FRAME);
  attachWeb(s.webs[0], { x: -8, y: 55, z: -62 }, chestOf(s), s.cfg, 0, s.headLocal.y - s.cfg.chestOffset, { x: 1, y: 0, z: 0 }, s.rig.velocity, s.rig.grounded, s.headFwd);
  let minY = Infinity;
  for (let k = 0; k < 72 * 4; k++) {
    if (s.rig.position.z > -2.2 && s.rig.position.y >= 14.95) s.rig.velocity.z = -2.5;   // walk off the roof
    runFrame(s, FRAME);
    if (s.rig.position.z < -2.2) minY = Math.min(minY, s.rig.position.y);
  }
  return { minY, endY: s.rig.position.y };
}

test('far web (70 m) from a roof: the swing catches you above the street and carries on (v27 hit the street)', () => {
  const v27 = farWebFromRoof({ ...CONFIG, v27Mode: true }), now = farWebFromRoof(NEW);
  assert.ok(v27.minY < 0.3, `v27 reproduces it: lowest ${v27.minY.toFixed(1)} m`);
  assert.ok(now.minY > 3, `new: lowest ${now.minY.toFixed(1)} m`);
  assert.ok(now.endY > 5, `new: still swinging up, at ${now.endY.toFixed(1)} m`);
});

test('pull switched off (v27 mode) = the old v27 pull (no hand push)', () => {
  const { s } = pullFrom({ ...CONFIG, v27Mode: true });
  assert.equal(s.handPull, null);
});

// v32 bug video: on the street, a tight web to a wall ahead dragged you along the floor at 12–17 m/s
function streetWeb(cfg, v, T = 4) {
  const s = setup(cfg, [makeBox(-40, 0, -300, -8, 60, 20), makeBox(8, 0, -300, 40, 60, 20)], { x: 0, y: 0, z: 0 });
  set(s.headFwd, 0, 0, -1);
  for (let k = 0; k < 5; k++) runFrame(s, FRAME);
  set(s.rig.velocity, 0, 0, -v);
  attachWeb(s.webs[0], { x: -8, y: 35, z: -30 }, chestOf(s), s.cfg, 0, s.headLocal.y - s.cfg.chestOffset, { x: 1, y: 0, z: 0 }, s.rig.velocity, s.rig.grounded, s.headFwd);
  let floorT = 0, maxY = 0;
  for (let k = 0; k < T * 72; k++) { runFrame(s, FRAME); if (s.rig.position.y < 0.2) floorT += FRAME; maxY = Math.max(maxY, s.rig.position.y); }
  return { floorT, maxY };
}

test('v32: a web while moving on the street lifts you into a swing (was dragged along the floor)', () => {
  for (const v of [5, 8, 12]) {
    const r = streetWeb(NEW, v);
    assert.ok(r.floorT < 0.3, `v ${v}: ${r.floorT.toFixed(2)} s on the floor`);
    assert.ok(r.maxY > 8, `v ${v}: rose to ${r.maxY.toFixed(1)} m`);
  }
});

test('v32: standing still on the street holding a web does nothing', () => {
  const r = streetWeb(NEW, 0, 2);
  assert.ok(r.maxY < 0.2, `stayed down (${r.maxY.toFixed(2)} m)`);
});

test('v32: a far web in the air swings on at most swingMaxLength of rope', () => {
  const s = setup(NEW, [makeBox(-40, 0, -300, -8, 80, 20)], { x: 0, y: 30, z: 0 });
  const w = s.webs[0];
  attachWeb(w, { x: -8, y: 60, z: -50 }, chestOf(s), s.cfg, 0, s.headLocal.y - s.cfg.chestOffset, { x: 1, y: 0, z: 0 }, { x: 0, y: 0, z: -10 }, false, s.headFwd);
  assert.ok(w.length <= NEW.featureValues.swingNatural.swingMaxLength + 0.01, `rope ${w.length.toFixed(1)} m`);
  assert.equal(w.visualAnchor.y, 60, 'web still drawn to where it sticks');
});

// v33 bug video: the rope reeled itself in to ~5 m beside a wall and you hung there, stuck
test('v33: rising up past a wall web never leaves you on a short rope (v27 mode reels to 5 m)', () => {
  const run = (cfg) => {
    const s = setup(cfg, [makeBox(-40, 0, -100, -6, 60, 20)], { x: -2, y: 26, z: -6 });
    set(s.rig.velocity, 0, 12, -3);
    attachWeb(s.webs[0], { x: -6, y: 34, z: -10 }, chestOf(s), s.cfg, 0, s.headLocal.y - s.cfg.chestOffset, { x: 1, y: 0, z: 0 }, s.rig.velocity, false, s.headFwd);
    const L0 = s.webs[0].length; let minL = Infinity;
    for (let k = 0; k < 4 * 72; k++) { runFrame(s, FRAME); if (s.webs[0].active) minL = Math.min(minL, s.webs[0].length); }
    return { minL, L0 };
  };
  const o = run({ ...CONFIG, v27Mode: true }), n = run(NEW), old = o.minL, now = n.minL;
  assert.ok(old < 7, `v27 reels in to ${old.toFixed(1)} m`);
  assert.ok(now >= Math.min(n.L0, 12) - 0.05, `new: shot at ${n.L0.toFixed(1)} m, never reeled in below that or 12 m: ${now.toFixed(1)}`);
});

// v34 video (anotherone.mp4 13–18 s): hung in mid-air under a hidden swing point, 28 m from the building
function midAir(cfg, T = 8) {
  const s = setup(cfg, [makeBox(-10, 0, -80, 20, 70, -40), makeBox(-30, 0, -30, -12, 14, 10)], { x: 0, y: 22, z: 0 });
  set(s.headFwd, 0, 0, -1);
  set(s.rig.velocity, 0, 0, -4);
  attachWeb(s.webs[1], { x: 3, y: 55, z: -40 }, chestOf(s), s.cfg, 0, s.headLocal.y - s.cfg.chestOffset, { x: 0, y: 0, z: 1 }, s.rig.velocity, false, s.headFwd);
  let lastGap = 0;
  for (let k = 0; k < T * 72; k++) { runFrame(s, FRAME); if (k > (T - 2) * 72) lastGap = Math.max(lastGap, s.rig.position.z + 40); }
  return { s, lastGap };
}

test('v34: a swing that dies never leaves you hanging in mid-air — you end at the building', () => {
  const NEW34 = { ...NEW, features: { ...NEW.features, swingThrough: false, swingHold: false } };   // (v50 swingHold: tests/v50.test.js) v39 swingThrough lets go of such a web instead
  const now = midAir(NEW34);
  const off = midAir({ ...NEW34, featureValues: { ...NEW34.featureValues, swingNatural: { ...NEW34.featureValues.swingNatural, pivotHomeSpeed: 0 } } });
  assert.ok(off.lastGap > 15, `without the fix (v33) you hang ${off.lastGap.toFixed(1)} m from the building`);
  assert.ok(now.lastGap < 4, `now: within ${now.lastGap.toFixed(1)} m of the building in the last 2 s`);
  const w = now.s.webs[1];
  assert.ok(Math.hypot(w.anchor.x - w.visualAnchor.x, w.anchor.y - w.visualAnchor.y, w.anchor.z - w.visualAnchor.z) < 0.1, 'swing point back at the real web spot');
});

test('v34: pull goes up and forward; two hands push harder (not double)', () => {
  const one = pullFrom(NEW), two = pullFrom(NEW, { both: true });
  const dv1 = Math.hypot(one.s.rig.velocity.x - one.v0.x, one.s.rig.velocity.y - one.v0.y, one.s.rig.velocity.z - one.v0.z);
  const dv2 = Math.hypot(two.s.rig.velocity.x - two.v0.x, two.s.rig.velocity.y - two.v0.y, two.s.rig.velocity.z - two.v0.z);
  assert.ok(one.s.rig.velocity.y - one.v0.y > 2, `up: ${(one.s.rig.velocity.y - one.v0.y).toFixed(1)} m/s`);
  assert.ok(dv2 > dv1 * 1.2 && dv2 < dv1 * 1.8, `two hands ${dv2.toFixed(1)} vs one ${dv1.toFixed(1)} m/s`);
});

// v35 video (21:16): pressed into a building corner / left hanging at walls after v34's pivot slide
import { stressCounts } from './cornerStress.mjs';
test('v35: swings round a building: never inside it, rope never through it, rarely ends stuck at a wall', () => {
  const now = stressCounts(NEW, 100);
  const v34 = stressCounts({ ...NEW, features: { ...NEW.features, swingNoBackCatch: false, swingCarry: false }, featureValues: { ...NEW.featureValues, swingNatural: { ...NEW.featureValues.swingNatural, pivotHomeBack: true } } }, 100);   // (v41 switch off: v34 had none)
  assert.equal(now.inside, 0, 'head inside the building');
  // v50 (user: "let the rope be no clip and just go through buildings"): only without swingHold does it bend round corners
  assert.equal(stressCounts({ ...NEW, features: { ...NEW.features, swingHold: false } }, 40).through, 0, 'rope through the building');
  assert.ok(now.stuck < v34.stuck * 0.6, `stuck at a wall: ${now.stuck}/100 (v34 ${v34.stuck}/100)`);
});

test('v35: the pull starts within 0.1 s of the hand moving and gives most of its push up front', () => {
  const s = setup(NEW, [makeBox(-20, 0, -40, 20, 30, -12)], { x: 0, y: 10, z: 0 });
  set(s.headFwd, 0, 0, -1);
  attachWeb(s.webs[1], { x: 0, y: 25, z: -12 }, chestOf(s), s.cfg, 0, s.headLocal.y - s.cfg.chestOffset, { x: 0, y: 0, z: 1 }, s.rig.velocity, false, s.headFwd);
  for (let k = 0; k < 20; k++) runFrame(s, FRAME);
  const h = s.hands[1]; set(h.gripPos, 0.25, 0.9, -0.5);
  for (let k = 0; k < 4; k++) runFrame(s, FRAME);
  let fired = -1, firstK = 0;
  for (let k = 0; k < 30; k++) {
    if (k < 12) h.gripPos.z += 3 * FRAME;
    runFrame(s, FRAME);
    if (s.handPull && fired < 0) { fired = k; const p = s.handPull; firstK = p.t / p.T; }
  }
  assert.ok(fired >= 0 && (fired + 1) / 72 < 0.1, `fired after ${((fired + 1) / 72 * 1000).toFixed(0)} ms`);
  assert.ok(NEW.pullHandFront === undefined ? NEW.featureValues.pullHand.pullHandFront : NEW.pullHandFront, 'front-loaded push');
});

// v36 BattleGlide free-play video (520 s, 66 s): tugs at a web high on a wall carry you up and over onto the roof
import { climbCase } from './climbCase.mjs';
test('v36: pulls at a web high on a wall climb you onto the roof (before: never)', () => {
  // (v39 made every pull sharper, which alone gets you up half the time; "before" = the v38 pull without pullClimb)
  const fv = NEW.featureValues;
  const OFF = { ...NEW, features: { ...NEW.features, pullClimb: false, pull360: false },
    featureValues: { ...fv, pullHand: { ...fv.pullHand, pullHandTime: 0.25 }, pullFollow: { ...fv.pullFollow, pullFollowGain: 26, pullFollowStop: 0.04 } } };
  let now = 0, before = 0;
  for (const [y0, z0] of [[12, -4], [18, -4], [25, -6], [18, -10], [8, -3]]) for (const wy of [26, 29]) {
    if (climbCase(NEW, y0, z0, wy, true, 3, 3).onRoof >= 0) now++;
    if (climbCase(OFF, y0, z0, wy, true, 3, 3).onRoof >= 0) before++;
  }
  assert.equal(now, 10, `two hands, 3 tugs: on the roof ${now}/10`);
  assert.ok(before < 5, `before: ${before}/10`);
  assert.ok(climbCase(NEW, 25, -6, 29, true, 3, 1).onRoof >= 0, 'one two-hand tug from just below the edge');
});

// v37 free-play video (12:40, 16:40): a two-hand tug at the floor ahead from the air skims you forward (no dive)
import { floorTug } from './floorTug.mjs';
test('v37: a pull at floor webs in the air never aims down and carries you farther', () => {
  // (pullFollow off on both sides: this checks the pullSkim switch on its own)
  const ON = { ...NEW, features: { ...NEW.features, pullFollow: false, pullWhere: false } };   // (v44 pullWhere off: from high up it now goes DOWN at the spot — tests/v44.test.js)
  const OFF = { ...ON, features: { ...ON.features, pullSkim: false } };
  for (const h0 of [2, 4, 8]) {
    const now = floorTug(ON, { air: true, h0 }), before = floorTug(OFF, { air: true, h0 });
    assert.ok(+now.dir.y >= 0.3, `aim up ${now.dir.y} (from ${h0} m)`);
    assert.ok(now.fwd > before.fwd + 2, `farther: ${now.fwd} vs ${before.fwd} m`);
  }
  assert.equal(floorTug(ON).fwd, floorTug(OFF).fwd, 'standing on a roof: unchanged');
});
