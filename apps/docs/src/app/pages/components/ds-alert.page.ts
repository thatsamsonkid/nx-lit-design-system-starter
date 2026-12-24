import { CUSTOM_ELEMENTS_SCHEMA, Component } from '@angular/core';

import { getCustomElementDeclaration, getPublicProperties } from '../../cem';

@Component({
  selector: 'docs-ds-alert',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <main>
      <h1>&lt;ds-alert&gt;</h1>
      <p>{{ declaration.description }}</p>
      <p>
        Import <code>@acme-ds/ui/alert</code> for the class, then
        <code>@acme-ds/ui/alert/define</code> to register the vanilla web
        component.
      </p>

      <section>
        <h2>Live demo</h2>
        <p>
          This demo uses the vanilla custom element
          <code>&lt;ds-alert&gt;</code>, not an Angular wrapper.
        </p>
        <div class="demo">
          <ds-alert variant="info">A new version is available.</ds-alert>
          <ds-alert variant="success">Profile saved.</ds-alert>
          <ds-alert variant="warning">Your session expires soon.</ds-alert>
          <ds-alert variant="danger">Payment could not be processed.</ds-alert>
          <ds-alert variant="neutral" announce="off">Static page notice.</ds-alert>
          <ds-alert dismissible (ds-dismiss)="onDismiss($event)"
            >You can dismiss this alert.</ds-alert
          >
        </div>
        <pre id="docs-alert-log" aria-live="polite">{{ dismissLog }}</pre>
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
        <h2>Events</h2>
        <table data-api="events">
          <thead>
            <tr>
              <th>Name</th>
              <th>Type</th>
              <th>Description</th>
            </tr>
          </thead>
          <tbody>
            @for (event of declaration.events ?? []; track event.name) {
              <tr [attr.data-name]="event.name">
                <td><code>{{ event.name }}</code></td>
                <td><code>{{ event.type?.text ?? '' }}</code></td>
                <td>{{ event.description ?? '' }}</td>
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
        <h2>CSS custom properties</h2>
        <table data-api="css-properties">
          <thead>
            <tr>
              <th>Name</th>
              <th>Description</th>
            </tr>
          </thead>
          <tbody>
            @for (property of declaration.cssProperties ?? []; track property.name) {
              <tr [attr.data-name]="property.name">
                <td><code>{{ property.name }}</code></td>
                <td>{{ property.description ?? '' }}</td>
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
      gap: var(--ds-space-3);
    }

    pre {
      padding: var(--ds-space-3);
      background: var(--ds-color-bg-subtle);
      border-radius: var(--ds-radius-md);
    }
  `,
})
export default class DsAlertPage {
  protected readonly declaration = getCustomElementDeclaration('ds-alert');
  protected readonly properties = getPublicProperties(this.declaration);
  protected dismissLog = 'No events yet.';

  protected onDismiss(event: Event): void {
    this.dismissLog = `ds-dismiss defaultPrevented=${String(event.defaultPrevented)}`;
  }
}
