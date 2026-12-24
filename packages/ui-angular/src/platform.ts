import { isPlatformBrowser } from '@angular/common';

/**
 * True when the current runtime can register custom elements.
 * Safe to call during Angular SSR: Node has no `customElements` global.
 */
export function isCustomElementsAvailable(): boolean {
  return typeof customElements !== 'undefined';
}

/**
 * True when custom-element registration is safe.
 *
 * Pass Angular's `PLATFORM_ID` when calling from an injectable or bootstrap
 * hook. Omit it in plain browser entry points and rely on the `customElements`
 * guard alone.
 */
export function canRegisterCustomElements(platformId?: object | string): boolean {
  if (platformId !== undefined && !isPlatformBrowser(platformId)) {
    return false;
  }
  return isCustomElementsAvailable();
}
