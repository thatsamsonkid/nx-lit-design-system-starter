import { bootstrapApplication } from '@angular/platform-browser';

import { App } from './app/app';
import { appConfig } from './app/app.config';
import {
  registerElementsForPath,
  registerShellElements,
} from './app/register-elements';

if (typeof customElements !== 'undefined') {
  registerShellElements();
  if (typeof window !== 'undefined') {
    registerElementsForPath(window.location.pathname);
  }
}

bootstrapApplication(App, appConfig).catch((error: unknown) => {
  console.error(error);
});
