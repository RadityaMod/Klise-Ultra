const payButton = document.querySelector('#pay-button');
const statusElement = document.querySelector('#portal-status');
const interactionLock = document.querySelector('#interaction-lock');

let portalConfig;
let paymentStarting = false;

function setStatus(message, state = 'ready') {
  statusElement.textContent = message;
  statusElement.dataset.state = state;
}

function loadSnapScript({ snapScriptUrl, clientKey }) {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = snapScriptUrl;
    script.dataset.clientKey = clientKey;
    script.onload = resolve;
    script.onerror = () => reject(new Error('The Midtrans payment script could not be loaded.'));
    document.head.append(script);
  });
}

function finish(result, details = {}) {
  const query = new URLSearchParams({ result });
  if (details.order_id) query.set('order_id', details.order_id);
  if (details.transaction_status) query.set('transaction_status', details.transaction_status);
  window.location.replace(`/close.html?${query}`);
}

async function startPayment() {
  if (paymentStarting || !portalConfig?.configured) return;

  paymentStarting = true;
  payButton.disabled = true;
  setStatus('Opening secure payment…');

  try {
    const response = await fetch('/api/payments', { method: 'POST' });
    const payment = await response.json();
    if (!response.ok) throw new Error(payment.error || 'Unable to create payment.');

    window.snap.pay(payment.token, {
      onClose: () => {
        if (portalConfig.closeOnPopupClose) {
          finish('closed', { order_id: payment.orderId });
          return;
        }
        paymentStarting = false;
        payButton.disabled = false;
        setStatus('Payment closed. Press the button to try again.');
      },
    });
    interactionLock.hidden = false;
  } catch (error) {
    paymentStarting = false;
    payButton.disabled = false;
    setStatus(error.message, 'error');
  }
}

async function initializePortal() {
  try {
    const response = await fetch('/api/config');
    portalConfig = await response.json();

    if (!portalConfig.configured) {
      payButton.disabled = true;
      setStatus('Preview mode — add fresh Midtrans keys to .env to enable payment.', 'error');
      return;
    }

    await loadSnapScript(portalConfig);
    setStatus('Ready');
    payButton.disabled = false;

    if (portalConfig.autoOpenPayment) {
      window.setTimeout(startPayment, 450);
    }
  } catch (error) {
    payButton.disabled = true;
    setStatus(error.message, 'error');
  }
}

initializePortal();
