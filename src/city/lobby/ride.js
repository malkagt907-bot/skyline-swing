// The slides and the trampolines of the lobby for the real game (PURE; switch lobbyPlay). No push of its own:
// on a slide the floor simply has no friction, so gravity takes you down along what is drawn; a trampoline gives back most of the speed you fell with.
//   const ride = makeRide(world.data.lobby.grabs, LOBBY.y);   before the physics of a picture: ride.before(rig, head);   after it: const p = ride.after(rig, head, held)  → the pad you bounced on, or null
export const RIDE = { half: 0.62, high: 0.45, back: 0.86, plus: 1.2, from: 2.5, most: 13, reach: 0.12 };   // m beside the middle of a slide, m over it; share of the falling speed that comes back, m/s on top, from this falling speed on, never more; m of the feet over a pad

export function makeRide(G, y0 = 0) {
  const paths = G.slides.map((k) => k.map(([x, y, z]) => [x, y + y0, z])), pads = G.pads.map(([x, y, z, r]) => [x, y + y0, z, r]); let fell = 0;
  /** Do the feet stand on a slide? */
  const on = (x, y, z) => {
    for (const k of paths) for (let i = 0; i + 1 < k.length; i++) {
      const a = k[i], b = k[i + 1], dx = b[0] - a[0], dz = b[2] - a[2], l = dx * dx + dz * dz, u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[2]) * dz) / l)), h = y - (a[1] + (b[1] - a[1]) * u);
      if (h > -0.25 && h < RIDE.high && Math.hypot(x - a[0] - dx * u, z - a[2] - dz * u) < RIDE.half) return true;
    }
    return false;
  };
  return { on,
    before(rig, head) { fell = -rig.velocity.y; rig.slick = on(rig.position.x + head.x, rig.position.y, rig.position.z + head.z); },
    after(rig, head, held = false) {
      if (fell < RIDE.from || held || rig.velocity.y > 1) return null; const x = rig.position.x + head.x, y = rig.position.y, z = rig.position.z + head.z;
      for (const p of pads) if (y - p[1] < RIDE.reach && y - p[1] > -0.4 && Math.hypot(x - p[0], z - p[2]) < p[3]) { rig.velocity.y = Math.min(RIDE.most, RIDE.plus + fell * RIDE.back); fell = 0; return p; }
      return null;
    } };
}
