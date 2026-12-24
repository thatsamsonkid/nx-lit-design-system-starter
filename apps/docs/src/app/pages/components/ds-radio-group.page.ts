import { CUSTOM_ELEMENTS_SCHEMA, Component } from '@angular/core';

import { getCustomElementDeclaration, getPublicProperties } from '../../cem';

@Component({
  selector: 'docs-ds-radio-group',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <main>
      <h1>&lt;ds-radio-group&gt;</h1>
      <p>{{ declaration.description }}</p>
      <p>
        Import <code>@acme-ds/ui/radio-group</code> for the classes, then
        <code>@acme-ds/ui/radio-group/define</code> to register
        <code>&lt;ds-radio-group&gt;</code> and <code>&lt;ds-radio&gt;</code>.
        There is no separate <code>./radio</code> subpath.
      </p>

      <section>
        <h2>Live demo</h2>
        <p>
          This demo uses the vanilla custom elements
          <code>&lt;ds-radio-group&gt;</code> and <code>&lt;ds-radio&gt;</code>,
          not an Angular wrapper.
        </p>
        <div class="demo">
          <ds-radio-group
            id="docs-demo-radio-group"
            name="plan"
            value="starter"
            (ds-change)="onChange($event)"
          >
            <span slot="label">Plan</span>
            <ds-radio value="starter">Starter</ds-radio>
            <ds-radio value="pro">Pro</ds-radio>
            <ds-radio value="team">Team</ds-radio>
          </ds-radio-group>
          <ds-radio-group orientation="horizontal" value="pro">
            <span slot="label">Horizontal</span>
            <ds-radio value="starter">Starter</ds-radio>
            <ds-radio value="pro">Pro</ds-radio>
          </ds-radio-group>
          <ds-radio-group disabled value="starter">
            <span slot="label">Disabled</span>
            <ds-radio value="starter">Starter</ds-radio>
            <ds-radio value="pro">Pro</ds-radio>
          </ds-radio-group>
        </div>
        <pre id="docs-radio-group-log" aria-live="polite">{{ changeLog }}</pre>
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

      <section>
        <h2>&lt;ds-radio&gt; attributes</h2>
        <table data-api="radio-attributes">
          <thead>
            <tr>
              <th>Name</th>
              <th>Type</th>
              <th>Default</th>
              <th>Description</th>
            </tr>
          </thead>
          <tbody>
            @for (attribute of radioDeclaration.attributes ?? []; track attribute.name) {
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
      display: flex;
      flex-wrap: wrap;
      gap: var(--ds-space-3);
      align-items: start;
    }

    pre {
      padding: var(--ds-space-3);
      background: var(--ds-color-bg-subtle);
      border-radius: var(--ds-radius-md);
    }
  `,
})
export default class DsRadioGroupPage {
  protected readonly declaration = getCustomElementDeclaration('ds-radio-group');
  protected readonly radioDeclaration = getCustomElementDeclaration('ds-radio');
  protected readonly properties = getPublicProperties(this.declaration);
  protected changeLog = 'No events yet.';

  protected onChange(event: Event): void {
    const detail = (event as CustomEvent<{ value: string }>).detail;
    this.changeLog = `ds-change value=${detail.value}`;
  }
}
