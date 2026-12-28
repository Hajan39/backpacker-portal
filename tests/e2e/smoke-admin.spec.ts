import { expect, type Page, type Route, test } from "@playwright/test";
import { problems } from "./accessibility";
import { mockSite } from "./smoke-helpers";
import { ID, signInMocked, USER } from "./smoke-member";

/** How the administration looks; what it may do is in signed-in-admin. */
const OTHER = "00000000-0000-4000-8000-000000000061";
const AT = "2026-12-01T09:00:00Z";
const LONG = "Alexandra-Konstantinopoulos-Papadopoulou-of-the-Northern-Orchards";
const TYPES =
  "listing job imported_job ride story plan question answer question_comment member_review employer_review experience feedback feedback_comment".split(
    " "
  );
const content = (counts: object) =>
  Object.fromEntries(TYPES.map((type) => [type, counts]));

const answers: Record<string, unknown> = {
  admin_overview: {
    waiting: {
      reports: 2,
      employer_checks: 0,
      employer_reviews: 1,
      messages: 12,
      feedback: 0,
      payments: 0,
    },
    members: { total: 1204, week: 8, active: 310, blocked: 3, admins: 2 },
    newsletter: 41,
    imported_jobs: 950,
    content: content({ live: 7, hidden: 1, week: 2 }),
  },
  admin_members: [
    {
      id: OTHER,
      name: LONG,
      picture: null,
      role: "ADMIN",
      created_at: AT,
      last_login: null,
      blocked: true,
      blocked_until: AT,
      open_reports: 4,
      total: 60,
    },
  ],
  admin_member: {
    id: OTHER,
    name: LONG,
    picture: null,
    bio: LONG,
    location: "Hastings",
    role: "USER",
    visible: true,
    created_at: AT,
    last_login: AT,
    email: `${LONG.toLowerCase()}@example.com`,
    email_confirmed: true,
    block: null,
    content: content({ live: 1, hidden: 0, total: 1 }),
    reports: { total: 3, open: 1 },
    reports_sent: 0,
    open_deals: 2,
  },
  admin_content: [
    {
      id: OTHER,
      owner_id: OTHER,
      owner_name: LONG,
      title: LONG,
      body: `${LONG}\n${LONG}`,
      created_at: AT,
      state: "live",
      link: "/travel-logs/1",
      reason: null,
      total: 1,
      photos: ["https://example.com/1.jpg", "https://example.com/2.jpg"],
    },
  ],
  admin_waiting_posts: [
    {
      type: "story",
      id: OTHER,
      owner_id: OTHER,
      owner_name: LONG,
      title: LONG,
      body: `## ${LONG}\n- ${LONG}\nhttps://example.com/${LONG}`,
      kind: "article",
      language: "en",
      translations: { cs: { title: LONG, content: LONG } },
      photos: ["https://example.com/1.jpg"],
      location: LONG,
      seen: AT,
      link: "/travel-logs/1",
    },
  ],
  admin_post_signals: [
    {
      id: OTHER,
      kind: "similar_text",
      amount: 84,
      words: null,
      other_id: ID,
      other_title: LONG,
    },
    {
      id: OTHER,
      kind: "phrases",
      amount: 3,
      words: [LONG, "skrytý klenot", "nezapomenutelný zážitek"],
      other_id: null,
      other_title: null,
    },
  ],
  admin_messages: [
    {
      id: OTHER,
      name: LONG,
      email: `${LONG}@example.com`,
      subject: LONG,
      message: LONG,
      status: "read",
      user_id: OTHER,
      created_at: AT,
      total: 1,
    },
  ],
  admin_feedback: [
    {
      id: OTHER,
      user_id: OTHER,
      user_name: LONG,
      type: "bug",
      category: "security",
      title: LONG,
      description: LONG,
      status: "open",
      page_url: `https://example.com/${LONG}`,
      created_at: AT,
      votes: 1,
      comments: 0,
      hidden: false,
      total: 1,
    },
  ],
  admin_history: [
    {
      id: 1,
      actor_id: ID,
      actor_name: LONG,
      action: "hidden",
      target_type: "story",
      target_id: OTHER,
      member_id: OTHER,
      member_name: LONG,
      title: LONG,
      note: LONG,
      created_at: AT,
      total: 1,
    },
  ],
};

