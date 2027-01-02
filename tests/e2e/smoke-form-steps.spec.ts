import { mkdirSync } from "node:fs";
import { expect, type Page, test } from "@playwright/test";
import { problems } from "./accessibility";
import { chooseCategory, fieldsOf, nextStep, stepHeading } from "./form-steps";
import { CORS, mockSite } from "./smoke-helpers";
import { ID, signInMocked } from "./smoke-member";

/* The long forms, one step at a time, on a phone. */

const LISTING = "00000000-0000-4000-8000-000000000021";
const PHOTO = {
  name: "van.png",
  mimeType: "image/png",
  buffer: Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
    "base64"
  ),
};

const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });

const TABLES = /^(listing\w*|travel_plans)$/;

/** What the forms write to the database, by table. */
async function recordWrites(page: Page) {
  const writes: Record<string, object> = {};
  await page.route("**/rest/v1/**", async (route) => {
    const request = route.request();
    const method = request.method();
    const table = new URL(request.url()).pathname.split("/").pop() ?? "";
    if (method === "GET" && table === "listings" && writes.listings) {
      // What was just created is read once more.
      await route.fulfill({
        headers: CORS,
        json: {
          id: LISTING,
          ...writes.listings,
          listing_sales: [],
          listing_locations: [],
        },
      });
      return;
    }
    if (
      !(TABLES.test(table) && ["POST", "PATCH", "DELETE"].includes(method))
    ) {
      await route.fallback();
      return;
    }
    if (method !== "DELETE") {
      writes[table] = { ...writes[table], ...request.postDataJSON() };
    }
    await route.fulfill({
      status: method === "POST" ? 201 : 200,
      headers: CORS,
      json: table === "listings" ? { id: LISTING } : [],
    });
  });
  return writes;
}

async function open(page: Page, path: string) {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(path);
  await button(page, "Essential Only").click();
}

test.beforeEach(async ({ page }) => {
  await mockSite(page);
  await signInMocked(page);
});

async function shot(page: Page, name: string) {
  if (process.env.SCREENSHOTS) {
    mkdirSync(process.env.SCREENSHOTS, { recursive: true });
    await page.screenshot({
      path: `${process.env.SCREENSHOTS}/${name}.png`,
      fullPage: true,
    });
  }
}

async function chooseVehicle(page: Page) {
  await chooseCategory(page, "Vehicle");
  await nextStep(page, "Vehicle Details");
}

async function fillVehicle(page: Page) {
  await page.getByLabel("Title").fill("Camper van");
  await page.getByLabel("Make").fill("Toyota");
  await page.getByLabel("Model").fill("Hiace");
  await page.getByLabel("Year").fill("2012");
  await page.getByLabel("Mileage (km)").fill("210000");
}

test("a car is sent as before, after five short steps", async ({ page }) => {
  const writes = await recordWrites(page);
  await open(page, "/me/listings/create");
  await chooseVehicle(page);
  await fillVehicle(page);
  await nextStep(page, "Equipment and description");
  await page.getByLabel("Equipment", { exact: true }).fill("Bed");
  await page.keyboard.press("Enter");
  // Typed, but not added with the button.
  await page.getByLabel("Equipment", { exact: true }).fill("Stove");
  await page.getByLabel("Description").fill("Ready for the road.");
  await nextStep(page, "Price and place");
  await page.getByLabel("Price").fill("4500");
  await nextStep(page, "Check");
  await expect(stepHeading(page)).toContainText("Step 5 of 5");

  const summary = page.locator("main form");
  for (const text of ["Camper van", "Bed, Stove", "CZK 4,500", "210,000"]) {
    await expect(summary).toContainText(text);
  }
  expect(await problems(page)).toEqual([]);
  await shot(page, "steps-check");

  expect(writes).toEqual({});
  await button(page, "Create Listing").click();
  await expect(page).toHaveURL(new RegExp(`/me/listings/${LISTING}$`));
  // The address changes before the page does.
  await expect(
    page.getByRole("heading", { level: 1, name: "Edit Listing" })
  ).toBeVisible();
  expect(writes).toEqual({
    listings: {
      owner_id: ID,
      title: "Camper van",
      description: "Ready for the road.",
      category: "vehicle",
      condition: "good",
      photos: null,
      status: "for_sale",
      seller_business: false,
    },
    listing_vehicle_details: {
      listing_id: LISTING,
      make: "Toyota",
      model: "Hiace",
      year: 2012,
      mileage_km: 210_000,
      vin: "",
      equipment: ["Bed", "Stove"],
    },
    listing_sales: {
      listing_id: LISTING,
      price: 4500,
      currency: "CZK",
      status: "active",
    },
  });

  // Nothing is left of it, and "back" does not walk through empty steps.
  await page.goBack();
  await expect(stepHeading(page)).toContainText("Step 1 of 4");
  await chooseCategory(page, "Other");
  await nextStep(page, "Basic Information");
  await expect(page.getByLabel("Title")).toHaveValue("");
});

