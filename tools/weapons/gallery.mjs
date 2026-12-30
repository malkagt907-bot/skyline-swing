// Packs all weapons into ONE page that opens with a double click: node tools/weapons/gallery.mjs → Weapons-Gallery.html
import fs from 'node:fs';
const b64 = (f) => fs.readFileSync(f).toString('base64');
let h = fs.readFileSync('tools/weapons/gallery.html', 'utf8');
const put = (mark, text) => { if (h.split(mark).length !== 2) throw new Error('mark not found once: ' + mark); h = h.replace(mark, () => text); };
put('/*THREE*/', 'data:text/javascript;base64,' + b64('vendor/three-0.170.0.module.min.js'));
put('/*INFO*/[]', JSON.stringify(JSON.parse(fs.readFileSync('assets/weapons/weapons.json', 'utf8'))));
put('/*GLB*/', b64('assets/weapons/weapons.glb'));
fs.writeFileSync('Weapons-Gallery.html', h);
console.log('Weapons-Gallery.html', (h.length / 1048576).toFixed(1), 'MB');
