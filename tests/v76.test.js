// v76 circleFlow: round, even circles any way you go, and speed that stays with you from web to web.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { CONFIG as V75 } from './pre76.mjs';
import { loop, loops, sideRound } from './v76cases.mjs';
import { chain, rounds } from './v64cases.mjs';
import { streetCuts, lookCircles } from './v63cases.mjs';
import { cityCuts } from './v73cases.mjs';
import { flyLike } from './v56cases.mjs';
const J = JSON.stringify;
test('v76: ordinary circles go all the way round, stay round and are smoother', () => {
  const a = loops(CONFIG), b = loops(V75), m = J({ a, b });
  assert.ok(a.full >= 26 && a.full > b.full, m); assert.ok(a.near > 6 && b.near < 5, m); assert.ok(a.slack < 0.1 && a.jerk < b.jerk - 0.4, m); assert.ok(a.slow > b.slow + 3, m);
});
test('v76: how far still depends on your speed (18 m web: a slow shot is no full circle; on longer webs the drop gives you the speed, as in v75)', async () => {
  const [r] = await rounds(CONFIG, [2, 4, 8, 14]); assert.ok(r[1] < 300 && r[2] >= 360 && r.every((q, i) => !i || q > r[i - 1]), J(r));
});
test('v76: the 360 to the side: look into the circle and it takes you right round, left = right, never tight or hard', () => {
  for (const yaw of [50, 80, 120, 150]) for (const sp of [12, 18]) { const a = sideRound(CONFIG, { yaw, sp }), b = sideRound(CONFIG, { yaw: -yaw, sp }), m = J({ yaw, sp, a, b }); assert.ok(a.round >= 360 && Math.abs(a.round - b.round) <= 5, m); assert.ok(a.near > 5 && a.press < 5.1, m); }
});
test('v76: your speed builds and stays from web to web (v75 lost a third of it)', () => {
  for (const o of [{ sp: 0, y: 30 }, { sp: 12 }]) { const a = chain(CONFIG, o).fwd, b = chain(V75, o).fwd, m = J({ a, b }); assert.ok(a.at(-1) > a[0] - 0.1 && a.at(-1) > b.at(-1) + 4 && Math.max(...a) < 22, m); }
});
test('v76: no runaway speed, however long you hold on', () => {
  for (const [dist, sp] of [[15, 14], [22, 18], [32, 22]]) { const r = loop(CONFIG, { dist, sp, T: 10 }); assert.ok(r.fast < 26, J({ dist, sp, r })); }
});
test('v76: cuts, clean flying and the walls stay as in v75', () => {
  const s = streetCuts(CONFIG), t = streetCuts(V75); assert.ok(s.ok >= t.ok - 2 && s.back <= t.back + 2 && s.wall <= 1, J({ s, t }));
  const c = cityCuts(CONFIG, { looks: [1] }), d = cityCuts(V75, { looks: [1] }); assert.ok([2, 5, 8, 12, 17].every((k) => c[k].ok >= d[k].ok - 2), J({ c, d }));
  const p = flyLike(CONFIG, 40, { hold: [0.8, 1.6], gap: [0.1, 0.6] }), l = lookCircles(CONFIG, 1), k = lookCircles(V75, 1); assert.ok(p.fwd > 19.5 && p.hits <= 2 && p.street <= 3 && p.jolt <= 10 && p.pulls === 0, J(p)); assert.ok(l.wall <= k.wall && l.hard <= 10 && l.round > k.round + 40, J({ l, k }));
});
