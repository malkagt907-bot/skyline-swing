// Makes sounds/all-sounds.html: the listening page with every sound inside it, so it opens with a double click,
// no server needed. Run: node sounds/build-page.cjs
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8').replace(/\r\n/g, '\n');
const files = {};
const add = (f) => { files[f] = `data:audio/${f.endsWith('.ogg') ? 'ogg' : 'mpeg'};base64,` + fs.readFileSync(path.join(__dirname, f)).toString('base64'); };
['web-shot.mp3', 'wind.mp3'].forEach(add);
for (const dir of ['fx', 'city']) fs.readdirSync(path.join(__dirname, dir)).forEach((n) => add(`${dir}/${n}`));
// the game's sound code, joined into one script (imports and exports taken out)
const code = ['src/config.js', 'src/audioLoop.js', 'src/audioWind.js', 'src/audio.js']
  .map((f) => read(f).replace(/^import [^\n]*\n/gm, '').replace(/^export /gm, '')).join('\n');
const plain = code.replace('new URL(`../sounds/${name}`, import.meta.url)', "'sounds/' + name");
if (plain === code) throw new Error('audio.js changed: update build-page.cjs');
const embed = `<script>
const SOUND_FILES = ${JSON.stringify(files)};
const realFetch = window.fetch.bind(window);
window.fetch = (u) => { const s = String(u), key = Object.keys(SOUND_FILES).find((k) => s === k || s.endsWith('/' + k)); return realFetch(key ? SOUND_FILES[key] : u); };
</script>
`;
let page = read('sounds/listen.html');
const imp = "import { createAudio } from '../src/audio.js';\n";
if (!page.includes(imp) || !page.includes('<script>')) throw new Error('listen.html changed: update build-page.cjs');
page = page.replace('<script>', () => embed + '<script>').replace(imp, () => plain + '\n');
fs.writeFileSync(path.join(__dirname, 'all-sounds.html'), page);
console.log(Object.keys(files).length, 'sounds,', (page.length / 1e6).toFixed(1), 'MB');
