import { useEffect, useState } from 'react';
import { ZAMERIA_API_BASE } from '../lib/zameriaCheckout';

export interface PaymentOption { provider: 'paystack' | 'paddle'; available: boolean; auto_renewal: boolean; tax_exclusive: boolean }
interface PaymentOptions { usd: PaymentOption; ngn: PaymentOption }
const legacy: PaymentOptions = { usd: { provider: 'paystack', available: true, auto_renewal: false, tax_exclusive: false }, ngn: { provider: 'paystack', available: true, auto_renewal: false, tax_exclusive: false } };
let cached: { expires: number; promise: Promise<PaymentOptions> } | null = null;
export function loadCheckoutOptions(): Promise<PaymentOptions> {
  if (!cached || Date.now() > cached.expires) {
    cached = { expires: Date.now() + 30000, promise: fetch(`${ZAMERIA_API_BASE}/checkout/options`, { cache: 'no-store', signal: AbortSignal.timeout(5000) }).then(async response => {
      if (!response.ok) throw new Error('Checkout options unavailable');
      const data = await response.json();
      for (const key of ['usd', 'ngn']) {
        const option = data?.[key];
        if (!option || !['paystack', 'paddle'].includes(option.provider) || typeof option.available !== 'boolean' || typeof option.auto_renewal !== 'boolean' || typeof option.tax_exclusive !== 'boolean') throw new Error('Invalid checkout options');
      }
      return data as PaymentOptions;
    }).catch(() => legacy) };
  }
  return cached.promise;
}
export function useCheckoutOptions(currency: 'USD' | 'NGN') {
  const [options, setOptions] = useState<PaymentOptions | null>(null);
  useEffect(() => { let active = true; void loadCheckoutOptions().then(value => { if (active) setOptions(value); }); return () => { active = false; }; }, []);
  return { option: (options || legacy)[currency === 'USD' ? 'usd' : 'ngn'], loading: options === null };
}
