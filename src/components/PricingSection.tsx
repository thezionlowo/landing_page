import { Check, ArrowRight, ArrowUpRight, ShieldCheck, Store, Zap } from 'lucide-react';
import { useGeoPricing } from '../services/geoPricingService';
import { useCheckoutOptions } from '../services/checkoutOptions';
import { useClientReady } from '../lib/useClientReady';
import { useRouter } from '../router/Router';
import { checkoutPricing, planCheckoutUrl } from '../lib/checkoutPricing';

export function PricingSection({ standalone = false }: { standalone?: boolean }) {
  const { geo: detected, setCountry } = useGeoPricing();
  const { search, navigate } = useRouter();
  const clientReady = useClientReady();
  const params = new URLSearchParams(search);
  const geo = standalone && clientReady ? checkoutPricing(null, params.get('country'), params.get('currency'), detected) : detected;
  const isNigeria = geo.isNigeria;
  const { option: paymentOption } = useCheckoutOptions(geo.currency);
  const chooseRegion = (code: string) => {
    setCountry(code);
    if (standalone) navigate(`/pricing?country=${code}&currency=${code === 'NG' ? 'NGN' : 'USD'}`);
  };
  const Heading = standalone ? 'h1' : 'h2';
  return <section id="pricing" className="saas-section saas-pricing zw-pricing"><div className="saas-container"><div className="zw-pricing-heading"><div><span className="zw-eyebrow">PRICING</span><Heading>One store.<br />One annual plan.</Heading><p>Start with 14 days of Business access.<br />Choose your plan when you’re ready.</p></div><div className="saas-region" role="group" aria-label="Pricing region"><button aria-pressed={isNigeria} onClick={() => chooseRegion('NG')}>Nigeria <span>NGN</span></button><button aria-pressed={!isNigeria} onClick={() => chooseRegion('US')}>International <span>USD</span></button></div></div><div className="saas-plans">{(['starter', 'business'] as const).map(plan => { const details = geo.plans[plan]; const business = plan === 'business'; return <article className={`saas-plan ${business ? 'saas-plan-business' : ''}`} key={plan}><div className="saas-plan-title"><span>{business ? <Zap size={21} /> : <Store size={21} />}{details.plan}</span>{business && <small>MORE CAPACITY</small>}</div><p>{business ? 'For a growing catalogue and team.' : 'For a smaller catalogue and team.'}</p><div className="saas-plan-price"><strong>{details.displayPrice}</strong><span>/ year</span></div><span className="saas-plan-interval">Billed annually in {geo.currency}.{paymentOption.tax_exclusive ? ' Tax added at checkout.' : ''}</span><div className="saas-plan-divider">{business ? 'Everything in Starter, with more room.' : 'Your connected retail essentials.'}</div><ul>{details.features.map(feature => <li key={feature}><Check size={15} />{feature.replace('real-time inventory synchronization', 'inventory synchronization')}</li>)}</ul><a className={`saas-button ${business ? '' : 'saas-button-secondary'}`} href={planCheckoutUrl(plan, geo)}>Choose {details.plan}<ArrowRight size={16} /></a></article>; })}</div><div className="saas-pricing-footer"><span><ShieldCheck size={15} /> Secure checkout</span><span><Check size={15} /> {paymentOption.auto_renewal ? 'Renews annually until canceled' : 'Renew annually through checkout'}</span><a href="/get-started">Start with the free trial <ArrowUpRight size={14} /></a></div></div></section>;
}
