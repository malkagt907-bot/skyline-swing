// Packs src/island/npcData.js (33 MB of text) for the game: src/island/npcList.js (small: names, movements, sizes) + assets/city/npcs.bin (shapes, movements, pictures).
//   node tools/packNpcs.mjs        run it again after tools/bakeNpcs.mjs
import fs from 'node:fs'; import zlib from 'node:zlib'; import { NPCS } from '../src/island/npcData.js'; import { shuffle, FIELDS } from '../src/island/npcPack.js';
const bytes = (s) => { const b = Buffer.from(s, 'base64'); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); }, parts = []; let at = 0;
const put = (b) => { parts.push(b); const r = [at, b.length]; at += b.length; return r; }, small = (list) => put(zlib.deflateSync(Buffer.concat(list), { level: 9 }));
const list = NPCS.map(({ pose, tex, lods, ...n }) => {
  const raw = zlib.inflateSync(Buffer.from(pose, 'base64')), q = new Uint16Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length));
  return { ...n, pose: small([shuffle(q, n.cols * 4)]), tex: tex ? put(Buffer.from(tex, 'base64')) : null, mesh: small(lods.flatMap((l) => FIELDS.filter(([k]) => l[k]).map(([k, s, T]) => shuffle(new T(bytes(l[k])), s)))),
    lods: lods.map(({ tris, ...l }) => ({ tris, ...Object.fromEntries(Object.entries(l).map(([k, v]) => { const f = FIELDS.find(([x]) => x === k); if (!f && typeof v === 'string') throw new Error('unknown field ' + k); return [k, f ? bytes(v).byteLength : v]; })) })) };
});
fs.writeFileSync('assets/city/npcs.bin', Buffer.concat(parts)); fs.writeFileSync('src/island/npcList.js', '// Made by tools/packNpcs.mjs from npcData.js. Do not edit by hand. pose, tex, mesh = [place, length] in assets/city/npcs.bin.\nexport const NPCS = ' + JSON.stringify(list) + ';\n');
console.log('npcs.bin', (at / 1e6).toFixed(2), 'MB; npcList.js', (fs.statSync('src/island/npcList.js').size / 1e3).toFixed(0), 'kB');
