// Movement test map (PURE data). Shared by rendering (arena.js) and physics.
// Floor (y = 0, hand-push like Gorilla Tag) + a long 22 m wide "swing street" running toward -z:
// the first two tall buildings face each other at the spawn, then more blocks of varied height
// with cross-street gaps, ~430 m in total, so you can chain swing after swing.

import { makeBox } from '../physics/collision.js';

/** Box from center-bottom (x, z), size (w, h, d), and lift above ground y0. */
const at = (x, z, w, h, d, y0 = 0) => makeBox(x - w / 2, y0, z - d / 2, x + w / 2, y0 + h, z + d / 2);

export const STREET_HALF_WIDTH = 11;

export function arenaBoxes() {
  const boxes = [
    at(-(STREET_HALF_WIDTH + 6), -30, 12, 45, 70), // west building: 12 wide, 45 tall, 70 long
    at(STREET_HALF_WIDTH + 6, -30, 12, 45, 70),    // east building
  ];
  // More blocks down the street (fixed pattern, no randomness): lengths 28–52 m, heights 24–62 m,
  // 12 m cross streets between blocks.
  let z = -65 - 12;
  for (let k = 0; z > -430; k++) {
    const len = 28 + (k * 17) % 25;
    const hW = 24 + (k * 23) % 39, hE = 24 + (k * 31 + 13) % 39;
    const zc = z - len / 2;
    boxes.push(at(-(STREET_HALF_WIDTH + 7), zc, 14, hW, len));
    boxes.push(at(STREET_HALF_WIDTH + 7, zc, 14, hE, len));
    z -= len + 12;
  }
  return boxes;
}
