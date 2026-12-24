import { listComponentPageTags } from './app/cem';

export function docsPrerenderRoutes(): string[] {
  return [
    '/',
    '/tokens',
    '/components',
    ...listComponentPageTags().map((tagName) => `/components/${tagName}`),
    '/404.html',
  ];
}
