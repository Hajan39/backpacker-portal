import { mkdirSync } from "node:fs";
import { expect, type Page, test } from "@playwright/test";
import { problems } from "./accessibility";
import { JOBS, mockSite } from "./smoke-helpers";

/*
 * Pictures of the main pages in every colour mode, for a person to look at:
 * SCREENSHOTS=folder. The test itself checks what a machine can: contrast and
 * that no light surface is left in the dark.
 */

const MODES = [
  { name: "light", stored: "light", colorScheme: "dark" },
  { name: "dark", stored: "dark", colorScheme: "light" },
  { name: "system-dark", stored: null, colorScheme: "dark" },
] as const;

const PAGES = [
  ["home", "/"],
  ["ai", "/ai"],
  ["jobs", "/marketplace/jobs"],
  ["job", `/marketplace/jobs/${JOBS[0].id}`],
  ["listings", "/marketplace/listings"],
  ["questions", "/questions"],
  ["safety", "/safety?country=NZ"],
  ["budget", "/tools/budget"],
  ["contact", "/info/contact"],
] as const;

const picture = async (page: Page, name: string) => {
  const folder = process.env.SCREENSHOTS;
  if (folder) {
    mkdirSync(folder, { recursive: true });
    await page.screenshot({ path: `${folder}/${name}.png` });
  }
};

/** Large boxes whose own background does not belong to the mode. */
const strayBoxes = (page: Page, dark: boolean) =>
  page.evaluate((isDark) => {
    const pen = document.createElement("canvas").getContext("2d");
    const found: string[] = [];
    for (const box of document.querySelectorAll<HTMLElement>("body *")) {
      const { width, height } = box.getBoundingClientRect();
      const { backgroundColor } = getComputedStyle(box);
      if (!pen || width < 200 || height < 60) {
        continue;
      }
      pen.clearRect(0, 0, 1, 1);
      pen.fillStyle = backgroundColor;
      pen.fillRect(0, 0, 1, 1);
      const [r, g, b, alpha] = pen.getImageData(0, 0, 1, 1).data;
      const light = (r * 0.299 + g * 0.587 + b * 0.114) / 255;
      if (isDark && alpha > 200 && light > 0.6) {
        found.push(`${backgroundColor} ${box.outerHTML.slice(0, 120)}`);
      }
    }
    return found;
  }, dark);

for (const { name, stored, colorScheme } of MODES) {
  const dark = name !== "light";
  for (const viewport of [
    { width: 1280, height: 900 },
    { width: 390, height: 844 },
  ]) {
    const size = viewport.width < 800 ? "phone" : "desktop";
    test(`looks right: ${name}, ${size}`, async ({ page }) => {
      test.setTimeout(60_000);
      await mockSite(page);
      await page.setViewportSize(viewport);
      await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
      await page.addInitScript((theme) => {
        localStorage.setItem("cookie-consent", "essential");
        if (theme) {
          localStorage.setItem("theme", theme);
        }
      }, stored);
      for (const [title, path] of PAGES) {
        await page.goto(path);
        await expect(page.locator("main h1").first()).toBeVisible();
        const consent = page.getByRole("button", { name: "Essential Only" });
        if (await consent.isVisible()) {
          await consent.click();
        }
        await picture(page, `${title}-${name}-${size}`);
        expect(await strayBoxes(page, dark), path).toEqual([]);
      }
      await page.goto("/");
      if (size === "phone") {
        await page.locator("header").getByRole("button", { name: "Menu", exact: true }).click();
      } else {
        await page.locator('header [data-auth="login"]').click();
      }
      await picture(page, `${size === "phone" ? "menu" : "dialog"}-${name}`);
      expect(await strayBoxes(page, dark)).toEqual([]);
      expect(await problems(page)).toEqual([]);
    });
  }
}
