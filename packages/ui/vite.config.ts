import { spawnSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig, type Plugin } from 'vite';

function emitDeclarations(): Plugin {
  return {
    name: 'emit-declarations',
    apply: 'build',
    closeBundle() {
      rmSync(resolve(import.meta.dirname, 'tsconfig.lib.tsbuildinfo'), { force: true });
      const result = spawnSync(
        'pnpm',
        ['exec', 'tsc', '-p', 'tsconfig.lib.json', '--emitDeclarationOnly', '--pretty', 'false'],
        { stdio: 'inherit', cwd: import.meta.dirname },
      );
      if (result.status !== 0) {
        throw new Error('TypeScript declaration emit failed');
      }
    },
  };
}

export default defineConfig({
  plugins: [emitDeclarations()],
  build: {
    lib: {
      entry: {
        index: resolve(import.meta.dirname, 'src/index.ts'),
        'button/ds-button': resolve(import.meta.dirname, 'src/button/ds-button.ts'),
        'button/define': resolve(import.meta.dirname, 'src/button/define.ts'),
        'link/ds-link': resolve(import.meta.dirname, 'src/link/ds-link.ts'),
        'link/define': resolve(import.meta.dirname, 'src/link/define.ts'),
        'badge/ds-badge': resolve(import.meta.dirname, 'src/badge/ds-badge.ts'),
        'badge/define': resolve(import.meta.dirname, 'src/badge/define.ts'),
        'text-input/ds-text-input': resolve(
          import.meta.dirname,
          'src/text-input/ds-text-input.ts',
        ),
        'text-input/define': resolve(import.meta.dirname, 'src/text-input/define.ts'),
        'textarea/ds-textarea': resolve(import.meta.dirname, 'src/textarea/ds-textarea.ts'),
        'textarea/index': resolve(import.meta.dirname, 'src/textarea/index.ts'),
        'textarea/define': resolve(import.meta.dirname, 'src/textarea/define.ts'),
        'checkbox/ds-checkbox': resolve(import.meta.dirname, 'src/checkbox/ds-checkbox.ts'),
        'checkbox/define': resolve(import.meta.dirname, 'src/checkbox/define.ts'),
        'switch/ds-switch': resolve(import.meta.dirname, 'src/switch/ds-switch.ts'),
        'switch/define': resolve(import.meta.dirname, 'src/switch/define.ts'),
        'alert/ds-alert': resolve(import.meta.dirname, 'src/alert/ds-alert.ts'),
        'alert/define': resolve(import.meta.dirname, 'src/alert/define.ts'),
        'card/ds-card': resolve(import.meta.dirname, 'src/card/ds-card.ts'),
        'card/define': resolve(import.meta.dirname, 'src/card/define.ts'),
        'radio-group/index': resolve(import.meta.dirname, 'src/radio-group/index.ts'),
        'radio-group/define': resolve(import.meta.dirname, 'src/radio-group/define.ts'),
        'progress/ds-progress': resolve(import.meta.dirname, 'src/progress/ds-progress.ts'),
        'progress/define': resolve(import.meta.dirname, 'src/progress/define.ts'),
        'spinner/ds-spinner': resolve(import.meta.dirname, 'src/spinner/ds-spinner.ts'),
        'spinner/define': resolve(import.meta.dirname, 'src/spinner/define.ts'),
        'counter/ds-counter': resolve(import.meta.dirname, 'src/counter/ds-counter.ts'),
        'counter/define': resolve(import.meta.dirname, 'src/counter/define.ts'),
        'accordion/index': resolve(import.meta.dirname, 'src/accordion/index.ts'),
        'accordion/define': resolve(import.meta.dirname, 'src/accordion/define.ts'),
        'list/index': resolve(import.meta.dirname, 'src/list/index.ts'),
        'list/define': resolve(import.meta.dirname, 'src/list/define.ts'),
        'tabs/index': resolve(import.meta.dirname, 'src/tabs/index.ts'),
        'tabs/define': resolve(import.meta.dirname, 'src/tabs/define.ts'),
        'modal/ds-modal': resolve(import.meta.dirname, 'src/modal/ds-modal.ts'),
        'modal/define': resolve(import.meta.dirname, 'src/modal/define.ts'),
        'drawer/ds-drawer': resolve(import.meta.dirname, 'src/drawer/ds-drawer.ts'),
        'drawer/define': resolve(import.meta.dirname, 'src/drawer/define.ts'),
        'tooltip/ds-tooltip': resolve(import.meta.dirname, 'src/tooltip/ds-tooltip.ts'),
        'tooltip/define': resolve(import.meta.dirname, 'src/tooltip/define.ts'),
        'select/index': resolve(import.meta.dirname, 'src/select/index.ts'),
        'select/define': resolve(import.meta.dirname, 'src/select/define.ts'),
        'date-picker/ds-date-picker': resolve(
          import.meta.dirname,
          'src/date-picker/ds-date-picker.ts',
        ),
        'date-picker/define': resolve(import.meta.dirname, 'src/date-picker/define.ts'),
        'calendar/ds-calendar': resolve(import.meta.dirname, 'src/calendar/ds-calendar.ts'),
        'calendar/define': resolve(import.meta.dirname, 'src/calendar/define.ts'),
        'pagination/ds-pagination': resolve(
          import.meta.dirname,
          'src/pagination/ds-pagination.ts',
        ),
        'pagination/define': resolve(import.meta.dirname, 'src/pagination/define.ts'),
        'sidebar/ds-sidebar': resolve(import.meta.dirname, 'src/sidebar/ds-sidebar.ts'),
        'sidebar/define': resolve(import.meta.dirname, 'src/sidebar/define.ts'),
        'carousel/ds-carousel': resolve(import.meta.dirname, 'src/carousel/ds-carousel.ts'),
        'carousel/define': resolve(import.meta.dirname, 'src/carousel/define.ts'),
        'data-table/ds-data-table': resolve(
          import.meta.dirname,
          'src/data-table/ds-data-table.ts',
        ),
        'data-table/define': resolve(import.meta.dirname, 'src/data-table/define.ts'),
      },
      formats: ['es'],
    },
    sourcemap: true,
    minify: false,
    emptyOutDir: true,
    rolldownOptions: {
      external: [/^lit(?:\/|$)/, /^@lit(?:\/|$)/, /^@tanstack(?:\/|$)/],
      output: {
        preserveModules: true,
        preserveModulesRoot: 'src',
        entryFileNames: '[name].js',
      },
    },
  },
});
