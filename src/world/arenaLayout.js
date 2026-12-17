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
  boxes.push(...playgroundBoxes());   // v44: appended AFTER the street (street boxes keep their places and order)
  return boxes;
}

/**
 * v44 test playground (user 2026-12-17: "add more builds so it will be better for me to check"). BEHIND the spawn
 * (turn around: +z), so the 430 m street and every test on it stay exactly as they were. Each piece is for checking
 * one kind of move:
 *  • ROOF STEPS (x 0): 4 roofs in a row going down 44 → 32 → 20 → 9 m — pull from a roof down onto the next one.
 *  • ALLEY (x 30–66): two 56 m towers 6 m apart + a skybridge between them at 30 m — tight swings, swing under it.
 *  • PLAZA (x −30…−66): 4 towers (45–70 m) round an 18 m square — turns, switching direction, corner swings.
 *  • LONE TOWER (x 40, z 125): 85 m, nothing near — swing round it in circles.
 *  • LOW BLOCKS (x −40…0, z 120–160): a 7 m warehouse, a 14 m block and a 3 m wall — low webs, floor pulls, skims.
 */
export function playgroundBoxes() {
  return [
    at(0, 28, 16, 44, 16), at(0, 53, 16, 32, 16), at(0, 78, 16, 20, 16), at(0, 103, 16, 9, 16),   // roof steps
    at(38, 45, 16, 56, 40), at(60, 45, 16, 56, 40), at(49, 45, 6, 3, 6, 30),                        // alley + skybridge
    at(-60, 50, 12, 50, 12), at(-30, 50, 12, 62, 12), at(-60, 80, 12, 45, 12), at(-30, 80, 12, 70, 12), // plaza
    at(40, 125, 14, 85, 14),                                                                          // lone tower
    at(-40, 130, 30, 7, 20), at(-8, 150, 20, 14, 14), at(-30, 160, 40, 3, 1),                        // low blocks
  ];
}
