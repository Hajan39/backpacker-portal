import { defineConfig } from "vite";

/** Builds server/ into dist-server/, for a host other than Vercel. */
export default defineConfig({
  publicDir: false,
  build: {
    ssr: "server/index.ts",
    outDir: "dist-server",
    target: "node22",
    rollupOptions: { output: { entryFileNames: "index.js" } },
  },
});
