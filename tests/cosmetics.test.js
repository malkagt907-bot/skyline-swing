// The 100 cosmetics: complete, light enough for the Quest, coloured, and made at the attach point of their place.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const DIR = new URL('../assets/cosmetics/', import.meta.url);
const info = JSON.parse(fs.readFileSync(new URL('cosmetics.json', DIR), 'utf8'));
function glb(name) {
  const b = fs.readFileSync(new URL(name, DIR)), n = b.readUInt32LE(12);
  assert.equal(b.toString('latin1', 0, 4), 'glTF');
  assert.equal(b.readUInt32LE(8), b.length);
  return { g: JSON.parse(b.subarray(20, 20 + n).toString()), bin: b.subarray(28 + n) };
}

test('100 cosmetics, each once, all in the pack with one shared material and picture', () => {
  const { g } = glb('cosmetics.glb');
  assert.equal(info.length, 100);
  assert.equal(new Set(info.map((i) => i.name)).size, 100);
  assert.equal(new Set(info.map((i) => i.title)).size, 100);
  assert.deepEqual(g.nodes.map((n) => n.name), info.map((i) => i.name));
  assert.equal(g.materials.length, 1);
  assert.equal(g.images.length, 1);
});

test('every model has colours, no broken triangles or numbers, and at most 7100 triangles', () => {
  const { g, bin } = glb('cosmetics.glb');
  for (const m of g.meshes) {
    const p = m.primitives[0], at = (i) => { const a = g.accessors[i], v = g.bufferViews[a.bufferView]; return { a, o: v.byteOffset }; };
    const pos = at(p.attributes.POSITION), col = at(p.attributes.COLOR_0), idx = at(p.indices);
    assert.ok(idx.a.count / 3 <= 7100, `${m.name}: ${idx.a.count / 3} triangles`);
    assert.equal(idx.a.componentType, 5123, m.name);
    const seen = new Set();
    for (let i = 0; i < idx.a.count; i++) assert.ok(bin.readUInt16LE(idx.o + i * 2) < pos.a.count, m.name);
    for (let i = 0; i < pos.a.count; i++) {
      for (let k = 0; k < 3; k++) assert.ok(Number.isFinite(bin.readFloatLE(pos.o + i * 12 + k * 4)), m.name);
      seen.add([0, 2, 4].map((k) => bin.readUInt16LE(col.o + i * 8 + k) >> 11).join());
    }
    assert.ok(seen.size > 3, `${m.name} has only ${seen.size} colours`);
  }
});

test('each one sits at its attach point, has the same point as its neighbours, a single file and an icon', () => {
  const places = {};
  for (const i of info) {
    places[i.place] ??= i;
    if (i.place === 'held') {                                       // sits in the fist: every one has its own grip
      assert.equal(i.on, 'Hand_L', i.name); assert.equal(i.fingers.length, 12, i.name); assert.ok(['up', 'down'].includes(i.arm), i.name);
      assert.ok(i.fingers.slice(0, 9).every((a) => a > -0.2 && a < 1.6), `${i.name}: a finger bends the wrong way`);
      assert.ok(i.at[0] < -0.02 && i.at[0] > -0.11 && i.at[1] < -0.05, `${i.name} is not in the palm`);
    } else assert.deepEqual([i.at, i.turn], [places[i.place].at, places[i.place].turn], i.name);
    const gap = Math.max(...i.min.map((v, k) => Math.max(v, -i.max[k])));       // how far the attach point is outside of the model (the halo floats)
    assert.ok(gap < (i.name === 'halo' ? 0.16 : 0.12), `${i.name} is ${gap} m away from its attach point`);
    assert.ok(Math.max(...i.max.map((v, k) => v - i.min[k])) < 1.05, `${i.name} is too big`);
    if (!fs.existsSync(new URL(i.name + '.glb', DIR))) continue;     // the game's branch only has the pack, not the single files and icons
    assert.equal(glb(i.name + '.glb').g.meshes[0].name, i.name);
    assert.equal(fs.readFileSync(new URL(i.name + '.png', DIR)).toString('latin1', 1, 4), 'PNG');
  }
  assert.deepEqual(Object.keys(places).sort(), ['back', 'badge', 'face', 'finger', 'hat', 'held', 'neck', 'shoulder', 'tail', 'waist', 'wrist']);
});
