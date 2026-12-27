import {
  afterNextRender,
  Component,
  CUSTOM_ELEMENTS_SCHEMA,
  DestroyRef,
  inject,
  Injector,
  signal,
} from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { DsSidebarDirective } from '@acme-ds/ui-angular';
import type {
  DsSidebarMode,
  DsSidebarOpenChangeEventDetail,
} from '@acme-ds/ui/sidebar';

import { docsVersion, docsVersionHref, docsVersions } from '../docs-version';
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

const MOBILE_NAV_QUERY = '(max-width: 800px)';

@Component({
  selector: 'docs-nav',
  imports: [RouterLink, RouterLinkActive, DsSidebarDirective],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <div
      class="mobile-bar"
      [attr.inert]="menuOpen() ? '' : null"
      [attr.aria-hidden]="menuOpen() ? 'true' : null"
    >
      <a routerLink="/" class="brand">Acme DS</a>
      <div class="mobile-actions">
        <ds-button
          variant="secondary"
          size="sm"
          data-theme-toggle
          [attr.aria-pressed]="theme() === 'dark'"
          (ds-press)="toggleTheme()"
        >
          {{ theme() === 'dark' ? 'Light theme' : 'Dark theme' }}
        </ds-button>
        <ds-button
          variant="secondary"
          size="sm"
          data-nav-toggle
          aria-controls="docs-sidebar"
          [attr.aria-expanded]="menuOpen()"
          (ds-press)="toggleMenu()"
        >
          Menu
        </ds-button>
      </div>
    </div>

    <ds-sidebar
      id="docs-sidebar"
      label="Documentation"
      close-label="Close navigation"
      mode="rail"
      [mode]="sidebarMode()"
      [(open)]="menuOpen"
      (dsOpenChange)="onSidebarOpenChange($event)"
    >
      <div slot="header" class="sidebar-header">
        <a routerLink="/" class="brand" (click)="closeMenu()">Acme DS</a>
        <ds-button
          class="desktop-theme"
          variant="secondary"
          size="sm"
          data-theme-toggle
          [attr.aria-pressed]="theme() === 'dark'"
          (ds-press)="toggleTheme()"
        >
          {{ theme() === 'dark' ? 'Light theme' : 'Dark theme' }}
        </ds-button>
      </div>

      <nav class="version-switcher" aria-label="Documentation version">
        @for (version of versions; track version.id) {
          <a
            [href]="version.href"
            [attr.data-docs-version]="version.id"
            [attr.aria-current]="version.id === currentVersion ? 'page' : null"
            (click)="closeMenu()"
            >{{ version.label }}</a
          >
        }
      </nav>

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
    </ds-sidebar>
  `,
  styles: `
    :host {
      display: contents;
    }

    .mobile-bar {
      display: none;
    }

    ds-sidebar {
      position: sticky;
      top: 0;
      height: 100vh;
    }

    .sidebar-header,
    .mobile-actions {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--ds-space-2);
      width: 100%;
    }

    .brand {
      font-weight: var(--ds-font-weight-semibold);
      color: var(--ds-color-fg);
      text-decoration: none;
    }

    a.active,
    a:hover {
      color: var(--ds-color-accent);
      background: var(--ds-color-accent-subtle);
    }

    .group-label {
      margin: var(--ds-space-3) 0 0;
      color: var(--ds-color-muted);
      font-size: var(--ds-font-size-xs);
      font-weight: var(--ds-font-weight-semibold);
      letter-spacing: 0.04em;
      text-transform: uppercase;
    }

    .version-switcher {
      display: flex;
      flex-wrap: wrap;
      gap: var(--ds-space-2);
      margin: 0 0 var(--ds-space-3);
    }

    .version-switcher a {
      padding: var(--ds-space-1) var(--ds-space-2);
      border-radius: var(--ds-radius-sm, 0.25rem);
      color: var(--ds-color-fg);
      text-decoration: none;
      font-size: var(--ds-font-size-sm);
    }

    .version-switcher a[aria-current='page'] {
      color: var(--ds-color-accent);
      background: var(--ds-color-accent-subtle);
      font-weight: var(--ds-font-weight-semibold);
    }

    .brand:focus-visible,
    a:focus-visible {
      outline: 2px solid var(--ds-color-focus);
      outline-offset: 2px;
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

      ds-sidebar:not([mode='drawer']) {
        display: none;
      }
    }
  `,
})
export class DocsNav {
  protected readonly storybookHref = `${import.meta.env.BASE_URL || '/'}storybook/`;
  protected readonly currentVersion = docsVersion;
  protected readonly versions = docsVersions.map((version) => ({
    ...version,
    href: docsVersionHref(version.id),
  }));
  protected readonly groups = NAV_GROUPS;
  protected readonly menuOpen = signal(false);
  protected readonly sidebarMode = signal<DsSidebarMode>('rail');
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

      const media = window.matchMedia(MOBILE_NAV_QUERY);
      const syncMode = () => {
        const mobile = media.matches;
        this.sidebarMode.set(mobile ? 'drawer' : 'rail');
        if (!mobile) {
          this.menuOpen.set(false);
        }
      };
      syncMode();
      media.addEventListener('change', syncMode);
      this.#destroyRef.onDestroy(() => {
        media.removeEventListener('change', syncMode);
      });
    });
  }

  protected toggleMenu(): void {
    this.menuOpen.update((open) => !open);
  }

  protected closeMenu(): void {
    this.menuOpen.set(false);
  }

  protected onSidebarOpenChange(detail: DsSidebarOpenChangeEventDetail): void {
    if (!detail.open && this.sidebarMode() === 'drawer') {
      this.focusNavToggle();
    }
  }

  private focusNavToggle(): void {
    afterNextRender(
      () => {
        requestAnimationFrame(() => {
          document.querySelector<HTMLElement>('[data-nav-toggle]')?.focus();
        });
      },
      { injector: this.#injector },
    );
  }

  protected toggleTheme(): void {
    const next = this.theme() === 'dark' ? 'light' : 'dark';
    this.theme.set(next);
    document.documentElement.dataset['theme'] = next;
  }
}
