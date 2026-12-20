// v48 probe (user 2026-12-17: "make the swing work 360 — it should read where you look, where your body points and
// your hand placement, and know where you go; webs not long, not short"). A city grid (16 m blocks, 14 m streets,
// 30–60 m tall); you swing from a crossing in 8 directions, looking 0/±30/±60° off your travel; the web is shot where
// you look (45° up) from the hand on that side, held up to 1.6 s, then let go. Measured: did you end up going where
// you looked, the rope length, wall hits, the street, the hardest jolt.
const { v3, set } = await import('../src/physics/vec.js');
const { createRig, createHand } = await import('../src/rig.js');
const { createGrid, makeBox, raycast } = await import('../src/physics/collision.js');
const { createWeb, attachWeb, releaseWeb, findWebTarget } = await import('../src/physics/web.js');
const { createSimState, runFrame } = await import('../src/physics/step.js');
const F = 1 / 60;
export const boxes = [];
for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) {
  const x = i * 30 + 15, z = j * 30 + 15, h = 30 + ((i * 7 + j * 13 + 50) % 7) * 5;
  boxes.push(makeBox(x - 8, 0, z - 8, x + 8, h, z + 8));
}
const grid = createGrid(boxes, 8);
// start on a street (x 0 runs along z, z 0 runs along x), before = 4 or 12 m short of the crossing at 0
export function cases() { const out = [];
  for (let head = 0; head < 360; head += 90) for (const look of [-90, -60, -30, 0, 30, 60, 90]) for (const sp of [12, 18]) for (const before of [4, 12]) out.push({ head, look, sp, before });
  return out; }
const deg = (x, z) => Math.atan2(x, -z) * 180 / Math.PI;
const wrap = (a) => ((a + 540) % 360) - 180;
export function swing(cfg, { head, look, sp, before = 12, y0 = 22 }) {
  const hr = head * Math.PI / 180, back = 7 + before;   // the crossing at 0 has its edge 7 m out: start `before` m short of it
  const rig = createRig({ x: -Math.sin(hr) * back, y: y0, z: Math.cos(hr) * back }), world = { grid, groundY: 0 };
  const s = createSimState(rig, [createHand('left', 3), createHand('right', 3)], [createWeb('left'), createWeb('right')], world, cfg);
  s.headLocal.y = cfg.playerEyeHeight;
  const h = head * Math.PI / 180, L = (head + look) * Math.PI / 180;
  set(rig.velocity, Math.sin(h) * sp, 0, -Math.cos(h) * sp); rig.grounded = false;
  set(s.headFwd, Math.sin(L), 0, -Math.cos(L));
  const side = look >= 0 ? 1 : 0;
  // hands held in front, the web hand a little out on its side (hand placement)
  s.hands.forEach((hd, i) => { const sx = i ? 0.3 : -0.3; set(hd.gripPos, sx * Math.cos(L) + Math.sin(L) * 0.4, cfg.playerEyeHeight - 0.4, sx * Math.sin(L) - Math.cos(L) * 0.4); hd.connected = true; });
  runFrame(s, F);
  const e = 45 * Math.PI / 180, dir = v3(Math.sin(L) * Math.cos(e), Math.sin(e), -Math.cos(L) * Math.cos(e));
  const o = v3(rig.position.x, rig.position.y + s.headLocal.y, rig.position.z);
  const hit = findWebTarget((a, b, c, d) => raycast(grid, a, b, c, null, d), o, dir, cfg.webMaxRange, cfg.aimAssistAngle, { point: v3(), normal: v3() });
  if (!hit) return null;
  const ch = v3(rig.position.x, rig.position.y + s.headLocal.y - cfg.chestOffset, rig.position.z);
  const w = s.webs[side];
  attachWeb(w, hit.point, ch, s.cfg, 0, s.headLocal.y - cfg.chestOffset, hit.normal, rig.velocity, false, s.headFwd, grid, s);
  const shot = Math.hypot(hit.point.x - ch.x, hit.point.y - ch.y, hit.point.z - ch.z), rope = w.length;
  let t = 0, held = true, walls = 0, street = 0, minY = 1e9, peakG = 0, prev = { ...rig.velocity }, wallK = -99, k = 0, relHead = null;
  while (t < 2.6) {
    runFrame(s, F); t += F; k++;
    const v = rig.velocity;
    const g = Math.hypot(v.x - prev.x, v.y - prev.y - cfg.gravity * F, v.z - prev.z) / F / 9.8; prev = { ...v };
    if (s.wallTouch || rig.grounded) { wallK = k; }
    if (s.wallTouch) walls++;
    if (k - wallK > 6) peakG = Math.max(peakG, g);
    if (rig.position.y < 1) street += F;
    minY = Math.min(minY, rig.position.y);
    const hd = deg(v.x, v.z);
    if (held && (t > 1.6 || Math.abs(wrap(hd - (head + look))) < 10 || !w.active)) { if (w.active) releaseWeb(w, v, s.cfg, rig); held = false; relHead = hd; }
  }
  const v = rig.velocity, endHead = deg(v.x, v.z);
  const turned = wrap(endHead - head), want = look;
  return { shot: +shot.toFixed(1), rope: +rope.toFixed(1), turned: Math.round(turned), off: Math.round(Math.abs(wrap(endHead - (head + look)))),
    went: look === 0 ? Math.abs(turned) <= 15 : Math.sign(turned) === Math.sign(look) && Math.abs(turned) >= Math.abs(look) * 0.5 && Math.abs(turned) <= Math.abs(look) + 45, walls, street: +street.toFixed(2), minY: +minY.toFixed(1), peakG: +peakG.toFixed(1),
    sp: +Math.hypot(v.x, v.y, v.z).toFixed(1) };
}
export function summary(cfg) {
  const by = {}; let n = 0, went = 0, wallRuns = 0, streetRuns = 0, ropes = [], g6 = 0;
  for (const c of cases()) { const r = swing(cfg, c); if (!r) continue; n++; ropes.push(r.rope);
    if (r.went) went++; if (r.walls > 3) wallRuns++; if (r.street > 0) streetRuns++; if (r.peakG > 6) g6++;
    const k = 'look' + c.look; by[k] = by[k] || [0, 0]; by[k][1]++; if (r.went) by[k][0]++; }
  ropes.sort((a, b) => a - b);
  return { n, went, by: Object.fromEntries(Object.entries(by).map(([k, [a, b]]) => [k, a + '/' + b])), wallRuns, streetRuns, g6,
    rope: { p10: ropes[Math.floor(ropes.length * 0.1)], med: ropes[Math.floor(ropes.length / 2)], p90: ropes[Math.floor(ropes.length * 0.9)] } };
}