async function open(page: Page, role: string) {
  await mockSite(page);
  await signInMocked(page);
  const user = { id: ID, name: "Owner", email: "owner@example.com", role };
  const one = (route: Route) =>
    route.fulfill({
      json: route.request().headers().accept?.includes("pgrst.object")
        ? user
        : [user],
    });
  await page.route("**/rest/v1/users?*", one);
  await page.route("**/rpc/get_my_profile*", one);
  await page.route("**/rpc/admin_*", (route) => {
    const name = new URL(route.request().url()).pathname.split("/").at(-1);
    return route.fulfill({ json: answers[name ?? ""] ?? null });
  });
}

const pages: [string, string, string][] = [
  ["/admin", "Administrace", "Nahlášení k vyřízení"],
  ["/admin/members", "Členové", LONG],
  [`/admin/members/${OTHER}`, "Člen", "Co zveřejnil"],
  ["/admin/content", "Obsah", LONG],
  ["/admin/approvals", "Ke schválení", LONG],
  ["/admin/messages", "Zprávy z webu", LONG],
  ["/admin/feedback", "Zpětná vazba", LONG],
  ["/admin/log", "Záznam zásahů", LONG],
];
for (const [path, title, text] of pages) {
  test(`${path} fits a phone and reads well`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await open(page, "ADMIN");
    await page.goto(path);
    await expect(
      page.getByRole("heading", { level: 1, name: title, exact: true })
    ).toBeVisible();
    await expect(
      page.locator("main").getByText(text).filter({ visible: true }).first()
    ).toBeVisible();
    expect(await page.evaluate(() => document.body.scrollWidth)).toBe(320);
    expect(await problems(page)).toEqual([]);
  });
}

test("a paired phone is asked for its code first", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await open(page, "ADMIN");
  const factor = { id: OTHER, factor_type: "totp", status: "verified" };
  await page.route("**/auth/v1/user", (route) =>
    route.fulfill({ json: { ...USER, factors: [factor] } })
  );
  await page.route("**/factors/*/challenge", (route) =>
    route.fulfill({ json: { id: OTHER, type: "totp", expires_at: 1 } })
  );
  await page.route("**/factors/*/verify", (route) =>
    route.fulfill({
      status: 422,
      json: { code: 422, error_code: "mfa_verification_failed", msg: "no" },
    })
  );
  let asked = 0;
  await page.route("**/rpc/admin_*", (route) => {
    asked += 1;
    return route.abort();
  });
  await page.goto("/admin/members");
  await expect(
    page.getByRole("heading", { level: 1, name: "Potvrzení správce" })
  ).toBeVisible();
  await page.getByLabel("Šestimístný kód z aplikace").fill("123 456");
  expect(await page.evaluate(() => document.body.scrollWidth)).toBe(320);
  expect(await problems(page)).toEqual([]);
  await page.getByRole("button", { name: "Pokračovat" }).click();
  await expect(page.getByRole("alert")).toContainText("Kód nesouhlasí");
  expect(asked).toBe(0);
});

test("a phone is paired with a picture or a key", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await open(page, "ADMIN");
  await page.route("**/auth/v1/factors", (route) =>
    route.fulfill({
      json: {
        id: OTHER,
        type: "totp",
        totp: {
          qr_code: "<svg xmlns='http://www.w3.org/2000/svg'/>",
          secret: "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567",
          uri: "otpauth://totp/x?secret=ABC",
        },
      },
    })
  );
  await page.goto("/admin/security");
  await page.getByRole("button", { name: "Spárovat telefon" }).click();
  await expect(page.getByText("ABCDEFGHIJKLMNOPQRSTUVWXYZ234567")).toBeVisible();
  expect(await page.evaluate(() => document.body.scrollWidth)).toBe(320);
  expect(await problems(page)).toEqual([]);
});

test("photos are chosen before they are deleted", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await open(page, "ADMIN");
  let body: unknown;
  await page.route("**/rpc/admin_remove_photos", (route) => {
    body = route.request().postDataJSON();
    return route.fulfill({ status: 204 });
  });
  await page.route("**/rpc/admin_photos_to_delete", (route) =>
    route.fulfill({ json: [{ bucket: "profiles", name: "a/1.jpg" }] })
  );
  // The storage deleted nothing, so nobody is told that it did.
  await page.route("**/storage/v1/object/profiles", (route) =>
    route.fulfill({ json: [] })
  );
  await page.goto("/admin/content?type=listing");
  await page.getByRole("button", { name: "Smazat fotky" }).click();
  await page.getByLabel("Častý důvod").selectOption({ index: 1 });
  const send = page.getByRole("button", { name: "Smazat vybrané fotky" });
  await expect(send).toBeDisabled();
  await page.getByRole("checkbox", { name: "Fotka 2" }).check();
  expect(await page.evaluate(() => document.body.scrollWidth)).toBe(320);
  expect(await problems(page)).toEqual([]);
  await send.click();
  await expect(page.getByText("soubory se smazat nepovedlo")).toBeVisible();
  expect(body).toMatchObject({ p_photos: ["https://example.com/2.jpg"] });
});

