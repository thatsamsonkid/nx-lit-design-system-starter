import { Component, computed, CUSTOM_ELEMENTS_SCHEMA, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DsTextInputDirective } from '@acme-ds/ui-angular';

import {
  angularWrapperStatus,
  componentDocPath,
  firstSentence,
  listCustomElementDeclarations,
} from '../../cem';
import { DocsInlineCode } from '../../inline-code';

@Component({
  selector: 'docs-components-index',
  imports: [RouterLink, DocsInlineCode, DsTextInputDirective],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <main class="docs-page">
      <h1>Components</h1>
      <p>
        Catalog generated from <code>custom-elements.json</code>. Child tags
        link to the parent component page.
      </p>

      <div class="search">
        <ds-text-input
          label="Search components"
          type="search"
          data-component-search
          placeholder="Filter by tag or description"
          [(value)]="query"
        ></ds-text-input>
      </div>

      <p data-component-count>{{ filtered().length }} of {{ catalog.length }} custom elements</p>

      <div class="matrix">
        @for (item of filtered(); track item.tagName) {
          <ds-card variant="subtle" [attr.data-component-tag]="item.tagName">
            <div slot="header" class="card-header">
              <h2>
                <a [routerLink]="item.path">&lt;{{ item.tagName }}&gt;</a>
              </h2>
              <ds-badge variant="accent" [attr.data-wrapper-status]="item.status">{{
                item.status
              }}</ds-badge>
            </div>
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
          </ds-card>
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

    ds-text-input {
      width: 100%;
    }

    .matrix {
      display: grid;
      gap: var(--ds-space-4);
    }

    .card-header {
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

    dl {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(7rem, 1fr));
      gap: var(--ds-space-2);
      margin: var(--ds-space-3) 0 0;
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
}
