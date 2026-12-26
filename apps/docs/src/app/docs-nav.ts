import {
  afterNextRender,
  Component,
  DestroyRef,
  inject,
  Injector,
  signal,
} from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

import { listComponentPageTags } from './cem';

interface NavGroup {
  label: string;
  tags: string[];
}

const NAV_GROUPS: NavGroup[] = [
  { label: 'Actions', tags: ['ds-button', 'ds-link'] },
  { label: 'Status', tags: ['ds-alert', 'ds-badge', 'ds-progress', 'ds-spinner'] },
  {
    label: 'Forms',
    tags: [
      'ds-text-input',
      'ds-textarea',
      'ds-checkbox',
      'ds-switch',
      'ds-radio-group',
      'ds-select',
      'ds-counter',
      'ds-date-picker',
      'ds-calendar',
    ],
  },
  { label: 'Layout', tags: ['ds-card', 'ds-accordion', 'ds-list', 'ds-tabs'] },
  { label: 'Data', tags: ['ds-data-table'] },
  { label: 'Navigation', tags: ['ds-carousel', 'ds-pagination', 'ds-sidebar'] },
  { label: 'Overlays', tags: ['ds-drawer', 'ds-modal', 'ds-tooltip'] },
];

const groupedTags = NAV_GROUPS.flatMap((group) => group.tags).sort();
const pageTags = listComponentPageTags();
if (groupedTags.join() !== pageTags.join()) {
  throw new Error(
    `Docs nav tags ${groupedTags.join(', ')} do not match component pages ${pageTags.join(', ')}.`,
  );
}

@Component({
  selector: 'docs-nav',
  imports: [RouterLink, RouterLinkActive],
  template: `
    <div
      class="mobile-bar"
      [attr.inert]="menuOpen() ? '' : null"
      [attr.aria-hidden]="menuOpen() ? 'true' : null"
    >
      <a routerLink="/" class="brand">Acme DS</a>
      <div class="mobile-actions">
        <button
          type="button"
          class="theme-toggle"
          data-theme-toggle
          [attr.aria-pressed]="theme() === 'dark'"
          (click)="toggleTheme()"
        >
          {{ theme() === 'dark' ? 'Light theme' : 'Dark theme' }}
        </button>
        <button
          type="button"
          class="menu-toggle"
          data-nav-toggle
          [attr.aria-expanded]="menuOpen()"
          aria-controls="docs-sidebar"
          (click)="toggleMenu()"
        >
          Menu
        </button>
      </div>
    </div>

    @if (menuOpen()) {
      <button
        type="button"
        class="backdrop"
        aria-label="Close navigation"
        (click)="closeMenuAndRestoreFocus()"
      ></button>
    }

    <aside
      id="docs-sidebar"
      class="sidebar"
      [class.open]="menuOpen()"
      aria-label="Documentation"
    >
      <div class="sidebar-header">
        <a routerLink="/" class="brand" (click)="closeMenu()">Acme DS</a>
        <button
          type="button"
          class="theme-toggle desktop-theme"
          data-theme-toggle
          [attr.aria-pressed]="theme() === 'dark'"
          (click)="toggleTheme()"
        >
          {{ theme() === 'dark' ? 'Light theme' : 'Dark theme' }}
        </button>
        <button
          type="button"
          class="menu-toggle drawer-close"
          data-nav-close
          (click)="closeMenuAndRestoreFocus()"
        >
          Close
        </button>
      </div>

      <nav>
        <a
          routerLink="/"
          routerLinkActive="active"
          [routerLinkActiveOptions]="{ exact: true }"
          (click)="closeMenu()"
          >Overview</a
        >
        <a routerLink="/tokens" routerLinkActive="active" (click)="closeMenu()"
          >Tokens</a
        >
        <a
          routerLink="/components"
          routerLinkActive="active"
          [routerLinkActiveOptions]="{ exact: true }"
          (click)="closeMenu()"
          >Components</a
        >

        @for (group of groups; track group.label) {
          <p class="group-label">{{ group.label }}</p>
          @for (tag of group.tags; track tag) {
            <a
              [routerLink]="'/components/' + tag"
              routerLinkActive="active"
              (click)="closeMenu()"
              >{{ tag }}</a
            >
          }
        }

        <a [href]="storybookHref" (click)="closeMenu()">Storybook</a>
      </nav>
    </aside>
  `,
  styles: `
    :host {
      display: contents;
    }

    .mobile-bar {
      display: none;
    }

    .sidebar {
      position: sticky;
      top: 0;
      display: flex;
      flex-direction: column;
      gap: var(--ds-space-4);
      width: 16.5rem;
      max-width: 100%;
      height: 100vh;
      overflow: auto;
      padding: var(--ds-space-5) var(--ds-space-4);
      border-right: 1px solid var(--ds-color-border);
      background: var(--ds-color-bg-subtle);
    }

    .sidebar-header,
    .mobile-actions {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--ds-space-2);
    }

    .brand {
      font-weight: var(--ds-font-weight-semibold);
      color: var(--ds-color-fg);
      text-decoration: none;
    }

    nav {
      display: grid;
      gap: var(--ds-space-1);
    }

    nav a {
      color: var(--ds-color-fg);
      text-decoration: none;
      padding: var(--ds-space-1) var(--ds-space-2);
      border-radius: var(--ds-radius-sm);
    }

    nav a.active,
    nav a:hover {
      color: var(--ds-color-accent);
      background: var(--ds-color-accent-subtle);
    }

    .group-label {
      margin: var(--ds-space-3) 0 0;
      padding: 0 var(--ds-space-2);
      color: var(--ds-color-muted);
      font-size: var(--ds-font-size-xs);
      font-weight: var(--ds-font-weight-semibold);
      letter-spacing: 0.04em;
      text-transform: uppercase;
    }

    .theme-toggle,
    .menu-toggle {
      appearance: none;
      border: 1px solid var(--ds-color-border);
      background: var(--ds-color-bg);
      color: var(--ds-color-fg);
      font: inherit;
      font-size: var(--ds-font-size-sm);
      padding: var(--ds-space-1) var(--ds-space-2);
      border-radius: var(--ds-radius-sm);
      cursor: pointer;
    }

    .drawer-close {
      display: none;
    }

    .theme-toggle:focus-visible,
    .menu-toggle:focus-visible,
    nav a:focus-visible,
    .brand:focus-visible {
      outline: 2px solid var(--ds-color-focus);
      outline-offset: 2px;
    }

    .backdrop {
      display: none;
    }

    @media (max-width: 800px) {
      .mobile-bar {
        display: flex;
        position: sticky;
        top: 0;
        z-index: 20;
        align-items: center;
        justify-content: space-between;
        gap: var(--ds-space-3);
        padding: var(--ds-space-3) var(--ds-space-4);
        border-bottom: 1px solid var(--ds-color-border);
        background: var(--ds-color-bg);
      }

      .desktop-theme {
        display: none;
      }

      .drawer-close {
        display: inline-flex;
      }

      .sidebar {
        position: fixed;
        top: 0;
        left: 0;
        z-index: 30;
        height: 100vh;
        overflow: hidden;
        transform: translateX(-105%);
        transition: transform var(--ds-motion-duration-fast) var(--ds-motion-easing);
        box-shadow: var(--ds-shadow-lg);
      }

      .sidebar.open {
        transform: translateX(0);
      }

      .sidebar nav {
        flex: 1;
        min-height: 0;
        overflow: auto;
      }

      .backdrop {
        display: block;
        position: fixed;
        inset: 0;
        z-index: 25;
        border: 0;
        background: var(--ds-color-backdrop);
      }
    }
  `,
})
export class DocsNav {
  protected readonly storybookHref = `${import.meta.env.BASE_URL || '/'}storybook/`;
  protected readonly groups = NAV_GROUPS;
  protected readonly menuOpen = signal(false);
  protected readonly theme = signal<'light' | 'dark'>('light');
  readonly #destroyRef = inject(DestroyRef);
  readonly #injector = inject(Injector);

