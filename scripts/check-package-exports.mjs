import { execFile } from 'node:child_process';
import { readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

const workspaceRoot = new URL('..', import.meta.url).pathname;
const uiRoot = join(workspaceRoot, 'packages/ui');
const tokensRoot = join(workspaceRoot, 'packages/tokens');
const uiAngularRoot = join(workspaceRoot, 'packages/ui-angular');
const typecheckFile = join(workspaceRoot, 'apps/vanilla-fixture/src/export-check.ts');
const angularTypecheckFile = join(
  workspaceRoot,
  'apps/angular-fixture/src/export-check.ts',
);

const UI_COMPONENTS = [
  {
    name: 'button',
    dtsChecks: ['export declare class DsButton'],
    rootDts: ['DsButton'],
    typeImports: ['DsButton'],
  },
  {
    name: 'link',
    dtsChecks: ['export declare class DsLink'],
    rootDts: ['DsLink', 'DsLinkPressEventDetail'],
    typeImports: ['DsLink', 'DsLinkPressEventDetail'],
  },
  {
    name: 'badge',
    dtsChecks: ['export declare class DsBadge'],
    rootDts: ['DsBadge'],
    typeImports: ['DsBadge'],
  },
  {
    name: 'text-input',
    dtsChecks: ['export declare class DsTextInput'],
    rootDts: ['DsTextInput', 'DsTextInputEventDetail'],
    typeImports: ['DsTextInput', 'DsTextInputEventDetail'],
  },
  {
    name: 'textarea',
    extraClassFiles: ['textarea/index.js'],
    dtsChecks: ['export declare class DsTextarea'],
    rootDts: ['DsTextarea', 'DsTextareaEventDetail'],
    typeImports: ['DsTextarea', 'DsTextareaEventDetail'],
  },
  {
    name: 'checkbox',
    dtsChecks: ['export declare class DsCheckbox'],
    rootDts: ['DsCheckbox', 'DsCheckboxChangeEventDetail'],
    typeImports: ['DsCheckbox', 'DsCheckboxChangeEventDetail'],
  },
  {
    name: 'switch',
    dtsChecks: ['export declare class DsSwitch'],
    rootDts: ['DsSwitch', 'DsSwitchChangeEventDetail'],
    typeImports: ['DsSwitch', 'DsSwitchChangeEventDetail'],
  },
  {
    name: 'alert',
    dtsChecks: ['export declare class DsAlert'],
    rootDts: ['DsAlert', 'DsAlertDismissEventDetail'],
    typeImports: ['DsAlert', 'DsAlertDismissEventDetail'],
  },
  {
    name: 'card',
    dtsChecks: ['export declare class DsCard'],
    rootDts: ['DsCard'],
    typeImports: ['DsCard'],
  },
  {
    name: 'radio-group',
    entry: 'radio-group/index',
    defineTags: ['ds-radio'],
    dtsChecks: ['DsRadioGroup', 'DsRadio'],
    rootDts: ['DsRadioGroup', 'DsRadio', 'DsRadioGroupChangeEventDetail'],
    typeImports: ['DsRadio', 'DsRadioGroup', 'DsRadioGroupChangeEventDetail'],
  },
  {
    name: 'progress',
    dtsChecks: ['export declare class DsProgress'],
    rootDts: ['DsProgress'],
    typeImports: ['DsProgress'],
  },
  {
    name: 'spinner',
    dtsChecks: ['export declare class DsSpinner'],
    rootDts: ['DsSpinner'],
    typeImports: ['DsSpinner'],
  },
  {
    name: 'counter',
    dtsChecks: ['export declare class DsCounter'],
    rootDts: ['DsCounter', 'DsCounterChangeEventDetail'],
    typeImports: ['DsCounter', 'DsCounterChangeEventDetail'],
  },
  {
    name: 'accordion',
    entry: 'accordion/index',
    defineTags: ['ds-accordion-item'],
    dtsChecks: ['DsAccordion', 'DsAccordionItem'],
    rootDts: ['DsAccordion', 'DsAccordionItem', 'DsAccordionToggleEventDetail'],
    typeImports: ['DsAccordion', 'DsAccordionItem', 'DsAccordionToggleEventDetail'],
  },
  {
    name: 'list',
    entry: 'list/index',
    defineTags: ['ds-list-item'],
    dtsChecks: ['DsList', 'DsListItem'],
    rootDts: ['DsList', 'DsListItem', 'DsListItemSelectEventDetail'],
    typeImports: ['DsList', 'DsListItem', 'DsListItemSelectEventDetail'],
  },
  {
    name: 'tabs',
    entry: 'tabs/index',
    defineTags: ['ds-tab-panel', 'ds-tab'],
    dtsChecks: ['DsTabs', 'DsTab', 'DsTabPanel'],
    rootDts: ['DsTabs', 'DsTab', 'DsTabPanel', 'DsTabChangeEventDetail'],
    typeImports: ['DsTab', 'DsTabChangeEventDetail', 'DsTabPanel', 'DsTabs'],
  },
  {
    name: 'modal',
    dtsChecks: ['export declare class DsModal', 'DsModalDismissAttemptEventDetail'],
    rootDts: ['DsModal', 'DsModalCloseEventDetail', 'DsModalDismissAttemptEventDetail'],
    typeImports: ['DsModal', 'DsModalCloseEventDetail', 'DsModalDismissAttemptEventDetail'],
  },
  {
    name: 'drawer',
    dtsChecks: [
      'export declare class DsDrawer',
      'DsDrawerCloseEventDetail',
      'DsDrawerDismissAttemptEventDetail',
    ],
    rootDts: ['DsDrawer', 'DsDrawerCloseEventDetail', 'DsDrawerDismissAttemptEventDetail'],
    typeImports: ['DsDrawer', 'DsDrawerCloseEventDetail', 'DsDrawerDismissAttemptEventDetail'],
  },
  {
    name: 'tooltip',
    dtsChecks: ['export declare class DsTooltip'],
    rootDts: ['DsTooltip'],
    typeImports: ['DsTooltip'],
  },
  {
    name: 'select',
    entry: 'select/index',
    defineTags: ['ds-option', 'ds-option-group'],
    dtsChecks: ['DsSelect', 'DsOption', 'DsOptionGroup'],
    rootDts: ['DsSelect', 'DsOption', 'DsOptionGroup', 'DsSelectChangeEventDetail'],
    typeImports: ['DsOption', 'DsOptionGroup', 'DsSelect', 'DsSelectChangeEventDetail'],
  },
  {
    name: 'date-picker',
    defineTags: ['ds-calendar'],
    dtsChecks: ['export declare class DsDatePicker'],
    rootDts: ['DsDatePicker', 'DsDatePickerChangeEventDetail'],
    typeImports: ['DsDatePicker', 'DsDatePickerChangeEventDetail'],
  },
  {
    name: 'calendar',
    dtsChecks: ['export declare class DsCalendar', 'DsCalendarDayContext'],
    rootDts: ['DsCalendar', 'DsCalendarChangeEventDetail'],
    typeImports: ['DsCalendar', 'DsCalendarChangeEventDetail', 'DsCalendarDayContext'],
  },
  {
    name: 'pagination',
    dtsChecks: ['export declare class DsPagination', 'DsPageChangeDetail'],
    rootDts: ['DsPagination', 'DsPageChangeDetail'],
    typeImports: ['DsPagination', 'DsPageChangeDetail'],
  },
  {
    name: 'sidebar',
    dtsChecks: [
      'export declare class DsSidebar',
      'DsSidebarOpenChangeEventDetail',
      'DsSidebarCollapseChangeEventDetail',
      'DsSidebarCloseRequestEventDetail',
    ],
    rootDts: ['DsSidebar', 'DsSidebarOpenChangeEventDetail'],
    typeImports: ['DsSidebar', 'DsSidebarOpenChangeEventDetail'],
  },
  {
    name: 'carousel',
    dtsChecks: [
      'export declare class DsCarousel',
      'DsCarouselSlideChangeEventDetail',
      'DsCarouselSlideChangeSource',
    ],
    rootDts: ['DsCarousel', 'DsCarouselSlideChangeEventDetail'],
    typeImports: [
      'DsCarousel',
      'DsCarouselSlideChangeEventDetail',
      'DsCarouselSlideChangeSource',
    ],
  },
  {
    name: 'data-table',
    dtsChecks: [
      'export declare class DsDataTable',
      'DsDataTableSortChangeDetail',
      'DsDataTableSelectionChangeDetail',
      'DsDataTableFilterChangeDetail',
      'DsDataTableColumnVisibilityChangeDetail',
      'DsDataTableCellContext',
    ],
    rootDts: [
      'DsDataTable',
      'DsDataTableSortChangeDetail',
      'DsDataTableSelectionChangeDetail',
      'DsDataTableFilterChangeDetail',
    ],
    typeImports: [
      'DsDataTable',
      'DsDataTableSelectionChangeDetail',
      'DsDataTableSortChangeDetail',
    ],
    externalImports: [
      {
        pattern: /from\s+['"]@tanstack\/lit-table['"]/,
        message: 'data-table class entry must import @tanstack/lit-table as an external',
      },
    ],
  },
];

const UI_ANGULAR_DTS_SYMBOLS = [
  'importDefineWhenBrowser',
  'FormValueControl',
  'FormCheckboxControl',
  'DsTextInputDirective',
  'DsTextareaDirective',
  'DsCheckboxDirective',
  'DsSwitchDirective',
  'DsRadioGroupDirective',
  'DsRadioDirective',
  'DsSelectDirective',
  'DsOptionDirective',
  'DsOptionGroupDirective',
  'DsMultiSelectDirective',
  'DsCounterDirective',
  'DsDatePickerDirective',
  'DsCalendarDirective',
  'DsCalendarDayDirective',
  'DsPaginationDirective',
  'DsSidebarDirective',
  'DsCarouselDirective',
  'DsDataTableDirective',
  'DsModalDirective',
  'DsDrawerDirective',
  'DsTabsDirective',
  'DsAccordionItemDirective',
  'DsTooltipDirective',
  'DsTabDirective',
  'DsTabPanelDirective',
  'DsAccordionDirective',
];

const UI_ANGULAR_TYPE_IMPORTS = [
  'DsCalendarDayDirective',
  'DsCalendarDayTemplateContext',
  'DsCalendarDirective',
  'DsCarouselDirective',
  'DsDataTableDirective',
  'DsCheckboxDirective',
  'DsCounterDirective',
  'DsDatePickerDirective',
  'DsFormCheckboxControl',
  'DsFormValueControl',
  'DsOptionDirective',
  'DsOptionGroupDirective',
  'DsMultiSelectDirective',
  'DsPaginationDirective',
  'DsRadioDirective',
  'DsRadioGroupDirective',
  'DsSelectDirective',
  'DsSidebarDirective',
  'DsSwitchDirective',
  'DsTextInputDirective',
  'DsTextareaDirective',
  'DsModalDirective',
  'DsDrawerDirective',
  'DsTabsDirective',
  'DsTabDirective',
  'DsTabPanelDirective',
  'DsAccordionDirective',
  'DsAccordionItemDirective',
  'DsTooltipDirective',
  'FormCheckboxControl',
  'FormValueControl',
];

const UI_ANGULAR_VALUE_IMPORTS = [
  'canRegisterCustomElements',
  'importDefineWhenBrowser',
  'isCustomElementsAvailable',
  'registerCustomElementsWhenBrowser',
];

function collectJs(dir) {
  const files = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectJs(path));
      continue;
    }
    if (entry.name.endsWith('.js')) {
      files.push(path);
    }
  }
  return files;
}

