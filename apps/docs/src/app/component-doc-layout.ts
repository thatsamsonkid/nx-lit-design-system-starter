import { Component, computed, input, signal } from '@angular/core';

import {
  PARENT_CHILD_TAGS,
  firstSentence,
  getCustomElementDeclaration,
  getPublicProperties,
  type CemDeclaration,
} from './cem';
import { getComponentSnippets } from './component-snippets';
import { getComponentUsage } from './component-usage';
import { DocsInlineCode } from './inline-code';

type DocTab = 'examples' | 'api' | 'usage';
type SnippetKind = 'vanilla' | 'angular';

interface ChildApiTable {
  tagName: string;
  declaration: CemDeclaration;
  apiPrefix: string;
}

@Component({
  selector: 'docs-component-doc-layout',
  imports: [DocsInlineCode],
  template: `
    <main class="doc docs-page">
      <p class="eyebrow">Component</p>
      <h1>&lt;{{ tagName() }}&gt;</h1>
      <p class="lede"><docs-inline-code [text]="summary" /></p>
      <p class="import-note">
        Import <code>@acme-ds/ui/{{ packageName }}</code> for the class, then
        <code>@acme-ds/ui/{{ packageName }}/define</code> to register the
        custom element{{ childTags.length ? 's' : '' }}.
      </p>

      <div
        class="tabs"
        role="tablist"
        aria-label="Component documentation"
        (keydown)="onTabKeydown($event)"
      >
        @for (tab of tabs; track tab.id) {
          <button
            type="button"
            role="tab"
            [id]="'docs-tab-' + tab.id"
            [attr.aria-selected]="activeTab() === tab.id"
            [attr.aria-controls]="'docs-panel-' + tab.id"
            [attr.tabindex]="activeTab() === tab.id ? 0 : -1"
            [class.active]="activeTab() === tab.id"
            (click)="selectTab(tab.id)"
          >
            {{ tab.label }}
          </button>
        }
      </div>

      <section
        role="tabpanel"
        id="docs-panel-examples"
        aria-labelledby="docs-tab-examples"
        [hidden]="activeTab() !== 'examples'"
      >
        <h2>Live demo</h2>
        <p>
          This demo uses the vanilla custom element
          <code>&lt;{{ tagName() }}&gt;</code>.
        </p>
        <div class="demo-surface">
          <ng-content />
        </div>

        <div class="snippet">
          <div class="snippet-toolbar">
            <div
              class="tabs snippet-tabs"
              role="tablist"
              aria-label="Code snippet language"
              (keydown)="onSnippetKeydown($event)"
            >
              <button
                type="button"
                role="tab"
                id="docs-snippet-tab-vanilla"
                data-snippet-tab="vanilla"
                [attr.aria-selected]="snippetKind() === 'vanilla'"
                aria-controls="docs-snippet-panel"
                [attr.tabindex]="snippetKind() === 'vanilla' ? 0 : -1"
                [class.active]="snippetKind() === 'vanilla'"
                (click)="selectSnippet('vanilla')"
              >
                Vanilla HTML/JS
              </button>
              <button
                type="button"
                role="tab"
                id="docs-snippet-tab-angular"
                data-snippet-tab="angular"
                [attr.aria-selected]="snippetKind() === 'angular'"
                aria-controls="docs-snippet-panel"
                [attr.tabindex]="snippetKind() === 'angular' ? 0 : -1"
                [class.active]="snippetKind() === 'angular'"
                (click)="selectSnippet('angular')"
              >
                Angular
              </button>
            </div>
            <div class="copy-actions">
              <button type="button" class="copy" data-copy-snippet (click)="copySnippet()">
                Copy
              </button>
              <span class="copy-status" data-copy-status aria-live="polite">{{
                copyStatus()
              }}</span>
            </div>
          </div>
          @if (snippetKind() === 'angular') {
            <p class="snippet-note"><docs-inline-code [text]="snippets.angularNote" /></p>
          }
          <pre
            id="docs-snippet-panel"
            role="tabpanel"
            [attr.aria-labelledby]="
              snippetKind() === 'vanilla'
                ? 'docs-snippet-tab-vanilla'
                : 'docs-snippet-tab-angular'
            "
            data-snippet-panel
          ><code>{{ activeSnippet() }}</code></pre>
        </div>
      </section>

      <section
        role="tabpanel"
        id="docs-panel-api"
        aria-labelledby="docs-tab-api"
        [hidden]="activeTab() !== 'api'"
      >
        @if (angularExport) {
          <p class="angular-export">
            Angular directive:
            <code>{{ angularExport }}</code>
            from <code>@acme-ds/ui-angular</code>.
          </p>
        }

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
                <td><docs-inline-code [text]="attribute.description ?? ''" /></td>
              </tr>
            }
          </tbody>
        </table>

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
                <td><docs-inline-code [text]="property.description ?? ''" /></td>
              </tr>
            }
          </tbody>
        </table>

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
                <td><docs-inline-code [text]="event.description ?? ''" /></td>
              </tr>
            }
          </tbody>
        </table>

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
                <td><docs-inline-code [text]="slot.description ?? ''" /></td>
              </tr>
            }
          </tbody>
        </table>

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
                <td><docs-inline-code [text]="part.description ?? ''" /></td>
              </tr>
            }
          </tbody>
        </table>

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
                <td><docs-inline-code [text]="property.description ?? ''" /></td>
              </tr>
            }
          </tbody>
        </table>

        @for (child of childTables; track child.tagName) {
          <h2>&lt;{{ child.tagName }}&gt; attributes</h2>
          <table [attr.data-api]="child.apiPrefix + '-attributes'">
            <thead>
              <tr>
                <th>Name</th>
                <th>Type</th>
                <th>Default</th>
                <th>Description</th>
              </tr>
            </thead>
            <tbody>
              @for (attribute of child.declaration.attributes ?? []; track attribute.name) {
                <tr [attr.data-name]="attribute.name">
                  <td><code>{{ attribute.name }}</code></td>
                  <td><code>{{ attribute.type?.text ?? '' }}</code></td>
                  <td><code>{{ attribute.default ?? '' }}</code></td>
                  <td><docs-inline-code [text]="attribute.description ?? ''" /></td>
                </tr>
              }
            </tbody>
          </table>

          @if ((child.declaration.events ?? []).length > 0) {
            <h2>&lt;{{ child.tagName }}&gt; events</h2>
            <table [attr.data-api]="child.apiPrefix + '-events'">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Type</th>
                  <th>Description</th>
                </tr>
              </thead>
              <tbody>
                @for (event of child.declaration.events ?? []; track event.name) {
                  <tr [attr.data-name]="event.name">
                    <td><code>{{ event.name }}</code></td>
                    <td><code>{{ event.type?.text ?? '' }}</code></td>
                    <td><docs-inline-code [text]="event.description ?? ''" /></td>
                  </tr>
                }
              </tbody>
            </table>
          }

          @if ((child.declaration.slots ?? []).length > 0) {
            <h2>&lt;{{ child.tagName }}&gt; slots</h2>
            <table [attr.data-api]="child.apiPrefix + '-slots'">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Description</th>
                </tr>
              </thead>
              <tbody>
                @for (slot of child.declaration.slots ?? []; track slot.name) {
                  <tr [attr.data-name]="slot.name === '' ? '(default)' : slot.name">
                    <td>
                      <code>{{ slot.name === '' ? '(default)' : slot.name }}</code>
                    </td>
                    <td><docs-inline-code [text]="slot.description ?? ''" /></td>
                  </tr>
                }
              </tbody>
            </table>
          }
        }
      </section>

      <section
        role="tabpanel"
        id="docs-panel-usage"
        aria-labelledby="docs-tab-usage"
        [hidden]="activeTab() !== 'usage'"
      >
        <h2>Do</h2>
        <ul>
          @for (item of usage.dos; track item) {
            <li><docs-inline-code [text]="item" /></li>
          }
        </ul>
        <h2>Don't</h2>
        <ul>
          @for (item of usage.donts; track item) {
            <li><docs-inline-code [text]="item" /></li>
          }
        </ul>
        <h2>Accessibility</h2>
        <ul>
          @for (item of usage.a11y; track item) {
            <li><docs-inline-code [text]="item" /></li>
          }
        </ul>
      </section>
    </main>
  `,
  styles: `
    :host {
      display: block;
    }

    .doc {
      display: grid;
      gap: var(--ds-space-4);
    }

    h1,
    h2,
    p,
    ul {
      margin: 0;
    }

    h2 {
      margin-top: var(--ds-space-4);
      font-size: var(--ds-font-size-lg);
    }

    .eyebrow {
      color: var(--ds-color-muted);
      font-size: var(--ds-font-size-sm);
      font-weight: var(--ds-font-weight-semibold);
      letter-spacing: 0.04em;
      text-transform: uppercase;
    }

    .lede,
    .import-note,
    .snippet-note,
    .angular-export {
      color: var(--ds-color-muted);
    }

    .tabs {
      display: flex;
      flex-wrap: wrap;
      gap: var(--ds-space-2);
      border-bottom: 1px solid var(--ds-color-border);
    }

    .tabs button,
    .copy {
      appearance: none;
      border: 1px solid transparent;
      background: transparent;
      color: var(--ds-color-fg);
      font: inherit;
      padding: var(--ds-space-2) var(--ds-space-3);
      border-radius: var(--ds-radius-sm) var(--ds-radius-sm) 0 0;
      cursor: pointer;
    }

    .tabs button.active {
      color: var(--ds-color-accent);
      border-color: var(--ds-color-border);
      border-bottom-color: var(--ds-color-bg);
      background: var(--ds-color-bg);
    }

    .tabs button:focus-visible,
    .copy:focus-visible {
      outline: 2px solid var(--ds-color-focus);
      outline-offset: 2px;
    }

    section[role='tabpanel'] {
      display: grid;
      gap: var(--ds-space-3);
    }

    section[hidden] {
      display: none;
    }

    .demo-surface {
      padding: var(--ds-space-4);
      border: 1px solid var(--ds-color-border);
      border-radius: var(--ds-radius-md);
      background: var(--ds-color-bg-subtle);
    }

    .snippet {
      display: grid;
      gap: var(--ds-space-3);
    }

    .snippet-toolbar {
      display: flex;
      flex-wrap: wrap;
      gap: var(--ds-space-3);
      align-items: center;
      width: 100%;
      border-bottom: 1px solid var(--ds-color-border);
    }

    .snippet-tabs {
      border-bottom: 0;
    }

    .copy-actions {
      display: flex;
      align-items: center;
      gap: var(--ds-space-2);
      margin-left: auto;
    }

    .copy {
      border-color: var(--ds-color-border);
      border-radius: var(--ds-radius-sm);
      background: var(--ds-color-bg);
    }

    .copy-status {
      color: var(--ds-color-success);
      font-size: var(--ds-font-size-sm);
    }

    pre {
      margin: 0;
      overflow: auto;
      padding: var(--ds-space-4);
      background: var(--ds-color-bg-subtle);
      border: 1px solid var(--ds-color-border);
      border-radius: var(--ds-radius-md);
    }

    ul {
      padding-left: 1.25rem;
      display: grid;
      gap: var(--ds-space-2);
    }
  `,
})
export class ComponentDocLayout {
  readonly tagName = input.required<string>();

