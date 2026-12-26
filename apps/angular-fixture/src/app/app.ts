import { JsonPipe } from '@angular/common';
import { Component, signal } from '@angular/core';
import {
  FormControl,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
} from '@angular/forms';
import {
  disabled,
  form,
  FormField,
  max,
  maxLength,
  min,
  minLength,
  pattern,
  readonly,
  required,
} from '@angular/forms/signals';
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
  DsTabDirective,
  DsTabPanelDirective,
  DsAccordionDirective,
  DsAccordionItemDirective,
  DsTooltipDirective,
} from '@acme-ds/ui-angular';
import type {
  DsCalendarChangeEventDetail,
  DsCalendarDayContext,
  DsCalendarMonthChangeEventDetail,
} from '@acme-ds/ui/calendar';
import type { DsCarouselSlideChangeEventDetail } from '@acme-ds/ui/carousel';
import type {
  DsDataTableCellContext,
  DsDataTableColumn,
  DsDataTableColumnVisibilityState,
  DsDataTableFilterChangeDetail,
  DsDataTableSelectionChangeDetail,
  DsDataTableSortChangeDetail,
  DsDataTableSortingState,
} from '@acme-ds/ui/data-table';
import type { DsPageChangeDetail } from '@acme-ds/ui/pagination';
import type {
  DsSidebarCloseRequestEventDetail,
  DsSidebarCollapseChangeEventDetail,
  DsSidebarOpenChangeEventDetail,
} from '@acme-ds/ui/sidebar';
import type {
  DsModalCloseEventDetail,
  DsModalClosedEventDetail,
  DsModalDismissAttemptEventDetail,
} from '@acme-ds/ui/modal';
import type {
  DsDrawerCloseEventDetail,
  DsDrawerClosedEventDetail,
  DsDrawerDismissAttemptEventDetail,
} from '@acme-ds/ui/drawer';
import type { DsTabChangeEventDetail } from '@acme-ds/ui/tabs';
import type { DsAccordionToggleEventDetail } from '@acme-ds/ui/accordion';
import { CalendarDayProbe } from './calendar-day-probe';

interface FixtureModel {
  name: string;
  notes: string;
  subscribe: boolean;
  notifications: boolean;
  plan: string;
  country: string;
  quantity: number | null;
  startDate: string;
  dateRange: string;
}

interface ChoiceOption {
  value: string;
  label: string;
}

interface FixturePerson {
  personKey: string;
  name: string;
  role: string;
  hours: number;
}

interface ValidationModel {
  name: string;
  subscribe: boolean;
  notifications: boolean;
  plan: string;
  country: string;
  quantity: number | null;
  startDate: string;
}

const emptyValidationModel = (): ValidationModel => ({
  name: '',
  subscribe: false,
  notifications: false,
  plan: '',
  country: '',
  quantity: 0,
  startDate: '',
});

const emptyFixtureModel = (): FixtureModel => ({
  name: '',
  notes: '',
  subscribe: false,
  notifications: false,
  plan: '',
  country: '',
  quantity: 0,
  startDate: '',
  dateRange: '',
});

