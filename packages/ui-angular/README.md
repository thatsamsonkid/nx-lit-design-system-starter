# `@acme-ds/ui-angular`

Thin Angular 22 directives for `@acme-ds/ui` Lit custom elements. This package
ships SSR-safe registration helpers, the Signal Forms contract, and production
element-selector directives:

- `#53` `DsTextInputDirective` for `<ds-text-input>`
- `#121` `DsTextareaDirective` for `<ds-textarea>`
- `#54` `DsCheckboxDirective` for `<ds-checkbox>`
- `#55` `DsSwitchDirective` for `<ds-switch>`
- `#56` `DsRadioGroupDirective` for `<ds-radio-group>` and `DsRadioDirective` for slotted `<ds-radio>`
- `#57` `DsSelectDirective` for `<ds-select>` and `DsOptionDirective` for slotted `<ds-option>`
- `#117` `DsOptionGroupDirective` for slotted `<ds-option-group>`
- `#118` `DsMultiSelectDirective` for `<ds-select multiple>`
- `#58` `DsCounterDirective` for `<ds-counter>`
- `#59` `DsDatePickerDirective` for `<ds-date-picker>`
- `#83` `DsPaginationDirective` for `<ds-pagination>`
- `#94` `DsCalendarDirective` for `<ds-calendar>` and `DsCalendarDayDirective` for `ng-template[dsCalendarDay]`
- `#84` `DsSidebarDirective` for `<ds-sidebar>`
- `#85` `DsCarouselDirective` for `<ds-carousel>`
- `#82` `DsDataTableDirective` for `<ds-data-table>`
- `#122` `DsModalDirective`, `DsDrawerDirective`, `DsTabsDirective`, `DsAccordionItemDirective`, and `DsTooltipDirective`

`#53`–`#59`, `#82`, `#83`, `#84`, `#85`, `#94`, and `#122` ship in this package.

`"private": true` until publishing is explicitly requested.

## Contract

- Angular 22 **Signal Forms** only: directives implement
  `FormValueControl<T>` or `FormCheckboxControl` from `@angular/forms/signals`.
- Those controls work with Signal Forms (`[formField]`), Reactive Forms
  (`formControlName`), and Template-Driven Forms (`ngModel`) with no extra
  adapter.
- Never implement both `ControlValueAccessor` and
  `FormValueControl` / `FormCheckboxControl` on the same directive.
- `FormValueControl` **must not** declare `checked`.
- `FormCheckboxControl` **must not** declare `value`.
- Prefer standalone element-selector directives on the real `ds-*` tag
  (`selector: 'ds-text-input'`) so attributes and slotted content stay on the
  custom element with no wrapper DOM.
- Keep host listeners writing DOM events back to `model()`. Do not register
  `effect()` calls for form state.
- `strictTemplates` rejects `[value]` / `[checked]` / `[disabled]` host
  property bindings on `ds-*` tags unless `CUSTOM_ELEMENTS_SCHEMA` is present.
  Assign those host properties in `afterRenderEffect`. Lit property setters
  schedule the re-render.
- Chromium coverage in `apps/angular-fixture` traced a stale inner `<input>`
  after `disabled` flipped `true` -> `false` to Lit form-associated update
  order. Reflecting the host `disabled` attribute after `render()` called
  `formDisabledCallback` while `isUpdatePending` was still true, so the
  nested `requestUpdate()` was dropped. The host `disabled` property and
  attribute were already `false`, `updateComplete` had settled, and the
  inner `<input>.disabled` stayed `true` until a later `requestUpdate()`.
  Direct property assignment reproduced the same stale inner control;
  `Renderer2.setProperty` was unused in the fixture. `@acme-ds/ui` now
  reflects `disabled` in `willUpdate()` so form-disabled state is current
  before the inner control renders. Directives assign host properties in
  `afterRenderEffect` and wait for the host `updateComplete` when asserting
  inner control state.
- Never duplicate Lit markup, Shadow DOM CSS, or component logic.

Peer dependencies: `@angular/core`, `@angular/common`, and `@angular/forms`
`>=22.0.0`, `@acme-ds/ui`, and `lit ^3.3.3`.

## Directives

Import the standalone directives and register the matching custom elements in
the browser:

