// The bazooka at the floor throws you up (PURE; switch rocketJump, v116, the user's wish). Away from the explosion, mostly upwards, the closer the stronger. It hurts nobody and comes within a tenth of a second, not in one picture.
//   startBlast(at, chest, vel, V) → { x, y, z, t } to hand to blastStep every physics step, or null when it is too far away
export function startBlast(at, chest, vel, V) {
  const x = chest.x - at.x, y = chest.y - at.y, z = chest.z - at.z, d = Math.hypot(x, y, z), k = Math.min(1, Math.max(0, V.blastFull - d / V.blastReach)); if (k <= 0) return null;
  const s = V.blastSpeed * k, l = Math.hypot(x, z) || 1, up = Math.max(V.blastUp, y / (d || 1)), side = Math.sqrt(Math.max(0, 1 - up * up)) * Math.min(1, l);
  const want = { x: vel.x + x / l * s * side, y: Math.max(vel.y, 0) + s * up, z: vel.z + z / l * s * side }, n = Math.hypot(want.x, want.y, want.z), c = n > V.blastMost ? V.blastMost / n : 1;      // what you were falling is gone; never faster than blastMost
  return { x: want.x * c - vel.x, y: want.y * c - vel.y, z: want.z * c - vel.z, t: 0 };
}
/** Adds its share of the push in this step. False = done. */
export function blastStep(b, vel, V, dt) { const u = (t) => Math.min(1, t / V.blastTime), k = u(b.t + dt) - u(b.t); b.t += dt; vel.x += b.x * k; vel.y += b.y * k; vel.z += b.z * k; return b.t < V.blastTime; }
