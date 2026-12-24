import { resolve } from "node:path";
import tailwindcss from "@tailwindcss/vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import react from "@vitejs/plugin-react";
import { visualizer } from "rollup-plugin-visualizer";
import { defineConfig } from "vitest/config";
import { bootScreen } from "./scripts/build/boot-screen";

const REACT_VENDOR = /node_modules\/(react|react-dom|scheduler)\//;

// https://vitejs.dev/config/
export default defineConfig(({ command }) => ({
  define: {
    // Vercel exposes the commit under an unprefixed name; used as Sentry release.
    "import.meta.env.VITE_VERCEL_GIT_COMMIT_SHA": JSON.stringify(
      process.env.VERCEL_GIT_COMMIT_SHA ?? ""
    ),
  },
  test: {
    globals: true,
    environment: "jsdom",
    setupFiles: ["./src/test/setup.ts"],
    // Nothing answers there: unit tests never talk to a real backend.
    env: {
      VITE_SUPABASE_URL: "https://unit-test.supabase.co",
      VITE_SUPABASE_ANON_KEY: "unit-test-anon-key",
    },
    exclude: [
      "**/node_modules/**",
      "**/dist/**",
      "**/tests/e2e/**",
      "**/.claude/**",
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
    bootScreen(),
  ],
  // Production only: keep console.error/warn, and leave dev output untouched.
  esbuild:
    command === "build"
      ? {
          drop: ["debugger"],
          pure: ["console.log", "console.debug", "console.info"],
        }
      : {},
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
      output: {
        // Stable vendor chunks: app deploys no longer invalidate the cached
        // framework code, and the browser downloads them in parallel.
        manualChunks(id) {
          if (!id.includes("node_modules")) {
            return;
          }
          if (REACT_VENDOR.test(id)) {
            return "react";
          }
          if (id.includes("node_modules/@supabase/")) {
            return "supabase";
          }
          if (id.includes("node_modules/@tanstack/")) {
            return "tanstack";
          }
        },
      },
      // `ANALYZE=1 npm run build` writes a bundle report outside dist/.
      plugins: process.env.ANALYZE
        ? [
            visualizer({
              filename: "node_modules/.cache/bundle-stats.html",
              open: false,
              gzipSize: true,
              brotliSize: true,
            }),
          ]
        : [],
    },
  },
}));
