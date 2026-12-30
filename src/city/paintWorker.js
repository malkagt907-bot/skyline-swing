// Paints the city's pictures beside the main program while that builds the houses (see view.js, startPaint). It gets { size }, gives { size, data, grain, names }.
import './paint/index.js'; import { PAINTERS } from './paint/index.js';
import { TILE_NAMES } from '../island/tiles.js'; import { paintTiles } from '../island/textures.js'; import { paintClouds } from '../island/mods/coast/sky.js'; import { paintGrain } from './grain.js';
onmessage = ({ data: { size } }) => { const p = paintTiles(size, PAINTERS), grain = paintGrain(), clouds = paintClouds(); postMessage({ clouds, size: p.size, data: p.data, grain, names: TILE_NAMES.join() }, [p.data.buffer, grain.data.buffer, clouds.buffer]); };
