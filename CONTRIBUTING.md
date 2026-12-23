# Contributing

This repository is a public design-system starter. Keep every change generic: no employer names, proprietary code, secrets, tokens, private URLs, or internal registries.

Read [AGENTS.md](AGENTS.md) for the architecture contract and [verify-ds-change](.agents/skills/verify-ds-change/SKILL.md) for the full pre-PR checklist.

## Local setup

Node `>=22.22.3` is required. `.nvmrc` pins Node 24. Use `pnpm@12.30.1`.

```bash
nvm use
corepack enable
pnpm install --frozen-lockfile
pnpm exec playwright install --with-deps chromium
```

## Workspace checks

```bash
pnpm exec nx run-many -t build,lint,typecheck,cem,test
node scripts/check-package-exports.mjs
```

## Pull requests

- Open a pull request against `main`.
- Link the related issue with `Closes #<issue>` in the PR body.
- Keep packages `"private": true`.
- Do not merge, publish packages, deploy, or change repository settings unless that was explicitly requested.

## PR artifacts without GitHub Actions

Generate visual diffs, unit-test results, and code coverage locally:

```bash
pnpm pr-artifacts -- --base main --head HEAD
```

That dry-run writes `.pr-artifacts/visual-diff.html` and `.pr-artifacts/verification-report.md`. Those files stay gitignored.

To attach the same reports to an open same-repository pull request when Actions is unavailable, or to refresh them manually:

```bash
pnpm pr-artifacts -- --publish --repo OWNER/REPO --pr 123
```

Publishing uses authenticated `gh` and only proceeds when the pull request is open, the head and base repositories match, and the live SHAs match the generated reports. Enable **Pull Request Artifacts** in GitHub Feature Preview to view the Artifacts tab.
