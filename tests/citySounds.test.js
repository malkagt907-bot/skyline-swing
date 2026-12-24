import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { nearness, CITY_LEVELS } from '../src/citySounds.js';
import { MONKEY_NAMES, MATERIAL_SOUND, LOOPS, monkeyVoice } from '../src/citySoundMap.js';

const file = (n) => new URL(`../sounds/city/${n}.${LOOPS.includes(n) ? 'ogg' : 'mp3'}`, import.meta.url);

test('city sounds fade with distance and never go above 1', () => {
  assert.equal(nearness(0), 1);
  assert.equal(nearness(CITY_LEVELS.far), 0);
  assert.ok(nearness(8) > nearness(15));
});

test('every monkey line, material and loop has a file', () => {
  const names = [...Object.keys(MONKEY_NAMES).flatMap((t) => [monkeyVoice(t, 'hi'), monkeyVoice(t, 'bump')]), ...Object.values(MATERIAL_SOUND), ...LOOPS];
  for (const n of names) assert.ok(existsSync(file(n)), n);
});
