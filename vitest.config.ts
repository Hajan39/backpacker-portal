import { resolve } from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  test: {
    watch: false,
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    css: true,
    exclude: [
      '**/node_modules/**',
      '**/dist/**',
      '**/tests/e2e/**',
      '**/*.config.*',
      '**/*.d.ts',
    ],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      exclude: [
        'node_modules/',
        'src/test/',
        '**/*.d.ts',
        '**/*.config.*',
        '**/dist/',
        '**/coverage/',
        '**/tests/e2e/**',
      ],
    },
  },
  resolve: {
    alias: {
      '@ui': resolve(__dirname, 'src/components/ui'),
      '@forms': resolve(__dirname, 'src/components/forms'),
      '@banners': resolve(__dirname, 'src/components/banners'),
      '@layout': resolve(__dirname, 'src/components/layout'),
      '@common': resolve(__dirname, 'src/components/common'),
      '@seo': resolve(__dirname, 'src/components/seo'),
      '@feedback': resolve(__dirname, 'src/components/feedback'),
      '@jobs': resolve(__dirname, 'src/components/jobs'),
      '@vehicles': resolve(__dirname, 'src/components/vehicles'),
      '@hooks': resolve(__dirname, 'src/hooks'),
      '@lib': resolve(__dirname, 'src/lib'),
      '@services': resolve(__dirname, 'src/services'),
      '@types': resolve(__dirname, 'src/types'),
      '@utils': resolve(__dirname, 'src/utils'),
      '@assets': resolve(__dirname, 'src/assets'),
      '@components': resolve(__dirname, 'src/components'),
      '@pages': resolve(__dirname, 'src/components/pages'),
      '@routes': resolve(__dirname, 'src/routes'),
      '@contexts': resolve(__dirname, 'src/contexts'),
      '@': resolve(__dirname, 'src'),
    },
  },
});
