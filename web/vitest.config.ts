import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    environmentMatchGlobs: [['src/app/**/*.test.tsx', 'jsdom']],
    testTimeout: 10000,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'lcov', 'html'],
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/**/*.d.ts', 'src/**/*.test.ts', 'src/**/*.test.tsx'],
      thresholds: {
        lines: 85,
        functions: 70,
        statements: 85,
        branches: 85,
        perFile: false,
      },
    },
  },
  resolve: {
    alias: {
      '@': './src',
    },
  },
});
