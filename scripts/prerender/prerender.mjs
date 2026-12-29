/**
 * Build-time prerender of static, public routes.
 *
 * After `vite build`, this serves `dist/` locally, renders each route in a real
 * browser (so client-side i18n, meta tags and content are fully applied), waits
 * for the app's `__appHydrated` signal, and writes the resulting HTML back into
 * `dist/<route>/index.html`. Crawlers and social bots then receive real content
 * + correct meta without executing JavaScript.
 *
 * Dynamic detail pages (jobs/listings/travel) are intentionally NOT prerendered
 * here — they are discovered via the generated sitemap and rendered by Google's
 * JS crawler.
 *
 * Production does not depend on this: scripts/build/boot-screen.ts writes title,
 * description, address and heading of every public page, and its failure stops
 * the build. Vercel still runs `vercel-build` for the function on Node, where
 * there is no browser. A failure there must not stop the deployment.
 */

import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { dirname, extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const DIST = join(ROOT, "dist");
const PORT = 4183;
const HYDRATE_TIMEOUT = 20_000;

// Static, content-rich public routes worth prerendering.
const ROUTES = [
  "/",
  "/marketplace/jobs",
  "/marketplace/listings",
  "/marketplace/rentals",
  "/community",
  "/travel",
  "/travel-logs",
  "/info/about",
  "/info/contact",
  "/faq",
  "/feedback",
  "/legal/privacy-policy",
  "/legal/terms-of-service",
  "/legal/cookies",
];

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".xml": "application/xml",
  ".txt": "text/plain",
};

function startServer() {
  const server = createServer(async (req, res) => {
    try {
      const urlPath = decodeURIComponent((req.url ?? "/").split("?")[0]);
      let filePath = join(DIST, urlPath);
      let info = await stat(filePath).catch(() => null);
      if (info?.isDirectory()) {
        filePath = join(filePath, "index.html");
        info = await stat(filePath).catch(() => null);
      }
      // SPA fallback for client-routed paths.
      if (!info) {
        filePath = join(DIST, "index.html");
      }
      const data = await readFile(filePath);
      res.setHeader(
        "Content-Type",
        MIME[extname(filePath)] ?? "application/octet-stream"
      );
      res.end(data);
    } catch {
      res.statusCode = 500;
      res.end("prerender server error");
    }
  });
  return new Promise((resolve) => {
    server.listen(PORT, () => resolve(server));
  });
}

async function prerender() {
  const server = await startServer();
  const browser = await chromium.launch();
  const page = await browser.newPage();
  let ok = 0;

  try {
    for (const route of ROUTES) {
      const url = `http://localhost:${PORT}${route}`;
      await page.goto(url, {
        waitUntil: "networkidle",
        timeout: HYDRATE_TIMEOUT,
      });
      // A page that did not start must fail the build, not be published empty.
      await page.waitForFunction(
        () => window.__appHydrated === true,
        undefined,
        { timeout: HYDRATE_TIMEOUT }
      );

      const html = await page.content();
      const outPath =
        route === "/"
          ? join(DIST, "index.html")
          : join(DIST, route, "index.html");
      await mkdir(dirname(outPath), { recursive: true });
      await writeFile(outPath, html);
      ok += 1;
      console.log(`  ✅ ${route} → ${outPath.replace(DIST, "dist")}`);
    }
  } finally {
    await browser.close();
    server.close();
  }

  console.log(`\n✅ Prerendered ${ok}/${ROUTES.length} routes`);
}

prerender().catch((err) => {
  console.error("Prerender failed:", err);
  process.exit(1);
});