  protected readonly tabs: { id: DocTab; label: string }[] = [
    { id: 'examples', label: 'Examples' },
    { id: 'api', label: 'API' },
    { id: 'usage', label: 'Usage' },
  ];

  protected readonly activeTab = signal<DocTab>('examples');
  protected readonly snippetKind = signal<SnippetKind>('vanilla');
  protected readonly copyStatus = signal('');

  protected get declaration(): CemDeclaration {
    return getCustomElementDeclaration(this.tagName());
  }

  protected get properties() {
    return getPublicProperties(this.declaration);
  }

  protected get summary(): string {
    return firstSentence(this.declaration.description);
  }

  protected get packageName(): string {
    return this.tagName().replace(/^ds-/, '');
  }

  protected get childTags(): string[] {
    return PARENT_CHILD_TAGS[this.tagName()] ?? [];
  }

  protected get childTables(): ChildApiTable[] {
    return this.childTags.map((tagName) => ({
      tagName,
      declaration: getCustomElementDeclaration(tagName),
      apiPrefix: childApiPrefix(tagName),
    }));
  }

  protected get snippets() {
    return getComponentSnippets(this.tagName());
  }

  protected get usage() {
    return getComponentUsage(this.tagName());
  }

  protected get angularExport(): string | null {
    return ANGULAR_EXPORTS[this.tagName()] ?? null;
  }

