import { resolve } from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import { tanstackRouter } from '@tanstack/router-plugin/vite';
import react from '@vitejs/plugin-react';
import preload from 'vite-plugin-preload';
import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig } from 'vite';
import vike from 'vike/plugin';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);

// https://vitejs.dev/config/
const isSSR = process.env.BUILD_SSR === 'true';

export default defineConfig({
  plugins: [
    !isSSR && tailwindcss(),
    tanstackRouter({
      target: 'react',
      autoCodeSplitting: true,
    }),
    react(),
    vike(),
    !isSSR && preload(),
    !isSSR && VitePWA({
      registerType: 'autoUpdate',
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,webp}'],
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-cache',
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 60 * 60 * 24 * 365, // 1 year
              },
            },
          },
          {
            urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-static-cache',
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 60 * 60 * 24 * 365, // 1 year
              },
            },
          },
          {
            urlPattern: /\.(?:png|gif|jpg|jpeg|svg|webp)$/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'images-cache',
              expiration: {
                maxEntries: 50,
                maxAgeSeconds: 60 * 60 * 24 * 30, // 30 days
              },
            },
          },
        ],
      },
      manifest: {
        name: 'Backpacker Portal',
        short_name: 'Backpacker',
        description: 'Connect with fellow travelers worldwide. Find travel jobs, buy/sell vehicles, and join our global backpacker community.',
        theme_color: '#0f766e',
        background_color: '#ffffff',
        display: 'standalone',
        icons: [
          {
            src: '/favicon.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: '/favicon.png',
            sizes: '512x512',
            type: 'image/png',
          },
        ],
      },
    }),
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
      output: process.env.BUILD_SSR === 'true' ? {} : {
        manualChunks: {
          // Critical vendor chunks (loaded first)
          'react-vendor': ['react', 'react-dom'],
          'router-vendor': ['@tanstack/react-router'],
          'ui-vendor': [
            'lucide-react',
            'react-i18next',
            'i18next',
            'i18next-browser-languagedetector',
            'i18next-http-backend',
          ],

          // High-priority vendor chunks
          'form-vendor': ['@tanstack/react-form'],
          'date-vendor': ['date-fns'],

          // Lower-priority vendor chunks (lazy loaded)
          'firebase-vendor': [
            'firebase/app',
            'firebase/auth',
            'firebase/firestore',
            'firebase/storage',
            'firebase/analytics',
          ],
          'sentry-vendor': ['@sentry/react'],

          // Feature chunks (lazy loaded)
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
        // Optimize chunk loading order
        chunkFileNames: (chunkInfo) => {
          // Critical chunks get higher priority
          if (chunkInfo.name?.includes('react-vendor') ||
            chunkInfo.name?.includes('router-vendor') ||
            chunkInfo.name?.includes('ui-vendor') ||
            chunkInfo.name?.includes('auth-features')) {
            return 'assets/[name]-[hash].js';
          }
          return 'assets/[name]-[hash].js';
        },
      },
    },
    // Increase chunk size warning limit
    chunkSizeWarningLimit: 1000,
    // Enable source maps for production debugging
    sourcemap: process.env.NODE_ENV !== 'production',
    // Additional optimizations
    minify: 'terser',
    terserOptions: {
      compress: {
        drop_console: true,
        drop_debugger: true,
        pure_funcs: ['console.log', 'console.info', 'console.debug'],
      },
    },
    // CSS optimizations
    cssCodeSplit: true,
    cssMinify: true,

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
