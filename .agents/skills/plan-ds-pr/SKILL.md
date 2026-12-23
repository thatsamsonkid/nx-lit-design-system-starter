---
name: plan-ds-pr
description: Write a concise, one-screen, decision-ready pull request brief linked to a GitHub issue, with problem, approach, touchpoints, risks, acceptance checks, and public-repo guardrails. Use when planning design-system work before implementation or when drafting a PR description for this starter.
---

# Plan a design-system PR

Produce a brief a reviewer can accept or reject in one screen. Link the GitHub issue. Do not implement, merge, publish, deploy, or change repository settings while planning unless the user already asked for the implementation.

Read `AGENTS.md` and the files the change would touch. Cite only paths, packages, and commands that exist on `main`, or that this same PR will add and name explicitly.

## Rules

- One screen. Prefer short bullets over essays.
- First line of the PR body: `Closes #<issue>` when the work resolves that issue.
- Stay generic and public-safe: no employer names, proprietary code, secrets, tokens, private URLs, or internal registries.
- Scope to what `main` already contains: `packages/tokens`, `packages/ui`, `apps/vanilla-fixture`, `scripts/check-package-exports.mjs`, `pnpm-workspace.yaml`, `.github/workflows/ci.yml`, `AGENTS.md`, `.agents/skills/`.
- Do not plan packages, apps, or workflows that are not on `main`.
- Keep packages `"private": true` unless publishing was explicitly requested.
- If CI workflow edits are in scope, keep `permissions: contents: read` unless a later approved task requires more.
- Acceptance criteria must name exact proof commands or file checks.

## Template

```markdown
Closes #<issue>

## Problem
<what is wrong or missing on main, in one or two sentences>

## Approach
<the chosen change, and why it fits the existing contract>

## Touchpoints
- `<path>` — <why it changes>

## Risks
- <contract, a11y, SSR, CEM, pnpm isolation, or public-repo risk>

## Acceptance criteria
- [ ] `pnpm install --frozen-lockfile`
- [ ] `pnpm exec playwright install --with-deps chromium` (when browser tests run)
- [ ] `pnpm exec nx run-many -t build,lint,typecheck,cem,test`
- [ ] `node scripts/check-package-exports.mjs` (when package exports or UI build output change)
- [ ] Root shortcuts still match `package.json`: `pnpm build`, `pnpm lint`, `pnpm typecheck`, `pnpm cem`, `pnpm test`
- [ ] `packages/ui/custom-elements.json` matches the component JSDoc and public API (when UI API changes)
- [ ] Chromium + `axe-core` coverage for affected states (when a component changes)
- [ ] Class entries do not call `customElements.define()`; `lit` stays external
- [ ] Public-repo hygiene: no secrets, employer strings, or unrequested publish config
- [ ] `.github/workflows/ci.yml` remains `permissions: contents: read` if CI is untouched or edited
- [ ] Packages remain `"private": true`

## Out of scope
- Merge, publish, deploy, or repository-setting changes
- <anything the issue does not ask for>
```

Drop checklist rows that cannot apply, and say why. Add rows for issue-specific proof.

## Decision notes

If the issue leaves a real choice open, list at most two options, recommend one, and name the tradeoff. Do not expand the brief into a design document.

When the brief is for a docs-only change, say that `packages/*`, `apps/*`, `scripts/check-package-exports.mjs`, `pnpm-workspace.yaml`, and `.github/workflows/ci.yml` stay unchanged, and still run the workspace verification commands so CI stays green.