```ts
import {
  DsCalendarDayDirective,
  DsCalendarDirective,
  DsCarouselDirective,
  DsDataTableDirective,
  DsCheckboxDirective,
  DsCounterDirective,
  DsDatePickerDirective,
  DsOptionDirective,
  DsOptionGroupDirective,
  DsMultiSelectDirective,
  DsPaginationDirective,
  DsRadioDirective,
  DsRadioGroupDirective,
  DsSelectDirective,
  DsSidebarDirective,
  DsSwitchDirective,
  DsTextInputDirective,
  DsTextareaDirective,
  DsModalDirective,
  DsDrawerDirective,
  DsTabsDirective,
  DsAccordionItemDirective,
  DsTooltipDirective,
  importDefineWhenBrowser,
} from '@acme-ds/ui-angular';

await importDefineWhenBrowser(() => import('@acme-ds/ui/text-input/define'));
await importDefineWhenBrowser(() => import('@acme-ds/ui/textarea/define'));
await importDefineWhenBrowser(() => import('@acme-ds/ui/checkbox/define'));
await importDefineWhenBrowser(() => import('@acme-ds/ui/switch/define'));
await importDefineWhenBrowser(() => import('@acme-ds/ui/radio-group/define'));
await importDefineWhenBrowser(() => import('@acme-ds/ui/select/define'));
await importDefineWhenBrowser(() => import('@acme-ds/ui/counter/define'));
await importDefineWhenBrowser(() => import('@acme-ds/ui/date-picker/define'));
await importDefineWhenBrowser(() => import('@acme-ds/ui/calendar/define'));
await importDefineWhenBrowser(() => import('@acme-ds/ui/pagination/define'));
await importDefineWhenBrowser(() => import('@acme-ds/ui/sidebar/define'));
await importDefineWhenBrowser(() => import('@acme-ds/ui/carousel/define'));
await importDefineWhenBrowser(() => import('@acme-ds/ui/data-table/define'));
await importDefineWhenBrowser(() => import('@acme-ds/ui/modal/define'));
await importDefineWhenBrowser(() => import('@acme-ds/ui/drawer/define'));
await importDefineWhenBrowser(() => import('@acme-ds/ui/tabs/define'));
await importDefineWhenBrowser(() => import('@acme-ds/ui/accordion/define'));
await importDefineWhenBrowser(() => import('@acme-ds/ui/tooltip/define'));
```

`DsTextInputDirective` (`selector: 'ds-text-input'`) implements
`FormValueControl<string>` with `value`, `disabled`, and `touch`. User input
writes `ds-input` `detail.value` back to `value`. `ds-change` carries the same
committed string after `ds-input`, so the directive does not bind it.

`DsTextareaDirective` (`selector: 'ds-textarea'`) implements
`FormValueControl<string>` with `value`, `disabled`, and `touch`. User input
writes `ds-input` and `ds-change` `detail.value` back to `value`.

`DsCheckboxDirective` (`selector: 'ds-checkbox'`) implements
`FormCheckboxControl` with `checked`, `disabled`, `indeterminate`, and
`touch`. User toggles write `ds-change` `detail.checked` back to `checked`
and `detail.indeterminate` (always `false` after a user toggle) back to
`indeterminate`. `indeterminate` is a `model()`, so `[(indeterminate)]`
updates the parent when the user clicks or presses Space. A one-way
`[indeterminate]="true"` binding does not rewrite mixed state after that
toggle; flipping the input to `false` and back to `true` still reapplies
it. Form reset clears mixed state.

`DsSwitchDirective` (`selector: 'ds-switch'`) implements
`FormCheckboxControl` with `checked`, `disabled`, and `touch`. User toggles
write `ds-change` `detail.checked` back to `checked`. `label-position` and
`size` stay native HTML attributes.

`DsRadioGroupDirective` (`selector: 'ds-radio-group'`) implements
`FormValueControl<string>` with `value`, `disabled`, and `touch`. User
selection writes `ds-change` `detail.value` back to `value`.
`DsRadioDirective` (`selector: 'ds-radio'`) types slotted children so
`@for` / `@if` templates stay free of `CUSTOM_ELEMENTS_SCHEMA`. Radio
`value` and `disabled` assign only when the Angular input is defined, which
keeps static attributes such as `value="a"` intact. The parent group owns
`checked` and `tabIndex`.

