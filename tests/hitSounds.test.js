// Sounds of bodies and things that hit the ground, blades and grabbing (src/weapons/hitPick.js, hitSounds.js).
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { HITS, createHits, takesOf, dropOf } from '../src/weapons/hitPick.js';
import { createWeaponSounds } from '../src/weapons/sounds.js';
import { WEAPONS } from '../src/weapons/specs.js';
import { CONFIG } from '../src/config.js';
const C = CONFIG.audio.hits, at = { x: 0, y: 0, z: 0 }, npc = () => ({ held: 0, p: at }), make = () => createHits(C, () => 0.5);
const main = (l) => l?.[0]?.id, fall = (speed, ground) => make().on({ type: 'thud', npc: npc(), at, speed, ground }, 0);

test('a light fall is a soft thump, a hard one a hard thump, and faster is louder', () => {
  assert.equal(main(fall(2)), 'body_soft'); assert.equal(main(fall(9)), 'body_hard');
  for (const [a, b] of [[1.6, 3], [6, 10]]) assert.ok(fall(b)[0].k > fall(a)[0].k);
  assert.ok(fall(1.6)[0].k > 0.2 * fall(12)[0].k, 'even a light fall can be heard');
});
test('many parts touching at once are one thump', () => {
  const h = make(), n = npc(); let c = 0; for (let i = 0; i < 12; i++) c += h.on({ type: 'thud', npc: n, at, speed: 5 + i % 3 }, i * 0.02).length ? 1 : 0; assert.equal(c, 1);
});
test('a limb follows 0.3 to 0.5 s later, once and softer', () => {
  const h = make(), n = npc(), body = h.on({ type: 'thud', npc: n, at, speed: 5 }, 0)[0], heard = []; for (let t = 0; t < 3; t += 1 / 72) for (const s of h.step(t, [n])) heard.push([t, s]);
  assert.equal(heard.length, 1); assert.equal(heard[0][1].id, 'body_limb'); assert.ok(heard[0][0] >= 0.3 && heard[0][0] <= 0.52, String(heard[0][0])); assert.ok(heard[0][1].k < body.k * 0.8);
});
test('a real second touch takes the place of the limb that would have come', () => {
  const h = make(), n = npc(); h.on({ type: 'thud', npc: n, at, speed: 5 }, 0); assert.equal(main(h.on({ type: 'thud', npc: n, at, speed: 2 }, 0.28)), 'body_limb'); let c = 0; for (let t = 0.28; t < 2; t += 0.02) c += h.step(t, [n]).length; assert.equal(c, 0);
});
test('two monkeys falling together are both heard', () => { const h = make(); assert.ok(h.on({ type: 'thud', npc: npc(), at, speed: 5 }, 0).length); assert.ok(h.on({ type: 'thud', npc: npc(), at, speed: 5 }, 0.05).length); });
test('a body that is picked up again and falls later is a new fall', () => { const h = make(), n = npc(); h.on({ type: 'thud', npc: n, at, speed: 5 }, 0); assert.equal(main(h.on({ type: 'thud', npc: n, at, speed: 3 }, 2)), 'body_soft'); });
test('a body that rolls on after a hard landing does not thump again', () => {
  const h = make(), n = npc(); h.on({ type: 'thud', npc: n, at, speed: 9 }, 0); h.on({ type: 'thud', npc: n, at, speed: 3 }, 0.4); assert.notEqual(main(h.on({ type: 'thud', npc: n, at, speed: 2.5 }, 1.0)), 'body_soft'); assert.equal(h.on({ type: 'thud', npc: n, at, speed: 2 }, 1.5).length, 0);
  assert.equal(main(h.on({ type: 'thud', npc: n, at, speed: 8 }, 1.9)), 'body_hard', 'but a real new fall does');
});
test('never the same recording twice in a row, and all of them are used', () => {
  let s = 1; const h = createHits(C, () => (s = (s * 16807) % 2147483647) / 2147483647); for (const id in HITS) { let last = 0; const seen = new Set(); for (let i = 0; i < 200; i++) { const n = h.take(id); assert.ok(n >= 1 && n <= takesOf(id)); if (takesOf(id) > 1) assert.notEqual(n, last, id); seen.add(last = n); } assert.equal(seen.size, takesOf(id)); }
});
test('grass, stone, wood and metal ground sound different; unknown ground is stone', () => {
  const layer = (g) => fall(5, g).map((s) => s.id).filter((i) => i.startsWith('floor_')).join(); assert.deepEqual(['grass', 'stone', 'wood', 'metal'].map(layer), ['floor_grass', 'floor_stone', 'floor_wood', 'floor_metal']);
  assert.equal(layer(undefined), 'floor_stone'); assert.equal(layer('asphalt'), 'floor_stone'); assert.equal(layer('car'), 'floor_metal'); assert.equal(layer('sand'), 'floor_grass');
});
test('every weapon that falls has its own kind of sound: knife short and bright, bat wooden, gun heavy', () => {
  assert.equal(dropOf('kitchen_knife').id, 'drop_blade'); assert.equal(dropOf('baseball_bat').id, 'drop_wood'); assert.equal(dropOf('ak47').id, 'drop_gun'); assert.ok(dropOf('sledgehammer').rate < dropOf('wrench').rate);
  for (const kind in WEAPONS) { const l = make().on({ type: 'bounce', kind, at, speed: 4 }, 0); if (['grenade', 'dynamite', 'shuriken', 'plunger'].includes(kind)) assert.equal(l, null, kind + ' keeps its own sound'); else assert.ok(HITS[main(l)], kind); }
  for (const kind of ['ball', 'nade', 'bat']) assert.equal(make().on({ type: 'bounce', kind, at, speed: 4 }, 0), null);
});
test('a weapon is louder when it falls faster and dull on grass', () => {
  const d = (speed, ground) => make().on({ type: 'bounce', kind: 'katana', at, speed, ground }, 0)[0]; assert.ok(d(8).k > d(3).k); assert.ok(d(4, 'grass').k < d(4).k); assert.ok(d(4, 'grass').low < 3000); assert.equal(d(4).low, undefined);
});
test('a weapon that rattles on the ground gets quieter and stops', () => {
  const h = make(), ks = []; for (let i = 0; i < 20; i++) { const l = h.on({ type: 'bounce', kind: 'ak47', at, speed: 4 }, i * 0.1); if (l.length) ks.push(l[0].k); } assert.ok(ks.length >= 2 && ks.length <= C.rattle, String(ks.length)); for (let i = 1; i < ks.length; i++) assert.ok(ks[i] < ks[i - 1]);
});
test('a bullet in the body is one quiet tick, also from a shotgun', () => {
  const h = make(), e = { type: 'hit', weapon: 'pump_shotgun', at, npc: npc(), push: at }; let c = 0; for (let i = 0; i < 8; i++) c += h.on(e, i * 0.002).length; assert.equal(c, 1); assert.equal(main(make().on(e, 0)), 'body_tick');
  for (const x of [{ mess: 'banana', weapon: 'banana_blaster' }, { bonk: true }, { weapon: 'slingshot' }, { weapon: undefined }]) assert.equal(make().on({ ...e, ...x }, 0), null);
});
test('a blade: in, out, stuck in the ground', () => {
  const h = make(), W = WEAPONS.combat_knife; assert.equal(main(h.on({ type: 'hit', weapon: 'combat_knife', stab: true, cut: true, at, speed: 1 }, 0)), 'blade_in'); assert.equal(main(h.on({ type: 'pull', at, W, soft: true }, 1)), 'blade_out'); assert.equal(main(h.on({ type: 'stick', at, name: 'combat_knife' }, 2)), 'blade_tock'); assert.equal(main(h.on({ type: 'stick', at }, 3)), 'blade_tock');
  assert.equal(h.on({ type: 'hit', weapon: 'combat_knife', stab: false, cut: true, at }, 4), null, 'a cut keeps its own sound'); assert.equal(h.on({ type: 'stick', at, name: 'plunger' }, 5), null);
});
test('taking hold of a monkey rustles once, letting go does not', () => {
  const h = make(), n = npc(); assert.equal(h.step(0, [n]).length, 0); n.held = 1; assert.equal(main(h.step(0.1, [n])), 'grab_cloth'); assert.equal(h.step(0.2, [n]).length, 0); n.held = 0; assert.equal(h.step(0.9, [n]).length, 0); n.held = 1; assert.equal(h.step(1.5, [n]).length, 1);
});
test('all files are there, small, and nothing else', () => {
  const d = new URL('../sounds/hits/', import.meta.url), want = Object.keys(HITS).flatMap((id) => Array.from({ length: takesOf(id) }, (_, i) => `${id}_${i + 1}.mp3`)).sort(); assert.deepEqual(fs.readdirSync(d).sort(), want); let sum = 0; for (const f of want) sum += fs.statSync(new URL(f, d)).size; assert.ok(sum < 400e3, String(sum));
});

