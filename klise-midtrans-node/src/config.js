const truthy = new Set(['1', 'true', 'yes', 'on']);

function readBoolean(value, fallback) {
  if (value === undefined || value === '') return fallback;
  return truthy.has(String(value).toLowerCase());
}

function readPositiveInteger(value, fallback) {
  const parsed = Number.parseInt(value ?? '', 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

export function createOrderPrefix(firstName, lastName) {
  const normalized = `${firstName}-${lastName}`
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/gi, '-')
    .replace(/^-|-$/g, '')
    .toUpperCase();
  return normalized || 'CUSTOMER';
}

export function loadConfig(env = process.env) {
  const isProduction = readBoolean(env.MIDTRANS_IS_PRODUCTION, false);
  const firstName = env.CUSTOMER_FIRST_NAME?.trim() || 'Klise';
  const lastName = env.CUSTOMER_LAST_NAME?.trim() || 'Customer';

  return {
    port: readPositiveInteger(env.PORT, 8080),
    midtrans: {
      serverKey: env.MIDTRANS_SERVER_KEY?.trim() ?? '',
      clientKey: env.MIDTRANS_CLIENT_KEY?.trim() ?? '',
      isProduction,
      snapScriptUrl: isProduction
        ? 'https://app.midtrans.com/snap/snap.js'
        : 'https://app.sandbox.midtrans.com/snap/snap.js',
    },
    payment: {
      amount: readPositiveInteger(env.PAYMENT_AMOUNT_IDR, 10000),
      orderPrefix: createOrderPrefix(firstName, lastName),
      customer: {
        firstName,
        lastName,
        email: env.CUSTOMER_EMAIL?.trim() || 'customer@example.com',
        phone: env.CUSTOMER_PHONE?.trim() || '+6280000000000',
      },
    },
    kiosk: {
      autoOpenPayment: readBoolean(env.AUTO_OPEN_PAYMENT, true),
      closeOnPopupClose: readBoolean(env.CLOSE_ON_POPUP_CLOSE, true),
    },
  };
}

export function hasMidtransCredentials(config) {
  return Boolean(config.midtrans.serverKey && config.midtrans.clientKey);
}
