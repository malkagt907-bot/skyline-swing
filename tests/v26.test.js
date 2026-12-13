import './v27mode.mjs';   // v30: this file tests v27 movement (see v27mode.mjs)
// v26: swing ends from the bug videos + the Spider-Man reference videos (see NOTES.md v26).
import test from 'node:test';
import assert from 'node:assert';
import { CONFIG } from '../src/config.js';
import { v3 } from '../src/physics/vec.js';
import { makeBox } from '../src/physics/collision.js';
import { createRig } from '../src/rig.js';
import { integrateBody } from '../src/physics/locomotion.js';
import { makeSim, run, web, chest } from './scenarios.mjs';
import { chain } from './chainSim.mjs';

const street = () => [makeBox(-30, 0, -400, -8, 40, 50), makeBox(8, 0, -400, 30, 40, 50)];

test('air speed limit: a straight fall still tops out near terminalVelocity; on the ground the limit is still maxSpeed', () => {
  const r = createRig({ x: 0, y: 1000, z: 0 });
  for (let i = 0; i < 120 * 20; i++) integrateBody(r, CONFIG, 1 / 120);
  assert.ok(Math.abs(-r.velocity.y - CONFIG.terminalVelocity) < 1, 'fall speed ' + (-r.velocity.y).toFixed(1));
  const g = createRig({ x: 0, y: 0, z: 0 }); g.grounded = true; g.velocity.x = 20;
  const a = createRig({ x: 0, y: 50, z: 0 }); a.velocity.x = 20;
  integrateBody(g, { ...CONFIG, groundFriction: 0 }, 0.1); integrateBody(a, CONFIG, 0.1);   // (compare the sideways speed only)
  assert.ok(g.velocity.x < a.velocity.x - 0.2, `ground ${g.velocity.x.toFixed(2)} braked harder than air ${a.velocity.x.toFixed(2)}`);
});

test('a swing is not braked at its fast bottom: it comes back up higher than with the v25 limit', () => {
  const top = (cfg) => { const m = makeSim(cfg, [], { x: 0, y: 40, z: 0 }, { x: 0, y: 0, z: -14 }); web(m, 1, v3(0, 60, -20)); let y = 0;
    run(m, 3, (mm, t) => { if (t > 1.2) y = Math.max(y, mm.s.rig.position.y); }); return y; };
  const old = top({ ...CONFIG, airMaxSpeed: 0 }), now = top(CONFIG);
  assert.ok(now > old + 0.5, `top of the swing ${now.toFixed(1)} m vs ${old.toFixed(1)} m`);
});

test('swing chain: faster and higher than v25 (air limit + release lift), no new hard bumps, no floor time', () => {
  const v25 = { ...CONFIG, airMaxSpeed: 0, webReleaseLift: 0, headRadius: 0.18 };
  let a = { sp: 0, y: 0, g: 0 }, b = { sp: 0, y: 0, g: 0, fl: 0 };
  for (const o of [{ yank: 0 }, { yank: 0, startY: 30, startV: 4 }, { yank: 0, aimUp: 1.3 }, { yank: 0, startY: 8, startV: 6 }]) {
    const r0 = chain(v25, o), r1 = chain(CONFIG, o);
    a.sp += r0.avgSp; a.y += r0.avgY; a.g = Math.max(a.g, r0.maxG);
    b.sp += r1.avgSp; b.y += r1.avgY; b.g = Math.max(b.g, r1.maxG); b.fl += r1.floorT;
  }
  assert.ok(b.sp > a.sp && b.y > a.y + 4, `speed ${b.sp / 4} vs ${a.sp / 4}, height ${b.y / 4} vs ${a.y / 4}`);
  assert.ok(b.g < 7 && b.fl === 0, `max ${b.g.toFixed(1)} g, floor ${b.fl}`);
});

test('hanging against a wall on a web: the head stays out of the wall, and pushing off with the hands moves you away', () => {
  const m = makeSim(CONFIG, street(), { x: 0, y: 15, z: 0 }, { x: 0, y: 0, z: -2 }); web(m, 1, v3(8, 25, -3), v3(-1, 0, 0));
  let maxX = -99; run(m, 2.5, (mm) => { maxX = Math.max(maxX, mm.s.rig.position.x + mm.s.headLocal.x); });
  assert.ok(8 - maxX >= CONFIG.headRadius - 0.01, 'head ' + (8 - maxX).toFixed(2) + ' m from the wall');
  const rx = m.s.rig.position.x; for (const h of m.s.hands) { h.gripPos.x = 7.9 - rx; h.gripPos.y = 1.2; }
  run(m, 0.15); let minX = 99;
  run(m, 0.3, (mm) => { for (const h of mm.s.hands) h.gripPos.x += 3 / 72; });
  run(m, 1.0, (mm) => { minX = Math.min(minX, chest(mm).x); });
  assert.ok(minX < 6.5, 'pushed off to x ' + minX.toFixed(2));
});

test('v27: mid-swing pull-back at a web in the middle of a side wall keeps the web (swing pull), no pin to the wall; standing still it still throws', () => {
  const trial = (sp) => {
    const y = 4, spot = v3(8, y + 1.6 + 6, -8);
    const m = makeSim(CONFIG, street(), { x: 0, y, z: 0 }, { x: 0, y: 0, z: -sp }); web(m, 1, spot, v3(-1, 0, 0)); run(m, 0.15);
    const c = chest(m), dx = spot.x - c.x, dy = spot.y - c.y - CONFIG.chestOffset, dz = spot.z - c.z, l = Math.hypot(dx, dy, dz);
    m.s.headFwd.x = dx / l; m.s.headFwd.y = dy / l; m.s.headFwd.z = dz / l;   // looking at the web
    const t0 = m.t; let wallT = 0;
    run(m, 3, (mm, t) => { if (t - t0 < 0.12) mm.s.hands[1].gripPos.x -= 2.5 / 72; if (mm.s.rig.wallHit || mm.s.wallTouch) wallT += 1 / 72; });
    return { kind: m.s.zipKind, kept: m.s.webs[1].active, wallT, y: m.s.rig.position.y };
  };
  for (const sp of [5, 10, 15]) { const r = trial(sp); assert.ok(r.kind === 'swing' && r.kept && r.wallT < 0.05 && r.y > 4, `${sp} m/s: ${JSON.stringify(r)}`); }
  const r0 = trial(0.5); assert.equal(r0.kind, 'throw', 'nearly still: a throw (climbing a wall)');
});
