// v94, as in the user's video (docs/VIDEO_ANALYSIS_v94_one_web_two_webs.md): one web on a monkey + arm back = YOU fly to it, low and straight, and stop right in front of it.
// PURE. Everything else about your movement stays as it is: this only runs between such a haul and the stop. Numbers: CONFIG.featureValues.folkTwoWebs.

/** goal = the live place of the monkey { x, y, z }, chest = yours. */
export function startGo(goal, chest, C) { const d = Math.hypot(goal.x - chest.x, goal.z - chest.z); return d <= C.goStop + 0.3 ? null : { goal, t: 0, v: 0, want: 0, top: Math.max(C.goSlow, Math.min(C.goFast, d * C.goPerM)), rest: 0 }; }

/** One small step: sets rig.velocity. chest = your chest in the world, foot = how far the chest is over your feet. Gives false when it is over. */
export function goStep(g, rig, chest, C, dt) {
  const v = rig.velocity, x = g.goal.x - chest.x, z = g.goal.z - chest.z, flat = Math.hypot(x, z), left = flat - C.goStop, now = Math.hypot(v.x, v.z); g.t += dt;
  g.rest = g.t > 0.1 && now < g.want * 0.3 ? g.rest + dt : 0;   // a wall in the way
  if (left < 0.03 || g.t > C.goMost || g.rest > 0.12) { if (left < 0.4) v.x = v.z = 0; v.y = Math.min(v.y, 0.5); return false; }
  const y = g.goal.y + C.goHigh - chest.y, all = Math.hypot(left, y); g.v = Math.min(g.top, g.v + C.goUp * dt, Math.sqrt(2 * C.goBrake * all) + 0.2, all / dt);   // a straight line, also up onto a roof or down from it
  const k = g.v * left / all / flat; v.x = x * k; v.z = z * k; v.y = g.v * y / all; g.want = g.v * left / all; return true;
}

/** Two webs: the speed that throws a body from `at` to `to` in one high arc. hard = how quick your arm was (1 = normal). */
export function tossSpeed(at, to, hard, G, C, out = {}) {
  const x = to.x - at.x, y = to.y - at.y, z = to.z - at.z, d = Math.hypot(x, z), T = Math.max(0.35, (C.tossTime + C.tossPerM * d) / hard), k = 1 + 0.06 * T;   // k: the air takes a little
  out.x = x / T * k; out.z = z / T * k; out.y = Math.min(C.tossHigh, y / T + G * T / 2); out.T = T; return out;
}