test("a member is sent away from the administration", async ({ page }) => {
  await open(page, "USER");
  const asked: string[] = [];
  page.on("request", (request) => asked.push(request.url()));
  await page.goto("/admin/members");
  await expect(page).not.toHaveURL(/admin/);
  expect(asked.filter((url) => url.includes("/rpc/admin_"))).toEqual([]);
});

test("a block says what it does and needs a reason", async ({ page }) => {
  await open(page, "ADMIN");
  await page.goto(`/admin/members/${OTHER}`);
  await page.getByRole("button", { name: "Zablokovat účet" }).click();
  await expect(page.getByText("(teď jich běží 2)")).toBeVisible();
  const send = page.getByRole("button", { name: "Zablokovat účet" });
  await expect(send).toBeDisabled();
  await page.getByLabel("Důvod (dotyčný člen ho uvidí)").fill("  x ");
  await expect(send).toBeDisabled();
  await page.getByLabel("Častý důvod").selectOption({ index: 2 });
  await page.getByLabel("Na jak dlouho").selectOption("Trvale");
  expect(await problems(page)).toEqual([]);
  const request = page.waitForRequest("**/rpc/admin_block_member");
  await send.click();
  expect((await request).postDataJSON()).toEqual({
    p_member: OTHER,
    p_reason: "Nevyžádaná reklama nebo opakované příspěvky",
    p_note: "",
    p_hide_content: true,
  });
});

test("a blocked member reads why, and why a form was refused", async ({
  page,
}) => {
  await open(page, "USER");
  await page.route("**/rest/v1/account_blocks?*", (route) =>
    route.fulfill({
      json: [{ reason: "Repeated adverts", until: "2999-01-31T00:00:00Z" }],
    })
  );
  await page.goto("/");
  const notice = page.getByTestId("blocked-notice");
  await expect(notice).toContainText("until January 31, 2999");
  await expect(notice).toContainText("Repeated adverts");
  expect(await problems(page)).toEqual([]);
  await page.route("**/rest/v1/travel_logs*", (route) =>
    route.fulfill({
      status: 403,
      json: { code: "42501", message: "account_blocked" },
    })
  );
  await page.goto("/travel-logs");
  await expect(
    page.locator("[data-sonner-toast]").getByText("Your account is blocked.")
  ).toBeVisible();
});

test("a waiting text says why it needs attention, or that nothing was found", async ({
  page,
}) => {
  await open(page, "ADMIN");
  const [post] = answers.admin_waiting_posts as object[];
  await page.route("**/rpc/admin_waiting_posts*", (route) =>
    route.fulfill({
      json: [{ ...post, id: ID, title: "Plain diary", type: "tip" }, post],
    })
  );
  await page.goto("/admin/approvals");
  const posts = page.getByTestId("waiting-post");
  await expect(posts).toHaveCount(2);
  await expect(posts.first()).toContainText("Bez signálů");
  await expect(posts.last()).toContainText("Text se z 84 % shoduje s jiným");
  await expect(
    posts.last().getByRole("list", { name: "Signály" }).getByRole("link")
  ).toHaveAttribute("href", `/travel-logs/${ID}`);
  await page.getByLabel("Řazení").selectOption("signals");
  await expect(posts.last()).toContainText("Plain diary");
  await page.getByRole("button", { name: "Bez signálu" }).click();
  await expect(posts).toHaveCount(1);
  await expect(posts).toContainText("Plain diary");
});

test("signals that did not load are not taken for none", async ({ page }) => {
  await open(page, "ADMIN");
  await page.route("**/rpc/admin_post_signals*", (route) =>
    route.fulfill({ status: 404, json: { message: "not there" } })
  );
  await page.goto("/admin/approvals");
  await expect(page.getByText("Signály se nenačetly")).toBeVisible();
  await expect(page.getByTestId("waiting-post")).not.toContainText("Bez signálů");
});
