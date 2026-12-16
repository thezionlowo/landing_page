import assert from 'node:assert/strict';
import { startZameriaCheckout, validatePaddleSession, verifyZameriaCheckout } from '../lib/zameriaCheckout';
import { mapBilling } from '../lib/billing';

const reference = 'zmr_' + 'a'.repeat(48);
const input = { plan: 'starter' as const, email: 'paddle@example.invalid', businessName: 'Paddle QA', storeUrl: 'shop.example.invalid', callbackUrl: 'https://www.zameria.co/payment/complete', country: 'US', currency: 'USD' as const, amount: 250, expectedProvider: 'paddle' as const };
const session = { provider: 'paddle', reference, store_verified: true, paddle: { transaction_id: 'txn_' + 't'.repeat(26), environment: 'sandbox', client_token: 'test_public-fixture', success_url: input.callbackUrl + '?reference=' + reference } };

async function run() {
  const realFetch = globalThis.fetch;
  try {
    let submitted: any;
    globalThis.fetch = async (_url, init) => {
      submitted = JSON.parse(String(init?.body));
      return new Response(JSON.stringify(session));
    };
    const result = await startZameriaCheckout(input);
    assert.equal(result.provider, 'paddle');
    assert.equal(result.paddle?.transaction_id, session.paddle.transaction_id);
    assert.equal(result.authorization_url, undefined, 'Paddle uses its verified transaction, not a Paystack redirect');
    assert.equal(submitted.store_url, 'https://shop.example.invalid');
    assert.equal(submitted.payment_provider, 'paddle');
    assert.equal(submitted.plan, 'starter');

    for (const change of [
      (s: any) => { s.store_verified = false; },
      (s: any) => { s.reference = 'guessed'; },
      (s: any) => { s.paddle.transaction_id = 'txn_invalid'; },
      (s: any) => { s.paddle.client_token = 'live_wrong-environment'; },
      (s: any) => { s.paddle.environment = 'unknown'; },
      (s: any) => { s.paddle.success_url = 'https://other.example/payment/complete?reference=' + reference; },
      (s: any) => { s.paddle.success_url = 'https://www.zameria.co/login?reference=' + reference; },
      (s: any) => { s.paddle.success_url = input.callbackUrl + '?reference=another-purchase'; },
      (s: any) => { s.paddle.success_url = 'https://user:pass@www.zameria.co/payment/complete?reference=' + reference; },
      (s: any) => { s.paddle.success_url += '#unexpected'; },
    ]) {
      const bad = structuredClone(session); change(bad);
      assert.throws(() => validatePaddleSession(bad, 'https://www.zameria.co'));
    }
    await assert.rejects(startZameriaCheckout({ ...input, expectedProvider: 'paystack' }), /Payment options changed/);
    globalThis.fetch = async () => new Response(JSON.stringify({ ...session, store_verified: false }));
    await assert.rejects(startZameriaCheckout(input), /Store verification/);
    globalThis.fetch = async () => new Response(JSON.stringify({ error: 'USD checkout is not available yet.' }), { status: 503 });
    await assert.rejects(startZameriaCheckout(input), /USD checkout is not available/);

    // The return page trusts only a server-confirmed receipt; no licence is
    // inferred from a checkout.completed browser event.
    globalThis.fetch = async () => new Response(JSON.stringify({ error: 'payment has not completed' }), { status: 409 });
    await assert.rejects(verifyZameriaCheckout(reference), /payment has not completed/);
    const expiry = new Date(Date.now() + 365 * 86400000).toISOString();
    globalThis.fetch = async () => new Response(JSON.stringify({ provider: 'paddle', license_key: 'isolated-fixture', plan: 'starter', expires_at: expiry, store_domain: 'shop.example.invalid', amount: 275, status: 'active' }));
    const receipt = await verifyZameriaCheckout(reference);
    assert.equal(receipt.provider, 'paddle');
    assert.equal(receipt.amount, 275);
    const order = mapBilling([{ provider: 'paddle', reference, amount_minor: 27500, currency: 'USD', plan: 'starter', paid_at: new Date().toISOString(), invoice_number: 'PADDLE-QA' }])[0];
    assert.equal(order.paymentMethod, 'Paddle');
    assert.equal(order.total, '$275.00', 'Receipts include tax; the plan base price remains $250');
    assert.equal(order.invoiceNumber, 'PADDLE-QA');
    assert.equal(mapBilling([{ reference, amount_minor: 20000000, currency: 'NGN' }])[0].paymentMethod, 'Paystack');
    console.log('PASS: Paddle verified transaction handoff, provider changes, environment isolation, safe return URLs, pending payments, tax-inclusive receipts and legacy Paystack billing.');
  } finally { globalThis.fetch = realFetch; }
}
void run();
