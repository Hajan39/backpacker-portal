import { expect, type Page, test } from "@playwright/test";
import sharp from "sharp";
import { problems } from "./accessibility";
import { nextStep } from "./form-steps";
import { CORS, mockSite } from "./smoke-helpers";
import { ID, signInMocked } from "./smoke-member";

/* Places to stay: the list, one offer and the form, on a phone. */

const STAY = {
  id: "00000000-0000-4000-8000-000000000031",
  kind: "work",
  title: "Bed on an orchard",
  description: "A room in the house, ten minutes from the beach.",
  town: "Nelson",
  country_code: "NZ",
  place: "room",
  guests: 2,
  perks: ["meals", "wifi"],
  available_from: null,
  available_to: null,
  min_nights: 14,
  max_nights: null,
  tasks: "Feeding the chickens and weeding",
  hours_per_week: 20,
  days_per_week: 5,
  pay_per_week: null,
  currency: null,
  listed_until: "2999-01-01",
  ended_at: null,
  created_at: "2026-12-30T10:00:00Z",
  updated_at: "2026-12-30T10:00:00Z",
  photos: [] as string[],
};

/** What was asked for and what was written. */
async function mockStays(page: Page, host?: string, stay = STAY) {
  const reads: URL[] = [];
  const writes: { method: string; row: Record<string, unknown> }[] = [];
  await page.route("**/rest/v1/stay_offers*", async (route) => {
    const request = route.request();
    if (request.method() === "OPTIONS") {
      await route.fallback();
      return;
    }
    const url = new URL(request.url());
    if (request.method() === "GET") {
      reads.push(url);
    } else {
      writes.push({ method: request.method(), row: request.postDataJSON() });
    }
    const single = request.headers().accept?.includes("pgrst.object");
    const mine = url.searchParams.has("owner_id");
    await route.fulfill({
      headers: CORS,
      json: single ? stay : mine ? [] : [stay],
    });
  });
  await page.route("**/rest/v1/rpc/stay_host", (route) =>
    route.fulfill({
      headers: CORS,
      json: host ? [{ member_id: host, name: "Mia", picture: null }] : [],
    })
  );
  return { reads, writes };
}

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await mockSite(page);
});

test("a guest finds a place and reads the rules, not whose it is", async ({
  page,
}) => {
  const { reads } = await mockStays(page);

  await page.goto("/stays");
  await page.getByLabel("Cost").selectOption("work");
  await page.getByLabel("Town").fill("Nelson");
  await expect.poll(() => reads.at(-1)?.search).toContain("town_key=ilike");
  expect(reads.at(-1)?.searchParams.get("kind")).toBe("eq.work");
  expect(reads.every((url) => !url.search.includes("owner_id"))).toBe(true);
  expect(await problems(page)).toEqual([]);

  await page.getByRole("link", { name: STAY.title }).click();
  await expect(page.getByText(STAY.tasks)).toBeVisible();
  await expect(page.getByTestId("work-note")).toContainText("minimum wage");
  await expect(page.getByTestId("work-note")).toContainText("2 hours of help");
  await expect(
    page.getByRole("link", { name: "Rules in New Zealand" })
  ).toHaveAttribute("href", /employment\.govt\.nz/);
  await expect(page.getByText("Sign in to see who offers it")).toBeVisible();
  await expect(page.getByRole("button", { name: "Send Message" })).toHaveCount(0);
  expect(await problems(page)).toEqual([]);
});

test("an empty list leads to the map of places outside", async ({ page }) => {
  await mockStays(page);
  await page.route("**/rest/v1/stay_offers*", (route) =>
    route.fulfill({ headers: CORS, json: [] })
  );
  await page.route("**/tile.openstreetmap.org/**", (route) => route.abort());
  await page.goto("/stays");
  await expect(page.getByText("No places found")).toBeVisible();
  await page
    .getByRole("button", { name: "Sleeping outdoors or in a car" })
    .click();
  await expect(page).toHaveURL(/\/stays\/outdoors$/);
  await expect(page.getByTestId("outdoor-map")).toBeVisible();
});

