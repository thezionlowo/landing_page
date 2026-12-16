import { initializePaddle, type Paddle } from '@paddle/paddle-js';
import type { PaddleCheckoutData } from './zameriaCheckout';

let initializing: Promise<Paddle | undefined> | null = null;
let identity = '';
let settle: { resolve: () => void; reject: (error: Error) => void } | null = null;

/** Opens only the server-created, store-verified transaction. No client price selection. */
export async function openPaddleCheckout(data: PaddleCheckoutData): Promise<void> {
  const key = `${data.environment}:${data.client_token}`;
  if (identity && identity !== key) throw new Error('Payment configuration changed. Please reload this page.');
  if (!initializing) {
    identity = key;
    initializing = initializePaddle({
      environment: data.environment, token: data.client_token,
      eventCallback: event => {
        if (['checkout.closed', 'checkout.completed'].includes(event.name || '')) { const pending = settle; settle = null; pending?.resolve(); }
        if (event.name === 'checkout.error' || event.name === 'checkout.payment.error') {
          const pending = settle; settle = null;
          pending?.reject(new Error('Payment could not be opened. Please try again or contact support.'));
        }
      },
    }).catch(() => { initializing = null; identity = ''; throw new Error('Secure payment could not load. Check your connection and try again.'); });
  }
  const paddle = await initializing;
  if (!paddle) { initializing = null; identity = ''; throw new Error('Paddle could not load. Check your connection and try again.'); }
  if (settle) throw new Error('A checkout is already open. Finish or close it before continuing.');
  await new Promise<void>((resolve, reject) => {
    settle = { resolve, reject };
    try {
      paddle.Checkout.open({ transactionId: data.transaction_id, settings: { variant: 'one-page', allowLogout: false, showAddDiscounts: false, showAddTaxId: true, successUrl: data.success_url } });
    } catch { settle = null; reject(new Error('Payment could not be opened. Please try again or contact support.')); }
  });
}
