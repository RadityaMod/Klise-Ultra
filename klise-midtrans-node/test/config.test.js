import test from 'node:test';
import assert from 'node:assert/strict';
import { createOrderPrefix, loadConfig } from '../src/config.js';

test('order prefix uses normalized customer first and last name', () => {
  assert.equal(createOrderPrefix('Éva Jane', "O'Neil"), 'EVA-JANE-O-NEIL');

  const config = loadConfig({
    CUSTOMER_FIRST_NAME: 'Eva',
    CUSTOMER_LAST_NAME: 'Test',
  });
  assert.equal(config.payment.orderPrefix, 'EVA-TEST');
});
