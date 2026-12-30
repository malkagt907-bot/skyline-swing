// From where the pictures in the portals are taken, in the order of picOf() in plan.js: [x, y, z, look x, y, z]. Only used by tools/lobbyPics.mjs.
import { SPAWN, PLAZA, PLAZAS, SITES } from '../layout.js';
import { STATIONS, PY } from '../railPlan.js';
import { LOBBY, START } from './plan.js';
const S = STATIONS[1], T = SITES[2], P = PLAZAS[1];
export const VIEWS = [
  [SPAWN.x + 4, SPAWN.y + 9, SPAWN.z + 6, -40, 34, -200],
  [34, 5, 118, -30, 6, 20],
  [PLAZA.x + 6, 6, PLAZA.z + 34, PLAZA.x, 42, PLAZA.z - 60],
  [-604, 3.5, 60, -640, 2, -60],
  [P.x - 8, 6, P.z + 36, P.x + 4, 46, P.z - 60],
  [596, 9, -50, 660, 6, 60],
  [S.x + S.tx * 24, PY + 3.2, S.z + S.tz * 24, S.x - S.tx * 20, PY + 1, S.z - S.tz * 20],
  [T.x - 40, 14, T.z1 + 12, T.x, 14, T.z],
  [START[0], LOBBY.y + 2.6, START[2] + 0.4, 0, LOBBY.y + 3.4, 0],
];
