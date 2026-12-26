const SAFE_URL_PROTOCOLS = new Set(['http:', 'https:', 'mailto:', 'tel:']);

/**
 * Returns `href` when it uses a safe URL scheme or a relative reference, or
 * `undefined` when it uses a disallowed scheme such as `javascript:` or `data:`.
 */
export function sanitizeHref(href: string | undefined): string | undefined {
  if (typeof href !== 'string') {
    return undefined;
  }
  const trimmed = href.trim();
  if (trimmed.length === 0) {
    return href;
  }
  // Strip ASCII control characters and whitespace before inspecting the scheme
  // so obfuscated schemes (e.g. `\tjavascript:`) cannot bypass validation.
  // eslint-disable-next-line no-control-regex
  const normalized = trimmed.replace(/[\u0000-\u001f\u007f\s]+/g, '');
  const schemeMatch = /^([a-zA-Z][a-zA-Z0-9+.-]*):/.exec(normalized);
  if (!schemeMatch) {
    return href;
  }
  const protocol = `${schemeMatch[1]!.toLowerCase()}:`;
  return SAFE_URL_PROTOCOLS.has(protocol) ? href : undefined;
}