  constructor() {
    afterNextRender(() => {
      const current = document.documentElement.dataset['theme'];
      if (current === 'dark' || current === 'light') {
        this.theme.set(current);
      } else {
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        this.theme.set(prefersDark ? 'dark' : 'light');
      }

      const onKeydown = (event: KeyboardEvent) => {
        if (!this.menuOpen()) {
          return;
        }
        if (event.key === 'Escape') {
          event.preventDefault();
          this.closeMenuAndRestoreFocus();
          return;
        }
        if (event.key === 'Tab') {
          this.trapDrawerFocus(event);
        }
      };
      document.addEventListener('keydown', onKeydown);
      this.#destroyRef.onDestroy(() => {
        document.removeEventListener('keydown', onKeydown);
      });
    });
  }

  protected toggleMenu(): void {
    if (this.menuOpen()) {
      this.closeMenuAndRestoreFocus();
      return;
    }
    this.menuOpen.set(true);
    this.focusAfterRender('[data-nav-close]');
  }

  protected closeMenu(): void {
    this.menuOpen.set(false);
  }

  protected closeMenuAndRestoreFocus(): void {
    this.closeMenu();
    this.focusAfterRender('[data-nav-toggle]');
  }

  private focusAfterRender(selector: string): void {
    afterNextRender(
      () => {
        requestAnimationFrame(() => {
          document.querySelector<HTMLElement>(selector)?.focus();
        });
      },
      { injector: this.#injector },
    );
  }

  private trapDrawerFocus(event: KeyboardEvent): void {
    const sidebar = document.getElementById('docs-sidebar');
    if (!sidebar) {
      return;
    }
    const focusable = [
      ...sidebar.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
      ),
    ].filter((element) => element.getClientRects().length > 0);
    if (focusable.length === 0) {
      return;
    }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const active = document.activeElement;
    if (event.shiftKey && (active === first || !sidebar.contains(active))) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && (active === last || !sidebar.contains(active))) {
      event.preventDefault();
      first.focus();
    }
  }

  protected toggleTheme(): void {
    const next = this.theme() === 'dark' ? 'light' : 'dark';
    this.theme.set(next);
    document.documentElement.dataset['theme'] = next;
  }
}

