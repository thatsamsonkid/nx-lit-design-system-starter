# nx-lit-design-system-starter

Framework-agnostic design system starter built with Nx, pnpm workspaces, and Lit. Vanilla HTML/JS is supported now. `@acme-ds/ui-angular` ships the Angular 22 Signal Forms foundation; production `ds-*` directives land in follow-up work. `@lit/react` wrappers (`packages/ui-react`) are reserved for later work.

This repository is public. Keep examples generic.

## Layout

```
packages/tokens     @acme-ds/tokens   CSS custom properties (`--ds-*`)
packages/ui         @acme-ds/ui       Lit components (starter: `ds-button`)
packages/ui-angular @acme-ds/ui-angular Angular 22 Signal Forms foundation
apps/vanilla-fixture                  Plain HTML + Vite consumer
apps/angular-fixture @acme-ds/angular-fixture Angular 22 consumer fixture
apps/storybook      @acme-ds/storybook Storybook 11 workshop
apps/docs           @acme-ds/docs     AnalogJS documentation site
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
pnpm exec nx dev @acme-ds/docs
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
| `pnpm exec nx run-many -t build` | Build tokens, UI library, vanilla fixture, Storybook, and docs |
| `pnpm exec nx run-many -t lint` | ESLint |
| `pnpm exec nx run-many -t typecheck` | TypeScript project references |
| `pnpm exec nx run-many -t cem` | Generate `packages/ui/custom-elements.json` |
| `pnpm exec nx run-many -t test` | Vitest browser + Node export tests |
| `pnpm exec nx dev vanilla-fixture` | Fixture dev server |
| `pnpm exec nx dev @acme-ds/storybook` | Storybook workshop on port 6006 |
| `pnpm exec nx dev @acme-ds/docs` | AnalogJS docs site |
| `pnpm build-pages` | Assemble the current docs + Storybook build into `dist/pages` |
| `pnpm build-pages:versions` | Build every `docs-versions.json` entry into `dist/pages/<version>/` |
| `pnpm pr-artifacts` | Generate local visual-diff HTML and verification Markdown |

All packages are `"private": true`. Publishing is not configured.

## Documentation site

`apps/docs` is an AnalogJS + Angular static site. Component API tables read `packages/ui/custom-elements.json`. Tokens come from `@acme-ds/tokens/tokens.css`.

```bash
pnpm exec nx dev @acme-ds/docs
DOCS_BASE_PATH=/nx-lit-design-system-starter/ pnpm exec nx build @acme-ds/docs
pnpm exec nx build @acme-ds/storybook
pnpm build-pages
```

`DOCS_BASE_PATH` defaults to `/` for local development. Set it to `/<repo-name>/` when a single-version site is hosted under a project path. Versioned Pages builds set `DOCS_SITE_BASE_PATH` to `/<repo-name>/` and `DOCS_BASE_PATH` to `/<repo-name>/<version>/`. If `DOCS_BASE_PATH` is omitted and `DOCS_SITE_BASE_PATH` is set, the docs build derives `/<site>/<DOCS_VERSION>/`.

### Multi-version docs

`docs-versions.json` is the single source of truth for hosted documentation versions:

```json
{
  "defaultVersion": "v2",
  "versions": [
    { "id": "v2", "label": "v2 (Latest)", "branch": "main" },
    { "id": "v1", "label": "v1", "branch": "release/v1" }
  ]
}
```

Each version is an independent static build served under `/<version>/`. The docs shell version switcher uses plain `<a href>` links to `/<site>/<version>/`. Builds whose `DOCS_VERSION` is not `defaultVersion` render a `<ds-alert>` banner that links back to the default version. This starter keeps only `main` and does not create `release/v1`.

To publish an older line after cutting a release:

1. Cut the release branch from the commit you want to freeze, for example `git checkout -b release/v1 && git push origin release/v1`.
2. Keep `docs-versions.json` on `main` aligned with the branches you intend to publish. `.github/workflows/pages.yml` reads that manifest from `main`, builds each branch that exists on `origin`, and skips missing branches with a log notice.
3. Confirm the release branch still contains the versioned Pages scripts, or cherry-pick this setup onto that branch before the first multi-version deploy.

Local multi-version verification does not need a `release/v1` branch. It rebuilds the current tree once per configured version:

```bash
DOCS_SITE_BASE_PATH=/nx-lit-design-system-starter/ pnpm build-pages:versions
node scripts/verify-pages.mjs
```

That writes `dist/pages/v1/`, `dist/pages/v2/`, each with its own `/storybook/`, plus a root `dist/pages/index.html` redirect to `./v2/` and `dist/pages/.nojekyll`.

GitHub Pages stays off in this template until an adopter opts in:

1. Open **Settings → Pages** and set **Source** to **GitHub Actions**.
2. Run the **GitHub Pages** workflow from the Actions tab, or set the repository variable `ENABLE_GITHUB_PAGES` to `true`.

`.github/workflows/pages.yml` reads `docs-versions.json`, builds each existing version branch with `DOCS_BASE_PATH="/<repo>/<version>/"`, `DOCS_SITE_BASE_PATH="/<repo>/"`, and `DOCS_VERSION="<version>"`, then uploads one artifact with Storybook at `<base>/<version>/storybook/`.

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
