import { expect, type Page, test } from "@playwright/test";
import { problems } from "./accessibility";
import { CORS, mockSite } from "./smoke-helpers";
import { ID, signInMocked } from "./smoke-member";

/* The map of places outdoors, on a phone. Neither map server is asked. */

const HERE = "50.8500,14.3000,12";
const PLACES = [
  {
    id: "w7",
    kind: "hut",
    lat: 50.853,
    lng: 14.301,
    name: "Kamenice hut",
    website: "https://hut.example/",
    fee: false,
    water: true,
  },
  { id: "n1", kind: "shelter", lat: 50.86, lng: 14.31 },
  {
    id: "n2",
    kind: "tent",
    lat: 50.84,
    lng: 14.28,
    name: "Camp by the river",
    fee: true,
    vehicle: true,
  },
];

async function mockMap(page: Page, answer: () => object | null) {
  const asked: URL[] = [];
  await page.route("**/api/outdoors?*", async (route) => {
    const url = new URL(route.request().url());
    asked.push(url);
    const json = answer();
    const water = url.searchParams.get("what") === "water";
    await (json
      ? route.fulfill({
          json: water
            ? {
                places: [{ id: "n9", kind: "water", lat: 50.851, lng: 14.3 }],
                more: false,
              }
            : json,
        })
      : route.fulfill({ status: 502, json: { error: "busy" } }));
  });
  await page.route("**/tile.openstreetmap.org/**", (route) => route.abort());
  return asked;
}
const found = () => ({ places: PLACES, more: false });

test.use({ viewport: { width: 390, height: 844 } });
test.beforeEach(async ({ page }) => {
  await mockSite(page);
});

test("a place shows its exact position and what is known", async ({ page }) => {
  await page
    .context()
    .grantPermissions(["clipboard-read", "clipboard-write"]);
  const asked = await mockMap(page, found);
  await page.goto(`/stays/outdoors?at=${HERE}`);
  const nearest = page.getByTestId("outdoor-nearest").getByRole("listitem");
  await expect(nearest).toHaveCount(3);
  await expect(nearest.first()).toContainText("Kamenice hut");
  // Fixed squares, never where the visitor looks exactly.
  expect(asked.every(({ search }) => /lat=50&lng=14$/.test(search))).toBe(true);

  await nearest.first().getByRole("button").click();
  const card = page.getByTestId("outdoor-place");
  await expect(
    card.getByRole("heading", { name: "Kamenice hut" })
  ).toBeFocused();
  await expect(card).toContainText("50.85300, 14.30100");
  await expect(card).toContainText("Free");
  await expect(card).not.toContainText("Shower");
  await expect(card.getByRole("link", { name: "Navigate" })).toHaveAttribute(
    "href",
    "https://www.google.com/maps/dir/?api=1&destination=50.853,14.301"
  );
  await expect(
    card.getByRole("link", { name: "Record in OpenStreetMap" })
  ).toHaveAttribute("href", "https://www.openstreetmap.org/way/7");
  const website = card.getByRole("link", { name: "Website" });
  await expect(website).toHaveAttribute("href", "https://hut.example/");
  await expect(website).toHaveAttribute("rel", /nofollow/);
  await card.getByRole("button", { name: "Copy position" }).click();
  await expect(card.getByRole("button", { name: "Copied" })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    "50.85300, 14.30100"
  );
  await expect(page.getByTestId("may-sleep")).toContainText(
    "does not mean that sleeping is allowed"
  );
  // From the top: what is half under the header would count as too small.
  await page.evaluate(() => window.scrollTo(0, 0));
  expect(await problems(page)).toEqual([]);
});

test("a pin on the map opens the place as well", async ({ page }) => {
  await mockMap(page, () => ({ places: [PLACES[0]], more: false }));
  await page.goto(`/stays/outdoors?at=${HERE}`);
  await page.locator(".leaflet-marker-icon").click();
  await expect(page.getByTestId("outdoor-place")).toContainText("Kamenice hut");
});

