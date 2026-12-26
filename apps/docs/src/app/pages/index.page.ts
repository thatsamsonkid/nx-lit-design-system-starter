import { Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'docs-overview',
  imports: [RouterLink],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <main class="docs-page">
      <section class="hero">
        <p class="eyebrow">Documentation</p>
        <h1>Acme Design System Starter</h1>
        <p class="lede">
          A public starter for a framework-agnostic design system: semantic CSS
          tokens, Lit custom elements, Angular 22 Signal Forms directives,
          Storybook, and this AnalogJS documentation site.
        </p>
        <div class="actions">
          <a class="button" routerLink="/components">Explore components</a>
          <a class="button secondary" routerLink="/tokens">View tokens</a>
          <ds-link
            class="storybook-link"
            [attr.href]="storybookHref"
            variant="subtle"
            underline="none"
            >Open Storybook</ds-link
          >
        </div>
      </section>

      <section>
        <h2>Principles</h2>
        <div class="grid">
          <ds-card variant="subtle">
            <h3 slot="header">Framework-agnostic Lit core</h3>
            <p>
              Components ship as standard custom elements. Vanilla HTML and
              JavaScript can use them without a framework runtime.
            </p>
          </ds-card>
          <ds-card variant="subtle">
            <h3 slot="header">Semantic CSS tokens</h3>
            <p>
              Color, space, type, and motion live in
              <code>--ds-*</code> custom properties from
              <code>@acme-ds/tokens</code>.
            </p>
          </ds-card>
          <ds-card variant="subtle">
            <h3 slot="header">Angular 22 Signal Forms</h3>
            <p>
              Form controls ship standalone directives that implement
              <code>FormValueControl</code> or <code>FormCheckboxControl</code>.
            </p>
          </ds-card>
          <ds-card variant="subtle">
            <h3 slot="header">Automated a11y and browser tests</h3>
            <p>
              Component tests run in Chromium with <code>axe-core</code>, and
              Storybook stories keep the same accessibility bar.
            </p>
          </ds-card>
          <ds-card variant="subtle">
            <h3 slot="header">SSR-safe registration</h3>
            <p>
              Class modules do not call <code>customElements.define()</code>.
              Browser registration stays behind <code>/define</code> imports.
            </p>
          </ds-card>
          <ds-card variant="subtle">
            <h3 slot="header">Single-source CEM</h3>
            <p>
              API tables on this site, Storybook controls, and verification
              scripts all read <code>custom-elements.json</code>.
            </p>
          </ds-card>
        </div>
      </section>

      <section>
        <h2>FAQ</h2>
        <dl class="faq">
          <div>
            <dt>How do I use a component in vanilla HTML?</dt>
            <dd>
              Import the matching <code>@acme-ds/ui/&lt;name&gt;/define</code>
              module, then write the custom element in markup. Listen for
              composed <code>ds-*</code> events on the host.
            </dd>
          </div>
          <div>
            <dt>How does Angular usage differ?</dt>
            <dd>
              Form controls with directives bind through
              <code>[formField]</code> from <code>@angular/forms/signals</code>.
              Other components use the custom element directly with
              <code>CUSTOM_ELEMENTS_SCHEMA</code> and
              <code>importDefineWhenBrowser</code>.
            </dd>
          </div>
          <div>
            <dt>Does this repository publish GitHub Pages by default?</dt>
            <dd>
              GitHub Pages stays opt-in. An adopter must set Pages source to
              GitHub Actions and either run the Pages workflow or set
              <code>ENABLE_GITHUB_PAGES=true</code>.
            </dd>
          </div>
        </dl>
      </section>
    </main>
  `,
  styles: `
    .hero,
    section,
    .faq,
    .faq div {
      display: grid;
      gap: var(--ds-space-3);
    }

    .eyebrow {
      color: var(--ds-color-muted);
      font-size: var(--ds-font-size-sm);
      font-weight: var(--ds-font-weight-semibold);
      letter-spacing: 0.04em;
      text-transform: uppercase;
    }

    .lede {
      max-width: 42rem;
      color: var(--ds-color-muted);
      font-size: var(--ds-font-size-lg);
    }

    .actions {
      display: flex;
      flex-wrap: wrap;
      gap: var(--ds-space-3);
      align-items: center;
    }

    .button {
      display: inline-flex;
      align-items: center;
      padding: var(--ds-space-2) var(--ds-space-4);
      border-radius: var(--ds-radius-md);
      background: var(--ds-color-accent);
      color: var(--ds-color-on-accent);
      text-decoration: none;
      font-weight: var(--ds-font-weight-medium);
    }

    .button.secondary {
      background: var(--ds-color-bg-subtle);
      color: var(--ds-color-fg);
      border: 1px solid var(--ds-color-border);
    }

    .storybook-link {
      padding: var(--ds-space-2) var(--ds-space-4);
      border-radius: var(--ds-radius-md);
      background: var(--ds-color-bg-subtle);
      border: 1px solid var(--ds-color-border);
    }

    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(16rem, 1fr));
      gap: var(--ds-space-4);
    }

    h3,
    dt {
      margin: 0;
      font-size: var(--ds-font-size-md);
    }

    dd {
      margin: 0;
      color: var(--ds-color-muted);
    }
  `,
})
export default class OverviewPage {
  protected readonly storybookHref = `${import.meta.env.BASE_URL || '/'}storybook/`;
}