// --- in the player: with the switch it asks for the new files, in ?mode=v27 it does not ---
const knob = () => ({ value: 0, setTargetAtTime() {}, setValueAtTime() {}, exponentialRampToValueAtTime() {} }), node = () => ({ gain: knob(), frequency: knob(), Q: knob(), threshold: {}, ratio: {}, attack: {}, release: {}, knee: {}, playbackRate: { value: 1 }, connect() {}, disconnect() {}, start() {}, stop() {} });
async function asked(v27) {
  const got = [], was = [globalThis.AudioContext, globalThis.fetch, CONFIG.v27Mode]; let made = 0;
  globalThis.AudioContext = class { constructor() { this.currentTime = 1; this.sampleRate = 100; this.destination = {}; for (const k of ['createDynamicsCompressor', 'createGain', 'createOscillator', 'createBiquadFilter']) this[k] = node; } createBuffer() { return { getChannelData: () => new Float32Array(200) }; } createBufferSource() { made++; return node(); } async decodeAudioData() { return {}; } };
  globalThis.fetch = async (u) => { got.push(String(u)); return { ok: true, arrayBuffer: async () => new ArrayBuffer(8) }; }; CONFIG.v27Mode = v27;
  try { const s = createWeaponSounds({ files: {} }); s.start(); await new Promise((r) => setTimeout(r, 20)); s.on({ type: 'thud', npc: npc(), at, speed: 5 }); s.update([], { npcs: [], items: [], shots: [] }); return { files: got.filter((u) => u.includes('sounds/hits/')).length, made }; } finally { [globalThis.AudioContext, globalThis.fetch, CONFIG.v27Mode] = was; }
}
test('the player loads and plays them; ?mode=v27 does not', async () => { const a = await asked(false), b = await asked(true); assert.ok(a.files > 20); assert.ok(a.made >= 2); assert.equal(b.files, 0); });