@Component({
  selector: 'app-root',
  imports: [
    FormField,
    FormsModule,
    ReactiveFormsModule,
    JsonPipe,
    DsTextInputDirective,
    DsTextareaDirective,
    DsCheckboxDirective,
    DsSwitchDirective,
    DsRadioGroupDirective,
    DsRadioDirective,
    DsSelectDirective,
    DsMultiSelectDirective,
    DsOptionDirective,
    DsOptionGroupDirective,
    DsCounterDirective,
    DsDatePickerDirective,
    DsCalendarDirective,
    DsCalendarDayDirective,
    DsPaginationDirective,
    DsSidebarDirective,
    DsCarouselDirective,
    DsDataTableDirective,
    DsModalDirective,
    DsDrawerDirective,
    DsTabsDirective,
    DsTabDirective,
    DsTabPanelDirective,
    DsAccordionDirective,
    DsAccordionItemDirective,
    DsTooltipDirective,
    CalendarDayProbe,
  ],
  template: `
    <main>
      <h1>Angular 22 fixture</h1>
      <p>
        Standalone <code>ds-*</code> directives bind form controls without
        <code>CUSTOM_ELEMENTS_SCHEMA</code>.
      </p>

      <section data-testid="signal-section">
        <h2>Signal Forms</h2>
        <form novalidate>
          <ds-text-input
            data-testid="signal-name"
            label="Name"
            [formField]="signalForm.name"
          ></ds-text-input>
          <ds-textarea
            data-testid="signal-notes"
            label="Notes"
            [formField]="signalForm.notes"
          ></ds-textarea>
          <ds-checkbox
            data-testid="signal-subscribe"
            [formField]="signalForm.subscribe"
          >
            Subscribe
          </ds-checkbox>
          <ds-switch
            data-testid="signal-notifications"
            [formField]="signalForm.notifications"
          >
            Notifications
          </ds-switch>
          <ds-radio-group
            data-testid="signal-plan"
            orientation="horizontal"
            [formField]="signalForm.plan"
          >
            <span slot="label">Plan</span>
            @for (option of planOptions; track option.value) {
              <ds-radio [value]="option.value">{{ option.label }}</ds-radio>
            }
          </ds-radio-group>
          <ds-select
            data-testid="signal-country"
            placeholder="Choose a country"
            [formField]="signalForm.country"
            (ds-open)="onSelectOpen()"
            (ds-close)="onSelectClose()"
            (ds-change)="onSelectChange($event)"
          >
            <span slot="label">Country</span>
            @for (option of countryOptions; track option.value) {
              <ds-option [value]="option.value">{{ option.label }}</ds-option>
            }
          </ds-select>
          <ds-counter
            data-testid="signal-quantity"
            label="Quantity"
            step="1"
            [formField]="signalForm.quantity"
          ></ds-counter>
          <ds-date-picker
            data-testid="signal-start-date"
            label="Start date"
            locale="en-US"
            [formField]="signalForm.startDate"
            (ds-open)="onDateOpen()"
            (ds-close)="onDateClose()"
            (ds-change)="onDateChange($event)"
          ></ds-date-picker>
          <ds-date-picker
            data-testid="signal-date-range"
            mode="range"
            label="Trip"
            locale="en-US"
            [formField]="signalForm.dateRange"
          ></ds-date-picker>
        </form>
        <p data-testid="signal-value">{{ signalModel() | json }}</p>
        <p data-testid="signal-name-state">
          dirty={{ signalForm.name().dirty() }} touched={{
            signalForm.name().touched()
          }}
          disabled={{ signalForm.name().disabled() }}
        </p>
        <p data-testid="signal-select-events">
          open={{ selectOpenCount() }} close={{ selectCloseCount() }} change={{
            selectChangeCount()
          }}
        </p>
        <p data-testid="signal-date-events">
          open={{ dateOpenCount() }} close={{ dateCloseCount() }} change={{
            dateChangeCount()
          }}
        </p>
        <button type="button" data-testid="signal-reset" (click)="resetSignal()">
          Reset Signal Forms
        </button>
        <button
          type="button"
          data-testid="signal-disable"
          (click)="toggleSignalDisabled()"
        >
          Toggle Signal disabled
        </button>
      </section>

      <section data-testid="reactive-section">
        <h2>Reactive Forms</h2>
        <form [formGroup]="reactiveForm" novalidate>
          <ds-text-input
            data-testid="reactive-name"
            label="Name"
            required
            invalid
            minlength="2"
            maxlength="12"
            pattern="[A-Za-z]+"
            error-message="Reactive name error"
            formControlName="name"
          ></ds-text-input>
          <ds-textarea
            data-testid="reactive-notes"
            label="Notes"
            formControlName="notes"
          ></ds-textarea>
          <ds-checkbox
            data-testid="reactive-subscribe"
            required
            invalid
            formControlName="subscribe"
          >
            Subscribe
          </ds-checkbox>
          <ds-switch
            data-testid="reactive-notifications"
            formControlName="notifications"
          >
            Notifications
          </ds-switch>
          <ds-radio-group
            data-testid="reactive-plan"
            orientation="horizontal"
            formControlName="plan"
          >
            <span slot="label">Plan</span>
            @for (option of planOptions; track option.value) {
              <ds-radio [value]="option.value">{{ option.label }}</ds-radio>
            }
          </ds-radio-group>
          <ds-select
            data-testid="reactive-country"
            placeholder="Choose a country"
            formControlName="country"
          >
            <span slot="label">Country</span>
            @for (option of countryOptions; track option.value) {
              <ds-option [value]="option.value">{{ option.label }}</ds-option>
            }
          </ds-select>
          <ds-counter
            data-testid="reactive-quantity"
            label="Quantity"
            min="0"
            max="10"
            step="1"
            formControlName="quantity"
          ></ds-counter>
          <ds-date-picker
            data-testid="reactive-start-date"
            label="Start date"
            locale="en-US"
            formControlName="startDate"
          ></ds-date-picker>
          <ds-date-picker
            data-testid="reactive-date-range"
            mode="range"
            label="Trip"
            locale="en-US"
            formControlName="dateRange"
          ></ds-date-picker>
        </form>
        <p data-testid="reactive-value">{{ reactiveForm.getRawValue() | json }}</p>
        <p data-testid="reactive-name-state">
          dirty={{ reactiveForm.controls.name.dirty }} touched={{
            reactiveForm.controls.name.touched
          }}
          disabled={{ reactiveForm.controls.name.disabled }}
        </p>
        <button
          type="button"
          data-testid="reactive-reset"
          (click)="reactiveForm.reset(emptyModel)"
        >
          Reset Reactive Forms
        </button>
        <button
          type="button"
          data-testid="reactive-disable"
          (click)="toggleReactiveDisabled()"
        >
          Toggle Reactive disabled
        </button>
      </section>

      <section data-testid="template-section">
        <h2>Template-Driven Forms</h2>
        <form #templateForm="ngForm" novalidate>
          <ds-text-input
            data-testid="template-name"
            label="Name"
            name="name"
            required
            minlength="2"
            maxlength="12"
            error-message="Template name error"
            [(ngModel)]="templateModel.name"
            [disabled]="templateDisabled()"
          ></ds-text-input>
          <ds-textarea
            data-testid="template-notes"
            label="Notes"
            name="notes"
            [(ngModel)]="templateModel.notes"
            [disabled]="templateDisabled()"
          ></ds-textarea>
          <ds-checkbox
            data-testid="template-subscribe"
            name="subscribe"
            [(ngModel)]="templateModel.subscribe"
            [disabled]="templateDisabled()"
          >
            Subscribe
          </ds-checkbox>
          <ds-switch
            data-testid="template-notifications"
            name="notifications"
            [(ngModel)]="templateModel.notifications"
            [disabled]="templateDisabled()"
          >
            Notifications
          </ds-switch>
          <ds-radio-group
            data-testid="template-plan"
            orientation="horizontal"
            name="plan"
            [(ngModel)]="templateModel.plan"
            [disabled]="templateDisabled()"
          >
            <span slot="label">Plan</span>
            @for (option of planOptions; track option.value) {
              <ds-radio [value]="option.value">{{ option.label }}</ds-radio>
            }
          </ds-radio-group>
          <ds-select
            data-testid="template-country"
            placeholder="Choose a country"
            name="country"
            [(ngModel)]="templateModel.country"
            [disabled]="templateDisabled()"
          >
            <span slot="label">Country</span>
            @for (option of countryOptions; track option.value) {
              <ds-option [value]="option.value">{{ option.label }}</ds-option>
            }
          </ds-select>
          <ds-counter
            data-testid="template-quantity"
            label="Quantity"
            min="0"
            max="10"
            step="1"
            name="quantity"
            [(ngModel)]="templateModel.quantity"
            [disabled]="templateDisabled()"
          ></ds-counter>
          <ds-date-picker
            data-testid="template-start-date"
            label="Start date"
            locale="en-US"
            name="startDate"
            [(ngModel)]="templateModel.startDate"
            [disabled]="templateDisabled()"
          ></ds-date-picker>
          <ds-date-picker
            data-testid="template-date-range"
            mode="range"
            label="Trip"
            locale="en-US"
            name="dateRange"
            [(ngModel)]="templateModel.dateRange"
            [disabled]="templateDisabled()"
          ></ds-date-picker>
        </form>
        <p data-testid="template-value">{{ templateModel | json }}</p>
        <button
          type="button"
          data-testid="template-reset"
          (click)="resetTemplate(templateForm)"
        >
          Reset Template-Driven Forms
        </button>
        <button
          type="button"
          data-testid="template-disable"
          (click)="templateDisabled.set(!templateDisabled())"
        >
          Toggle Template disabled
        </button>
        @if (templateDisabled()) {
          <p data-testid="template-disabled-note">Template controls disabled</p>
        }
      </section>

      <section data-testid="indeterminate-section">
        <h2>Checkbox indeterminate</h2>
        <form
          data-testid="indeterminate-form"
          novalidate
          (reset)="onIndeterminateFormReset()"
        >
          <ds-checkbox
            data-testid="indeterminate-checkbox"
            name="mixed"
            [(ngModel)]="indeterminateChecked"
            [indeterminate]="checkboxIndeterminate()"
          >
            Mixed
          </ds-checkbox>
          <button
            type="button"
            data-testid="indeterminate-set"
            (click)="checkboxIndeterminate.set(true)"
          >
            Set indeterminate
          </button>
          <button
            type="button"
            data-testid="indeterminate-clear"
            (click)="checkboxIndeterminate.set(false)"
          >
            Clear indeterminate
          </button>
          <button type="reset" data-testid="indeterminate-reset">
            Reset mixed checkbox
          </button>
        </form>
        <p data-testid="indeterminate-state">
          checked={{ indeterminateChecked }} indeterminate={{
            checkboxIndeterminate()
          }}
        </p>
        <ds-checkbox
          data-testid="two-way-indeterminate-checkbox"
          [(indeterminate)]="twoWayIndeterminate"
        >
          Two-way mixed
        </ds-checkbox>
        <p data-testid="two-way-indeterminate-state">
          indeterminate={{ twoWayIndeterminate() }}
        </p>
        <button
          type="button"
          data-testid="two-way-indeterminate-set"
          (click)="twoWayIndeterminate.set(true)"
        >
          Set two-way indeterminate
        </button>
        <button
          type="button"
          data-testid="two-way-indeterminate-clear"
          (click)="twoWayIndeterminate.set(false)"
        >
          Clear two-way indeterminate
        </button>
      </section>

      <section data-testid="validation-section">
        <h2>Signal Forms validation</h2>
        <form novalidate>
          <ds-text-input
            data-testid="validation-name"
            label="Validated name"
            [formField]="validationForm.name"
          ></ds-text-input>
          <ds-textarea
            data-testid="validation-notes"
            label="Validated notes"
            [formField]="textareaValidationForm.notes"
          ></ds-textarea>
          <ds-checkbox
            data-testid="validation-subscribe"
            [formField]="validationForm.subscribe"
          >
            Required subscribe
          </ds-checkbox>
          <ds-switch
            data-testid="validation-notifications"
            [formField]="validationForm.notifications"
          >
            Required notifications
          </ds-switch>
          <ds-radio-group
            data-testid="validation-plan"
            [formField]="validationForm.plan"
          >
            <span slot="label">Required plan</span>
            @for (option of planOptions; track option.value) {
              <ds-radio [value]="option.value">{{ option.label }}</ds-radio>
            }
          </ds-radio-group>
          <ds-select
            data-testid="validation-country"
            placeholder="Choose a country"
            [formField]="validationForm.country"
          >
            <span slot="label">Required country</span>
            @for (option of countryOptions; track option.value) {
              <ds-option [value]="option.value">{{ option.label }}</ds-option>
            }
          </ds-select>
          <ds-counter
            data-testid="validation-quantity"
            label="Validated quantity"
            step="1"
            [formField]="validationForm.quantity"
          ></ds-counter>
          <ds-date-picker
            data-testid="validation-start-date"
            label="Validated start date"
            locale="en-US"
            [formField]="validationForm.startDate"
          ></ds-date-picker>
        </form>
        <p data-testid="validation-name-state">
          invalid={{ validationForm.name().invalid() }} required={{
            validationForm.name().required()
          }}
          minLength={{ validationForm.name().minLength?.() }} maxLength={{
            validationForm.name().maxLength?.()
          }}
        </p>
        <button
          type="button"
          data-testid="validation-readonly"
          (click)="validationReadonly.set(!validationReadonly())"
        >
          Toggle validation readonly
        </button>
        <button
          type="button"
          data-testid="validation-fill-name"
          (click)="validationModel.update((model) => ({ ...model, name: 'Ada' }))"
        >
          Fill valid name
        </button>
      </section>

      <section data-testid="attribute-section">
        <h2>Native attributes and async options</h2>
        <ds-switch data-testid="label-start-switch" label-position="start">
          Start label
        </ds-switch>
        <ds-radio-group data-testid="static-radio-group" orientation="horizontal">
          <ds-radio data-testid="static-radio-a" value="a">Static A</ds-radio>
          <ds-radio data-testid="bound-radio-b" [value]="'b'">Bound B</ds-radio>
        </ds-radio-group>
        <ds-select
          data-testid="async-country"
          placeholder="Choose a country"
          [formField]="asyncCountryForm.country"
        >
          <span slot="label">Async country</span>
          @for (option of asyncCountryOptions(); track option.value) {
            <ds-option [value]="option.value">{{ option.label }}</ds-option>
          }
          <ds-option data-testid="static-option" value="static">Static</ds-option>
        </ds-select>
        <p data-testid="async-country-value">{{ asyncCountryModel() | json }}</p>
        <button
          type="button"
          data-testid="load-async-options"
          (click)="loadAsyncCountryOptions()"
        >
          Load async options
        </button>
        <ds-counter
          data-testid="static-counter"
          label="Static quantity"
          min="2"
          max="8"
          step="2"
        ></ds-counter>
        <ds-date-picker
          data-testid="static-date-picker"
          mode="range"
          locale="en-US"
          first-day-of-week="1"
          placeholder="YYYY-MM-DD/YYYY-MM-DD"
        ></ds-date-picker>
        <ds-text-input
          data-testid="static-text-input"
          label="Static name"
          required
          readonly
          invalid
          minlength="3"
          maxlength="9"
          pattern="[A-Z]+"
          error-message="Static name error"
        ></ds-text-input>
        <ds-textarea
          data-testid="static-textarea"
          label="Static notes"
          required
          readonly
          invalid
          minlength="3"
          maxlength="9"
          error-message="Static notes error"
        ></ds-textarea>
        <ds-checkbox data-testid="static-checkbox" required invalid readonly>
          Static mixed
        </ds-checkbox>
        <ds-switch data-testid="static-switch" required invalid readonly>
          Static switch
        </ds-switch>
        <ds-radio-group data-testid="static-required-plan" required invalid readonly>
          <ds-radio value="static-plan">Static plan</ds-radio>
        </ds-radio-group>
        <ds-select data-testid="static-select" required invalid readonly>
          <ds-option value="static-select">Static select</ds-option>
        </ds-select>
        <ds-switch
          data-testid="bound-invalid-switch"
          [invalid]="boundSwitchInvalid()"
        >
          Bound invalid switch
        </ds-switch>
        <ds-checkbox
          data-testid="bound-readonly-checkbox"
          [checked]="true"
          [readonly]="boundControlsReadonly()"
        >
          Bound readonly checkbox
        </ds-checkbox>
        <ds-switch
          data-testid="bound-readonly-switch"
          [checked]="true"
          [readonly]="boundControlsReadonly()"
        >
          Bound readonly switch
        </ds-switch>
        <ds-radio-group
          data-testid="bound-readonly-plan"
          value="starter"
          [readonly]="boundControlsReadonly()"
        >
          <ds-radio value="starter">Starter</ds-radio>
          <ds-radio value="pro">Pro</ds-radio>
        </ds-radio-group>
        <ds-select
          data-testid="bound-readonly-select"
          value="apple"
          [readonly]="boundControlsReadonly()"
        >
          <ds-option value="apple">Apple</ds-option>
          <ds-option value="pear">Pear</ds-option>
        </ds-select>
        <button
          type="button"
          data-testid="bound-switch-invalid"
          (click)="boundSwitchInvalid.set(!boundSwitchInvalid())"
        >
          Toggle bound switch invalid
        </button>
        <button
          type="button"
          data-testid="bound-controls-readonly"
          (click)="boundControlsReadonly.set(!boundControlsReadonly())"
        >
          Toggle bound controls readonly
        </button>
        <ds-counter
          data-testid="static-required-counter"
          required
          readonly
          min="1"
          max="4"
        ></ds-counter>
        <ds-date-picker
          data-testid="static-required-date"
          required
          readonly
          invalid
          min="2024-01-01"
          max="2024-12-31"
        ></ds-date-picker>
      </section>

      <section data-testid="pagination-section">
        <h2>Pagination</h2>
        <ds-pagination
          data-testid="bound-pagination"
          [(page)]="paginationPage"
          [totalPages]="6"
          [showEdges]="true"
          (dsPageChange)="onPaginationPageChange($event)"
        ></ds-pagination>
        <p data-testid="bound-pagination-page">{{ paginationPage() }}</p>
        <p data-testid="bound-pagination-detail">
          page={{ paginationDetailPage() }} previous={{
            paginationDetailPrevious()
          }}
        </p>
        <button
          type="button"
          data-testid="bound-pagination-set"
          (click)="paginationPage.set(4)"
        >
          Go to page 4
        </button>
        <ds-pagination
          data-testid="disabled-pagination"
          [(page)]="disabledPaginationPage"
          [totalPages]="4"
          [disabled]="paginationDisabled()"
        ></ds-pagination>
        <button
          type="button"
          data-testid="pagination-disable"
          (click)="paginationDisabled.set(!paginationDisabled())"
        >
          Toggle pagination disabled
        </button>
        <ds-pagination
          data-testid="static-pagination"
          [page]="3"
          total-pages="8"
          sibling-count="2"
          boundary-count="2"
          show-edges
          compact
          label="Static pages"
        ></ds-pagination>
        <ds-pagination
          data-testid="static-items-pagination"
          [page]="2"
          total-items="80"
          page-size="20"
        ></ds-pagination>
      </section>

      <section data-testid="calendar-section">
        <h2>Calendar</h2>
        <ds-calendar
          data-testid="bound-calendar"
          [(value)]="calendarValue"
          [months]="2"
          locale="en-US"
          label="Bound stay dates"
          (dsChange)="onCalendarChange($event)"
          (dsMonthChange)="onCalendarMonthChange($event)"
        ></ds-calendar>
        <p data-testid="bound-calendar-value">{{ calendarValue() }}</p>
        <p data-testid="bound-calendar-events">
          change={{ calendarChangeCount() }} month={{ calendarMonth() }}
        </p>
        <ds-calendar
          data-testid="range-calendar"
          mode="range"
          [(startValue)]="calendarStart"
          [(endValue)]="calendarEnd"
          [months]="2"
          [minDays]="2"
          [maxDays]="5"
          [disabledDates]="calendarBlackoutDates"
          locale="en-US"
          label="Booking window"
        ></ds-calendar>
        <p data-testid="range-calendar-value">
          {{ calendarStart() }}/{{ calendarEnd() }}
        </p>
        <ds-calendar
          data-testid="slot-calendar"
          value="2024-03-15"
          locale="en-US"
          label="Slotted days"
        >
          <span slot="day-2024-03-15" data-testid="slot-day-content">Hold</span>
        </ds-calendar>
        <ds-calendar
          data-testid="template-calendar"
          [(value)]="templateCalendarValue"
          [months]="2"
          locale="en-US"
          label="Template days"
        >
          <ng-template dsCalendarDay let-day>
            <app-calendar-day-probe
              [date]="day.date"
              [label]="day.selected ? 'S' + day.day : '' + day.day"
            ></app-calendar-day-probe>
          </ng-template>
        </ds-calendar>
        <p data-testid="template-calendar-value">
          {{ templateCalendarValue() }}
        </p>
        @if (showProbeCalendar()) {
          <ds-calendar
            data-testid="probe-calendar"
            value="2024-03-15"
            locale="en-US"
            label="Probe days"
          >
            <ng-template dsCalendarDay let-day>
              <app-calendar-day-probe
                [date]="day.date"
                [label]="'P' + day.day"
              ></app-calendar-day-probe>
            </ng-template>
          </ds-calendar>
        }
        <button
          type="button"
          data-testid="probe-calendar-toggle"
          (click)="showProbeCalendar.set(!showProbeCalendar())"
        >
          Toggle probe calendar
        </button>
        <ds-calendar
          data-testid="render-day-calendar"
          value="2024-03-15"
          locale="en-US"
          label="Render day"
          [renderDay]="calendarRenderDay"
        ></ds-calendar>
        <ds-calendar
          data-testid="static-calendar"
          value="2024-03-15"
          months="2"
          min="2024-03-01"
          max="2024-03-31"
          locale="en-US"
          first-day-of-week="1"
          label="Static calendar"
        ></ds-calendar>
        <ds-calendar
          data-testid="dropdown-calendar"
          value="2024-03-15"
          caption-layout="dropdown"
          min="2023-01-01"
          max="2025-12-31"
          locale="de-DE"
          label="Dropdown calendar"
          (dsMonthChange)="onCalendarMonthChange($event)"
        ></ds-calendar>
        <ds-calendar
          data-testid="bound-dropdown-calendar"
          value="2024-03-15"
          [captionLayout]="calendarCaptionLayout"
          locale="en-US"
          label="Bound dropdown calendar"
        ></ds-calendar>
        <ds-date-picker
          data-testid="forwarded-date-picker"
          mode="range"
          label="Forwarded trip"
          locale="en-US"
          [formField]="forwardedDateForm.trip"
          [months]="2"
          [minDays]="2"
          [maxDays]="6"
          [disabledDates]="calendarBlackoutDates"
        >
          <span slot="day-2024-03-18" data-testid="picker-slot-day">Hold</span>
        </ds-date-picker>
        <p data-testid="forwarded-date-value">
          {{ forwardedDateModel().trip }}
        </p>
        <ds-date-picker
          data-testid="template-date-picker"
          label="Template picker"
          locale="en-US"
          [formField]="templateDateForm.stay"
        >
          <ng-template dsCalendarDay let-day>
            <span class="picker-custom-day" [attr.data-iso]="day.date">{{
              day.day
            }}</span>
          </ng-template>
        </ds-date-picker>
        <p data-testid="template-date-value">
          {{ templateDateModel().stay }}
        </p>
        <ds-date-picker
          data-testid="render-day-date-picker"
          label="Render day picker"
          locale="en-US"
          [formField]="renderDayDateForm.stay"
          [renderDay]="calendarRenderDay"
        ></ds-date-picker>
        <ds-date-picker
          data-testid="static-months-date-picker"
          mode="range"
          months="2"
          min-days="2"
          locale="en-US"
          first-day-of-week="1"
          caption-layout="dropdown"
          clearable
          clear-label="Clear trip"
          label="Static months"
        ></ds-date-picker>
        <ds-date-picker
          data-testid="clearable-date-picker"
          label="Clearable start"
          locale="en-US"
          [formField]="clearableDateForm.stay"
          [clearable]="true"
          [clearLabel]="'Reset stay'"
        ></ds-date-picker>
        <p data-testid="clearable-date-value">
          {{ clearableDateModel().stay }}
        </p>
        <ds-date-picker
          data-testid="locale-date-picker"
          label="German date"
          locale="de-DE"
          [formField]="localeDateForm.stay"
        ></ds-date-picker>
        <p data-testid="locale-date-value">{{ localeDateModel().stay }}</p>
        <ds-date-picker
          data-testid="dropdown-date-picker"
          label="Dropdown picker"
          locale="en-US"
          caption-layout="dropdown"
          [formField]="dropdownDateForm.stay"
        ></ds-date-picker>
        <p data-testid="dropdown-date-value">
          {{ dropdownDateModel().stay }}
        </p>
      </section>

      <section data-testid="sidebar-section">
        <h2>Sidebar</h2>
        <button
          type="button"
          data-testid="bound-sidebar-open"
          (click)="sidebarOpen.set(true)"
        >
          Open drawer
        </button>
        <ds-sidebar
          data-testid="bound-sidebar"
          mode="drawer"
          label="Bound drawer"
          [(open)]="sidebarOpen"
          (dsOpenChange)="onSidebarOpenChange($event)"
        >
          <strong slot="header">Acme</strong>
          <a href="#sidebar-overview">Overview</a>
        </ds-sidebar>
        <p data-testid="bound-sidebar-open-state">{{ sidebarOpen() }}</p>
        <p data-testid="bound-sidebar-open-detail">
          open={{ sidebarOpenDetailOpen() }} source={{
            sidebarOpenDetailSource()
          }}
        </p>
        <ds-sidebar
          data-testid="bound-rail"
          collapsible
          label="Bound rail"
          [(collapsed)]="sidebarCollapsed"
          (dsCollapseChange)="onSidebarCollapseChange($event)"
        >
          <strong slot="header">Acme</strong>
          <a href="#sidebar-overview">Overview</a>
        </ds-sidebar>
        <p data-testid="bound-rail-collapsed-state">
          {{ sidebarCollapsed() }}
        </p>
        <p data-testid="bound-rail-collapse-detail">
          collapsed={{ sidebarCollapseDetailCollapsed() }} source={{
            sidebarCollapseDetailSource()
          }}
        </p>
        <button
          type="button"
          data-testid="bound-rail-collapse"
          (click)="sidebarCollapsed.set(true)"
        >
          Collapse rail
        </button>
        <button
          type="button"
          data-testid="cancel-sidebar-open"
          (click)="cancelSidebarOpen.set(true)"
        >
          Open cancelable drawer
        </button>
        <ds-sidebar
          data-testid="cancel-sidebar"
          mode="drawer"
          label="Cancelable drawer"
          [(open)]="cancelSidebarOpen"
          (dsRequestClose)="onSidebarRequestClose($event)"
        >
          <strong slot="header">Acme</strong>
          <a href="#sidebar-overview">Overview</a>
        </ds-sidebar>
        <p data-testid="cancel-sidebar-open-state">{{ cancelSidebarOpen() }}</p>
        <p data-testid="cancel-sidebar-request-source">
          {{ sidebarRequestCloseSource() }}
        </p>
        <ds-sidebar
          data-testid="static-sidebar"
          mode="drawer"
          side="end"
          collapsible
          dismissible="false"
          label="Static drawer"
          close-label="Dismiss static drawer"
        >
          <strong slot="header">Acme</strong>
          <a href="#sidebar-overview">Overview</a>
        </ds-sidebar>
      </section>

      <section data-testid="carousel-section">
        <h2>Carousel</h2>
        <ds-carousel
          data-testid="bound-carousel"
          label="Bound carousel"
          [(activeIndex)]="carouselIndex"
          (dsSlideChange)="onCarouselSlideChange($event)"
        >
          <div data-testid="bound-slide-0">Slide 1</div>
          <div data-testid="bound-slide-1">Slide 2</div>
          <div data-testid="bound-slide-2">Slide 3</div>
        </ds-carousel>
        <p data-testid="bound-carousel-index">{{ carouselIndex() }}</p>
        <p data-testid="bound-carousel-detail">
          index={{ carouselDetailIndex() }} previous={{
            carouselDetailPrevious()
          }}
          source={{ carouselDetailSource() }} count={{ carouselChangeCount() }}
        </p>
        <button
          type="button"
          data-testid="bound-carousel-set"
          (click)="carouselIndex.set(2)"
        >
          Go to slide 3
        </button>
        <ds-carousel
          data-testid="static-carousel"
          show-controls="false"
          show-indicators="false"
          loop
          label="Featured"
          prev-label="Previous featured"
          next-label="Next featured"
        >
          <div data-testid="static-slide-0">Featured 1</div>
          <div data-testid="static-slide-1">Featured 2</div>
        </ds-carousel>
      </section>

      <section data-testid="data-table-section">
        <h2>Data table</h2>
        <ds-data-table
          data-testid="bound-data-table"
          selectable="multi"
          [striped]="tableStriped()"
          sticky-header
          [columns]="tableColumns()"
          [rows]="tableRows()"
          [getRowId]="getPersonRowId"
          [(sorting)]="tableSorting"
          [(selectedRowIds)]="tableSelectedRowIds"
          (dsSortChange)="onTableSortChange($event)"
          (dsSelectionChange)="onTableSelectionChange($event)"
        >
          <span slot="toolbar" data-testid="bound-table-toolbar"
            >Sort a column or select rows.</span
          >
          <span slot="caption" data-testid="bound-table-caption"
            >Bound roster</span
          >
        </ds-data-table>
        <p data-testid="bound-table-sorting">{{ tableSorting() | json }}</p>
        <p data-testid="bound-table-selection">
          {{ tableSelectedRowIds() | json }}
        </p>
        <p data-testid="bound-table-sort-detail">
          column={{ tableSortColumn() }} direction={{ tableSortDirection() }}
          count={{ tableSortCount() }}
        </p>
        <p data-testid="bound-table-selection-detail">
          ids={{ tableSelectionIds() }} source={{ tableSelectionSource() }}
          count={{ tableSelectionCount() }} last={{ tableSelectionLast() }}
        </p>
        <p data-testid="bound-table-first-row">{{ tableFirstRowName() }}</p>
        <button
          type="button"
          data-testid="bound-table-update-rows"
          (click)="replaceTableRows()"
        >
          Replace roster rows
        </button>
        <button
          type="button"
          data-testid="bound-table-sort-hours"
          (click)="sortTableByHours()"
        >
          Sort hours from Angular
        </button>
        <button
          type="button"
          data-testid="bound-table-toggle-striped"
          (click)="toggleTableStriped()"
        >
          Toggle striped rows
        </button>
        <ds-data-table
          data-testid="static-data-table"
          striped
          selectable="multi"
          empty-text="No roster rows."
          density="compact"
          sticky-header
          manual-sorting
          caption="Static empty roster"
          label="Static roster"
        ></ds-data-table>
        <ds-data-table
          data-testid="empty-data-table"
          caption="Empty slot roster"
          [columns]="tableColumns()"
          [rows]="emptyTableRows"
        >
          <span slot="empty" data-testid="empty-table-slot"
            >Nobody is listed.</span
          >
        </ds-data-table>
        <ds-data-table
          data-testid="loading-data-table"
          caption="Loading roster"
          loading
          [columns]="tableColumns()"
          [rows]="tableRows()"
        >
          <span slot="loading" data-testid="loading-table-slot"
            >Fetching roster…</span
          >
        </ds-data-table>
        <ds-data-table
          data-testid="filtered-data-table"
          caption="Filtered roster"
          [columns]="filteredTableColumns()"
          [rows]="tableRows()"
          [getRowId]="getPersonRowId"
          [globalFilter]="tableGlobalFilter()"
          [columnFilters]="tableColumnFilters()"
          [columnVisibility]="tableColumnVisibility()"
          (dsFilterChange)="onTableFilterChange($event)"
          (dsColumnVisibilityChange)="onTableColumnVisibilityChange($event)"
        ></ds-data-table>
        <p data-testid="filtered-table-filter">{{ tableGlobalFilter() }}</p>
        <p data-testid="filtered-table-visibility">
          {{ tableColumnVisibility() | json }}
        </p>
        <p data-testid="filtered-table-filter-detail">
          global={{ tableFilterGlobal() }} source={{ tableFilterSource() }}
          count={{ tableFilterCount() }}
        </p>
        <button
          type="button"
          data-testid="filtered-table-set-filter"
          (click)="filterTableToAda()"
        >
          Filter roster to Ada
        </button>
        <button
          type="button"
          data-testid="filtered-table-hide-hours"
          (click)="hideTableHours()"
        >
          Hide hours column
        </button>
        <button
          type="button"
          data-testid="filtered-table-clear"
          (click)="clearTableFilters()"
        >
          Clear roster filters
        </button>
      </section>

      <section data-testid="overlay-section">
        <h2>Modal, drawer, tabs, accordion, and tooltip</h2>
        <button
          type="button"
          data-testid="bound-modal-open"
          (click)="modalOpen.set(true)"
        >
          Open modal
        </button>
        <ds-modal
          data-testid="bound-modal"
          label="Bound modal"
          [(open)]="modalOpen"
          (dsOpen)="onModalOpen()"
          (dsRequestClose)="onModalRequestClose($event)"
          (dsClose)="onModalClose($event)"
        >
          <span slot="header">Bound modal</span>
          Save these changes?
          <button slot="footer" type="button" data-testid="bound-modal-close">
            Close
          </button>
        </ds-modal>
        <p data-testid="bound-modal-open-state">{{ modalOpen() }}</p>
        <p data-testid="bound-modal-events">
          open={{ modalOpenCount() }} request={{ modalRequestSource() }} close={{
            modalCloseReturn()
          }}
        </p>
        <button
          type="button"
          data-testid="required-modal-open"
          (click)="requiredModalOpen.set(true)"
        >
          Open required modal
        </button>
        <ds-modal
          data-testid="required-modal"
          label="Required modal"
          dismissible="false"
          [(open)]="requiredModalOpen"
          (dsDismissAttempt)="onModalDismissAttempt($event)"
        >
          <span slot="header">Required modal</span>
          Choose an action to continue.
        </ds-modal>
        <p data-testid="required-modal-open-state">{{ requiredModalOpen() }}</p>
        <p data-testid="required-modal-dismiss-source">
          {{ modalDismissSource() }}
        </p>
        <ds-modal
          data-testid="static-modal"
          size="lg"
          dismissible="false"
          dialog-role="alertdialog"
          label="Static modal"
          close-label="Dismiss static modal"
        >
          Static modal body
        </ds-modal>

        <button
          type="button"
          data-testid="bound-drawer-open"
          (click)="drawerOpen.set(true)"
        >
          Open drawer
        </button>
        <ds-drawer
          data-testid="bound-drawer"
          label="Bound drawer"
          [(open)]="drawerOpen"
          (dsOpen)="onDrawerOpen()"
          (dsRequestClose)="onDrawerRequestClose($event)"
          (dsClose)="onDrawerClose($event)"
        >
          <span slot="header">Bound drawer</span>
          Filter the current results.
        </ds-drawer>
        <p data-testid="bound-drawer-open-state">{{ drawerOpen() }}</p>
        <p data-testid="bound-drawer-events">
          open={{ drawerOpenCount() }} request={{ drawerRequestSource() }}
          close={{ drawerCloseReturn() }}
        </p>
        <button
          type="button"
          data-testid="required-drawer-open"
          (click)="requiredDrawerOpen.set(true)"
        >
          Open required drawer
        </button>
        <ds-drawer
          data-testid="required-drawer"
          label="Required drawer"
          dismissible="false"
          [(open)]="requiredDrawerOpen"
          (dsDismissAttempt)="onDrawerDismissAttempt($event)"
        >
          <span slot="header">Required drawer</span>
          Choose an action to continue.
        </ds-drawer>
        <p data-testid="required-drawer-open-state">
          {{ requiredDrawerOpen() }}
        </p>
        <p data-testid="required-drawer-dismiss-source">
          {{ drawerDismissSource() }}
        </p>
        <ds-drawer
          data-testid="static-drawer"
          placement="bottom"
          dismissible="false"
          label="Static drawer"
          close-label="Dismiss static drawer"
        >
          Static drawer body
        </ds-drawer>

        <ds-tabs
          data-testid="bound-tabs"
          label="Bound tabs"
          [(activeTab)]="tabsActive"
          (dsTabChange)="onTabsChange($event)"
        >
          <ds-tab slot="tab" name="profile">Profile</ds-tab>
          <ds-tab slot="tab" name="billing">Billing</ds-tab>
          <ds-tab-panel name="profile">Profile panel</ds-tab-panel>
          <ds-tab-panel name="billing">Billing panel</ds-tab-panel>
        </ds-tabs>
        <p data-testid="bound-tabs-active">{{ tabsActive() }}</p>
        <p data-testid="bound-tabs-detail">
          name={{ tabsDetailName() }} previous={{ tabsDetailPrevious() }}
        </p>
        <button
          type="button"
          data-testid="bound-tabs-set"
          (click)="tabsActive.set('billing')"
        >
          Show billing
        </button>
        <ds-tabs
          data-testid="static-tabs"
          active-tab="billing"
          orientation="vertical"
          activation="manual"
          hidden-until-found
          label="Static tabs"
        >
          <ds-tab slot="tab" name="profile">Profile</ds-tab>
          <ds-tab slot="tab" name="billing">Billing</ds-tab>
          <ds-tab-panel name="profile">Profile panel</ds-tab-panel>
          <ds-tab-panel name="billing">Billing panel</ds-tab-panel>
        </ds-tabs>

        <ds-accordion>
          <ds-accordion-item
            data-testid="bound-accordion-item"
            heading="Bound item"
            [(open)]="accordionOpen"
            (dsToggle)="onAccordionToggle($event)"
          >
            Bound accordion panel
          </ds-accordion-item>
        </ds-accordion>
        <p data-testid="bound-accordion-open-state">{{ accordionOpen() }}</p>
        <p data-testid="bound-accordion-detail">
          open={{ accordionDetailOpen() }}
        </p>
        <button
          type="button"
          data-testid="bound-accordion-set"
          (click)="accordionOpen.set(true)"
        >
          Expand item
        </button>
        <ds-accordion heading-level="2">
          <ds-accordion-item
            data-testid="static-accordion-item"
            heading="Static item"
            heading-level="2"
            hidden-until-found
            [open]="true"
          >
            Static accordion panel
          </ds-accordion-item>
        </ds-accordion>

        <ds-tooltip
          data-testid="bound-tooltip"
          content="Bound tooltip"
          delay="0"
          hide-delay="0"
          [(open)]="tooltipOpen"
          (dsShow)="onTooltipShow()"
          (dsHide)="onTooltipHide()"
        >
          <button type="button" data-testid="bound-tooltip-trigger">
            Hover me
          </button>
        </ds-tooltip>
        <p data-testid="bound-tooltip-open-state">{{ tooltipOpen() }}</p>
        <p data-testid="bound-tooltip-events">
          show={{ tooltipShowCount() }} hide={{ tooltipHideCount() }}
        </p>
        <button
          type="button"
          data-testid="bound-tooltip-set"
          (click)="tooltipOpen.set(true)"
        >
          Show tooltip
        </button>
        <ds-tooltip
          data-testid="static-tooltip"
          content="Static tooltip"
          placement="bottom"
          mode="label"
          delay="0"
        >
          <button type="button">Static trigger</button>
        </ds-tooltip>
      </section>

      <section data-testid="select-advanced-section">
        <h2>Grouped and multi select</h2>
        <ds-select
          data-testid="grouped-produce"
          placeholder="Choose produce"
          [formField]="groupedProduceForm.produce"
        >
          <span slot="label">Produce</span>
          <ds-option value="apple">Apple</ds-option>
          <ds-option-group label="Citrus">
            <ds-option value="lemon">Lemon</ds-option>
            <ds-option value="lime">Lime</ds-option>
          </ds-option-group>
          <ds-option-group label="Unavailable" disabled>
            <ds-option value="kiwi">Kiwi</ds-option>
          </ds-option-group>
        </ds-select>
        <p data-testid="grouped-produce-value">{{ groupedProduceModel() | json }}</p>
        <ds-select
          data-testid="signal-toppings"
          multiple
          placeholder="Choose toppings"
          [formField]="toppingsForm.toppings"
        >
          <span slot="label">Toppings</span>
          <ds-option-group label="Dairy">
            <ds-option value="cheese">Cheese</ds-option>
          </ds-option-group>
          <ds-option value="olives">Olives</ds-option>
          <ds-option value="pepper">Pepper</ds-option>
        </ds-select>
        <p data-testid="signal-toppings-value">{{ toppingsModel() | json }}</p>
      </section>
    </main>
  `,
})
export class App {
  readonly emptyModel = emptyFixtureModel();
  readonly planOptions: ChoiceOption[] = [
    { value: 'starter', label: 'Starter' },
    { value: 'pro', label: 'Pro' },
    { value: 'team', label: 'Team' },
  ];
  readonly countryOptions: ChoiceOption[] = [
    { value: 'ca', label: 'Canada' },
    { value: 'us', label: 'United States' },
    { value: 'mx', label: 'Mexico' },
  ];

