import { html } from 'lit';
import { expect } from 'storybook/test';
import type { Meta, StoryObj } from '@storybook/web-components-vite';

interface ButtonArgs {
  variant: 'primary' | 'secondary' | 'ghost';
  size: 'sm' | 'md' | 'lg';
  type: 'button' | 'submit' | 'reset';
  disabled: boolean;
  focusableWhenDisabled: boolean;
  toggle: boolean;
  pressed: boolean;
  'default-slot': string;
}

const meta = {
  title: 'Components/Button',
  component: 'ds-button',
  render: (args) => html`
    <ds-button
      variant=${args.variant ?? 'primary'}
      size=${args.size ?? 'md'}
      type=${args.type ?? 'button'}
      ?disabled=${Boolean(args.disabled)}
      ?focusable-when-disabled=${Boolean(args.focusableWhenDisabled)}
      ?toggle=${Boolean(args.toggle)}
      ?pressed=${Boolean(args.pressed)}
    >
      ${args['default-slot'] ?? 'Button'}
    </ds-button>
  `,
  args: {
    variant: 'primary',
    size: 'md',
    type: 'button',
    disabled: false,
    focusableWhenDisabled: false,
    toggle: false,
    pressed: false,
    'default-slot': 'Button',
  },
} satisfies Meta<ButtonArgs>;

export default meta;
type Story = StoryObj<ButtonArgs>;

async function countPresses(
  canvasElement: HTMLElement,
  activate: (button: HTMLElement) => Promise<void>,
): Promise<number> {
  const host = canvasElement.querySelector('ds-button');
  if (!(host instanceof HTMLElement)) {
    throw new Error('ds-button did not render');
  }

  let presses = 0;
  const onPress = () => {
    presses += 1;
  };
  host.addEventListener('ds-press', onPress);

  const button = host.shadowRoot?.querySelector('button');
  if (!(button instanceof HTMLButtonElement)) {
    throw new Error('native button missing from shadow root');
  }

  await activate(button);
  host.removeEventListener('ds-press', onPress);
  return presses;
}

export const Primary: Story = {
  args: {
    'default-slot': 'Primary',
  },
  play: async ({ canvasElement, userEvent }) => {
    const host = canvasElement.querySelector('ds-button');
    if (!(host instanceof HTMLElement)) {
      throw new Error('ds-button did not render');
    }
    const button = host.shadowRoot?.querySelector('button');
    if (!(button instanceof HTMLButtonElement)) {
      throw new Error('native button missing from shadow root');
    }
    await expect(button).toBeVisible();
    await expect(host.textContent?.trim()).toBe('Primary');

    const clickPresses = await countPresses(canvasElement, async (nativeButton) => {
      await userEvent.click(nativeButton);
    });
    await expect(clickPresses).toBe(1);

    const keyboardPresses = await countPresses(canvasElement, async (nativeButton) => {
      nativeButton.focus();
      await userEvent.keyboard('{Enter}');
      await userEvent.keyboard(' ');
    });
    await expect(keyboardPresses).toBe(2);
  },
};

export const Secondary: Story = {
  args: {
    variant: 'secondary',
    'default-slot': 'Secondary',
  },
};

export const Ghost: Story = {
  args: {
    variant: 'ghost',
    'default-slot': 'Ghost',
  },
};

export const Small: Story = {
  args: {
    size: 'sm',
    'default-slot': 'Small',
  },
};

export const Large: Story = {
  args: {
    size: 'lg',
    'default-slot': 'Large',
  },
};

export const Disabled: Story = {
  args: {
    disabled: true,
    'default-slot': 'Disabled',
  },
  play: async ({ canvasElement, userEvent }) => {
    const presses = await countPresses(canvasElement, async (nativeButton) => {
      await userEvent.click(nativeButton);
      nativeButton.focus();
      await userEvent.keyboard('{Enter}');
      await userEvent.keyboard(' ');
    });
    await expect(presses).toBe(0);
  },
};

export const FocusableDisabled: Story = {
  render: () => html`
    <ds-tooltip content="Available after the form is saved">
      <ds-button disabled focusable-when-disabled>Publish</ds-button>
    </ds-tooltip>
  `,
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector('ds-button');
    const tooltip = canvasElement.querySelector('ds-tooltip') as
      | (HTMLElement & { open: boolean; show: () => void })
      | null;
    if (!(host instanceof HTMLElement) || !tooltip) {
      throw new Error('focusable disabled story did not render');
    }
    const button = host.shadowRoot?.querySelector('button');
    if (!(button instanceof HTMLButtonElement)) {
      throw new Error('native button missing from shadow root');
    }
    await expect(button.disabled).toBe(false);
    await expect(button.getAttribute('aria-disabled')).toBe('true');
    button.focus();
    await expect(tooltip.open).toBe(true);
    const presses = await countPresses(canvasElement, async (nativeButton) => {
      nativeButton.click();
    });
    await expect(presses).toBe(0);
  },
};

export const DarkTheme: Story = {
  args: {
    'default-slot': 'Dark theme',
  },
  globals: {
    theme: 'dark',
  },
};

export const Toggle: Story = {
  render: () => html`
    <div style="display: flex; flex-wrap: wrap; gap: 0.75rem; align-items: center;">
      <ds-button>Default</ds-button>
      <ds-button toggle>Toggle</ds-button>
      <ds-button toggle pressed>Pressed</ds-button>
      <ds-button variant="secondary" toggle>Secondary</ds-button>
      <ds-button variant="secondary" toggle pressed>Secondary pressed</ds-button>
      <ds-button variant="ghost" toggle>Ghost</ds-button>
      <ds-button variant="ghost" toggle pressed>Ghost pressed</ds-button>
    </div>
  `,
  play: async ({ canvasElement, userEvent }) => {
    const buttons = [...canvasElement.querySelectorAll('ds-button')];
    await expect(buttons).toHaveLength(7);

    const standard = buttons[0];
    const toggle = buttons[1];
    const pressed = buttons[2];
    if (!(standard instanceof HTMLElement) || !(toggle instanceof HTMLElement) || !(pressed instanceof HTMLElement)) {
      throw new Error('toggle story buttons missing');
    }

    const standardNative = standard.shadowRoot?.querySelector('button');
    const toggleNative = toggle.shadowRoot?.querySelector('button');
    const pressedNative = pressed.shadowRoot?.querySelector('button');
    if (
      !(standardNative instanceof HTMLButtonElement) ||
      !(toggleNative instanceof HTMLButtonElement) ||
      !(pressedNative instanceof HTMLButtonElement)
    ) {
      throw new Error('native button missing from shadow root');
    }

    await expect(standardNative.hasAttribute('aria-pressed')).toBe(false);
    await expect(toggleNative.getAttribute('aria-pressed')).toBe('false');
    await expect(pressedNative.getAttribute('aria-pressed')).toBe('true');

    const pressedEvents: boolean[] = [];
    toggle.addEventListener('ds-press', (event) => {
      pressedEvents.push((event as CustomEvent<{ pressed?: boolean }>).detail.pressed === true);
    });
    await userEvent.click(toggleNative);
    await expect(toggleNative.getAttribute('aria-pressed')).toBe('true');
    await expect(pressedEvents).toEqual([true]);
  },
};
