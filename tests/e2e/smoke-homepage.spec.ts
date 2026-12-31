import { expect, test } from "@playwright/test";
import { problems } from "./accessibility";
import { mockSite } from "./smoke-helpers";

test.beforeEach(async ({ page }) => {
  await mockSite(page);
});

test("the home page leads to every part of the portal", async ({ page }) => {
  await page.goto("/");
  const areas = page.locator("#areas");
  await expect(areas.getByTestId("area")).toHaveCount(4);
  const addresses = await areas
    .getByRole("link")
    .evaluateAll((links) => links.map((link) => link.getAttribute("href")));
  expect(addresses).toEqual([
    ...["/marketplace/jobs", "/employers", "/me/watches"],
    ...["/marketplace/listings", "/marketplace/rentals", "/tools/car-sale"],
    ...["/travel", "/nearby", "/rides", "/stays/outdoors", "/travel-logs", "/safety"],
    ...["/guides", "/questions", "/tools/budget", "/tools/checklist"],
  ]);
});

for (const [address, tab, links] of [
  ["/marketplace/jobs", "Jobs", ["/employers", "/me/watches"]],
  ["/marketplace/listings", "Market", ["/marketplace/rentals", "/tools/car-sale"]],
  ["/travel", "Trips", ["/nearby", "/rides", "/stays/outdoors", "/travel-logs", "/safety"]],
  ["/guides", "Guides", ["/questions", "/tools/budget", "/tools/checklist"]],
] as const) {
  test(`${tab} lead to what belongs to them`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(address);
    const row = page.getByTestId("area-tabs");
    await expect(row.getByRole("link").last()).toBeInViewport();
    expect(
      await row
        .getByRole("link")
        .evaluateAll((all) => all.map((link) => link.getAttribute("href")))
    ).toEqual([address, ...links]);
    await expect(row.locator('[aria-current="page"]')).toHaveAttribute(
      "href",
      address
    );
    // The page behind the link still belongs to the same part.
    const inside = links.find((link) => !link.startsWith("/me")) ?? "";
    await page.goto(inside);
    await expect(page.locator("main h1").first()).toBeVisible();
    await expect(row.locator('[aria-current="page"]')).toHaveAttribute(
      "href",
      inside
    );
    await expect(page.locator('nav.fixed [aria-current="page"]')).toHaveText(
      tab
    );
  });
}

test("a phone shows the job search at once and the page stays short", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(
    page.getByRole("button", { name: "Search jobs", exact: true })
  ).toBeInViewport();
  // It used to have eight headings and ten screens.
  await expect(page.locator("main h2").last()).toBeVisible();
  expect(await page.locator("main h2").count()).toBeLessThanOrEqual(5);
});

test("a wrong address leads on, also on a small phone", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto("/no-such-page");
  await expect(
    page.getByRole("heading", { level: 1, name: "This page does not exist" })
  ).toBeVisible();
  expect(await page.evaluate(() => document.body.scrollWidth)).toBe(320);
  expect(await problems(page)).toEqual([]);
  // Printed or saved to a PDF, the background is one plain colour.
  await page.emulateMedia({ media: "print" });
  expect(
    await page
      .locator(".bg-page-wash")
      .evaluate((element) => getComputedStyle(element).backgroundImage)
  ).toBe("none");
  await page.emulateMedia({ media: "screen" });
  await page.locator("main").getByRole("link", { name: "Trips" }).click();
  await expect(page).toHaveURL(/\/travel$/);
});

test("somebody can follow the guide and copy the address", async ({
  context,
  page,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/");
  await page
    .getByRole("link", { name: "Works with your AI assistant" })
    .first()
    .click();
  await expect(page).toHaveURL(/\/ai$/);
  await page
    .getByRole("button", { name: "Copy: Address of the server" })
    .click();
  await expect(
    page.getByRole("button", { name: "Copied: Address of the server" })
  ).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    "https://www.backpackerportal.com/mcp"
  );
  await expect(page.getByText("Tested by us on")).toBeVisible();
  await expect(page.getByText("have not tried these ourselves")).toBeVisible();
  expect(await problems(page)).toEqual([]);
});

test("the home page shows what members wrote, once there is enough", async ({
  page,
}) => {
  let stories = 0;
  await page.route(
    /rest\/v1\/(question_answers|public_questions|travel_logs)/,
    (route) => {
      const { pathname } = new URL(route.request().url());
      const created_at = "2026-12-20T10:00:00Z";
      const rows = {
        question_answers: [
          {
            id: "t1",
            body: "The camp by the lake takes cash only.",
            created_at: "2026-12-21T10:00:00Z",
            guide: { guide_slug: "avoid-job-scams" },
          },
        ],
        public_questions: [{ id: "q1", title: "Where to camp?", created_at }],
        travel_logs: Array.from({ length: stories }, (_, i) => ({
          id: `s${i}`,
          title: "Three weeks in Tasmania",
          created_at,
        })),
      }[pathname.split("/").pop() ?? ""];
      return route.fulfill({ json: rows });
    }
  );
  const news = page.getByRole("region", { name: "New from the community" });
  const answered = page.waitForResponse(/travel_logs/);
  await page.goto("/");
  await answered;
  await expect(page.getByRole("heading", { name: "Working holiday guides" })).toBeVisible();
  await expect(news).toHaveCount(0);

  stories = 1;
  await page.reload();
  await expect(news.getByRole("link")).toHaveCount(3);
  await expect(news.getByRole("link").first()).toContainText("cash only");
  expect(await problems(page)).toEqual([]);
  await news.getByRole("link").first().click();
  await expect(page).toHaveURL(/\/guides\/avoid-job-scams#tips$/);

  // The same link in Czech, whose texts come later.
  await page.evaluate(() => localStorage.setItem("i18nextLng", "cs"));
  await page.goto("/guides/avoid-job-scams#tips");
  await expect(page).toHaveURL(/\/cs\/guides\/avoid-job-scams#tips$/);
  await expect(
    page.getByRole("heading", { name: "Tipy od cestovatelů" })
  ).toBeInViewport();
});

for (const [width, opener] of [
  [390, "Menu"],
  [1280, "More"],
] as const) {
  test(`the menu leads to places to stay at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.route("**/tile.openstreetmap.org/**", (route) => route.abort());
    await page.goto("/");
    const header = page.locator("header");
    await header.getByRole("button", { name: opener, exact: true }).click();
    await page
      .getByRole("dialog")
      .getByRole("link", { name: "Places to stay" })
      .click();
    // The map: it has places everywhere, the list of beds is short so far.
    await expect(page).toHaveURL(/\/stays\/outdoors$/);
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });
}

test("a script put into the page does not run", async ({ page }) => {
  await page.goto("/");
  const ran = await page.evaluate(async () => {
    const found: string[] = [];
    Object.assign(window, { found });
    const script = document.createElement("script");
    script.textContent = 'window.found.push("script")';
    document.body.append(script);
    const holder = document.createElement("div");
    holder.innerHTML = `<img alt="" src="/missing.png" onerror="window.found.push('handler')">`;
    const failed = new Promise((done) =>
      holder.querySelector("img")?.addEventListener("error", done)
    );
    document.body.append(holder);
    await failed;
    return found;
  });
  expect(ran).toEqual([]);
});