  readonly groupedProduceModel = signal({ produce: '' });
  readonly groupedProduceForm = form(this.groupedProduceModel);
  readonly toppingsModel = signal({ toppings: [] as string[] });
  readonly toppingsForm = form(this.toppingsModel);

  readonly textareaValidationModel = signal({ notes: '' });
  readonly textareaValidationReadonly = signal(false);
  readonly textareaValidationForm = form(this.textareaValidationModel, (path) => {
    required(path.notes);
    minLength(path.notes, 3);
    maxLength(path.notes, 8);
    readonly(path.notes, { when: () => this.textareaValidationReadonly() });
  });

  readonly signalModel = signal<FixtureModel>(emptyFixtureModel());
  readonly signalDisabled = signal(false);
  readonly signalForm = form(this.signalModel, (path) => {
    disabled(path.name, { when: () => this.signalDisabled() });
    disabled(path.notes, { when: () => this.signalDisabled() });
    disabled(path.subscribe, { when: () => this.signalDisabled() });
    disabled(path.notifications, { when: () => this.signalDisabled() });
    disabled(path.plan, { when: () => this.signalDisabled() });
    disabled(path.country, { when: () => this.signalDisabled() });
    disabled(path.quantity, { when: () => this.signalDisabled() });
    disabled(path.startDate, { when: () => this.signalDisabled() });
    disabled(path.dateRange, { when: () => this.signalDisabled() });
  });

