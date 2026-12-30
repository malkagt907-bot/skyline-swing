// Packs all cosmetics and the monkey into ONE page that opens with a double click:
// node tools/cosmetics/gallery.mjs <path to monkey.glb> → Cosmetics-Gallery.html
import fs from 'node:fs';
const b64 = (f) => fs.readFileSync(f).toString('base64');
let h = fs.readFileSync('tools/cosmetics/gallery.html', 'utf8');
const put = (mark, text) => { if (h.split(mark).length !== 2) throw new Error('mark not found once: ' + mark); h = h.replace(mark, () => text); };
put('/*THREE*/', 'data:text/javascript;base64,' + b64('vendor/three-0.170.0.module.min.js'));
put('/*INFO*/[]', JSON.stringify(JSON.parse(fs.readFileSync('assets/cosmetics/cosmetics.json', 'utf8'))));
put('/*GLB*/', b64('assets/cosmetics/cosmetics.glb'));
put('/*HAND*/{}', fs.readFileSync('tools/cosmetics/hand.json', 'utf8'));
put('/*MONKEY*/', b64(process.argv[2]));
fs.writeFileSync('Cosmetics-Gallery.html', h);
console.log('Cosmetics-Gallery.html', (h.length / 1048576).toFixed(1), 'MB');
