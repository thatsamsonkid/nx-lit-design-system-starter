# `@acme-ds/ui-angular`

Thin Angular 22 foundation for `@acme-ds/ui` Lit custom elements. Production
directives for form-associated tags land in follow-up PRs; this package
ships the shared SSR-safe registration helpers and the Signal Forms contract
those directives will follow.

`"private": true` until publishing is explicitly requested.

## Contract

- Angular 22 **Signal Forms** only: directives implement
  `FormValueControl<T>` or `FormCheckboxControl` from `@angular/forms/signals`.
- Those controls work with Signal Forms (`[formField]`), Reactive Forms
  (`formControlName`), and Template-Driven Forms (`ngModel`) with no extra
  adapter.
- Never implement both `ControlValueAccessor` and
  `FormValueControl` / `FormCheckboxControl` on the same directive.
- `FormValueControl` **must not** declare `checked`.
- `FormCheckboxControl` **must not** declare `value`.
- Prefer standalone element-selector directives on the real `ds-*` tag
  (`selector: 'ds-text-input'`) so attributes and slotted content stay on the
  custom element with no wrapper DOM.
- Keep host listeners writing DOM events back to `model()`. Do not register
  `effect()` calls for form state.
- `strictTemplates` rejects `[value]` / `[checked]` / `[disabled]` host
  property bindings on `ds-*` tags unless `CUSTOM_ELEMENTS_SCHEMA` is present.
  Assign those host properties in `afterRenderEffect`. Lit property setters
  schedule the re-render.
- Chromium coverage in `apps/angular-fixture` traced a stale inner `<input>`
  after `disabled` flipped `true` -> `false` to Lit form-associated update
  order. Reflecting the host `disabled` attribute after `render()` called
  `formDisabledCallback` while `isUpdatePending` was still true, so the
  nested `requestUpdate()` was dropped. The host `disabled` property and
  attribute were already `false`, `updateComplete` had settled, and the
  inner `<input>.disabled` stayed `true` until a later `requestUpdate()`.
  Direct property assignment reproduced the same stale inner control;
  `Renderer2.setProperty` was unused in the fixture. `@acme-ds/ui` now
  reflects `disabled` in `willUpdate()` so form-disabled state is current
  before the inner control renders. `#53`–`#59` should assign host
  properties in `afterRenderEffect` and wait for the host `updateComplete`
  when asserting inner control state.
- Never duplicate Lit markup, Shadow DOM CSS, or component logic.

Peer dependencies: `@angular/core`, `@angular/common`, and `@angular/forms`
`>=22.0.0`, `@acme-ds/ui`, and `lit ^3.3.3`.

## SSR and registration

`@acme-ds/ui-angular` never registers custom elements or touches `window`,
`document`, or `ElementInternals` at module load.

Import `@acme-ds/ui/<tag>/define` only in the browser, or through consumer
bootstrap:

```ts
import { importDefineWhenBrowser } from '@acme-ds/ui-angular';

await importDefineWhenBrowser(() => import('@acme-ds/ui/text-input/define'));
```

`importDefineWhenBrowser` / `registerCustomElementsWhenBrowser` no-op when
`customElements` is missing. Pass Angular `PLATFORM_ID` when calling from an
injectable so server renders skip registration even if a DOM shim is present.

Class entries such as `@acme-ds/ui/text-input` stay safe to import on the
server. Define entries do not.

## Follow-up directives

`#53`–`#59` add the production element-selector directives. This package
intentionally exports no `ds-*` directives yet, so those PRs stay focused.

## Reactive Forms dirty timing

On Angular 22.3.2, `apps/angular-fixture` Chromium coverage observes that
`FormControl.dirty` is already `true` inside the `valueChanges` subscriber
when a fixture `FormValueControl` writes through Reactive Forms interop.
That matches the fix for
[angular/angular#70554](https://github.com/angular/angular/issues/70554).