  readonly reactiveForm = new FormGroup({
    name: new FormControl('', { nonNullable: true }),
    notes: new FormControl('', { nonNullable: true }),
    subscribe: new FormControl(false, { nonNullable: true }),
    notifications: new FormControl(false, { nonNullable: true }),
    plan: new FormControl('', { nonNullable: true }),
    country: new FormControl('', { nonNullable: true }),
    quantity: new FormControl<number | null>(0),
    startDate: new FormControl('', { nonNullable: true }),
    dateRange: new FormControl('', { nonNullable: true }),
  });

  templateModel: FixtureModel = emptyFixtureModel();
  readonly templateDisabled = signal(false);

  indeterminateChecked = false;
  readonly checkboxIndeterminate = signal(false);
  readonly twoWayIndeterminate = signal(false);

  readonly validationModel = signal<ValidationModel>(emptyValidationModel());
  readonly validationReadonly = signal(false);
  readonly boundSwitchInvalid = signal(false);
  readonly boundControlsReadonly = signal(false);
  readonly validationForm = form(this.validationModel, (path) => {
    required(path.name);
    minLength(path.name, 3);
    maxLength(path.name, 8);
    pattern(path.name, /^[A-Za-z]+$/);
    readonly(path.name, { when: () => this.validationReadonly() });
    required(path.subscribe);
    readonly(path.subscribe, { when: () => this.validationReadonly() });
    required(path.notifications);
    readonly(path.notifications, { when: () => this.validationReadonly() });
    required(path.plan);
    readonly(path.plan, { when: () => this.validationReadonly() });
    required(path.country);
    readonly(path.country, { when: () => this.validationReadonly() });
    required(path.quantity);
    min(path.quantity, 2);
    max(path.quantity, 6);
    readonly(path.quantity, { when: () => this.validationReadonly() });
    required(path.startDate);
    readonly(path.startDate, { when: () => this.validationReadonly() });
  });