`DsSelectDirective` (`selector: 'ds-select:not([multiple])'`) implements
`FormValueControl<string>` with `value`, `disabled`, and `touch`. User
selection writes `ds-change` `detail.value` back to `value`. `(ds-close)`
also emits `touch`. `DsMultiSelectDirective` (`selector: 'ds-select[multiple]'`)
implements `FormValueControl<string[]>` and syncs the host `values` property
with `ds-change` `detail.values`. `DsOptionDirective` (`selector: 'ds-option'`)
and `DsOptionGroupDirective` (`selector: 'ds-option-group'`) type slotted
children the same way as `DsRadioDirective`. Import `DsOption` from
`@acme-ds/ui/select`; there is no separate `./option` subpath. The parent
select owns `selected` and `data-active`. Rewriting host `value` after
`@for` options arrive keeps the bound form value because `DsSelect`
resyncs on `slotchange`.

`DsCounterDirective` (`selector: 'ds-counter'`) implements
`FormValueControl<number | null>` with `value`, `disabled`, and `touch`.
Angular 22.3.2 documents numeric Signal Forms controls as
`FormValueControl<number | null>` (`NumberInput` in `@angular/forms/signals`).
`[formField]` binds that contract to a `number | null` model, which also
lets `FormControl<number | null>` reset to `null` without `NaN`. A
non-nullable `number` model is a different field type; keep the model
nullable. `DsCounter.value` itself is a non-nullable `number`. When the
form value is `null` or non-finite, the directive writes `element.min`
(or `0` when `min` is not finite) to the host. User steps write `ds-change`
`detail.value` back to `value`. `<ds-counter>` is spinbutton-only: decrement
and increment buttons plus `ArrowUp` / `ArrowDown` / `Home` / `End`. There
is no typed `<input>`. Angular 22.3.2 `[formField]` rejects `min` and `max`
attributes on the bound node (`NG8022`); keep those Lit attributes on
Reactive Forms, Template-Driven Forms, and unbound hosts.

`DsDatePickerDirective` (`selector: 'ds-date-picker'`) implements
`FormValueControl<string>` with `value`, `disabled`, and `touch`.
`mode="single"` maps `value` to `YYYY-MM-DD` on `element.value`.
`mode="range"` maps `YYYY-MM-DD/YYYY-MM-DD` onto `element.startValue` and
`element.endValue` because range mode ignores `element.value`. Empty `value`
clears both endpoints. Incomplete or malformed range strings leave the
current host range unchanged. User commits write `ds-change` back to
`value`. `(ds-close)` also emits `touch`. `startValue` and `endValue` are
not directive inputs: `value` is the single source of truth so Signal,
Reactive, and Template-Driven forms cannot diverge from a second pair of
bindings. Template-Driven `ngModel` can write `null` during setup; the
directive coerces that to `''` before assigning host properties.

`DsPaginationDirective` (`selector: 'ds-pagination'`) is not a form
control. `page` is a `model()` defaulting to `1`, so `[(page)]` stays in
sync after a user click. User navigation writes `ds-page-change`
`detail.page` back to `page` and re-emits typed `dsPageChange` detail.
Optional `totalPages`, `totalItems`, `pageSize`, `siblingCount`,
`boundaryCount`, `showEdges`, `disabled`, `label`, and `compact` default
to `undefined` so omitted bindings never overwrite static HTML
attributes. Number inputs coerce static attribute strings and leave
omitted values `undefined` rather than `NaN`.

`DsCalendarDirective` (`selector: 'ds-calendar'`) is not a form control.
`mode="single"` uses `value`. `mode="range"` uses `startValue` and
`endValue`. Those fields are `model()`s defaulting to `undefined`, so
omitted bindings never overwrite static HTML attributes. User commits
write `ds-change` detail back to those models and re-emit typed
`dsChange` / `dsMonthChange`. Optional calendar inputs default to
`undefined`, including `captionLayout`. `DsCalendarDayDirective` (`selector: 'ng-template[dsCalendarDay]'`)
adapts a typed `DsCalendarDayContext` template into `renderDay`, caching
embedded views by ISO date. An explicit `[renderDay]` binding wins over
the template. Sparse `slot="day-YYYY-MM-DD"` projection still works when
neither `renderDay` nor the day template is provided.

`DsDatePickerDirective` forwards `months`, `minDays`, `maxDays`,
blackout dates, `locale`, `firstDayOfWeek`, `captionLayout`,
`clearable`, `clearLabel`, `renderDay`, and the same
`ng-template[dsCalendarDay]` support. `min` / `max` stay HTML attributes
on the picker so Signal Forms `NG8022` remains intact. The typed field
follows `locale`; form values stay ISO `YYYY-MM-DD`.

