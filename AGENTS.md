# Agent notes

This repository is **public**. Keep every change starter-safe: no employer names, proprietary code, secrets, tokens, private URLs, or internal package registries.

## Workflow guardrails

- Never merge a pull request, publish packages, deploy, or change repository settings without explicit approval.
- Link each pull request to its GitHub issue with `Closes #<issue>` in the PR body.
- Keep `.github/workflows/ci.yml` at `permissions: contents: read`.
- Keep every package `"private": true` until publishing is explicitly requested.
- Change only what the current task asks for. Do not scaffold packages, apps, or workflows that are not already on `main`.

## Repo map

- `packages/tokens` (`@acme-ds/tokens`) ships CSS only: `packages/tokens/src/tokens.css` and optional `packages/tokens/src/tailwind.css`.
- `packages/ui` (`@acme-ds/ui`) ships Lit custom elements for vanilla HTML/JS. The starter component is `ds-button` under `packages/ui/src/button/`.
- `packages/ui-angular` (`@acme-ds/ui-angular`) ships the Angular 22 foundation: SSR-safe registration helpers and the Signal Forms contract. Production `ds-*` directives land in follow-up PRs.
- `apps/vanilla-fixture` is the reference consumer (`apps/vanilla-fixture/index.html`, `apps/vanilla-fixture/src/main.ts`).
- `apps/angular-fixture` (`@acme-ds/angular-fixture`) is the minimal Angular 22 consumer. It uses `strictTemplates: true`, no `CUSTOM_ELEMENTS_SCHEMA`, and fixture-only form directives.
- `apps/storybook` (`@acme-ds/storybook`) is the Storybook 11 workshop for `@acme-ds/ui`.
- `apps/docs` (`@acme-ds/docs`) is the AnalogJS + Angular documentation site. Static output lands in `apps/docs/dist/analog/public`. `DOCS_BASE_PATH` defaults to `/`. Versioned Pages builds also read `DOCS_VERSION` and `DOCS_SITE_BASE_PATH`.
- `docs-versions.json` is the root manifest for branch-based docs versions (`defaultVersion`, plus `id` / `label` / `branch` entries). This starter keeps only `main`; adopters cut release branches such as `release/v1`.
- `scripts/assemble-pages.mjs` copies one docs build and Storybook into `dist/pages` (or `dist/pages/<version>/` with `--version`). `scripts/build-versioned-pages.mjs` builds every configured version into `dist/pages/<version>/` with Storybook at `dist/pages/<version>/storybook/`, then writes a root redirect and `.nojekyll`.
- `scripts/check-package-exports.mjs` packs `@acme-ds/tokens`, `@acme-ds/ui`, and `@acme-ds/ui-angular` and asserts Lit stays external, class vs `define` registration, Angular peers stay external, and declaration exports.
- `scripts/pr-artifacts.mjs`, `scripts/visual-diff.mjs`, and `scripts/verification-report.mjs` generate `.pr-artifacts/` locally. `.pr-artifacts/` is gitignored. `.github/workflows/pr-artifacts.yml` runs the same scripts on same-repo pull requests.
- `pnpm-workspace.yaml` lists `packages/*` and `apps/*`.
- `.github/workflows/ci.yml` installs with pnpm, installs Playwright Chromium, then runs the Nx targets and the export check.
- `.agents/skills/` holds on-demand procedures. This file stays always-on.

## Commands

Use `pnpm@12.30.1` (`packageManager` in root `package.json`). Node `>=22.22.3` is required; `.nvmrc` pins Node 24.

```bash
pnpm install --frozen-lockfile
pnpm exec playwright install --with-deps chromium
pnpm exec nx run-many -t build,lint,typecheck,cem,test
node scripts/check-package-exports.mjs
```

`pnpm exec playwright install --with-deps chromium` is required once before browser tests. Root `package.json` shortcuts: `pnpm build`, `pnpm lint`, `pnpm typecheck`, `pnpm cem`, `pnpm test`. Local docs: `pnpm exec nx dev @acme-ds/docs`. Combined Pages artifact: `pnpm build-pages`. Local multi-version Pages fixture: `DOCS_SITE_BASE_PATH=/nx-lit-design-system-starter/ pnpm build-pages:versions`, then `node scripts/verify-pages.mjs`. Local PR artifacts: `pnpm pr-artifacts` (add `-- --publish` only when attaching to a pull request). GitHub Pages stays off until an adopter sets Pages source to GitHub Actions and either runs `.github/workflows/pages.yml` or sets `ENABLE_GITHUB_PAGES=true`.

