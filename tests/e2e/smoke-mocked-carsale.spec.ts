import { expect, test } from "@playwright/test";

// Runs via playwright.smoke.config.ts: production build, nothing leaves the machine.

test("car sale pack fills the printable contract without sending it", async ({
  page,
  baseURL,
}) => {
  const errors: string[] = [];
  const sent: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("request", (request) =>
    sent.push(`${request.url()} ${request.postData() ?? ""}`)
  );
  await page.route(
    (url) => url.origin !== new URL(baseURL ?? "").origin,
    (route) => route.abort()
  );
  await page.setViewportSize({ width: 360, height: 740 });

  await page.goto("/tools/car-sale?make=Toyota&year=2008");
  await page
    .getByLabel("Where is the vehicle registered?")
    .selectOption("au-nsw");
  await expect(
    page.getByRole("link", { name: "Official website: NSW Government" })
  ).toBeVisible();
  await expect(page.getByText("within 14 days of buying")).toBeVisible();
  await expect(page.getByText("Checked on").first()).toBeVisible();

  await expect(page.getByLabel("Make", { exact: true })).toHaveValue("Toyota");
  await expect(page.getByLabel("Year", { exact: true })).toHaveValue("2008");
  await page.getByLabel("VIN").fill("SECRETVIN123");
  const preview = page.getByTestId("car-sale-preview");
  await expect(preview).toContainText("SECRETVIN123");
  await expect(preview).toContainText("not legal advice");

  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth
    )
  ).toBe(true);

  // On paper only the contract is left.
  await page.emulateMedia({ media: "print" });
  await expect(page.locator(".car-sale-print")).toContainText("SECRETVIN123");
  await expect(page.locator("#root")).toBeHidden();

  expect(sent.join("\n")).not.toContain("SECRETVIN123");
  expect(errors).toEqual([]);
});
