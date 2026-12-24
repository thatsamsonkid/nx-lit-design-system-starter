import { canRegisterCustomElements } from './platform.js';

/**
 * Runs `register` only in a browser runtime that exposes `customElements`.
 *
 * Use this from consumer bootstrap or from a future `@acme-ds/ui-angular`
 * directive. Never import `@acme-ds/ui/<tag>/define` at module top level in
 * `@acme-ds/ui-angular`: those modules register custom elements and must
 * stay behind this guard or an equivalent `typeof customElements` check.
 */
export function registerCustomElementsWhenBrowser(
  register: () => void,
  platformId?: object | string,
): void {
  if (!canRegisterCustomElements(platformId)) {
    return;
  }
  register();
}

/**
 * Dynamically imports a `@acme-ds/ui/<tag>/define` module only in the browser.
 *
 * ```ts
 * await importDefineWhenBrowser(() => import('@acme-ds/ui/text-input/define'));
 * ```
 */
export async function importDefineWhenBrowser(
  loadDefineModule: () => Promise<unknown>,
  platformId?: object | string,
): Promise<void> {
  if (!canRegisterCustomElements(platformId)) {
    return;
  }
  await loadDefineModule();
}
