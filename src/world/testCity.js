// v73 test city (PURE data; user: "for the test map, give me more builds to play on … so I can actually cut … have streets and stuff").
// Six columns × six rows of blocks: five avenues (22 m wide, running toward −z, the middle one starts at the spawn) crossed by streets 20 m wide,
// so you can cut left and right at every corner. Only for testing the movement: the real island map comes later.
// The old street (arenaLayout.js) stays as it is: the older tests and ?mode=v27 use it.
//  • start (rows 1–2)            45 m roofs, like the old street
//  • down the middle             heights go up and down, so you can drop off roofs and climb
//  • tall corner (left, far)     60–85 m towers: big circles
//  • low corner (right, near)    12–20 m: roof hopping, floor pulls
//  • plaza (second row right)    an open square with four thin towers
//  • landmark (row 4, left)      one 110 m tower, seen from everywhere
//  • sky bridges                 two over the first cross street, one over an avenue: swing under them, or onto them
//  • behind the spawn            the v44 playground (roof steps, alley, plaza, lone tower)
import { makeBox } from '../physics/collision.js';
import { playgroundBoxes } from './arenaLayout.js';

export const AVENUE = 22, STREET = 20, BLOCK_W = 40, BLOCK_L = 52, COLS = 6, ROWS = 6, START_Z = 5;
const PX = BLOCK_W + AVENUE, PZ = BLOCK_L + STREET;
/** Middle of avenue k (−2 … 2) and of cross street r (1 … ROWS−1; between row r and row r + 1). */
export const avenueX = (k) => k * PX;
export const streetZ = (r) => START_Z - r * PZ + STREET / 2;
/** The four edges of block column c (0 … 5), row r (0 … 5). */
export const block = (c, r) => ({ x0: (c - COLS / 2) * PX + AVENUE / 2, x1: (c - COLS / 2) * PX + AVENUE / 2 + BLOCK_W, z1: START_Z - r * PZ, z0: START_Z - r * PZ - BLOCK_L });

const wobble = (c, r, k) => ((c * 37 + r * 61 + k * 23) % 29) / 28;   // fixed pattern, no randomness
export function cityBoxes() {
  const out = [], add = (x0, z0, x1, z1, h, y0 = 0) => out.push(makeBox(x0, y0, z0, x1, y0 + h, z1));
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const { x0, x1, z0, z1 } = block(c, r), inner = c === 2 || c === 3, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
    if (c === 4 && r === 1) { for (const [x, z] of [[x0, z0], [x1 - 9, z0], [x0, z1 - 9], [x1 - 9, z1 - 9]]) add(x, z, x + 9, z + 9, 38 + 8 * wobble(c, r, x > mx ? 1 : 0)); continue; }   // plaza
    if (c === 1 && r === 3) { add(x0, z0, x1, z1, 22); add(mx - 9, mz - 9, mx + 9, mz + 9, 88, 22); continue; }                                                   // landmark
    const low = c >= 4 && r <= 2, tall = c <= 1 && r >= 3, base = r < 2 && inner ? 45 : low ? 12 : tall ? 60 : 26, span = r < 2 && inner ? 0 : low ? 8 : tall ? 25 : 30;
    const h = (k) => Math.round(base + span * wobble(c, r, k));
    if ((c + r) % 3 === 1 && !(r < 2 && inner)) { add(x0, z0, mx - 3, z1, h(0)); add(mx + 3, z0, x1, z1, h(1)); }                                                // two houses, a 6 m alley between them
    else if ((c + r) % 3 === 2) { add(x0, z0, x1, mz, h(0)); add(x0, mz, x1, z1, h(1)); }                                                                       // two houses, one roof higher
    else add(x0, z0, x1, z1, h(0));
    if (!low) add(mx - 14, mz - 11, mx - 9, mz - 6, 5, h(0));                                                                                                   // a water tank to web
  }
  const s1 = streetZ(1), b2 = block(2, 0), b3 = block(3, 0);
  add(b2.x0 + 14, s1 - 10, b2.x0 + 20, s1 + 10, 3, 30); add(b3.x0 + 20, s1 - 10, b3.x0 + 26, s1 + 10, 3, 30);                                                    // over the first cross street, left and right
  add(-11, streetZ(3) + 24, 11, streetZ(3) + 30, 3, 24);                                                                                                        // over the middle avenue
  return [...out, ...playgroundBoxes()];
}
