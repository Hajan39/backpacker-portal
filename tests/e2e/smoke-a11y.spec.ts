import { expect, test } from "@playwright/test";
import { problems } from "./accessibility";
import { JOBS, mockSite, PUBLIC_PAGES } from "./smoke-helpers";

for (const colorScheme of ["light", "dark"] as const) {
  test.describe(colorScheme, () => {
    test.use({ colorScheme, contextOptions: { reducedMotion: "reduce" } });

    for (const path of [...PUBLIC_PAGES, `/marketplace/jobs/${JOBS[0].id}`, "/not-here"]) {
      test(`${path} is accessible`, async ({ page }) => {
        await mockSite(page);
        const found = new Set<string>();
        for (const width of [360, 1280]) {
          await page.setViewportSize({ width, height: 900 });
          await page.goto(path);
          await expect(
            page.getByRole("heading", { level: 1 }).first()
          ).toHaveText(/\S/);
          await page.waitForTimeout(400);
          for (const problem of await problems(page)) {
            found.add(problem);
          }
        }
        expect([...found]).toEqual([]);
      });
    }

    test("menus and dialogs are accessible", async ({ page }) => {
      await mockSite(page);
      await page.goto("/");
      await page.getByRole("button", { name: "Essential Only" }).click();
      await page.locator('header [data-auth="register"]').click();
      await expect(page.getByRole("dialog")).toBeVisible();
      expect(await problems(page)).toEqual([]);
      await page.keyboard.press("Escape");
      await page.getByRole("button", { name: "Language selector" }).click();
      await expect(page.getByRole("dialog")).toBeVisible();
      expect(await problems(page)).toEqual([]);
      await page.keyboard.press("Escape");
      await page.setViewportSize({ width: 360, height: 740 });
      await page.getByRole("button", { name: "Menu", exact: true }).click();
      await expect(page.getByRole("dialog")).toBeVisible();
      expect(await problems(page)).toEqual([]);
    });
  });
}

test("the chosen appearance beats the device and survives a reload", async ({
  page,
}) => {
  await mockSite(page);
  const html = page.locator("html");
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  await expect(html).toHaveClass(/dark/);
  await page.locator("footer").getByText("Light", { exact: true }).click();
  await expect(html).not.toHaveClass(/dark/);
  await page.reload();
  await expect(html).not.toHaveClass(/dark/);
  await page.emulateMedia({ colorScheme: "light" });
  await page.locator("footer").getByText("Dark", { exact: true }).click();
  await expect(html).toHaveClass(/dark/);
  // Paper stays white.
  await page.evaluate(() => window.dispatchEvent(new Event("beforeprint")));
  await expect(html).not.toHaveClass(/dark/);
  await page.evaluate(() => window.dispatchEvent(new Event("afterprint")));
  await page.locator("footer").getByText("Automatic", { exact: true }).click();
  await expect(html).not.toHaveClass(/dark/);
});
