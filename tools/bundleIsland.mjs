// Packs the island viewer into ONE html file that opens with a double click (no server, no internet).
//   node tools/bundleIsland.mjs [out.html]
// Every module becomes a data: address in the import map; relative imports are rewritten to those names. No extra packages needed.
import fs from 'node:fs'; import path from 'node:path';
const out = process.argv[2] || 'Jungle-City-Island.html', ROOT = process.cwd(), THREE = 'vendor/three-0.170.0.module.min.js', mods = new Map();
const IMPORT = /(\b(?:import|export)\b[^'"`;]*?\bfrom\s*|\bimport\s*\(\s*|^\s*import\s*)(['"])(\.{1,2}\/[^'"]+)\2/gm;
function load(file) {
  if (mods.has(file)) return; mods.set(file, '');
  const src = fs.readFileSync(path.join(ROOT, file), 'utf8');
  mods.set(file, src.replace(IMPORT, (_, a, q, rel) => { const f = path.posix.join(path.posix.dirname(file), rel); load(f); return `${a}${q}@isl/${f}${q}`; }));
}
const CITY = process.argv[3] === 'city', ENTRY = CITY ? 'src/city/viewer.js' : 'src/island/viewer.js'; load(ENTRY);
// The sounds go into the file too: citySounds.js asks for a file by name, here it gets it from a list.
if (mods.has('src/citySounds.js')) {
  const S = {}, dir = path.join(ROOT, 'sounds/city'); for (const f of fs.readdirSync(dir)) S[f] = `data:audio/${f.endsWith('.ogg') ? 'ogg' : 'mpeg'};base64,` + fs.readFileSync(path.join(dir, f)).toString('base64');
  const src = mods.get('src/citySounds.js'), at = /new URL\(`\.\.\/sounds\/city\/(.+?)`, import\.meta\.url\)/; if (!at.test(src)) throw new Error('citySounds.js loads its files in another way now: change this too');
  mods.set('src/citySounds.js', src.replace(at, (_, name) => `FILES[\`${name}\`]`) + `\nconst FILES = ${JSON.stringify(S)};\n`);
}
if (mods.has('src/windLoad.js')) {
  const src = mods.get('src/windLoad.js'), at = "new URL(`../sounds/wind2/wind-${n}.ogg`, import.meta.url)"; if (!src.includes(at)) throw new Error('windLoad.js loads its files in another way now: change this too');
  const W = Object.fromEntries(['soft', 'rush'].map((n) => [n, 'data:audio/ogg;base64,' + fs.readFileSync(path.join(ROOT, `sounds/wind2/wind-${n}.ogg`)).toString('base64')]));
  mods.set('src/windLoad.js', src.replace(at, () => 'WIND[n]') + `\nconst WIND = ${JSON.stringify(W)};\n`);
}
let extra = '';
// The monkeys' big data lies in the page as text, like the cosmetics.
if (mods.has('src/island/npcLoad.js')) {
  const src = mods.get('src/island/npcLoad.js'), at = "marked(new URL('../../assets/city/npcs.bin', import.meta.url))"; if (!src.includes(at)) throw new Error('npcLoad.js loads its file in another way now: change this too');
  mods.set('src/island/npcLoad.js', src.replace(at, () => "'data:application/octet-stream;base64,' + document.getElementById('npcs.bin').textContent"));
  extra += `<script type="text/plain" id="npcs.bin">${fs.readFileSync(path.join(ROOT, 'assets/city/npcs.bin')).toString('base64')}</script>\n`;
}
// The cosmetics of the mall: too big to go through the import map (that would pack them twice), so they lie in the page as text.
if (mods.has('src/city/lobby/cosmetics.js')) {
  const src = mods.get('src/city/lobby/cosmetics.js'), at = "new URL(`../../../assets/cosmetics/${name}`, import.meta.url)"; if (!src.includes(at)) throw new Error('cosmetics.js loads its files in another way now: change this too');
  mods.set('src/city/lobby/cosmetics.js', src.replace(at, () => "'data:application/octet-stream;base64,' + document.getElementById(name).textContent"));
  for (const f of ['cosmetics.glb', 'cosmetics-far.bin', 'monkey-shop.bin']) extra += `<script type="text/plain" id="${f}">${fs.readFileSync(path.join(ROOT, 'assets/cosmetics', f)).toString('base64')}</script>\n`;
}
const url = (s) => 'data:text/javascript;base64,' + Buffer.from(s).toString('base64'), imports = { three: url(fs.readFileSync(path.join(ROOT, THREE), 'utf8')) };
for (const [f, s] of mods) imports['@isl/' + f] = url(s);
let html = fs.readFileSync(path.join(ROOT, CITY ? 'city.html' : 'island.html'), 'utf8'); const n = html.length;
html = html.replace(/<script type="importmap">[\s\S]*?<\/script>/, () => `<script type="importmap">${JSON.stringify({ imports })}</script>`)
  .replace(/<script type="module" src="[^"]*viewer\.js"><\/script>/, () => `${extra}<script type="module">import "@isl/${ENTRY}";</script>`);
if (html.length < n + 100000 || html.includes('viewer.js"></script>')) throw new Error('island.html does not look as expected');
fs.writeFileSync(out, html); console.log(`${out}: ${mods.size} modules, ${(html.length / 1048576).toFixed(1)} MB`);