  readonly selectOpenCount = signal(0);
  readonly selectCloseCount = signal(0);
  readonly selectChangeCount = signal(0);

  readonly dateOpenCount = signal(0);
  readonly dateCloseCount = signal(0);
  readonly dateChangeCount = signal(0);

  readonly asyncCountryModel = signal({ country: 'us' });
  readonly asyncCountryForm = form(this.asyncCountryModel);
  readonly asyncCountryOptions = signal<ChoiceOption[]>([]);

  readonly paginationPage = signal(2);
  readonly disabledPaginationPage = signal(2);
  readonly paginationDisabled = signal(true);
  readonly paginationDetailPage = signal(0);
  readonly paginationDetailPrevious = signal(0);

  readonly calendarValue = signal('2024-03-15');
  readonly calendarStart = signal('2024-03-10');
  readonly calendarEnd = signal('2024-03-14');
  readonly calendarBlackoutDates = ['2024-03-12'];
  readonly calendarChangeCount = signal(0);
  readonly calendarMonth = signal(0);
  readonly templateCalendarValue = signal('2024-03-15');
  readonly showProbeCalendar = signal(true);
  readonly forwardedDateModel = signal({ trip: '' });
  readonly forwardedDateForm = form(this.forwardedDateModel);
  readonly templateDateModel = signal({ stay: '2024-03-15' });
  readonly templateDateForm = form(this.templateDateModel);
  readonly renderDayDateModel = signal({ stay: '2024-03-15' });
  readonly renderDayDateForm = form(this.renderDayDateModel);
  readonly calendarCaptionLayout = 'dropdown' as const;
  readonly clearableDateModel = signal({ stay: '2024-03-15' });
  readonly clearableDateForm = form(this.clearableDateModel);
  readonly localeDateModel = signal({ stay: '' });
  readonly localeDateForm = form(this.localeDateModel);
  readonly dropdownDateModel = signal({ stay: '2024-03-15' });
  readonly dropdownDateForm = form(this.dropdownDateModel);
  readonly calendarRenderDay = (day: DsCalendarDayContext): string =>
    `R${day.day}`;

