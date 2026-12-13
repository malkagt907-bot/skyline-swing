// v35 corner stress (video 21:16: pressed into a building corner, stuck): tall building [-10..10]x[-10..10], 60 m high. Random start beside it, random velocity,
// web on a random spot of a face. Count: frames with the head inside the building, frames where the free
// rope (pivot → chest) passes through the building, runs that end "stuck" (slow, within 1.5 m of a wall, in the air).
import { set } from '../src/physics/vec.js';
import { createRig, createHand } from '../src/rig.js';
import { createGrid, makeBox, raycast } from '../src/physics/collision.js';
import { createWeb, attachWeb } from '../src/physics/web.js';
import { ropePivot } from '../src/physics/ropeWrap.js';
import { createSimState, runFrame } from '../src/physics/step.js';
const FRAME = 1 / 72;
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
export function stressCounts(cfg, N = 300) {
  const B = makeBox(-10, 0, -10, 10, 60, 10), grid = createGrid([B], 8);
  let inside = 0, through = 0, stuck = 0, frames = 0; seed = 7;
  for (let n = 0; n < N; n++) {
    const ang = rnd() * Math.PI * 2, r = 14 + rnd() * 10;
    const rig = createRig({ x: Math.cos(ang) * r, y: 15 + rnd() * 20, z: Math.sin(ang) * r });
    const s = createSimState(rig, [createHand('left', 3), createHand('right', 3)], [createWeb('left'), createWeb('right')], { grid, groundY: 0 }, cfg);
    s.headLocal.y = cfg.playerEyeHeight;
    const tx = -Math.sin(ang), tz = Math.cos(ang), sp = 4 + rnd() * 14, dir = rnd() < 0.5 ? 1 : -1;
    set(rig.velocity, tx * sp * dir, (rnd() - 0.5) * 6, tz * sp * dir);
    set(s.headFwd, tx * dir, 0, tz * dir);
    s.hands.forEach((h, i) => { set(h.gripPos, i ? 0.25 : -0.25, 0.9, -0.3); h.connected = true; });
    // web spot: on the face nearest you, a bit ahead along travel
    const fx = Math.cos(ang), fz = Math.sin(ang), face = Math.abs(fx) > Math.abs(fz) ? { x: Math.sign(fx) * 10, z: null } : { x: null, z: Math.sign(fz) * 10 };
    const along = (rnd() - 0.5) * 18, hy = rig.position.y + 5 + rnd() * 20;
    const A = face.x != null ? { x: face.x, y: hy, z: Math.max(-9.9, Math.min(9.9, along)) } : { x: Math.max(-9.9, Math.min(9.9, along)), y: hy, z: face.z };
    const N_ = face.x != null ? { x: Math.sign(face.x), y: 0, z: 0 } : { x: 0, y: 0, z: Math.sign(face.z) };
    const ch = { x: rig.position.x, y: rig.position.y + s.headLocal.y - cfg.chestOffset, z: rig.position.z };
    attachWeb(s.webs[0], A, ch, s.cfg, 0, s.headLocal.y - s.cfg.chestOffset, N_, rig.velocity, false, s.headFwd);
    for (let k = 0; k < 6 * 72; k++) {
      runFrame(s, FRAME); frames++;
      const p = rig.position, hy2 = p.y + s.headLocal.y;
      if (p.x > -10 && p.x < 10 && p.z > -10 && p.z < 10 && hy2 < 60) inside++;
      const w = s.webs[0];
      if (w.active) {
        const P = ropePivot(w), c = { x: p.x, y: p.y + s.headLocal.y - cfg.chestOffset, z: p.z };
        const d = { x: P.x - c.x, y: P.y - c.y, z: P.z - c.z }, L = Math.hypot(d.x, d.y, d.z);
        if (L > 1.5) { const u = { x: d.x / L, y: d.y / L, z: d.z / L }; const o = { x: c.x + u.x * 0.5, y: c.y + u.y * 0.5, z: c.z + u.z * 0.5 }; if (raycast(grid, o, u, L - 1.5, null, {})) through++; }
      }
    }
    const p = rig.position, gap = Math.min(Math.abs(Math.abs(p.x) - 10), Math.abs(Math.abs(p.z) - 10));
    if (!rig.grounded && Math.hypot(rig.velocity.x, rig.velocity.y, rig.velocity.z) < 1.5 && gap < 1.5) stuck++;
  }
  return { inside, through, stuck, frames, N };
}
