import { ArrowRight, ArrowUpRight, Check, ChevronDown, Globe2, Layers, Package, ReceiptText, ShoppingBag, Users } from 'lucide-react';
import { HOME_FAQS } from '../content/homeFaqs';
import { SiteHeader, SiteFooter } from '../components/SiteChrome';
import { PricingSection } from '../components/PricingSection';

function ProductPreview() {
  return <figure className="zw-product-figure">
    <div className="zw-product-window" role="img" aria-label="Illustrative sample checkout: a cleanser and vitamin C serum in a basket, totalling ₦25,000">
      <div className="zw-window-bar"><span><img src="/zameria-icon.png" width="22" height="22" alt="" /> ZAMERIA <i>/</i> Point of sale</span><small>Sample store</small></div>
      <div className="zw-window-main"><div className="zw-window-rail" aria-hidden="true"><ShoppingBag size={19} /><ReceiptText size={19} /><Package size={19} /><Users size={19} /></div>
        <div className="zw-mini-catalogue"><div className="zw-mini-heading"><strong>Your products</strong><span>Catalogue</span></div><div className="zw-mini-grid">{[
          ['Daily face cleanser', 'cleanser', '8,500'], ['Vitamin C serum', 'vitaminc', '16,500'], ['Everyday moisturiser', 'moisturizer', '12,000'], ['Daily sunscreen', 'sunscreen', '13,000'],
        ].map(([name, image, price]) => <div className="zw-mini-product" key={name}><img src={`/products/${image}.jpg`} width="160" height="140" alt="" /><strong>{name}</strong><span>₦{price}</span></div>)}</div></div>
        <div className="zw-mini-basket"><div><span className="zw-mini-label">SAMPLE BASKET</span><h3>Current sale.</h3><span className="zw-mini-customer"><Users size={13} /> Walk-in customer</span></div><div className="zw-basket-lines"><div><span>Daily face cleanser<small>1 × ₦8,500</small></span><strong>₦8,500</strong></div><div><span>Vitamin C serum<small>1 × ₦16,500</small></span><strong>₦16,500</strong></div></div><div className="zw-basket-total"><span>Total <small>2 items</small></span><strong>₦25,000</strong></div><div className="zw-basket-action">Proceed to checkout <ArrowRight size={15} /></div></div>
      </div>
    </div>
    <figcaption><span>Illustrative checkout · Sample data</span></figcaption>
  </figure>;
}

export function HomePage() {
  return <div className="hm-home zw-home"><a className="hm-skip-link" href="#main-content">Skip to content</a><SiteHeader /><main id="main-content">
    <section className="zw-hero"><div className="zw-container zw-hero-grid"><div className="zw-hero-copy"><span className="zw-eyebrow"><span className="zw-status-dot" /> POINT OF SALE FOR WOOCOMMERCE</span><h1>Your shop and website.<br /><span>One connected POS.</span></h1><p>Sell in-store with the same catalogue as your website. Keep stock, orders and customers connected, without managing two separate systems.</p><div className="zw-actions"><a className="zw-button" href="/get-started">Start your 14-day trial <ArrowRight size={17} /></a></div><p className="zw-reassurance"><Check size={13} />No credit card <span>·</span> Starts when your eligible store is activated</p></div><ProductPreview /></div></section>
    <section id="product" className="zw-section zw-product-section"><div className="zw-container"><div className="zw-section-heading"><div><span className="zw-eyebrow">ONE WORKSPACE</span><h2>The counter is only<br />part of the story.</h2></div></div><div className="zw-capabilities">{[
      { Icon: ShoppingBag, name: 'Sell and hold orders.', copy: 'Build a basket, save a sale for later, record payment and issue a receipt.', href: '/woocommerce-pos', link: 'Point of sale' },
      { Icon: Layers, name: 'Keep stock connected.', copy: 'Share product and stock changes between your shop and website through sync.', href: '/woocommerce-inventory-sync', link: 'Inventory sync' },
      { Icon: Users, name: 'Know the customer.', copy: 'Find customer details and purchase history in the same workspace as your orders.', href: '/woocommerce-retail-pos', link: 'Connected retail' },
    ].map(({ Icon, name, copy, href, link }) => <article key={name}><Icon size={24} /><h3>{name}</h3><p>{copy}</p><a className="zw-link" href={href}>{link}<ArrowUpRight size={15} /></a></article>)}</div></div></section>
    <section id="how-it-works" className="zw-section zw-connect"><div className="zw-container zw-connect-grid"><div><span className="zw-eyebrow">AN EXTENSION OF YOUR STORE</span><h2>Keep WooCommerce.<br /><span>Connect your counter.</span></h2><p>Your WooCommerce store stays at the centre. The plugin connects it to the POS; your account manages your access.</p><a href="/get-started" className="zw-button zw-button-white">Connect your store <ArrowRight size={17} /></a><div className="zw-store-pair"><span><Globe2 size={18} /> WooCommerce</span><span aria-hidden="true">↔</span><span><img src="/zameria-icon.png" alt="" width="22" height="22" /> ZAMERIA</span></div></div><ol className="zw-steps">{[
      ['Create your account', 'Use your business name and email. Your account dashboard guides your setup.'],
      ['Install the WordPress plugin', 'Download it from your account, upload it in WordPress and connect your store. Your eligible store’s 14-day trial starts on activation.'],
      ['Open the POS', 'Sign in with your staff account, let your catalogue sync and make your first sale.'],
    ].map(([title, copy], i) => <li key={title}><span>0{i + 1}</span><div><h3>{title}</h3><p>{copy}</p></div></li>)}</ol></div></section>
    <PricingSection />
    <section id="faq" className="zw-section zw-faq"><div className="zw-container zw-faq-grid"><div><span className="zw-eyebrow">A FEW USEFUL ANSWERS</span><h2>Before your<br />first sale.</h2><p>Need help with your store?</p><div className="zw-support-contact"><div><a href="mailto:hello@zameria.co">Send us an Email</a>.</div><div><a href="https://wa.me/2348122342436" target="_blank" rel="noopener noreferrer">Send a WhatsApp message</a></div></div></div><div>{HOME_FAQS.map(([question, answer], i) => <details key={question} open={i === 0 ? true : undefined}><summary>{question}<ChevronDown size={17} /></summary><p>{answer}</p></details>)}</div></div></section>
    <section className="zw-final"><div className="zw-container"><div><h2>Your store. Ready for the counter.</h2><p>14 days of Business access. No card required.</p></div><a className="zw-button" href="/get-started">Start your free trial <ArrowRight size={17} /></a></div></section>
  </main><SiteFooter /></div>;
}
