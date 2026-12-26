import { bootstrapApplication } from '@angular/platform-browser';

import { App } from './app/app';
import { appConfig } from './app/app.config';

if (typeof customElements !== 'undefined') {
  void import('@acme-ds/ui/button/define');
  void import('@acme-ds/ui/link/define');
  void import('@acme-ds/ui/badge/define');
  void import('@acme-ds/ui/text-input/define');
  void import('@acme-ds/ui/textarea/define');
  void import('@acme-ds/ui/checkbox/define');
  void import('@acme-ds/ui/switch/define');
  void import('@acme-ds/ui/alert/define');
  void import('@acme-ds/ui/card/define');
  void import('@acme-ds/ui/radio-group/define');
  void import('@acme-ds/ui/progress/define');
  void import('@acme-ds/ui/spinner/define');
  void import('@acme-ds/ui/counter/define');
  void import('@acme-ds/ui/accordion/define');
  void import('@acme-ds/ui/list/define');
  void import('@acme-ds/ui/tabs/define');
  void import('@acme-ds/ui/modal/define');
  void import('@acme-ds/ui/drawer/define');
  void import('@acme-ds/ui/tooltip/define');
  void import('@acme-ds/ui/select/define');
  void import('@acme-ds/ui/date-picker/define');
  void import('@acme-ds/ui/calendar/define');
  void import('@acme-ds/ui/pagination/define');
  void import('@acme-ds/ui/sidebar/define');
  void import('@acme-ds/ui/carousel/define');
  void import('@acme-ds/ui/data-table/define');
}

bootstrapApplication(App, appConfig).catch((error: unknown) => {
  console.error(error);
});
