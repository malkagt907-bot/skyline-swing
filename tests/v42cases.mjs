// v42 probe (tests/v42.test.js): swinging fast down the street, LOOK a new way (side / back-side / back) and shoot a
// web where you look. Does the swing turn you that way (heading change), or keep you going / drop you to the street?
const { v3, set } = await import('../src/physics/vec.js');
const { createRig, createHand } = await import('../src/rig.js');
const { createGrid, raycast } = await import('../src/physics/collision.js');
const { createWeb, attachWeb, findWebTarget } = await import('../src/physics/web.js');
const { createSimState, runFrame } = await import('../src/physics/step.js');
const { arenaBoxes } = await import('../src/world/arenaLayout.js');
const F = 1 / 72, grid = createGrid(arenaBoxes(), 8);
export function turn(cfg, { x0, y0, sp, vy = 0, ang, up = 0.8, T = 2.5 }) {
  const rig = createRig({ x: x0, y: y0, z: -135 }), world = { grid, groundY: 0 };
  const s = createSimState(rig, [createHand('left', 3), createHand('right', 3)], [createWeb('left'), createWeb('right')], world, cfg);
  const a = ang * Math.PI / 180, lx = Math.sin(a), lz = -Math.cos(a);   // ang 0 = straight on (-z), +90 = right (+x)
  s.headLocal.y = cfg.playerEyeHeight; set(s.headFwd, lx, 0, lz);
  s.hands.forEach((h, i) => { set(h.gripPos, i ? 0.25 : -0.25, 0.9, -0.4); h.connected = true; });
  set(rig.velocity, 0, vy, -sp); rig.grounded = false; runFrame(s, F);
  const o = v3(rig.position.x, rig.position.y + s.headLocal.y, rig.position.z), l = Math.hypot(lx, up, lz);
  const hit = findWebTarget((p, d, m, e) => raycast(grid, p, d, m, null, e), o, v3(lx / l, up / l, lz / l), s.cfg.webMaxRange, s.cfg.aimAssistAngle, { point: v3(), normal: v3() });
  if (!hit) return null;
  const ch = v3(rig.position.x, rig.position.y + s.headLocal.y - s.cfg.chestOffset, rig.position.z);
  const k = ang >= 0 ? 1 : 0;
  attachWeb(s.webs[k], hit.point, ch, s.cfg, 0, s.headLocal.y - s.cfg.chestOffset, hit.normal, rig.velocity, false, s.headFwd, grid);
  let street = false, minY = 1e9, best = 0, rev = -1, revSp = 0;
  for (let i = 0; i < T * 72; i++) {
    runFrame(s, F);
    const v = rig.velocity, hv = Math.hypot(v.x, v.z);
    if (rig.position.y < 0.5) street = true; minY = Math.min(minY, rig.position.y);
    if (hv > 2) best = Math.max(best, (v.x * lx + v.z * lz) / hv);   // how far toward the look way you got heading
    if (hv > 2 && v.z / hv > rev) { rev = v.z / hv; } if (v.z > revSp) revSp = v.z;   // heading back the way you came (+z)
  }
  const v = rig.velocity, hv = Math.hypot(v.x, v.z);
  const head = Math.atan2(v.x, -v.z) * 180 / Math.PI;                 // final heading, same convention as ang
  return { rev, revSp, head, hv, street, minY, toward: best, spent: s.webs[k].spent, on: s.webs[k].active };
}
export function cases() { const out = []; for (const sp of [10, 15, 20]) for (const y0 of [14, 24]) for (const x0 of [-5, 0, 5]) for (const ang of [-150, -120, -90, 90, 120, 150, 180]) for (const vy of [-3, 3]) out.push({ sp, y0, x0, ang, vy }); return out; }
