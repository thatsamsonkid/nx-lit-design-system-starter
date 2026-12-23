---
name: component-api-audit
description: Read-only audit of a Lit component against packages/ui/custom-elements.json and the starter API, accessibility, and Shadow DOM contract. Use when reviewing a component implementation, generated manifest, or public @acme-ds/ui API without changing code.
---

# Component API audit

This skill is read-only. Do not edit files, regenerate the manifest, or open a PR unless the user asked for a separate change. Report findings against the files on disk.

## Inputs

For `ds-button`, read:

- `packages/ui/src/button/ds-button.ts`
- `packages/ui/src/button/define.ts`
- `packages/ui/src/index.ts`
- `packages/ui/package.json`
- `packages/ui/custom-elements.json`
- `packages/ui/src/button/ds-button.browser.test.ts`
- `packages/ui/src/exports.node.test.ts`
- `packages/tokens/src/tokens.css`
- `AGENTS.md`

For another component that already exists under `packages/ui/src/`, read the matching class, define, test, export, and manifest entries. If `packages/ui/custom-elements.json` looks stale, note that `pnpm exec nx run-many -t cem` would refresh it; do not run a write unless asked.

## Checklist

Record pass / fail / not applicable for each item, with file evidence.

### Tag and modules

- Tag uses the `ds-` prefix and matches `@tagname` plus `HTMLElementTagNameMap`.
- Class module exports the class and types and does not call `customElements.define()`.
- `define.ts` registers the tag only when it is not already defined.
- Root `packages/ui/src/index.ts` re-exports the class and types only.
- `packages/ui/package.json` exposes class and `define` subpaths; `sideEffects` lists the define output.

### Attributes and properties

- Primitive public API (`string`, `number`, `boolean`, unions of those) is reflected when HTML authors need the attribute.
- Objects and arrays stay JavaScript properties, not JSON attributes.
- Defaults in the class match `custom-elements.json` `default` fields.
- Boolean attributes such as `disabled` use boolean property conversion.

### Slots, events, and parts

- Labels and collections use slots rather than string or JSON props. Document slots in JSDoc and CEM.
- Events are `ds-*`, `bubbles: true`, `composed: true`, and use a typed `detail` interface. CEM lists the event name and type.
- Interaction events are not dispatched when `disabled` is set.
- `::part()` is exposed only where host styling needs it. Extra parts are a finding.

### Tokens, contrast, and states

- Styles use `--ds-*` tokens from `packages/tokens/src/tokens.css` with fallbacks. No Tailwind in Shadow DOM.
- Document consumed tokens with `@cssprop` so CEM `cssProperties` stay accurate.
- Check default, hover, focus-visible, and disabled visuals. Disabled uses `--ds-opacity-disabled` or an equivalent tokenized treatment.
- Light and dark token values should keep text and control contrast usable. Flag hardcoded colors that bypass tokens.

### Keyboard, ARIA, and Shadow DOM

- Interactive components are keyboard operable. `ds-button` relies on the native inner `<button>` for Enter / Space and `delegatesFocus`.
- Accessible name comes from slotted content or an explicit label, not from an undocumented string prop.
- Focus order and roles remain correct across Shadow DOM. Note missing `axe-core` coverage in the browser test.
- Host `hidden` should not leave a visible control (`:host([hidden]) { display: none; }` on `ds-button`).

### SSR hygiene

- `constructor()`, `connectedCallback()`, and `render()` do not touch `window`, `document`, `ResizeObserver`, or `localStorage`.
- Define modules guard `customElements` with `typeof customElements !== 'undefined'`.

### Manifest vs source

- `custom-elements.json` `tagName`, attributes, members, events, slots, `cssParts`, and `cssProperties` match the class JSDoc and implementation.
- Class-only modules still appear as custom elements because of `@tagname`.
- A leading-slash `module` on the `custom-element-definition` export (currently `/src/button/ds-button.js` for `ds-button`) is a known analyzer quirk, not by itself an API break.

## Report format

```markdown
## Audit: <tag>

### Summary
<one paragraph: ship / fix before merge / blocked>

### Findings
- [fail|risk|note] <item> — <evidence path>

### Manifest mismatches
- <field>: source vs custom-elements.json

### Out of scope
- Read-only audit; no files changed.
```

Do not invent APIs, tokens, or tests that are not in the repository.