test("a member offers a place for help", async ({ page }) => {
  await signInMocked(page);
  const { writes } = await mockStays(page, ID);
  await page.goto("/stays/new");
  const publish = page.getByRole("button", { name: "Publish" });
  await page.getByLabel("For help", { exact: true }).check();
  await page.getByLabel("Meals").check();
  // From the top: what is half under the header would count as too small.
  await page.evaluate(() => window.scrollTo(0, 0));
  expect(await problems(page)).toEqual([]);
  await nextStep(page, "Description and place");

  await page.getByRole("button", { name: "Next", exact: true }).click();
  await expect(page.getByLabel("Heading")).toBeFocused();
  await page.getByLabel("Heading").fill(STAY.title);
  await page.getByLabel("Town").fill(STAY.town);
  await page.getByLabel("Country").selectOption("NZ");
  await page.getByLabel("Description").fill(STAY.description);
  expect(await problems(page)).toEqual([]);
  await nextStep(page, "The help");

  await page.getByLabel("What the work is").fill(STAY.tasks);
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await expect(page.getByText("Enter 1 to 30 hours.")).toBeVisible();
  await page.getByLabel("Hours a week").fill("20");
  await page.getByTestId("choice-days_per_week").getByLabel("5").check();
  expect(await problems(page)).toEqual([]);
  await nextStep(page, "When");
  await nextStep(page, "Check");
  expect(writes).toEqual([]);
  await publish.click();
  await expect(page).toHaveURL(new RegExp(`/stays/${STAY.id}$`));
  expect(writes[0]).toMatchObject({
    method: "POST",
    row: { owner_id: ID, kind: "work", hours_per_week: 20, perks: ["meals"] },
  });

  await page.getByRole("button", { name: "Take off the site" }).click();
  await expect.poll(() => writes.at(-1)?.row).toHaveProperty("ended_at");
  await page.getByRole("link", { name: "Change the offer" }).click();
  await page.getByLabel("Free", { exact: true }).check();
  await expect(page.getByLabel("Hours a week")).toHaveCount(0);
  await page.getByRole("button", { name: "Save" }).click();
  await expect
    .poll(() => writes.at(-1)?.row)
    .toMatchObject({ kind: "free", hours_per_week: null, ended_at: null });
});

test("another member sees who offers it and can write", async ({ page }) => {
  await signInMocked(page);
  await mockStays(page, "00000000-0000-4000-8000-0000000000bb");
  await page.goto(`/stays/${STAY.id}`);
  await expect(page.getByRole("link", { name: "Mia" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Send Message" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Report" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Delete" })).toHaveCount(0);
});

test("an offer opened while typing a town stays open", async ({ page }) => {
  await mockStays(page);
  await page.goto("/stays");
  const offer = page.getByRole("link", { name: STAY.title });
  await expect(offer).toBeVisible();
  // On a slow connection the page of the offer takes longer than the filter.
  await page.route("**/assets/*.js", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    await route.continue();
  });
  await page.getByLabel("Town").fill("Nel");
  await offer.click();
  await expect(page.getByText(STAY.tasks)).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`/stays/${STAY.id}$`));
});

/** What a phone makes: with the place where it was taken and the phone itself. */
const phonePhoto = async (name: string, background: string) => ({
  name,
  mimeType: "image/jpeg",
  buffer: await sharp({
    create: { width: 2400, height: 1200, channels: 3, background },
  })
    .withExif({
      IFD0: { Model: "Secret Phone" },
      IFD3: { GPSLatitudeRef: "S", GPSLatitude: "41/1 16/1 0/1" },
    })
    .jpeg()
    .toBuffer(),
});

