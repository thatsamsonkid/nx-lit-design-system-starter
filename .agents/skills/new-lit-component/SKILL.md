---
name: new-lit-component
description: Add a new Lit component to packages/ui using the ds-button pattern, including class vs define split, package exports, tokens, events, CEM, tests, and the vanilla fixture. Use when scaffolding or implementing a new @acme-ds/ui custom element.
---

# New Lit component

Follow `ds-button` as the reference implementation. Read these files before writing code:

- `packages/ui/src/button/ds-button.ts`
- `packages/ui/src/button/define.ts`
- `packages/ui/src/button/ds-button.browser.test.ts`
- `packages/ui/src/index.ts`
- `packages/ui/src/exports.node.test.ts`
- `packages/ui/src/test/browser-setup.ts`
- `packages/ui/vite.config.ts`
- `packages/ui/package.json`
- `packages/ui/custom-elements-manifest.config.mjs`
- `packages/ui/project.json`
- `packages/tokens/src/tokens.css`
- `apps/vanilla-fixture/index.html`
- `apps/vanilla-fixture/src/main.ts`
- `scripts/check-package-exports.mjs`
- `AGENTS.md`

Stay inside packages and apps that already exist on `main`. Do not add wrapper packages, extra apps, or publish config.

## Naming

Mirror the `ds-button` layout for the new tag:

- Put the component in a folder under `packages/ui/src/`, beside `packages/ui/src/button/`.
- Class module name follows `packages/ui/src/button/ds-button.ts` (`ds-<name>.ts`) and exports a `Ds*` class.
- Define module name follows `packages/ui/src/button/define.ts`.
- Browser test name follows `packages/ui/src/button/ds-button.browser.test.ts`.
- Tag names always use the `ds-` prefix.

Use the public tag and class names from the issue. Do not invent a second pattern.

## Class vs `define`

1. Put the Lit class, types, JSDoc, styles, and `HTMLElementTagNameMap` entry in the class module, matching `packages/ui/src/button/ds-button.ts`.
2. The class module must not call `customElements.define()`.
3. The define module imports the class, re-exports it and its types, and registers the tag only when `customElements` exists and the tag is not already defined. Match `packages/ui/src/button/define.ts`.
4. Re-export the class and types from `packages/ui/src/index.ts`. The root barrel must not register elements.

## Package exports

Update `packages/ui/package.json` using the existing `./button` and `./button/define` entries as the template:

- Add a class subpath and a `define` subpath that point at the new `dist/` JS and `.d.ts` files.
- Append the new define output path to `sideEffects`.
- Keep `lit` as a `peerDependency`. Keep `"private": true`.

Add matching `lib.entry` keys in `packages/ui/vite.config.ts`, beside the existing `button/ds-button` and `button/define` entries. Keep `lit` and `@lit/*` external.

If browser tests import `@acme-ds/tokens/tokens.css`, keep `@acme-ds/tokens` as a `workspace:*` `devDependency` of `@acme-ds/ui`. Do not enable `shamefully-hoist`.

## Component contract

- Use `--ds-*` tokens from `packages/tokens/src/tokens.css` with fallbacks in `static styles`. Add a token only when the existing set cannot express the style.
- No Tailwind inside Shadow DOM.
- Expose `::part()` only when host styling needs it. `ds-button` uses `part="base"`.
- Custom events are prefixed (`ds-*`), `bubbles: true`, `composed: true`, and carry a typed `detail` interface. Document them with `@fires`. `ds-button` fires `ds-press`.
- Do not dispatch interaction events when the control is `disabled`.
- Prefer slots over string or JSON label/collection props.
- Reflect primitive attributes (`variant`, `size`, `disabled`, `type` on `ds-button`). Keep objects and arrays as JavaScript properties.
- Keep `constructor()`, `connectedCallback()`, and `render()` free of `window`, `document`, `ResizeObserver`, and `localStorage`.
- Keep syntax compatible with `@custom-elements-manifest/analyzer@0.11.0` (bundled TypeScript `~5.4.2`).
- Add `@tagname` JSDoc with the new tag so CEM records it without `customElements.define()` in the class module. Also document `@slot`, `@csspart`, `@cssprop`, and `@fires` as `ds-button` does.

## Tests and fixture

1. Add a Chromium browser test next to the class, following `packages/ui/src/button/ds-button.browser.test.ts`: Shadow DOM render, reflected attributes, events, keyboard where relevant, disabled guard, token application, and `axe-core` with no violations.
2. Import the new define module from `packages/ui/src/test/browser-setup.ts` (today it imports `../button/define.js`).
3. Extend `packages/ui/src/exports.node.test.ts` so the class entry does not register the new tag, the define entry does, built JS keeps `lit` external, declarations export the class, and the class source stays free of browser globals.
4. When the new component adds public package exports, extend `scripts/check-package-exports.mjs` with the same class vs `define`, Lit-external, and declaration checks used for `ds-button`.
5. Add a usage example to `apps/vanilla-fixture/index.html` and register the element from `apps/vanilla-fixture/src/main.ts` using the new `@acme-ds/ui/.../define` subpath. Keep the `ds-button:not(:defined)` FOUC guard pattern in the fixture HTML for the new tag.

## Verify

Run the `verify-ds-change` skill, or at minimum:

```bash
pnpm install --frozen-lockfile
pnpm exec playwright install --with-deps chromium
pnpm exec nx run-many -t build,lint,typecheck,cem,test
node scripts/check-package-exports.mjs
```

Confirm `packages/ui/custom-elements.json` lists the new tag, attributes, events, slots, and CSS parts. Confirm the class entry still does not call `customElements.define()`.
