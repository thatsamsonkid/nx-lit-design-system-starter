import { JsonPipe } from '@angular/common';
import { Component, signal } from '@angular/core';
import {
  FormControl,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
} from '@angular/forms';
import { disabled, form, FormField } from '@angular/forms/signals';
import {
  DsCheckboxDirective,
  DsTextInputDirective,
} from '@acme-ds/ui-angular';

interface FixtureModel {
  name: string;
  subscribe: boolean;
}

@Component({
  selector: 'app-root',
  imports: [
    FormField,
    FormsModule,
    ReactiveFormsModule,
    JsonPipe,
    DsTextInputDirective,
    DsCheckboxDirective,
  ],
  template: `
    <main>
      <h1>Angular 22 fixture</h1>
      <p>
        <code>DsTextInputDirective</code> and <code>DsCheckboxDirective</code>
        bind <code>ds-text-input</code> and <code>ds-checkbox</code> without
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
          <ds-checkbox
            data-testid="signal-subscribe"
            [formField]="signalForm.subscribe"
          >
            Subscribe
          </ds-checkbox>
        </form>
        <p data-testid="signal-value">{{ signalModel() | json }}</p>
        <p data-testid="signal-name-state">
          dirty={{ signalForm.name().dirty() }} touched={{
            signalForm.name().touched()
          }}
          disabled={{ signalForm.name().disabled() }}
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
            formControlName="name"
          ></ds-text-input>
          <ds-checkbox data-testid="reactive-subscribe" formControlName="subscribe">
            Subscribe
          </ds-checkbox>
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
          (click)="reactiveForm.reset({ name: '', subscribe: false })"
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
            [(ngModel)]="templateModel.name"
            [disabled]="templateDisabled()"
          ></ds-text-input>
          <ds-checkbox
            data-testid="template-subscribe"
            name="subscribe"
            [(ngModel)]="templateModel.subscribe"
            [disabled]="templateDisabled()"
          >
            Subscribe
          </ds-checkbox>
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
      </section>
    </main>
  `,
})
export class App {
  readonly signalModel = signal<FixtureModel>({ name: '', subscribe: false });
  readonly signalDisabled = signal(false);
  readonly signalForm = form(this.signalModel, (path) => {
    disabled(path.name, { when: () => this.signalDisabled() });
    disabled(path.subscribe, { when: () => this.signalDisabled() });
  });

  readonly reactiveForm = new FormGroup({
    name: new FormControl('', { nonNullable: true }),
    subscribe: new FormControl(false, { nonNullable: true }),
  });

  templateModel: FixtureModel = { name: '', subscribe: false };
  readonly templateDisabled = signal(false);

  indeterminateChecked = false;
  readonly checkboxIndeterminate = signal(false);

  resetSignal(): void {
    this.signalForm().reset({ name: '', subscribe: false });
    this.signalModel.set({ name: '', subscribe: false });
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
    this.templateModel = { name: '', subscribe: false };
    templateForm.resetForm({ name: '', subscribe: false });
  }

  onIndeterminateFormReset(): void {
    this.indeterminateChecked = false;
    this.checkboxIndeterminate.set(false);
  }
}
