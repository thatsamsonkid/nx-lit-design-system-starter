import { CUSTOM_ELEMENTS_SCHEMA, Component } from '@angular/core';

import { ComponentDocLayout } from '../../component-doc-layout';

@Component({
  selector: 'docs-ds-tabs',
  imports: [ComponentDocLayout],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <docs-component-doc-layout tagName="ds-tabs">
      <div class="demo stack">
        <ds-tabs id="docs-demo-tabs" label="Account" (ds-tab-change)="onChange($event)">
          <ds-tab slot="tab" name="profile">Profile</ds-tab>
          <ds-tab slot="tab" name="billing">Billing</ds-tab>
          <ds-tab slot="tab" name="team">Team</ds-tab>
          <ds-tab-panel name="profile">Profile details for the signed-in user.</ds-tab-panel>
          <ds-tab-panel name="billing">Billing history and payment methods.</ds-tab-panel>
          <ds-tab-panel name="team">People who can access this workspace.</ds-tab-panel>
        </ds-tabs>
        <ds-tabs orientation="vertical" activation="manual" label="Manual vertical">
          <ds-tab slot="tab" name="one">One</ds-tab>
          <ds-tab slot="tab" name="two">Two</ds-tab>
          <ds-tab-panel name="one">Arrow keys move focus. Enter or Space selects.</ds-tab-panel>
          <ds-tab-panel name="two">Second panel.</ds-tab-panel>
        </ds-tabs>
        <ds-tabs hidden-until-found label="Find in page">
          <ds-tab slot="tab" name="overview">Overview</ds-tab>
          <ds-tab slot="tab" name="notes">Notes</ds-tab>
          <ds-tab-panel name="overview">Searchable overview copy.</ds-tab-panel>
          <ds-tab-panel name="notes">Search for “renewal date” to activate this tab.</ds-tab-panel>
        </ds-tabs>
        <ds-tabs label="Overflow" style="width: 16rem; max-width: 16rem;">
          <ds-tab slot="tab" name="profile">Profile details</ds-tab>
          <ds-tab slot="tab" name="billing">Billing history</ds-tab>
          <ds-tab slot="tab" name="team">Team members</ds-tab>
          <ds-tab slot="tab" name="security">Security settings</ds-tab>
          <ds-tab-panel name="profile">Horizontal overflow shows previous and next buttons.</ds-tab-panel>
          <ds-tab-panel name="billing">Billing panel.</ds-tab-panel>
          <ds-tab-panel name="team">Team panel.</ds-tab-panel>
          <ds-tab-panel name="security">Security panel.</ds-tab-panel>
        </ds-tabs>
      </div>
      <pre id="docs-tabs-log" aria-live="polite">{{ changeLog }}</pre>
    </docs-component-doc-layout>
  `,
})
export default class DsTabsPage {
  protected changeLog = 'No events yet.';

  protected onChange(event: Event): void {
    const detail = (event as CustomEvent<{ name: string; previousName: string }>).detail;
    this.changeLog = `ds-tab-change name=${detail.name} previousName=${detail.previousName}`;
  }
}
