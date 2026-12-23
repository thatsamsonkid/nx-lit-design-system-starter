import { Component } from '@angular/core';

import { readDesignTokens } from '../token-source';

@Component({
  selector: 'docs-tokens',
  template: `
    <main>
      <h1>Tokens</h1>
      <p>
        Semantic CSS custom properties from
        <code>@acme-ds/tokens/tokens.css</code>. Light-theme values are listed
        from that stylesheet so this table stays sourced from the tokens
        package.
      </p>

      <table data-tokens-table>
        <thead>
          <tr>
            <th>Token</th>
            <th>Value</th>
            <th>Preview</th>
          </tr>
        </thead>
        <tbody>
          @for (token of tokens; track token.name) {
            <tr [attr.data-token]="token.name">
              <td><code>{{ token.name }}</code></td>
              <td><code>{{ token.value }}</code></td>
              <td>
                <span
                  class="swatch"
                  [style.background]="'var(' + token.name + ')'"
                  [attr.title]="token.name"
                ></span>
              </td>
            </tr>
          }
        </tbody>
      </table>
    </main>
  `,
  styles: `
    main {
      max-width: 56rem;
      margin: 0 auto;
      padding: var(--ds-space-8) var(--ds-space-6);
      display: grid;
      gap: var(--ds-space-4);
    }

    h1,
    p {
      margin: 0;
    }

    .swatch {
      display: inline-block;
      width: 1.5rem;
      height: 1.5rem;
      border: 1px solid var(--ds-color-border);
      border-radius: var(--ds-radius-sm);
      background: var(--ds-color-bg-subtle);
    }
  `,
})
export default class TokensPage {
  protected readonly tokens = readDesignTokens();
}