## Architecture contract

- pnpm workspaces + TypeScript project references.
- Nx orchestrates `build`, `lint`, `typecheck`, `cem`, and `test`.
- `packages/tokens` (`@acme-ds/tokens`) ships CSS only.
- `packages/ui` (`@acme-ds/ui`) ships Lit custom elements for vanilla HTML/JS.
- `packages/ui-angular` (`@acme-ds/ui-angular`) ships thin Angular 22 wrappers. Keep Angular form directives standalone and element-selector based. Implement `FormValueControl<T>` or `FormCheckboxControl` from `@angular/forms/signals`; never combine those with `ControlValueAccessor`. `FormValueControl` must not declare `checked`; `FormCheckboxControl` must not declare `value`. Do not register custom elements or touch `window` / `document` / `ElementInternals` at module load. Register `@acme-ds/ui/*/define` only in the browser through `importDefineWhenBrowser` or consumer bootstrap.
- `apps/vanilla-fixture` is the reference consumer.
- `apps/angular-fixture` is the Angular 22 consumer fixture. Keep `strictTemplates: true` and do not add `CUSTOM_ELEMENTS_SCHEMA`.
- `apps/docs` is the AnalogJS documentation site. Keep AnalogJS dependencies scoped to `apps/docs`. Angular 22 packages also belong in `packages/ui-angular` and `apps/angular-fixture`. Version switcher and non-latest banner links are plain `<a href>` full-page navigations derived from build-time defines, never `window.location` during render.
- Do not scaffold `packages/ui-react` until that follow-up PR. Future React wrappers use `@lit/react` in `packages/ui-react`.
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

## Toolchain quirks

- `pnpm@12.30.1` uses strict isolation. Do not enable `shamefully-hoist`. `pnpm-workspace.yaml` uses `allowBuilds` (`esbuild: true`, `nx: false`, `rs-module-lexer: false`); `onlyBuiltDependencies` is not used. Internal package refs use `workspace:*`. `@acme-ds/ui` declares `@acme-ds/tokens` in `devDependencies` so browser tests can import `@acme-ds/tokens/tokens.css` under isolation.
- Vitest runs through an Nx `run-commands` target in `packages/ui/project.json`, not `@nx/vitest`. Browser tests match `src/**/*.browser.test.ts`; Node tests match `src/**/*.node.test.ts` (`packages/ui/vitest.config.ts`).
- Declarations (`.d.ts`) are emitted by `tsc` after the Vite 8 library build. `vite-plugin-dts` still peers on Rollup. Vite 8/Oxc emits a small `_virtual` decorator helper for `experimentalDecorators`.
- Because class entries do not call `customElements.define()`, include `@tagname <tag>` JSDoc on the component class so `custom-elements.json` records the tag.
- `@custom-elements-manifest/analyzer@0.11.0` records `custom-element-definition` `declaration.module` values with a leading slash (for example `/src/button/ds-button.js`). `packages/ui/custom-elements-manifest.config.mjs` strips that slash in `packageLinkPhase` so paths stay package-root relative (`src/button/ds-button.js`). The class module path on `src/button/ds-button.ts` remains `src/button/ds-button.ts`. Storybook 11 still reads `ds-button` docs/controls from that manifest because the class declaration itself carries `tagName`.
- Storybook `framework.options.customElementsManifest` is resolved from `.storybook/`, so `apps/storybook` uses `../../../packages/ui/custom-elements.json`.
- Storybook 11 `@storybook/addon-vitest` applies `.storybook/preview` and addon preview annotations itself. Do not call `setProjectAnnotations()` in a Vitest setup file; that throws `SB_ADDON_VITEST_0002`. Register `@storybook/addon-a11y` in `.storybook/main.ts` and keep `parameters.a11y.test: 'error'`.
- `pnpm@12.30.1` `allowBuilds` includes `esbuild: true` because Storybook/Vite need the esbuild native binary.

## Skills

Load a skill when the task matches its description:

- [new-lit-component](.agents/skills/new-lit-component/SKILL.md) — add a `packages/ui` component end to end.
- [verify-ds-change](.agents/skills/verify-ds-change/SKILL.md) — run the pre-PR verification checklist.
- [component-api-audit](.agents/skills/component-api-audit/SKILL.md) — audit a component against `custom-elements.json` and the repo contract.
- [plan-ds-pr](.agents/skills/plan-ds-pr/SKILL.md) — write a one-screen, issue-linked PR brief.
