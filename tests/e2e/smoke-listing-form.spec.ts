import { mkdirSync } from "node:fs";
import { expect, type Page, test } from "@playwright/test";
import { problems } from "./accessibility";
import { mockSite } from "./smoke-helpers";
import { signInMocked } from "./smoke-member";

const SALE = "List this item for sale in the marketplace";

async function openForm(page: Page, query = "") {
  await page.setViewportSize({ width: 390, height: 844 });
  await mockSite(page);
  await signInMocked(page);
  await page.goto(`/me/listings/create${query}`);
  await page.getByRole("button", { name: "Essential Only" }).click();
}

test("a new advert is for sale and asks for a price", async ({ page }) => {
  await openForm(page);
  await expect(page.getByLabel(SALE)).toBeChecked();
  await expect(page.getByLabel("Price")).toHaveValue("");

  await page.getByLabel("Category").click();
  await page.getByRole("option", { name: "Vehicle", exact: true }).click();
  await expect(page.getByLabel("VIN")).toBeHidden();
  await page.getByText("More about the vehicle (optional)").click();
  await expect(page.getByLabel("VIN")).toBeVisible();
  expect(await problems(page)).toEqual([]);
  if (process.env.SCREENSHOTS) {
    mkdirSync(process.env.SCREENSHOTS, { recursive: true });
    await page.screenshot({
      path: `${process.env.SCREENSHOTS}/listing-form.png`,
      fullPage: true,
    });
  }
});

test("the currency follows the country until somebody chooses", async ({
  page,
}) => {
  await openForm(page);
  const currency = page.getByRole("combobox", { name: "Currency" });
  await expect(currency).toContainText("CZK");
  await page.getByRole("combobox", { name: /Location/ }).click();
  await page.getByPlaceholder("Search country or city...").last().fill("Austral");
  await page.getByRole("option", { name: /Australia/ }).first().click();
  await expect(currency).toContainText("AUD");
  // No town was chosen, and the country is not lost.
  await page.keyboard.press("Escape");
  await expect(page.getByRole("combobox", { name: /Location/ })).toContainText(
    "Australia"
  );
});

test("who comes to lend does not have to sell", async ({ page }) => {
  await openForm(page, "?for=rent");
  await expect(page.getByLabel(SALE)).not.toBeChecked();
  await expect(page.getByLabel(/^Only save it/)).toBeChecked();
  await expect(page.getByLabel("Price")).toHaveCount(0);
});
