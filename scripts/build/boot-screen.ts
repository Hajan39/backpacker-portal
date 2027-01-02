/**
 * Paints the home page's headline and search box straight from the HTML,
 * before any JavaScript bundle has arrived. React replaces it on mount (see
 * src/utils/boot-screen.ts). The search form works on its own if the bundles
 * are slow. Somebody signed in gets an overview there instead, so for them only
 * the header is painted.
 *
 * Also writes the two other shells: app.html for every other page and
 * 404.html, which the server sends with status 404 for unknown addresses. Neither
 * carries what is true only of the home page. Public pages get a copy of
 * app.html with their own title in pages/.
 */
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import type { Plugin } from "vite";
import { LIST_PAGES, page } from "../../api/_lists";
import { injectMeta } from "../../api/_seo";
import { homeHtml, siteJsonLd, THEME_SCRIPT } from "../../api/_site";
import { PAGE_TITLES } from "../../src/settings/page-titles";
import { legalHtml } from "./legal-html";

const LOCALES = "public/locales";
const SITE = "https://www.backpackerportal.com";

const CANONICAL = /<link rel="canonical"[^>]*>/;
const MARKDOWN = /<link rel="alternate" type="text\/markdown"[^>]*>/;
const PHOTO = /<link\s+rel="preload"\s+as="image"[^>]*>/;
const TWITTER_URL = /<meta property="twitter:url"[^>]*>/;
const ROBOTS = /<meta name="robots"[^>]*>/;

type HeroText = [headline: string, placeholder: string, button: string];

function heroText(language: string, fallback?: HeroText): HeroText {
  const file = join(LOCALES, language, "translation.json");
  const hero = JSON.parse(readFileSync(file, "utf8")).homepage?.hero ?? {};
  const keys = ["headline", "keywordPlaceholder", "searchButton"];
  return keys.map((key, i) => hero[key] ?? fallback?.[i] ?? "") as HeroText;
}

/**
 * Runs in the browser. Texts are set with textContent, never as HTML. They stand
 * beside the script, so that a new translation does not change its hash.
 */
const SCRIPT = `(function(){
var texts=JSON.parse(document.getElementById("boot-texts").textContent),lang="en";
try{lang=localStorage.getItem("i18nextLng")||navigator.language||"en"}catch(e){}
lang=lang.split("-")[0];if(!texts[lang])lang="en";
["en",lang].forEach(function(l,i,all){if(all.indexOf(l)!==i)return;
var p=document.createElement("link");p.rel="preload";p.as="fetch";p.crossOrigin="anonymous";
p.href="/locales/"+l+"/translation.json";document.head.appendChild(p)});
if(location.pathname!=="/")return;
var boot=document.getElementById("boot-template").content.firstElementChild.cloneNode(true),t=texts[lang];
boot.querySelector("[data-t=h]").textContent=t[0];
boot.querySelector("input").placeholder=t[1];boot.querySelector("input").setAttribute("aria-label",t[1]);
boot.querySelector("button").textContent=t[2];
document.documentElement.lang=lang;
try{if(localStorage.getItem("backpacker-portal-auth"))boot.lastElementChild.remove()}catch(e){}
document.body.appendChild(boot);
setTimeout(function(){boot.remove()},15000)})()`;

const TEMPLATE = `<template id="boot-template"><div id="boot-screen" class="fixed inset-0 z-60 overflow-hidden bg-page-wash">
<div class="border-border border-b bg-card"><div class="mx-auto flex h-14 max-w-7xl items-center gap-2 px-4 sm:gap-3 sm:px-6 md:h-16 lg:px-8"><img alt="" class="h-8 w-8 rounded-lg" height="32" src="/icons/icon.svg" width="32"><span class="whitespace-nowrap font-semibold text-base text-foreground tracking-tight sm:text-lg">Backpacker <span class="text-primary">Portal</span></span></div></div>
<div class="mx-auto max-w-7xl pb-4 sm:px-6 sm:pt-4 lg:px-8"><div class="relative isolate overflow-hidden bg-night sm:rounded-xl">
<img alt="" class="-z-20 absolute inset-0 size-full object-cover object-[50%_35%]" height="506" src="/images/fjord.webp" width="900"><div class="-z-10 absolute inset-0 bg-linear-to-b from-night/80 to-night/40 md:to-night/60 xl:bg-linear-to-r xl:via-night/60 xl:to-night/0"></div>
<div class="px-4 pt-8 pb-5 sm:px-10 sm:pt-20 sm:pb-10">
<p aria-level="1" role="heading" class="max-w-2xl text-balance font-semibold text-3xl text-white tracking-tight sm:text-5xl" data-t="h"></p>
<form action="/marketplace/jobs" class="mt-6 flex max-w-3xl flex-wrap gap-2 rounded-xl border border-border bg-card p-2 shadow-lg sm:flex-nowrap sm:items-center"><input class="h-12 min-h-12 min-w-0 flex-1 basis-full bg-transparent sm:basis-0 px-2 text-base text-foreground placeholder:text-muted-foreground focus:outline-none sm:pl-9" name="q" type="search"><span class="h-12 flex-1 rounded-lg border border-input bg-card sm:w-56 sm:flex-none"></span><button class="min-h-12 shrink-0 rounded-lg bg-primary px-6 font-medium text-base text-primary-foreground" type="submit"></button></form>
</div></div>
</div></div></template>`;

