// Movement test map (PURE data). Shared by rendering (arena.js) and physics.
// Floor (y = 0, hand-push like Gorilla Tag) + two tall buildings facing each other across a
// 22 m "street", for web-swinging down the street.

import { makeBox } from '../physics/collision.js';

/** Box from center-bottom (x, z), size (w, h, d), and lift above ground y0. */
const at = (x, z, w, h, d, y0 = 0) => makeBox(x - w / 2, y0, z - d / 2, x + w / 2, y0 + h, z + d / 2);

export const STREET_HALF_WIDTH = 11;

export function arenaBoxes() {
  return [
    at(-(STREET_HALF_WIDTH + 6), -30, 12, 45, 70), // west building: 12 wide, 45 tall, 70 long
    at(STREET_HALF_WIDTH + 6, -30, 12, 45, 70),    // east building
  ];
}
