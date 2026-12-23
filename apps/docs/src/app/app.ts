import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { DocsNav } from './docs-nav';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, DocsNav],
  template: `
    <docs-nav />
    <router-outlet />
  `,
  styles: `
    :host {
      display: block;
      min-height: 100vh;
    }
  `,
})
export class App {}