async function packDryRun(cwd) {
  const { stdout } = await execFileAsync('pnpm', ['pack', '--dry-run'], {
    cwd,
    encoding: 'utf8',
  });
  return stdout;
}

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

const packOutputs = await Promise.all([
  packDryRun(tokensRoot),
  packDryRun(uiRoot),
  packDryRun(uiAngularRoot),
]);
for (const output of packOutputs) {
  console.log(output);
}

const uiPackageJson = JSON.parse(readFileSync(join(uiRoot, 'package.json'), 'utf8'));
const exportedComponents = Object.keys(uiPackageJson.exports ?? {})
  .filter((key) => /^\.\/[^/]+\/define$/.test(key))
  .map((key) => key.slice(2, -'/define'.length))
  .sort();
const listedComponents = UI_COMPONENTS.map((component) => component.name).sort();
assert(
  JSON.stringify(exportedComponents) === JSON.stringify(listedComponents),
  `UI_COMPONENTS in check-package-exports.mjs (${JSON.stringify(listedComponents)}) must match packages/ui/package.json define exports (${JSON.stringify(exportedComponents)})`,
);
const sideEffects = new Set(uiPackageJson.sideEffects ?? []);
for (const component of UI_COMPONENTS) {
  assert(
    sideEffects.has(`./dist/${component.name}/define.js`),
    `packages/ui/package.json sideEffects must list ./dist/${component.name}/define.js`,
  );
}