  protected readonly activeSnippet = computed(() =>
    this.snippetKind() === 'vanilla' ? this.snippets.vanilla : this.snippets.angular,
  );

  protected selectTab(tab: DocTab): void {
    this.activeTab.set(tab);
  }

  protected selectSnippet(kind: SnippetKind): void {
    this.snippetKind.set(kind);
    this.copyStatus.set('');
  }

  protected onTabKeydown(event: KeyboardEvent): void {
    this.moveTab(event, this.tabs.map((tab) => tab.id), this.activeTab(), (tab) =>
      this.selectTab(tab),
    );
  }

  protected onSnippetKeydown(event: KeyboardEvent): void {
    this.moveTab(
      event,
      ['vanilla', 'angular'],
      this.snippetKind(),
      (kind) => this.selectSnippet(kind),
    );
  }

  protected async copySnippet(): Promise<void> {
    const text = this.activeSnippet();
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        fallbackCopy(text);
      }
      this.copyStatus.set('Copied');
    } catch {
      try {
        fallbackCopy(text);
        this.copyStatus.set('Copied');
      } catch {
        this.copyStatus.set('Copy failed');
      }
    }
  }

  private moveTab<T extends string>(
    event: KeyboardEvent,
    order: T[],
    current: T,
    select: (value: T) => void,
  ): void {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') {
      return;
    }
    event.preventDefault();
    const index = order.indexOf(current);
    const delta = event.key === 'ArrowRight' ? 1 : -1;
    const next = order[(index + delta + order.length) % order.length];
    if (!next) {
      return;
    }
    select(next);
    const tablist = event.currentTarget;
    if (tablist instanceof HTMLElement) {
      const buttons = [...tablist.querySelectorAll<HTMLButtonElement>('[role="tab"]')];
      buttons[order.indexOf(next)]?.focus();
    }
  }
}

