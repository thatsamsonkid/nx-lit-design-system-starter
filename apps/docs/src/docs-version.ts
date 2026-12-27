export interface DocsVersionEntry {
  id: string;
  label: string;
  branch: string;
}

declare const __DOCS_VERSION__: string;
declare const __DOCS_DEFAULT_VERSION__: string;
declare const __DOCS_SITE_BASE_PATH__: string;
declare const __DOCS_VERSIONS__: DocsVersionEntry[];

export const docsVersion = __DOCS_VERSION__;
export const docsDefaultVersion = __DOCS_DEFAULT_VERSION__;
export const docsSiteBasePath = __DOCS_SITE_BASE_PATH__;
export const docsVersions = __DOCS_VERSIONS__;

export function docsVersionHref(versionId: string): string {
  return `${docsSiteBasePath}${versionId}/`;
}

export function docsDefaultVersionHref(): string {
  return docsVersionHref(docsDefaultVersion);
}

export function docsDefaultVersionLabel(): string {
  return (
    docsVersions.find((version) => version.id === docsDefaultVersion)?.label ??
    docsDefaultVersion
  );
}

export function isLatestDocsVersion(): boolean {
  return docsVersion === docsDefaultVersion;
}
