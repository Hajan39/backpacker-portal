import { resolve } from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import { tanstackRouter } from '@tanstack/router-plugin/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    tailwindcss(),
    tanstackRouter({
      target: 'react',
      autoCodeSplitting: true,
    }),
    react(),
    VitePWA({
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
        description:
          'Connect with fellow travelers worldwide. Find travel jobs, buy/sell vehicles, and join our global backpacker community.',
        theme_color: '#0f766e',
        background_color: '#ffffff',
        display: 'standalone',
        icons: [
          {
            src: '/favicon.png',
            sizes: '32x32',
            type: 'image/png',
          },
          {
            src: '/favicon-white.png',
            sizes: '32x32',
            type: 'image/png',
            purpose: 'any maskable',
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
      output: {
        manualChunks: (id) => {
          // Vendor chunks
          if (id.includes('node_modules')) {
            if (id.includes('react') || id.includes('react-dom')) {
              return 'react-vendor';
            }
            if (id.includes('@tanstack/react-router')) {
              return 'router-vendor';
            }
            if (id.includes('lucide-react') || id.includes('react-i18next')) {
              return 'ui-vendor';
            }
            if (id.includes('firebase')) {
              return 'firebase-vendor';
            }
            return 'vendor';
          }
          // Feature chunks
          if (
            id.includes('auth') ||
            id.includes('login') ||
            id.includes('register')
          ) {
            return 'auth-features';
          }
        },
        // Ensure proper MIME types for JavaScript modules
        assetFileNames: (assetInfo) => {
          if (assetInfo.name?.endsWith('.js')) {
            return 'assets/[name]-[hash][extname]';
          }
          return 'assets/[name]-[hash][extname]';
        },
        chunkFileNames: 'assets/[name]-[hash].js',
        entryFileNames: 'assets/[name]-[hash].js',
      },
    },
    cssCodeSplit: false, // Vytvoří jeden CSS soubor místo rozdělení
    chunkSizeWarningLimit: 1000,
    // Ensure proper module handling
    modulePreload: {
      polyfill: false,
    },
  },
});
