import { expect, type Page, test } from "@playwright/test";
import { problems } from "./accessibility";
import { CORS, JOBS, mockSite } from "./smoke-helpers";

/* The maps of jobs, adverts and places, on a phone. No map server is asked. */

const AT = "2026-12-01T09:00:00Z";
const LISTINGS = [1, 2].map((n) => ({
  id: `00000000-0000-4000-8000-00000000001${n}`,
  owner_id: "00000000-0000-4000-8000-0000000000aa",
  title: `Toyota Estima 200${n} with a bed and a cooker`,
  description: "Ready for a trip.",
  category: "camping_gear",
  condition: "good",
  status: "for_sale",
  photos: [],
  created_at: AT,
  listing_sales: [
    { price: 8900, currency: "NZD", status: "active", is_active: true },
  ],
  listing_locations: [
    {
      id: `l${n}`,
      is_primary: true,
      latitude: -36 - n,
      longitude: 174.7,
      city_name: "Auckland",
      country_name: "New Zealand",
      city: "Auckland",
      country: "New Zealand",
    },
  ],
  listing_promotions: [],
}));
const ON_MAP = JOBS.map((job, n) => ({
  ...job,
  latitude: -33.8 + n,
  longitude: 151 + n,
}));

async function mockRows(page: Page, table: string, rows: object[]) {
  await page.route(`**/rest/v1/${table}?*`, (route) => {
    if (route.request().url().includes("job_promotions")) {
      return route.fulfill({ headers: CORS, json: [] });
    }
    const single = route.request().headers().accept?.includes("pgrst.object");
    return route.fulfill({
      headers: {
        ...CORS,
        "content-range": `0-${rows.length - 1}/${rows.length}`,
      },
      json: single ? rows[0] : rows,
    });
  });
}

const MAPS = [
  { name: "jobs", url: "/marketplace/jobs", pin: ON_MAP[0].title },
  { name: "adverts", url: "/marketplace/listings", pin: LISTINGS[0].title },
  {
    name: "one job",
    url: `/marketplace/jobs/${ON_MAP[0].id}`,
    pin: ON_MAP[0].location,
  },
  {
    name: "one advert",
    url: `/marketplace/listings/${LISTINGS[0].id}`,
    pin: "Auckland",
  },
];

async function openMap(page: Page, url: string) {
  await page.goto(url);
  if (!/\/0{8}-/.test(url)) {
    await page.getByRole("button", { name: /^map( view)?$/i }).click();
  }
  const map = page.locator(".leaflet-container");
  await map.scrollIntoViewIfNeeded();
  return map;
}

test.use({
  viewport: { width: 320, height: 740 },
  hasTouch: true,
  isMobile: true,
});
test.beforeEach(async ({ page }) => {
  await mockSite(page);
  await mockRows(page, "jobs", ON_MAP);
  await mockRows(page, "listings", LISTINGS);
});

for (const colorScheme of ["light", "dark"] as const) {
  test.describe(`${colorScheme} colours`, () => {
    test.use({ colorScheme });
    for (const { name, url, pin } of MAPS) {
      test(`the map of ${name} can be read and tapped`, async ({ page }) => {
        const map = await openMap(page, url);
        await map.getByRole("button", { name: pin }).click();
        const popup = map.locator(".leaflet-popup");
        await expect(popup).toBeVisible();
        for (const button of [
          map.getByRole("button", { name: "Zoom in" }),
          map.getByRole("button", { name: "Zoom out" }),
          popup.getByRole("button", { name: "Close", exact: true }),
        ]) {
          const box = await button.boundingBox();
          expect(
            Math.round(Math.min(box?.width ?? 0, box?.height ?? 0))
          ).toBeGreaterThanOrEqual(44);
        }
        // Once the map has moved, all of the popup is on it.
        await expect
          .poll(async () => {
            const [outer, inner] = await Promise.all([
              map.boundingBox(),
              popup.boundingBox(),
            ]);
            return (
              outer &&
              inner &&
              inner.x >= outer.x &&
              inner.y >= outer.y &&
              inner.x + inner.width <= outer.x + outer.width
            );
          })
          .toBe(true);
        await expect(popup).toHaveCSS("opacity", "1");
        if (process.env.SCREENSHOTS) {
          await page.screenshot({
            path: `${process.env.SCREENSHOTS}/${colorScheme}-${name.replace(" ", "-")}.png`,
          });
        }
        expect(await problems(page)).toEqual([]);
      });
    }
  });
}

test("the buttons of a map speak the language of the site", async ({
  page,
}) => {
  await page.addInitScript(() => localStorage.setItem("i18nextLng", "cs"));
  await page.goto("/stays/outdoors");
  const map = page.getByTestId("outdoor-map");
  await expect(map.getByRole("button", { name: "Přiblížit" })).toBeVisible();
  await expect(map.getByRole("button", { name: "Oddálit" })).toBeVisible();
});

test("a map stays where the visitor moved it", async ({ page }) => {
  const map = await openMap(page, "/marketplace/listings");
  const pin = map.locator(".leaflet-marker-icon").first();
  await expect(pin).toBeVisible();
  /** Where the pin is, once it has stopped. */
  const resting = async () => {
    let last = Number.NaN;
    await expect(async () => {
      const now = (await pin.boundingBox())?.x ?? 0;
      const same = now === last;
      last = now;
      expect(same).toBe(true);
    }).toPass({ intervals: [400] });
    return Math.round(last);
  };
  const before = await resting();
  await map.focus();
  await page.keyboard.press("ArrowRight");
  const moved = await resting();
  expect(moved).toBeLessThan(before - 40);
  // Typing draws the page again, with the same adverts.
  await page.getByPlaceholder("Search listings...").fill("Toyota");
  await page.waitForTimeout(1200);
  expect(await resting()).toBe(moved);
});

/** How many different places the map was at while it moved by one press. */
const placesOnTheWay = (page: Page) =>
  page.evaluate(async () => {
    const pane = document.querySelector<HTMLElement>(".leaflet-map-pane");
    const seen = new Set([pane?.style.transform]);
    document.querySelector<HTMLElement>(".leaflet-container")?.dispatchEvent(
      new KeyboardEvent("keydown", {
        keyCode: 39,
        bubbles: true,
      } as KeyboardEventInit)
    );
    for (let n = 0; n < 30; n++) {
      await new Promise(requestAnimationFrame);
      seen.add(pane?.style.transform);
    }
    return seen.size;
  });

for (const reducedMotion of ["reduce", "no-preference"] as const) {
  test(`a map moves at once for who asked for less motion: ${reducedMotion}`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion });
    for (const url of ["/stays/outdoors", "/marketplace/listings"]) {
      await (url.startsWith("/stays") ? page.goto(url) : openMap(page, url));
      const map = page.locator(".leaflet-container");
      await expect(map).toBeVisible();
      await map.focus();
      await page.waitForTimeout(400);
      const places = await placesOnTheWay(page);
      if (reducedMotion === "reduce") {
        expect(places).toBe(2);
      } else {
        expect(places).toBeGreaterThan(3);
      }
    }
  });
}