`DsSidebarDirective` (`selector: 'ds-sidebar'`) is not a form control.
`open` and `collapsed` are `model()`s defaulting to `false`, so
`[(open)]` and `[(collapsed)]` stay in sync after user interaction.
User drawer changes write `ds-open-change` `detail.open` back to `open`
and re-emit typed `dsOpenChange`. Rail toggles write `ds-collapse-change`
`detail.collapsed` back to `collapsed` and re-emit typed
`dsCollapseChange`. `dsRequestClose` re-emits the live cancelable
`CustomEvent`; `(dsRequestClose)="$event.preventDefault()"` keeps the
drawer open because Angular `output()` subscribers run synchronously.
Optional `mode`, `side`, `collapsible`, `label`, `dismissible`,
`closeLabel`, `collapseLabel`, and `expandLabel` default to `undefined`
so omitted bindings never overwrite static HTML attributes. Because
`open` and `collapsed` always have a boolean model value, bind them when
Angular should own that state.

`DsCarouselDirective` (`selector: 'ds-carousel'`) is not a form control.
`activeIndex` is a `model()` defaulting to `0`, so `[(activeIndex)]`
stays in sync after prev, next, indicator, keyboard, or scroll
interaction. User navigation writes `ds-slide-change` `detail.index`
back to `activeIndex` and re-emits typed `dsSlideChange` detail. The
host write is skipped when `element.activeIndex` already matches, so a
change event does not retrigger an extra scroll. Optional `loop`,
`label`, `showControls`, `showIndicators`, `showCounter`, `prevLabel`,
and `nextLabel` default to `undefined` so omitted bindings never
overwrite static HTML attributes such as `show-controls="false"` or
`loop`. Because `activeIndex` always has a number model value, bind it
when Angular should own that state. Slides project directly into the
default slot.

`DsDataTableDirective` (`selector: 'ds-data-table'`) is not a form
control. `columns`, `rows`, `rowIdKey`, `getRowId`, `columnFilters`,
and `columnVisibility` are JS-only property inputs defaulting to
`undefined`. `globalFilter` is also optional so an omitted binding
never overwrites `global-filter="..."`. `sorting` and
`selectedRowIds` are `model()`s defaulting to `[]`, so omitted bindings
write those defaults. Bind `[(sorting)]` and `[(selectedRowIds)]` when
Angular should own that state. User sorting writes `ds-sort-change`
detail back to `sorting` and re-emits typed `dsSortChange`. User
selection writes `ds-selection-change` detail back to `selectedRowIds`
and re-emits typed `dsSelectionChange`. `(dsFilterChange)` and
`(dsColumnVisibilityChange)` re-emit typed detail after
`setGlobalFilter`, `setColumnFilter`, `setColumnVisibility`, or
`toggleColumnVisibility`. Host writes skip when the element already
matches, so those events do not double-fire. Optional
`caption`, `label`, `selectable`, `stickyHeader`, `striped`, `density`,
`loading`, `manualSorting`, `emptyText`, and `filteredEmptyText` default
to `undefined` so omitted bindings never overwrite static HTML
attributes. Pass safe custom cells through `DsDataTableColumn.renderCell`:
return a string, DOM `Node`, or Lit `TemplateResult`. Strings render as
escaped text. Toolbar, caption, empty, and loading content project
directly onto the custom element slots.

`DsModalDirective` (`selector: 'ds-modal'`) and `DsDrawerDirective`
(`selector: 'ds-drawer'`) keep `open` in sync with `ds-open` / `ds-close`.
`(dsRequestClose)` re-emits the live cancelable event. `(dsDismissAttempt)`
reports a blocked Escape or backdrop click when `dismissible` is `false`.
`DsTabsDirective` (`selector: 'ds-tabs'`) keeps `activeTab` in sync with
`ds-tab-change`. `DsAccordionItemDirective` (`selector: 'ds-accordion-item'`)
keeps `open` in sync with `ds-toggle`. `DsTooltipDirective`
(`selector: 'ds-tooltip'`) keeps `open` in sync with `ds-show` / `ds-hide`.
Optional configuration inputs default to `undefined` so omitted bindings
never overwrite static HTML attributes.

## Optional `FormUiControl` forwarding