const indexJs = readFileSync(join(uiRoot, 'dist/index.js'), 'utf8');
const indexDts = readFileSync(join(uiRoot, 'dist/index.d.ts'), 'utf8');
const distJsChunks = [indexJs];

for (const component of UI_COMPONENTS) {
  const entry = component.entry ?? `${component.name}/ds-${component.name}`;
  const classJs = readFileSync(join(uiRoot, `dist/${entry}.js`), 'utf8');
  const defineJs = readFileSync(join(uiRoot, `dist/${component.name}/define.js`), 'utf8');
  const dts = readFileSync(join(uiRoot, `dist/${entry}.d.ts`), 'utf8');
  distJsChunks.push(classJs, defineJs);

  assert(
    !classJs.includes('customElements.define'),
    `class entry must not register ds-${component.name}`,
  );
  for (const extraFile of component.extraClassFiles ?? []) {
    const extraJs = readFileSync(join(uiRoot, `dist/${extraFile}`), 'utf8');
    distJsChunks.push(extraJs);
    assert(
      !extraJs.includes('customElements.define'),
      `${extraFile} must not register ds-${component.name}`,
    );
  }
  assert(
    defineJs.includes('customElements.define'),
    `define entry must register ds-${component.name}`,
  );
  for (const tag of component.defineTags ?? []) {
    assert(
      new RegExp(`['"]${tag}['"]`).test(defineJs),
      `${component.name} define entry must register ${tag}`,
    );
  }
  for (const check of component.externalImports ?? []) {
    assert(check.pattern.test(classJs), check.message);
  }
  for (const snippet of component.dtsChecks) {
    assert(
      dts.includes(snippet),
      `${component.name} declarations must export ${snippet}`,
    );
  }
  for (const symbol of component.rootDts) {
    assert(
      indexDts.includes(symbol),
      `root declarations must export ${symbol}`,
    );
  }
}

