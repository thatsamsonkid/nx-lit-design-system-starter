import { afterEach, describe, expect, test } from 'vitest';
import { FloatingSession } from './floating.js';

describe('FloatingSession', () => {
  const nodes: HTMLElement[] = [];

  afterEach(() => {
    for (const node of nodes.splice(0)) {
      node.remove();
    }
  });

  function createPair(): { anchor: HTMLElement; floating: HTMLElement } {
    const anchor = document.createElement('button');
    anchor.type = 'button';
    anchor.textContent = 'Anchor';
    const floating = document.createElement('div');
    floating.style.position = 'fixed';
    floating.style.width = '120px';
    floating.style.height = '40px';
    document.body.append(anchor, floating);
    nodes.push(anchor, floating);
    return { anchor, floating };
  }

  test('coalesces burst scroll and resize events into one animation frame and cancels on stop', async () => {
    const { anchor, floating } = createPair();
    const session = new FloatingSession();
    let updates = 0;

    session.start(anchor, floating, 'bottom', () => {
      updates += 1;
    });
    expect(updates).toBe(1);

    for (let index = 0; index < 10; index += 1) {
      document.dispatchEvent(new Event('scroll'));
      window.dispatchEvent(new Event('resize'));
    }
    expect(updates).toBe(1);

    await new Promise<void>((resolve) => {
      requestAnimationFrame(() => resolve());
    });
    expect(updates).toBe(2);

    document.dispatchEvent(new Event('scroll'));
    session.stop();
    await new Promise<void>((resolve) => {
      requestAnimationFrame(() => resolve());
    });
    expect(updates).toBe(2);
  });
});
