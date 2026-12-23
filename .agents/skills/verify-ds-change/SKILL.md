---
name: verify-ds-change
description: Run the design-system pre-PR verification checklist with the repo's pnpm, Nx, Playwright, CEM, axe-core, and package-export checks. Use before opening or approving a pull request that changes tokens, UI components, the vanilla fixture, or public package exports.
---

# Verify a design-system change

Use this checklist before opening or approving a PR. Report every command, result, and deviation. Do not claim a check passed unless it ran.

Read `AGENTS.md`, `package.json`, `packages/ui/project.json`, and `.github/workflows/ci.yml` if the commands below need confirmation.

## Install and toolchain

```bash
pnpm install --frozen-lockfile
pnpm exec playwright install --with-deps chromium
```

Playwright Chromium is required once for `packages/ui` browser tests. Use `pnpm@12.30.1`. Do not switch package managers.

## Workspace checks

```bash
pnpm exec nx run-many -t build,lint,typecheck,cem,test
node scripts/check-package-exports.mjs
```

Root shortcuts `pnpm build`, `pnpm lint`, `pnpm typecheck`, `pnpm cem`, and `pnpm test` run the same Nx targets one at a time. Prefer the combined `run-many` command for the full bar.

Expect:

- `@acme-ds/tokens`, `@acme-ds/ui`, `vanilla-fixture`, and `@acme-ds/storybook` succeed for the targets they define.
- Vitest runs Chromium browser tests (`packages/ui/src/**/*.browser.test.ts`) and Node tests (`packages/ui/src/**/*.node.test.ts`).
- `@acme-ds/storybook` runs Storybook story, play, and a11y checks in Chromium.
- `node scripts/check-package-exports.mjs` prints `Package export check passed.`

## Manifest accuracy

After `cem` / `build`, read `packages/ui/custom-elements.json` and confirm each changed component has:

- `tagName` matching the `ds-*` tag from `@tagname`
- attributes and properties that match the class
- documented events, slots, CSS parts, and `--ds-*` CSS properties
- no missing class-only entry caused by omitting `@tagname`

The `custom-element-definition` export may record a leading-slash `module` such as `/src/button/ds-button.js`. That analyzer quirk is already present for `ds-button`; do not treat it as a new regression unless the path is otherwise wrong.

## Browser behavior and accessibility

- Exercise the changed component in real Chromium through the Vitest browser tests, and in `apps/vanilla-fixture` when the fixture markup or registration changed (`pnpm exec nx dev vanilla-fixture` or the fixture production build).
- Cover relevant states: default, variants/sizes if present, disabled, keyboard activation, light and dark tokens when styling changed.
- Run `axe-core` against the rendered component (`axe.run` in the browser tests) and require `violations` to equal `[]`.
- Confirm composed, bubbling `ds-*` events fire with typed `detail`, and that disabled controls do not dispatch interaction events.

## Bundle and registration leaks

Confirm from the `@acme-ds/ui` library build output and `scripts/check-package-exports.mjs`:

- Built JS imports `lit` / `lit/decorators.js` and does not bundle Lit (`lit-html/lit-html.js` must be absent).
- The `ds-button` class entry built from `packages/ui/src/button/ds-button.ts` does not call `customElements.define()`.
- The `ds-button` define entry built from `packages/ui/src/button/define.ts` does register the tag.
- Importing `@acme-ds/ui` does not register every component as a side effect.
- Generated `.d.ts` files export the public classes and event detail types.

## PR artifacts (visual diff, unit tests, and code coverage)

Generate the portable reports locally without GitHub Actions:

```bash
pnpm pr-artifacts -- --base main --head HEAD
```

This is an offline dry-run. It writes `.pr-artifacts/visual-diff.html` and `.pr-artifacts/verification-report.md` from live Storybook captures, workspace checks, Vitest JSON, and `@vitest/coverage-v8` output. Pixel differences are informational and do not fail the visual generator. Do not commit `.pr-artifacts/`, coverage, or screenshot PNGs.

When GitHub Actions is unavailable, or to refresh artifacts manually, publish to the pull request Artifacts tab:

```bash
pnpm pr-artifacts -- --publish --repo OWNER/REPO --pr 123
```

Publishing requires authenticated `gh` and refuses the upload unless the pull request is open, `head.repo.full_name` matches `base.repo.full_name`, and the live base/head SHAs match the SHAs used to generate the reports. Reviewers need **Pull Request Artifacts** enabled in GitHub Feature Preview to see the tab.

## Public-repo and diff hygiene

Inspect `git diff` and `git status`:

- No secrets, tokens, private URLs, employer names, or internal registries.
- No unrequested publish config, registry URLs, or `"private": false`.
- `.github/workflows/ci.yml` still uses `permissions: contents: read` if that file was in scope.
- Packages remain `"private": true`.
- The PR body includes `Closes #<issue>` when the change resolves an issue.
- Working tree is clean after verification, aside from intended source changes. Do not commit `dist/`, coverage, or local scratch files.

## Report

In the PR body, include:

1. Exact commands run and whether each succeeded.
2. Test counts or failure output.
3. Manifest, accessibility, and export-check notes.
4. Honest deviations: skipped checks, environment limits, or analyzer quirks.

Never merge, publish, deploy, or change repository settings as part of verification.
