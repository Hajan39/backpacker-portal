import { expect, type Page, type Route, test } from "@playwright/test";
import { problems } from "./accessibility";
import { mockSite } from "./smoke-helpers";
import { ID, signInMocked, USER } from "./smoke-member";

/** Writing a story, its author and the list of own stories. The rules of the
 * database are in supabase/tests/articles.test.sql. */
const MINE = "00000000-0000-4000-8000-000000000051";
const OTHER = "00000000-0000-4000-8000-000000000061";
const AT = "2026-12-01T09:00:00Z";
const profile = {
  ...USER,
  name: "Alex",
  role: "USER",
  is_visible_in_community: true,
  profile_data: {
    links_under_stories: true,
    social_media: {
      website: "https://example.org/",
      instagram: "alex",
      tiktok: "@alex",
      // From before the rules: it leads nowhere and is not shown.
      facebook: "https://example.org/facebook",
    },
  },
};
const story = {
  id: MINE,
  user_id: ID,
  title: "Tři týdny v Tasmánii",
  content: "## Trajekt\nVyplouvá večer.\n- Jídlo\n- https://example.org/jizdenky",
  location: "Tasmania",
  visibility: "PUBLIC",
  photos: [],
  created_at: AT,
  updated_at: AT,
  kind: "article",
  language: "cs",
  review_note: null,
  translations: {},
};

const answer = (route: Route, rows: object[]) => {
  const single = route.request().headers().accept?.includes("pgrst.object");
  return route.fulfill({ json: single ? rows[0] : rows });
};

async function open(page: Page, width = 390, stories: object[] = [story]) {
  await page.setViewportSize({ width, height: 844 });
  await mockSite(page);
  await signInMocked(page);
  await page.addInitScript(() => localStorage.setItem("i18nextLng", "cs"));
  await page.route("**/rest/v1/users?*", (route) => answer(route, [profile]));
  await page.route("**/rpc/get_my_profile*", (route) => answer(route, [profile]));
  await page.route("**/rest/v1/travel_logs?*", (route) => answer(route, stories));
  await page.route("**/rpc/similar_stories*", (route) => answer(route, []));
  await page.route("**/rpc/story_ratings*", (route) =>
    answer(route, [{ log_id: MINE, up: 12, down: 3 }])
  );
}

const fits = async (page: Page, width: number) => {
  expect(await page.evaluate(() => document.body.scrollWidth)).toBe(width);
  expect(await problems(page)).toEqual([]);
};

test("a story is written with the buttons and shown as readers will see it", async ({
  page,
}) => {
  await open(page, 320);
  await page.goto("/travel-logs/create");
  await page.locator("#travel-log-title").fill("Sklizeň jablek");
  const text = page.locator("#travel-log-content");
  await text.fill("Peníze");
  await page.getByRole("button", { name: "Nadpis", exact: true }).click();
  await expect(text).toHaveValue("## Peníze");
  await expect(text).toBeFocused();
  await page.keyboard.press("Enter");
  await page.keyboard.type("Za bednu");
  await page.getByRole("button", { name: "Seznam", exact: true }).click();
  await page.keyboard.press("Enter");
  await page.keyboard.type("Nebo za hodinu, ");
  await page.getByRole("button", { name: "Odkaz", exact: true }).click();
  await page.keyboard.type("example.org/mzdy");
  await expect(text).toHaveValue(
    "## Peníze\n- Za bednu\n- Nebo za hodinu, https://example.org/mzdy"
  );
  await fits(page, 320);

  await page.getByRole("button", { name: "Náhled", exact: true }).click();
  const preview = page.getByTestId("story-preview");
  await expect(preview.getByRole("heading", { name: "Peníze" })).toBeVisible();
  await expect(preview.getByRole("listitem")).toHaveCount(2);
  await expect(preview.getByRole("link")).toHaveAttribute("rel", /ugc/);
  await fits(page, 320);

  await page.reload();
  await expect(text).toHaveValue(/Nebo za hodinu/);
});

test("a change of a story survives a reload", async ({ page }) => {
  await open(page);
  await page.goto(`/travel-logs/${MINE}/edit`);
  await page.locator("#travel-log-content").fill("Vyplouvá ráno.");
  await page.reload();
  await expect(page.locator("#travel-log-content")).toHaveValue("Vyplouvá ráno.");
  await expect(page.locator("#travel-log-title")).toHaveValue(story.title);
});

test("a title leads to what is written on the subject already", async ({
  page,
}) => {
  await open(page);
  await page.route("**/rpc/similar_stories*", (route) =>
    answer(route, [
      { id: MINE, title: story.title, location: "Tasmania", mine: true, author_id: null },
      { id: OTHER, title: "Trajekt do Tasmánie", location: null, mine: false, author_id: OTHER },
    ])
  );
  await page.goto("/travel-logs/create");
  await page.locator("#travel-log-title").fill("Tasmánie trajektem");
  const similar = page.getByRole("region", { name: "Už napsané" });
  await expect(similar.getByRole("link", { name: "Upravit můj text" })).toHaveAttribute(
    "href",
    `/travel-logs/${MINE}/edit`
  );
  await expect(similar.getByRole("listitem").last().getByRole("link")).toHaveAttribute(
    "href",
    `/travel-logs/${OTHER}`
  );
  await expect(similar.getByRole("listitem").last().getByRole("button")).toBeVisible();
  await fits(page, 390);
  await similar.getByRole("button", { name: "Můj je o něčem jiném" }).click();
  await expect(similar).toHaveCount(0);
});

