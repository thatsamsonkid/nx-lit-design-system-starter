import { Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import {
  docsDefaultVersionHref,
  docsDefaultVersionLabel,
  docsVersion,
  isLatestDocsVersion,
} from '../docs-version';
import { DocsNav } from './docs-nav';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, DocsNav],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <div class="shell">
      <docs-nav />
      <div class="content">
        @if (showVersionBanner) {
          <ds-alert
            class="version-banner"
            variant="info"
            announce="off"
            data-docs-version-banner
          >
            Viewing {{ currentVersion }} docs —
            <a [href]="defaultVersionHref">switch to {{ defaultVersionLabel }}</a>
          </ds-alert>
        }
        <router-outlet />
      </div>
    </div>
  `,
  styles: `
    :host {
      display: block;
      min-height: 100vh;
    }

    .shell {
      display: grid;
      grid-template-columns: 16rem minmax(0, 1fr);
      min-height: 100vh;
    }

    .content {
      min-width: 0;
    }

    .version-banner {
      display: block;
      margin: var(--ds-space-4) var(--ds-space-4) 0;
    }

    .version-banner a {
      color: inherit;
      font-weight: var(--ds-font-weight-semibold);
    }

    @media (max-width: 800px) {
      .shell {
        grid-template-columns: 1fr;
      }
    }
  `,
})
export class App {
  protected readonly currentVersion = docsVersion;
  protected readonly defaultVersionHref = docsDefaultVersionHref();
  protected readonly defaultVersionLabel = docsDefaultVersionLabel();
  protected readonly showVersionBanner = !isLatestDocsVersion();
}
