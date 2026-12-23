import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'docs-not-found',
  imports: [RouterLink],
  template: `
    <main>
      <h1>Page not found</h1>
      <p>The requested documentation page does not exist.</p>
      <p><a routerLink="/">Back to overview</a></p>
    </main>
  `,
  styles: `
    main {
      max-width: 48rem;
      margin: 0 auto;
      padding: var(--ds-space-8) var(--ds-space-6);
      display: grid;
      gap: var(--ds-space-4);
    }

    h1,
    p {
      margin: 0;
    }
  `,
})
export default class NotFoundPage {}
