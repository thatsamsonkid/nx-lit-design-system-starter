import { Component, computed, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import {
  angularWrapperStatus,
  componentDocPath,
  firstSentence,
  listCustomElementDeclarations,
} from '../../cem';
import { DocsInlineCode } from '../../inline-code';

@Component({
  selector: 'docs-components-index',
  imports: [RouterLink, DocsInlineCode],
  template: `
    <main class="docs-page">
      <h1>Components</h1>
      <p>
        Catalog generated from <code>custom-elements.json</code>. Child tags
        link to the parent component page.
      </p>

      <div class="search">
        <label for="component-search">Search components</label>
        <input
          id="component-search"
          type="search"
          data-component-search
          [value]="query()"
          (input)="onSearch($event)"
          placeholder="Filter by tag or description"
        />
      </div>

      <p data-component-count>{{ filtered().length }} of {{ catalog.length }} custom elements</p>

      <div class="matrix">
        @for (item of filtered(); track item.tagName) {
          <article [attr.data-component-tag]="item.tagName">
            <header>
              <h2>
                <a [routerLink]="item.path">&lt;{{ item.tagName }}&gt;</a>
              </h2>
              <span class="badge" [attr.data-wrapper-status]="item.status">{{
                item.status
              }}</span>
            </header>
            <p><docs-inline-code [text]="item.description" /></p>
            <dl>
              <div>
                <dt>Attributes</dt>
                <dd>{{ item.attributes }}</dd>
              </div>
              <div>
                <dt>Events</dt>
                <dd>{{ item.events }}</dd>
              </div>
              <div>
                <dt>Slots</dt>
                <dd>{{ item.slots }}</dd>
              </div>
              <div>
                <dt>CSS parts</dt>
                <dd>{{ item.parts }}</dd>
              </div>
            </dl>
          </article>
        }
      </div>
    </main>
  `,
  styles: `
    .search {
      display: grid;
      gap: var(--ds-space-2);
      max-width: 28rem;
    }

    input {
      font: inherit;
      padding: var(--ds-space-2) var(--ds-space-3);
      border: 1px solid var(--ds-color-border);
      border-radius: var(--ds-radius-md);
      background: var(--ds-color-bg);
      color: var(--ds-color-fg);
    }

    .matrix {
      display: grid;
      gap: var(--ds-space-4);
    }

    article {
      display: grid;
      gap: var(--ds-space-3);
      padding: var(--ds-space-4);
      border: 1px solid var(--ds-color-border);
      border-radius: var(--ds-radius-md);
      background: var(--ds-color-bg-subtle);
    }

    header {
      display: flex;
      flex-wrap: wrap;
      gap: var(--ds-space-3);
      align-items: center;
      justify-content: space-between;
    }

    h2 {
      margin: 0;
      font-size: var(--ds-font-size-lg);
    }

    .badge {
      padding: 0 var(--ds-space-2);
      border-radius: var(--ds-radius-full);
      background: var(--ds-color-accent-subtle);
      color: var(--ds-color-accent);
      font-size: var(--ds-font-size-sm);
    }

    dl {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(7rem, 1fr));
      gap: var(--ds-space-2);
      margin: 0;
    }

    dt {
      color: var(--ds-color-muted);
      font-size: var(--ds-font-size-sm);
    }

    dd {
      margin: 0;
      font-weight: var(--ds-font-weight-semibold);
    }
  `,
})
export default class ComponentsIndexPage {
  protected readonly query = signal('');
  protected readonly catalog = listCustomElementDeclarations().map((declaration) => {
    const tagName = declaration.tagName ?? '';
    return {
      tagName,
      path: componentDocPath(tagName),
      description: firstSentence(declaration.description),
      status: angularWrapperStatus(tagName),
      attributes: (declaration.attributes ?? []).length,
      events: (declaration.events ?? []).length,
      slots: (declaration.slots ?? []).length,
      parts: (declaration.cssParts ?? []).length,
    };
  });

  protected readonly filtered = computed(() => {
    const needle = this.query().trim().toLowerCase();
    if (!needle) {
      return this.catalog;
    }
    return this.catalog.filter(
      (item) =>
        item.tagName.toLowerCase().includes(needle) ||
        item.description.toLowerCase().includes(needle),
    );
  });

  protected onSearch(event: Event): void {
    const target = event.target;
    this.query.set(target instanceof HTMLInputElement ? target.value : '');
  }
}
