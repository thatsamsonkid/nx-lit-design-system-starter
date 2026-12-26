import customElementsManifest from '@acme-ds/ui/custom-elements.json';

export interface CemAttribute {
  name: string;
  description?: string;
  type?: { text?: string };
  default?: string;
}

export interface CemMember {
  kind: string;
  name: string;
  description?: string;
  type?: { text?: string };
  default?: string;
  attribute?: string;
}

export interface CemEvent {
  name: string;
  description?: string;
  type?: { text?: string };
}

export interface CemSlot {
  name: string;
  description?: string;
}

export interface CemCssPart {
  name: string;
  description?: string;
}

export interface CemCssProperty {
  name: string;
  description?: string;
}

export interface CemDeclaration {
  kind: string;
  name: string;
  tagName?: string;
  description?: string;
  attributes?: CemAttribute[];
  members?: CemMember[];
  events?: CemEvent[];
  slots?: CemSlot[];
  cssParts?: CemCssPart[];
  cssProperties?: CemCssProperty[];
}

interface CemModule {
  declarations?: CemDeclaration[];
}

interface CemManifest {
  modules?: CemModule[];
}

export function getCustomElementDeclaration(tagName: string): CemDeclaration {
  const manifest = customElementsManifest as CemManifest;
  for (const module of manifest.modules ?? []) {
    for (const declaration of module.declarations ?? []) {
      if (declaration.tagName === tagName) {
        return declaration;
      }
    }
  }

  throw new Error(`No custom element declaration found for <${tagName}>.`);
}

export function getPublicProperties(declaration: CemDeclaration): CemMember[] {
  return (declaration.members ?? []).filter((member) => member.kind === 'field');
}

export function listCustomElementDeclarations(): CemDeclaration[] {
  const manifest = customElementsManifest as CemManifest;
  const declarations: CemDeclaration[] = [];
  for (const module of manifest.modules ?? []) {
    for (const declaration of module.declarations ?? []) {
      if (declaration.tagName) {
        declarations.push(declaration);
      }
    }
  }
  return declarations.sort((left, right) =>
    (left.tagName ?? '').localeCompare(right.tagName ?? ''),
  );
}

/** Child tags documented on a parent component page. */
export const CHILD_TAG_PARENT: Record<string, string> = {
  'ds-accordion-item': 'ds-accordion',
  'ds-list-item': 'ds-list',
  'ds-radio': 'ds-radio-group',
  'ds-option': 'ds-select',
  'ds-option-group': 'ds-select',
  'ds-tab': 'ds-tabs',
  'ds-tab-panel': 'ds-tabs',
};

export const PARENT_CHILD_TAGS: Record<string, string[]> = {
  'ds-accordion': ['ds-accordion-item'],
  'ds-list': ['ds-list-item'],
  'ds-radio-group': ['ds-radio'],
  'ds-select': ['ds-option', 'ds-option-group'],
  'ds-tabs': ['ds-tab', 'ds-tab-panel'],
};

/** Seven form-control families with `@acme-ds/ui-angular` directives. */
export const SIGNAL_FORMS_TAGS = new Set([
  'ds-checkbox',
  'ds-counter',
  'ds-date-picker',
  'ds-radio-group',
  'ds-select',
  'ds-switch',
  'ds-text-input',
  'ds-textarea',
]);

/** Typed child directives that are not themselves Signal Forms controls. */
export const CHILD_DIRECTIVE_TAGS = new Set([
  'ds-radio',
  'ds-option',
  'ds-option-group',
]);

/** Non-form Angular directives for interactive custom elements. */
export const ANGULAR_DIRECTIVE_TAGS = new Set([
  'ds-carousel',
  'ds-data-table',
  'ds-pagination',
  'ds-sidebar',
]);

export function componentDocPath(tagName: string): string {
  const pageTag = CHILD_TAG_PARENT[tagName] ?? tagName;
  return `/components/${pageTag}`;
}

export function listComponentPageTags(): string[] {
  const pages = new Set<string>();
  for (const declaration of listCustomElementDeclarations()) {
    const tagName = declaration.tagName;
    if (!tagName) {
      continue;
    }
    pages.add(CHILD_TAG_PARENT[tagName] ?? tagName);
  }
  return [...pages].sort((left, right) => left.localeCompare(right));
}

export function angularWrapperStatus(
  tagName: string,
): 'Signal Forms directive' | 'Angular directive' | 'Custom element' {
  if (SIGNAL_FORMS_TAGS.has(tagName)) {
    return 'Signal Forms directive';
  }
  if (CHILD_DIRECTIVE_TAGS.has(tagName) || ANGULAR_DIRECTIVE_TAGS.has(tagName)) {
    return 'Angular directive';
  }
  return 'Custom element';
}

export function firstSentence(description: string | undefined): string {
  const text = (description ?? '').trim();
  if (!text) {
    return '';
  }
  const paragraph = text.split('\n\n')[0] ?? text;
  return paragraph.replace(/\s+/g, ' ').trim();
}
