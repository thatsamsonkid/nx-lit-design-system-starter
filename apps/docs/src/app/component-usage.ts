export interface ComponentUsage {
  dos: string[];
  donts: string[];
  a11y: string[];
}

export const COMPONENT_USAGE: Record<string, ComponentUsage> = {
  'ds-accordion': {
    dos: [
      'Slot `<ds-accordion-item>` children and give each item a heading.',
      'Use `multiple` when more than one section may stay open.',
      'Set `hidden-until-found` on the accordion or item so Find-in-Page can expand closed panels.',
      'Register both tags with `@acme-ds/ui/accordion/define`.',
      'In Angular, import `DsAccordionItemDirective`, then bind `[(open)]`. `(dsToggle)` emits typed toggle detail.',
    ],
    donts: [
      'Do not invent a separate `./accordion-item` import path.',
      'Do not put interactive controls in a heading without a real item label.',
    ],
    a11y: [
      'Each item header is a button that toggles its panel.',
      '`disabled` items do not fire `ds-toggle`.',
    ],
  },
  'ds-alert': {
    dos: [
      'Pick a `variant` that matches the status: info, success, warning, danger, or neutral.',
      'Use `announce="off"` for static page-load notices.',
      'Listen for `ds-dismiss` when `dismissible` is set.',
    ],
    donts: [
      'Do not rely on color alone; keep a readable text message in the default slot.',
      'Do not announce every static notice as a live region.',
    ],
    a11y: [
      'Live-region semantics follow `announce` and the chosen variant.',
      'The dismiss control is a named button when `dismissible` is present.',
    ],
  },
  'ds-badge': {
    dos: [
      'Keep a concise text label in the default slot.',
      'Use `variant` and optional `subtle` / `pill` for status or category.',
    ],
    donts: [
      'Do not use a badge as a button or link.',
      'Do not rely on color alone to convey status.',
    ],
    a11y: [
      'Badges are static labels. Pair them with nearby text when the status is important.',
    ],
  },
  'ds-button': {
    dos: [
      'Put the visible label in the default slot.',
      'Listen for composed `ds-press` instead of native click when you need the custom event.',
      'Set `type` when the button participates in a form.',
    ],
    donts: [
      'Do not expect `ds-press` while `disabled` is set.',
      'Do not replace the slotted label with an unlabeled icon-only control.',
    ],
    a11y: [
      'The control uses a native `<button>` in Shadow DOM.',
      'Enter and Space activate the button and fire `ds-press`.',
      'Set `focusable-when-disabled` with `disabled` to keep the button in tab order via `aria-disabled`.',
    ],
  },
  'ds-carousel': {
    dos: [
      'Slot slide elements as HTML children rather than a JSON slides array.',
      'Give the carousel a `label`, and listen for composed `ds-slide-change` when the host owns `activeIndex`.',
      'Keep navigation manual. Use `loop` only when wrapping from the last slide to the first is intended.',
      'Call `next()`, `prev()`, or `goTo(index)` from the host when custom controls are needed.',
      'In Angular, import `DsCarouselDirective`, then bind `[(activeIndex)]`. `(dsSlideChange)` emits typed slide-change detail.',
    ],
    donts: [
      'Do not autoplay slides; this primitive is manual by default.',
      'Do not combine `DsCarouselDirective` with `CUSTOM_ELEMENTS_SCHEMA` just to type `ds-carousel`.',
      'Do not hijack arrow keys when focus is inside a slotted `input`, `textarea`, `select`, or contenteditable field.',
    ],
    a11y: [
      'The host exposes `role="region"` with `aria-roledescription="carousel"` and a name from `label`, defaulting to `Carousel`.',
      'Slides receive `role="group"`, `aria-roledescription="slide"`, and an `n of total` label unless the author already provided those attributes.',
      'A polite live region announces `Slide n of total` after the active slide changes. Arrow keys, Home, and End move slides when focus is inside the carousel.',
    ],
  },
  'ds-card': {
    dos: [
      'Use `header`, default, `footer`, and `media` slots for structured content.',
      'Set `interactive` only when the card contains a real action.',
    ],
    donts: [
      'Do not make the whole card a click target without an inner control.',
    ],
    a11y: [
      'Interactive cards expose hover and focus-within styles; keyboard users still need a focusable action inside.',
    ],
  },
  'ds-checkbox': {
    dos: [
      'Slot the visible label as text content.',
      'In Angular, import `DsCheckboxDirective` and bind `[formField]` for Signal Forms.',
      'Use `indeterminate` for mixed state; a user toggle clears it.',
    ],
    donts: [
      'Do not combine `DsCheckboxDirective` with `ControlValueAccessor`.',
      'Do not declare a `value` input on the Angular checkbox directive; it implements `FormCheckboxControl`.',
    ],
    a11y: [
      'The host uses a native checkbox in Shadow DOM.',
      '`ds-change` reports `checked` and `indeterminate`.',
    ],
  },
  'ds-counter': {
    dos: [
      'Provide `label` or a label slot.',
      'Set `min`, `max`, and `step` for the allowed range.',
      'In Angular, bind `[formField]` to a `number | null` model.',
    ],
    donts: [
      'Do not put `min` / `max` attributes on a `[formField]` host; Signal Forms rejects those attributes.',
      'Do not combine `DsCounterDirective` with `ControlValueAccessor`.',
    ],
    a11y: [
      'The control is a spinbutton with decrement and increment buttons.',
      'ArrowUp, ArrowDown, Home, and End change the value. There is no typed text field.',
    ],
  },
  'ds-drawer': {
    dos: [
      'Call `showModal()` to open and `close()` to dismiss.',
      'Set `placement` to `end`, `start`, or `bottom`. The default is `end`.',
      'Slot `header` and `footer` content, and keep a visible title.',
      'Let the host app choose `<ds-drawer>` or `<ds-modal>` at its own breakpoint with CSS or `matchMedia`. The primitive does not switch automatically.',
      'Listen for `ds-dismiss-attempt` when `dismissible` is `false` and the page should react to a blocked Escape or backdrop click.',
      'In Angular, import `DsDrawerDirective`, then bind `[(open)]`. `(dsDismissAttempt)` reports blocked dismissal.',
    ],
    donts: [
      'Do not open the drawer during SSR; `showModal()` is a browser API.',
      'Do not expect `<ds-drawer>` to swap itself for `<ds-modal>` at a viewport width.',
      'Do not add drag-to-dismiss in v1; close with Escape, the backdrop, the close button, or `close()`.',
    ],
    a11y: [
      'The host uses the native `<dialog>` element and `showModal()`.',
      '`ds-close` includes the dialog `returnValue`. Escape closes the drawer when `dismissible` is true.',
      'When `dismissible` is `false`, Escape and backdrop clicks keep the drawer open and fire `ds-dismiss-attempt`.',
      'Focus is trapped inside the open drawer and returns to the opener on close.',
    ],
  },
  'ds-data-table': {
    dos: [
      'Pass `columns` and `rows` as JavaScript properties. Do not serialize them as JSON attributes.',
      'Give the table a `caption` or `label`, and keep sort controls as buttons inside `th` cells.',
      'Compose pagination with `<ds-pagination>` instead of embedding page controls in the table.',
      'Set `manual-sorting` when the host already sorted `rows` on the server, then listen for `ds-sort-change`.',
      'Set `globalFilter` or `columnFilters` to filter rows, and `columnVisibility` or `column.hidden` to hide columns.',
      'Return a string, DOM `Node`, or Lit `TemplateResult` from `renderCell`. Keep `format` for text-only fallbacks.',
      'In Angular, import `DsDataTableDirective`, then bind `[columns]`, `[rows]`, `[globalFilter]`, `[columnFilters]`, `[columnVisibility]`, `[(sorting)]`, and `[(selectedRowIds)]`. `(dsSortChange)`, `(dsSelectionChange)`, `(dsFilterChange)`, and `(dsColumnVisibilityChange)` emit typed detail.',
      'Call `setGlobalFilter`, `setColumnFilter`, `setColumnVisibility`, or `toggleColumnVisibility` from toolbar controls.',
    ],
    donts: [
      'Do not put HTML in cell formatters or `renderCell` string returns; those values render as escaped text.',
      'Do not assign `innerHTML` or use `unsafeHTML` for custom cells.',
      'Do not register `@acme-ds/ui/data-table` as a side effect of importing the class entry.',
      'Do not combine `DsDataTableDirective` with `CUSTOM_ELEMENTS_SCHEMA` just to type `ds-data-table`.',
    ],
    a11y: [
      'The overflow wrapper is a named `role="region"` with `tabindex="0"` so keyboard users can scroll horizontally.',
      'Sortable headers expose `aria-sort` and a native button. Multi-select uses checkboxes, including an indeterminate select-all control.',
      '`loading` sets `aria-busy="true"` and announces the loading slot or default status text.',
    ],
  },
  'ds-date-picker': {
    dos: [
      'Keep ISO `YYYY-MM-DD` values for `value`, events, and form submission. The typed field displays and parses the active `locale` pattern, with ISO as a fallback.',
      'Provide a `label`.',
      'Set `clearable` when users should reset a committed date or range without editing the field.',
      'Set `caption-layout="dropdown"` to jump by month and year. Forwarded calendar limits still apply.',
      'Set `months`, `min-days` / `max-days`, and blackout dates on the picker; the inner `<ds-calendar>` owns the grid.',
      'Customize a few cells with `day-YYYY-MM-DD` slots, or many cells with `renderDay`.',
      'In Angular, bind `[formField]` to a string model.',
      'In Angular, project `slot="day-YYYY-MM-DD"` or `ng-template[dsCalendarDay]` for custom day cells.',
    ],
    donts: [
      'Do not put `min` / `max` attributes on a `[formField]` host.',
      'Do not combine `DsDatePickerDirective` with `ControlValueAccessor`.',
      'Do not expect a blackout date to be selectable as the start or end of a range.',
    ],
    a11y: [
      'Users can type a locale or ISO date, clear the field when `clearable` is set, or open the calendar.',
      '`ds-open`, `ds-close`, and `ds-change` report calendar state.',
      'Arrow keys, Home, End, PageUp, and PageDown move the composed calendar grid. Escape closes the popover and restores focus.',
    ],
  },
  'ds-calendar': {
    dos: [
      'Use ISO `YYYY-MM-DD` values. Range mode uses `start-value` and `end-value`.',
      'Treat `min-days` and `max-days` as inclusive civil-day counts: a same-day range is 1 day.',
      'Pass blackout dates through `disabledDates`, `disabledDaysOfWeek`, or `isDateDisabled`. Ranges may span those dates; they cannot be chosen as endpoints.',
      'Customize a few cells with `day-YYYY-MM-DD` slots, or many cells with `renderDay`.',
      'Set `caption-layout="dropdown"` for localized month and year selectors bounded by `min` / `max`.',
      'In Angular, import `DsCalendarDirective` and optionally `DsCalendarDayDirective` for `ng-template[dsCalendarDay]`.',
    ],
    donts: [
      'Do not put JSON arrays on HTML attributes for disabled dates or weekday filters.',
      'Do not expect a blackout date to be selectable as the start or end of a range.',
    ],
    a11y: [
      'Each month is a `role="grid"` with a caption. Day buttons expose a full-date `aria-label`.',
      'Arrow keys, Home, End, PageUp, and PageDown move the roving tabindex. Enter or Space selects.',
      'Dropdown captions use native month and year `<select>` controls with accessible names.',
    ],
  },
  'ds-link': {
    dos: [
      'Set `href` for navigation.',
      'Keep a visible text label in the default slot.',
    ],
    donts: [
      'Do not expect Space to activate the link; Space keeps native page scrolling.',
      'Do not fire `ds-press` while `disabled` is set.',
    ],
    a11y: [
      'The control uses a native `<a>` in Shadow DOM.',
    ],
  },
  'ds-list': {
    dos: [
      'Slot `<ds-list-item>` rows.',
      'Use `interactive` or `href` when a row is actionable.',
      'Register both tags with `@acme-ds/ui/list/define`.',
    ],
    donts: [
      'Do not invent a separate `./list-item` import path.',
      'Do not make static rows look clickable without `interactive` or `href`.',
    ],
    a11y: [
      'Interactive and linked rows can be activated from the keyboard.',
      '`ds-item-select` fires for selectable rows.',
    ],
  },
  'ds-modal': {
    dos: [
      'Call `showModal()` to open and `close()` to dismiss.',
      'Slot `header` and `footer` content, and keep a visible title.',
      'Listen for `ds-dismiss-attempt` when `dismissible` is `false` and the page should react to a blocked Escape or backdrop click.',
      'In Angular, import `DsModalDirective`, then bind `[(open)]`. `(dsDismissAttempt)` reports blocked dismissal.',
    ],
    donts: [
      'Do not open the dialog during SSR; `showModal()` is a browser API.',
    ],
    a11y: [
      'The host uses the native `<dialog>` element and `showModal()`.',
      '`ds-close` includes the dialog `returnValue`. Escape closes the dialog.',
      'When `dismissible` is `false`, Escape and backdrop clicks keep the dialog open and fire `ds-dismiss-attempt`.',
    ],
  },
  'ds-pagination': {
    dos: [
      'Set `page` and either `total-pages` or `total-items` with `page-size`.',
      'Listen for composed `ds-page-change` and keep `page` in sync when the host owns the data.',
      'Slot `summary` text and compose `page-size` with `<ds-select>` instead of duplicating select logic.',
    ],
    donts: [
      'Do not expect `ds-page-change` while `disabled` is set or when the current page is re-selected.',
      'Do not turn ellipsis markers into buttons; they are decorative and `aria-hidden`.',
    ],
    a11y: [
      'The host renders a `<nav>` landmark named by `label`, defaulting to `Pagination`.',
      'The active page button uses `aria-current="page"`. Previous, Next, First, and Last disable at the boundaries.',
    ],
  },
  'ds-progress': {
    dos: [
      'Provide the `label` slot or `label` property.',
      'Use `indeterminate` when progress cannot be measured.',
    ],
    donts: [
      'Do not render an unlabeled progress indicator.',
    ],
    a11y: [
      'Unlabeled progress bars fail `axe-core`. Always name the indicator.',
    ],
  },
  'ds-radio-group': {
    dos: [
      'Slot `<ds-radio>` options and a group label.',
      'Keep selection on the group `value`.',
      'In Angular, import `DsRadioGroupDirective` and `DsRadioDirective`, then bind `[formField]` on the group.',
    ],
    donts: [
      'Do not invent a separate `./radio` import path.',
      'Do not treat `<ds-radio>` as its own form control.',
      'Do not combine the group directive with `ControlValueAccessor`.',
    ],
    a11y: [
      'Arrow keys move selection among enabled radios.',
      '`ds-change` reports the selected `value`.',
    ],
  },
  'ds-select': {
    dos: [
      'Slot `<ds-option>` children and a label.',
      'Wrap related options in `<ds-option-group>` with a `label` attribute or `label` slot.',
      'Use `multiple` with the JS-only `values` array when more than one option can be chosen.',
      'In Angular, import `DsSelectDirective` for single-select `[formField]` (`string`) and `DsMultiSelectDirective` for `<ds-select multiple>` (`string[]`).',
    ],
    donts: [
      'Do not invent a separate `./option` import path.',
      'Do not put selected multi-select values in a JSON attribute.',
      'Do not combine `DsSelectDirective` or `DsMultiSelectDirective` with `ControlValueAccessor`.',
    ],
    a11y: [
      'The control is a select-only combobox with a listbox of options.',
      'Option groups use `role="group"` and `aria-labelledby` for the group heading.',
      'Multi-select listboxes set `aria-multiselectable="true"` and stay open while options toggle.',
      '`ds-open`, `ds-close`, and `ds-change` report popup and value state.',
    ],
  },
  'ds-sidebar': {
    dos: [
      'Slot header, navigation items, and footer actions as HTML rather than a JSON items array.',
      'Use `mode="rail"` for a persistent collapsible landmark and `mode="drawer"` for a modal overlay.',
      'Let the host app switch `mode` at its own breakpoint; the primitive does not auto-switch with `matchMedia`.',
      'Call `show()` / `close()` or bind `open` for drawer state, and listen for `ds-open-change` and `ds-request-close`.',
      'In Angular, import `DsSidebarDirective`, then bind `[(open)]` and `[(collapsed)]`. Cancel closing with `(dsRequestClose)="$event.preventDefault()"`.',
    ],
    donts: [
      'Do not hide breakpoint policy inside the sidebar; keep responsive switching in the consumer.',
      'Do not combine `DsSidebarDirective` with `CUSTOM_ELEMENTS_SCHEMA` just to type `ds-sidebar`.',
    ],
    a11y: [
      'Rail and drawer modes expose a `<nav>` landmark named by `label`, defaulting to `Sidebar navigation`.',
      'The collapse toggle uses `aria-expanded`. Drawer mode uses a native modal `<dialog>`, Escape dismissal, and focus return.',
      'When `collapsed` is set, slotted labels clip inside the narrow rail; hosts that want an icon-only rail should swap compact slotted content.',
    ],
  },
  'ds-spinner': {
    dos: [
      'Keep the default `Loading` label or set a more specific `label`.',
      'Use `size="xs"` and `tone="current"` inside buttons or inline text.',
      'Use `<ds-progress>` when the wait has a measurable value.',
    ],
    donts: [
      'Do not use `role="progressbar"` for an indeterminate loading cue.',
      'Do not rely on the spinning animation alone; the status label is required.',
    ],
    a11y: [
      'The inner indicator uses `role="status"` and announces the `label`.',
      'Reduced motion replaces the continuous spin with a static ring.',
    ],
  },
  'ds-switch': {
    dos: [
      'Slot the visible label.',
      'Use `label-position="start"` when the label should precede the control.',
      'In Angular, import `DsSwitchDirective` and bind `[formField]`.',
    ],
    donts: [
      'Do not combine `DsSwitchDirective` with `ControlValueAccessor`.',
      'Do not declare a `value` input on the Angular switch directive; it implements `FormCheckboxControl`.',
    ],
    a11y: [
      'The host uses a native switch-style checkbox in Shadow DOM.',
      '`ds-change` reports `checked`.',
    ],
  },
  'ds-tabs': {
    dos: [
      'Give the tab list a `label`.',
      'Pair each `<ds-tab>` with a `<ds-tab-panel>` that shares the same `name`.',
      'Set `hidden-until-found` on the tabs or panel so Find-in-Page can activate a matching tab.',
      'Register tabs with `@acme-ds/ui/tabs/define`.',
      'In Angular, import `DsTabsDirective`, then bind `[(activeTab)]`. `(dsTabChange)` emits typed tab-change detail.',
    ],
    donts: [
      'Do not invent separate `./tab` or `./tab-panel` import paths.',
    ],
    a11y: [
      'Arrow keys move among tabs. Manual activation waits for Enter or Space.',
      '`ds-tab-change` reports `name` and `previousName`.',
      'Horizontal overflow shows previous and next buttons and scrolls the focused tab into view.',
    ],
  },
  'ds-text-input': {
    dos: [
      'Provide `label` and optional `help` slot text.',
      'In Angular, import `DsTextInputDirective` and bind `[formField]` to a string model.',
    ],
    donts: [
      'Do not combine `DsTextInputDirective` with `ControlValueAccessor`.',
      'Do not declare a `checked` input on the Angular text-input directive; it implements `FormValueControl<string>`.',
    ],
    a11y: [
      'The host uses a native `<input>` in Shadow DOM.',
      '`ds-input` fires as the value changes; `ds-change` fires on commit.',
    ],
  },
  'ds-textarea': {
    dos: [
      'Provide `label` and optional `help` slot text.',
      'Set `rows` and `resize` to match the expected writing length.',
      'In Angular, import `DsTextareaDirective` and bind `[formField]` to a string model.',
    ],
    donts: [
      'Do not combine `DsTextareaDirective` with `ControlValueAccessor`.',
      'Do not declare a `checked` input on the Angular textarea directive; it implements `FormValueControl<string>`.',
    ],
    a11y: [
      'The host uses a native `<textarea>` in Shadow DOM.',
      '`ds-input` fires as the value changes; `ds-change` fires on commit.',
    ],
  },
  'ds-tooltip': {
    dos: [
      'Wrap a single focusable trigger in the default slot.',
      'Provide concise `content` text.',
      'Use `mode="label"` when the trigger has no accessible name of its own.',
      'In Angular, import `DsTooltipDirective`, then bind `[(open)]`. `(dsShow)` and `(dsHide)` report visibility.',
    ],
    donts: [
      'Do not put essential instructions only in the tooltip.',
      'Do not wrap multiple tab stops in one tooltip.',
    ],
    a11y: [
      'Hover or focus opens the tooltip. The tooltip content is not interactive.',
      'Default `mode="description"` wires `aria-describedby`. `mode="label"` wires `aria-labelledby`.',
    ],
  },
};

export function getComponentUsage(tagName: string): ComponentUsage {
  const usage = COMPONENT_USAGE[tagName];
  if (!usage) {
    throw new Error(`No usage notes found for <${tagName}>.`);
  }
  return usage;
}
