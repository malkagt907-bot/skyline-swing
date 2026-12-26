// Reads what the city really looks like from what is drawn in the game (PURE, no three.js): the colour of every house, and everything that is
// painted on the ground (pavements, middle lines, crossings). So the map always fits the city that is there. Used once, when the map is first shown.

const at = (x, y, z) => `${Math.round(x * 5)},${Math.round(y * 5)},${Math.round(z * 5)}`;
/** Returns { houses: [colour | null per box], ground: [[x0, z0, x1, z1, colour], ...] in the order they were made }. Colours are 0xrrggbb. */
export function readCity(scene, boxes) {
  const byPlace = new Map(), ground = [];
  scene.traverse((o) => {
    if (!o.isInstancedMesh || !o.instanceColor) return;
    const M = o.instanceMatrix.array, C = o.instanceColor.array;
    for (let i = 0; i < o.count; i++) {   // unit boxes standing on their foot, never turned
      const a = i * 16, w = M[a], h = M[a + 5], l = M[a + 10], x = M[a + 12], y = M[a + 13], z = M[a + 14], color = toHex(C[i * 3], C[i * 3 + 1], C[i * 3 + 2]);
      if (h < 0.1 && y < 0.1) ground.push([x - w / 2, z - l / 2, x + w / 2, z + l / 2, color]); else byPlace.set(at(x, y, z), color);
    }
  });
  ground.sort((a, b) => (b[2] - b[0]) * (b[3] - b[1]) - (a[2] - a[0]) * (a[3] - a[1]));   // big ones (pavements) lie under small ones (lines)
  return { houses: boxes.map((b) => byPlace.get(at((b.min.x + b.max.x) / 2, b.min.y, (b.min.z + b.max.z) / 2)) ?? null), ground };
}
const srgb = (v) => Math.round(255 * Math.min(1, Math.max(0, v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)));   // three.js keeps colours linear
const toHex = (r, g, b) => srgb(r) << 16 | srgb(g) << 8 | srgb(b);