const distJs = distJsChunks.join('\n');
assert(/from\s+['"]lit(?:\/[^'"]*)?['"]/.test(distJs), 'built modules must import lit as an external');
assert(!indexJs.includes('customElements.define'), 'root barrel must not register elements');
assert(!distJs.includes('lit-html/lit-html.js'), 'lit must not be bundled into the library output');
assert(
  !distJs.includes('@tanstack/table-core'),
  'TanStack Table internals must not be bundled into the library output',
);

const vanillaImportLines = [
  ...UI_COMPONENTS.map(
    (component) =>
      `import type { ${component.typeImports.join(', ')} } from '@acme-ds/ui/${component.name}';`,
  ),
  "import type { DsPressEventDetail } from '@acme-ds/ui';",
];
const vanillaExportedTypes = [
  'DsPressEventDetail',
  ...UI_COMPONENTS.flatMap((component) => component.typeImports),
];
const vanillaExportCheckSource = `${vanillaImportLines.join('\n')}
export type ExportCheck =
  | ${vanillaExportedTypes.join('\n  | ')};
`;

const uiAngularJs = collectJs(join(uiAngularRoot, 'dist'))
  .map((file) => readFileSync(file, 'utf8'))
  .join('\n');
const uiAngularDts = readFileSync(join(uiAngularRoot, 'dist/index.d.ts'), 'utf8');
const angularFixtureSources = [
  'apps/angular-fixture/src/app/app.ts',
  'apps/angular-fixture/tsconfig.json',
  'apps/angular-fixture/tsconfig.app.json',
]
  .map((file) => readFileSync(join(workspaceRoot, file), 'utf8'))
  .join('\n');

