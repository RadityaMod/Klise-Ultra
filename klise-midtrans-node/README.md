# KLISE Midtrans Portal — Node.js

A minimal kiosk portal that reproduces the original KLISE layout and opens Midtrans Snap. Completed payment redirects are controlled by Midtrans; manually closing the popup can still navigate to the local self-closing page.

## Setup

1. Install Node.js 22 or newer.
2. Run `npm install`.
3. Copy `.env.example` to `.env`.
4. Add newly issued Midtrans sandbox credentials to `.env`.
5. Run `npm start`.
6. Open `http://127.0.0.1:8080`.

Do not reuse the credentials found in the old PHP repository. They should be rotated in the Midtrans dashboard.

## Kiosk closing behavior

Set the Finish, Unfinish, and Error redirect URLs in **Midtrans Dashboard → Settings → Snap Preference → System Settings**. This app does not override those payment-result redirects in JavaScript or in the token request.

For kiosk closure, configure the Midtrans redirect URL to reach the page your browser is set to close on. The included `/close.html` page calls `window.close()` after a short delay. Standard browsers may refuse to close a window they did not open themselves; configure the kiosk browser or wrapper to terminate when it reaches that page for reliable closure.

Set `CLOSE_ON_POPUP_CLOSE=false` if manually closing the Midtrans popup should return to the payment portal instead of closing the kiosk.

## Order IDs

Order IDs use the configured customer first and last name followed by a persistent sequence: `EVA-TEST-001`, `EVA-TEST-002`, and so on. The latest sequence is stored as a single number in `data/order-sequence.log`, replacing the previous value after each new order, and continues after an app restart.

## Validation

Run `npm test` to verify order generation, server-controlled transaction values, the portal configuration endpoint, payment creation, and notification validation.
