/**
 * `npm run build:app`: the same website as files for the two apps, in dist-app.
 * There is one page for every address, without what only the web needs: the
 * painted home page, copies for search engines, the service worker, addresses
 * for robots. The rules for what the page may load are in the page itself,
 * because no server is there to send them; they follow those in vercel.json.
 */
import { rmSync } from "node:fs";
import { join } from "node:path";
import type { Plugin } from "vite";
import { SITE } from "../../src/settings/app-addresses";
import { appShell, bootScreen } from "./boot-screen";

export const APP_DIST = "dist-app";
const WEB_FILES = [
  "404.html",
  "500.html",
  "app-check.html",
  "app-check.js",
  "app.html",
  "llms.txt",
  "manifest.json",
  "offline.html",
  "pages",
  "robots.txt",
  "sw.js",
];
const HOME_ONLY = 'if(location.pathname!=="/")return;';
const MANIFEST = /<link rel="manifest"[^>]*>/;
const CHARSET = '<meta charset="UTF-8">';
/** On an iPhone the app has a scheme of its own, which 'self' may not cover. */
const OWN = "'self' capacitor://localhost";

function contentRules(supabase: string): string {
  const { host, origin } = new URL(supabase);
  return [
    `default-src ${OWN}`,
    // Capacitor writes its bridge into the page on phones with an old WebView.
    `script-src ${OWN} 'unsafe-inline'`,
    `style-src ${OWN} 'unsafe-inline'`,
    `font-src ${OWN}`,
    `img-src ${OWN} data: blob: https:`,
    `connect-src ${OWN} ${SITE} ${origin} wss://${host} https://*.sentry.io https://nominatim.openstreetmap.org`,
    `frame-src ${SITE}`,
    "object-src 'none'",
    "base-uri 'self'",
    `form-action ${OWN}`,
  ].join("; ");
}

export function toApp(html: string, supabase: string): string {
  const shell = appShell(html);
  for (const part of [HOME_ONLY, MANIFEST, CHARSET]) {
    if (shell.search(part instanceof RegExp ? part : escapeRegExp(part)) < 0) {
      throw new Error(`app-shell: ${part} is not in index.html`);
    }
  }
  return shell
    .replace(HOME_ONLY, "return;")
    .replace(MANIFEST, "")
    .replace(
      CHARSET,
      `${CHARSET}\n    <meta http-equiv="Content-Security-Policy" content="${contentRules(supabase)}">`
    );
}

const escapeRegExp = (text: string) =>
  new RegExp(text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));

export function appBuild(): Plugin {
  let supabase = "";
  const { transformIndexHtml } = bootScreen();
  return {
    name: "app-shell",
    configResolved({ env }) {
      supabase = env.VITE_SUPABASE_URL;
      if (!supabase) {
        throw new Error("The app needs VITE_SUPABASE_URL when it is built");
      }
    },
    transformIndexHtml(html, context) {
      const full = (
        transformIndexHtml as (text: string, about: typeof context) => string
      )(html, context);
      return toApp(full, supabase);
    },
    writeBundle({ dir = APP_DIST }) {
      for (const file of WEB_FILES) {
        rmSync(join(dir, file), { force: true, recursive: true });
      }
    },
  };
}
