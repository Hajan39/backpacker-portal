import { expect, test } from "@playwright/test";
import { openInApp } from "./app-phone";
import { JOBS } from "./smoke-helpers";

/*
 * Not a test of anything: it draws the app for App Store and Google Play with
 * made-up adverts, in the sizes docs/mobile-app.md names. No real member, no
 * number of members and no review is in them.
 */

const SIZES = [
  // 1320 x 2868 and 1206 x 2622, the two sizes of an iPhone.
  {
    folder: "app-store/iphone-6.9",
    phone: "ios",
    width: 440,
    height: 956,
    scale: 3,
  },
  {
    folder: "app-store/iphone-6.3",
    phone: "ios",
    width: 402,
    height: 874,
    scale: 3,
  },
  // 1080 x 2340
  {
    folder: "google-play/phone",
    phone: "android",
    width: 360,
    height: 780,
    scale: 3,
  },
] as const;

const TEXTS = {
  en: {
    jobs: [
      [
        "Apple picker for the season",
        "Example Orchard",
        "Hawke's Bay, New Zealand",
        "Pick apples from February to April. A bed in a shared house on the farm is included. No experience needed, we show you everything on the first day.",
      ],
      [
        "Hostel receptionist",
        "Example Hostel",
        "Queenstown, New Zealand",
        "Welcome guests and look after bookings, five shifts a week.",
      ],
      [
        "Barista in a mountain cafe",
        "Example Cafe",
        "Wanaka, New Zealand",
        "Make coffee for hikers and skiers.",
      ],
    ],
    adverts: [
      ["Tent for two", "Used for one summer, no holes."],
      ["Camping stove", "Works well, with one gas bottle."],
      ["Hiking backpack, 60 litres", "Rain cover included."],
    ],
  },
  cs: {
    jobs: [
      [
        "Sběr jablek na sezonu",
        "Ukázkový sad",
        "Hawke's Bay, Nový Zéland",
        "Sběr jablek od února do dubna. Ubytování ve společném domě na farmě je v ceně. Zkušenosti nepotřebujete, první den vám vše ukážeme.",
      ],
      [
        "Recepce v hostelu",
        "Ukázkový hostel",
        "Queenstown, Nový Zéland",
        "Přivítání hostů a péče o rezervace, pět směn týdně.",
      ],
      [
        "Barista v horské kavárně",
        "Ukázková kavárna",
        "Wanaka, Nový Zéland",
        "Příprava kávy pro turisty a lyžaře.",
      ],
    ],
    adverts: [
      ["Stan pro dva", "Jedno léto používaný, bez děr."],
      ["Vařič na kempování", "Funguje dobře, s jednou bombou."],
      ["Batoh na túry, 60 litrů", "Pláštěnka na batoh v ceně."],
    ],
  },
};
const PRICES = [120, 35, 80];
/** Drawn things instead of photos: icons of lucide, by the order of the adverts. */
const DRAWINGS = [
  ["M3.5 21 14 3", "M20.5 21 10 3", "M15.5 21 12 15l-3.5 6", "M2 21h20"],
  [
    "M12 2c1 3 2.5 3.5 3.5 4.5A5 5 0 0 1 17 10a5 5 0 1 1-10 0c0-.3 0-.6.1-.9a2 2 0 1 0 3.3-2C8 4.5 11 2 12 2Z",
    "m5 22 14-4",
    "m5 18 14 4",
  ],
  [
    "M4 10a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z",
    "M8 10h8",
    "M8 18h8",
    "M8 22v-6a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v6",
    "M9 6V4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2",
  ],
];
const STORAGE =
  "https://mock-project.supabase.co/storage/v1/object/public/profiles/";
const DRAWING_NUMBER = /(\d)\.svg/;
const drawing = (address: string): string => {
  const lines = DRAWINGS[Number(address.match(DRAWING_NUMBER)?.[1] ?? 0)];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="-12 -12 48 48"><path fill="#dff1ee" d="M-12-12h48v48h-48z"/><g fill="none" stroke="#0f766e" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round">${lines.map((d) => `<path d="${d}"/>`).join("")}</g></svg>`;
};
const YESTERDAY = new Date(Date.now() - 86_400_000).toISOString();
const id = (kind: string, n: number) =>
  `00000000-0000-4000-8000-0000000000${kind}${n}`;

