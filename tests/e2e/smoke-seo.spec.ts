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
    summary?: object;
    groups?: object[];
    effects?: object[];
    visits?: object[];
    speed?: object[];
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
    const { pathname } = new URL(route.request().url());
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
      seo_runs: runs,
      seo_pages: [
        { path: "/guides", title: "Guides for backpackers", description: "D" },
      ],
    }[pathname.split("/").at(-1) ?? ""];
    return route.fulfill({ headers: CORS, json });
  });
  await page.route("**/rpc/seo_search_summary", (route) =>
    route.fulfill({ headers: CORS, json: state.summary })
  );
  await page.route("**/rpc/seo_job_groups", (route) =>
    route.fulfill({ headers: CORS, json: state.groups ?? [] })
  );
  await page.route("**/rest/v1/seo_speed*", (route) =>
    route.fulfill({ headers: CORS, json: state.speed ?? [] })
  );
  await page.route("**/rpc/seo_visit_numbers*", (route) =>
    route.fulfill({ headers: CORS, json: state.visits ?? [] })
  );
  await page.route("**/rpc/seo_change_effects", (route) =>
    route.fulfill({ headers: CORS, json: state.effects ?? [] })
  );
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
    runs: [
      run({ problem: "site_unreachable" }),
      run({ id: 2, started_at: daysAgo(8) }),
    ],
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

const shown = (clicks: number, impressions: number, position: number) => ({
  clicks,
  impressions,
  position,
});
const SEARCH = run({
  id: 5,
  source: "search",
  totals: {
    from: daysAgo(31).slice(0, 10),
    to: daysAgo(4).slice(0, 10),
    now: shown(42, 2100, 18.44),
    before: shown(0, 0, 0),
  },
});
const LONG_JOB = "/marketplace/jobs/6ffd20c9-1656-4dd5-b7e6-b84afccb2acc";
const SUMMARY = {
  sections: [
    { section: "gone", pages: 9, checked: 0, indexed: 0, shown: 9, clicked: 1 },
    {
      section: "jobs",
      pages: 1706,
      checked: 1500,
      indexed: 320,
      shown: 210,
      clicked: 12,
    },
  ],
  states: [
    { section: "jobs", state: "Crawled - currently not indexed", pages: 900 },
    { section: "jobs", state: "Something new", pages: 3 },
  ],
  passed: [{ path: LONG_JOB, ...shown(0, 400, 9) }],
  pages: [{ path: "/guides", ...shown(30, 500, 7.2) }],
  queries: [{ query: "fruit picking new zealand", ...shown(8, 90, 5) }],
};

const group = (
  kind: string,
  name: string,
  pages: number,
  checked: number,
  indexed: number
) => ({
  kind,
  name,
  pages,
  checked,
  indexed,
  shown: 40,
  clicked: 3,
  impressions: 900,
  clicks: 5,
});
const GROUPS = [
  group("age", "month", 1706, 900, 90),
  group("marks", "no", 1706, 900, 90),
  group("source", "adzuna", 1690, 890, 80),
  group("source", "member", 16, 10, 10),
  group("words", "few", 1706, 900, 90),
];
const effect = (own: object) => ({
  seen_on: "2026-11-20",
  field: "title",
  pages: 113,
  state: "up",
  known_on: "2026-12-20",
  clicks_before: 40,
  clicks_after: 90,
  impressions_before: 2000,
  impressions_after: 2250,
  rest_before: 100,
  rest_after: 105,
  sign_ups_before: null,
  sign_ups_after: null,
  ...own,
});

for (const width of [320, 1280]) {
  test(`says how Google shows us at ${width} pixels`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await open(page, {
      runs: [
        SEARCH,
        run({ id: 6, source: "index", problem: "index_403" }),
        run(),
      ],
      summary: SUMMARY,
      groups: GROUPS,
      findings: [
        ...FINDINGS,
        finding({
          id: 9,
          source: "search",
          rule: "passed_by",
          area: "search",
          effect: "loses",
          priority: 2,
          section: "static",
          pages: 1,
          total: 214,
          examples: ["/guides"],
        }),
      ],
      changes: CHANGES,
      effects: [
        effect({}),
        effect({
          seen_on: "2026-12-28",
          state: "waiting",
          known_on: "2027-01-27",
        }),
      ],
    });
    await expect(
      page.getByText("Účet úlohy se nesmí ptát na stav stránek.")
    ).toBeVisible();
    await page.getByRole("button", { name: "Vyhledávání" }).click();
    const list = page.getByRole("list", { name: "Co udělat", exact: true });
    await expect(list.getByRole("heading")).toHaveText([
      "Lidé stránky vidí, ale neotevřou",
    ]);
    await expect(
      page.getByText(/Ověřeno 900 z 1.706 nabídek\. To na rozhodnutí/)
    ).toBeVisible();
    await expect(
      page.getByRole("table", { name: "Podle zdroje" }).getByText("10 (100 %)")
    ).toBeVisible();
    const effects = page.getByRole("table", { name: "Co změny přinesly" });
    await expect(effects.getByText("2 % → 4 %")).toBeVisible();
    await expect(effects.getByText("Pomohla")).toBeVisible();
    await expect(effects.getByText("Bude známý 27. 1. 2027")).toBeVisible();
    await expect(page.getByText("předtím –").first()).toBeVisible();
    await expect(page.getByText("18,4")).toBeVisible();
    await expect(
      page.getByRole("cell", { name: "Nabídky práce" }).first()
    ).toBeVisible();
    await expect(
      page.getByText(/Google ji přečetl, ale nezařadil: 900/)
    ).toBeVisible();
    await expect(page.getByText(/Something new: 3/)).toBeVisible();
    await expect(page.getByRole("link", { name: LONG_JOB })).toBeVisible();
    await expect(page.getByText("fruit picking new zealand")).toBeVisible();
    expect(await page.evaluate(() => document.body.scrollWidth)).toBe(width);
    expect(await problems(page)).toEqual([]);
    await shot(page, `seo-search-${width}`);
  });
}

