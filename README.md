# nx-lit-design-system-starter

Framework-agnostic design system starter built with Nx, pnpm workspaces, and Lit. Vanilla HTML/JS is supported now. Thin Angular wrappers (`packages/ui-angular`) and `@lit/react` wrappers (`packages/ui-react`) are reserved for later work and are not part of this foundation.

This repository is public. Keep examples generic.

## Layout

```
packages/tokens     @acme-ds/tokens   CSS custom properties (`--ds-*`)
packages/ui         @acme-ds/ui       Lit components (starter: `ds-button`)
apps/vanilla-fixture                  Plain HTML + Vite consumer
apps/storybook      @acme-ds/storybook Storybook 11 workshop
```

## Quickstart

```bash
nvm use
corepack enable
pnpm install
pnpm exec playwright install chromium
pnpm exec nx run-many -t build,lint,typecheck,cem,test
pnpm exec nx dev vanilla-fixture
pnpm exec nx dev @acme-ds/storybook
```

Node `>=22.22.3` is required. `.nvmrc` pins Node 24.

## Packages

### `@acme-ds/tokens`

Plain CSS. No runtime JavaScript.

```js
import '@acme-ds/tokens/tokens.css';
```

Optional Tailwind mapping for host apps (never used inside Shadow DOM):

```css
@import '@acme-ds/tokens/tokens.css';
@import '@acme-ds/tokens/tailwind.css';
```

Themes follow `[data-theme="light" | "dark"]` and `prefers-color-scheme`.

### `@acme-ds/ui`

`lit` is a peer dependency. Library builds keep `lit` and `@lit/*` external.

```js
import { DsButton } from '@acme-ds/ui/button'; // class only, no registration
import '@acme-ds/ui/button/define';            // registers <ds-button>
```

`ds-button` fires a composed, bubbling `ds-press` event. Activation uses the native inner `<button>` (`Enter` / `Space`). Hide undefined elements to avoid FOUC:

```css
ds-button:not(:defined) {
  visibility: hidden;
}
```

## Commands

| Command | Purpose |
| --- | --- |
| `pnpm exec nx run-many -t build` | Build tokens, UI library, vanilla fixture, and Storybook |
| `pnpm exec nx run-many -t lint` | ESLint |
| `pnpm exec nx run-many -t typecheck` | TypeScript project references |
| `pnpm exec nx run-many -t cem` | Generate `packages/ui/custom-elements.json` |
| `pnpm exec nx run-many -t test` | Vitest browser + Node export tests |
| `pnpm exec nx dev vanilla-fixture` | Fixture dev server |
| `pnpm exec nx dev @acme-ds/storybook` | Storybook workshop on port 6006 |
| `pnpm pr-artifacts` | Generate local visual-diff HTML and verification Markdown |

All packages are `"private": true`. Publishing is not configured.

## Pull request artifacts

Visual snapshot diffs and verification reports can be generated locally without GitHub Actions:

```bash
pnpm pr-artifacts -- --base main --head HEAD
```

That writes `.pr-artifacts/visual-diff.html` and `.pr-artifacts/verification-report.md`. Pixel differences are informational and do not fail the visual generator. The verification report exits non-zero when build, lint, typecheck, CEM, tests, or package exports fail.

To attach the same files to an open same-repository pull request, authenticate `gh` and publish explicitly:

```bash
pnpm pr-artifacts -- --publish --repo OWNER/REPO --pr 123
```

Reviewers need **Pull Request Artifacts** enabled in GitHub Feature Preview to see the Artifacts tab. The dedicated `.github/workflows/pr-artifacts.yml` workflow runs the same scripts on same-repo pull requests.
