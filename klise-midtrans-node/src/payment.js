export function createOrderId(prefix, sequence) {
  return `${prefix}-${String(sequence).padStart(3, '0')}`;
}

export function buildTransactionPayload(config, orderId) {
  return {
    transaction_details: {
      order_id: orderId,
      gross_amount: config.payment.amount,
    },
    customer_details: {
      first_name: config.payment.customer.firstName,
      last_name: config.payment.customer.lastName,
      email: config.payment.customer.email,
      phone: config.payment.customer.phone,
    },
  };
}
