import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

@Component({
  selector: 'docs-nav',
  imports: [RouterLink, RouterLinkActive],
  template: `
    <header class="bar">
      <a routerLink="/" class="brand">Acme DS</a>
      <nav aria-label="Documentation">
        <a routerLink="/" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }"
          >Overview</a
        >
        <a routerLink="/tokens" routerLinkActive="active">Tokens</a>
        <a routerLink="/components/ds-button" routerLinkActive="active">ds-button</a>
        <a routerLink="/components/ds-link" routerLinkActive="active">ds-link</a>
        <a routerLink="/components/ds-badge" routerLinkActive="active">ds-badge</a>
        <a [href]="storybookHref">Storybook</a>
      </nav>
    </header>
  `,
  styles: `
    .bar {
      display: flex;
      flex-wrap: wrap;
      gap: var(--ds-space-4);
      align-items: center;
      justify-content: space-between;
      padding: var(--ds-space-4) var(--ds-space-6);
      border-bottom: 1px solid var(--ds-color-border);
      background: var(--ds-color-bg-subtle);
    }

    .brand {
      font-weight: var(--ds-font-weight-semibold);
      color: var(--ds-color-fg);
      text-decoration: none;
    }

    nav {
      display: flex;
      flex-wrap: wrap;
      gap: var(--ds-space-4);
    }

    nav a {
      color: var(--ds-color-fg);
      text-decoration: none;
    }

    nav a.active,
    nav a:hover {
      color: var(--ds-color-accent);
    }
  `,
})
export class DocsNav {
  protected readonly storybookHref = `${import.meta.env.BASE_URL || '/'}storybook/`;
}