const ANGULAR_EXPORTS: Record<string, string> = {
  'ds-calendar': 'DsCalendarDirective, DsCalendarDayDirective',
  'ds-carousel': 'DsCarouselDirective',
  'ds-data-table': 'DsDataTableDirective',
  'ds-checkbox': 'DsCheckboxDirective',
  'ds-counter': 'DsCounterDirective',
  'ds-date-picker': 'DsDatePickerDirective, DsCalendarDayDirective',
  'ds-pagination': 'DsPaginationDirective',
  'ds-radio-group': 'DsRadioGroupDirective, DsRadioDirective',
  'ds-select':
    'DsSelectDirective, DsMultiSelectDirective, DsOptionDirective, DsOptionGroupDirective',
  'ds-sidebar': 'DsSidebarDirective',
  'ds-switch': 'DsSwitchDirective',
  'ds-text-input': 'DsTextInputDirective',
  'ds-textarea': 'DsTextareaDirective',
};

function childApiPrefix(tagName: string): string {
  if (tagName === 'ds-accordion-item' || tagName === 'ds-list-item') {
    return 'item';
  }
  if (tagName === 'ds-radio') {
    return 'radio';
  }
  if (tagName === 'ds-option') {
    return 'option';
  }
  if (tagName === 'ds-option-group') {
    return 'option-group';
  }
  if (tagName === 'ds-tab') {
    return 'tab';
  }
  if (tagName === 'ds-tab-panel') {
    return 'panel';
  }
  return tagName.replace(/^ds-/, '');
}

function fallbackCopy(text: string): void {
  const area = document.createElement('textarea');
  area.value = text;
  area.setAttribute('readonly', '');
  area.style.position = 'fixed';
  area.style.left = '-9999px';
  document.body.appendChild(area);
  area.select();
  const copied = document.execCommand('copy');
  area.remove();
  if (!copied) {
    throw new Error('Copy command failed.');
  }
}
