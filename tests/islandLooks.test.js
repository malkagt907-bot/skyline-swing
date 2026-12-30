// No visible glitches: no two surfaces shimmering in the same plane, no window ledges hanging in the air.
import test from 'node:test'; import assert from 'node:assert/strict'; import { spawnSync } from 'node:child_process';
test('no flickering surfaces and nothing hanging in the air on the buildings', () => {
  const r = spawnSync(process.execPath, ['tools/checkLooks.mjs'], { cwd: new URL('..', import.meta.url), encoding: 'utf8' });
  assert.match(r.stdout, /pieces \d+/, r.stderr); assert.doesNotMatch(r.stdout, /^flicker/m, r.stdout); assert.doesNotMatch(r.stdout, /^hanging (buildings|towers|props)/m, r.stdout);
});
