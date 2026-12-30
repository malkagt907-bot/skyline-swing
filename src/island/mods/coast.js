// Coast, sea and sky: the parts live in ./coast/.
import { buildBeach, dressBeach } from './coast/beach.js';
import { buildWall } from './coast/wall.js';
import { buildPad, buildIslet } from './coast/pad.js';
import { buildCliffs } from './coast/cliffs.js';
import { sea } from './coast/sea.js';
import { sky } from './coast/sky.js';
export function build(w) { buildBeach(w); buildWall(w); buildPad(w); w.custom(sky); w.custom(sea); }
export function dress(w) { buildIslet(w); buildCliffs(w); dressBeach(w); }
