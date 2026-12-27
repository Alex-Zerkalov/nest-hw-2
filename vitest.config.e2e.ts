import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    globalSetup: './test/global-setup.ts',
    // Має збігатися з TEST_DB_NAME у test/global-setup.ts
    env: { DB_NAME: 'cinema_test' },
  },
});
