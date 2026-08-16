import 'dotenv/config';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';
import { loadConfig } from './config.js';
import { createMidtransGateway } from './midtrans-gateway.js';
import { createOrderCounter } from './order-counter.js';

const config = loadConfig();
const paymentGateway = createMidtransGateway(config);
const orderCounter = createOrderCounter({
  filePath: fileURLToPath(new URL('../data/order-sequence.log', import.meta.url)),
  prefix: config.payment.orderPrefix,
});
const app = createApp({ config, paymentGateway, orderCounter });

app.listen(config.port, '127.0.0.1', () => {
  console.log(`KLISE portal running at http://127.0.0.1:${config.port}`);
  if (!config.midtrans.serverKey || !config.midtrans.clientKey) {
    console.log('Preview mode: copy .env.example to .env and add fresh Midtrans keys to enable payment.');
  }
});
