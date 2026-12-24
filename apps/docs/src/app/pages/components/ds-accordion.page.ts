import { CUSTOM_ELEMENTS_SCHEMA, Component } from '@angular/core';

import { getCustomElementDeclaration, getPublicProperties } from '../../cem';

@Component({
  selector: 'docs-ds-accordion',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <main>
      <h1>&lt;ds-accordion&gt;</h1>
      <p>{{ declaration.description }}</p>
      <p>
        Import <code>@acme-ds/ui/accordion</code> for the classes, then
        <code>@acme-ds/ui/accordion/define</code> to register
        <code>&lt;ds-accordion&gt;</code> and <code>&lt;ds-accordion-item&gt;</code>.
        There is no separate <code>./accordion-item</code> subpath.
      </p>

      <section>
        <h2>Live demo</h2>
        <p>
          This demo uses the vanilla custom elements
          <code>&lt;ds-accordion&gt;</code> and
          <code>&lt;ds-accordion-item&gt;</code>, not an Angular wrapper.
        </p>
        <div class="demo">
          <ds-accordion id="docs-demo-accordion" (ds-toggle)="onToggle($event)">
            <ds-accordion-item heading="Shipping" open>
              Ships in 2–3 business days.
            </ds-accordion-item>
            <ds-accordion-item heading="Returns">
              Returns accepted within 30 days.
            </ds-accordion-item>
          </ds-accordion>
          <ds-accordion multiple heading-level="2">
            <ds-accordion-item heading="Multiple">
              More than one section can stay open.
            </ds-accordion-item>
            <ds-accordion-item heading="Also open" open>
              This section starts expanded.
            </ds-accordion-item>
          </ds-accordion>
        </div>
        <pre id="docs-accordion-log" aria-live="polite">{{ toggleLog }}</pre>
      </section>

      <section>
        <h2>Attributes</h2>
        <table data-api="attributes">
          <thead>
            <tr>
              <th>Name</th>
              <th>Type</th>
              <th>Default</th>
              <th>Description</th>
            </tr>
          </thead>
          <tbody>
            @for (attribute of declaration.attributes ?? []; track attribute.name) {
              <tr [attr.data-name]="attribute.name">
                <td><code>{{ attribute.name }}</code></td>
                <td><code>{{ attribute.type?.text ?? '' }}</code></td>
                <td><code>{{ attribute.default ?? '' }}</code></td>
                <td>{{ attribute.description ?? '' }}</td>
              </tr>
            }
          </tbody>
        </table>
      </section>

      <section>
        <h2>Properties</h2>
        <table data-api="properties">
          <thead>
            <tr>
              <th>Name</th>
              <th>Attribute</th>
              <th>Type</th>
              <th>Default</th>
              <th>Description</th>
            </tr>
          </thead>
          <tbody>
            @for (property of properties; track property.name) {
              <tr [attr.data-name]="property.name">
                <td><code>{{ property.name }}</code></td>
                <td><code>{{ property.attribute ?? '' }}</code></td>
                <td><code>{{ property.type?.text ?? '' }}</code></td>
                <td><code>{{ property.default ?? '' }}</code></td>
                <td>{{ property.description ?? '' }}</td>
              </tr>
            }
          </tbody>
        </table>
      </section>

      <section>
        <h2>Slots</h2>
        <table data-api="slots">
          <thead>
            <tr>
              <th>Name</th>
              <th>Description</th>
            </tr>
          </thead>
          <tbody>
            @for (slot of declaration.slots ?? []; track slot.name) {
              <tr [attr.data-name]="slot.name === '' ? '(default)' : slot.name">
                <td><code>{{ slot.name === '' ? '(default)' : slot.name }}</code></td>
                <td>{{ slot.description ?? '' }}</td>
              </tr>
            }
          </tbody>
        </table>
      </section>

      <section>
        <h2>CSS parts</h2>
        <table data-api="css-parts">
          <thead>
            <tr>
              <th>Name</th>
              <th>Description</th>
            </tr>
          </thead>
          <tbody>
            @for (part of declaration.cssParts ?? []; track part.name) {
              <tr [attr.data-name]="part.name">
                <td><code>{{ part.name }}</code></td>
                <td>{{ part.description ?? '' }}</td>
              </tr>
            }
          </tbody>
        </table>
      </section>

      <section>
        <h2>&lt;ds-accordion-item&gt; attributes</h2>
        <table data-api="item-attributes">
          <thead>
            <tr>
              <th>Name</th>
              <th>Type</th>
              <th>Default</th>
              <th>Description</th>
            </tr>
          </thead>
          <tbody>
            @for (attribute of itemDeclaration.attributes ?? []; track attribute.name) {
              <tr [attr.data-name]="attribute.name">
                <td><code>{{ attribute.name }}</code></td>
                <td><code>{{ attribute.type?.text ?? '' }}</code></td>
                <td><code>{{ attribute.default ?? '' }}</code></td>
                <td>{{ attribute.description ?? '' }}</td>
              </tr>
            }
          </tbody>
        </table>
      </section>

      <section>
        <h2>&lt;ds-accordion-item&gt; events</h2>
        <table data-api="item-events">
          <thead>
            <tr>
              <th>Name</th>
              <th>Type</th>
              <th>Description</th>
            </tr>
          </thead>
          <tbody>
            @for (event of itemDeclaration.events ?? []; track event.name) {
              <tr [attr.data-name]="event.name">
                <td><code>{{ event.name }}</code></td>
                <td><code>{{ event.type?.text ?? '' }}</code></td>
                <td>{{ event.description ?? '' }}</td>
              </tr>
            }
          </tbody>
        </table>
      </section>
    </main>
  `,
  styles: `
    main {
      max-width: 64rem;
      margin: 0 auto;
      padding: var(--ds-space-8) var(--ds-space-6);
      display: grid;
      gap: var(--ds-space-6);
    }

    h1,
    h2,
    p,
    pre {
      margin: 0;
    }

    section {
      display: grid;
      gap: var(--ds-space-3);
    }

    .demo {
      display: grid;
      gap: var(--ds-space-4);
    }

    pre {
      padding: var(--ds-space-3);
      background: var(--ds-color-bg-subtle);
      border-radius: var(--ds-radius-md);
    }
  `,
})
export default class DsAccordionPage {
  protected readonly declaration = getCustomElementDeclaration('ds-accordion');
  protected readonly itemDeclaration = getCustomElementDeclaration('ds-accordion-item');
  protected readonly properties = getPublicProperties(this.declaration);
  protected toggleLog = 'No events yet.';

  protected onToggle(event: Event): void {
    const detail = (event as CustomEvent<{ open: boolean }>).detail;
    this.toggleLog = `ds-toggle open=${detail.open}`;
  }
}
