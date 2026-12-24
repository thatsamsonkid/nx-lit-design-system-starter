import { Component, computed, input } from '@angular/core';

export interface InlineCodeSegment {
  text: string;
  code: boolean;
}

/** Split Markdown-style `code` spans without using innerHTML. */
export function parseInlineCode(value: string | undefined): InlineCodeSegment[] {
  const text = value ?? '';
  const segments: InlineCodeSegment[] = [];
  const pattern = /`([^`]+)`/g;
  let lastIndex = 0;

  for (const match of text.matchAll(pattern)) {
    const index = match.index ?? 0;
    if (index > lastIndex) {
      segments.push({ text: text.slice(lastIndex, index), code: false });
    }
    segments.push({ text: match[1] ?? '', code: true });
    lastIndex = index + match[0].length;
  }

  if (lastIndex < text.length) {
    segments.push({ text: text.slice(lastIndex), code: false });
  }

  return segments.length > 0 ? segments : [{ text: '', code: false }];
}

@Component({
  selector: 'docs-inline-code',
  template: `
    @for (segment of segments(); track $index) {
      @if (segment.code) {
        <code>{{ segment.text }}</code>
      } @else {
        {{ segment.text }}
      }
    }
  `,
  styles: `
    :host {
      display: inline;
    }
  `,
})
export class DocsInlineCode {
  readonly text = input('');
  protected readonly segments = computed(() => parseInlineCode(this.text()));
}
