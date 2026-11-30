import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    testTimeout: 15000,
    setupFiles: ['./vitest.setup.js'],
    include: ['tests/**/*.test.{js,jsx}'],
    restoreMocks: true,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json-summary'],
      include: ['src/**/*.{js,jsx}', 'api/**/*.js'],
      exclude: ['src/main.jsx', 'src/App.jsx'],
      thresholds: {
        lines: 90,
        branches: 80,
        functions: 88,
        statements: 90,
      },
    },
  },
});
