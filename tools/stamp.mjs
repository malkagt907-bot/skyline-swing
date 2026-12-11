// Run before every publish:  node tools/stamp.mjs v14
// Writes the version into src/version.js and makes index.html load EVERY game file with ?v=<version>
// (import map). A new version = new file addresses, so no browser (Quest!) can reuse old cached files.
import fs from 'fs';
import path from 'path';
const ver = process.argv[2];
if (!/^v\d+$/.test(ver || '')) { console.error('usage: node tools/stamp.mjs v14'); process.exit(1); }
fs.writeFileSync('src/version.js', `// Build number: shown on the wrist HUD (first line) and on the start page, so you can see which
// version the headset is running. Set by tools/stamp.mjs (run it on every publish).
export const BUILD = '${ver}';
`);
const files = [];
(function walk(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else if (p.endsWith('.js')) files.push('./' + p.replace(/\\/g, '/')); } })('src');
files.sort();
const imports = { three: 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js', 'three/addons/': 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/' };
for (const f of files) imports[f] = `${f}?v=${ver}`;
const map = `<script type="importmap">\n${JSON.stringify({ imports }, null, 2).replace(/^/gm, '    ')}\n  </script>`;
let html = fs.readFileSync('index.html', 'utf8').replace(/\r\n/g, '\n');
html = html.replace(/<script type="importmap">[\s\S]*?<\/script>/, map);
html = html.replace(/<script type="module" src="[^"]*"><\/script>/, `<script type="module" src="./src/main.js?v=${ver}"></script>`);
fs.writeFileSync('index.html', html);
console.log(`stamped ${ver}: ${files.length} files`);
