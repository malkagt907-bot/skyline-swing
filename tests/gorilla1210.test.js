// v30 gorilla1210: with no web involved, the Gorilla hand movement must be EXACTLY the version the user
// approved on 12-10 (commit 739b4c1, "the version we started work on the webs"). The fingerprint below
// is the 12-10 code's own trajectory for tests/gorillaBot.mjs (stand, run, jump, climb, push off, land),
// recorded by running that bot on the 12-10 code. Never update it to make a change pass.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { gorillaRun } from './gorillaBot.mjs';
import { CONFIG } from '../src/config.js';   // v114: the user asked for better climbing: the 12-10 hands stay exactly as they were behind the switch wallHands

const GORILLA_1210 = '4f873e0d55ab373747b7f6523f8de32a4e10af7b86d5fc421c04fb343c738454';
const hash = (a) => createHash('sha256').update(a.map((v) => (+v).toPrecision(12)).join(',')).digest('hex');

test('Gorilla movement (no web) is exactly the approved 12-10 movement', async () => {
  assert.equal(hash(await gorillaRun('..', { features: { ...CONFIG.features, wallHands: false } })), GORILLA_1210);
});

test('gorilla1210 switched off = the v27 Gorilla movement (different, proves the switch works)', async () => {
  assert.notEqual(hash(await gorillaRun('..', { v27Mode: true })), GORILLA_1210);
});
