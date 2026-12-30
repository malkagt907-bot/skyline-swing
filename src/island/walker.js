// Minecraft-like walking for the stand-alone viewer. PURE (no three.js, no page): only for looking at the map, NOT the game's movement.
import { edge } from './layout.js';
import { groundY } from './mods/roads.js';
import { beachY, isletY } from './mods/coast/shape.js';
export const BODY = { half: 0.3, tall: 1.7, eye: 1.55, step: 0.55, gravity: 28, jump: 8.6, walk: 5.2, run: 10, fly: 16, flyFast: 60 };
const CELL = 8, key = (i, j) => i * 4096 + j;
/** Height of the bare ground; in deep water you float with your head above the sea. */
const islandGround = (x, z) => { const e = edge(x, z); return e < 0 ? groundY(x, z) : Math.max(-3.1, beachY(x, z), isletY(x, z)); };

export { islandGround as ground };

export function makeWalker(boxes, movingBoxes = () => [], ground = islandGround) {
  const grid = new Map(); boxes = boxes.filter((b) => b.tag !== 'lobby_shape');      // lobby_shape: rough boxes for VR only, there the body meets what is drawn (city/touch.js solidAs)
  for (const b of boxes) for (let i = Math.floor(b.min.x / CELL); i <= Math.floor(b.max.x / CELL); i++) for (let j = Math.floor(b.min.z / CELL); j <= Math.floor(b.max.z / CELL); j++) { const k = key(i, j); let q = grid.get(k); if (!q) grid.set(k, (q = [])); q.push(b); }
  const p = { x: 0, y: 0, z: 0, vy: 0, onGround: false, flying: false }, H = BODY.half, near = [], skip = new Set();
  function gather(x, z, r) { near.length = 0; for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL); i++) for (let j = Math.floor((z - r) / CELL); j <= Math.floor((z + r) / CELL); j++) { const q = grid.get(key(i, j)); if (q) for (const b of q) near.push(b); } for (const b of movingBoxes()) if (b.min.x < x + r && b.max.x > x - r && b.min.z < z + r && b.max.z > z - r) near.push(b); }
  const hits = (b, x, y, z) => b.min.x < x + H && b.max.x > x - H && b.min.z < z + H && b.max.z > z - H && b.min.y < y + BODY.tall && b.max.y > y + 0.001;
  const blocked = (x, y, z) => { let top = null; for (const b of near) if (!skip.has(b) && hits(b, x, y, z) && (!top || b.max.y > top.max.y)) top = b; return top; };      // the highest one counts
  /** One sideways move; climbs small steps by itself. */
  function slide(dx, dz) {
    const x = p.x + dx, z = p.z + dz, b = blocked(x, p.y, z), g = ground(x, z);
    let up = g > p.y ? g : p.y; if (b) up = Math.max(up, b.max.y);
    if (up > p.y) { if (up - p.y > BODY.step || !(p.onGround || p.flying) || blocked(x, up + 0.002, z) || blocked(p.x, up + 0.002, p.z)) { if (b || up - p.y > BODY.step) return false; } p.y = up + (b ? 0.002 : 0); }
    p.x = x; p.z = z; return true;
  }
  return {
    p,
    /** Metres from the eye to the nearest solid thing or the ground (at most 6): the closer nothing is, the finer far walls can be sorted. */
    clearance(y) { gather(p.x, p.z, 6); let d = Math.min(6, Math.max(0, y - ground(p.x, p.z))); for (const b of near) d = Math.min(d, Math.hypot(Math.max(b.min.x - p.x, 0, p.x - b.max.x), Math.max(b.min.y - y, 0, y - b.max.y), Math.max(b.min.z - p.z, 0, p.z - b.max.z))); return d; },
    /** Metres from the feet down to the next solid thing or the ground. */
    below() { gather(p.x, p.z, 1); let top = ground(p.x, p.z); for (const b of near) if (b.min.x < p.x + H && b.max.x > p.x - H && b.min.z < p.z + H && b.max.z > p.z - H && b.max.y <= p.y + 0.3) top = Math.max(top, b.max.y); return Math.max(0, p.y - top); },
    /** Stand at x, z on the highest thing at or under y; if that spot is taken, the nearest free one (up to 12 m away). */
    place(X, Y, Z) {
      p.vy = 0; p.ride = null; p.onGround = true; skip.clear(); gather(X, Z, 14);
      for (let d = 0; d <= 12; d += 0.5) for (let a = 0; a < (d ? 16 : 1); a++) {
        const x = X + Math.cos(a * 0.3927) * d, z = Z + Math.sin(a * 0.3927) * d; let top = ground(x, z); for (const b of near) if (b.min.x < x + H && b.max.x > x - H && b.min.z < z + H && b.max.z > z - H && b.max.y <= Y + 0.6) top = Math.max(top, b.max.y);
        let room = 0; if (top > Y - 1.2 && !blocked(x, top + 0.002, z)) for (let q = 0; q < 8; q++) if (!blocked(x + Math.cos(q * 0.785) * 1.2, top + 0.1, z + Math.sin(q * 0.785) * 1.2)) room++;
        if (room >= 6) { p.x = x; p.z = z; p.y = top + 0.002; return true; }
      }
      p.x = X; p.y = Y; p.z = Z; return false;
    },
    /** input: { x, z (-1..1, already turned to the view), y (-1..1 when flying), jump, run } */
    update(dt, input) {
      const l = Math.hypot(input.x, input.z), k = l > 1 ? 1 / l : 1, sp = p.flying ? (input.run ? BODY.flyFast : BODY.fly) : input.run ? BODY.run : BODY.walk;
      let vx = input.x * k * sp, vz = input.z * k * sp, vy; gather(p.x, p.z, 2 + sp * dt);
      skip.clear(); for (const b of near) if (hits(b, p.x, p.y + 0.01, p.z)) skip.add(b);          // already inside something (a car drove into you): you can always walk out
      if (p.flying) vy = (input.y || 0) * sp * 0.7; else { if (input.jump && p.onGround) p.vy = BODY.jump; p.vy = Math.max(-55, p.vy - BODY.gravity * dt); vy = p.vy; if (p.ride) { vx += p.ride.vx || 0; vz += p.ride.vz || 0; } }
      const n = Math.max(1, Math.ceil((Math.max(Math.hypot(vx, vz), Math.abs(vy)) * dt) / 0.25)), h = dt / n; let hitWall = false; const was = p.onGround;
      for (let i = 0; i < n; i++) {
        if (!slide(vx * h, 0)) hitWall = true; if (!slide(0, vz * h)) hitWall = true;
        const y = p.y + vy * h, b = blocked(p.x, y, p.z), g = ground(p.x, p.z); p.onGround = false; p.ride = null;
        if (b && vy <= 0 && b.max.y <= p.y + 0.06) { p.y = b.max.y + 0.001; p.onGround = true; p.ride = b.vx !== undefined ? b : null; } else if (b) { if (vy <= 0) p.onGround = true; } else p.y = y;
        if (p.y <= g) { p.y = g; p.onGround = true; }
        if (p.onGround && vy < 0) { vy = -1; p.vy = 0; if (p.flying) p.flying = false; } else if (b && vy > 0) { vy = 0; p.vy = 0; }
      }
      if (was && !p.onGround && !p.flying && p.vy <= 0) { let t = ground(p.x, p.z); for (const b of near) if (b.min.x < p.x + H && b.max.x > p.x - H && b.min.z < p.z + H && b.max.z > p.z - H && b.max.y <= p.y + 0.01) t = Math.max(t, b.max.y); if (p.y - t < 0.4) { p.y = t + 0.001; p.onGround = true; p.vy = 0; } }      // walk down small steps without hopping
      return hitWall;
    },
  };
}