test("pins in a town do not cover each other", async ({ page }) => {
  // Forty hostels in one street, as in the middle of a city.
  const street = Array.from({ length: 40 }, (_, index) => ({
    id: `n${100 + index}`,
    kind: "hostel",
    lat: 50.85 + index * 0.0001,
    lng: 14.3,
    name: `Hostel ${index}`,
  }));
  await mockMap(page, () => ({ places: street, more: false }));
  await page.goto(`/stays/outdoors?at=${HERE}`);
  const pins = page.locator(".leaflet-marker-icon");
  await expect(page.getByTestId("outdoor-status")).toHaveText(
    "Not every place fits here. Zoom in to see the rest."
  );
  expect(await pins.count()).toBeLessThan(5);
  // The list has them all the same, and a chosen one gets its pin.
  const nearest = page.getByTestId("outdoor-nearest");
  await expect(nearest.getByRole("listitem")).toHaveCount(8);
  await nearest.getByRole("button", { name: "Hostel 3", exact: true }).click();
  await expect(page.getByTestId("outdoor-place")).toContainText("Hostel 3");
  await expect(pins.locator(".bg-accent")).toHaveCount(1);
});

test("the filters stay in the address", async ({ page }) => {
  await mockMap(page, found);
  await page.goto(`/stays/outdoors?at=${HERE}`);
  const nearest = page.getByTestId("outdoor-nearest").getByRole("listitem");
  await expect(nearest).toHaveCount(3);
  await page.getByRole("button", { name: "Car or van" }).click();
  // The campsite takes vans.
  await expect(nearest).toHaveCount(1);
  await expect(nearest).toContainText("Camp by the river");
  await page.getByRole("button", { name: "Water and showers" }).click();
  await expect(nearest).toHaveCount(2);
  await page.reload();
  await expect(nearest).toHaveCount(2);
  await expect(page.getByRole("button", { name: "Car or van" })).toHaveAttribute(
    "aria-pressed",
    "true"
  );
});

test("the whole of Europe asks nobody, a town leads close", async ({
  page,
}) => {
  const asked = await mockMap(page, found);
  await page.route("**/nominatim.openstreetmap.org/**", (route) =>
    route.fulfill({
      json: route.request().url().includes("Nowhere")
        ? []
        : [{ lat: "50.85", lon: "14.30" }],
    })
  );
  await page.goto("/stays/outdoors");
  await expect(page.getByTestId("outdoor-status")).toContainText("Zoom in");
  expect(asked).toEqual([]);
  const town = page.getByLabel("Town or area");
  await town.fill("Nowhere");
  await town.press("Enter");
  await expect(page.getByText("This place was not found")).toBeVisible();
  await town.fill("Hřensko");
  await town.press("Enter");
  await expect(page.getByTestId("outdoor-nearest")).toContainText(
    "Kamenice hut"
  );
  await expect(page).toHaveURL(/at=50\.8500%2C14\.3000%2C12/);
});

test("around me works, and a refusal says what to do", async ({
  page,
  context,
}) => {
  await mockMap(page, found);
  await page.goto("/stays/outdoors");
  await page.getByRole("button", { name: "Around me" }).click();
  await expect(page.getByText("Check your browser permissions")).toBeVisible();
  await context.grantPermissions(["geolocation"]);
  await context.setGeolocation({ latitude: 50.86, longitude: 14.31 });
  await page.getByRole("button", { name: "Around me" }).click();
  await expect(
    page.getByTestId("outdoor-nearest").getByRole("listitem").first()
  ).toContainText("Shelter");
});

test("a silent map server offers another try", async ({ page }) => {
  let works = false;
  await mockMap(page, () => (works ? found() : null));
  await page.goto(`/stays/outdoors?at=${HERE}`);
  const again = page.getByRole("button", { name: "Try again" });
  await expect(again).toBeVisible();
  works = true;
  await again.click();
  await expect(page.getByTestId("outdoor-nearest")).toBeVisible();
});

test("both kinds of places to stay lead to each other", async ({ page }) => {
  await mockMap(page, found);
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/stays/outdoors");
  await expect(
    page.getByTestId("area-tabs").getByRole("link", { name: "Stays" })
  ).toHaveAttribute("aria-current", "page");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    )
  ).toBeLessThanOrEqual(0);
  await page.getByRole("link", { name: "With people" }).click();
  await expect(page).toHaveURL(/\/stays$/);
  // The tab stays marked on the list of beds, and leads back to the map.
  const tab = page.getByTestId("area-tabs").getByRole("link", { name: "Stays" });
  await expect(tab).toHaveAttribute("aria-current", "page");
  await tab.click();
  await expect(page).toHaveURL(/\/stays\/outdoors$/);
  await page.getByRole("link", { name: "With people" }).click();
  await page.getByRole("link", { name: "Outdoors", exact: true }).click();
  await expect(page).toHaveURL(/\/stays\/outdoors$/);
});

