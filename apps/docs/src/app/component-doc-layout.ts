import {
  afterRenderEffect,
  Component,
  computed,
  CUSTOM_ELEMENTS_SCHEMA,
  input,
  signal,
} from '@angular/core';
import {
  DsTabDirective,
  DsTabPanelDirective,
  DsTabsDirective,
} from '@acme-ds/ui-angular';
import type { DsTabChangeEventDetail } from '@acme-ds/ui/tabs';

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
import { registerComponentElement } from './register-elements';

type DocTab = 'examples' | 'api' | 'usage';
type SnippetKind = 'vanilla' | 'angular';

interface ChildApiTable {
  tagName: string;
  declaration: CemDeclaration;
  apiPrefix: string;
}

@Component({
  selector: 'docs-component-doc-layout',
  imports: [
    DocsInlineCode,
    DsTabsDirective,
    DsTabDirective,
    DsTabPanelDirective,
  ],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <main class="doc docs-page">
      <p class="eyebrow">Component</p>
      <h1>&lt;{{ tagName() }}&gt;</h1>
      <p class="lede"><docs-inline-code [text]="summary()" /></p>
      <p class="import-note">
        Import <code>@acme-ds/ui/{{ packageName() }}</code> for the class, then
        <code>@acme-ds/ui/{{ packageName() }}/define</code> to register the
        custom element{{ childTags().length ? 's' : '' }}.
      </p>

      <ds-tabs label="Component documentation" [(activeTab)]="activeTab">
        @for (tab of tabs; track tab.id) {
          <ds-tab slot="tab" [attr.name]="tab.id" [attr.data-doc-tab]="tab.id">{{
            tab.label
          }}</ds-tab>
        }

      <ds-tab-panel name="examples">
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
            <div class="copy-actions">
              <ds-button variant="secondary" size="sm" data-copy-snippet (ds-press)="copySnippet()">
                Copy
              </ds-button>
              <span class="copy-status" data-copy-status aria-live="polite">{{
                copyStatus()
              }}</span>
            </div>
          </div>
          <ds-tabs
            class="snippet-tabs"
            label="Code snippet language"
            [(activeTab)]="snippetKind"
            (dsTabChange)="onSnippetTabChange($event)"
            (keydown)="$event.stopPropagation()"
          >
            <ds-tab slot="tab" name="vanilla" data-snippet-tab="vanilla">
              Vanilla HTML/JS
            </ds-tab>
            <ds-tab slot="tab" name="angular" data-snippet-tab="angular">
              Angular
            </ds-tab>
            <ds-tab-panel name="vanilla">
              <pre data-snippet-panel="vanilla"><code>{{ snippets().vanilla }}</code></pre>
            </ds-tab-panel>
            <ds-tab-panel name="angular">
              <p class="snippet-note"><docs-inline-code [text]="snippets().angularNote" /></p>
              <pre data-snippet-panel="angular"><code>{{ snippets().angular }}</code></pre>
            </ds-tab-panel>
          </ds-tabs>
        </div>
      </ds-tab-panel>

      <ds-tab-panel name="api">
        @if (angularExport(); as exportNames) {
          <p class="angular-export">
            Angular directive:
            <code>{{ exportNames }}</code>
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
            @for (attribute of declaration().attributes ?? []; track attribute.name) {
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
            @for (property of properties(); track property.name) {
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
            @for (event of declaration().events ?? []; track event.name) {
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
            @for (slot of declaration().slots ?? []; track slot.name) {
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
            @for (part of declaration().cssParts ?? []; track part.name) {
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
            @for (property of declaration().cssProperties ?? []; track property.name) {
              <tr [attr.data-name]="property.name">
                <td><code>{{ property.name }}</code></td>
                <td><docs-inline-code [text]="property.description ?? ''" /></td>
              </tr>
            }
          </tbody>
        </table>

        @for (child of childTables(); track child.tagName) {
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
      </ds-tab-panel>

      <ds-tab-panel name="usage">
        <h2>Do</h2>
        <ul>
          @for (item of usage().dos; track item) {
            <li><docs-inline-code [text]="item" /></li>
          }
        </ul>
        <h2>Don't</h2>
        <ul>
          @for (item of usage().donts; track item) {
            <li><docs-inline-code [text]="item" /></li>
          }
        </ul>
        <h2>Accessibility</h2>
        <ul>
          @for (item of usage().a11y; track item) {
            <li><docs-inline-code [text]="item" /></li>
          }
        </ul>
      </ds-tab-panel>
      </ds-tabs>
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

    ds-tab-panel > * + * {
      margin-top: var(--ds-space-3);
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
      justify-content: flex-end;
      width: 100%;
    }

    .snippet-tabs {
      display: block;
      min-width: 0;
    }

    .copy-actions {
      display: flex;
      align-items: center;
      gap: var(--ds-space-2);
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

  protected readonly declaration = computed<CemDeclaration>(() =>
    getCustomElementDeclaration(this.tagName()),
  );

  protected readonly properties = computed(() =>
    getPublicProperties(this.declaration()),
  );

  protected readonly summary = computed(() =>
    firstSentence(this.declaration().description),
  );

  protected readonly packageName = computed(() =>
    this.tagName().replace(/^ds-/, ''),
  );

  protected readonly childTags = computed(
    () => PARENT_CHILD_TAGS[this.tagName()] ?? [],
  );

  protected readonly childTables = computed<ChildApiTable[]>(() =>
    this.childTags().map((tagName) => ({
      tagName,
      declaration: getCustomElementDeclaration(tagName),
      apiPrefix: childApiPrefix(tagName),
    })),
  );

  protected readonly snippets = computed(() =>
    getComponentSnippets(this.tagName()),
  );

  protected readonly usage = computed(() => getComponentUsage(this.tagName()));

  protected readonly angularExport = computed(
    () => ANGULAR_EXPORTS[this.tagName()] ?? null,
  );

  protected readonly activeSnippet = computed(() =>
    this.snippetKind() === 'vanilla'
      ? this.snippets().vanilla
      : this.snippets().angular,
  );

  constructor() {
    afterRenderEffect(() => {
      registerComponentElement(this.tagName());
    });
  }

  protected onSnippetTabChange(_detail: DsTabChangeEventDetail): void {
    this.copyStatus.set('');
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
}

const ANGULAR_EXPORTS: Record<string, string> = {
  'ds-accordion': 'DsAccordionDirective, DsAccordionItemDirective',
  'ds-calendar': 'DsCalendarDirective, DsCalendarDayDirective',
  'ds-carousel': 'DsCarouselDirective',
  'ds-checkbox': 'DsCheckboxDirective',
  'ds-counter': 'DsCounterDirective',
  'ds-data-table': 'DsDataTableDirective',
  'ds-date-picker': 'DsDatePickerDirective, DsCalendarDayDirective',
  'ds-drawer': 'DsDrawerDirective',
  'ds-modal': 'DsModalDirective',
  'ds-pagination': 'DsPaginationDirective',
  'ds-radio-group': 'DsRadioGroupDirective, DsRadioDirective',
  'ds-select':
    'DsSelectDirective, DsMultiSelectDirective, DsOptionDirective, DsOptionGroupDirective',
  'ds-sidebar': 'DsSidebarDirective',
  'ds-switch': 'DsSwitchDirective',
  'ds-tabs': 'DsTabsDirective, DsTabDirective, DsTabPanelDirective',
  'ds-text-input': 'DsTextInputDirective',
  'ds-textarea': 'DsTextareaDirective',
  'ds-tooltip': 'DsTooltipDirective',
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
