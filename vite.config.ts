import { resolve } from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import { tanstackRouter } from '@tanstack/router-plugin/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    tailwindcss(),
    tanstackRouter({
      target: 'react',
      autoCodeSplitting: true,
    }),
    react(),
  ],
  esbuild: {
    drop: ['console', 'debugger'],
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
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          // Vendor chunks
          'react-vendor': ['react', 'react-dom'],
          'router-vendor': ['@tanstack/react-router'],
          'firebase-vendor': [
            'firebase/app',
            'firebase/auth',
            'firebase/firestore',
            'firebase/storage',
            'firebase/analytics',
          ],
          'ui-vendor': [
            'lucide-react',
            'react-i18next',
            'i18next',
            'i18next-browser-languagedetector',
            'i18next-http-backend',
          ],
          'form-vendor': ['@tanstack/react-form'],
          'date-vendor': ['date-fns'],
          'sentry-vendor': ['@sentry/react'],

          // Feature chunks
          'auth-features': [
            'src/contexts/auth/auth-context.tsx',
            'src/services/auth/auth-service.ts',
            'src/components/forms/auth/login-form.tsx',
            'src/components/forms/auth/register-form.tsx',
            'src/components/forms/auth/forgot-password-form.tsx',
            'src/components/forms/auth/email-verification-banner.tsx',
          ],
          'feedback-features': [
            'src/components/feedback/feedback-list.tsx',
            'src/components/feedback/feedback-detail-modal.tsx',
            'src/components/forms/feedback/feedback-form.tsx',
            'src/services/feedback/feedback-service.ts',
          ],
          'upload-features': [
            'src/components/common/file-upload.tsx',
            'src/services/file-upload/file-upload-service.ts',
            'src/utils/file-validation.ts',
            'src/services/security/malware-scanner.ts',
          ],
          'gdpr-features': [
            'src/components/banners/cookie-banner.tsx',
            'src/components/banners/privacy-settings.tsx',
            'src/services/gdpr/gdpr-service.ts',
          ],
          'vehicle-features': [
            'src/services/vehicles/vehicles-service.ts',
            'src/components/pages/marketplace/vehicles-market-page.tsx',
            'src/components/pages/marketplace/my-vehicles-page.tsx',
            'src/components/pages/marketplace/edit-vehicle-page.tsx',
          ],
          'job-features': [
            'src/services/jobs/jobs-service.ts',
            'src/components/pages/marketplace/jobs-page.tsx',
            'src/components/pages/marketplace/my-jobs-page.tsx',
          ],
        },
      },
    },
    // Increase chunk size warning limit
    chunkSizeWarningLimit: 1000,
    // Enable source maps for production debugging
    sourcemap: process.env.NODE_ENV !== 'production',
  },
  // Performance optimizations
  optimizeDeps: {
    include: [
      'react',
      'react-dom',
      '@tanstack/react-router',
      'firebase/app',
      'firebase/auth',
      'firebase/firestore',
      'lucide-react',
      'react-i18next',
      'date-fns',
    ],
  },
});
