import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'docs-not-found',
  imports: [RouterLink],
  template: `
    <main class="docs-page">
      <h1>Page not found</h1>
      <p>The requested documentation page does not exist.</p>
      <p><a routerLink="/">Back to overview</a></p>
    </main>
  `,
})
export default class NotFoundPage {}
