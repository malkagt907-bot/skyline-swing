// Street and roof props (prefabs) + dressing of all roofs and alleys.
import { streetPrefabs } from './props/street.js';
import { roofPrefabs, dressPrefabs } from './props/roof.js';
import { dressAll } from './props/dress.js';
export function prefabs(w) { streetPrefabs(w); roofPrefabs(w); dressPrefabs(w); }
export function dress(w) { dressAll(w); }