  readonly sidebarOpen = signal(false);
  readonly sidebarCollapsed = signal(false);
  readonly cancelSidebarOpen = signal(false);
  readonly sidebarOpenDetailOpen = signal(false);
  readonly sidebarOpenDetailSource = signal('');
  readonly sidebarCollapseDetailCollapsed = signal(false);
  readonly sidebarCollapseDetailSource = signal('');
  readonly sidebarRequestCloseSource = signal('');

  readonly carouselIndex = signal(0);
  readonly carouselDetailIndex = signal(0);
  readonly carouselDetailPrevious = signal(0);
  readonly carouselDetailSource = signal('');
  readonly carouselChangeCount = signal(0);

  readonly tableColumns = signal<Array<DsDataTableColumn<FixturePerson>>>([
    { id: 'name', header: 'Name', accessorKey: 'name', sortable: true },
    { id: 'role', header: 'Role', accessorKey: 'role', sortable: true },
    {
      id: 'hours',
      header: 'Hours',
      accessorKey: 'hours',
      sortable: true,
      align: 'end',
    },
  ]);
  readonly tableRows = signal<FixturePerson[]>([
    { personKey: 'ada', name: 'Ada Lovelace', role: 'Analyst', hours: 32 },
    { personKey: 'alan', name: 'Alan Turing', role: 'Scientist', hours: 28 },
    { personKey: 'grace', name: 'Grace Hopper', role: 'Officer', hours: 36 },
  ]);
  readonly emptyTableRows: FixturePerson[] = [];
  readonly tableSorting = signal<DsDataTableSortingState>([]);
  readonly tableSelectedRowIds = signal<string[]>([]);
  readonly tableStriped = signal(true);
  readonly getPersonRowId = (row: FixturePerson): string => row.personKey;
  readonly tableSortColumn = signal('');
  readonly tableSortDirection = signal('');
  readonly tableSortCount = signal(0);
  readonly tableSelectionIds = signal('');
  readonly tableSelectionSource = signal('');
  readonly tableSelectionCount = signal(0);
  readonly tableSelectionLast = signal('');
  readonly tableFirstRowName = signal('Ada Lovelace');
  readonly filteredTableColumns = signal<Array<DsDataTableColumn<FixturePerson>>>([
    { id: 'name', header: 'Name', accessorKey: 'name', sortable: true },
    {
      id: 'role',
      header: 'Role',
      accessorKey: 'role',
      sortable: true,
      renderCell: (context: DsDataTableCellContext<FixturePerson>) => {
        if (typeof document === 'undefined') {
          return String(context.value ?? '');
        }
        const badge = document.createElement('ds-badge');
        badge.setAttribute('data-testid', 'filtered-table-role-badge');
        badge.textContent = String(context.value ?? '');
        return badge;
      },
    },
    {
      id: 'hours',
      header: 'Hours',
      accessorKey: 'hours',
      sortable: true,
      align: 'end',
    },
  ]);
  readonly tableGlobalFilter = signal('');
  readonly tableColumnFilters = signal<Array<{ id: string; value: string }>>([]);
  readonly tableColumnVisibility = signal<DsDataTableColumnVisibilityState>({});
  readonly tableFilterGlobal = signal('');
  readonly tableFilterSource = signal('');
  readonly tableFilterCount = signal(0);