test("a copy is refused with the way to the first one", async ({ page }) => {
  await open(page);
  await page.route("**/rest/v1/travel_logs?*", (route) =>
    route.request().method() === "POST"
      ? route.fulfill({
          status: 400,
          json: {
            code: "23514",
            message: "same_text",
            details: JSON.stringify({ id: MINE, mine: true }),
          },
        })
      : answer(route, [story])
  );
  await page.goto("/travel-logs/create");
  await page.locator("#travel-log-title").fill("Znovu");
  await page.locator("#travel-log-content").fill("Trajekt vyplouvá večer.");
  await page.getByRole("button", { name: "Odeslat ke schválení" }).click();
  await expect(page.getByText("Tento text už existuje.")).toBeVisible();
  await page.getByRole("link", { name: "Upravit můj text" }).click();
  await expect(page).toHaveURL(new RegExp(`${MINE}/edit$`));
  await expect(page.locator("#travel-log-title")).toHaveValue(story.title);
});

test("links are filled in while writing, and a wrong one is said", async ({
  page,
}) => {
  await open(page);
  let saved: { profile_data?: object } = {};
  for (const path of ["**/rest/v1/users?*", "**/rpc/get_my_profile*"]) {
    await page.route(path, (route) => {
      if (route.request().method() === "PATCH") {
        saved = route.request().postDataJSON();
      }
      return answer(route, [
        { ...profile, profile_data: { bio_note: "kept" } },
      ]);
    });
  }
  await page.goto("/travel-logs/create");
  await page.getByRole("button", { name: "Upravit odkazy" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Instagram").fill("https://example.org/alex");
  await dialog.getByLabel("YouTube").fill("@alex");
  await dialog.getByRole("button", { name: "Zobrazit pod mými články" }).click();
  await expect(dialog.getByLabel("Instagram")).toHaveAttribute("aria-invalid", "true");
  expect(await problems(page)).toEqual([]);
  await dialog.getByLabel("Instagram").fill("@alex");
  await dialog.getByRole("button", { name: "Zobrazit pod mými články" }).click();
  await expect(dialog).toHaveCount(0);
  expect(saved.profile_data).toEqual({
    bio_note: "kept",
    links_under_stories: true,
    social_media: {
      instagram: "https://www.instagram.com/alex",
      youtube: "https://www.youtube.com/@alex",
    },
  });
});

for (const agreed of [true, false]) {
  test(`links of an author who ${agreed ? "agreed" : "did not agree"}`, async ({
    page,
  }) => {
    await open(page);
    const author = {
      ...profile,
      profile_data: { ...profile.profile_data, links_under_stories: agreed },
    };
    for (const path of ["**/rest/v1/users?*", "**/rpc/get_my_profile*"]) {
      await page.route(path, (route) => answer(route, [author]));
    }
    await page.goto(`/travel-logs/${MINE}`);
    const box = page.getByTestId("author-box");
    await expect(box).toContainText("Alex");
    const links = box.getByTestId("member-links").getByRole("link");
    await expect(links).toHaveCount(agreed ? 3 : 0);
    if (agreed) {
      await expect(box.getByRole("link", { name: "TikTok" })).toHaveAttribute(
        "href",
        "https://www.tiktok.com/@alex"
      );
      await expect(box.getByRole("link", { name: "Web" })).toHaveAttribute(
        "rel",
        "ugc nofollow noopener"
      );
    }
    await fits(page, 390);
  });
}

test("my stories say where each stands", async ({ page }) => {
  await open(page, 320, [
    story,
    { ...story, id: "2", title: "Čeká", visibility: "WAITING" },
    { ...story, id: "3", title: "Vrácený", visibility: "PRIVATE", review_note: "Chybí cena" },
    { ...story, id: "4", title: "Deník", visibility: "PRIVATE" },
  ]);
  await page.goto("/user/travel-logs");
  const cards = page.getByTestId("travel-log-card");
  await expect(cards).toHaveCount(4);
  await expect(cards.nth(0)).toContainText("12");
  await expect(cards.nth(1)).toContainText("Čeká na schválení");
  await expect(cards.nth(2)).toContainText("Vráceno");
  await expect(cards.nth(2)).toContainText("Chybí cena");
  await expect(cards.nth(0).getByRole("link", { name: "Upravit" })).toHaveAttribute(
    "href",
    `/travel-logs/${MINE}/edit`
  );
  await expect(cards.nth(3).getByRole("button", { name: "Smazat: Deník" })).toBeVisible();
  await fits(page, 320);
});
