// The weapon files the game will load: complete, light enough for the Quest, coloured, and held at the palm.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const DIR = new URL('../assets/weapons/', import.meta.url);
const info = JSON.parse(fs.readFileSync(new URL('weapons.json', DIR), 'utf8'));
function glb(name) {
  const b = fs.readFileSync(new URL(name, DIR)), n = b.readUInt32LE(12);
  assert.equal(b.toString('latin1', 0, 4), 'glTF');
  assert.equal(b.readUInt32LE(8), b.length);
  return { g: JSON.parse(b.subarray(20, 20 + n).toString()), bin: b.subarray(28 + n) };
}

test('50 weapons, each once, all in the pack with one shared material and picture', () => {
  const { g } = glb('weapons.glb');
  assert.equal(info.length, 50);
  assert.equal(new Set(info.map((i) => i.name)).size, 50);
  assert.deepEqual(g.nodes.map((n) => n.name), info.map((i) => i.name));
  assert.equal(g.materials.length, 1);
  assert.equal(g.images.length, 1);
});

test('every model has colours, no broken triangles or numbers, and at most 6500 triangles', () => {
  const { g, bin } = glb('weapons.glb');
  for (const m of g.meshes) {
    const p = m.primitives[0], at = (i) => { const a = g.accessors[i], v = g.bufferViews[a.bufferView]; return { a, o: v.byteOffset }; };
    const pos = at(p.attributes.POSITION), col = at(p.attributes.COLOR_0), idx = at(p.indices);
    assert.ok(idx.a.count / 3 <= 6500, `${m.name}: ${idx.a.count / 3} triangles`);
    const seen = new Set();
    for (let i = 0; i < idx.a.count; i++) assert.ok(bin.readUInt16LE(idx.o + i * 2) < pos.a.count, m.name);
    for (let i = 0; i < pos.a.count; i++) {
      for (let k = 0; k < 3; k++) assert.ok(Number.isFinite(bin.readFloatLE(pos.o + i * 12 + k * 4)), m.name);
      seen.add([0, 2, 4].map((k) => bin.readUInt16LE(col.o + i * 8 + k) >> 11).join());
    }
    assert.ok(seen.size > 5, `${m.name} has only ${seen.size} colours`);
  }
});

test('the palm (0, 0, 0) is at the handle, and there is a single file per model', () => {
  for (const i of info) {
    for (let k = 0; k < 3; k++) assert.ok(i.min[k] < 0.01 && i.max[k] > -0.01, `${i.name} is not at the hand`);
    assert.ok(Math.max(...i.max.map((v, k) => v - i.min[k])) < 1.1, `${i.name} is too long`);
    assert.equal(glb(i.name + '.glb').g.meshes[0].name, i.name);
  }
});