test("a new advert asks what it is, and a car gets its own steps", async ({
  page,
}) => {
  await open(page, "/me/listings/create");
  const category = page.getByRole("group", { name: "Category" });
  await expect(category.getByRole("radio", { checked: true })).toHaveCount(0);
  await button(page, "Next").click();
  await expect(stepHeading(page)).toContainText("Step 1 of 4");
  await expect(category.getByRole("radio").first()).toBeFocused();
  await expect(category).toHaveAccessibleDescription("Choose a category.");
  expect(await problems(page)).toEqual([]);
  await shot(page, "steps-category");

  await chooseCategory(page, "Vehicle");
  await expect(page.getByRole("alert")).toHaveCount(0);
  await expect(stepHeading(page)).toContainText("Step 1 of 5");
  await nextStep(page, "Vehicle Details");
});

test("next stops at the first wrong field of this step", async ({ page }) => {
  await open(page, "/me/listings/create");
  await chooseVehicle(page);
  await expect(page.getByRole("alert")).toHaveCount(0);
  await page.getByLabel("Title").fill("Camper van");
  await page.getByLabel("Model").fill("Hiace");
  await page.getByLabel("Year").fill("1800");
  await button(page, "Next").click();

  const make = page.getByLabel("Make");
  await expect(make).toBeFocused();
  await expect(make).toHaveAccessibleDescription("Fill this in.");
  await expect(page.getByLabel("Year")).toHaveAccessibleDescription(
    /^Enter a year between 1900/
  );
  await expect(page.getByRole("alert")).toHaveCount(2);
  // From the top: what is half under the header would count as too small.
  await page.evaluate(() => window.scrollTo(0, 0));
  expect(await problems(page)).toEqual([]);
  await shot(page, "steps-wrong");

  await make.fill("Toyota");
  await page.getByLabel("Year").fill("2012");
  await expect(page.getByRole("alert")).toHaveCount(0);
  await nextStep(page, "Equipment and description");
});

test("a new step starts at its top and says its name", async ({ page }) => {
  await open(page, "/me/listings/create");
  await chooseVehicle(page);
  const heading = stepHeading(page);
  await expect(heading).toBeFocused();
  await expect(heading).toHaveAccessibleName("Step 2 of 5 Vehicle Details");
  await fillVehicle(page);
  await nextStep(page, "Equipment and description");
  await expect(heading).toBeFocused();
  await expect(heading).toBeInViewport();
  // Also on the way back, where the browser remembers the end of the step.
  await button(page, "Back").click();
  await expect(heading).toContainText("Vehicle Details");
  await expect(heading).toBeFocused();
  await expect(heading).toBeInViewport({ ratio: 1 });
});

test("the back button of the phone goes one step back and loses nothing", async ({
  page,
}) => {
  await page.goto("/me/listings");
  await open(page, "/me/listings/create");
  await chooseVehicle(page);
  await fillVehicle(page);
  await nextStep(page, "Equipment and description");
  await page.getByLabel("Equipment", { exact: true }).fill("Stove");
  await page.goBack();
  await expect(page.getByLabel("Make")).toHaveValue("Toyota");
  await page.goForward();
  await expect(page.getByLabel("Equipment", { exact: true })).toHaveValue(
    "Stove"
  );
  await page.goBack();
  await page.goBack();
  await expect(page.getByLabel("Vehicle", { exact: true })).toBeChecked();
  await page.goBack();
  await expect(page).toHaveURL(/\/me\/listings$/);
});

test("a reload keeps the step and says that photos have to come again", async ({
  page,
}) => {
  await open(page, "/me/listings/create");
  await page.locator('input[type="file"]').setInputFiles(PHOTO);
  await expect(page.getByAltText("Preview 1")).toBeVisible();
  await chooseVehicle(page);
  await fillVehicle(page);
  await page.reload();
  await expect(stepHeading(page)).toContainText("Step 2 of 5");
  await expect(page.getByLabel("Make")).toHaveValue("Toyota");
  await button(page, "Back").click();
  const lost = page.getByText("The new photos were lost");
  await expect(lost).toBeVisible();
  await page.locator('input[type="file"]').setInputFiles(PHOTO);
  await expect(lost).toHaveCount(0);
});

