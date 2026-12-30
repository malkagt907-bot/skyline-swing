// Builds the city completely, as the headset used to, and gives what goes into the two files. Used by tools/packCity.mjs and tests/readyCity.test.js.
import zlib from 'node:zlib';
import { CityWorld, SHADE, SHADE_STEP, throwsShade } from '../src/city/world.js'; import { plan } from '../src/city/modules.js'; import { BAKED } from '../src/city/baked.js';
import { packCity, joinCity } from '../src/city/ready.js'; import { cityLights } from '../src/city/lamps.js'; import { heights, nearDark, darkPicture } from '../src/island/shadeHeights.js';
export function finished() {
  const w = new CityWorld(); w.run(plan()); if (w.errors) throw new Error(w.errors.join('\n')); if (!BAKED || BAKED.spotSum !== w.data.spotSum || BAKED.liftSum !== w.data.liftSum) throw new Error('run tools/bakeCity.mjs: the city was changed');
  const shade = heights(throwsShade(w), SHADE_STEP, SHADE), dark = darkPicture(nearDark(shade.H, shade.W, shade.D, SHADE_STEP), shade.W, shade.D), glow = cityLights(w, w.data.lights || []), p = packCity(w, { shade, dark, glow, spots: BAKED.spots });
  const file = (l) => { let at = 0; return Buffer.concat(l.map(({ parts, head }) => { const b = zlib.deflateSync(Buffer.concat(parts), { level: 9 }); head.at = at; head.n = b.length; at += b.length; return b; })); }, mid = file(p.away.mid), near = file(p.away.near); return { w, p, mid, near, city: joinCity(p) };
}
