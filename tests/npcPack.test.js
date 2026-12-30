// The packed monkeys (npcList.js + npcs.bin) are the baked ones, bit for bit.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import zlib from 'node:zlib'; import crypto from 'node:crypto';
import { NPCS as BIG } from '../src/island/npcData.js'; import { NPCS } from '../src/island/npcList.js'; import { marked } from '../src/marks.js'; import { unshuffle, FIELDS } from '../src/island/npcPack.js';
const bin = fs.readFileSync('assets/city/npcs.bin'), cut = ([a, n]) => bin.subarray(a, a + n), same = (a, b, what) => assert.ok(Buffer.from(a.buffer, a.byteOffset, a.byteLength).equals(b), what);
test('every monkey unpacks to exactly the baked one', () => {
  assert.equal(marked('x/npcs.bin').split('k=')[1], crypto.createHash('sha1').update(bin).digest('hex').slice(0, 10), 'run tools/stamp.mjs'); assert.equal(NPCS.length, BIG.length);
  NPCS.forEach((n, i) => { const o = BIG[i]; same(unshuffle(new Uint8Array(zlib.inflateSync(cut(n.pose))), n.cols * 4, Uint16Array), zlib.inflateSync(Buffer.from(o.pose, 'base64')), n.name + ' pose'); if (o.tex) assert.ok(cut(n.tex).equals(Buffer.from(o.tex, 'base64')), n.name + ' picture');
    const m = new Uint8Array(zlib.inflateSync(cut(n.mesh))); let at = 0; n.lods.forEach((l, k) => { for (const [f, s, T] of FIELDS) { if (!l[f]) continue; same(unshuffle(m.subarray(at, at + l[f]), s, T), Buffer.from(o.lods[k][f], 'base64'), `${n.name} ${k} ${f}`); at += l[f]; } }); assert.equal(at, m.length); });
});
