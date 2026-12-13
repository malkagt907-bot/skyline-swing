// v29 Stage 0 — v27 PROTECTION (approved plan). v27 swinging is the foundation of the game.
//  1. FINGERPRINT: the swing bot (tests/chainSim.mjs) must give EXACTLY the numbers v27 gave
//     (recorded from the untouched v27 code, commit affecf6, 2026-12-13). With every new feature off —
//     the default until the user approves it, and always in v27 mode (?mode=v27) — the movement must
//     be identical to v27. If a change trips this, it changed v27 movement: fix the change, don't
//     update these numbers (only the user can approve a change to v27's feel).
//  2. MINIMUM BENCHMARKS (user: "minimum regression benchmarks, not targets"): a plain swing chain
//     (no arm pulls) keeps >= 16 m/s on average and keeps its height (never on the street).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chain } from './chainSim.mjs';
import { CONFIG } from '../src/config.js';
import { featureOn, modeLabel } from '../src/physics/features.js';

const RUNS = { plain20: { yank: 0, startY: 20 }, plain35: { yank: 0, startY: 35 }, arms20: { yank: 3, startY: 20 }, arms35: { yank: 3, startY: 35 } };
const FIELDS = ['dist', 'avgSp', 'maxSp', 'avgY', 'minY', 'maxY', 'maxG', 'swings', 'misses'];
const V27 = {"plain20":[212.401140481,16.2160262482,20.1129229012,18.1620084394,9.47632219329,30.0713296089,3.1869498562,9,2],"plain35":[220.4629203,16.9466571013,21.4441452124,33.2896564998,24.4689588118,42.7092141372,3.8864567373,10,2],"arms20":[262.545184094,19.9923990248,25.4740245947,25.9126474127,10.6991756704,44.7603519142,5.47137445822,9,5],"arms35":[264.429391257,20.2393550141,29.8468858498,22.5312967301,6.60010476297,34.9990628125,4.95320256878,9,6]};
const fp = (r) => FIELDS.map((f) => +r[f].toPrecision(12));
// v30: the game now runs new features by default; v27 = every feature switched off, or v27 mode
const OFF = { ...CONFIG, features: Object.fromEntries(Object.keys(CONFIG.features).map((k) => [k, false])) };
const V27MODE = { ...CONFIG, v27Mode: true };

for (const [name, opts] of Object.entries(RUNS)) {
  test(`v27 fingerprint: ${name} is exactly v27 (every feature switched off)`, () => {
    assert.deepEqual(fp(chain(OFF, opts)), V27[name]);
  });
  test(`v27 fingerprint: ${name} is exactly v27 in v27 mode, even with every feature switched on`, () => {
    const on = {}; for (const k of Object.keys(CONFIG.features)) on[k] = true;
    on.someFutureFeature = true;
    assert.deepEqual(fp(chain({ ...CONFIG, v27Mode: true, features: on }, opts)), V27[name]);
  });
}

test('the debug speed ledger changes nothing (ledger off = same numbers)', () => {
  assert.deepEqual(fp(chain({ ...OFF, debugLedger: false }, RUNS.plain20)), V27.plain20);
  assert.deepEqual(fp(chain({ ...OFF, debugLedger: false }, RUNS.arms35)), V27.arms35);
});

for (const name of ['plain20', 'plain35']) {
  test(`minimum benchmark: plain swinging (${name}) keeps >= 16 m/s and its height`, () => {
    const r = chain(V27MODE, RUNS[name]);
    assert.ok(r.avgSp >= 16, `average speed ${r.avgSp.toFixed(2)} m/s < 16`);
    assert.ok(r.avgY >= RUNS[name].startY - 3, `average height ${r.avgY.toFixed(1)} m fell below start ${RUNS[name].startY} - 3`);
    assert.equal(r.floorT, 0, 'touched the street');
  });
}

test('feature switches: each has its own switch, all off in v27 mode', () => {
  assert.equal(CONFIG.v27Mode, false);
  for (const k of Object.keys(CONFIG.features)) assert.equal(typeof CONFIG.features[k], 'boolean', `feature ${k} has an on/off switch`);
  assert.equal(featureOn({ ...CONFIG, features: { x: true } }, 'x'), true);
  assert.equal(featureOn({ ...CONFIG, v27Mode: true, features: { x: true } }, 'x'), false);
  assert.equal(featureOn(CONFIG, 'notAFeature'), false);
  assert.equal(modeLabel({ ...CONFIG, v27Mode: true }), 'v27 mode');
});