Angular 22.3.2 `FormUiControl` fields are optional. `[formField]` binds a
field only when the directive declares the matching input. Every optional
input added here defaults to `undefined` (boolean inputs use an internal
`optionalBooleanAttribute` transform). When the input is omitted, the
directive skips the host write, so static HTML attributes on Reactive
Forms, Template-Driven Forms, and unbound hosts stay intact.

`[formField]` nodes cannot also carry the matching HTML attributes
(`required`, `readonly`, `invalid`, `min`, `max`, `minlength`,
`maxlength`, `pattern`, and the other `NG8022` names). Schema rules flow
through the directive inputs instead. `disabled` remains a required
form-state input defaulting to `false`.

| Directive | Forwards when the Lit element defines it | Left on the custom element |
| --- | --- | --- |
| `ds-text-input` | `required`, `readonly`, `invalid`, `errors` → `errorMessage`, `minLength` → `minlength`, `maxLength` → `maxlength`, `pattern` (`RegExp[]` → string) | `label`, `placeholder`, `type`, `size`; no Lit `min` / `max` |
| `ds-textarea` | `required`, `readonly`, `invalid`, `errors` → `errorMessage`, `minLength` → `minlength`, `maxLength` → `maxlength` | `label`, `placeholder`, `rows`, `resize`, `size`; no Lit `min` / `max` / `pattern` |
| `ds-checkbox` | `required`, `readonly`, `invalid` | `size`; no Lit `errorMessage` |
| `ds-switch` | `required`, `readonly`, `invalid` | `label-position`, `size`; no Lit `errorMessage` |
| `ds-radio-group` | `required`, `readonly`, `invalid` | `orientation`; no Lit `errorMessage` |
| `ds-select` | `required`, `readonly`, `invalid` | `placeholder`, `size`, `label`; no Lit `errorMessage` |
| `ds-counter` | `required`, `readonly`, `min`, `max` | `step`, `size`, labels; no Lit `invalid` or `errorMessage` |
| `ds-date-picker` | `required`, `readonly`, `invalid`, `months`, `minDays`, `maxDays`, blackout dates, `locale`, `firstDayOfWeek`, `renderDay` | `mode`, `min` / `max` ISO strings; Signal Forms `min()` / `max()` are numeric and `minDate()` / `maxDate()` need `Date` fields |
| `ds-calendar` | optional calendar inputs listed on `DsCalendarDirective` | static HTML attributes when the matching Angular input is omitted |

`errors` writes `errorMessage` only on `<ds-text-input>`, and only when the
`error` slot is empty. Angular 22 also binds `required`, `invalid`, and
`errors` onto custom controls used with Reactive or Template-Driven Forms.
The directive records whether it wrote `errorMessage`, leaves a consumer's
existing static `error-message` in place, and restores that original value
when it did write and the errors later clear. `min` / `max` / `pattern`
inputs coerce static HTML attribute strings so unbound and non-Signal
hosts keep working. A single Signal Forms pattern is forwarded to
`<ds-text-input>`; an empty pattern list clears a previously written
value. Multiple patterns are not joined with `|`, because Signal Forms
requires every pattern to match while native `pattern` would accept any
match. Those schemas stay enforced by Signal Forms, and the directive
leaves `element.pattern` unset. Invalid static pattern strings are ignored
rather than throwing during template setup. Other controls surface errors
through the `error` slot and native `ElementInternals` `validationMessage`.

## SSR and registration

`@acme-ds/ui-angular` never registers custom elements or touches `window`,
`document`, or `ElementInternals` at module load.

Import `@acme-ds/ui/<tag>/define` only in the browser, or through consumer
bootstrap:

```ts
import { importDefineWhenBrowser } from '@acme-ds/ui-angular';

await importDefineWhenBrowser(() => import('@acme-ds/ui/text-input/define'));
```

`importDefineWhenBrowser` / `registerCustomElementsWhenBrowser` no-op when
`customElements` is missing. Pass Angular `PLATFORM_ID` when calling from an
injectable so server renders skip registration even if a DOM shim is present.

Class entries such as `@acme-ds/ui/text-input` stay safe to import on the
server. Define entries do not.

## Reactive Forms dirty timing

On Angular 22.3.2, `apps/angular-fixture` Chromium coverage observes that
`FormControl.dirty` is already `true` inside the `valueChanges` subscriber
when a `FormValueControl` writes through Reactive Forms interop.
That matches the fix for
[angular/angular#70554](https://github.com/angular/angular/issues/70554).
