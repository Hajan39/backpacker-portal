/**
 * Draws the banner of Google Play (feature graphic) in both languages.
 *
 *   node scripts/marketing/render-store-banner.mjs
 */
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const require = createRequire(import.meta.url);
const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const LINES = {
  en: "Working holiday jobs, used gear and shared rides",
  cs: "Working holiday: práce, vybavení a\u00a0spolujízdy",
};
const data = (type, file) =>
  `data:${type};base64,${readFileSync(file).toString("base64")}`;
const font = (part) =>
  `@font-face{font-family:Inter;font-weight:100 900;src:url(${data("font/woff2", require.resolve(`@fontsource-variable/inter/files/inter-${part}-wght-normal.woff2`))});${part === "latin" ? "unicode-range:U+0000-00FF" : "unicode-range:U+0100-02FF"}}`;

const browser = await chromium.launch({
  executablePath: process.env.PW_CHROMIUM_PATH || undefined,
});
const page = await browser.newPage({ viewport: { width: 1024, height: 500 } });
for (const [language, line] of Object.entries(LINES)) {
  await page.setContent(`<style>${font("latin")}${font("latin-ext")}
    body{margin:0;width:1024px;height:500px;display:flex;align-items:center;gap:56px;padding:0 96px;box-sizing:border-box;color:#fff;font-family:Inter;
      background:linear-gradient(#0b3b37b3,#0b3b37cc),url(${data("image/webp", `${ROOT}public/images/fjord.webp`)}) center/cover}
    img{width:200px;border-radius:44px}h1{font-size:60px;letter-spacing:-.02em;margin:0 0 16px;white-space:nowrap}p{font-size:32px;line-height:1.35;margin:0}
    </style><img src="${data("image/svg+xml", `${ROOT}public/icons/icon.svg`)}"><div><h1>Backpacker Portal</h1><p>${line}</p></div>`);
  await page.evaluate(() => document.fonts.ready);
  // The store refuses an alpha channel.
  await sharp(await page.screenshot())
    .removeAlpha()
    .png({ compressionLevel: 9 })
    .toFile(`${ROOT}store/google-play/feature-${language}.png`);
}
await browser.close();
