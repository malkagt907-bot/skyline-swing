// v75: v63's whole swing with today's cuts, and pulls that turn you sharply to the side / down.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { CONFIG as AT75 } from './pre76.mjs';   // v76 keeps your speed from web to web, v63 lost it
import { CONFIG as V74 } from './pre75.mjs';
import { CONFIG as V63 } from './pre64.mjs';
import { chain } from './v64cases.mjs';
import { streetCuts, lookCircles } from './v63cases.mjs';
import { cityCuts } from './v73cases.mjs';
import { flyLike } from './v56cases.mjs';
import { middles } from './v72cases.mjs';
import { pull67 } from './v67cases.mjs';
import { haulTest, WEBS, HANDS } from './v65cases.mjs';
import { fallHunt } from './v70cases.mjs';
const J = JSON.stringify, turned = (r) => Math.atan2(Math.abs(r.right), r.ahead) * 180 / Math.PI;
test('v75 swing63: a straight swing is v63\'s, web after web (within 1 m/s: the middle of the street is kept)', () => {
  for (const o of [{ sp: 0, y: 30 }, { sp: 12 }]) { const a = chain(AT75, o).fwd, b = chain(V63, o).fwd; assert.ok(a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) < 1), J({ a, b })); }
});
test('v75 swing63: today\'s cuts, circles and clean flying stay', () => {
  const s = streetCuts(CONFIG), t = streetCuts(V74); assert.ok(s.ok >= t.ok - 3 && s.back <= t.back + 3 && s.wall <= 1, J({ s, t }));
  const c = cityCuts(CONFIG, { looks: [1] }), d = cityCuts(V74, { looks: [1] }); assert.ok([2, 5, 8, 12, 17].every((k) => c[k].ok >= d[k].ok - 3), J({ c, d }));
  const p = flyLike(CONFIG, 40, { hold: [0.8, 1.6], gap: [0.1, 0.6] }), m = middles(CONFIG), l = lookCircles(CONFIG, 1);
  assert.ok(p.fwd > 20 && p.hits <= 2 && p.street <= 3 && p.jolt <= 10 && p.pulls === 0, J(p)); assert.ok(m.last < 1.5 && m.wall <= 1, J(m)); assert.ok(l.round > 180 && l.hard <= 10, J(l));
});
test('v75 pullKeen: left and right turn you sharply (left = right), down goes down faster, back stays gentle', () => {
  const p = (cfg, dir) => pull67(cfg, { dir, hands: [1] });
  const l = p(CONFIG, [-1, 0, 0.2]), r = p(CONFIG, [1, 0, 0.2]), was = p(V74, [-1, 0, 0.2]); assert.ok(turned(l) > 68 && Math.abs(turned(l) - turned(r)) < 1 && turned(was) < 50 && l.right > 0 && r.right < 0 && l.g < 11.5, J({ l, r, was }));
  const a = p(CONFIG, [-1, -0.3, 0.8]), b = p(V74, [-1, -0.3, 0.8]); assert.ok(turned(a) > turned(b) + 12, J({ a, b }));
  const u = p(CONFIG, [0, 1, 0.2]), v = p(V74, [0, 1, 0.2]); assert.ok(u.up < v.up - 1 && u.g < 13, J({ u, v }));
  const q = p(CONFIG, [0, 0, 1]), w = p(V74, [0, 0, 1]); assert.ok(Math.abs(q.g - w.g) < 0.5 && Math.abs(q.up - w.up) < 0.5, J({ q, w }));
  assert.equal(fallHunt(CONFIG, 200).down, 0);
});
test('v75: the hand still decides, wherever the web sits', () => {
  for (const [w, o] of Object.entries(WEBS)) { const r = Object.fromEntries(Object.entries(HANDS).map(([k, hand]) => [k, haulTest(CONFIG, { hand, ...o })])), m = w + J(r); assert.ok(r.down.up > 6 && r.up.up < -4 && r.left.right > 3.5 && r.right.right < -3 && r.back.now > 20 && r['down back'].up > 6, m); }
});
