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
        <a routerLink="/components/ds-text-input" routerLinkActive="active">ds-text-input</a>
        <a routerLink="/components/ds-checkbox" routerLinkActive="active">ds-checkbox</a>
        <a routerLink="/components/ds-switch" routerLinkActive="active">ds-switch</a>
        <a routerLink="/components/ds-alert" routerLinkActive="active">ds-alert</a>
        <a routerLink="/components/ds-card" routerLinkActive="active">ds-card</a>
        <a routerLink="/components/ds-radio-group" routerLinkActive="active">ds-radio-group</a>
        <a routerLink="/components/ds-progress" routerLinkActive="active">ds-progress</a>
        <a routerLink="/components/ds-counter" routerLinkActive="active">ds-counter</a>
        <a routerLink="/components/ds-accordion" routerLinkActive="active">ds-accordion</a>
        <a routerLink="/components/ds-list" routerLinkActive="active">ds-list</a>
        <a routerLink="/components/ds-tabs" routerLinkActive="active">ds-tabs</a>
        <a routerLink="/components/ds-modal" routerLinkActive="active">ds-modal</a>
        <a routerLink="/components/ds-tooltip" routerLinkActive="active">ds-tooltip</a>
        <a routerLink="/components/ds-select" routerLinkActive="active">ds-select</a>
        <a routerLink="/components/ds-date-picker" routerLinkActive="active">ds-date-picker</a>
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
