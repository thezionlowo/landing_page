import { useClientReady } from '../lib/useClientReady';
import { useCustomerAuth } from "../context/CustomerAuthContext";
import { useRef, useState } from "react";
import { ArrowDown, ArrowRight, ArrowUpRight, Menu, X } from "lucide-react";

export function BrandMark({ light = false }: { light?: boolean }) {
  return (
    <a href="/" aria-label="ZAMERIA home" className="hm-logo">
      <img
        src={light ? "/zameria-logo-white.png" : "/zameria-logo-header.png"}
        alt="ZAMERIA"
        width="156"
        height="34"
      />
    </a>
  );
}

export function SiteHeader() {
  const { isAuthenticated: sessionAuthenticated } = useCustomerAuth();
  const clientReady = useClientReady();
  const isAuthenticated = clientReady && sessionAuthenticated;
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLButtonElement>(null);
  return (
    <>
      <header
        className="hm-header zw-header"
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            setOpen(false);
            menuRef.current?.focus();
          }
        }}
      >
        <div className="hm-wrap hm-nav">
          <BrandMark />
          <nav aria-label="Main navigation" className="hm-desktop-nav">
            <a href="/#product">Product</a>
            <a href="/#how-it-works">How it works</a>
            <a href="/#pricing">Pricing</a>
          </nav>
          <div className="hm-nav-actions">
            <a
              href={isAuthenticated ? "/account" : "/login"}
              className="hm-login"
            >
              {isAuthenticated ? "Your account" : "Log in"}{" "}
              <ArrowUpRight size={14} />
            </a>
            <a
              href={isAuthenticated ? "/account" : "/get-started"}
              className="hm-button hm-button-small"
            >
              {isAuthenticated ? "Open workspace" : "Start free trial"}{" "}
              <ArrowRight size={15} />
            </a>
          </div>
          <button
            className="hm-menu-toggle"
            type="button"
            aria-label={open ? "Close navigation" : "Open navigation"}
            aria-expanded={open}
            aria-controls="hm-mobile-navigation"
            ref={menuRef}
            onClick={() => setOpen(!open)}
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
        {open && (
          <nav
            id="hm-mobile-navigation"
            className="hm-mobile-nav"
            aria-label="Mobile navigation"
          >
            {[
              ["Product", "/#product"],
              ["How it works", "/#how-it-works"],
              ["Pricing", "/#pricing"],
              [
                isAuthenticated ? "Your account" : "Log in",
                isAuthenticated ? "/account" : "/login",
              ],
            ].map(([label, href]) => (
              <a key={href} href={href} onClick={() => setOpen(false)}>
                {label}
                <ArrowUpRight size={16} />
              </a>
            ))}
            <a
              href={isAuthenticated ? "/account" : "/get-started"}
              className="hm-button"
              onClick={() => setOpen(false)}
            >
              {isAuthenticated
                ? "Open your workspace"
                : "Start your free trial"}{" "}
              <ArrowRight size={16} />
            </a>
          </nav>
        )}
      </header>
    </>
  );
}

export function SiteFooter() {
  return <footer className="zw-footer"><div className="zw-container"><div className="zw-footer-grid"><div className="zw-footer-brand"><BrandMark light /><p>Point of sale for your shop.<br />Connected to WooCommerce.</p><a href="mailto:hello@zameria.co">hello@zameria.co <ArrowUpRight size={14} /></a></div><div><h2>Product</h2><a href="/woocommerce-pos">Point of sale</a><a href="/woocommerce-inventory-sync">Inventory sync</a><a href="/woocommerce-retail-pos">Connected retail</a><a href="/hardware-compatibility">Hardware & setup</a><a href="/solutions/offline-pos">Offline selling</a></div><div id="industries"><h2>Retail guides</h2><a href="/industries/beauty">Beauty & skincare</a><a href="/industries/fashion">Fashion & accessories</a><a href="/industries/supermarkets">Groceries</a><a href="/industries/electronics">Electronics</a><a href="/alternatives">Compare your options</a></div><div><h2>Your account</h2><a href="/get-started">Start your free trial</a><a href="/login">Merchant login</a><a href="https://pos.zameria.co" target="_blank" rel="noopener noreferrer">Open your POS <ArrowUpRight size={12} /></a><a href="/api/plugin/download">Download the plugin <ArrowDown size={12} /></a><a href="mailto:hello@zameria.co">Get support</a></div></div><div className="zw-footer-bottom"><span>© {new Date().getFullYear()} ZAMERIA</span><nav aria-label="Legal and social links"><a href="/terms">Terms</a><a href="/privacy">Privacy</a><a href="/refunds">Refunds</a><a href="https://instagram.com/zameriahq" target="_blank" rel="noopener noreferrer">Instagram</a><a href="https://www.linkedin.com/company/zameria" target="_blank" rel="noopener noreferrer">LinkedIn</a></nav></div></div></footer>;
}
