# Agent notes

This repository is **public**. Keep every change starter-safe: no employer names, proprietary code, secrets, tokens, private URLs, or internal package registries.

## Architecture contract

- pnpm workspaces + TypeScript project references.
- Nx orchestrates `build`, `lint`, `typecheck`, `cem`, and `test`.
- `packages/tokens` (`@acme-ds/tokens`) ships CSS only.
- `packages/ui` (`@acme-ds/ui`) ships Lit custom elements for vanilla HTML/JS.
- `apps/vanilla-fixture` is the reference consumer.
- Do not scaffold `packages/ui-angular` or `packages/ui-react` until those follow-up PRs. Future Angular wrappers stay thin and live in `packages/ui-angular`. Future React wrappers use `@lit/react` in `packages/ui-react`.
- All packages stay `"private": true` until publishing is explicitly requested.

## Styling

- Components use plain scoped CSS in `static styles`, backed by `--ds-*` tokens.
- **No Tailwind inside Shadow DOM.** Host apps may import `@acme-ds/tokens/tailwind.css` to map the same tokens into a Tailwind theme.
- Expose `::part()` only when host styling needs it. `ds-button` exposes `part="base"`.

## Class vs `define` split

- `@acme-ds/ui/button` exports `DsButton` and types. It must not call `customElements.define()`.
- `@acme-ds/ui/button/define` imports the class and registers `<ds-button>` if it is not already defined.
- The root barrel re-exports classes only. Importing `@acme-ds/ui` must not register every component as a side effect.

## `lit` peer dependency

Declare `lit` as a `peerDependency` of `@acme-ds/ui`. Keep `lit` and `@lit/*` external in library builds so consumers share one Lit copy and Node/browser conditional exports keep working.

## TypeScript pin

Pin `typescript` to `~6.0.3`. Do not install TypeScript 7.x. Nx 24.1.1, `typescript-eslint@8.77.0`, and upcoming Angular compiler CLI releases require `<6.1`. Use `experimentalDecorators: true` and `useDefineForClassFields: false` for Lit 3 decorators.

`@custom-elements-manifest/analyzer@0.11.0` bundles TypeScript `~5.4.2`. Keep component source syntax compatible with that analyzer.

## Events, slots, and SSR

- Custom events are prefixed (`ds-press`), `bubbles: true`, `composed: true`, and include typed `detail`.
- Do not dispatch interaction events when the control is `disabled`.
- Prefer slots over string label props. Collections should be slotted, not passed as JSON attributes.
- Keep `constructor()`, `connectedCallback()`, and `render()` free of browser globals (`window`, `document`, `ResizeObserver`, `localStorage`).

## Future form controls

Form-associated controls should use `ElementInternals` and constraint validation (`setValidity`, `setFormValue`) rather than trying to submit from a native control hidden in Shadow DOM. `ds-button` forwards `type` for semantics; full form association is out of scope for this foundation.
