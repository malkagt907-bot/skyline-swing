// Writes the layout of one art zone (CONFIG.city.art[name]) as JSON for the Blender build script
// (tools/blender/build.py): the buildings and the street-level props / trees / slabs the model must
// re-draw in the same spots. Usage: node tools/exportArtZone.mjs arrival out.json
import fs from 'node:fs';
import { CONFIG } from '../src/config.js';
import { generateCity } from '../src/world/cityGen.js';
import { artZoneSplit } from '../src/world/artZones.js';

const [name = 'arrival', file = 'zone.json'] = process.argv.slice(2);
const zone = CONFIG.city.art.find((z) => z.name === name);
const c = generateCity(CONFIG.city), s = c.spawn;
const { replaced } = artZoneSplit(c, zone);
const bx = (o) => [o.min.x, o.min.y, o.min.z, o.max.x, o.max.y, o.max.z].map((v) => +v.toFixed(3));
const [x0, z0, x1, z1] = zone.rect;
const block = c.blocks.find((b) => b.x0 >= x0 - 1 && b.x1 <= x1 + 1 && b.z0 >= z0 - 1 && b.z1 <= z1 + 1);
const sp = c.buildings.find((b) => Math.abs((b.min.x + b.max.x) / 2 - s.x) < 1 && b.max.y === s.y);
const out = {
  R: { x0, z0, x1, z1 }, block, spawn: s, spawnBox: bx(sp), sidewalk: CONFIG.city.sidewalk, portal: c.portal,
  buildings: replaced.buildings.map((b) => ({ box: bx(b), color: b.color, style: b.style })),
  props: replaced.props.map((p) => ({ box: bx(p), color: p.color })),
  deco: replaced.deco.map((p) => ({ box: bx(p), color: p.color })),
  cyls: replaced.cyls, trees: replaced.trees, slabs: replaced.slabs.filter((q) => q.y0 > 1),
};
fs.writeFileSync(file, JSON.stringify(out));
console.log(name, Object.fromEntries(Object.entries(out).filter(([, v]) => Array.isArray(v)).map(([k, v]) => [k, v.length])));