test("photos are sent without the place, in the chosen order", async ({
  page,
}) => {
  await signInMocked(page);
  const old = "https://mock-project.supabase.co/storage/v1/object/public/stays/old.jpg";
  const { writes } = await mockStays(page, ID, { ...STAY, photos: [old] });
  // The browser does not show the bytes of a form with files, so keep them here.
  await page.addInitScript(() => {
    const kept: Promise<number[]>[] = [];
    Object.assign(window, { kept });
    const send = window.fetch;
    window.fetch = (input, init) => {
      if (init?.body instanceof FormData) {
        for (const part of init.body.values()) {
          if (part instanceof Blob) {
            kept.push(part.arrayBuffer().then((all) => [...new Uint8Array(all)]));
          }
        }
      }
      return send(input, init);
    };
  });
  const uploads: string[] = [];
  await page.route("**/storage/v1/object/**", async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    if (request.method() === "POST" && !path.includes("/list/")) {
      uploads.push(path);
    }
    await route.fulfill({ headers: CORS, json: path.includes("/list/") ? [] : {} });
  });

  await page.goto(`/stays/${STAY.id}/edit`);
  await page.getByRole("button", { name: "Essential Only" }).click();
  await page.getByRole("button", { name: "Description and place" }).click();
  const photos = [
    await phonePhoto("image.jpg", "#0a0"),
    await phonePhoto("image.jpg", "#00a"),
  ];
  const seen = await sharp(photos[0]?.buffer).metadata();
  expect(seen.exif?.includes("Secret Phone")).toBe(true);
  await page.locator('input[type="file"]').setInputFiles(photos);
  await expect(page.getByRole("img", { name: /^Preview/ })).toHaveCount(3);
  // What the photos must not show is behind the question mark.
  await page
    .getByRole("group", { name: "Photos" })
    .getByRole("button", { name: "Help" })
    .click();
  await expect(page.getByText("Do not photograph the house number")).toBeVisible();
  await page.keyboard.press("Escape");
  // The focus goes back to the question mark and scrolls to it.
  await expect(page.getByText("Do not photograph the house number")).toHaveCount(0);
  // From the top: what is half under the header would count as too small.
  await page.evaluate(() => window.scrollTo(0, 0));
  // Many photos do not make the page wider than the phone.
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth)
  ).toBe(390);
  expect(await problems(page)).toEqual([]);

  // The last one goes to the front, and the button stays under the finger.
  await page.getByRole("button", { name: "Move photo 3 forward" }).click();
  await expect(page.getByRole("button", { name: "Move photo 2 forward" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Move photo 1 forward" })).toBeFocused();
  await page.getByRole("button", { name: "Save" }).click();
  await expect.poll(() => writes.length).toBe(1);

  const sent = writes[0]?.row.photos as string[];
  expect(sent).toHaveLength(3);
  expect(sent[1]).toBe(old);
  expect(uploads).toHaveLength(2);
  for (const path of uploads) {
    expect(path).toMatch(/\/object\/stays\/[0-9a-f-]{36}\.jpg$/);
  }
  expect(uploads.join()).not.toContain(ID);
  const files = await page.evaluate(() =>
    Promise.all((window as unknown as { kept: Promise<number[]>[] }).kept)
  );
  expect(files).toHaveLength(2);
  for (const bytes of files) {
    const file = Buffer.from(bytes);
    const { exif, xmp, iptc, width, format } = await sharp(file).metadata();
    expect({ exif, xmp, iptc, width, format }).toEqual({ width: 1600, format: "jpeg" });
    expect(file.includes("Secret Phone")).toBe(false);
  }
});

test("a guest sees the first photo on the card and all of them inside", async ({
  page,
}) => {
  const photo = await sharp({
    create: { width: 40, height: 30, channels: 3, background: "#0a0" },
  })
    .jpeg()
    .toBuffer();
  const photos = ["a", "b"].map(
    (name) => `https://mock-project.supabase.co/storage/v1/object/public/stays/${name}.jpg`
  );
  await page.route("**/storage/v1/object/public/stays/*", (route) =>
    route.fulfill({ body: photo, contentType: "image/jpeg" })
  );
  await mockStays(page, undefined, { ...STAY, photos });
  await page.goto("/stays");
  const card = page.getByTestId("stay");
  await expect(card.locator("img")).toHaveAttribute("src", photos[0] ?? "");
  // The photo is a part of the card that opens the offer.
  await card.click({ position: { x: 30, y: 30 } });
  await page.getByRole("button", { name: "Photo 2" }).click();
  await expect(page.getByRole("img", { name: STAY.title })).toHaveAttribute(
    "src",
    photos[1] ?? ""
  );
  expect(await problems(page)).toEqual([]);
});

test("a member asks to be told about new places", async ({ page }) => {
  await signInMocked(page);
  await mockStays(page, ID);
  const saved: Record<string, unknown>[] = [];
  await page.route("**/rest/v1/listing_watches*", async (route) => {
    const request = route.request();
    if (request.method() === "POST") {
      saved.push(request.postDataJSON());
    }
    if (request.method() === "OPTIONS") {
      await route.fallback();
      return;
    }
    await route.fulfill({ headers: CORS, json: [] });
  });
  await page.goto("/stays");
  const tell = page.getByRole("button", { name: "Tell me about new ones" });
  await expect(page.getByRole("link", { name: STAY.title })).toBeVisible();
  // Without a filter it would be every place there is.
  await expect(tell).toHaveCount(0);
  await page.getByLabel("Country").selectOption("NZ");
  await expect(tell).toBeVisible();
  // The list waits until the typing ends. The button must not: a click before
  // that would save the search without the town.
  await page.clock.install();
  await page.clock.pauseAt(new Date(Date.now() + 60_000));
  await page.getByLabel("Town").fill("Nelson");
  await expect(
    page.getByText("A place to stay · in Nelson · New Zealand")
  ).toBeVisible();
  await page.clock.resume();
  await tell.click();
  await expect(
    page.getByText("Done. You will be told about new ones.")
  ).toBeVisible();
  expect(saved).toEqual([
    expect.objectContaining({
      owner_id: ID,
      kind: "stay",
      country: "NZ",
      place: "Nelson",
      category: null,
    }),
  ]);
  // From the top: what is half under the header would count as too small.
  await page.evaluate(() => window.scrollTo(0, 0));
  expect(await problems(page)).toEqual([]);

  // The same can be written by hand among the saved searches.
  await page.getByRole("link", { name: "Manage alerts" }).click();
  await page.getByLabel("A place to stay", { exact: true }).check();
  await page.getByLabel("Country").selectOption("AU");
  await page.getByLabel("Cost").selectOption("work");
  expect(await problems(page)).toEqual([]);
  await page.getByRole("button", { name: "Create alert" }).click();
  await expect
    .poll(() => saved.at(-1))
    .toMatchObject({
      kind: "stay",
      country: "AU",
      place: null,
      category: "work",
      name: "A place to stay · For help · Australia",
    });
});
