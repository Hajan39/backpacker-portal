import { expect, test } from "@playwright/test";
import { mockSite } from "./smoke-helpers";
import { signInMocked, USER } from "./smoke-member";

// Polish has the longest words for the choice of light and dark.
for (const [language, width] of [
  ["cs", 390],
  ["pl", 390],
  ["pl", 320],
] as const) {
  test(`the menu does not scroll sideways: ${language}, ${width} px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 700 });
    await page.addInitScript(
      (lng) => localStorage.setItem("i18nextLng", lng),
      language
    );
    await mockSite(page);
    await page.goto("/info/contact");
    await page.locator("header button").last().click();
    const menu = page.getByRole("dialog");
    await expect(menu.locator("fieldset")).toBeAttached();
    const tooWide = await menu.evaluate((dialog) =>
      [...dialog.querySelectorAll("*")]
        .filter(
          (e) =>
            getComputedStyle(e).overflowX === "auto" &&
            e.scrollWidth > e.clientWidth
        )
        .map((e) => e.scrollWidth - e.clientWidth)
    );
    expect(tooWide).toEqual([]);
  });
}

test("the tabs at the bottom lead to the main parts", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.addInitScript(() => localStorage.setItem("i18nextLng", "cs"));
  await mockSite(page);
  await page.goto("/info/contact");
  const tabs = page.locator("nav.fixed");
  await expect(tabs.locator("a, button")).toHaveText([
    "Práce",
    "Tržiště",
    "Cesty",
    "Průvodce",
    "Více",
  ]);
  await tabs.getByRole("link", { name: "Tržiště" }).click();
  await expect(page).toHaveURL(/\/marketplace\/listings$/);
  await expect(tabs.locator('[aria-current="page"]')).toHaveText("Tržiště");
  // Nothing is cut off, even on the narrowest phone.
  expect(
    await tabs
      .locator("span.truncate")
      .evaluateAll((all) => all.filter((e) => e.scrollWidth > e.clientWidth).length)
  ).toBe(0);
});

test("the top menu fits its row in the longest language", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 700 });
  await page.addInitScript(() => localStorage.setItem("i18nextLng", "ru"));
  await mockSite(page);
  await page.goto("/info/contact");
  // Phones and computers without our font fall back to a wider one.
  await page.addStyleTag({
    content: "header * { font-family: DejaVu Sans, Verdana, sans-serif !important }",
  });
  const links = page.locator("header nav a");
  await expect(links).toHaveText(["Работа", "Рынок", "Поездки", "Гиды"]);
  const brand = await page.getByTestId("brand").boundingBox();
  const first = await links.first().boundingBox();
  expect((brand?.x ?? 0) + (brand?.width ?? 0)).toBeLessThan(first?.x ?? 0);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    )
  ).toBeLessThanOrEqual(0);
});

for (const [role, first] of [
  ["USER", "Moje inzeráty"],
  ["ADMIN", "Administrace"],
] as const) {
  test(`the phone menu of a member starts with their own pages: ${role}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 900 });
    await page.addInitScript(() => localStorage.setItem("i18nextLng", "cs"));
    await mockSite(page);
    await signInMocked(page);
    const user = { ...USER, name: "Jana", role };
    await page.route("**/rest/v1/users?*", (route) =>
      route.fulfill({
        json: route.request().headers().accept?.includes("pgrst.object")
          ? user
          : [user],
      })
    );
    await page.goto("/info/contact");
    await page.getByRole("button", { name: "Více" }).click();
    const menu = page.getByRole("dialog");
    await expect(menu.getByRole("link", { name: "Můj profil" })).toBeVisible();
    await expect(menu.locator("nav a").first()).toHaveText(first);
    await expect(menu.getByRole("link", { name: "Administrace" })).toHaveCount(
      role === "ADMIN" ? 1 : 0
    );
    // The tabs below lead there already.
    await expect(menu.getByRole("link", { name: "Tržiště" })).toHaveCount(0);
  });
}