  readonly modalOpen = signal(false);
  readonly requiredModalOpen = signal(false);
  readonly modalOpenCount = signal(0);
  readonly modalRequestSource = signal('');
  readonly modalCloseReturn = signal('');
  readonly modalDismissSource = signal('');

  readonly drawerOpen = signal(false);
  readonly requiredDrawerOpen = signal(false);
  readonly drawerOpenCount = signal(0);
  readonly drawerRequestSource = signal('');
  readonly drawerCloseReturn = signal('');
  readonly drawerDismissSource = signal('');

  readonly tabsActive = signal('profile');
  readonly tabsDetailName = signal('');
  readonly tabsDetailPrevious = signal('');

  readonly accordionOpen = signal(false);
  readonly accordionDetailOpen = signal(false);

  readonly tooltipOpen = signal(false);
  readonly tooltipShowCount = signal(0);
  readonly tooltipHideCount = signal(0);

  resetSignal(): void {
    const next = emptyFixtureModel();
    this.signalForm().reset(next);
    this.signalModel.set(next);
  }

  toggleSignalDisabled(): void {
    this.signalDisabled.update((value) => !value);
  }

  toggleReactiveDisabled(): void {
    if (this.reactiveForm.disabled) {
      this.reactiveForm.enable();
      return;
    }
    this.reactiveForm.disable();
  }

