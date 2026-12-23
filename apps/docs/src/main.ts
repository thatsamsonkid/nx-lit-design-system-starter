import { bootstrapApplication } from '@angular/platform-browser';

import { App } from './app/app';
import { appConfig } from './app/app.config';

if (typeof customElements !== 'undefined') {
  void import('@acme-ds/ui/button/define');
}

bootstrapApplication(App, appConfig).catch((error: unknown) => {
  console.error(error);
});
