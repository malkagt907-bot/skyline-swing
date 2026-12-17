// v45 probe (tests/v45.test.js; user 2026-12-17: "make sure the web will pull you 360 from where you are, how you are —
// still and moving — and the swing 360"). A plaza closed by 4 tall walls (60 m) 25 m out; you in the middle, on the
// ground or in the air, still or moving 4 ways; a web shot every 45° round you at 4 heights.
const { v3, set } = await import('../src/physics/vec.js');
const { createRig, createHand } = await import('../src/rig.js');
const { createGrid, makeBox, raycast } = await import('../src/physics/collision.js');
const { createWeb, attachWeb } = await import('../src/physics/web.js');
const { createSimState, runFrame } = await import('../src/physics/step.js');
const F = 1 / 60;   // = 2 physics steps of 1/120 s every frame (1/72 gave 1 or 2 steps → the g reading jumped)
export const boxes = [makeBox(-35, 0, -35, -25, 60, 35), makeBox(25, 0, -35, 35, 60, 35), makeBox(-25, 0, -35, 25, 60, -25), makeBox(-25, 0, 25, 25, 60, 35)];
const grid = createGrid(boxes, 8);
export const STATES = {
  stillGround: { pos: [0, 0, 0], vel: [0, 0, 0], ground: true },
  stillAir: { pos: [0, 20, 0], vel: [0, 0, 0], ground: false },
  fwd: { pos: [0, 20, 6], vel: [0, 0, -14], ground: false },
  back: { pos: [0, 20, -6], vel: [0, 0, 14], ground: false },
  right: { pos: [-6, 20, 0], vel: [14, 0, 0], ground: false },
  fallFast: { pos: [0, 30, 0], vel: [3, -12, -6], ground: false },
};
export function dirs() { const out = []; for (let az = 0; az < 360; az += 45) for (const el of [-40, 0, 25, 55]) out.push({ az, el }); return out; }
function setup(cfg, st) {
  const rig = createRig({ x: st.pos[0], y: st.pos[1], z: st.pos[2] });
  const s = createSimState(rig, [createHand('left', 3), createHand('right', 3)], [createWeb('left'), createWeb('right')], { grid, groundY: 0 }, cfg);
  s.headLocal.y = cfg.playerEyeHeight;
  s.hands.forEach((h, i) => { set(h.gripPos, i ? 0.25 : -0.25, cfg.playerEyeHeight - 0.4, -0.3); h.connected = true; });
  set(rig.velocity, ...st.vel); rig.grounded = st.ground;
  return s;
}
function shoot(s, d) {
  const r = s.rig, a = d.az * Math.PI / 180, e = d.el * Math.PI / 180;
  const u = v3(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e));
  set(s.headFwd, u.x, u.y, u.z);
  const o = v3(r.position.x, r.position.y + s.headLocal.y, r.position.z), hit = { point: v3(), normal: v3() };
  if (!raycast(grid, o, u, 80, null, hit)) return null;
  const ch = v3(r.position.x, r.position.y + s.headLocal.y - s.cfg.chestOffset, r.position.z);
  attachWeb(s.webs[1], hit.point, ch, s.cfg, 0, s.headLocal.y - s.cfg.chestOffset, hit.normal, r.velocity, r.grounded, s.headFwd, grid);
  return { point: { ...hit.point }, u };
}
const chest = (s) => ({ x: s.rig.position.x, y: s.rig.position.y + s.headLocal.y - s.cfg.chestOffset, z: s.rig.position.z });
/** PULL: shoot, then pull the web hand back toward you (away from the web). Push = velocity change (gravity taken out)
 *  over 0.3 s; angle between the push and the way to the web spot. */
