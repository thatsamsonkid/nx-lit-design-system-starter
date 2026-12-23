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
