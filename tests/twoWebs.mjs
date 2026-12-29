// Two hands with webs on a test monkey, as in the game (used by folkTwoWebs.test.js and smoothPull.test.js).
import assert from 'node:assert/strict';
import { room } from './v90cases.mjs'; import { CONFIG } from '../src/config.js';
import { createGrab } from '../src/weapons/grab.js'; import { createFetch } from '../src/weapons/fetch.js'; import { createCarry } from '../src/weapons/carry.js';
const F = CONFIG.featureValues, T = F.folkTwoWebs, Q = { x: 0, y: 0, z: 0, w: 1 }, O = { x: 0, y: 0, z: 0 };

/** Both hands (or only the right one) web the monkey from `far` m, haul for 0.28 s. o = { hands, let: Triggers go right after, fist: Grip squeezed in the haul } */
export function play({ hands = [0, 1], far = 8, let: off = false, fist = false, K = T, watch = null, lie = false, head = false } = {}) {
  const { c, n, run } = room(); c.bodies.how.two = K; if (lie) { c.bodies.how.collapse = F.folkCollapse; c.bodies.how.curl = F.folkCurl; c.bodies.how.rise = F.folkRise; c.bodies.flop(n, { x: 1, y: 1, z: -2 }, { ...n.p }); run(2.5); } const said = [], g = createGrab(c, F.folkGrab, () => {}, null, true, K), f = createFetch(c, createCarry(c, CONFIG.weapons), F.webFetch, (w, i) => said.push(w), F.pullFree, F.folkPull, g, K);
  const h = [0, 1].map((i) => ({ connected: true, gripPos: { x: n.p.x + (i ? 0.2 : -0.2), y: 0.9, z: n.p.z + far }, gripDown: false, triggerDown: false, triggerPressed: false, aimOrigin: {}, aimDir: {} })), was = [false, false]; let held = 0;
  const go = (s, move = 0, each = null) => run(s, (dt) => { each?.(); for (const i of hands) { const a = h[i]; a.gripPos.z += move * dt; const at = { ...a.gripPos }, l = Math.hypot(n.p.x - at.x, n.p.y - at.y, n.p.z - at.z); a.aimOrigin = at; if (!f.hands[i].item) a.aimDir = { x: (n.p.x - at.x) / l, y: (n.p.y - at.y) / l, z: (n.p.z - at.z) / l }; a.triggerPressed = a.triggerDown && !was[i]; was[i] = a.triggerDown;
    g.input(i, a, !(f.hands[i].item && !f.hands[i].item.body), O); f.input(i, a, !g.holds(i)); f.hold(i, a, dt, at, Q, O); g.hold(i, a, dt, at, Q, false); } if (n.held) held++; watch?.(n, dt); });
  if (head) f.see({ head: { x: n.p.x, y: 1.4, z: n.p.z + far + 0.3 }, fwd: { x: 0, y: 0, z: -1 } });   // v100: your eyes
  go(0.3); for (const i of hands) h[i].triggerDown = true; go(0.4); for (const i of hands) assert.ok(f.hands[i].item, 'web on'); go(0.12, 1.8); if (fist) for (const i of hands) h[i].gripDown = true; go(0.16, 1.8); if (off) for (const i of hands) h[i].triggerDown = false;
  return { c, n, g, f, h, go, said, you: () => h[1].gripPos.z, get held() { return held; } };
}
