// v94, as in the user's video (docs/VIDEO_ANALYSIS_v94_one_web_two_webs.md): one web on a monkey + arm back = YOU fly to it, low and straight, and stop right in front of it.
// PURE. Everything else about your movement stays as it is: this only runs between such a haul and the stop. Numbers: CONFIG.featureValues.folkTwoWebs, smoothPull.
import { featureOn } from './features.js';

/** The numbers of the two-web pulls: folkTwoWebs, with smoothPull on top; null = off. */
export const twoWebs = (cfg) => (featureOn(cfg, 'folkTwoWebs') ? { ...cfg.featureValues.folkTwoWebs, ...(featureOn(cfg, 'smoothPull') ? cfg.featureValues.smoothPull : null), ...(featureOn(cfg, 'folkLift') ? cfg.featureValues.folkLift : null), ...(featureOn(cfg, 'webAround') ? cfg.featureValues.webAround : null), ...(featureOn(cfg, 'webFront') ? cfg.featureValues.webFront : null), ...(featureOn(cfg, 'folkAlive') ? cfg.featureValues.folkAlive : null), ...(featureOn(cfg, 'webAround') && featureOn(cfg, 'landNatural') ? cfg.featureValues.landNatural : null), ...(featureOn(cfg, 'folkAlive') && featureOn(cfg, 'folkSwing') ? cfg.featureValues.folkSwing : null), ...(featureOn(cfg, 'smoothPull') && featureOn(cfg, 'folkLift') && featureOn(cfg, 'pullTrue') ? cfg.featureValues.pullTrue : null), ...(featureOn(cfg, 'webAround') && featureOn(cfg, 'landNatural') && featureOn(cfg, 'goQuick') ? { ...cfg.featureValues.goQuick, ...(featureOn(cfg, 'goEven') ? cfg.featureValues.goEven : null) } : null), ...(featureOn(cfg, 'smoothPull') && featureOn(cfg, 'folkLift') && featureOn(cfg, 'pullTrue') ? { ...(featureOn(cfg, 'pullHold') ? cfg.featureValues.pullHold : null), ...(featureOn(cfg, 'airTug') ? cfg.featureValues.airTug : null) } : null) } : null);

/** v95: the speed for a soft stop: braking with a m/s², the last bit eases out with k 1/s. */
export const softSpeed = (left, a, k) => (left <= 0 ? 0 : left <= a / (k * k) ? k * left : Math.sqrt(2 * a * (left - a / (2 * k * k))));
/** The smaller of two speeds, without a corner where they cross. */
export const softMin = (p, q) => (p <= 0 || q <= 0 ? 0 : 1 / Math.pow(p ** -5 + q ** -5, 0.2));

/** goal = the live place of the monkey { x, y, z }, chest = yours. v95: foot = m your chest is over your feet, floor() = the height it stands on. */
export function startGo(goal, chest, C, foot = 0, floor = null) { const d = Math.hypot(goal.x - chest.x, goal.z - chest.z); return d <= C.goStop + 0.3 && !(C.goSteep && Math.abs(goal.y - chest.y) > 1.5) ? null : { goal, t: 0, v: 0, want: 0, foot, floor, top: Math.max(C.goSlow, Math.min(C.goFast, (C.goSteep ? Math.hypot(d, goal.y - chest.y) : d) * C.goPerM)), rest: 0 }; }

/** One small step: sets rig.velocity. chest = your chest in the world, foot = how far the chest is over your feet. Gives false when it is over. */
export function goStep(g, rig, chest, C, dt) {
  if (C.goSteep && C.landFast) return land(g, rig, chest, C, dt);
  if (C.goSteep) return steep(g, rig, chest, C, dt);
  const v = rig.velocity, x = g.goal.x - chest.x, z = g.goal.z - chest.z, flat = Math.hypot(x, z), left = flat - C.goStop, now = Math.hypot(v.x, v.z); g.t += dt;
  g.rest = g.t > 0.1 && now < g.want * 0.3 ? g.rest + dt : 0;   // a wall in the way
  if (left < 0.03 || g.t > C.goMost || g.rest > 0.12) { if (left < 0.4) v.x = v.z = 0; v.y = Math.min(v.y, 0.5); return false; }
  if (C.goEase) {   // v95
    const y = (g.floor ? g.floor() + g.foot + C.goLand + Math.min(C.goHop, left * 0.12) : g.goal.y + C.goHigh) - chest.y, all = Math.hypot(left, y); g.v = Math.min(g.top, g.v + Math.min(C.goUp, (g.top - g.v) * 12, 8 + g.t * C.goUp * 12) * dt); const s = Math.min(softMin(g.v, softSpeed(all, C.goBrake, C.goEase)), all / dt), k = s * left / all / flat;
    v.x = x * k; v.z = z * k; v.y = s * y / all; g.want = s * left / all; return true;
  }
  const y = g.goal.y + C.goHigh - chest.y, all = Math.hypot(left, y); g.v = Math.min(g.top, g.v + C.goUp * dt, Math.sqrt(2 * C.goBrake * all) + 0.2, all / dt);   // a straight line, also up onto a roof or down from it
  const k = g.v * left / all / flat; v.x = x * k; v.z = z * k; v.y = g.v * y / all; g.want = g.v * left / all; return true;
}

