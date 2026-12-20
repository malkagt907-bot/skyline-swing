// v42 (user 2026-12-16): switching direction mid-swing (swingSwitch) + the last stray-web back yanks (ropeBackCatchMinSpeed).
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { turn, cases } from './v42cases.mjs';
import { run, cases as slackCases } from './v41cases.mjs';

const OFF = { ...CONFIG, features: { ...CONFIG.features, swingSwitch: false, swingAim: false, swingHold: false } };
function count(cfg) {
  let n = 0, turned = 0, street = 0;
  for (const c of cases()) { if (Math.abs(c.ang) < 120) continue; const r = turn(cfg, c); if (!r) continue;
    n++; if (r.street) street++; if (r.rev > 0.7 && !r.street) turned++; }
  return { n, turned, street };
}
test('swingSwitch: look back + web where you look = swing back the way you look (before: kept going / fell to the street)', () => {
  const off = count(OFF), on = count(CONFIG);
  assert.ok(off.n > 50 && off.turned === 0 && off.street > off.n / 2, JSON.stringify(off));
  assert.ok(on.turned >= on.n * 0.9 && on.street === 0, JSON.stringify(on));
});
test('stray web shot behind while looking ahead: rarely pulls you back (v41 45/664 → ≤ 15)', () => {
  let back = 0, down = 0;
  for (const c of slackCases()) { const r = run(CONFIG, c); if (!r) continue; back += r.yankBack; down += r.yankDown; }
  assert.ok(back <= 15 && down <= 4, `back ${back} down ${down}`);
});
