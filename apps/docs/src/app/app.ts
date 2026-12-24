import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { DocsNav } from './docs-nav';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, DocsNav],
  template: `
    <div class="shell">
      <docs-nav />
      <div class="content">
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
      grid-template-columns: 16.5rem minmax(0, 1fr);
      min-height: 100vh;
    }

    .content {
      min-width: 0;
    }

    @media (max-width: 800px) {
      .shell {
        grid-template-columns: 1fr;
      }
    }
  `,
})
export class App {}
