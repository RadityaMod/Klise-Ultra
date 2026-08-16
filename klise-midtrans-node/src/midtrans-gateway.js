import midtransClient from 'midtrans-client';

export function createMidtransGateway(config) {
  const snap = new midtransClient.Snap({
    isProduction: config.midtrans.isProduction,
    serverKey: config.midtrans.serverKey,
    clientKey: config.midtrans.clientKey,
  });

  return {
    async createTransaction(payload) {
      return snap.createTransaction(payload);
    },

    async getTransactionStatus(orderId) {
      return snap.transaction.status(orderId);
    },
  };
}

