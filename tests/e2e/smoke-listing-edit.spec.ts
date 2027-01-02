import { expect, test } from "@playwright/test";
import { problems } from "./accessibility";
import { mockSite } from "./smoke-helpers";
import { ID, signInMocked } from "./smoke-member";

const LISTING = "00000000-0000-4000-8000-000000000021";
const place = (city: string, latitude: number) => ({
  id: `00000000-0000-4000-8000-0000000000${latitude}`,
  listing_id: LISTING,
  city,
  country: "Czech Republic",
  latitude,
  longitude: 14.4,
  is_primary: latitude === 50,
});

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 351, height: 800 });
  await mockSite(page);
  await signInMocked(page);
  await page.route("**/rest/v1/listings?*", (route) =>
    route.fulfill({
      json: {
        id: LISTING,
        owner_id: ID,
        title: "Skoda Fabia",
        description: "Drives well",
        category: "vehicle",
        condition: "good",
        status: "for_sale",
        photos: [],
        created_at: "2026-01-01T00:00:00Z",
        listing_sales: [
          { price: 145_000, currency: "CZK", status: "active", is_active: true },
        ],
        listing_vehicle_details: {
          make: "Skoda",
          model: "Fabia",
          year: 2012,
          mileage_km: 100_000,
          inspection_valid_until: "2026-10-29",
          inspection_notes: "",
          equipment: [],
        },
        listing_locations: [place("Prague", 50), place("Brno", 49)],
      },
    })
  );
  await page.route("**/rest/v1/listing_offers?*", (route) =>
    route.fulfill({
      json: [
        {
          id: "00000000-0000-4000-8000-000000000031",
          listing_id: LISTING,
          buyer_id: "00000000-0000-4000-8000-000000000032",
          offered_price: 140_000,
          currency: "CZK",
          status: "pending",
          message: null,
          counter_price: null,
          created_at: "2026-01-02T00:00:00Z",
        },
      ],
    })
  );
});

const BUYER = "00000000-0000-4000-8000-000000000032";

test("the seller sees who made the offer and can write to them", async ({
  page,
}) => {
  await page.route("**/rpc/get_user_profile*", (route) =>
    route.fulfill({
      json:
        route.request().postDataJSON()?.p_user_id === BUYER
          ? [{ id: BUYER, name: "Petra", display_name: "Petra K." }]
          : [],
    })
  );
  await page.goto(`/me/listings/${LISTING}`);
  await expect(page.getByRole("link", { name: "Petra K." })).toHaveAttribute(
    "href",
    `/users/${BUYER}`
  );
  await expect(page.getByRole("button", { name: "Send Message" })).toBeVisible();
});

test("a listing sold to somebody else says so at once", async ({ page }) => {
  let asked = 0;
  await page.route("**/rest/v1/listings?*", (route) => {
    asked += 1;
    return route.fulfill({
      status: 406,
      json: { code: "PGRST116", message: "no rows" },
    });
  });
  await page.goto(`/me/listings/${LISTING}`);
  await expect(page.getByText("Listing not found")).toBeVisible();
  expect(asked).toBe(1);
});

for (const theme of ["light", "dark"]) {
  test(`editing an advert fits a phone in Czech: ${theme}`, async ({
    page,
  }) => {
    await page.addInitScript((value) => {
      localStorage.setItem("i18nextLng", "cs");
      localStorage.setItem("theme", value);
    }, theme);
    await page.goto(`/me/listings/${LISTING}`);
    await page.getByRole("button", { name: "Pouze nezbytné" }).click();
    const offers = page.getByText("Nabídky od kupujících");
    await expect(offers).toBeVisible();

    // One heading, and the buyer who waits comes before the form.
    await expect(page.getByText("Upravit inzerát")).toHaveCount(1);
    const offersTop = (await offers.boundingBox())?.y ?? 0;
    const formTop =
      (await page.getByLabel("Kategorie").boundingBox())?.y ?? 0;
    expect(offersTop).toBeLessThan(formTop);

    // Nothing sticks out of the box it is in, whichever step is open.
    const sticksOut = () => page.locator("main").evaluate((main) =>
      [...main.querySelectorAll("button, input, select, textarea")]
        .filter((element) => {
          const card = element.closest('[data-slot="card"]');
          const own = element.getBoundingClientRect();
          return card && own.right > card.getBoundingClientRect().right - 8;
        })
        .map((element) => element.textContent || element.id)
    );
    for (const [step, field] of [
      ["Fotky a kategorie", "Kategorie"],
      ["Detaily vozidla", "Název"],
      ["Výbava a popis", "Popis"],
      ["Cena a místo", "Cena"],
    ]) {
      await page.getByRole("button", { name: step }).click();
      await expect(page.getByLabel(field, { exact: true })).toBeVisible();
      expect(await sticksOut(), step).toEqual([]);
      expect(await problems(page), step).toEqual([]);
    }

    const save = await page
      .getByRole("button", { name: "Uložit změny" })
      .boundingBox();
    const cancel = await page
      .getByRole("button", { name: "Zrušit" })
      .boundingBox();
    expect(save?.height).toBe(cancel?.height);

    // Names in the language of the page.
    await expect(page.getByText("Prague, Česko")).toBeVisible();
    await expect(page.getByRole("combobox", { name: /Měna/ })).toContainText("CZK - česká koruna");
    await expect(page.getByText("3,4 %")).toBeVisible();
    // Vehicles cannot be lent, so there is nothing to set up.
    await expect(page.getByTestId("rental-settings")).toHaveCount(0);
    await expect(page.getByLabel("Jen uložit", { exact: true })).toBeVisible();
    expect(await problems(page)).toEqual([]);
    if (process.env.SCREENSHOTS) {
      await page.screenshot({
        path: `${process.env.SCREENSHOTS}/listing-edit-${theme}.png`,
        fullPage: true,
      });
    }
  });
}
