// v28: the v27 ("legacy") web system, kept whole and still tested: webModel 'legacy' with v27's
// gravity and Gorilla push (V27_FEEL), exactly what config.js switches to when webModel is 'legacy'.
import { CONFIG, V27_FEEL } from '../src/config.js';
export const LEGACY27 = { ...CONFIG, webModel: 'legacy', ...V27_FEEL };