test("photos that were not uploaded open their step", async ({ page }) => {
  await page.route("**/storage/v1/**", (route) =>
    route.fulfill({ status: 500, headers: CORS, json: { message: "no" } })
  );
  await page.route("**/api/**", (route) => route.fulfill({ status: 500 }));
  await open(page, "/me/listings/create");
  await page.locator('input[type="file"]').setInputFiles(PHOTO);
  await chooseCategory(page, "Other");
  await nextStep(page, "Basic Information");
  await page.getByLabel("Title").fill("Tent");
  await page.getByLabel("Description").fill("For two");
  await nextStep(page, "Price and place");
  await page.getByLabel("Price").fill("50");
  await nextStep(page, "Check");
  await button(page, "Create Listing").click();
  await expect(stepHeading(page)).toContainText("Photos and category");
  await expect(page.locator("main form").getByRole("alert")).toHaveText(
    "Failed to upload photos. Please try again."
  );
  await expect(page.getByAltText("Preview 1")).toBeVisible();
});

test("the last look leads back to every step", async ({ page }) => {
  await open(page, "/me/jobs/create");
  await page.getByLabel("Job title").fill("Fruit picker");
  await page.getByLabel("Company name").fill("Orchard");
  await chooseCategory(page, "Agriculture");
  await nextStep(page, "Location & Salary");
  await page.getByLabel("Location").fill("Nelson, New Zealand");
  await page.getByLabel("Salary Amount").fill("-5");
  await button(page, "Next").click();
  await expect(page.getByLabel("Salary Amount")).toBeFocused();
  await page.getByLabel("Salary Amount").fill("1200");
  await page.getByLabel("per week").check();
  await nextStep(page, "Description & Tags");
  await page.getByLabel("Job description").fill("Pick apples.");
  await nextStep(page, "Check");
  expect(await problems(page)).toEqual([]);
  await shot(page, "steps-job-check");
  for (const [step, field] of [
    ["Basic Information", "Job title"],
    ["Location & Salary", "Location"],
    ["Description & Tags", "Job description"],
  ]) {
    await button(page, `Edit: ${step}`).click();
    await expect(page.getByLabel(field, { exact: true })).not.toHaveValue("");
    while (!(await stepHeading(page).textContent())?.includes("Check")) {
      const before = (await stepHeading(page).textContent()) ?? "";
      await button(page, "Next").click();
      await expect(stepHeading(page)).not.toHaveText(before);
    }
  }
});

test("an advert that exists opens at any step and saves from there", async ({
  page,
}) => {
  await page.route("**/rest/v1/listings?*", (route) =>
    route.fulfill({
      headers: CORS,
      json: {
        id: LISTING,
        owner_id: ID,
        title: "Tent",
        description: "For two",
        category: "other",
        condition: "good",
        status: "for_sale",
        photos: [],
        created_at: "2026-01-01T00:00:00Z",
        listing_sales: [
          { price: 50, currency: "EUR", status: "active", is_active: true },
        ],
        listing_locations: [],
      },
    })
  );
  const writes = await recordWrites(page);
  await open(page, `/me/listings/${LISTING}`);
  await button(page, "Basic Information").click();
  await page.getByLabel("Title").fill("Tent for three");
  await button(page, "Price and place").click();
  await expect(page.getByLabel("Price")).toHaveValue("50");
  // A mistake in another step opens that step.
  await page.goBack();
  await page.getByLabel("Description").fill("");
  await page.goForward();
  await button(page, "Save Changes").click();
  await expect(page.getByLabel("Description")).toBeFocused();
  expect(writes).toEqual({});
  await page.getByLabel("Description").fill("Green");
  await button(page, "Save Changes").click();
  await expect(page).toHaveURL(/\/me\/listings$/);
  expect(writes.listings).toMatchObject({
    title: "Tent for three",
    description: "Green",
    category: "other",
    condition: "good",
  });
});

