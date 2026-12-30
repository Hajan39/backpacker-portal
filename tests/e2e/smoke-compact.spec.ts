import { expect, test } from "@playwright/test";
import { problems } from "./accessibility";
import { mockSite } from "./smoke-helpers";

/** A small phone: pages stay short, and the text stays readable. */
test.use({ viewport: { width: 375, height: 667 } });

test.beforeEach(async ({ page }) => {
  await mockSite(page);
  await page.addInitScript(() => localStorage.setItem("i18nextLng", "cs"));
});

// How many screens may come before the footer.
for (const [address, screens] of [
  ["/", 2.4],
  ["/marketplace", 0.8],
  ["/guides", 3.8],
  ["/info/contact", 2.9],
] as const) {
  test(`${address} is short and readable`, async ({ page }) => {
    await page.goto(address);
    await expect(page.locator("main h1").first()).toBeVisible();
    const footer = page.locator("footer");
    await expect
      .poll(async () => ((await footer.boundingBox())?.y ?? 9999) / 667)
      .toBeLessThan(screens);
    expect((await footer.boundingBox())?.height).toBeLessThan(667 * 0.7);
    const smallest = await page.evaluate(() =>
      Math.min(
        ...[...document.querySelectorAll("main *, footer *")]
          .filter((element) => element.checkVisibility() && element.textContent)
          .map((element) => Number.parseFloat(getComputedStyle(element).fontSize))
      )
    );
    expect(smallest).toBeGreaterThanOrEqual(13);
    expect(await problems(page)).toEqual([]);
  });
}

test("the footer shows what the law asks for and opens the rest", async ({
  page,
}) => {
  await page.goto("/faq");
  await page.getByRole("button", { name: "Pouze nezbytné" }).click();
  const link = (name: string) =>
    page
      .locator("footer")
      .getByRole("link", { name, exact: true })
      .filter({ visible: true });
  for (const name of [
    "Kontakt",
    "Provozovatel",
    "Cookies",
    "Podmínky použití",
  ]) {
    await expect(link(name)).toHaveCount(1);
  }
  await expect(link("Reklama")).toHaveCount(0);
  await page.locator("footer summary").filter({ hasText: "O nás" }).click();
  await expect(link("Reklama")).toBeVisible();
  await expect(link("Zpětná vazba")).toBeVisible();
});

test("the parts of the jobs take one line", async ({
  page,
}) => {
  await page.goto("/marketplace/jobs");
  const row = page.getByTestId("area-tabs");
  await expect(row.getByRole("link")).toHaveCount(3);
  expect((await row.boundingBox())?.height).toBeLessThan(60);
  await page.goto("/travel");
  await expect(row.getByRole("link")).toHaveCount(6);
  expect((await row.boundingBox())?.height).toBeLessThan(110);
});
