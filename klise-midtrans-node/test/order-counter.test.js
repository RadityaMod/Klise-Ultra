import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createOrderCounter } from '../src/order-counter.js';

test('order counter persists and serializes incremental IDs', async (context) => {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'klise-order-counter-'));
  const filePath = path.join(directory, 'sequence.log');
  context.after(() => rm(directory, { recursive: true, force: true }));

  const counter = createOrderCounter({ filePath, prefix: 'KLISE' });
  assert.deepEqual(await Promise.all([counter.next(), counter.next(), counter.next()]), [
    'KLISE-001',
    'KLISE-002',
    'KLISE-003',
  ]);

  const restartedCounter = createOrderCounter({ filePath, prefix: 'KLISE' });
  assert.equal(await restartedCounter.next(), 'KLISE-004');
  assert.equal(await readFile(filePath, 'utf8'), '4\n');
});
