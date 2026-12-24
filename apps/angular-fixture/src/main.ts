import { bootstrapApplication } from '@angular/platform-browser';
import { importDefineWhenBrowser } from '@acme-ds/ui-angular';

import { App } from './app/app';
import { appConfig } from './app/app.config';

await importDefineWhenBrowser(() => import('@acme-ds/ui/text-input/define'));
await importDefineWhenBrowser(() => import('@acme-ds/ui/checkbox/define'));
await importDefineWhenBrowser(() => import('@acme-ds/ui/switch/define'));
await importDefineWhenBrowser(() => import('@acme-ds/ui/radio-group/define'));
await importDefineWhenBrowser(() => import('@acme-ds/ui/select/define'));

bootstrapApplication(App, appConfig).catch((error: unknown) => {
  console.error(error);
});