const PAGES = [
  ["1-home", "/"],
  ["2-jobs", "/marketplace/jobs"],
  ["3-job", `/marketplace/jobs/${id("c", 0)}`],
  ["4-market", "/marketplace/listings"],
  ["5-checklist", "/tools/checklist"],
  ["6-safety", "/safety?country=NZ"],
] as const;

for (const language of ["en", "cs"] as const) {
  const texts = TEXTS[language];
  const jobs = texts.jobs.map(([title, company, location, description], n) => ({
    ...JOBS[0],
    id: id("c", n),
    title,
    company,
    location,
    description,
    country: "NZ",
    category: ["agriculture", "hospitality", "hospitality"][n],
    perks: n === 0 ? ["accommodation", "seasonal"] : ["seasonal"],
    source: null,
    created_at: YESTERDAY,
    updated_at: YESTERDAY,
    apply_url: "https://employer.example.com/apply",
  }));
  const adverts = texts.adverts.map(([title, description], n) => ({
    id: id("d", n),
    owner_id: id("a", 1),
    title,
    description,
    category: "camping_gear",
    condition: "good",
    photos: [`${STORAGE}${n}.svg`],
    status: "for_sale",
    created_at: YESTERDAY,
    updated_at: YESTERDAY,
    listing_vehicle_details: null,
    listing_sales: [{ price: PRICES[n], currency: "NZD", status: "active" }],
    listing_locations: [],
    listing_promotions: [],
  }));

  for (const { folder, phone, width, height, scale } of SIZES) {
    test.describe(`${folder} ${language}`, () => {
      test.use({
        viewport: { width, height },
        deviceScaleFactor: scale,
        locale: language === "cs" ? "cs-CZ" : "en-NZ",
      });
      for (const [name, path] of PAGES) {
        test(name, async ({ page }) => {
          await page.addInitScript((chosen) => {
            localStorage.setItem("i18nextLng", chosen);
            localStorage.setItem("theme", "light");
          }, language);
          // The route registered last wins, and openInApp registers its own.
          await openInApp(page, { phone, path: "/faq" });
          await page.route("**/rest/v1/jobs?*", (route) => {
            const one = route
              .request()
              .headers()
              .accept?.includes("pgrst.object");
            return route.fulfill({
              headers: {
                "access-control-allow-origin": "*",
                "content-range": "0-2/3",
                "access-control-expose-headers": "content-range",
              },
              json: one ? jobs[0] : jobs,
            });
          });
          await page.route("**/rest/v1/rpc/job_facets", (route) =>
            route.fulfill({
              headers: { "access-control-allow-origin": "*" },
              json: [{ facet: "country", value: "NZ", jobs: 3 }],
            })
          );
          await page.route("**/rest/v1/listings?*", (route) =>
            route.fulfill({
              headers: { "access-control-allow-origin": "*" },
              json: decodeURIComponent(route.request().url()).includes(
                "listing_promotions!inner"
              )
                ? []
                : adverts,
            })
          );
          await page.route("**/storage/v1/**", (route) =>
            route.fulfill({
              contentType: "image/svg+xml",
              body: drawing(route.request().url()),
            })
          );
          // Nobody checked these made-up employers.
          await page.route("**/rest/v1/rpc/job_checked_since", (route) =>
            route.fulfill({
              headers: { "access-control-allow-origin": "*" },
              json: null,
            })
          );
          await page.goto(path);
          await expect(
            page.getByRole("heading", { level: 1 }).first()
          ).toBeVisible();
          await page.waitForLoadState("networkidle");
          if (name === "5-checklist") {
            await page.locator("select").first().selectOption("NZ");
            await page.locator('input[type="date"]').fill("2027-10-01");
            await page.getByRole("checkbox").first().check();
          }
          await page.screenshot({
            path: `store/${folder}/${language}/${name}.png`,
            animations: "disabled",
          });
        });
      }
    });
  }
}
