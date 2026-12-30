// Loads the two wind files and starts the wind (windReal.js). Used by the game (audio.js) and by the city page (city/viewer.js).
import { CONFIG } from './config.js';
import { createRealWind } from './windReal.js';

/** Both files as raw data. A file that fails only means: no wind. */
export const loadWind = () => {
  const files = Promise.all(['soft', 'rush'].map((n) => fetch(new URL(`../sounds/wind2/wind-${n}.ogg`, import.meta.url))
    .then((r) => { if (!r.ok) throw new Error(`wind-${n}`); return r.arrayBuffer(); })));
  files.catch(() => {});
  return files;
};
/** Decodes them and starts the wind, silent. → update(speed in m/s) for every frame, or null. */
export async function startWind(files, ctx, out) {
  try { const [soft, rush] = await Promise.all((await files).map((d) => ctx.decodeAudioData(d))); return createRealWind(ctx, out, soft, rush, CONFIG.audio.wind); }
  catch { return null; }
}
