// Builds the big city once and stores the answers of its two slow searches in src/city/baked.js (see src/city/bake.js). Run it after every change of the city, before packing.
//   node tools/bakeCity.mjs
import fs from 'node:fs'; import zlib from 'node:zlib'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const OUT = 'src/city/baked.js', at = (f) => pathToFileURL(path.resolve(f)); fs.writeFileSync(OUT, 'export const BAKED = null;\n');
const { CityWorld } = await import(at('src/city/world.js')), { plan } = await import(at('src/city/modules.js')), { pack } = await import(at('src/city/bake.js'));
const w = new CityWorld(); w.data.bake = true; w.run(plan()); if (w.errors) { console.error(w.errors.join('\n')); process.exit(1); }
const o = pack(w), z = (a) => zlib.deflateSync(Buffer.from(Int32Array.from(a).buffer), { level: 9 }).toString('base64');
fs.writeFileSync(OUT, `// Made by tools/bakeCity.mjs, do not edit.
const open = async (s) => { const t = atob(s), b = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) b[i] = t.charCodeAt(i); return new Int32Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()); };
const [spots, lifts] = await Promise.all([open('${z(o.spots)}'), open('${z(o.lifts)}')]);
export const BAKED = { spotSum: '${o.spotSum}', liftSum: '${o.liftSum}', spots, lifts };
`); console.log(OUT, (fs.statSync(OUT).size / 1024).toFixed(0) + ' KB', w.data.spots.found.length + ' searches');
const { spawnSync } = await import('node:child_process'); process.exit(spawnSync(process.execPath, ['--max-old-space-size=6000', 'tools/packCity.mjs'], { stdio: 'inherit' }).status);
