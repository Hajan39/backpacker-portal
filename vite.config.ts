import { resolve } from "node:path";
import tailwindcss from "@tailwindcss/vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import react from "@vitejs/plugin-react";
import { visualizer } from "rollup-plugin-visualizer";
import { defineConfig } from "vitest/config";
import { appLinks } from "./scripts/build/app-links";
import { APP_DIST, appBuild } from "./scripts/build/app-shell";
import { bootScreen } from "./scripts/build/boot-screen";

const APP_OR_WEB =
  /\/src\/(settings\/(platform|app-addresses)|services\/ask-server|utils\/print-page)\.ts$/;
const REACT_VENDOR = /node_modules\/(react|react-dom|scheduler)\//;

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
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
      "**/dist-app/**",
      "android/**",
      "ios/**",
      "**/dist-server/**",
      "**/tests/e2e/**",
      "**/.claude/**",
      "**/*.spec.ts",
    ],
    coverage: {
      provider: "v8",
      include: [
        "src/services/**/*.{ts,tsx}",
        "src/utils/**/*.{ts,tsx}",
        "api/**/*.ts",
      ],
      exclude: [
        "**/*.test.ts",
        "**/__tests__/**",
        "api/_notification-texts.ts",
      ],
      reporter: ["text-summary", "json-summary"],
      reportsDirectory: "node_modules/.cache/coverage",
      // Just under what was measured on 26 December 2026. Only raise them.
      thresholds: {
        "api/**": { lines: 89, statements: 89, functions: 91, branches: 76 },
        "src/services/**": {
          lines: 40,
          statements: 40,
          functions: 39,
          branches: 37,
        },
        "src/utils/**": {
          lines: 66,
          statements: 66,
          functions: 66,
          branches: 63,
        },
      },
    },
  },
  plugins: [
    tailwindcss(),
    tanstackRouter({
      target: "react",
      autoCodeSplitting: true,
    }),
    react(),
    ...(mode === "app" ? [appBuild()] : [bootScreen(), appLinks()]),
  ],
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
    outDir: mode === "app" ? APP_DIST : "dist",
    cssCodeSplit: false, // Vytvoří jeden CSS soubor místo rozdělení
    chunkSizeWarningLimit: 1000,
    // Ensure proper module handling
    modulePreload: {
      polyfill: false,
    },
    rollupOptions: {
      // Leave notes for developers out of the build, keep errors and warnings.
      treeshake: {
        manualPureFunctions: ["console.log", "console.debug", "console.info"],
      },
      output: {
        // Stable vendor chunks: app deploys no longer invalidate the cached
        // framework code, and the browser downloads them in parallel.
        manualChunks(id) {
          // A few lines every page needs. Alone they would be two more requests.
          if (APP_OR_WEB.test(id)) {
            return "supabase";
          }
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