export function pull360(cfg, st, d) {
  const s = setup(cfg, st); runFrame(s, F);
  const w = shoot(s, d); if (!w) return null;
  const c0 = chest(s), wd = { x: w.point.x - c0.x, y: w.point.y - c0.y, z: w.point.z - c0.z }, wl = Math.hypot(wd.x, wd.y, wd.z);
  const u = { x: wd.x / wl, y: wd.y / wl, z: wd.z / wl };
  // hand out toward the web, then drawn back
  const h = s.hands[1]; set(h.gripPos, 0.25 + u.x * 0.3, s.headLocal.y - 0.4 + u.y * 0.3, u.z * 0.3);
  for (let k = 0; k < 4; k++) runFrame(s, F);
  const v0 = { ...s.rig.velocity }; let fired = false, gAcc = 0;
  for (let k = 0; k < 22; k++) {
    if (k < 10) { h.gripPos.x -= u.x * 3 * F; h.gripPos.y -= u.y * 3 * F; h.gripPos.z -= u.z * 3 * F; }
    const g0 = s.rig.grounded; runFrame(s, F); if (s.handPull || s.zip || s.swingPull) fired = true;
    if (!g0 || !s.rig.grounded) gAcc += cfg.gravity * F;
  }
  const v = s.rig.velocity, dv = { x: v.x - v0.x, y: v.y - v0.y - gAcc, z: v.z - v0.z }, dl = Math.hypot(dv.x, dv.y, dv.z) || 1;
  const cos = (dv.x * u.x + dv.y * u.y + dv.z * u.z) / dl;
  const vl = Math.hypot(v.x, v.y - 0, v.z) || 1, ce = (v.x * u.x + v.y * u.y + v.z * u.z) / vl;
  return { endAngle: Math.round(Math.acos(Math.max(-1, Math.min(1, ce))) * 57.3), speed: +vl.toFixed(1), fired, dv: +dl.toFixed(1), angle: Math.round(Math.acos(Math.max(-1, Math.min(1, cos))) * 57.3), webUp: +u.y.toFixed(2), toward: +(dv.x * u.x + dv.y * u.y + dv.z * u.z).toFixed(1) };
}
/** SWING: shoot and hold 3 s. Glitches: a one-frame g spike (> 6 g), yanked > 3 m away from the way you were going
 *  in a way the rope can't explain, dragged on the street, or the rope stretched far past its length. */
export function swing360(cfg, st, d, T = 3) {
  const s = setup(cfg, st); runFrame(s, F);
  const w = shoot(s, d); if (!w) return null;
  let prev = { ...s.rig.velocity }, wallK = -99, peakG = 0, jerk = 0, street = 0, over = 0, prevA = null, minY = 1e9;
  for (let k = 0; k < T * 72; k++) {
    runFrame(s, F);
    const v = s.rig.velocity, a = { x: (v.x - prev.x) / F, y: (v.y - prev.y) / F - cfg.gravity, z: (v.z - prev.z) / F };
    const g = Math.hypot(a.x, a.y, a.z) / 9.8; prev = { ...v };
    const p = s.rig.position; if (s.wallTouch || s.rig.grounded || Math.abs(p.x) > 24 || Math.abs(p.z) > 24) wallK = k;   // landing on a wall / floor (hands grab it) is not a swing glitch
    if (k - wallK > 9 && k > 1) { peakG = Math.max(peakG, g); if (prevA) jerk = Math.max(jerk, Math.hypot(a.x - prevA.x, a.y - prevA.y, a.z - prevA.z) / 9.8); }
    prevA = k - wallK > 9 ? a : null;
    const web = s.webs[1];
    if (web.active && !web.spent && s.rig.grounded && Math.hypot(v.x, v.z) > 4) street += F;
    if (web.active && !web.spent) { const c = chest(s), dd = Math.hypot(web.anchor.x - c.x, web.anchor.y - c.y, web.anchor.z - c.z); over = Math.max(over, dd - web.length); }
    minY = Math.min(minY, s.rig.position.y);
  }
  return { peakG: +peakG.toFixed(1), jerk: +jerk.toFixed(1), street: +street.toFixed(2), over: +over.toFixed(2), minY: +minY.toFixed(1), on: s.webs[1].active, spent: !!s.webs[1].spent };
}
