import { html } from 'lit';
import { expect } from 'storybook/test';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import type { DsPagination } from '@acme-ds/ui/pagination';

interface PaginationArgs {
  page: number;
  totalPages: number;
  siblingCount: number;
  boundaryCount: number;
  showEdges: boolean;
  disabled: boolean;
  compact: boolean;
  label: string;
}

const meta = {
  title: 'Components/Pagination',
  component: 'ds-pagination',
  render: (args) => html`
    <ds-pagination
      page=${args.page ?? 1}
      total-pages=${args.totalPages ?? 10}
      sibling-count=${args.siblingCount ?? 1}
      boundary-count=${args.boundaryCount ?? 1}
      label=${args.label ?? 'Pagination'}
      ?show-edges=${Boolean(args.showEdges)}
      ?disabled=${Boolean(args.disabled)}
      ?compact=${Boolean(args.compact)}
    ></ds-pagination>
  `,
  args: {
    page: 1,
    totalPages: 10,
    siblingCount: 1,
    boundaryCount: 1,
    showEdges: false,
    disabled: false,
    compact: false,
    label: 'Pagination',
  },
  parameters: {
    a11y: {
      test: 'error',
    },
    docs: {
      description: {
        component:
          'Navigation landmark with native page buttons, ellipsis windowing, and optional compact, summary, and page-size slots. `ds-page-change` reports `page` and `previousPage`.',
      },
    },
  },
} satisfies Meta<PaginationArgs>;

export default meta;
type Story = StoryObj<PaginationArgs>;

export const Default: Story = {
  play: async ({ canvasElement, userEvent }) => {
    const host = canvasElement.querySelector('ds-pagination') as DsPagination | null;
    if (!host) {
      throw new Error('ds-pagination did not render');
    }
    const next = host.shadowRoot?.querySelector('button[data-pagination="next"]');
    if (!(next instanceof HTMLButtonElement)) {
      throw new Error('next button missing');
    }
    await userEvent.click(next);
    await expect(host.page).toBe(2);
    const current = host.shadowRoot?.querySelector('[aria-current="page"]');
    await expect(current?.textContent?.trim()).toBe('2');
  },
};

export const EllipsisWindowing: Story = {
  args: { page: 8, totalPages: 20 },
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector('ds-pagination') as DsPagination | null;
    if (!host) {
      throw new Error('ds-pagination did not render');
    }
    const ellipsis = host.shadowRoot?.querySelectorAll('.ellipsis') ?? [];
    await expect(ellipsis.length).toBeGreaterThan(0);
    await expect(ellipsis[0]?.getAttribute('aria-hidden')).toBe('true');
  },
};

export const ShowEdges: Story = {
  args: { page: 4, totalPages: 12, showEdges: true },
};

export const WithSlots: Story = {
  render: () => html`
    <ds-pagination page="3" total-pages="12" show-edges>
      <span slot="summary">Showing 41–60 of 240</span>
      <ds-select slot="page-size" value="20">
        <span slot="label">Rows per page</span>
        <ds-option value="20">20</ds-option>
        <ds-option value="50">50</ds-option>
      </ds-select>
    </ds-pagination>
  `,
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector('ds-pagination') as DsPagination | null;
    if (!host) {
      throw new Error('ds-pagination did not render');
    }
    await expect(host.querySelector('[slot="summary"]')?.textContent).toContain(
      'Showing 41–60 of 240',
    );
    await expect(host.querySelector('ds-select')).toBeTruthy();
  },
};

export const Compact: Story = {
  args: { page: 3, totalPages: 9, compact: true },
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector('ds-pagination') as DsPagination | null;
    if (!host) {
      throw new Error('ds-pagination did not render');
    }
    await expect(host.shadowRoot?.querySelector('.compact-readout')?.textContent).toContain(
      'Page 3 of 9',
    );
  },
};

export const Disabled: Story = {
  args: { page: 2, totalPages: 6, disabled: true, showEdges: true },
};

export const DarkTheme: Story = {
  args: { page: 5, totalPages: 10, showEdges: true },
  globals: { theme: 'dark' },
};
