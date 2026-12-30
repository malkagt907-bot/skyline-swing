// Takes a few of the city's monkey people (city-map branch, src/island/npcData.js) for the test range: middle detail, only the clips it needs.
// node tools/weapons/npcs.mjs <path to npcData.js> → tools/weapons/npcs.json
import fs from 'node:fs';
import zlib from 'node:zlib';
import { pathToFileURL } from 'node:url';
const { NPCS } = await import(pathToFileURL(process.argv[2]).href), want = ['dad_green', 'mom_red', 'baller', 'hipster', 'runner', 'kid_cap'], out = [];
for (const n of NPCS.filter((n) => want.includes(n.name))) {
  const all = zlib.inflateSync(Buffer.from(n.pose, 'base64')), w = n.cols * 8, rows = [], clips = {};
  for (const c of ['idle', 'walk', 'wave', 'hop']) { const k = n.clips[c]; if (!k) continue; clips[c] = { start: rows.length, n: k.n, sec: k.sec, stride: k.stride }; for (let r = 0; r <= k.n; r++) rows.push(all.subarray((k.start + r) * w, (k.start + r + 1) * w)); }
  const l = n.lods[1]; out.push({ name: n.name, height: n.height, speed: n.speed, neck: n.neck, clips, cols: n.cols, rows: rows.length, pose: zlib.deflateSync(Buffer.concat(rows), { level: 9 }).toString('base64'), lod: l, tex: n.tex }); console.log(n.name, l.tris, 'tris', Object.keys(clips).join());
}
fs.writeFileSync('tools/weapons/npcs.json', JSON.stringify(out)); console.log((fs.statSync('tools/weapons/npcs.json').size / 1048576).toFixed(2), 'MB');
