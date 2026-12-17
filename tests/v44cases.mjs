// v44 probe (tests/v44.test.js): a pull-back from EVERY kind of place (user, PULL BUG video 2026-12-17: on a high roof,
// webs on a lower roof below → pulled forward and up instead of down onto it). Own small world: tall roof A (40 m),
// lower roof B ahead (20 m), side wall C (50 m) on the right, street 0.
const { v3, set } = await import('../src/physics/vec.js');
const { createRig, createHand } = await import('../src/rig.js');
const { createGrid, makeBox } = await import('../src/physics/collision.js');
const { createWeb, attachWeb } = await import('../src/physics/web.js');
const { createSimState, runFrame } = await import('../src/physics/step.js');
const F = 1 / 72;
export const boxes = [makeBox(-10, 0, -10, 10, 40, 10), makeBox(-10, 0, -45, 10, 20, -25), makeBox(16, 0, -90, 26, 50, 20), makeBox(-30, 0, -120, -20, 30, -100)];
const grid = createGrid(boxes, 8);
export const CASES = {
  roofToLowerRoof: { pos: [0, 40, -8], vel: [0, 0, 0], ground: true, web: [0, 20, -33], n: [0, 1, 0], want: 'down' },
  roofToStreet:    { pos: [0, 40, -8], vel: [0, 0, 0], ground: true, web: [0, 0, -60], n: [0, 1, 0], want: 'down' },
  stepOffToLower:  { pos: [0, 40.2, -10.6], vel: [0, -1, -2], ground: false, web: [0, 20, -33], n: [0, 1, 0], want: 'down' },
  fallingToLower:  { pos: [0, 32, -16], vel: [0, -5, -2], ground: false, web: [2, 20, -36], n: [0, 1, 0], want: 'down' },
  roofToWallLevel: { pos: [5, 40, -8], vel: [0, 0, 0], ground: true, web: [16, 41, -22], n: [-1, 0, 0], want: 'web' },
  roofToWallLow:   { pos: [5, 40, -8], vel: [0, 0, 0], ground: true, web: [16, 28, -24], n: [-1, 0, 0], want: 'web' },
  roofToHighWall:  { pos: [5, 40, -8], vel: [0, 0, 0], ground: true, web: [16, 49, -22], n: [-1, 0, 0], want: 'web' },
  streetToWall:    { pos: [12, 0, -55], vel: [0, 0, 0], ground: true, web: [16, 12, -62], n: [-1, 0, 0], want: 'web' },
  streetToFarRoof: { pos: [0, 0, -60], vel: [0, 0, 0], ground: true, web: [-22, 30, -105], n: [0, 1, 0], want: 'web' },
  airSlowToWall:   { pos: [8, 25, -55], vel: [0, -2, -1], ground: false, web: [16, 30, -65], n: [-1, 0, 0], want: 'web' },
  airSlowToFloor:  { pos: [8, 15, -55], vel: [0, -2, -1], ground: false, web: [6, 0, -68], n: [0, 1, 0], want: 'down' },
  swingFastToRoof: { pos: [12, 28, 0], vel: [0, 0, -15], ground: false, web: [2, 20, -36], n: [0, 1, 0], want: 'fwd' },
};
/** Pull back the web hand (both hands if two) away from the web; returns the push you got (dv without gravity) and
 *  its angle from the web direction. */
export function pull(cfg, c, { both = false } = {}) {
  const rig = createRig({ x: c.pos[0], y: c.pos[1], z: c.pos[2] });
  const s = createSimState(rig, [createHand('left', 3), createHand('right', 3)], [createWeb('left'), createWeb('right')], { grid, groundY: 0 }, cfg);
  s.headLocal.y = cfg.playerEyeHeight;
  const ch0 = { x: c.pos[0], y: c.pos[1] + cfg.playerEyeHeight - cfg.chestOffset, z: c.pos[2] };
  const wd = { x: c.web[0] - ch0.x, y: c.web[1] - ch0.y, z: c.web[2] - ch0.z }, wl = Math.hypot(wd.x, wd.y, wd.z);
  const u = { x: wd.x / wl, y: wd.y / wl, z: wd.z / wl }, hl = Math.hypot(u.x, u.z) || 1;
  set(s.headFwd, u.x, u.y, u.z);                                      // looking at the web
  s.hands.forEach((h, i) => { set(h.gripPos, (i ? 0.2 : -0.2) + u.x / hl * 0.35, cfg.playerEyeHeight - 0.35 + u.y * 0.35, u.z / hl * 0.35); h.connected = true; });
  set(rig.velocity, ...c.vel); rig.grounded = c.ground; runFrame(s, F);
  for (const k of both ? [0, 1] : [1]) {
    const r = rig.position, ch = v3(r.x + s.headLocal.x, r.y + s.headLocal.y - cfg.chestOffset, r.z + s.headLocal.z);
    attachWeb(s.webs[k], v3(c.web[0] + (k ? 0.4 : -0.4), c.web[1], c.web[2]), ch, s.cfg, 0, s.headLocal.y - s.cfg.chestOffset, v3(...c.n), rig.velocity, rig.grounded, s.headFwd, grid);
  }
  for (let k = 0; k < 10; k++) runFrame(s, F);
  const v0 = { ...rig.velocity }, p0 = { ...rig.position };
  let fired = false; const T = 22;
  for (let k = 0; k < T; k++) {
    if (k < 10) for (const i of both ? [0, 1] : [1]) { const g = s.hands[i].gripPos; g.x -= u.x * 3 * F; g.y -= u.y * 3 * F; g.z -= u.z * 3 * F; }
    runFrame(s, F); if (s.handPull || s.zip || s.swingPull) fired = true;
  }
  const v = rig.velocity, g = cfg.gravity * T * F, grounded = rig.grounded;
  const dv = { x: v.x - v0.x, y: v.y - v0.y - (grounded ? 0 : g), z: v.z - v0.z }, dl = Math.hypot(dv.x, dv.y, dv.z) || 1;
  const cos = (dv.x * u.x + dv.y * u.y + dv.z * u.z) / dl;
  const end = { x: v.x, y: v.y, z: v.z }, el = Math.hypot(end.x, end.y, end.z) || 1;
  let land = null;
  let air = 0, peak = rig.position.y;
  for (let k = 0; k < 4 * 72 && !land; k++) { runFrame(s, F); peak = Math.max(peak, rig.position.y); air = rig.grounded ? 0 : air + 1; if (k > 36 && rig.grounded && Math.hypot(rig.velocity.x, rig.velocity.z) < 2 || (air > 3 && s.wallTouch)) land = { y: +rig.position.y.toFixed(1), z: +rig.position.z.toFixed(1), x: +rig.position.x.toFixed(1), wall: !!s.wallTouch && !rig.grounded }; }
  if (!land) land = { y: +rig.position.y.toFixed(1), z: +rig.position.z.toFixed(1), x: +rig.position.x.toFixed(1), end: true };
  return { land, peak: +(peak - p0.y).toFixed(1), fired, dv: +dl.toFixed(1), angle: +(Math.acos(Math.max(-1, Math.min(1, cos))) * 57.3).toFixed(0), up: +(dv.y / dl).toFixed(2),
    webUp: +u.y.toFixed(2), endUp: +(end.y / el).toFixed(2), moved: +Math.hypot(rig.position.x - p0.x, rig.position.y - p0.y, rig.position.z - p0.z).toFixed(1) };
}
