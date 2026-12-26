import { bootstrapApplication } from '@angular/platform-browser';
import { importDefineWhenBrowser } from '@acme-ds/ui-angular';

import { App } from './app/app';
import { appConfig } from './app/app.config';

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
await importDefineWhenBrowser(() => import('@acme-ds/ui/badge/define'));
await importDefineWhenBrowser(() => import('@acme-ds/ui/data-table/define'));
await importDefineWhenBrowser(() => import('@acme-ds/ui/modal/define'));
await importDefineWhenBrowser(() => import('@acme-ds/ui/drawer/define'));
await importDefineWhenBrowser(() => import('@acme-ds/ui/tabs/define'));
await importDefineWhenBrowser(() => import('@acme-ds/ui/accordion/define'));
await importDefineWhenBrowser(() => import('@acme-ds/ui/tooltip/define'));

bootstrapApplication(App, appConfig).catch((error: unknown) => {
  console.error(error);
});