for (const width of [320, 1280]) {
  test(`says what visits bring at ${width} pixels`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await open(page, {
      runs: [
        run({
          id: 7,
          source: "analytics",
          totals: {
            from: "2026-12-01",
            to: "2026-12-28",
            now: { visits: 1200, sign_ups: 9, answers: 21 },
            before: { visits: 0, sign_ups: 0, answers: 0 },
          },
        }),
        run(),
      ],
      findings: [
        finding({
          rule: "sign_ups_fell",
          source: "analytics",
          area: "conversion",
          effect: "loses",
          priority: 1,
          section: "site",
          examples: ["/guides"],
        }),
      ],
      visits: [
        {
          path: LONG_JOB,
          section: "jobs",
          visits: 1100,
          sign_ups: 1,
          answers: 21,
        },
      ],
      changes: CHANGES,
      effects: [effect({ sign_ups_before: 3, sign_ups_after: 8 })],
    });
    await page.getByRole("button", { name: "Registrace" }).click();
    await expect(
      page.getByRole("heading", { name: "Ubylo registrací z vyhledávání" })
    ).toBeVisible();
    await expect(page.getByText("2,5 %")).toBeVisible();
    await expect(
      page.getByText(/Jen lidé, kteří povolili analytické cookies/)
    ).toBeVisible();
    const landings = page.getByRole("table", { name: "Kde návštěvy začínají" });
    await expect(landings.getByRole("link", { name: LONG_JOB })).toBeVisible();
    await expect(
      page.getByRole("table", { name: "Co změny přinesly" }).getByText("3 → 8")
    ).toBeVisible();
    expect(await page.evaluate(() => document.body.scrollWidth)).toBe(width);
    expect(await problems(page)).toEqual([]);
    await shot(page, `seo-visits-${width}`);
  });
}

for (const width of [320, 1280]) {
  test(`says how fast pages open at ${width} pixels`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    const none = {
      real_shown_ms: null,
      real_answer_ms: null,
      real_shift: null,
    };
    const tested = {
      measured_at: "2026-12-27T16:50:00Z",
      section: "static",
      test_score: 64,
      test_blocked_ms: 120,
      test_shift: 0.01,
      ...none,
    };
    await open(page, {
      runs: [
        run({
          id: 8,
          source: "speed",
          totals: { pages: 2, site: { ...none, real_shown_ms: 2310 } },
        }),
        run(),
      ],
      findings: [
        finding({
          rule: "slow_in_test",
          source: "speed",
          effect: "unsure",
          priority: 3,
          section: "static",
          examples: ["/"],
        }),
      ],
      speed: [
        { path: LONG_JOB, test_shown_ms: 5340, ...tested },
        {
          path: "/",
          test_shown_ms: 2100,
          ...tested,
          real_shown_ms: 1900,
          real_shift: 0.02,
        },
      ],
    });
    await page.getByRole("button", { name: "Technika" }).click();
    await expect(
      page.getByRole("heading", { name: "Stránky jsou pomalé v testu Googlu" })
    ).toBeVisible();
    await expect(
      page.getByText(/celého webu se ukáže: obsah do 2,3 s\. Dobré/)
    ).toBeVisible();
    const table = page.getByRole("table", { name: "Rychlost stránek" });
    await expect(table.getByText("5,3 s")).toBeVisible();
    await expect(table.getByText("málo dat")).toBeVisible();
    await expect(table.getByText("obsah do 1,9 s, posun 0,02")).toBeVisible();
    expect(await page.evaluate(() => document.body.scrollWidth)).toBe(width);
    expect(await problems(page)).toEqual([]);
    await shot(page, `seo-speed-${width}`);
  });
}

test("copies what an assistant needs", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await open(page, {
    findings: [
      finding({ rule: "title_same", section: "static", examples: ["/guides"] }),
    ],
  });
  await page
    .getByRole("button", { name: "Zkopírovat podklady pro AI" })
    .click();
  await expect(page.getByRole("button", { name: "Zkopírováno" })).toBeVisible();
  const text = await page.evaluate(() => navigator.clipboard.readText());
  expect(text).toContain("Více stránek má stejný titulek");
  expect(text).toContain("Titulek: Guides for backpackers");
});
