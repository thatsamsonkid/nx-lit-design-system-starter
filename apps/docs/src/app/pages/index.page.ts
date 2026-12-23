import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'docs-overview',
  imports: [RouterLink],
  template: `
    <main>
      <h1>Acme design system starter</h1>
      <p>
        This public template ships CSS tokens, Lit custom elements, a vanilla
        fixture, Storybook, and this AnalogJS documentation site. Use it as a
        starting point for a framework-agnostic design system.
      </p>

      <section>
        <h2>Explore</h2>
        <ul>
          <li><a routerLink="/tokens">Tokens</a> — semantic <code>--ds-*</code> CSS custom properties</li>
          <li>
            <a routerLink="/components/ds-button">ds-button</a> — starter Lit
            component with API tables from <code>custom-elements.json</code>
          </li>
          <li>
            <a [href]="storybookHref">Storybook</a> — interactive workshop mounted
            at <code>/storybook/</code>
          </li>
        </ul>
      </section>

      <section>
        <h2>Enable GitHub Pages</h2>
        <p>
          GitHub Pages stays off until a template adopter turns it on. This
          repository does not enable Pages or deploy the site by default.
        </p>
        <ol>
          <li>Open <strong>Settings → Pages</strong> and set <strong>Source</strong> to <strong>GitHub Actions</strong>.</li>
          <li>
            Run the <strong>GitHub Pages</strong> workflow from the Actions tab,
            or set the repository variable <code>ENABLE_GITHUB_PAGES</code> to
            <code>true</code> so pushes to <code>main</code> deploy.
          </li>
        </ol>
        <p>
          The workflow builds the docs site and Storybook into one static
          artifact. The docs base path comes from GitHub Pages, so project sites
          under <code>/&lt;repo-name&gt;/</code> keep working without code edits.
        </p>
      </section>
    </main>
  `,
  styles: `
    main {
      max-width: 48rem;
      margin: 0 auto;
      padding: var(--ds-space-8) var(--ds-space-6);
      display: grid;
      gap: var(--ds-space-6);
    }

    h1,
    h2,
    p,
    ul,
    ol {
      margin: 0;
    }

    section {
      display: grid;
      gap: var(--ds-space-3);
    }

    li + li {
      margin-top: var(--ds-space-2);
    }
  `,
})
export default class OverviewPage {
  protected readonly storybookHref = `${import.meta.env.BASE_URL || '/'}storybook/`;
}
