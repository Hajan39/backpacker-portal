import { expect, test } from "@playwright/test";
import { problems } from "./accessibility";
import { JOBS, mockSite } from "./smoke-helpers";

test("guides have the menu, the footer and the language of the site", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.addInitScript(() => localStorage.setItem("i18nextLng", "cs"));
  await mockSite(page);
  await page.goto("/info/contact");
  await page.locator("nav.fixed").getByText("Průvodce").click();
  await expect(page).toHaveURL(/\/cs\/guides$/);
  await expect(page.locator("h1")).toHaveText(
    "Průvodce: working holiday a sezónní práce"
  );
  await page
    .getByRole("link", { name: /Working holiday v Austrálii/ })
    .first()
    .click();
  await expect(page).toHaveURL(/\/cs\/guides\/working-holiday-australia$/);
  await expect(page.locator("h1")).toContainText("Working holiday v Austrálii");
  await expect(page.locator("main")).toContainText("AUD 26,44");
  await expect(page.locator("header")).toHaveCount(1);
  await expect(page.locator("nav.fixed")).toBeVisible();
  await expect(page.getByRole("contentinfo")).toBeVisible();
  // Nothing sticks out on a phone, tables included.
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    )
  ).toBeLessThanOrEqual(0);
  // The references lead to the list of sources.
  await page.locator('main sup a[href="#src-1"]').first().click();
  await expect(page.locator("#src-1")).toBeInViewport();
});

test("the address of a guide sets the language, and follows it", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.addInitScript(() => {
    localStorage.getItem("i18nextLng") ??
      localStorage.setItem("i18nextLng", "en");
  });
  await mockSite(page);
  await page.goto("/de/guides/working-holiday-canada");
  await expect(page.locator("html")).toHaveAttribute("lang", "de");
  await expect(page.locator("h1")).toContainText("Kanada");
  await expect(page.locator("header nav").first()).toContainText("Ratgeber");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    /\/de\/guides\/working-holiday-canada$/
  );
  await expect(page.locator('link[hreflang="cs"]')).toHaveAttribute(
    "href",
    /\/cs\/guides\/working-holiday-canada$/
  );
  await page.getByRole("button", { name: /: DE$/ }).first().click();
  await page.getByRole("button", { name: "English English" }).click();
  await expect(page).toHaveURL(/[^e]\/guides\/working-holiday-canada$/);
  await expect(page.locator("h1")).toContainText("Working holiday in Canada");
  await page.goto("/xx/guides");
  await expect(page.locator("main")).toContainText(/404|not found/i);
});

test("an unknown guide is not found", async ({ page }) => {
  await mockSite(page);
  await page.goto("/guides/nope");
  await expect(page.locator("main")).toContainText(/404|not found/i);
  await expect(page.locator("main article")).toHaveCount(0);
});

test("a guide shows the tips of travellers and asks guests to sign in", async ({
  page,
}) => {
  await mockSite(page);
  const id = "11111111-1111-4111-8111-111111111111";
  await page.route(/rest\/v1\/(questions|public_)/, (route) => {
    const { pathname } = new URL(route.request().url());
    if (pathname.endsWith("/questions")) {
      return route.fulfill({ json: { id, guide_slug: "avoid-job-scams" } });
    }
    return route.fulfill({
      json: pathname.endsWith("/public_answers")
        ? [
            {
              id: "a1",
              question_id: id,
              body: "Ask for the address of the farm first.",
              helpful: 3,
              voted: false,
              mine: false,
              author_id: null,
              author_name: null,
              created_at: "2026-12-20T10:00:00Z",
              edited_at: null,
              log_id: null,
              log_title: null,
            },
          ]
        : pathname.endsWith("/public_questions")
          ? null
          : [],
    });
  });
  // The button for a report loads its texts late. The page must not go away
  // meanwhile, or the reader loses the place the link led to.
  await page.route("**/locales/en/trust.json", async (route) => {
    await new Promise((done) => setTimeout(done, 700));
    await route.continue();
  });
  // The link in a report leads to the guide.
  await page.goto(`/questions/${id}`);
  await expect(page).toHaveURL(/\/guides\/avoid-job-scams#tips$/);
  const tips = page.locator("#tips");
  await expect(tips).toBeInViewport();
  await expect(tips).toContainText("Ask for the address of the farm first.");
  await expect(tips.getByRole("button", { name: "Report" })).toBeVisible();
  await expect(tips).toBeInViewport();
  await expect(tips).toContainText("Sign in to add a tip");
  await expect(tips.getByLabel("Your tip")).toHaveCount(0);
  expect(await problems(page)).toEqual([]);
});

const AD = {
  id: "00000000-0000-4000-8000-00000000000a",
  advertiser: "Partner Ltd",
  kind: "commission",
  place: "everywhere",
  category: null,
  country: null,
  url: "https://partner.example/a?ref=1",
  texts: { cs: { title: "Pojištění", text: "Na rok.", button: "Podívat se" } },
};

test("an advert says what it is and never without a label", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.addInitScript(() => localStorage.setItem("i18nextLng", "cs"));
  await mockSite(page);
  await page.route("**/rest/v1/ads?*", (route) => route.fulfill({ json: [AD] }));
  await page.goto("/cs/guides/working-holiday-canada");
  const ad = page.getByTestId("ad");
  await expect(ad).toHaveCount(1);
  await expect(ad).toContainText("Reklama · Partner Ltd");
  await expect(ad).toContainText("můžeme dostat provizi");
  const link = ad.getByRole("link", { name: "Podívat se" });
  await expect(link).toHaveAttribute("href", AD.url);
  await expect(link).toHaveAttribute("rel", /sponsored/);
  expect(await problems(page)).toEqual([]);
  // Nobody reads an advert in a language they did not choose.
  await page.goto("/de/guides/working-holiday-canada");
  await expect(page.locator("#tips")).toBeVisible();
  await expect(ad).toHaveCount(0);
});

test("a page without adverts has no empty place for them", async ({ page }) => {
  await mockSite(page);
  await page.route("**/rest/v1/ads?*", (route) => route.fulfill({ status: 404, json: {} }));
  await page.goto("/guides/working-holiday-canada");
  await expect(page.locator("#tips")).toBeVisible();
  await expect(page.getByTestId("ad")).toHaveCount(0);
});

test("an advert for one kind of work stays with it", async ({ page }) => {
  await mockSite(page);
  const [picker] = JOBS;
  const english = { en: { title: "Boots", text: "Dry feet.", button: "See" } };
  const only = { ...AD, texts: english, place: "jobs", category: picker.category };
  await page.route("**/rest/v1/ads?*", (route) => route.fulfill({ json: [only] }));
  const ad = page.getByTestId("ad");
  await page.goto(`/marketplace/jobs/${picker.id}`);
  await expect(ad).toContainText("Boots");
  await page.goto(`/marketplace/jobs?category=${picker.category}`);
  await expect(ad).toHaveCount(1);
  await page.goto("/marketplace/jobs");
  await expect(page.getByTestId("job-card").first()).toBeVisible();
  await expect(ad).toHaveCount(0);
});
