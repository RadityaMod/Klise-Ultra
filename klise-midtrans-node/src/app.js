import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { buildTransactionPayload } from './payment.js';
import { hasMidtransCredentials } from './config.js';

const currentDirectory = path.dirname(fileURLToPath(import.meta.url));
const publicDirectory = path.resolve(currentDirectory, '..', 'public');

function isDuplicateOrderIdError(error) {
  return error?.ApiResponse?.error_messages?.some((message) =>
    message.includes('transaction_details.order_id has already been taken'),
  );
}

export function createApp({ config, paymentGateway, orderCounter }) {
  const app = express();

  app.disable('x-powered-by');
  app.use(express.json({ limit: '32kb' }));
  app.use((request, response, next) => {
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader('Referrer-Policy', 'no-referrer');
    response.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });

  app.get('/api/config', (_request, response) => {
    response.json({
      configured: hasMidtransCredentials(config),
      clientKey: config.midtrans.clientKey,
      snapScriptUrl: config.midtrans.snapScriptUrl,
      amount: config.payment.amount,
      autoOpenPayment: config.kiosk.autoOpenPayment,
      closeOnPopupClose: config.kiosk.closeOnPopupClose,
    });
  });

  app.post('/api/payments', async (_request, response) => {
    if (!hasMidtransCredentials(config)) {
      return response.status(503).json({
        error: 'Midtrans is not configured. Add fresh credentials to .env.',
      });
    }

    try {
      const orderId = await orderCounter.next();
      const payload = buildTransactionPayload(config, orderId);
      const transaction = await paymentGateway.createTransaction(payload);
      return response.status(201).json({
        orderId,
        token: transaction.token,
        redirectUrl: transaction.redirect_url,
      });
    } catch (error) {
      console.error('Midtrans transaction creation failed:', error.message);
      if (isDuplicateOrderIdError(error)) {
        return response.status(409).json({
          error: "umm.. can't have another payment are we?",
        });
      }
      return response.status(502).json({ error: 'Unable to open payment. Please try again.' });
    }
  });

  app.post('/api/midtrans/notification', async (request, response) => {
    if (!hasMidtransCredentials(config)) {
      return response.status(503).json({ error: 'Midtrans is not configured.' });
    }

    const orderId = request.body?.order_id;
    if (typeof orderId !== 'string' || orderId.length === 0) {
      return response.status(400).json({ error: 'Missing order_id.' });
    }

    try {
      const status = await paymentGateway.getTransactionStatus(orderId);
      console.info('Verified Midtrans notification', {
        orderId,
        transactionStatus: status.transaction_status,
      });
      return response.status(200).json({ received: true });
    } catch (error) {
      console.error('Midtrans notification verification failed:', error.message);
      return response.status(502).json({ error: 'Unable to verify notification.' });
    }
  });

  app.use(express.static(publicDirectory, { extensions: ['html'] }));

  app.use((_request, response) => {
    response.status(404).json({ error: 'Not found.' });
  });

  return app;
}
