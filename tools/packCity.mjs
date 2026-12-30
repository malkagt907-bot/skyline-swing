// Stores the finished city for the game: assets/city/city.bin + near.bin (src/city/ready.js). tools/bakeCity.mjs calls it; by itself: node --max-old-space-size=6000 tools/packCity.mjs
import fs from 'node:fs'; import zlib from 'node:zlib'; import { finished } from './finishedCity.mjs';
const { city, mid, near, w } = finished(), z = (b) => zlib.deflateSync(b, { level: 9 }); fs.writeFileSync('assets/city/city.bin', z(city)); fs.writeFileSync('assets/city/mid.bin', mid); fs.writeFileSync('assets/city/near.bin', near);
console.log('city.bin', (fs.statSync('assets/city/city.bin').size / 1e6).toFixed(2), 'MB, mid.bin', (mid.length / 1e6).toFixed(2), 'MB, near.bin', (near.length / 1e6).toFixed(2), 'MB,', w.boxes.length, 'boxes');
