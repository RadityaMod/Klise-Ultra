import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';
import { loadConfig } from '../src/config.js';

async function startTestServer({ env = {}, paymentGateway, orderCounter }) {
  const config = loadConfig(env);
  const app = createApp({
    config,
    paymentGateway,
    orderCounter: orderCounter ?? { next: async () => 'KLISE-001' },
  });
  const server = await new Promise((resolve) => {
    const instance = app.listen(0, '127.0.0.1', () => resolve(instance));
  });
  const address = server.address();
  return {
    baseUrl: `http://127.0.0.1:${address.port}`,
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}

test('config endpoint supports visual preview without credentials', async (context) => {
  const server = await startTestServer({ paymentGateway: {} });
  context.after(server.close);

  const response = await fetch(`${server.baseUrl}/api/config`);
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.equal(body.configured, false);
  assert.equal(body.autoOpenPayment, true);
});

test('portal leaves payment-result redirects to Midtrans', async (context) => {
  const server = await startTestServer({ paymentGateway: {} });
  context.after(server.close);

  const response = await fetch(`${server.baseUrl}/portal.js`);
  const script = await response.text();
  assert.equal(response.status, 200);
  assert.doesNotMatch(script, /onSuccess|onPending|onError/);
  assert.match(script, /onClose/);
});

test('portal screen cannot start payment from user clicks', async (context) => {
  const server = await startTestServer({ paymentGateway: {} });
  context.after(server.close);

  const [scriptResponse, styleResponse, pageResponse] = await Promise.all([
    fetch(`${server.baseUrl}/portal.js`),
    fetch(`${server.baseUrl}/styles.css`),
    fetch(`${server.baseUrl}/`),
  ]);
  const [script, styles, page] = await Promise.all([
    scriptResponse.text(),
    styleResponse.text(),
    pageResponse.text(),
  ]);

  assert.doesNotMatch(script, /addEventListener\(['"]click['"]/);
  assert.match(styles, /\.portal\s*\{[^}]*pointer-events:\s*none/s);
  assert.match(styles, /\.pay-button img\s*\{[^}]*visibility:\s*hidden/s);
  assert.match(page, /id="pay-button"[^>]*tabindex="-1"/);
  assert.match(page, /id="interaction-lock"[^>]*hidden/);
  assert.match(script, /interactionLock\.hidden\s*=\s*false/);
  assert.match(styles, /\.interaction-lock\s*\{[^}]*z-index:\s*2147483647[^}]*touch-action:\s*none/s);
});

test('payment endpoint creates a transaction through the gateway', async (context) => {
  let receivedPayload;
  const paymentGateway = {
    async createTransaction(payload) {
      receivedPayload = payload;
      return { token: 'snap-token', redirect_url: 'https://example.test/pay' };
    },
  };
  const server = await startTestServer({
    env: {
      MIDTRANS_SERVER_KEY: 'server-key',
      MIDTRANS_CLIENT_KEY: 'client-key',
      PAYMENT_AMOUNT_IDR: '25000',
    },
    paymentGateway,
  });
  context.after(server.close);

  const response = await fetch(`${server.baseUrl}/api/payments`, { method: 'POST' });
  const body = await response.json();
  assert.equal(response.status, 201);
  assert.equal(body.token, 'snap-token');
  assert.equal(receivedPayload.transaction_details.gross_amount, 25000);
  assert.equal(body.orderId, 'KLISE-001');
});

test('payment endpoint shows the requested duplicate-order message', async (context) => {
  const duplicateError = new Error('Midtrans rejected duplicate order ID');
  duplicateError.ApiResponse = {
    error_messages: ['transaction_details.order_id has already been taken'],
  };

  const server = await startTestServer({
    env: {
      MIDTRANS_SERVER_KEY: 'server-key',
      MIDTRANS_CLIENT_KEY: 'client-key',
    },
    paymentGateway: {
      async createTransaction() {
        throw duplicateError;
      },
    },
  });
  context.after(server.close);

  const response = await fetch(`${server.baseUrl}/api/payments`, { method: 'POST' });
  const body = await response.json();
  assert.equal(response.status, 409);
  assert.equal(body.error, "umm.. can't have another payment are we?");
});

test('notification endpoint rejects missing order IDs', async (context) => {
  const server = await startTestServer({
    env: {
      MIDTRANS_SERVER_KEY: 'server-key',
      MIDTRANS_CLIENT_KEY: 'client-key',
    },
    paymentGateway: {},
  });
  context.after(server.close);

  const response = await fetch(`${server.baseUrl}/api/midtrans/notification`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: '{}',
  });
  assert.equal(response.status, 400);
});
