import { expect, test } from "@playwright/test";
import { mockSite } from "./smoke-helpers";

test("a guest takes the consent to statistics back", async ({
  page,
  context,
}) => {
  await mockSite(page);
  await page.goto("/legal/cookies");
  const banner = page.locator("[data-cookie-banner]");
  const accept = banner.getByRole("button", { name: "Accept all" });
  const refuse = banner.getByRole("button", { name: "Essential only" });
  // Neither answer stands out.
  expect(await accept.getAttribute("class")).toBe(
    await refuse.getAttribute("class")
  );
  await accept.click();
  await expect(banner).toBeHidden();
  const { hostname } = new URL(page.url());
  await context.addCookies([
    { name: "_ga", value: "1", domain: hostname, path: "/" },
  ]);

  await page.getByRole("button", { name: "Manage cookies" }).click();
  await expect(banner.getByLabel("Analytics")).toBeChecked();
  await refuse.click();
  await expect(banner).toBeHidden();
  expect(
    await page.evaluate(
      () =>
        JSON.parse(localStorage.getItem("cookie_consents") ?? "{}").consents
          .analytics
    )
  ).toBe(false);
  expect((await context.cookies()).map(({ name }) => name)).not.toContain(
    "_ga"
  );
});

test("the footer leads to who runs the site", async ({ page }) => {
  await mockSite(page);
  await page.goto("/legal/privacy-policy");
  await expect(page.locator("main")).toContainText(
    /Jan Hanč, company ID 06328229/
  );
  const footer = page.locator("footer");
  for (const name of ["Privacy Policy", "Terms of Service", "Cookies"]) {
    await expect(
      footer.getByRole("link", { name }).filter({ visible: true }).first()
    ).toBeVisible();
  }
  await footer
    .getByRole("link", { name: "Operator" })
    .filter({ visible: true })
    .click();
  await expect(page.locator("#operator")).toBeInViewport();
  await expect(page.locator("#operator")).toContainText("06328229");
});

test("forms say what the data are for", async ({ page }) => {
  await mockSite(page);
  await page.goto("/info/contact");
  const note = page.locator("form").getByTestId("data-note");
  await expect(note).toContainText("only to answer you");
  await expect(note.getByRole("link", { name: "Privacy Policy" })).toHaveAttribute(
    "href",
    /\/legal\/privacy-policy$/
  );
});
