// Holding on, climbing, bouncing and sliding for the walker of the page (it has no hands). PURE. NOT the game's movement: in VR the real hands do all this on the solid boxes.
//   const H = makeHolds(world.data.lobby.grabs, LOBBY.y);  every step: H.step(dt, me, input) instead of me.update(dt, input)
// Jump at a bar: you hang on it. W = hand over hand to the next bar, Space = let go with a hop, C = drop.
export const REACH = 2.05;      // m from the feet to a hand over the head
const nearest = (b, x, y, z) => { const dx = b[3] - b[0], dy = b[4] - b[1], dz = b[5] - b[2], l = dx * dx + dy * dy + dz * dz, t = Math.max(0, Math.min(1, ((x - b[0]) * dx + (y - b[1]) * dy + (z - b[2]) * dz) / l)); return [b[0] + dx * t, b[1] + dy * t, b[2] + dz * t]; };
export function makeHolds(G, y0 = 0) {
  const up = (l) => l.map((b) => [b[0], b[1] + y0, b[2], b[3], b[4] + y0, b[5]]), bars = up(G.bars), climbs = G.climbs.map((c) => [c[0], c[1] + y0, c[2], c[3], c[4] + y0, c[5], c[6], c[7]]), pads = G.pads.map(([x, y, z, r]) => [x, y + y0, z, r]), slides = G.slides.map((k) => k.map(([x, y, z]) => [x, y + y0, z]));
  let on = null, rest = 0, was = 0, jumped = false, mute = false; const s = { hanging: false, onGrab: null, onBounce: null };
  /** The bar the hands reach from here, or null. */
  const find = (x, y, z, side, high) => { let best = null, d = 1e9; for (const b of bars) { if (Math.min(b[0], b[3]) > x + side || Math.max(b[0], b[3]) < x - side || Math.min(b[2], b[5]) > z + side || Math.max(b[2], b[5]) < z - side) continue; const p = nearest(b, x, y, z), h = Math.hypot(p[0] - x, p[2] - z); if (h > side || Math.abs(p[1] - y) > high) continue; const q = h + Math.abs(p[1] - y); if (q < d) { d = q; best = { b, p }; } } return best; };
  s.step = (dt, me, input) => {
    const P = me.p, fresh = input.jump && !jumped; jumped = !!input.jump; if (!input.jump) mute = false; if (mute) input = { ...input, jump: false }; rest = Math.max(0, rest - dt);
    if (P.flying || P.y > -100) { on = null; s.hanging = false; return me.update(dt, input); }
    if (on) {
      if (fresh || input.y < 0) { on = null; s.hanging = false; rest = 0.45; if (fresh) { P.vy = 4.6; mute = true; } P.onGround = false; return me.update(dt, { ...input, jump: false }); }      // Space still held does not jump again when you land
      const l = Math.hypot(input.x, input.z), v = l > 0.1 ? (2.3 * dt) / l : 0, x = P.x + input.x * v, z = P.z + input.z * v, q = find(x, P.y + REACH, z, 0.55, 0.6);
      if (q) { if (q.b !== on) { on = q.b; if (s.onGrab) s.onGrab(q.p); } P.x = x; P.z = z; P.y += (q.p[1] - REACH - P.y) * Math.min(1, dt * 12); }
      P.vy = 0; P.onGround = false; return;
    }
    if (!P.onGround && rest <= 0) { const q = find(P.x, P.y + REACH, P.z, 0.45, 0.3); if (q) { on = q.b; s.hanging = true; P.vy = 0; if (s.onGrab) s.onGrab(q.p); return; } }
    // a wall with holds: push against it and you go up
    for (const c of climbs) if (P.y > c[1] - 0.3 && P.y < c[4] + 0.05 && P.x > c[0] - 0.7 && P.x < c[3] + 0.7 && P.z > c[2] - 0.7 && P.z < c[5] + 0.7 && -(input.x * c[6] + input.z * c[7]) > 0.3) { P.vy = 2.9; P.onGround = false; }
    // a slide takes you along
    let i = input; if (P.onGround && !input.jump) for (const k of slides) for (let n = 0; n + 1 < k.length; n++) { const a = k[n], b = k[n + 1]; if (Math.hypot(P.x - (a[0] + b[0]) / 2, P.z - (a[2] + b[2]) / 2) > Math.hypot(a[0] - b[0], a[2] - b[2]) / 2 + 0.35 || P.y > Math.max(a[1], b[1]) + 0.4 || P.y < Math.min(a[1], b[1]) - 0.4) continue; const e = [b[0] + (b[0] - a[0]) * 0.4, b[2] + (b[2] - a[2]) * 0.4], dx = e[0] - P.x, dz = e[1] - P.z, l = Math.hypot(dx, dz) || 1; i = { x: dx / l, z: dz / l, y: 0, jump: false, run: true }; break; }
    was = P.vy; me.update(dt, i);
    if (P.onGround && was < -2.5) for (const [x, y, z, r] of pads) if (Math.abs(P.y - y) < 0.3 && Math.hypot(P.x - x, P.z - z) < r) { P.vy = Math.min(13, 3.2 - was * 0.86); P.onGround = false; if (s.onBounce) s.onBounce(x, y, z); }
  };
  return s;
}