const SPOT = {
  id: "00000000-0000-4000-8000-000000000041",
  kind: "tent",
  name: "Meadow above the village",
  note: "Flat, room for two tents. Ask at the last farm.",
  lat: 50.8512,
  lng: 14.3005,
  access: "asked",
  free: true,
  created_at: "2026-12-30T10:00:00Z",
  updated_at: "2026-12-30T10:00:00Z",
};

/** The places of members, and what was written. */
async function mockSpots(page: Page, author?: string) {
  const writes: { method: string; row: Record<string, unknown> }[] = [];
  await page.route("**/rest/v1/outdoor_spots*", async (route) => {
    const request = route.request();
    if (request.method() === "OPTIONS") {
      await route.fallback();
      return;
    }
    if (request.method() !== "GET") {
      writes.push({ method: request.method(), row: request.postDataJSON() });
    }
    const single = request.headers().accept?.includes("pgrst.object");
    await route.fulfill({ headers: CORS, json: single ? SPOT : [SPOT] });
  });
  await page.route("**/rest/v1/rpc/spot_author", (route) =>
    route.fulfill({
      headers: CORS,
      json: author ? [{ member_id: author, name: "Mia", picture: null }] : [],
    })
  );
  return writes;
}

test("a place of a member is on the map and has its own page", async ({
  page,
}) => {
  await mockMap(page, () => ({ places: [], more: false }));
  await mockSpots(page);
  await page.goto(`/stays/outdoors?at=${HERE}`);
  await page
    .getByTestId("outdoor-nearest")
    .getByRole("button", { name: SPOT.name })
    .click();
  const card = page.getByTestId("outdoor-place");
  await expect(card).toContainText("the owner agreed");
  await expect(card).not.toContainText("OpenStreetMap");
  await card.getByRole("link", { name: SPOT.name }).click();
  await expect(page).toHaveURL(new RegExp(`/stays/outdoors/${SPOT.id}$`));
  await expect(
    page.getByRole("heading", { level: 1, name: SPOT.name })
  ).toBeVisible();
  await expect(card).toContainText("50.85120, 14.30050");
  // A guest learns that a member wrote it, not who.
  await expect(card).toContainText("Added by a member");
  await expect(card.getByRole("link", { name: "Mia" })).toHaveCount(0);
  await page.evaluate(() => window.scrollTo(0, 0));
  expect(await problems(page)).toEqual([]);
});

