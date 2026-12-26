// The slingshot is pulled back with the other hand (src/weapons/slingshot.js, carry.js, switch slingPull).
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { effectiveConfig } from '../src/physics/features.js';
import { setup, len, sub, dt } from './twoHands.mjs';

const S = CONFIG.featureValues.slingPull;
/** hand i holds it, the other takes the pouch with this button and pulls: back, side (+ = right), down in m. */
function pull(s, i, back, { side = 0, down = 0, button = 'gripDown' } = {}) {
  const o = 1 - i, P = s.h[o].gripPos, b = s.c.slots[i].band; Object.assign(P, { x: b.p.x - s.origin.x, y: b.p.y - s.origin.y, z: b.p.z - s.origin.z + 0.02 }); s.frame(2); s.h[o][button] = true; s.frame(2);
  const a = { ...P }; s.frame(20, (k) => { const t = (k + 1) / 20; P.x = a.x + side * t; P.y = a.y - down * t; P.z = a.z + back * t; }); return o;
}
const ready = (i = 1, o) => { const s = setup(o); s.give(i, 'slingshot'); assert.equal(s.c.hands[i].name, 'slingshot'); return s; };

test('pulling back and letting go shoots, with either hand, with Grip or Trigger', () => {
  for (const i of [0, 1]) for (const button of ['gripDown', 'triggerDown']) {
    const s = ready(i), o = pull(s, i, 0.35, { button }); assert.equal(s.c.slots[i].band.by, o); assert.equal(s.c.use[o], true, 'no web from the pulling hand'); assert.equal(s.count('shoot'), 0);
    s.h[o][button] = false; s.frame(); assert.equal(s.count('shoot'), 1); assert.equal(s.c.slots[i].band.by, -1); assert.equal(s.c.use[o], false); assert.equal(s.c.hands[i].name, 'slingshot');
    const v = s.combat.shots[0].vel; assert.ok(v.z < -20 && Math.abs(v.x) < 1.5, JSON.stringify(v)); s.frame(40); assert.equal(s.count('shoot'), 1);
  }
});
test('Trigger on the holding hand does nothing; with the switch off it shoots as before', () => {
  const s = ready(); s.h[1].triggerDown = true; s.frame(5); s.h[1].triggerDown = false; s.frame(5); s.h[1].triggerDown = true; s.frame(5); assert.equal(s.count('shoot'), 0);
  const w = ready(1, { on: false }); w.frame(20); w.h[1].triggerDown = true; w.frame(2); assert.equal(w.count('shoot'), 1); assert.ok(Math.abs(len(w.combat.shots[0].vel) - 32) < 1);
});
test('further back = faster and harder, up to the longest pull; a tiny pull shoots nothing', () => {
  const fire = (back) => { const s = ready(), o = pull(s, 1, back); s.h[o].gripDown = false; s.frame(); const e = s.combat.shots[0]; return e ? { v: len(e.vel), dmg: e.dmg, push: e.push } : null; };
  assert.equal(fire(0.02), null); const a = fire(0.15), b = fire(0.3), c = fire(0.6), d = fire(0.8); assert.ok(a.v < b.v - 4 && b.v < c.v - 4 && a.dmg < b.dmg && b.dmg < c.dmg && a.push < c.push, JSON.stringify([a, b, c])); assert.ok(Math.abs(c.v - d.v) < 0.5 && c.v <= S.slingFast + 0.5);
});
test('pulled to the left it flies right, pulled down it flies up, and it leaves from the pouch through the fork', () => {
  for (const [side, down, x, y] of [[-0.25, 0, 1, 0], [0.25, 0, -1, 0], [0, 0.25, 0, 1]]) {
    const s = ready(), o = pull(s, 1, 0.3, { side, down }), band = s.c.slots[1].band, P = { ...band.p }, F = { ...band.f }; s.h[o].gripDown = false; s.frame(); const v = s.combat.shots[0].vel, e = s.last('shoot'), l = len(v); if (x) assert.ok(v.x * x > 5, `${v.x}`); if (y) assert.ok(v.y > 5, `${v.y}`);
    assert.ok(len(sub(e.at, P)) < 0.01); const d = sub(F, P), n = len(d); assert.ok((d.x * v.x + d.y * v.y + d.z * v.z) / n / l > 0.999);
  }
});
test('the pouch stays with the hand and never goes further than the longest pull; the drawn hand stays on it', () => {
  const s = ready(); pull(s, 1, 0.9); const b = s.c.slots[1].band; assert.ok(len(sub(b.p, b.f)) < S.slingMax + 0.13); const at = [{ ...s.at[0] }, { ...s.at[1] }]; s.c.pullAt(0, at); assert.ok(len(sub(at[0], b.p)) < 0.08, `${len(sub(at[0], b.p))}`);
  const t = ready(); pull(t, 1, 0.25); assert.ok(len(sub(t.c.slots[1].band.p, t.at[0])) < S.slingHand + 0.01);
});
test('dropped, thrown, tracking lost or reset in the middle of a pull: no shot, the band goes back, both hands are free', () => {
  const calm = (s, i = 1) => { s.frame(60); assert.equal(s.count('shoot'), 0); assert.ok(s.c.slots.every((k) => k.pull < 0 && k.band.by < 0)); };
  let s = ready(), o = pull(s, 1, 0.3); s.h[1].gripDown = false; s.frame(); assert.equal(s.c.hands[1].name, null); calm(s); assert.equal(s.c.use[o], false);
  s = ready(); pull(s, 1, 0.3); s.frame(8, () => { s.h[1].gripPos.z -= 0.05; }); s.h[1].gripDown = false; s.frame(); assert.equal(s.combat.items.length, 1); calm(s);
  s = ready(); o = pull(s, 1, 0.3); s.h[o].connected = false; s.frame(); calm(s); assert.equal(s.c.hands[1].name, 'slingshot');
  s = ready(); o = pull(s, 1, 0.3); s.c.slots[1].H.take('glock'); s.frame(); calm(s);
  s = ready(); pull(s, 1, 0.3); s.h[0].gripDown = false; s.log.length = 0; s.frame(60); const b = s.c.slots[1].band, r = s.c.pouchRest(1); assert.ok(len(sub(b.p, r)) < 0.003, 'back at its place');
});
test('the other hand can still take the handle instead of the pouch', () => {
  const s = ready(), H = s.c.hands[1].p; Object.assign(s.h[0].gripPos, { x: H.x - 0.03, y: H.y - 0.03, z: H.z - 0.02 }); s.frame(); s.h[0].gripDown = true; s.frame(2); assert.equal(s.c.slots[0].help, s.c.slots[1]); assert.equal(s.c.slots[1].band.by, -1); s.h[1].gripDown = false; s.frame(2); assert.equal(s.c.hands[0].name, 'slingshot');
});
test('while flying at 20 m/s the ball goes along with you', () => {
  const s = ready(); s.vel.x = 20; s.frame(5); const o = pull(s, 1, 0.35); s.h[o].gripDown = false; s.frame(); const v = s.combat.shots[0].vel; assert.ok(Math.abs(v.x - 20) < 1.5 && v.z < -20, JSON.stringify(v));
});
test('it creaks more the further you pull, and hits a monkey with its own force', () => {
  const s = ready(); s.combat.addNpc({ x: 0.3, z: -5, yaw: 0 }); const o = pull(s, 1, 0.4); assert.ok(s.count('stretch') >= 3); const l = s.log.filter((e) => e.type === 'stretch').map((e) => e.draw); assert.ok(l.every((x, k) => !k || x > l[k - 1])); s.h[o].gripPos.y += 0.09; s.frame(3); s.h[o].gripDown = false; s.frame(40); const e = s.last('hit'); assert.ok(e && e.weapon === 'slingshot' && e.dmg > 0, 'hit');
});
test('its numbers never reach the movement of the game', () => { const a = effectiveConfig(CONFIG), b = effectiveConfig({ ...CONFIG, features: { ...CONFIG.features, slingPull: false, chuckSwing: false } }); for (const k in b) if (k !== 'features') assert.deepEqual(a[k], b[k], k); });
