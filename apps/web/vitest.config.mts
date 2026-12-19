import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  test: {
    environment: 'node',
  },
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
      '@fitverse/core': path.resolve(import.meta.dirname, '../../packages/core/src/index.ts'),
      '@fitverse/design-system': path.resolve(import.meta.dirname, '../../packages/design-system/src/index.ts'),
    },
  },
});