test("a member marks a place and adds it", async ({ page }) => {
  await signInMocked(page);
  await mockMap(page, () => ({ places: [], more: false }));
  const writes = await mockSpots(page, ID);
  await page.goto(`/stays/outdoors?at=${HERE}`);
  await page.getByRole("link", { name: "Add a place" }).click();
  const form = page.getByTestId("spot-form");
  await form.getByRole("button", { name: "Put on the map" }).click();
  await expect(form.getByLabel("Latitude")).toBeFocused();
  expect(writes).toEqual([]);

  // The middle of the picker is where the map before was.
  await page.getByTestId("spot-picker").click();
  await expect(form.getByLabel("Latitude")).toHaveValue(/^50\.8[45]/);
  await form.getByLabel("Longitude").fill("14,3005");
  // The answers have to fit the question, "Tent" did not.
  await expect(
    form.getByLabel("What kind of place is it").locator("option")
  ).toHaveText([
    "Place for a tent",
    "Place for a car or van",
    "Shelter",
    "Drinking water",
  ]);
  await form.getByLabel("Name").fill(SPOT.name);
  await form.getByLabel("What to know").fill(SPOT.note);
  await form.getByLabel("Who allows it").selectOption("asked");
  await page.evaluate(() => window.scrollTo(0, 0));
  expect(await problems(page)).toEqual([]);
  await form.getByRole("button", { name: "Put on the map" }).click();
  await expect(page).toHaveURL(new RegExp(`/stays/outdoors/${SPOT.id}$`));
  expect(writes).toEqual([
    {
      method: "POST",
      row: expect.objectContaining({
        owner_id: ID,
        kind: "tent",
        name: SPOT.name,
        lng: 14.3005,
        access: "asked",
        free: null,
      }),
    },
  ]);
  // It is the member's own: to change and to delete, not to report.
  await expect(page.getByRole("link", { name: "Change the place" })).toBeVisible();
  await expect(page.getByRole("button", { name: /report/i })).toHaveCount(0);
  await page.getByRole("button", { name: "Delete" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete" }).click();
  await expect(page).toHaveURL(/\/stays\/outdoors(\?|$)/);
  expect(writes.at(-1)?.method).toBe("DELETE");
});

test("a guest is asked to sign in before adding", async ({ page }) => {
  await page.goto("/stays/spot");
  await expect(page.getByText("Sign in to add a place.")).toBeVisible();
  await expect(page.getByTestId("spot-form")).toHaveCount(0);
});

/** The least a phone writes about 50° 51' N, 14° 18' E. */
function photoWithPosition(): Buffer {
  const block = Buffer.alloc(128);
  block.write("II");
  block.writeUInt16LE(42, 2);
  block.writeUInt32LE(8, 4);
  block.writeUInt16LE(1, 8);
  block.writeUInt16LE(0x8825, 10);
  block.writeUInt32LE(26, 18);
  block.writeUInt16LE(4, 26);
  for (const [n, value] of ["N", 80, "E", 104].entries()) {
    block.writeUInt16LE(n + 1, 28 + n * 12);
    if (typeof value === "string") {
      block.write(value, 36 + n * 12);
    } else {
      block.writeUInt32LE(value, 36 + n * 12);
    }
  }
  for (const [n, value] of [50, 51, 0, 14, 18, 0].entries()) {
    block.writeUInt32LE(value, 80 + n * 8);
    block.writeUInt32LE(1, 84 + n * 8);
  }
  return Buffer.concat([Buffer.from("Exif\0\0"), block]);
}

test("a photo marks the place and suggests a name", async ({ page }) => {
  await signInMocked(page);
  await mockMap(page, () => ({ places: [], more: false }));
  const writes = await mockSpots(page, ID);
  const asked: URL[] = [];
  await page.route("https://nominatim.openstreetmap.org/reverse*", (route) => {
    asked.push(new URL(route.request().url()));
    return route.fulfill({ headers: CORS, json: { address: { village: "Kamenice", county: "Far" } } });
  });
  await page.goto("/stays/spot");
  const form = page.getByTestId("spot-form");
  const choose = async (buffer: Buffer) => {
    const opened = page.waitForEvent("filechooser");
    await form.getByRole("button", { name: "Take the position from a photo" }).click();
    await (await opened).setFiles({ name: "a.jpg", mimeType: "image/jpeg", buffer });
  };
  await choose(Buffer.from("a picture"));
  await expect(form.getByText(/does not say where it was taken/)).toBeVisible();
  await expect(form.getByLabel("Latitude")).toHaveValue("");
  expect(asked).toEqual([]);

  await choose(photoWithPosition());
  await expect(form.getByText(/Marked from the photo/)).toBeVisible();
  await expect(form.getByLabel("Latitude")).toHaveValue("50.850000");
  await expect(form.getByLabel("Longitude")).toHaveValue("14.300000");
  await expect(form.getByLabel("Name")).toHaveValue("Kamenice");
  expect(asked.map(({ searchParams }) => searchParams.get("lat"))).toEqual(["50.850"]);

  // What somebody wrote stays.
  await form.getByLabel("Name").fill("Our meadow");
  await choose(photoWithPosition());
  await expect.poll(() => asked.length).toBe(2);
  await expect(form.getByText(/Marked from the photo/)).toBeVisible();
  await expect(form.getByLabel("Name")).toHaveValue("Our meadow");
  await page.evaluate(() => window.scrollTo(0, 0));
  expect(await problems(page)).toEqual([]);
  expect(writes).toEqual([]);
  if (process.env.SCREENSHOTS) {
    await page.screenshot({ path: `${process.env.SCREENSHOTS}/spot-photo.png`, fullPage: true });
  }
});
