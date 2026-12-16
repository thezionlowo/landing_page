import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { checkoutPricing, planCheckoutUrl } from '../lib/checkoutPricing';
import { NIGERIA_PRICING, INTERNATIONAL_PRICING } from '../lib/geoPricing';
import { startZameriaCheckout } from '../lib/zameriaCheckout';
import { CustomerAuthProvider } from '../context/CustomerAuthContext';
import { RouterProvider } from '../router/Router';
import { PlanComparisonProvider, PlanComparisonDialog } from '../components/PlanComparison';
import { SubscribePage } from '../pages/SubscribePage';
import { normalizeCheckoutStoreUrl } from '../lib/checkoutStoreUrl';

async function run() {
  for (const [input, expected] of [
    ['shop.example.com', 'https://shop.example.com'],
    [' www.Example.com/ ', 'https://www.example.com'],
    ['https://shop.example.com/', 'https://shop.example.com'],
    ['http://shop.example.com', 'http://shop.example.com'],
  ]) {
    assert.equal(normalizeCheckoutStoreUrl(input), expected);
    let payload: any;
    globalThis.fetch = async (_url, init) => {
      payload = JSON.parse(String(init?.body));
      return new Response(JSON.stringify({ authorization_url: 'https://checkout.example.invalid/test', reference: 'url-test', store_verified: true }));
    };
    await startZameriaCheckout({ plan: 'starter', email: 'qa@example.invalid', businessName: 'QA', storeUrl: input, callbackUrl: 'http://localhost/payment/complete' });
    assert.equal(payload.store_url, expected, 'Checkout submits the normalized store URL');
  }
  globalThis.fetch = async () => { throw new Error('Invalid URL must not reach checkout'); };
  for (const input of ['', '   ', 'not-a-url', 'my store.com', 'https://', 'ftp://shop.example.com', 'https://user:pass@shop.example.com', 'https://shop.example.com/wp-admin', 'shop.example.com/shop', 'shop.example.com?redirect=x', 'shop.example.com/#admin']) {
    assert.throws(() => normalizeCheckoutStoreUrl(input), /store URL|main URL/);
    await assert.rejects(startZameriaCheckout({ plan: 'starter', email: 'qa@example.invalid', businessName: 'QA', storeUrl: input, callbackUrl: 'http://localhost/payment/complete' }), /store URL|main URL/);
  }
  // Explicit regional choices survive navigation and override a different detected region.
  for (const [country, currency, starter, business, fallback] of [
    ['NG', 'NGN', 200000, 350000, INTERNATIONAL_PRICING],
    ['US', 'USD', 250, 400, NIGERIA_PRICING],
  ] as const) {
    const pricing = checkoutPricing(null, country, currency, fallback);
    assert.equal(pricing.currency, currency);
    for (const [plan, amount] of [['starter', starter], ['business', business]] as const) {
      const url = new URL(planCheckoutUrl(plan, pricing), 'http://localhost');
      assert.equal(url.searchParams.get('plan'), plan);
      assert.equal(url.searchParams.get('currency'), currency);
      const restored = checkoutPricing(null, url.searchParams.get('country'), url.searchParams.get('currency'), fallback);
      assert.equal(restored.plans[plan].amount, amount);
      const html = renderToStaticMarkup(<CustomerAuthProvider><RouterProvider initialPath="/subscribe" initialSearch={url.search}><PlanComparisonProvider><SubscribePage /></PlanComparisonProvider></RouterProvider></CustomerAuthProvider>);
      assert(html.includes(restored.plans[plan].displayPrice));
      assert(html.includes(`<strong>${restored.plans[plan].plan}</strong>`));
      assert.equal((html.match(/<input\b/g) || []).length, 3, 'Checkout requests only the three required details');
      assert(!html.includes('<select'), 'A selected plan must not require another selection step');
      assert(!html.includes('A little less admin'));
      assert(html.includes('Compare plans'));
      assert(html.includes('inputMode="url"'));
      assert(!html.includes('id="checkout-store" required="" type="url"'), 'Bare domains must reach normalization instead of native URL rejection');
      if (plan === 'starter') assert(html.includes('500 products · 5 staff accounts'));

      let submitted: Record<string, unknown> | undefined;
      globalThis.fetch = async (_url, init) => {
        submitted = JSON.parse(String(init?.body));
        return new Response(JSON.stringify({ authorization_url: 'https://checkout.example.invalid/test', reference: 'test-reference', store_verified: true }), { status: 200 });
      };
      const result = await startZameriaCheckout({ plan, amount, currency, country: restored.country, email: 'demo@example.invalid', businessName: 'Demo Shop', storeUrl: 'https://shop.example.invalid', callbackUrl: 'http://localhost/payment/complete' });
      assert.equal(submitted?.plan, plan);
      assert.equal(submitted?.currency, currency);
      assert.equal(submitted?.amount, amount);
      assert.equal(submitted?.business_name, 'Demo Shop');
      assert.equal(result.reference, 'test-reference');
    }
    const comparison = renderToStaticMarkup(<PlanComparisonDialog open pricing={pricing} selectedPlan="starter" onClose={() => {}} onSelect={() => {}} />);
    assert(comparison.includes(pricing.plans.starter.displayPrice));
    assert(comparison.includes(pricing.plans.business.displayPrice));
    assert(!comparison.includes(currency === 'NGN' ? '$250' : '₦200,000'));
    assert(comparison.includes('Keep Starter'));
    assert(comparison.includes('Choose Business'));
    assert(comparison.includes('Unlimited'));
    assert(comparison.includes('Up to 5'));
    assert(comparison.includes('One per staff account'));
    assert(comparison.includes('scope="col"'));
    assert(comparison.includes('Close plan comparison'));
  }
  // A quote selected on the pricing page survives account restoration and geolocation.
  for (const customer of [
    null,
    { country: 'Nigeria', currency: 'NGN' },
    { country: 'US', currency: 'USD' },
    { billingAddress: { country: 'Nigeria' } },
    { billingAddress: { country: 'GB' } },
    { currency: 'NGN' },
    { currency: 'USD' },
  ]) {
    for (const pricing of [INTERNATIONAL_PRICING, NIGERIA_PRICING]) {
      for (const plan of ['starter', 'business'] as const) {
        const url = new URL(planCheckoutUrl(plan, pricing), 'http://localhost');
        for (const fallback of [NIGERIA_PRICING, INTERNATIONAL_PRICING]) {
          const selected = checkoutPricing(customer, url.searchParams.get('country'), url.searchParams.get('currency'), fallback);
          assert.equal(selected.currency, pricing.currency, 'An account must not silently replace the selected checkout currency');
          assert.equal(selected.plans[plan].amount, pricing.plans[plan].amount);
          assert.equal(checkoutPricing(customer, null, pricing.currency, fallback).currency, pricing.currency);
        }
      }
    }
  }
  // Account purchases without an explicit quote still default to the saved billing region.
  assert.equal(checkoutPricing({ country: 'Nigeria' }, null, null, INTERNATIONAL_PRICING).currency, 'NGN');
  assert.equal(checkoutPricing({ currency: 'USD' }, null, null, NIGERIA_PRICING).currency, 'USD');
  assert.equal(checkoutPricing({ billingAddress: { country: 'GB' } }, null, null, NIGERIA_PRICING).currency, 'USD');
  const validInput = { plan: 'starter' as const, email: 'demo@example.invalid', businessName: 'Demo', storeUrl: 'https://shop.example.invalid', callbackUrl: 'http://localhost/payment/complete' };
  // Older backends cannot bypass the new gate by returning only a payment URL.
  for (const store_verified of [undefined, false, 'true']) {
    globalThis.fetch = async () => new Response(JSON.stringify({ authorization_url: 'https://checkout.example.invalid/test', reference: 'unverified', store_verified }));
    await assert.rejects(startZameriaCheckout(validInput), /Store verification is currently unavailable/);
  }
  globalThis.fetch = async () => new Response(JSON.stringify({ error: 'We couldn’t verify WooCommerce. No payment has been started.', code: 'store_verification_failed' }), { status: 422 });
  await assert.rejects(startZameriaCheckout(validInput), /couldn’t verify WooCommerce/);
  globalThis.fetch = async () => new Response(JSON.stringify({ error: 'Checkout unavailable' }), { status: 503 });
  await assert.rejects(startZameriaCheckout({ plan: 'starter', email: 'demo@example.invalid', businessName: 'Demo', storeUrl: 'https://shop.example.invalid', callbackUrl: 'http://localhost/payment/complete' }), /Checkout unavailable/);
  console.log('Checkout comparison passed: NGN/USD × both plans, explicit quotes across account restoration, saved-region fallback, minimal forms, comparison choices, payment payloads and errors. No real payment was initiated.');
}
void run();
