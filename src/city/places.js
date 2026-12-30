// Places for the "Go to" menu and camera spots for pictures. [name, [x, y, z, look x, y, z], flying?]
import { SPAWN, PLAZA, PLAZAS, GARDENS, SITES, deckY } from './layout.js';
import { STATIONS, PY } from './railPlan.js';
import { LOBBY, MALL, START } from './lobby/plan.js';
export const SPOTS = [['Whole city', [-430, 520, 1050, 0, 0, 0]]];
const T = SITES[0], S = STATIONS[1], at = (s, u, v) => [s.x + s.tx * u + s.tz * v, PY, s.z + s.tz * u - s.tx * v];
/** The game starts here: in the lobby, right in front of the mall (user, v105). The big portal to the city is behind you. */
export const HOME = ['Lobby', [24, LOBBY.y, 2.5, 50, LOBBY.y + 4, 2.5]];
export const WALK = [
  HOME,
  ['Big portal', [START[0], LOBBY.y + START[1], START[2], START[3], LOBBY.y + START[4], START[5]]],
  ['Mall mirror', [MALL.x - MALL.r + 6, LOBBY.y + 5, MALL.z, MALL.x - MALL.r + 1, LOBBY.y + 6.4, MALL.z]],
  ['Playground', [-22, LOBBY.y, 0, -60, LOBBY.y + 3, 1]],
  ['Learning trail', [-15.8, LOBBY.y, 46, -40, LOBBY.y + 2, 46]],
  ['Swing canyon', [0, LOBBY.y, -16, 0, LOBBY.y + 6, -40]],
  ['Start roof', [SPAWN.x, SPAWN.y, SPAWN.z, -60, 60, -200]],
  ['Fly over the city', [-430, 300, 1500, 0, 20, 500], true],
  ['Park meadow', [34, 0.5, 118, -60, 14, -60]],
  ['Climbing trees', [-20, 0.5, 34, -34, 9, 14]],
  ['Lake pavilion', [-60, 0.6, -50, 90, 20, -200]],
  ['Waterfall', [70, 0.4, -84, 92, 4, -124]],
  ['Fountain square', [PLAZA.x, 0.3, PLAZA.z + 20, PLAZA.x + 10, 40, PLAZA.z - 60]],
  ['South towers', [PLAZAS[1].x, 0.3, PLAZAS[1].z + 20, PLAZAS[1].x + 10, 40, PLAZAS[1].z - 60]],
  ['South garden', [GARDENS[4].x + 14, 0.3, GARDENS[4].z + 4, GARDENS[4].x, 5, GARDENS[4].z]],
  ['Train station', [...at(S, 4, 6), S.x - 60, 14, -120]],
  ['Shopping street', [-36, 0.3, 215.6, -90, 7, 212]],
  ['Between the towers', [-50, 0.3, -311.5, 50, 60, -300]],
  ['Top of the steel tower', [T.x + 6, 97.1, T.z + 6, 0, 20, 0]],
  ['Building site', [SITES[2].x - 38, 0.3, SITES[2].z1 - 16.2, SITES[2].x, 12, SITES[2].z - 10]],
  ['Beach', [-606, -0.4, 34, -640, 3, -120]],
  ['Harbour', [592, 0.3, -60, 640, 14, -190]],
  ['Boat piers', [640, 0.3, 150, 560, 30, -100]],
  ['Big bridge', [-880, deckY(286) + 0.3, 192.6, -500, 60, 100]],
];
