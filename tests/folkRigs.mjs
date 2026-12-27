// The three monkeys' real skeletons for Node: rigs[name] = { rig, w, skin(m) → points }. Used by the doll tests and tests/dollProbe.mjs.
import fs from 'node:fs'; import zlib from 'node:zlib'; import { createRig, splitWaist, calmSkin } from '../src/weapons/dollRig.js';
import { CONFIG } from '../src/config.js';
const at = (f) => new URL('../assets/npcs/' + f, import.meta.url), list = JSON.parse(fs.readFileSync(at('folk.json'))), dolls = JSON.parse(fs.readFileSync(at('doll.json'))), bin = fs.readFileSync(at('folk.bin'));
const cut = ([a, n]) => { const b = bin.subarray(a, a + n); return b.buffer.slice(b.byteOffset, b.byteOffset + n); };
export const rigs = {}, tris = {}; for (const w of list) {
  const raw = zlib.inflateSync(Buffer.from(cut(w.pose))), rig = createRig(w, dolls[w.name], new Uint16Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length))), l = w.lods[+(process.env.LOD || 0)], pos = Float32Array.from(new Int16Array(cut(l.pos)), (v) => v / 16383.5), bone = new Uint8Array(cut(l.bone)), wei = new Uint8Array(cut(l.wei)), d = rig.d; const seen = Array.from({ length: wei.length / 4 }, (_, v) => { let u = 0; for (let k = 0; k < 4 && wei[v * 4 + k] >= 2; k++) u += wei[v * 4 + k]; return u; }); splitWaist(pos, bone, wei, d.trunk, rig.B, d.waist, d.soft); if (!process.env.RAW) calmSkin(pos, bone, wei, new Uint16Array(cut(l.idx)), d, CONFIG.featureValues.folkSkin);
  /** Every point of the drawn skin; m = bone matrices (3 rows of 4). */
  const skin = (m) => { const out = new Float32Array(pos.length); for (let v = 0; v < pos.length / 3; v++) for (let i = 0; i < 4; i++) { const W = wei[v * 4 + i] / 255; if (W < 0.004) continue; const o = bone[v * 4 + i] * 12; for (let k = 0; k < 3; k++) out[v * 3 + k] += W * (m[o + k * 4] * pos[v * 3] + m[o + k * 4 + 1] * pos[v * 3 + 1] + m[o + k * 4 + 2] * pos[v * 3 + 2] + m[o + k * 4 + 3]); } return out; };
  tris[w.name] = new Uint16Array(cut(l.idx)); rigs[w.name] = { rig, w, skin, pos, bone, wei, seen };
}
