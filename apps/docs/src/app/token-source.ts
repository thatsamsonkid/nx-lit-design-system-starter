import tokensCss from '@acme-ds/tokens/tokens.css?raw';

export interface DesignToken {
  name: string;
  value: string;
}

export function readDesignTokens(css = tokensCss): DesignToken[] {
  const tokens = new Map<string, string>();
  const pattern = /(--ds-[a-z0-9-]+)\s*:\s*([^;]+);/g;

  for (const match of css.matchAll(pattern)) {
    const name = match[1];
    const value = match[2]?.trim();
    if (name && value && !tokens.has(name)) {
      tokens.set(name, value);
    }
  }

  return [...tokens.entries()].map(([name, value]) => ({ name, value }));
}
