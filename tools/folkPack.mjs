// Step 3 of the three test monkeys: npcs.json (folkBake.mjs) + <name>_m2.webp (mouth picture) → assets/npcs/folk.json + folk.bin
//   node tools/folkPack.mjs <folder with npcs.json>
import fs from 'node:fs'; import zlib from 'node:zlib'; import path from 'node:path';
const DIR = process.argv[2], keep = ['idle', 'walk', 'wave', 'talk', 'turn'], SIZE = { dad_green: 0.81, mom_red: 0.78, baller: 0.81 }, OURS = 0.82;   // sizes in the user's pack (looks.js); fit = how much bigger to be exactly our monkey's size
const parts = [], out = []; let at = 0; const put = (b) => { while (at % 4) { parts.push(Buffer.alloc(1)); at++; } const o = [at, b.length]; parts.push(b); at += b.length; return o; }, b64 = (s) => Buffer.from(s, 'base64');
const half = (h) => { const s = h >> 15 ? -1 : 1, e = (h >> 10) & 31, f = h & 1023; return e ? s * (1 + f / 1024) * 2 ** (e - 15) : s * f * 2 ** -24; };
for (const n of JSON.parse(fs.readFileSync(path.join(DIR, 'npcs.json')))) {
  const raw = zlib.inflateSync(b64(n.pose)), W = n.cols * 8, clips = {}, rows = []; let r = 0;
  for (const k of keep) { const { start, ...e } = n.clips[k]; clips[k] = { start: r, ...e }; rows.push(raw.subarray(start * W, (start + e.n + 1) * W)); r += e.n + 1; }
  const all = Buffer.concat(rows), P = new Uint16Array(all.buffer.slice(all.byteOffset, all.byteOffset + all.length)), L = n.lods[1], q = b64(L.pos), pos = new Int16Array(q.buffer.slice(q.byteOffset, q.byteOffset + q.length)), bone = b64(L.bone), wei = b64(L.wei), floor = [];
  for (let y0 = 0; y0 < r; y0++) { let lo = 9; for (let v = 0; v < pos.length / 3; v++) { let y = 0; for (let i = 0; i < 4; i++) { const w = wei[v * 4 + i] / 255; if (w < 0.004) break; const o = (y0 * n.cols + bone[v * 4 + i] * 3 + 1) * 4; y += w * ((half(P[o]) * pos[v * 3] + half(P[o + 1]) * pos[v * 3 + 1] + half(P[o + 2]) * pos[v * 3 + 2]) / 16383.5 + half(P[o + 3])); } if (y < lo) lo = y; } floor.push(Math.max(0, Math.round(-lo * 1000))); }
  floor.push(floor.at(-1));
  out.push({ name: n.name, fit: +(OURS / SIZE[n.name]).toFixed(4), height: n.height, speed: n.speed, neck: n.neck, clips, cols: n.cols, rows: r, floor, pose: put(zlib.deflateSync(all, { level: 9 })), tex: put(b64(n.tex)), mask: put(fs.readFileSync(path.join(DIR, n.name + '_m2.webp'))), lods: n.lods.map((l) => Object.fromEntries(['pos', 'nor', 'uv', 'col', 'bone', 'wei', 'idx', 'mask'].map((k) => [k, put(b64(l[k]))]))) });
  console.log(n.name, 'height', (n.height * OURS / SIZE[n.name]).toFixed(2), 'deepest hand', Math.max(...floor), 'mm');
}
fs.writeFileSync('assets/npcs/folk.bin', Buffer.concat(parts)); fs.writeFileSync('assets/npcs/folk.json', JSON.stringify(out)); console.log((at / 1e6).toFixed(2), 'MB');
