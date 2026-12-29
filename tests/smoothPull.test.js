// v95: the pulls of v94 without jolts: soft start, soft stop, the web's end where the thing is drawn.
import test from 'node:test'; import assert from 'node:assert/strict';
import { play } from './twoWebs.mjs'; import { CONFIG } from '../src/config.js'; import { featureOn } from '../src/physics/features.js';
import { startGo, goStep, twoWebs, softSpeed } from '../src/physics/goTo.js';
const K = twoWebs(CONFIG), H = 1 / 120;

/** Flies from d m away, the monkey y m higher: { t, top, hard = m/s² most, jolt = most change of it in one step, z, foot } */
function flight(d, y, foot = 0.7) {
  const goal = { x: 0, y: 0.45 + y, z: 0 }, p = { x: 0, y: 0, z: d }, r = { velocity: { x: 0, y: 0, z: 0 } }, g = startGo(goal, { x: 0, y: foot, z: d }, K, foot, () => y), o = { t: 0, top: 0, hard: 0, near: 99 }; let last = { x: 0, y: 0, z: 0 }, on = true;
  while (on && o.t < 6) { on = goStep(g, r, { x: p.x, y: p.y + foot, z: p.z }, K, H); const v = r.velocity; if (on) o.hard = Math.max(o.hard, Math.hypot(v.x - last.x, v.y - last.y, v.z - last.z) / H); last = { ...v }; for (const k of 'xyz') p[k] += v[k] * H; o.top = Math.max(o.top, Math.hypot(v.x, v.y, v.z)); o.near = Math.min(o.near, p.z); o.t += H; }
  return { ...o, z: p.z, y: p.y - y, end: Math.hypot(last.x, last.y, last.z) };
}
test('flying to a monkey: soft start and stop, never past it, your feet end on its floor', () => {
  for (const d of [2, 3, 6, 12, 20, 30, 44]) for (const y of [0, 6, -4]) { const f = flight(d, y), n = `${d} m, ${y} up: ` + JSON.stringify(f);
    assert.ok(f.hard < K.landUp * 1.5, 'jolt ' + n); assert.ok(f.near > K.goStop - 0.05 && f.z < K.goStop + 0.35, 'place ' + n); assert.ok(f.y > (d === 2 && y ? -0.15 : -0.06) && f.y < 0.3, 'floor ' + n); assert.ok(f.t < 3.2, 'time ' + n); assert.ok(f.top <= K.landFast * 1.1, 'top ' + n); }
});
test('the soft stop has no corner', () => { let was = softSpeed(5, 40, 9), a = null; for (let l = 4.999; l > 0; l -= 0.001) { const v = softSpeed(l, 40, 9), now = (was - v) / 0.001 * v; if (a !== null) assert.ok(Math.abs(now - a) < 1.5, l + ' m'); a = now; was = v; } assert.equal(softSpeed(0, 40, 9), 0); });
const hard = () => { let v = null, top = 0; return { watch(n, dt) { if (n.state === 'air' && n.send && !n.body.onFloor) { if (v) top = Math.max(top, Math.hypot(n.vel.x - v.x, n.vel.y - v.y, n.vel.z - v.z) / dt); v = { ...n.vel }; } else v = null; }, get top() { return top; } }; };
test('both webs held: it speeds up and stops softly, hangs in front of you for as long as you hold (v101), in no hand', () => {
  for (const far of [4, 8, 16, 25]) { const w = hard(), a = play({ far, K, watch: w.watch }); let hang = 0; a.go(2.6, 0, () => { const d = a.you() - a.n.p.z; if (d > 0.4 && d < 1.2 && a.n.p.y > 0.5 && Math.abs(a.n.vel.z) < 1) hang += H; });
    const d = a.you() - a.n.p.z; assert.equal(a.held, 0); assert.ok(w.top < 330, far + ' m: hardest ' + w.top); assert.ok(hang > 0.3, far + ' m: hangs ' + hang); assert.ok(d > 0.3 && d < 2, far + ' m: ends ' + d); assert.ok(a.n.p.y > 0.6, 'still up ' + a.n.p.y); }
});
test('let go right after the yank, or a little later: it still flies past you and lands behind', () => {
  for (const far of [5, 8, 16]) for (const late of [0, 0.15, 0.3]) { const a = play({ far, K, let: !late }); if (late) { a.go(late); for (const h of a.h) h.triggerDown = false; } a.go(2); assert.equal(a.held, 0); assert.ok(a.n.p.z > a.you() + 0.4, `${far} m, ${late} s: ` + (a.n.p.z - a.you())); }
});
test('a Grip still takes one that hangs in front of you', () => { const a = play({ K }); a.go(1.0); const p = a.h[1].gripPos; Object.assign(p, a.n.p); a.go(0.05); a.h[1].gripDown = true; a.go(0.1); assert.ok(a.g.holds(1)); });
test('the web ends where the flying monkey is drawn', () => { const a = play({ K }); a.go(0.3); const m = a.c.bodies.drift(a.n, 0.005); assert.ok(Math.abs(m.z - a.n.vel.z * 0.005) < 1e-9 && m.z > 0.02); const w = a.f.hands[1].web.visualAnchor, at = [a.h[0].gripPos, a.h[1].gripPos]; a.f.follow(at, 0); const z = w.z; a.f.follow(at, 0.005); assert.ok(Math.abs(w.z - z - m.z) < 1e-6); a.go(3); assert.equal(a.c.bodies.drift(a.n, 0.005).z === 0 || a.n.state !== 'air' || !a.n.body.onFloor || Math.abs(a.n.vel.z) < 0.5, true); });
test('own switches, off in v27', () => { for (const k of ['smoothPull', 'noFreeze']) { assert.equal(featureOn(CONFIG, k), true); assert.equal(featureOn({ ...CONFIG, v27Mode: true }, k), false); } assert.equal(twoWebs({ ...CONFIG, v27Mode: true }), null); });
