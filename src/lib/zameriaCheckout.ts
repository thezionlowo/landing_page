import { normalizeCheckoutStoreUrl } from './checkoutStoreUrl';

const configuredApiBase = (import.meta as any).env?.VITE_ZAMERIA_API_URL as string | undefined;

export const ZAMERIA_API_BASE = (configuredApiBase || 'https://scoreflip-go-hwsgspeycq-uc.a.run.app/api/v1/zameria').replace(/\/$/, '');

export type ZameriaPlan = 'starter' | 'business';

export interface PaddleCheckoutData {
  transaction_id: string;
  environment: 'sandbox' | 'production';
  client_token: string;
  success_url: string;
}
export interface CheckoutSession {
  provider?: 'paystack' | 'paddle';
  reference: string;
  authorization_url?: string;
  paddle?: PaddleCheckoutData;
}

export interface VerifiedCheckout {
  status?: string;
  license_id?: string;
  email?: string;
  business_name?: string;
  license_key: string;
  plan: ZameriaPlan;
  expires_at: string;
  store_domain?: string;
  payment_reference?: string;
  country?: string;
  currency?: 'NGN' | 'USD';
  amount?: number;
  price?: string;
  provider?: 'paystack' | 'paddle';
  invoice_number?: string;
}

export async function startZameriaCheckout(input: {
  plan: ZameriaPlan;
  email: string;
  businessName: string;
  storeUrl: string;
  callbackUrl: string;
  country?: string;
  currency?: 'NGN' | 'USD';
  amount?: number;
  expectedProvider?: 'paystack' | 'paddle';
}): Promise<CheckoutSession> {
  const storeUrl = normalizeCheckoutStoreUrl(input.storeUrl);
  const response = await fetch(`${ZAMERIA_API_BASE}/checkout`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      plan: input.plan,
      email: input.email,
      business_name: input.businessName,
      store_url: storeUrl,
      callback_url: input.callbackUrl,
      country: input.country,
      currency: input.currency,
      amount: input.amount,
      ...(input.expectedProvider === 'paddle' ? { payment_provider: 'paddle' } : {}),
    }),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.reference) {
    throw new Error(data.error || 'Unable to start secure checkout. Please try again.');
  }
  if (data.store_verified !== true) {
    throw new Error('Store verification is currently unavailable. Please try again later or contact support before paying.');
  }
  if (input.expectedProvider && input.expectedProvider !== (data.provider || 'paystack')) throw new Error('Payment options changed. Reload checkout and review the payment terms before continuing.');
  if (data.provider === 'paddle') return validatePaddleSession(data, new URL(input.callbackUrl).origin);
  if (data.provider && data.provider !== 'paystack') throw new Error('Unsupported payment provider. Please contact support.');
  const paymentUrl = new URL(data.authorization_url || '');
  if (paymentUrl.protocol !== 'https:' || paymentUrl.username || paymentUrl.password) throw new Error('Invalid secure checkout URL. Please contact support.');
  return data;
}

export function validatePaddleSession(data: any, expectedOrigin: string): CheckoutSession {
  const p = data?.paddle;
  if (!/^zmr_[a-f0-9]{48}$/.test(data?.reference || '') || data?.store_verified !== true ||
      !/^txn_[a-z0-9]{26}$/.test(p?.transaction_id || '') || !['sandbox', 'production'].includes(p?.environment) ||
      typeof p?.client_token !== 'string' || typeof p?.success_url !== 'string' || !p.client_token.startsWith(p.environment === 'sandbox' ? 'test_' : 'live_')) throw new Error('Invalid Paddle checkout. Please contact support before paying.');
  const success = new URL(p.success_url);
  if (!['http:', 'https:'].includes(success.protocol) || success.username || success.password || success.hash || success.origin !== expectedOrigin || success.pathname !== '/payment/complete' || success.searchParams.get('reference') !== data.reference) throw new Error('Invalid payment return URL. Please contact support.');
  return data;
}

export async function resumePaddleCheckout(transactionId: string): Promise<CheckoutSession> {
  if (!/^txn_[a-z0-9]{26}$/.test(transactionId)) throw new Error('Invalid payment link.');
  const response = await fetch(`${ZAMERIA_API_BASE}/checkout/paddle-session?transaction_id=${encodeURIComponent(transactionId)}`, { cache: 'no-store', signal: AbortSignal.timeout(12000) });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'Could not resume checkout. Contact support before paying again.');
  return validatePaddleSession(data, window.location.origin);
}

export class CheckoutVerificationError extends Error {
  constructor(message: string, public status: number) { super(message); }
}

export async function verifyZameriaCheckout(reference: string, signal?: AbortSignal): Promise<VerifiedCheckout> {
  const timeout = AbortSignal.timeout(12000);
  const response = await fetch(`${ZAMERIA_API_BASE}/checkout/verify?reference=${encodeURIComponent(reference)}`, { cache: 'no-store', signal: signal ? AbortSignal.any([signal, timeout]) : timeout });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.license_key) {
    throw new CheckoutVerificationError(data.error || 'Payment has not completed yet.', response.status);
  }
  if (!['starter', 'business'].includes(data.plan) || !data.store_domain || !Number.isFinite(Date.parse(data.expires_at))) throw new CheckoutVerificationError('We could not confirm the licence details. Contact support with your payment reference.', 502);
  if (Date.parse(data.expires_at) <= Date.now()) throw new CheckoutVerificationError('This licence has expired. Open your account to review your plan or contact support.', 403);
  if (data.status && data.status !== 'active') throw new CheckoutVerificationError('Your payment is recorded, but licence access is not active. Contact support before making another payment.', 403);
  return data;
}
