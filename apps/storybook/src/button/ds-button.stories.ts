import { html } from 'lit';
import { expect } from 'storybook/test';
import type { Meta, StoryObj } from '@storybook/web-components-vite';

interface ButtonArgs {
  variant: 'primary' | 'secondary' | 'ghost';
  size: 'sm' | 'md' | 'lg';
  type: 'button' | 'submit' | 'reset';
  disabled: boolean;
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
    >
      ${args['default-slot'] ?? 'Button'}
    </ds-button>
  `,
  args: {
    variant: 'primary',
    size: 'md',
    type: 'button',
    disabled: false,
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

export const DarkTheme: Story = {
  args: {
    'default-slot': 'Dark theme',
  },
  globals: {
    theme: 'dark',
  },
};
