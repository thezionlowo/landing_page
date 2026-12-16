/** Match checkout's domain-based licence binding without discarding a store path. */
export function normalizeCheckoutStoreUrl(value: string): string {
  const raw = value.trim();
  const invalid = 'Enter your store URL, for example yourstore.com or https://yourstore.com.';
  if (!raw || /\s/.test(raw)) throw new Error(invalid);
  let url: URL;
  try {
    url = new URL(/^[a-z][a-z\d+.-]*:/i.test(raw) ? raw : `https://${raw}`);
  } catch { throw new Error(invalid); }
  if (!['https:', 'http:'].includes(url.protocol) || !url.hostname || url.username || url.password ||
      (!url.hostname.includes('.') && url.hostname !== 'localhost') ||
      !url.hostname.split('.').every(label => /^[a-z\d](?:[a-z\d-]*[a-z\d])?$/i.test(label))) {
    throw new Error(invalid);
  }
  if ((url.pathname && url.pathname !== '/') || url.search || url.hash) {
    throw new Error('Use your store’s main URL, for example https://yourstore.com, without /wp-admin, a page path or query parameters.');
  }
  return url.origin;
}
