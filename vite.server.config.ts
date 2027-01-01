import { defineConfig } from "vite";

/** Builds server/ into dist-server/, the process that runs the site. */
export default defineConfig({
  publicDir: false,
  build: {
    ssr: "server/index.ts",
    outDir: "dist-server",
    target: "node24",
    rollupOptions: { output: { entryFileNames: "index.js" } },
  },
});
