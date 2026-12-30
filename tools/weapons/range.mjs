// Packs the test range into ONE page that opens with a double click: node tools/weapons/range.mjs → Weapons-Range.html
import fs from 'node:fs';
const read = (f) => fs.readFileSync(f, 'utf8'), b64 = (f) => fs.readFileSync(f).toString('base64');
const names = { './specs.js': 'w/specs', './combat.js': 'w/combat', './vec.js': 'w/vec', '../physics/collision.js': 'w/collision' };
const mod = (f) => 'data:text/javascript;base64,' + Buffer.from(read(f).replace(/from '(\.[^']+)'/g, (_, p) => { if (!names[p]) throw new Error('unknown import ' + p); return `from '${names[p]}'`; })).toString('base64');
const imports = { three: 'data:text/javascript;base64,' + b64('vendor/three-0.170.0.module.min.js'), 'w/vec': mod('src/physics/vec.js'), 'w/collision': mod('src/physics/collision.js') }; for (const n of ['specs', 'combat', 'fx', 'sounds']) imports['w/' + n] = mod(`src/weapons/${n}.js`);
let h = read('tools/weapons/range.html'); const put = (mark, text) => { if (h.split(mark).length !== 2) throw new Error('mark not found once: ' + mark); h = h.replace(mark, () => text); };
put('/*RANGE*/', read('tools/weapons/range.js')); put('/*IMPORTS*/{}', JSON.stringify(imports)); put('/*INFO*/[]', JSON.stringify(JSON.parse(read('assets/weapons/weapons.json')))); put('/*NPCS*/[]', read('tools/weapons/npcs.json')); put('/*GLB*/', b64('assets/weapons/weapons.glb'));
fs.writeFileSync('Weapons-Range.html', h); console.log('Weapons-Range.html', (h.length / 1048576).toFixed(1), 'MB');
