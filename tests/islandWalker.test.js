// Walking in the island viewer: floors hold, walls stop, steps work, every "Go to" place is free.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { World } from '../src/island/world.js'; import { plan } from '../src/island/modules.js'; import { makeWalker, BODY, ground } from '../src/island/walker.js';
const w = new World().run(plan()), W = () => makeWalker(w.boxes), run = (m, s, i) => { for (let k = 0; k < s * 60; k++) m.update(1 / 60, i); }, none = { x: 0, z: 0 };
const spots = new Function('return ' + /const WALK = (\[[\s\S]*?\n\]);/.exec(fs.readFileSync(new URL('../src/island/viewer.js', import.meta.url), 'utf8'))[1])();
test('every place: you stand still, free, near the height you expect, and can walk away', (t) => {
  for (const [name, [x, y, z], fly] of spots) {
    if (fly) continue; const m = W(); assert.ok(m.place(x, y, z), name + ': no free spot'); const y0 = m.p.y; run(m, 1, none); assert.ok(Math.abs(m.p.y - y0) < 0.05 && m.p.onGround, `${name}: ${y0} -> ${m.p.y}`); assert.ok(Math.abs(y0 - y) < 1.3, `${name} stands at y ${y0}`);
    let far = 0; for (let a = 0; a < 8; a++) { const q = W(); q.place(x, y, z); run(q, 1.5, { x: Math.cos(a * 0.785), z: Math.sin(a * 0.785) }); if (Math.hypot(q.p.x - m.p.x, q.p.z - m.p.z) > 5) far++; } t.diagnostic(`${name}: y ${y0.toFixed(2)}, moved ${Math.hypot(m.p.x - x, m.p.z - z).toFixed(1)} m, ${far} of 8 ways open`); assert.ok(far >= 3, `${name}: only ${far} ways open`);
  }
});
test('jump is a bit over one metre', () => { const m = W(); m.place(-35, 24, 92); const y = m.p.y; let top = y; m.update(1 / 60, { x: 0, z: 0, jump: true }); for (let i = 0; i < 90; i++) { m.update(1 / 60, none); top = Math.max(top, m.p.y); } assert.ok(top - y > 1.1 && top - y < 1.4, top - y); assert.ok(Math.abs(m.p.y - y) < 0.01); });
test('walls stop you, also at a run and a slow frame rate', () => { const l = w.L.LOTS.find((q) => q.district === 'high' && q.fronts.includes('s') && q.w > 14), m = W(); m.place(l.x, 1, l.z1 + 5); for (let i = 0; i < 80; i++) m.update(0.05, { x: 0, z: -1, run: true }); assert.ok(m.p.z > l.z1 - 2.5 && m.p.y < 2, `z ${m.p.z}, wall ${l.z1}, y ${m.p.y}`); });
test('walking off the start roof drops you to the street, unharmed', () => { const m = W(); m.place(-35, 24, 92); m.p.flying = true; run(m, 3, { x: 1, z: 0.0, y: 0.1 }); m.p.flying = false; run(m, 5, none); assert.ok(m.p.onGround && m.p.y < 24, m.p.y); });
test('random walk: never through the floor', () => { const r = w.L.rng(7); for (let k = 0; k < 12; k++) { const m = W(); m.place(-380 + r() * 760, 1, (r() - 0.5) * 240); let a = 0; for (let i = 0; i < 2400; i++) { if (i % 60 === 0) a = r() * 6.28; m.update(1 / 45, { x: Math.cos(a), z: Math.sin(a), run: r() > 0.5, jump: r() > 0.9 }); assert.ok(m.p.y >= ground(m.p.x, m.p.z) - 0.01 && Number.isFinite(m.p.x)); } } });
test('slow frames do not sink you into a floor made of two layers', () => { const m = W(); m.place(0, 1, 921); for (let i = 0; i < 40; i++) m.update(0.05, none); assert.ok(Math.abs(m.p.y) < 0.01, m.p.y); });
