// Run before every publish:  node tools/stamp.mjs v14
// Writes the version into src/version.js and makes index.html load EVERY game file with ?v=<version>
// (import map). A new version = new file addresses, so no browser (Quest!) can reuse old cached files.
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
const ver = process.argv[2];
if (!/^v\d+$/.test(ver || '')) { console.error('usage: node tools/stamp.mjs v14'); process.exit(1); }
fs.writeFileSync('src/version.js', `// Build number: shown on the wrist HUD (first line) and on the start page, so you can see which
// version the headset is running. Set by tools/stamp.mjs (run it on every publish).
export const BUILD = '${ver}';
`);
// The big files get their own mark (a piece of their hash) in their address: sw.js keeps them, so a player downloads each only once and again only after it changed.
const BIG = ['assets/city/city.bin', 'assets/city/mid.bin', 'assets/city/near.bin', 'assets/city/npcs.bin', 'assets/cosmetics/cosmetics.glb', 'assets/cosmetics/cosmetics-far.bin', 'assets/cosmetics/monkey-shop.bin', 'assets/weapons/weapons.glb', 'assets/monkey.glb', 'assets/npcs/folk.bin'];
fs.writeFileSync('src/marks.js', '// Made by tools/stamp.mjs. Marks of the big files, for sw.js: marked(address of the file) gives the address to load.\nconst M = ' + JSON.stringify(Object.fromEntries(BIG.map((f) => [f.split('/').pop(), crypto.createHash('sha1').update(fs.readFileSync(f)).digest('hex').slice(0, 10)]))) + ";\n/** Bytes of these files, for the loading screen. */\nexport const SIZES = " + JSON.stringify(Object.fromEntries(BIG.map((f) => [f.split('/').pop(), fs.statSync(f).size]))) + ";\nexport const MARKS = M;\nexport const marked = (url) => { const u = String(url), m = M[u.split('?')[0].split('/').pop()]; return m ? u + (u.includes('?') ? '&' : '?') + 'k=' + m : u; };\n");
const files = [];
(function walk(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else if (p.endsWith('.js')) files.push('./' + p.replace(/\\/g, '/')); } })('src');
files.sort();
const imports = { three: 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js', 'three/addons/': 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/' };
// Every game file carries a mark made from what is in it: a changed file has a new address, all others stay on the headset (sw.js). v105: before, every start loaded all of them again.
const mark = (f) => crypto.createHash('sha1').update(fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')).digest('hex').slice(0, 10);
for (const f of files) imports[f] = `${f}?k=${mark(f)}`;
// What the start needs is asked for at once instead of file after file.
const need = new Set(); (function follow(f) { if (need.has(f)) return; need.add(f); for (const m of fs.readFileSync(f, 'utf8').matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*)'(\.[^']+\.js)'/g)) { const p = './' + path.posix.normalize(path.posix.join(path.posix.dirname(f), m[1])); if (fs.existsSync(p)) follow(p); } })('./src/main.js'); need.delete('./src/main.js'); need.delete('./src/city/baked.js');
const map = `<script type="importmap">\n${JSON.stringify({ imports }, null, 2).replace(/^/gm, '    ')}\n  </script>`;
let html = fs.readFileSync('index.html', 'utf8').replace(/\r\n/g, '\n');
html = html.replace(/\n  <link rel="modulepreload"[^>]*>/g, '').replace(/<script type="importmap">[\s\S]*?<\/script>/, () => map + ['three', ...need].map((f) => `\n  <link rel="modulepreload" href="${imports[f]}"${f === 'three' ? ' crossorigin' : ''}>`).join(''));
html = html.replace(/<script type="module" src="[^"]*"><\/script>/, `<script type="module" src="./src/main.js?v=${ver}&k=${mark('./src/main.js')}"></script>`);
fs.writeFileSync('index.html', html);
console.log(`stamped ${ver}: ${files.length} files`);
