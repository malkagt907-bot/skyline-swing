// The weapons page: all 50 are there, in groups, every card can be pressed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { WEAPONS, GROUPS, PICTURE, PER_PAGE, pagesOf } from '../src/ui/weaponList.js';
import { parts, partAt, press, turnTo, W, H } from '../src/ui/menuPages.js';

test('50 weapons, no name twice, each in a known group', () => {
  assert.equal(WEAPONS.length, 50); assert.equal(new Set(WEAPONS.map((w) => w.name)).size, 50); WEAPONS.forEach((w, i) => { assert.equal(w.i, i); assert.ok(GROUPS.some(([g]) => g === w.group)); });
});
test('going through every group and page shows each weapon once; cards are on the board and do not overlap', () => {
  const seen = [];
  for (const [g] of GROUPS) { let arms = turnTo({ group: 'fun', page: 1 }, 'group:' + g); assert.deepEqual(arms, { group: g, page: 0 });
    for (let k = 0; k < pagesOf(g); k++) {
      const l = parts('weapons', false, arms), cards = l.filter((p) => p.type === 'weapon'); assert.ok(cards.length > 0 && cards.length <= PER_PAGE); assert.equal(l.some((p) => p.id === 'more'), pagesOf(g) > 1);
      for (const p of l) { assert.ok(p.x >= 0 && p.x + p.w <= W && p.y >= 0 && p.y + p.h <= H, p.id); assert.equal(partAt(l, p.x + p.w / 2, p.y + p.h / 2), p); }
      for (const a of l) for (const b of l) assert.ok(a === b || a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y, a.id + ' ' + b.id);
      for (const p of cards) seen.push(press(p, p.x, {}).weapon.name); arms = turnTo(arms, 'more');
    }
    assert.equal(arms.page, 0, 'the arrow goes round');
  }
  assert.deepEqual(seen.sort(), WEAPONS.map((w) => w.name).sort());
});
test('a press on a group or an arrow changes no setting and opens no page', () => { const l = parts('weapons'), s = {}; for (const id of ['group:fun', 'more', 'less']) assert.deepEqual(press(l.find((p) => p.id === id), 0, s), { arms: id }); assert.deepEqual(s, {}); });
test('the picture file is there and not heavy', () => { const n = fs.statSync(new URL('../' + PICTURE.url, import.meta.url)).size; assert.ok(n > 20000 && n < 400000, String(n)); });
