import { Check, Globe2, Plug, Store } from 'lucide-react';

/** Shared context around the existing account forms. */
export function AuthStory() {
  return <aside className="zw-auth-story"><span className="zw-eyebrow">YOUR ZAMERIA ACCOUNT</span><h2>Your store.<br />All together.</h2><p>Connect WooCommerce, download your plugin and manage your plan from one account.</p><div className="zw-auth-connection" aria-hidden="true"><Globe2 size={28} /><span /><Plug size={24} /><span /><Store size={28} /></div><ul><li><Check size={16} />An existing WooCommerce store</li><li><Check size={16} />Your catalogue at the counter</li><li><Check size={16} />Staff access based on their role</li></ul><a href="/">Back to ZAMERIA →</a></aside>;
}
