import test from 'node:test';
import assert from 'node:assert/strict';
import { reckless } from './helpers.mjs';

for (const kind of ['rewinder', 'mix']) for (const seed of [11, 202, 3003]) test(`reckless driving: ${kind} ${seed}`, () => assert.deepEqual(reckless(kind, seed), []));