test("a trip is written in steps and survives a reload", async ({ page }) => {
  const writes = await recordWrites(page);
  await open(page, "/me/travel/create");
  await page.getByLabel("Trip Title").fill("Iceland in June");
  await page.getByLabel("Start Date").fill("2027-06-10");
  await page.getByLabel("End Date").fill("2027-06-01");
  await button(page, "Next").click();
  await expect(page.getByLabel("End Date")).toBeFocused();
  await page.getByLabel("End Date").fill("2027-06-20");
  await nextStep(page, "Itinerary");
  await page.getByLabel("Destinations").fill("Akureyri");
  await page.getByLabel("Activity title").fill("Hot springs");
  expect(await problems(page)).toEqual([]);
  await page.reload();
  await expect(page.getByLabel("Activity title")).toHaveValue("Hot springs");
  await nextStep(page, "Visibility & Sharing");
  await nextStep(page, "Check");
  await expect(page.locator("main form")).toContainText("Akureyri");
  await button(page, "Create Plan").click();
  await expect.poll(() => writes.travel_plans).toBeTruthy();
  expect(writes.travel_plans).toMatchObject({
    title: "Iceland in June",
    destinations: ["Akureyri"],
    start_date: "2027-06-10",
    end_date: "2027-06-20",
    notes: null,
    visibility: "PRIVATE",
    participant_ids: [],
  });
});

/** Empties the step, and what it then refuses has to be what it marks. */
async function marksWhatItRefuses(page: Page, names: string[]) {
  const typed = page
    .locator("main form")
    .locator("input:not([type=radio], [type=checkbox], [type=file]), textarea");
  for (const field of await typed.all()) {
    if ((await field.isVisible()) && (await field.inputValue())) {
      await field.fill("");
    }
  }
  await button(page, "Next").click();
  await expect
    .poll(() => fieldsOf(page))
    .toEqual({ marked: names, required: names, refused: names });
}

test("an advert marks exactly what it refuses when empty", async ({ page }) => {
  await open(page, "/me/listings/create");
  await marksWhatItRefuses(page, ["Category"]);
  await chooseVehicle(page);
  await marksWhatItRefuses(page, ["Title", "Make", "Model", "Year"]);
  await fillVehicle(page);
  await nextStep(page, "Equipment and description");
  await marksWhatItRefuses(page, ["Description"]);
  await page.getByLabel("Description").fill("Ready for the road.");
  await nextStep(page, "Price and place");
  await marksWhatItRefuses(page, ["Price"]);
});

test("a job marks exactly what it refuses when empty", async ({ page }) => {
  await open(page, "/me/jobs/create");
  await marksWhatItRefuses(page, ["Job title", "Company name", "Category"]);
  await shot(page, "required-job");
  await page.getByLabel("Job title").fill("Fruit picker");
  await page.getByLabel("Company name").fill("Orchard");
  await chooseCategory(page, "Agriculture");
  await nextStep(page, "Location & Salary");
  await marksWhatItRefuses(page, ["Location"]);
  await page.getByLabel("Location").fill("Nelson");
  await nextStep(page, "Description & Tags");
  await marksWhatItRefuses(page, ["Job description"]);
});

test("a trip marks exactly what it refuses when empty", async ({ page }) => {
  await open(page, "/me/travel/create");
  await marksWhatItRefuses(page, ["Trip Title"]);
});

test("a field around its control is marked when that is required", async ({
  page,
}) => {
  await open(page, "/rides/new");
  await expect(page.getByLabel("From", { exact: false }).first()).toBeVisible();
  const { marked, required } = await fieldsOf(page);
  expect(marked).toEqual(required);
  expect(marked).toHaveLength(6);
});

test("the pay of a job is in the money of its country", async ({ page }) => {
  await open(page, "/me/jobs/create");
  await page.getByLabel("Job title").fill("Apple picker");
  await page.getByLabel("Company name").fill("Hill Orchard");
  await chooseCategory(page, "Agriculture");
  await nextStep(page, "Location & Salary");
  const currency = page.getByRole("combobox", { name: /Currency/ });
  await expect(currency).toContainText("Select currency");
  await page.getByLabel("Location").first().fill("Hastings, New Zealand");
  await expect(currency).toContainText("NZD");

  // Nobody guesses whether it is for an hour or a month.
  await page.getByLabel("Salary Amount").fill("27");
  await button(page, "Next").click();
  await expect(page.locator("main form").getByRole("alert")).toHaveText(
    "Fill this in."
  );
  await page.getByLabel("per hour").check();
  await nextStep(page, "Description & Tags");
  await page.locator("main form textarea").first().fill("Pick apples.");
  await nextStep(page, "Check");
  await expect(page.locator("main form")).toContainText("per hour");
});
