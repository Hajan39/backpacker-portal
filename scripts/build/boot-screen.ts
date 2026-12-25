/**
 * Paints the home page's headline and search box straight from the HTML,
 * before any JavaScript bundle has arrived. React replaces it on mount (see
 * src/utils/boot-screen.ts). The search form works on its own if the bundles
 * are slow.
 *
 * Also writes the two other shells: app.html for every other page and
 * 404.html, which Vercel sends with status 404 for unknown addresses. Neither
 * carries what is true only of the home page.
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { Plugin } from "vite";
import { homeHtml, siteJsonLd, THEME_SCRIPT } from "../../api/_site";

const LOCALES = "public/locales";

type HeroText = [
  headline: string,
  accent: string,
  subline: string,
  explore: string,
  findWork: string,
  jobsHint: string,
  placeholder: string,
  button: string,
];

function heroText(language: string, fallback?: HeroText): HeroText {
  const file = join(LOCALES, language, "translation.json");
  const hero = JSON.parse(readFileSync(file, "utf8")).homepage?.hero ?? {};
  const keys = [
    "headline",
    "headlineAccent",
    "subline",
    "explore",
    "findWork",
    "jobsHint",
    "keywordPlaceholder",
    "searchButton",
  ];
  return keys.map((key, i) => hero[key] ?? fallback?.[i] ?? "") as HeroText;
}

/** Runs in the browser. Texts are set with textContent, never as HTML. */
const SCRIPT = `(function(){
var texts=__TEXTS__,lang="en";
try{lang=localStorage.getItem("i18nextLng")||navigator.language||"en"}catch(e){}
lang=lang.split("-")[0];if(!texts[lang])lang="en";
["en",lang].forEach(function(l,i,all){if(all.indexOf(l)!==i)return;
var p=document.createElement("link");p.rel="preload";p.as="fetch";p.crossOrigin="anonymous";
p.href="/locales/"+l+"/translation.json";document.head.appendChild(p)});
if(location.pathname!=="/")return;
var boot=document.getElementById("boot-template").content.firstElementChild.cloneNode(true),t=texts[lang];
["h","a","s","e","w","j"].forEach(function(k,i){boot.querySelector("[data-t="+k+"]").textContent=t[i]});
boot.querySelector("input").placeholder=t[6];boot.querySelector("input").setAttribute("aria-label",t[6]);
boot.querySelector("button").textContent=t[7];
document.documentElement.lang=lang;document.body.appendChild(boot);
setTimeout(function(){boot.remove()},15000)})()`;

const TEMPLATE = `<template id="boot-template"><div id="boot-screen" class="fixed inset-0 z-60 overflow-hidden bg-page-wash">
<div class="border-border border-b bg-card"><div class="mx-auto flex h-16 max-w-7xl items-center gap-2 px-4 sm:gap-3 sm:px-6 lg:px-8"><img alt="" class="h-8 w-8 rounded-lg" height="32" src="/icons/icon.svg" width="32"><span class="whitespace-nowrap font-bold text-base text-foreground tracking-tight sm:text-lg">Backpacker <span class="text-primary">Portal</span></span></div></div>
<div class="mx-auto max-w-5xl px-4 pt-8 pb-4 text-center sm:px-6 sm:pt-16">
<p aria-level="1" role="heading" style="font-family:&quot;Lora Variable&quot;,Georgia,&quot;Times New Roman&quot;,serif" class="text-balance font-bold text-3xl text-foreground tracking-tight sm:text-5xl"><span data-t="h"></span> <span class="font-accent text-primary" data-t="a"></span></p>
<p class="mx-auto mt-3 max-w-2xl text-balance text-base text-muted-foreground sm:text-lg" data-t="s"></p>
<div class="mt-5 flex flex-wrap justify-center gap-3"><a class="inline-flex min-h-12 items-center rounded-xl bg-primary px-6 font-semibold text-primary-foreground" data-t="e" href="#areas"></a><a class="inline-flex min-h-12 items-center rounded-xl border border-input bg-card px-6 font-semibold text-foreground" data-t="w" href="/marketplace/jobs"></a></div>
<p class="mt-8 font-medium text-foreground" data-t="j"></p>
<form action="/marketplace/jobs" class="mx-auto mt-3 flex max-w-3xl flex-col gap-2 rounded-2xl border border-border bg-card p-2 shadow-lg sm:flex-row sm:items-center"><input class="h-12 min-h-12 min-w-0 flex-1 bg-transparent px-2 text-base text-foreground placeholder:text-muted-foreground focus:outline-none sm:pl-9" name="q" type="search"><span class="h-12 rounded-xl border border-input bg-card sm:w-56"></span><button class="min-h-12 shrink-0 rounded-xl bg-primary px-6 font-semibold text-primary-foreground" type="submit"></button></form>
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
  html = swap(html, /<link rel="canonical"[^>]*>/, "");
  html = swap(html, /<link rel="alternate" type="text\/markdown"[^>]*>/, "");
  return swap(html, /<meta property="twitter:url"[^>]*>/, "");
}

const notFoundShell = (app: string) =>
  swap(
    app,
    /<meta name="robots"[^>]*>/,
    '<meta name="robots" content="noindex, follow">'
  );

export function bootScreen(): Plugin {
  return {
    name: "boot-screen",
    writeBundle({ dir = "dist" }) {
      const app = appShell(readFileSync(join(dir, "index.html"), "utf8"));
      writeFileSync(join(dir, "app.html"), app);
      writeFileSync(join(dir, "404.html"), notFoundShell(app));
    },
    // `vite preview` sends every page the shell it gets on Vercel.
    configurePreviewServer(server) {
      server.middlewares.use((req, _res, next) => {
        const path = req.url?.split("?")[0] ?? "/";
        if (path !== "/" && !path.includes(".")) {
          req.url = "/app.html";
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
      const script = SCRIPT.replace("__TEXTS__", () => json);
      return swap(
        swap(html, "</head>", `  <script>${THEME_SCRIPT}</script>\n    ${jsonLd(true)}\n  </head>`),
        ROOT,
        `<div id="root">${homeHtml()}</div>\n${TEMPLATE}\n<script>${script}</script>`
      );
    },
  };
}
