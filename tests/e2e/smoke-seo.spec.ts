import { mkdirSync } from "node:fs";
import { expect, type Page, test } from "@playwright/test";
import { problems } from "./accessibility";
import { CORS, mockSite } from "./smoke-helpers";
import { ID, signInMocked } from "./smoke-member";

/* /admin/seo: what an administrator sees. Who may see it is in supabase/tests. */

const now = () => new Date().toISOString();
const daysAgo = (days: number) =>
  new Date(Date.now() - days * 86_400_000).toISOString();
const finding = (facts: object) => ({
  id: 1,
  source: "pages",
  rule: "noindex",
  section: "landing",
  area: "technical",
  effect: "blocks",
  priority: 1,
  pages: 3,
  total: 91,
  examples: [
    "/jobs/in/a-country-with-a-very-long-name-that-has-to-break-somewhere-on-a-phone",
  ],
  first_seen: daysAgo(7),
  last_seen: now(),
  resolved_at: null,
  ignored_at: null,
  ...facts,
});
const run = (facts: object = {}) => ({
  id: 1,
  source: "pages",
  started_at: daysAgo(1),
  finished_at: daysAgo(1),
  problem: null,
  totals: {},
  ...facts,
});

async function open(
  page: Page,
  state: {
    findings?: object[];
    changes?: object[];
    runs?: object[];
    good?: object[];
    fails?: boolean;
  }
) {
  await mockSite(page);
  await signInMocked(page);
  const user = {
    id: ID,
    name: "Owner",
    email: "owner@example.com",
    role: "ADMIN",
  };
  await page.route(/\/rest\/v1\/(users\?|rpc\/get_my_profile)/, (route) =>
    route.fulfill({
      json: route.request().headers().accept?.includes("pgrst.object")
        ? user
        : [user],
    })
  );
  // The menu of the administration counts what waits.
  await page.route("**/rpc/admin_overview", (route) =>
    route.fulfill({
      headers: CORS,
      json: { waiting: {}, members: {}, content: {} },
    })
  );
  await page.route("**/rest/v1/seo_*", (route) => {
    const { pathname, searchParams } = new URL(route.request().url());
    if (state.fails) {
      return route.fulfill({
        status: 403,
        headers: CORS,
        json: { code: "42501", message: "no" },
      });
    }
    const runs = state.runs ?? [run()];
    const json = {
      seo_findings: state.findings ?? [],
      seo_changes: state.changes ?? [],
      seo_runs: searchParams.has("problem") ? (state.good ?? runs) : runs,
    }[pathname.split("/").at(-1) ?? ""];
    return route.fulfill({ headers: CORS, json });
  });
  await page.goto("/admin/seo");
  await expect(
    page.getByRole("heading", { level: 1, name: "Vyhledávače" })
  ).toBeVisible();
}
async function shot(page: Page, name: string) {
  if (process.env.SCREENSHOTS) {
    mkdirSync(process.env.SCREENSHOTS, { recursive: true });
    await page.screenshot({
      path: `${process.env.SCREENSHOTS}/${name}.png`,
      fullPage: true,
    });
  }
}

const FINDINGS = [
  finding({}),
  finding({
    id: 2,
    rule: "title_same",
    area: "content",
    effect: "gains",
    priority: 2,
    section: "static",
    pages: 2,
    total: 214,
  }),
  finding({
    id: 3,
    rule: "job_without_markup",
    effect: "unsure",
    priority: 3,
    section: "jobs",
    pages: 1650,
    total: 1706,
  }),
  finding({
    id: 4,
    rule: "few_words",
    area: "content",
    effect: "unsure",
    priority: 3,
    section: "jobs",
    pages: 40,
    total: 1706,
    ignored_at: now(),
  }),
];
const CHANGES = [
  {
    id: 1,
    path: "/jobs/with/meals",
    field: "description",
    before: "Jobs that mention meals.",
    after:
      "Jobs that mention meals. Current jobs for people who work while they travel.",
    seen_at: daysAgo(1),
  },
  {
    id: 2,
    path: "/guides",
    field: "indexable",
    before: "true",
    after: "false",
    seen_at: daysAgo(1),
  },
];

for (const width of [320, 1280]) {
  test(`says what to do and why at ${width} pixels`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await open(page, { findings: FINDINGS, changes: CHANGES });
    const list = page.getByRole("list", { name: "Co udělat" });
    await expect(list.getByRole("heading")).toHaveText([
      "Stránka z mapy webu zakazuje vyhledávače",
      "Více stránek má stejný titulek",
      "Nabídka bez značek pro Google vyhledávání práce",
    ]);
    await expect(list.getByText("Brání zobrazení v Google")).toBeVisible();
    await expect(list.getByText(/1.650 z 1.706 nabídek práce/)).toBeVisible();
    await list.getByText("Příklady").first().click();
    expect(await page.evaluate(() => document.body.scrollWidth)).toBe(width);
    expect(await problems(page)).toEqual([]);
    await shot(page, `seo-${width}`);
  });
}

test("areas are apart, and one without data says so instead of a zero", async ({
  page,
}) => {
  await open(page, { findings: FINDINGS });
  const areas = page.getByRole("group", { name: "Oblast" });
  await areas.getByRole("button", { name: "Obsah" }).press("Enter");
  await expect(
    page.getByRole("list", { name: "Co udělat" }).getByRole("heading")
  ).toHaveText(["Více stránek má stejný titulek"]);
  await page.getByText("Odložené (1)").click();
  await expect(
    page.getByRole("list", { name: "Odložené" }).getByRole("heading")
  ).toHaveText(["Málo textu"]);
  await areas.getByRole("button", { name: "Registrace" }).click();
  await expect(page.getByText("přijde z Google Analytics")).toBeVisible();
  await areas.getByRole("button", { name: "Vyhledávání" }).click();
  await expect(page.getByText("přijdou ze Search Console")).toBeVisible();
});

test("a finding is put aside", async ({ page }) => {
  await open(page, { findings: FINDINGS });
  const asked = page.waitForRequest(
    (request) =>
      request.url().includes("/rpc/admin_ignore_seo_finding") &&
      request.method() === "POST"
  );
  await page.route("**/rpc/admin_ignore_seo_finding", (route) =>
    route.fulfill({ status: 204, headers: CORS })
  );
  await page.getByRole("button", { name: "Odložit" }).first().click();
  expect((await asked).postDataJSON()).toEqual({ p_id: 1, p_ignored: true });
});

test("before the first check, after a failed one and with old data", async ({
  page,
}) => {
  await open(page, { runs: [] });
  await expect(
    page.getByText("Výsledky se objeví po první kontrole.")
  ).toBeVisible();
  await open(page, {
    runs: [run({ problem: "site_unreachable" })],
    good: [run({ id: 2, started_at: daysAgo(8) })],
  });
  await expect(
    page
      .getByRole("status")
      .filter({ hasText: "Web příliš často neodpovídal." })
  ).toBeVisible();
  await open(page, { runs: [run({ started_at: daysAgo(12) })] });
  await expect(page.getByText("Data jsou starší než týden.")).toBeVisible();
  await open(page, { fails: true });
  await expect(
    page.getByRole("button", { name: "Zkusit znovu" })
  ).toBeVisible();
});
