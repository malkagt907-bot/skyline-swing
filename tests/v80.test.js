// v80 webSlim: the thinner web must really reach what is drawn (the first try only sat in the settings).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CONFIG } from '../src/config.js';

test('webSlim: at most half as thick as before, smaller star, and webs.js uses it', () => {
  const s = CONFIG.featureValues.webSlim, c = CONFIG.featureValues.webComic;
  assert.equal(CONFIG.features.webSlim, true);
  assert.ok(s.toonWide <= c.toonWide / 2);
  assert.ok(s.toonNetMax < c.toonNetMax && s.comicNet * s.toonWide < c.comicNet * c.toonWide);
  const src = readFileSync(new URL('../src/render/webs.js', import.meta.url), 'utf8');
  assert.equal(src.split('...slim').length - 1, 2);   // the cord + star, and the shot
});
