import { resolve } from "node:path";
import tailwindcss from "@tailwindcss/vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import react from "@vitejs/plugin-react";
import { visualizer } from "rollup-plugin-visualizer";
import viteCompression from "vite-plugin-compression";
import viteImagemin from "vite-plugin-imagemin";
import { defineConfig } from "vitest/config";

// https://vitejs.dev/config/
export default defineConfig({
  test: {
    globals: true,
    environment: "jsdom",
    setupFiles: ["./src/test/setup.ts"],
    exclude: [
      "**/node_modules/**",
      "**/dist/**",
      "**/tests/e2e/**",
      "**/*.spec.ts",
    ],
  },
  plugins: [
    tailwindcss(),
    tanstackRouter({
      target: "react",
      autoCodeSplitting: true,
    }),
    react(),
    viteCompression({
      algorithm: "gzip",
      ext: ".gz",
      threshold: 1024,
      deleteOriginFile: false,
    }),
    viteCompression({
      algorithm: "brotliCompress",
      ext: ".br",
      threshold: 1024,
      deleteOriginFile: false,
    }),
    viteImagemin({
      gifsicle: {
        optimizationLevel: 7,
        interlaced: false,
      },
      optipng: {
        optimizationLevel: 7,
      },
      mozjpeg: {
        quality: 80,
      },
      pngquant: {
        quality: [0.65, 0.9],
        speed: 4,
      },
      svgo: {
        plugins: [
          {
            name: "removeViewBox",
          },
          {
            name: "removeEmptyAttrs",
            active: false,
          },
        ],
      },
    }),
  ],
  esbuild: {
    drop: ["console", "debugger"],
  },
  resolve: {
    alias: {
      "@ui": resolve(__dirname, "src/components/ui"),
      "@forms": resolve(__dirname, "src/components/forms"),
      "@banners": resolve(__dirname, "src/components/banners"),
      "@layout": resolve(__dirname, "src/components/layout"),
      "@common": resolve(__dirname, "src/components/common"),
      "@seo": resolve(__dirname, "src/components/seo"),
      "@feedback": resolve(__dirname, "src/components/feedback"),
      "@jobs": resolve(__dirname, "src/components/jobs"),
      "@vehicles": resolve(__dirname, "src/components/vehicles"),
      "@hooks": resolve(__dirname, "src/hooks"),
      "@lib": resolve(__dirname, "src/lib"),
      "@services": resolve(__dirname, "src/services"),
      "@types": resolve(__dirname, "src/types"),
      "@utils": resolve(__dirname, "src/utils"),
      "@assets": resolve(__dirname, "src/assets"),
      "@components": resolve(__dirname, "src/components"),
      "@pages": resolve(__dirname, "src/pages"),
      "@routes": resolve(__dirname, "src/routes"),
      "@contexts": resolve(__dirname, "src/contexts"),
      "@": resolve(__dirname, "src"),
    },
  },
  build: {
    cssCodeSplit: false, // Vytvoří jeden CSS soubor místo rozdělení
    chunkSizeWarningLimit: 1000,
    // Ensure proper module handling
    modulePreload: {
      polyfill: false,
    },
    rollupOptions: {
      plugins: [
        visualizer({
          filename: "dist/stats.html",
          open: false,
          gzipSize: true,
          brotliSize: true,
        }),
      ],
    },
  },
});
