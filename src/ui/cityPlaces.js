// The names on the map for the test city (PURE data). Another city hands its own list to createMap: { name, x, z, big?, start? } in metres.
import { block } from '../world/testCity.js';
const mid = (c, r) => { const b = block(c, r); return { x: (b.x0 + b.x1) / 2, z: (b.z0 + b.z1) / 2 }; };
export const cityPlaces = (spawn) => [
  { name: 'Start', x: spawn.x, z: spawn.z, start: true, big: true },
  { name: 'Big Tower', ...mid(1, 3), z: block(1, 3).z1, big: true },
  { name: 'Plaza', ...mid(4, 1), big: true },
  { name: 'Skyscrapers', x: mid(0, 4).x + 31, z: mid(0, 4).z },
  { name: 'Low Roofs', x: mid(4, 2).x + 31, z: mid(4, 2).z },
  { name: 'Playground', x: 0, z: 100 },
];
