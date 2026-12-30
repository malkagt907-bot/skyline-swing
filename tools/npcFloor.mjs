// How far the lowest point of every monkey pose hangs below its own ground, in millimetres → src/island/npcFloor.js. Run again when npcData.js changes.
//   node tools/npcFloor.mjs
import fs from 'node:fs'; import zlib from 'node:zlib'; import { NPCS } from '../src/island/npcData.js';
const half = (h) => { const s = h >> 15 ? -1 : 1, e = (h >> 10) & 31, f = h & 1023; return e ? s * (1 + f / 1024) * 2 ** (e - 15) : s * f * 2 ** -24; }, B = (s) => Buffer.from(s, 'base64'), out = {};
for (const n of NPCS) {
  if (n.tool) continue; const raw = zlib.inflateSync(B(n.pose)), P = new Uint16Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length)), L = n.lods[1], q = B(L.pos), pos = new Int16Array(q.buffer.slice(q.byteOffset, q.byteOffset + q.length)), bone = B(L.bone), wei = B(L.wei), row = [];
  for (let r = 0; r < n.rows; r++) { let lo = 9; for (let v = 0; v < pos.length / 3; v++) { let y = 0; for (let i = 0; i < 4; i++) { const w = wei[v * 4 + i] / 255; if (w < 0.004) break; const o = (r * n.cols + bone[v * 4 + i] * 3 + 1) * 4; y += w * ((half(P[o]) * pos[v * 3] + half(P[o + 1]) * pos[v * 3 + 1] + half(P[o + 2]) * pos[v * 3 + 2]) / 16383.5 + half(P[o + 3])); } if (y < lo) lo = y; } row.push(Math.max(0, Math.round(-lo * 1000))); }
  out[n.name] = row; console.log(n.name, 'deepest', Math.max(...row), 'mm');
}
fs.writeFileSync('src/island/npcFloor.js', `// Made by tools/npcFloor.mjs, do not edit: how many millimetres each pose must be lifted so that no hand goes into the ground.\nexport const FLOOR = ${JSON.stringify(out)};\n`);
