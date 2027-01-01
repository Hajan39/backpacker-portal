import { mkdirSync } from "node:fs";
import { expect, type Page, test } from "@playwright/test";
import { problems } from "./accessibility";
import { chooseCategory, nextStep } from "./form-steps";
import { mockSite } from "./smoke-helpers";
import { signInMocked } from "./smoke-member";

const SALE = "Sell it on the marketplace";

async function openForm(page: Page, query = "") {
  await page.setViewportSize({ width: 390, height: 844 });
  await mockSite(page);
  await signInMocked(page);
  await page.goto(`/me/listings/create${query}`);
  await page.getByRole("button", { name: "Essential Only" }).click();
}

/** Fills in what a thing needs and opens the step with the price. */
async function toPrice(page: Page, category?: string) {
  if (category) {
    await chooseCategory(page, category);
  }
  await nextStep(page, "Basic Information");
  await page.getByLabel("Title").fill("Tent");
  await page.getByLabel("Description").fill("For two");
  await nextStep(page, "Price and place");
}

test("a new advert is for sale and asks for a price", async ({ page }) => {
  await openForm(page);
  await chooseCategory(page, "Vehicle");
  await nextStep(page, "Vehicle Details");
  await page.getByLabel("Title").fill("Camper van");
  await page.getByLabel("Make").fill("Toyota");
  await page.getByLabel("Model").fill("Hiace");
  await nextStep(page, "Equipment and description");
  await expect(page.getByLabel("VIN")).toBeHidden();
  await page.getByText("More about the vehicle").click();
  await expect(page.getByLabel("VIN")).toBeVisible();
  expect(await problems(page)).toEqual([]);
  if (process.env.SCREENSHOTS) {
    mkdirSync(process.env.SCREENSHOTS, { recursive: true });
    await page.screenshot({
      path: `${process.env.SCREENSHOTS}/listing-form.png`,
      fullPage: true,
    });
  }
  await page.getByLabel("Description").fill("Ready for the road");
  await nextStep(page, "Price and place");
  await expect(page.getByLabel(SALE)).toBeChecked();
  await expect(page.getByLabel("Price")).toHaveValue("");
  expect(await problems(page)).toEqual([]);
});

test("the currency follows the country until somebody chooses", async ({
  page,
}) => {
  await openForm(page);
  await toPrice(page, "Other");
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
  await toPrice(page);
  await expect(page.getByLabel(SALE)).not.toBeChecked();
  await expect(page.getByLabel("Only save it")).toBeChecked();
  await expect(page.getByLabel("Price")).toHaveCount(0);
});

test("an advert says whether a business sells", async ({ page }) => {
  await openForm(page);
  await toPrice(page, "Other");
  const box = page.getByLabel("I sell or lend as a business");
  await expect(box).not.toBeChecked();
  await box.check();
  await expect(
    page.getByRole("button", { name: "Help" }).last()
  ).toHaveAccessibleDescription("I sell or lend as a business");
  await page.getByRole("button", { name: "Help" }).last().click();
  await expect(page.getByText("The law asks a business")).toBeVisible();
});

for (const [business, text] of [
  [true, "Sells as a business."],
  [false, "Private person."],
  [null, ""],
] as const) {
  test(`the buyer sees who sells: ${business}`, async ({ page }) => {
    await mockSite(page);
    const id = "00000000-0000-4000-8000-000000000021";
    await page.route("**/rest/v1/listings?*", (route) =>
      route.fulfill({
        json: {
          id,
          owner_id: "00000000-0000-4000-8000-000000000032",
          title: "Tent",
          description: "For two",
          category: "other",
          status: "for_sale",
          photos: [],
          seller_business: business,
          created_at: "2026-01-01T00:00:00Z",
          listing_sales: [{ price: 50, currency: "EUR", status: "active" }],
          listing_locations: [],
        },
      })
    );
    await page.goto(`/marketplace/listings/${id}`);
    await expect(page.getByRole("heading", { name: "Tent" })).toBeVisible();
    const kind = page.getByText(/^(Sells as a business|Private person)\./);
    if (text) {
      await expect(kind).toContainText(text);
    } else {
      await expect(kind).toHaveCount(0);
    }
  });
}

test("a reload does not lose an advert, giving it up does", async ({
  page,
}) => {
  await openForm(page);
  const title = page.getByLabel("Title");
  await chooseCategory(page, "Other");
  await nextStep(page, "Basic Information");
  await title.fill("Tent for two");
  await page.getByLabel("Description").fill("Green");
  await nextStep(page, "Price and place");
  await page.getByLabel("Price").fill("120");
  // The same step opens again.
  await page.reload();
  await expect(page.getByLabel("Price")).toHaveValue("120");
  await page.getByRole("button", { name: "Back", exact: true }).click();
  await expect(title).toHaveValue("Tent for two");

  // Lending starts from other answers and does not take over this advert.
  await page.goto("/me/listings/create?for=rent");
  await nextStep(page, "Basic Information");
  await expect(title).toHaveValue("");
  await page.goto("/me/listings/create");
  await nextStep(page, "Basic Information");
  await expect(title).toHaveValue("Tent for two");
  await page.getByRole("button", { name: "Back", exact: true }).click();
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page).toHaveURL(/\/me\/listings$/);
  await page.goto("/me/listings/create");
  await chooseCategory(page, "Other");
  await nextStep(page, "Basic Information");
  await expect(title).toHaveValue("");
});

test("a reload does not lose a job either", async ({
  page,
}) => {
  await mockSite(page);
  await signInMocked(page);
  await page.goto("/me/jobs/create");
  const title = page.getByLabel("Job title");
  await title.fill("Fruit picker");
  await page.reload();
  await expect(title).toHaveValue("Fruit picker");
  const drafts = () =>
    page.evaluate(() =>
      Object.keys(sessionStorage).filter((key) => key.startsWith("draft:"))
    );
  expect(await drafts()).toHaveLength(1);
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page).toHaveURL(/\/me\/jobs$/);
  expect(await drafts()).toEqual([]);
});
