// v100: the two-web pull never hangs a monkey over your head, the flight is quick, a poked monkey does not repeat itself.
import test from 'node:test'; import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js'; import { featureOn } from '../src/physics/features.js'; import { juggle, K99, K100 } from './v100cases.mjs'; import { flight } from './v99cases.mjs';
import { createCombat } from '../src/weapons/combat.js'; import { createMeet } from '../src/weapons/meet.js'; import { createMind } from '../src/weapons/mind.js'; import { createNotice } from '../src/weapons/notice.js';
const F = CONFIG.featureValues, dt = 1 / 72, dice = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };

test('as in the video: hands up, yank after yank: it stays in front of your chest (v99: over your head for seconds)', () => {
  for (const lie of [true, false]) for (const wait of [0, 0.9]) { const o = { lie, wait, tugs: 4, up: 0.9, way: 'down' }, r = juggle(o); assert.ok(r.over < 0.4, `${r.over}`); assert.equal(r.behind, 0); assert.ok(juggle({ ...o, K: K99 }).over > 2); }
});
test('one yank: quicker and flatter than before, and it ends in front of you', () => {
  for (const far of [4, 8, 15, 25]) { const a = juggle({ far }), b = juggle({ far, K: K99 }); assert.ok(a.there > 0 && a.there < b.there * 0.75, `${far}: ${a.there} ${b.there}`); assert.ok(a.high < b.high * 0.6); assert.equal(a.behind, 0); }
});
test('close to you it goes the way your hands go', () => {
  const x = (r) => Math.max(...r.log.map((l) => +l.split(',')[0])), y = (r) => +r.log[10].split(',')[1]; assert.ok(x(juggle({ way: 'side', wait: 0.9, tugs: 2 })) > 1.8); assert.ok(y(juggle({ way: 'up', wait: 0.9, tugs: 2 })) > y(juggle({ way: 'down', wait: 0.9, tugs: 2 })) + 0.8);
});
test('the flight to a monkey: much quicker, still stops in front of it', () => {
  for (const far of [6, 10, 20, 40]) { const a = flight(K100, far), b = flight(K99, far); assert.ok(a.time < b.time * 0.78, `${far}: ${a.time} ${b.time}`); assert.ok(Math.abs(a.end - 0.97) < 0.06 && Math.abs(a.y - 0.93) < 0.05); assert.ok(a.g < 13, `${a.g} g`); }
});
test('poked eight times: at most two sentences, never the same one, another small answer every time', () => {
  for (let seed = 1; seed <= 30; seed++) {
    const said = [], random = dice(seed), c = createCombat({ drop: CONFIG.weapons.drop, random }), n = c.addNpc({ name: 'mom_red', x: 0, z: -0.8, h: 0.9, speed: 0.5 }), V = { ...F.folkVary, random };
    const mind = createMind(() => c.npcs, { ...F.folkHuman, hitQuiet: true }, { speak: (m, l) => { said.push(l); return true; } }, random, F.folkNotice, V), notice = createNotice(F.folkNotice, { calm: mind.calm, soothe: mind.soothe }, random, V), shows = [], poke = notice.poke;
    const meet = createMeet(c, F.folkTalk, { mind, notice: { ...notice, poke: (m) => { poke(m); shows.push(notice.of(m).shown); } }, vary: V }), eye = { x: 0, y: 0.9, z: 0 }, hands = [null, null], step = (s, each) => { for (let t = 0; t < s; t += dt) { each?.(t); meet.update(dt, eye, { x: 0, y: 0, z: 0 }, hands); c.step(dt); } };
    for (let k = 0; k < 8; k++) { const z0 = n.p.z + 0.6; step(0.35, (t) => { hands[1] = { x: n.p.x, y: 0.45, z: z0 - Math.min(0.45, t * 3) }; }); hands[1] = null; step(3); }
    const words = said.filter((l) => l.startsWith('bump')); assert.ok(words.length >= 1 && words.length <= 2 && new Set(words).size === words.length, `${seed}: ${said}`); assert.ok(shows.length >= 5, `${shows}`); for (let k = 1; k < shows.length; k++) assert.notEqual(shows[k], shows[k - 1]); assert.equal(n.hp, 100);
  }
});
test('?mode=v27 has none of it', () => { for (const k of ['pullTrue', 'goQuick', 'folkVary', 'markTwin']) { assert.ok(featureOn(CONFIG, k)); assert.ok(!featureOn({ ...CONFIG, v27Mode: true }, k)); } });
