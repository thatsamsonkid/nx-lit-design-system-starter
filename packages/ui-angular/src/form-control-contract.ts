import type {
  FormCheckboxControl,
  FormValueControl,
} from '@angular/forms/signals';

export type { FormCheckboxControl, FormValueControl };

/**
 * Angular 22 Signal Forms contract for `@acme-ds/ui-angular` directives:
 *
 * - Value controls (`ds-text-input`, `ds-radio-group`, `ds-select`,
 *   `ds-counter`, `ds-date-picker`) implement `FormValueControl<T>` and
 *   **must not** declare `checked`.
 * - Checkbox controls (`ds-checkbox`, `ds-switch`) implement
 *   `FormCheckboxControl` and **must not** declare `value`.
 * - Never implement both `ControlValueAccessor` and
 *   `FormValueControl` / `FormCheckboxControl` on the same directive.
 * - Keep host bindings in sync with `model()` values. Do not register
 *   `effect()` calls for form state; Signal Forms owns that state.
 *
 * `FormValueControl` already types `checked?: undefined`.
 * `FormCheckboxControl` already types `value?: undefined`. Implementing the
 * matching interface is the compile-time enforcement used by follow-up
 * directive PRs.
 */
export type DsFormValueControl<TValue> = FormValueControl<TValue>;
export type DsFormCheckboxControl = FormCheckboxControl;
