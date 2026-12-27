const COMPONENT_LOADERS: Record<string, () => Promise<unknown>> = {
  'ds-accordion': () => import('@acme-ds/ui/accordion/define'),
  'ds-alert': () => import('@acme-ds/ui/alert/define'),
  'ds-badge': () => import('@acme-ds/ui/badge/define'),
  'ds-button': () => import('@acme-ds/ui/button/define'),
  'ds-calendar': () => import('@acme-ds/ui/calendar/define'),
  'ds-card': () => import('@acme-ds/ui/card/define'),
  'ds-carousel': () => import('@acme-ds/ui/carousel/define'),
  'ds-checkbox': () => import('@acme-ds/ui/checkbox/define'),
  'ds-counter': () => import('@acme-ds/ui/counter/define'),
  'ds-data-table': () => import('@acme-ds/ui/data-table/define'),
  'ds-date-picker': () => import('@acme-ds/ui/date-picker/define'),
  'ds-drawer': () => import('@acme-ds/ui/drawer/define'),
  'ds-link': () => import('@acme-ds/ui/link/define'),
  'ds-list': () => import('@acme-ds/ui/list/define'),
  'ds-modal': () => import('@acme-ds/ui/modal/define'),
  'ds-pagination': () => import('@acme-ds/ui/pagination/define'),
  'ds-progress': () => import('@acme-ds/ui/progress/define'),
  'ds-radio-group': () => import('@acme-ds/ui/radio-group/define'),
  'ds-select': () => import('@acme-ds/ui/select/define'),
  'ds-sidebar': () => import('@acme-ds/ui/sidebar/define'),
  'ds-spinner': () => import('@acme-ds/ui/spinner/define'),
  'ds-switch': () => import('@acme-ds/ui/switch/define'),
  'ds-tabs': () => import('@acme-ds/ui/tabs/define'),
  'ds-text-input': () => import('@acme-ds/ui/text-input/define'),
  'ds-textarea': () => import('@acme-ds/ui/textarea/define'),
  'ds-tooltip': () => import('@acme-ds/ui/tooltip/define'),
};

/** Elements used in the persistent docs shell, overview, and catalog index. */
const SHELL_TAGS = [
  'ds-alert',
  'ds-badge',
  'ds-button',
  'ds-card',
  'ds-link',
  'ds-sidebar',
  'ds-tabs',
  'ds-text-input',
] as const;

/** Extra non-shell elements rendered inside another component page's live demo. */
const DEMO_DEPENDENCIES: Record<string, readonly string[]> = {
  'ds-button': ['ds-tooltip'],
  'ds-data-table': ['ds-pagination'],
  'ds-pagination': ['ds-select'],
};

const requestedTags = new Set<string>();

export function registerComponentElement(tagName: string): void {
  if (typeof customElements === 'undefined') {
    return;
  }

  const tags = [tagName, ...(DEMO_DEPENDENCIES[tagName] ?? [])];
  for (const tag of tags) {
    if (requestedTags.has(tag)) {
      continue;
    }
    const loader = COMPONENT_LOADERS[tag];
    if (!loader) {
      continue;
    }
    requestedTags.add(tag);
    void loader();
  }
}

export function registerShellElements(): void {
  for (const tag of SHELL_TAGS) {
    registerComponentElement(tag);
  }
}

export function registerElementsForPath(pathname: string): void {
  const match = /\/components\/(ds-[a-z0-9-]+)(?:\/|$)/.exec(pathname);
  if (match?.[1]) {
    registerComponentElement(match[1]);
  }
}
