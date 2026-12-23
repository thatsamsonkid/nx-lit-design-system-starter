import {
  CSSStyleSheet,
  customElements,
  CustomElementRegistry,
  Document,
  document,
  Element,
  HTMLElement,
  ShadowRoot,
  window,
} from '@lit-labs/ssr-dom-shim';

Object.assign(globalThis, {
  CSSStyleSheet,
  customElements,
  CustomElementRegistry,
  Document,
  document,
  Element,
  HTMLElement,
  ShadowRoot,
  window,
});
