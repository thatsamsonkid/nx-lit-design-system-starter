/// <reference types="vite/client" />

declare module '*.css?raw' {
  const content: string;
  export default content;
}

declare const __DOCS_VERSION__: string;
declare const __DOCS_DEFAULT_VERSION__: string;
declare const __DOCS_SITE_BASE_PATH__: string;
declare const __DOCS_VERSIONS__: Array<{
  id: string;
  label: string;
  branch: string;
}>;