/** v98: the same flight in every direction, also straight up or down: it only ends when the height is right too. */
function steep(g, rig, chest, C, dt) {
  const v = rig.velocity, x = g.goal.x - chest.x, z = g.goal.z - chest.z, flat = Math.hypot(x, z) || 1e-6, left = Math.max(0, flat - C.goStop), now = Math.hypot(v.x, v.y, v.z); g.t += dt;
  const y = (g.floor ? g.floor() + g.foot + C.goLand + Math.min(C.goHop, left * 0.12) : g.goal.y + C.goHigh) - chest.y; g.rest = g.t > 0.1 && now < g.want * 0.3 ? g.rest + dt : 0;   // rest: a wall in the way
  if (left < 0.03 && Math.abs(y) < 0.25 || g.t > C.goMost || g.rest > 0.12) { if (left < 0.4) v.x = v.z = 0; v.y = Math.min(v.y, 0.5); return false; }
  const all = Math.hypot(left, y); g.v = Math.min(g.top, g.v + Math.min(C.goUp, (g.top - g.v) * 12, 8 + g.t * C.goUp * 12) * dt); const s = Math.min(softMin(g.v, softSpeed(all, C.goBrake, C.goEase)), all / dt), k = s * left / all / flat;
  v.x = x * k; v.z = z * k; v.y = s * y / all; g.want = s; return true;
}

/** v99, as in the video (docs/VIDEO_ANALYSIS_v99_landing.md): the web brings you up to speed and you KEEP it; you come down by gravity, and only when your feet touch the floor they stop you, within a step or two. */
function land(g, rig, chest, C, dt) {
  const v = rig.velocity, x = g.goal.x - chest.x, z = g.goal.z - chest.z, flat = Math.hypot(x, z) || 1e-6, left = Math.max(0, flat - C.goStop), now = Math.hypot(v.x, v.y, v.z); g.t += dt;
  const base = g.floor ? g.floor() + g.foot + C.goLand : g.goal.y + C.goHigh, y = base - chest.y + (g.arc ||= 0); g.rest = g.t > 0.1 && now < g.want * 0.3 ? g.rest + dt : 0;   // arc = how high you are over the straight way; rest: a wall in the way
  if (left < 0.03 && Math.abs(base - chest.y) < 0.25 || g.t > C.goMost || g.rest > 0.12) { if (left < 0.4) v.x = v.z = 0; v.y = Math.min(v.y, 0.5); return false; }
  const all = Math.hypot(left, y) || 1e-6; g.fast ||= Math.max(C.landSlow, Math.min(C.landFast, C.landSlow + all * C.landPerM)) * (g.hard || 1); g.v = Math.min(g.fast, g.v + Math.min(C.landUp, 8 + g.t * C.landUp * 12) * dt); const s = Math.min(softMin(g.v, softSpeed(all, C.landBrake, C.landEase)), all / dt);
  if (C.goHard) {   // v100: one smooth leap over the whole way (the old way down began with a jerk of 8 m/s in three pictures): as high as gravity allows in that time, soft at both ends
    const air = Math.max(0, all - g.fast * g.fast / (2 * C.landBrake)); g.way ||= Math.max(air, 0.5); g.top2 ||= Math.min(C.landHop, 9.81 * (g.way / g.fast + 0.22 * Math.min(1, g.way / 3)) ** 2 / 8 * (left / all)); const u = Math.min(1, Math.max(g.gone || 0, 1 - air / g.way)); g.gone = u; const to = g.top2 * 6.75 * u * (1 - u) * (1 - u), k = s * left / all / flat, c = (to - g.arc) / dt; g.arc = to; if (u >= 1 && g.t > 0.1) g.touch = true;
    v.x = x * k; v.z = z * k; v.y = s * y / all + c; g.want = s; return true;
  }
  const skid = g.v * g.v / (2 * C.landBrake), fall = Math.max(0, all - skid) / Math.max(g.v, 1), up = Math.min(1, g.t / C.landRise), arc = softMin(Math.min(C.landHop, g.far ||= all * 0.06) * up * up * (3 - 2 * up), 4.9 * fall * fall), climb = Math.max(-6, Math.min(4, (arc - g.arc) / dt)); g.arc += climb * dt;
  if (!fall && g.t > 0.2) g.touch = true;   // your feet are down (main.js: a sound and a buzz)
  const k = s * left / all / flat; v.x = x * k; v.z = z * k; v.y = s * y / all + climb; g.want = s; return true;
}

/** v101: in the air a two-web pull draws you a little towards what you pull. from = your chest, hard = how quick your arm was. null = nothing. */
export function startTug(from, to, vel, hard, C) {
  const x = to.x - from.x, y = to.y - from.y, z = to.z - from.z, l = Math.hypot(x, y, z); if (!C.tugSpeed || l < 1.5) return null;
  const now = (vel.x * x + vel.y * y + vel.z * z) / l, all = Math.min(C.tugSpeed * Math.min(1.3, hard) * Math.min(1, l / 5), Math.max(0, C.tugMost - now)); return all > 0 ? { t: 0, x: x / l * all, y: y / l * all * C.tugDown, z: z / l * all } : null;
}
/** One small step of it: a soft swell, no jerk. false = over. */
export function tugStep(g, vel, C, dt) {
  const s = (t) => { const u = Math.min(1, t / C.tugTime); return u * u * (3 - 2 * u); }, k = s(g.t + dt) - s(g.t); g.t += dt; vel.x += g.x * k; vel.y += g.y * k; vel.z += g.z * k; return g.t < C.tugTime;
}

/** Two webs: the speed that throws a body from `at` to `to` in one high arc. hard = how quick your arm was (1 = normal). */
export function tossSpeed(at, to, hard, G, C, out = {}, time = 0) {
  const x = to.x - at.x, y = to.y - at.y, z = to.z - at.z, d = Math.hypot(x, z), T = time || Math.max(0.35, (C.tossTime + C.tossPerM * d) / hard), k = 1 + 0.06 * T;   // k: the air takes a little
  out.x = x / T * k; out.z = z / T * k; out.y = Math.min(C.tossHigh, y / T + G * T / 2); out.T = T; return out;
}