const ROOT = '<div id="root"></div>';
const jsonLd = (isHome: boolean) =>
  `<script id="site-schema" type="application/ld+json">${siteJsonLd(isHome)}</script>`;

/** Replaces text that must be there, so that a changed build fails loudly. */
function swap(html: string, from: string | RegExp, to: string): string {
  const out = html.replace(from, () => to);
  if (out === html) {
    throw new Error(`boot-screen: ${from} is not in index.html`);
  }
  return out;
}

export function appShell(index: string): string {
  let html = swap(index, homeHtml(), "");
  html = swap(html, TEMPLATE, `<noscript>${homeHtml("p")}</noscript>`);
  html = swap(html, jsonLd(true), jsonLd(false));
  html = swap(html, CANONICAL, "");
  html = swap(html, MARKDOWN, "");
  html = swap(html, PHOTO, "");
  return swap(html, TWITTER_URL, "");
}

const notFoundShell = (app: string) =>
  swap(app, ROBOTS, '<meta name="robots" content="noindex, follow">');

/** Pages whose title is the first line of their own file of texts. */
const PAGES_WITH_TEXTS: Record<string, string> = {
  "/ai": "ai",
  "/employers": "employers",
  "/marketplace/rentals": "rentals",
  "/questions": "questions",
  "/rides": "rides",
  "/safety": "safety",
  "/stays": "stays",
  "/stays/outdoors": "outdoors",
  "/tools/budget": "budget",
  "/tools/car-sale": "carsale",
  "/tools/checklist": "checklist",
};

/** The file routes.json sends for the address of a public page. */
export const pageFile = (path: string): string =>
  `/pages${path.replaceAll("/", "-").replace("-", "/")}.html`;

const LISTS = new Set<string>(Object.values(LIST_PAGES));

/** The shell of every public page with its own title, by address. */
export function publicPages(app: string): Record<string, string> {
  const own = Object.entries(PAGES_WITH_TEXTS).map(([path, file]) => {
    const texts = JSON.parse(
      readFileSync(join(LOCALES, "en", `${file}.json`), "utf8")
    );
    const { title, subtitle, intro } = texts.title ? texts : texts.list;
    return [path, { title, description: subtitle ?? intro }] as const;
  });
  const legal = legalHtml();
  return Object.fromEntries(
    [...Object.entries(PAGE_TITLES), ...own].map(([path, text]) => [
      path,
      injectMeta(app, {
        ...text,
        // Into the two lists a function writes the newest adverts instead.
        ...(!LISTS.has(pageFile(path)) && {
          bodyHtml: page(text.title, text.description, [], legal[path]),
        }),
        canonical: `${SITE}${path}`,
        image: `${SITE}/images/og-card.png`,
        ogType: "website",
      }),
    ])
  );
}

/** The part of the policy in routes.json about scripts. */
export function scriptPolicy(): string {
  const { headers } = JSON.parse(readFileSync("routes.json", "utf8")) as {
    headers: { headers: { key: string; value: string }[] }[];
  };
  const policy = headers
    .flatMap((rule) => rule.headers)
    .find(({ key }) => key === "Content-Security-Policy")?.value;
  const scripts = policy
    ?.split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith("script-src "));
  if (!scripts) {
    throw new Error("boot-screen: routes.json has no script-src");
  }
  return scripts;
}

export function bootScreen(): Plugin {
  return {
    name: "boot-screen",
    writeBundle({ dir = "dist" }) {
      const app = appShell(readFileSync(join(dir, "index.html"), "utf8"));
      writeFileSync(join(dir, "app.html"), app);
      writeFileSync(join(dir, "404.html"), notFoundShell(app));
      mkdirSync(join(dir, "pages"), { recursive: true });
      for (const [path, html] of Object.entries(publicPages(app))) {
        writeFileSync(join(dir, pageFile(path)), html);
      }
    },
    // `vite preview` sends every page the shell it gets from the server.
    configurePreviewServer(server) {
      const policy = scriptPolicy();
      server.middlewares.use((req, res, next) => {
        // So that the browser tests notice a script the live site would refuse.
        res.setHeader("Content-Security-Policy", policy);
        const path = req.url?.split("?")[0] ?? "/";
        if (path !== "/" && !path.includes(".")) {
          const file = pageFile(path);
          req.url = existsSync(join(server.config.build.outDir, file))
            ? file
            : "/app.html";
        }
        next();
      });
    },
    transformIndexHtml(html) {
      const english = heroText("en");
      const texts = Object.fromEntries(
        readdirSync(LOCALES).map((language) => [
          language,
          heroText(language, english),
        ])
      );
      const json = JSON.stringify(texts).replaceAll("<", "\\u003c");
      return swap(
        swap(
          html,
          "</head>",
          `  <script>${THEME_SCRIPT}</script>\n    ${jsonLd(true)}\n  </head>`
        ),
        ROOT,
        `<div id="root">${homeHtml()}</div>\n${TEMPLATE}\n<script id="boot-texts" type="application/json">${json}</script>\n<script>${SCRIPT}</script>`
      );
    },
  };
}