assert(
  /from\s+['"]@angular\/common['"]/.test(uiAngularJs),
  '@acme-ds/ui-angular must import @angular/common as an external peer',
);
assert(
  !uiAngularJs.includes('customElements.define('),
  '@acme-ds/ui-angular built output must not call customElements.define(',
);
assert(
  !uiAngularJs.includes('lit-html/lit-html.js'),
  'lit must not be bundled into @acme-ds/ui-angular',
);
assert(
  !/from\s+['"]@angular\/core\/fesm/.test(uiAngularJs),
  '@angular/core must not be bundled into @acme-ds/ui-angular',
);
for (const symbol of UI_ANGULAR_DTS_SYMBOLS) {
  assert(
    uiAngularDts.includes(symbol),
    `ui-angular declarations must export ${symbol}`,
  );
}
assert(
  angularFixtureSources.includes('"strictTemplates": true'),
  'apps/angular-fixture must enable strictTemplates',
);
assert(
  !/import\s*\{[^}]*CUSTOM_ELEMENTS_SCHEMA/.test(angularFixtureSources) &&
    !/schemas\s*:\s*\[[^\]]*CUSTOM_ELEMENTS_SCHEMA/.test(angularFixtureSources),
  'apps/angular-fixture must not use CUSTOM_ELEMENTS_SCHEMA',
);

const angularTypeUnionMembers = UI_ANGULAR_TYPE_IMPORTS.map((name) =>
  name === 'FormValueControl' || name === 'DsFormValueControl' ? `${name}<string>` : name,
);
const angularExportCheckSource = `import type {
  ${UI_ANGULAR_TYPE_IMPORTS.join(',\n  ')},
} from '@acme-ds/ui-angular';
import {
  ${UI_ANGULAR_VALUE_IMPORTS.join(',\n  ')},
} from '@acme-ds/ui-angular';

export type AngularExportCheck =
  | ${angularTypeUnionMembers.join('\n  | ')};

export const angularExportFns = {
  ${UI_ANGULAR_VALUE_IMPORTS.join(',\n  ')},
};
`;

async function runTypecheck(args, cwd) {
  try {
    const { stdout, stderr } = await execFileAsync('pnpm', args, {
      cwd,
      encoding: 'utf8',
    });
    if (stdout) process.stdout.write(stdout);
    if (stderr) process.stderr.write(stderr);
  } catch (error) {
    if (error && typeof error === 'object') {
      if ('stdout' in error && typeof error.stdout === 'string' && error.stdout) {
        process.stdout.write(error.stdout);
      }
      if ('stderr' in error && typeof error.stderr === 'string' && error.stderr) {
        process.stderr.write(error.stderr);
      }
    }
    throw error;
  }
}

try {
  writeFileSync(typecheckFile, vanillaExportCheckSource);
  writeFileSync(angularTypecheckFile, angularExportCheckSource);
  await Promise.all([
    runTypecheck(
      ['exec', 'tsc', '--noEmit', '--pretty', 'false', '-p', 'apps/vanilla-fixture/tsconfig.json'],
      workspaceRoot,
    ),
    runTypecheck(
      ['exec', 'ngc', '-p', 'tsconfig.app.json', '--noEmit', '--pretty', 'false'],
      join(workspaceRoot, 'apps/angular-fixture'),
    ),
  ]);
} finally {
  rmSync(typecheckFile, { force: true });
  rmSync(angularTypecheckFile, { force: true });
}

console.log('Package export check passed.');
