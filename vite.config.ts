import { fileURLToPath, URL } from 'node:url';

import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

import { API_BASE_URL } from './src/api/constants.ts';

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  devtools: mode === 'test' ? false : { apply: 'serve' },
  plugins: [react()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  test: {
    environment: 'jsdom',
    environmentOptions: {
      // Match the origin of the API requests intercepted by MSW.
      jsdom: { url: API_BASE_URL },
    },
    setupFiles: ['./src/test/setup.ts'],
    globals: false,
  },
}));
