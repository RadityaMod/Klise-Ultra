import test from 'node:test';
import assert from 'node:assert/strict';
import { buildTransactionPayload, createOrderId } from '../src/payment.js';

const config = {
  payment: {
    amount: 15000,
    customer: {
      firstName: 'Klise',
      lastName: 'Customer',
      email: 'customer@example.com',
      phone: '+6280000000000',
    },
  },
};

test('createOrderId pads the sequence to at least three digits', () => {
  assert.equal(createOrderId('KLISE', 1), 'KLISE-001');
  assert.equal(createOrderId('KLISE', 1000), 'KLISE-1000');
});

test('buildTransactionPayload uses the server-controlled amount and customer', () => {
  assert.deepEqual(buildTransactionPayload(config, 'KLISE-123'), {
    transaction_details: {
      order_id: 'KLISE-123',
      gross_amount: 15000,
    },
    customer_details: {
      first_name: 'Klise',
      last_name: 'Customer',
      email: 'customer@example.com',
      phone: '+6280000000000',
    },
  });
});