  resetTemplate(templateForm: { resetForm: (value?: FixtureModel) => void }): void {
    const next = emptyFixtureModel();
    this.templateModel = next;
    templateForm.resetForm(next);
  }

  onIndeterminateFormReset(): void {
    this.indeterminateChecked = false;
    this.checkboxIndeterminate.set(false);
  }

  onSelectOpen(): void {
    this.selectOpenCount.update((count) => count + 1);
  }

  onSelectClose(): void {
    this.selectCloseCount.update((count) => count + 1);
  }

  onSelectChange(_event: Event): void {
    this.selectChangeCount.update((count) => count + 1);
  }

  onDateOpen(): void {
    this.dateOpenCount.update((count) => count + 1);
  }

  onDateClose(): void {
    this.dateCloseCount.update((count) => count + 1);
  }

  onDateChange(_event: Event): void {
    this.dateChangeCount.update((count) => count + 1);
  }

  loadAsyncCountryOptions(): void {
    setTimeout(() => {
      this.asyncCountryOptions.set(this.countryOptions);
    }, 0);
  }

  onPaginationPageChange(detail: DsPageChangeDetail): void {
    this.paginationDetailPage.set(detail.page);
    this.paginationDetailPrevious.set(detail.previousPage);
  }

  onCalendarChange(_detail: DsCalendarChangeEventDetail): void {
    this.calendarChangeCount.update((count) => count + 1);
  }

  onCalendarMonthChange(detail: DsCalendarMonthChangeEventDetail): void {
    this.calendarMonth.set(detail.month);
  }

  onSidebarOpenChange(detail: DsSidebarOpenChangeEventDetail): void {
    this.sidebarOpenDetailOpen.set(detail.open);
    this.sidebarOpenDetailSource.set(detail.source);
  }

  onSidebarCollapseChange(detail: DsSidebarCollapseChangeEventDetail): void {
    this.sidebarCollapseDetailCollapsed.set(detail.collapsed);
    this.sidebarCollapseDetailSource.set(detail.source);
  }

  onSidebarRequestClose(
    event: CustomEvent<DsSidebarCloseRequestEventDetail>,
  ): void {
    this.sidebarRequestCloseSource.set(event.detail.source);
    event.preventDefault();
  }

  onCarouselSlideChange(detail: DsCarouselSlideChangeEventDetail): void {
    this.carouselDetailIndex.set(detail.index);
    this.carouselDetailPrevious.set(detail.previousIndex);
    this.carouselDetailSource.set(detail.source);
    this.carouselChangeCount.update((count) => count + 1);
  }

  replaceTableRows(): void {
    this.tableRows.set([
      { personKey: 'katherine', name: 'Katherine Johnson', role: 'Mathematician', hours: 30 },
      { personKey: 'ada', name: 'Ada Lovelace', role: 'Analyst', hours: 32 },
    ]);
    this.tableFirstRowName.set('Katherine Johnson');
  }

  sortTableByHours(): void {
    this.tableSorting.set([{ id: 'hours', desc: false }]);
  }

  toggleTableStriped(): void {
    this.tableStriped.update((striped) => !striped);
  }

  filterTableToAda(): void {
    this.filteredTableElement()?.setGlobalFilter('Ada');
  }

  hideTableHours(): void {
    this.filteredTableElement()?.setColumnVisibility('hours', false);
  }

  clearTableFilters(): void {
    const table = this.filteredTableElement();
    table?.setGlobalFilter('');
    table?.setColumnFilters([]);
    this.tableColumnVisibility.set({});
  }

  private filteredTableElement():
    | (HTMLElement & {
        setGlobalFilter: (value: string) => void;
        setColumnFilters: (filters: Array<{ id: string; value: string }>) => void;
        setColumnVisibility: (columnId: string, visible: boolean) => void;
      })
    | null {
    if (typeof document === 'undefined') {
      return null;
    }
    const table = document.querySelector('[data-testid="filtered-data-table"]');
    return table instanceof HTMLElement
      ? (table as HTMLElement & {
          setGlobalFilter: (value: string) => void;
          setColumnFilters: (filters: Array<{ id: string; value: string }>) => void;
          setColumnVisibility: (columnId: string, visible: boolean) => void;
        })
      : null;
  }

  onTableFilterChange(detail: DsDataTableFilterChangeDetail): void {
    this.tableFilterGlobal.set(detail.globalFilter);
    this.tableFilterSource.set(detail.source);
    this.tableFilterCount.update((count) => count + 1);
    this.tableGlobalFilter.set(detail.globalFilter);
  }

  onTableColumnVisibilityChange(detail: {
    columnVisibility: DsDataTableColumnVisibilityState;
  }): void {
    this.tableColumnVisibility.set({ ...detail.columnVisibility });
  }

  onTableSortChange(detail: DsDataTableSortChangeDetail): void {
    this.tableSortColumn.set(detail.columnId ?? '');
    this.tableSortDirection.set(detail.direction ?? 'none');
    this.tableSortCount.update((count) => count + 1);
  }

  onModalOpen(): void {
    this.modalOpenCount.update((count) => count + 1);
  }

  onModalRequestClose(event: CustomEvent<DsModalCloseEventDetail>): void {
    this.modalRequestSource.set(event.detail.source);
  }

  onModalClose(detail: DsModalClosedEventDetail): void {
    this.modalCloseReturn.set(detail.returnValue);
  }

  onModalDismissAttempt(detail: DsModalDismissAttemptEventDetail): void {
    this.modalDismissSource.set(detail.source);
  }

  onDrawerOpen(): void {
    this.drawerOpenCount.update((count) => count + 1);
  }

  onDrawerRequestClose(event: CustomEvent<DsDrawerCloseEventDetail>): void {
    this.drawerRequestSource.set(event.detail.source);
  }

  onDrawerClose(detail: DsDrawerClosedEventDetail): void {
    this.drawerCloseReturn.set(detail.returnValue);
  }

  onDrawerDismissAttempt(detail: DsDrawerDismissAttemptEventDetail): void {
    this.drawerDismissSource.set(detail.source);
  }

  onTabsChange(detail: DsTabChangeEventDetail): void {
    this.tabsDetailName.set(detail.name);
    this.tabsDetailPrevious.set(detail.previousName);
  }

  onAccordionToggle(detail: DsAccordionToggleEventDetail): void {
    this.accordionDetailOpen.set(detail.open);
  }

  onTooltipShow(): void {
    this.tooltipShowCount.update((count) => count + 1);
  }

  onTooltipHide(): void {
    this.tooltipHideCount.update((count) => count + 1);
  }

  onTableSelectionChange(
    detail: DsDataTableSelectionChangeDetail<FixturePerson>,
  ): void {
    this.tableSelectionIds.set(detail.selectedRowIds.join(','));
    this.tableSelectionSource.set(detail.source);
    this.tableSelectionLast.set(detail.lastToggledId ?? '');
    this.tableSelectionCount.update((count) => count + 1);
    const firstSelected = detail.selectedRows[0];
    if (firstSelected) {
      this.tableFirstRowName.set(firstSelected.name);
    }
  }
}
