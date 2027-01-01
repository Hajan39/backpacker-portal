import { expect, type Page, type Route, test } from "@playwright/test";
import { problems } from "./accessibility";
import { CORS, mockSite } from "./smoke-helpers";
import { ID, signInMocked, USER } from "./smoke-member";

/** How the administration looks; what it may do is in signed-in-admin. */
const OTHER = "00000000-0000-4000-8000-000000000061";
const AT = "2026-12-01T09:00:00Z";
const LONG = "Alexandra-Konstantinopoulos-Papadopoulou-of-the-Northern-Orchards";
const TYPES =
  "listing job imported_job ride story plan question answer question_comment member_review employer_review experience feedback feedback_comment stay".split(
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
      seo: 4,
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
  admin_mail_texts: [
    { language: "cs", name: "confirm_title", text: "Potvrďte odběr" },
    { language: "de", name: "confirm_title", text: "Abo" },
  ],
  admin_faq: [
    {
      id: OTHER,
      position: 1,
      published: true,
      texts: { cs: { question: LONG, answer: LONG } },
      updated_at: AT,
    },
    {
      id: ID,
      position: 2,
      published: false,
      texts: { de: { question: "Geht das?", answer: "Ja." } },
      updated_at: AT,
    },
  ],
  admin_boost_discounts: [],
  admin_job_promotions: [
    { job_id: OTHER, title: LONG, company: LONG, ends_on: "2999-01-01", on_site: true },
  ],
  admin_ads: [
    {
      id: OTHER,
      advertiser: LONG,
      kind: "commission",
      place: "guides",
      category: "driving",
      country: "AU",
      url: "https://partner.example/a?ref=1",
      texts: { cs: { title: LONG, text: LONG, button: "Podívat se" } },
      starts_on: "2026-01-01",
      ends_on: null,
      published: true,
      created_at: AT,
      updated_at: AT,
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

const IMPORTED = {
  id: OTHER,
  external_id: LONG,
  source: "adzuna",
  job_id: null,
  title: LONG,
  company: LONG,
  location: "Hastings",
  description: LONG,
  raw_data: {},
  imported_at: AT,
  status: "failed",
  error_message: LONG,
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
  await page.route("**/rest/v1/imported_jobs?*", (route) =>
    route.request().method() === "HEAD"
      ? route.fulfill({
          headers: {
            ...CORS,
            "content-range": "*/2345",
          },
        })
      : route.fulfill({ json: [IMPORTED] })
  );
  await page.route("**/api/send-email?do=texts", (route) => {
    const { do: action } = route.request().postDataJSON();
    return route.fulfill({ json: MAIL_ANSWERS[action] });
  });
  await page.route("**/rpc/admin_*", (route) => {
    const name = new URL(route.request().url()).pathname.split("/").at(-1);
    return route.fulfill({ json: answers[name ?? ""] ?? null });
  });
}

/** Answers of /api/send-email?do=texts by what was asked. */
const MAIL_ANSWERS: Record<string, unknown> = {
  list: {
    signInHere: false,
    mails: [
      {
        id: "confirmation",
        group: "sign_in",
        name: LONG,
        texts: { auth_confirmation_title: LONG, auth_ignore: "Nic nedělejte." },
      },
      {
        id: "newsletter",
        group: "jobs",
        name: "Potvrďte odběr nabídek práce",
        texts: { confirm_title: "Potvrďte {{title}}", confirm_action: "Ano" },
      },
    ],
  },
  preview: {
    subject: LONG,
    html: `<!DOCTYPE html><html lang="cs"><head><title>x</title></head><body><h1>${LONG}</h1></body></html>`,
  },
  send: { ok: true },
};

const pages: [string, string, string][] = [
  ["/admin", "Přehled", "Nahlášení k vyřízení"],
  ["/admin/members", "Členové", LONG],
  [`/admin/members/${OTHER}`, "Člen", "Co zveřejnil"],
  ["/admin/content", "Obsah", LONG],
  ["/admin/approvals", "Ke schválení", LONG],
  ["/admin/messages", "Zprávy z webu", LONG],
  ["/admin/feedback", "Zpětná vazba", LONG],
  ["/admin/log", "Záznam zásahů", LONG],
  ["/admin/faq", "Časté dotazy", LONG],
  ["/admin/ads", "Reklama", LONG],
  ["/admin/print", "Tiskoviny", "Will pick fruit"],
  ["/admin/emails", "E-maily", "zatím posílá Supabase"],
  ["/admin/imports", "Importované práce", LONG],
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

test("a block that comes with the new profile is shown at once", async ({
  page,
}) => {
  await open(page, "USER");
  let created = () => {};
  const profile = new Promise<void>((resolve) => {
    created = resolve;
  });
  let exists = false;
  const none = (route: Route) =>
    route.request().headers().accept?.includes("pgrst.object")
      ? route.fulfill({ status: 406, json: { code: "PGRST116" } })
      : route.fulfill({ json: [] });
  await page.route("**/rpc/get_my_profile*", (route) =>
    exists ? route.fallback() : none(route)
  );
  await page.route(/\/rest\/v1\/users(\?|$)/, (route) => {
    if (route.request().method() === "POST") {
      exists = true;
      created();
      return route.fulfill({ status: 201, headers: CORS });
    }
    return route.fallback();
  });
  // A question before the profile exists would get this answer, and late.
  await page.route("**/rest/v1/account_blocks?*", async (route) => {
    if (!exists) {
      await profile;
      await new Promise((resolve) => setTimeout(resolve, 1000));
      return route.fulfill({ json: [] }).catch(() => undefined);
    }
    return route.fulfill({ json: [{ reason: "Repeated spam", until: null }] });
  });
  await page.goto("/");
  await expect(page.getByTestId("blocked-notice")).toContainText(
    "Repeated spam"
  );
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
  const message = page.locator("[data-sonner-toast]");
  await expect(message.getByText("Your account is blocked.")).toBeVisible();
  // It stays while the pointer is on it. The kind only decides the colours.
  await message.hover();
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    for (const kind of ["success", "error", "warning", "info"]) {
      await message.evaluate((box, type) => {
        box.dataset.type = type;
      }, kind);
      expect(await problems(page), `${kind}, ${colorScheme}`).toEqual([]);
    }
  }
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

test("the overview starts with what waits and leads there", async ({ page }) => {
  await open(page, "ADMIN");
  await page.goto("/admin");
  const main = page.locator("main");
  const tasks = main.getByRole("listitem").filter({ has: page.locator("strong") });
  await expect(tasks).toHaveText([
    "Nahlášení k vyřízení2",
    "Nové zprávy z webu12",
    "Recenze firem ke schválení1",
    "Naléhavé ve vyhledávačích4",
  ]);
  await expect(page.getByTestId("waiting-feedback")).toHaveText("0");
  await main.getByRole("link", { name: "3", exact: true }).click();
  await expect(page).toHaveURL(/\/admin\/members\?filter=blocked$/);
  await expect(
    page.getByRole("button", { name: "Zablokovaní" })
  ).toHaveAttribute("aria-pressed", "true");
});

test("the pages are in sectors, with what waits next to them", async ({
  page,
}) => {
  await open(page, "ADMIN");
  await page.goto("/admin/log");
  const nav = page.getByRole("navigation", { name: "Administrace" });
  const work = nav.getByRole("list", { name: "K vyřízení" });
  await expect(work.getByRole("link", { name: "Zprávy z webu 12" })).toBeVisible();
  await expect(
    nav.getByRole("link", { name: "Záznam zásahů" })
  ).toHaveAttribute("aria-current", "page");

  // On a phone the same list is behind one button with the sum.
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(work).toBeHidden();
  await nav.getByText("Administrace").click();
  await expect(nav.getByText("19", { exact: true })).toBeVisible();
  await work.getByRole("link", { name: "Zprávy z webu 12" }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Zprávy z webu" })
  ).toBeVisible();
  await expect(work).toBeHidden();
});

test("a message becomes a question that nobody sees yet", async ({ page }) => {
  // Tall enough that nothing is under the bars of the phone.
  await page.setViewportSize({ width: 390, height: 2400 });
  await open(page, "ADMIN");
  const called: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("/rpc/admin_")) {
      called.push(request.url());
    }
  });
  await page.goto("/admin/messages");
  await page.getByRole("button", { name: "Vytvořit častý dotaz" }).click();
  const czech = page.getByRole("group", { name: "čeština" });
  await expect(czech.getByLabel("Otázka")).toHaveValue(LONG);
  await expect(page.getByText("Vynechte jména, kontakty")).toBeVisible();
  expect(await problems(page)).toEqual([]);
  const save = page.getByRole("button", { name: "Uložit bez zveřejnění" });
  await save.click();
  await expect(page.getByRole("alert")).toContainText("Doplňte otázku i odpověď");
  await czech.getByLabel("Otázka").fill("Jak dlouho trvá schválení?");
  await czech.getByLabel("Odpověď").fill("Dva dny.");
  const request = page.waitForRequest("**/rpc/admin_save_faq");
  await save.click();
  expect((await request).postDataJSON()).toEqual({
    p_texts: {
      cs: { question: "Jak dlouho trvá schválení?", answer: "Dva dny." },
    },
  });
  await expect(page.getByText("čeká na zveřejnění")).toBeVisible();
  expect(called.filter((url) => url.includes("admin_set_faq"))).toEqual([]);
});

test("added questions are edited, hidden, moved and deleted", async ({
  page,
}) => {
  await open(page, "ADMIN");
  const sent = async (name: string, act: () => Promise<void>) => {
    const request = page.waitForRequest(`**/rpc/${name}`);
    await act();
    return (await request).postDataJSON();
  };
  await page.goto("/admin/faq");
  const [live, german] = [0, 1].map((n) => page.getByTestId("admin-faq").nth(n));
  await expect(live.getByText("Na webu")).toBeVisible();
  await expect(german.getByRole("button", { name: "Zveřejnit" })).toBeDisabled();
  await expect(live.getByRole("button", { name: "Posunout výš" })).toBeDisabled();
  expect(
    await sent("admin_move_faq", () =>
      german.getByRole("button", { name: "Posunout výš" }).click()
    )
  ).toEqual({ p_id: ID, p_up: true });
  expect(
    await sent("admin_set_faq", () =>
      live.getByRole("button", { name: "Skrýt" }).click()
    )
  ).toEqual({ p_id: OTHER, p_seen: AT, p_action: "hidden" });

  await live.getByRole("button", { name: "Upravit" }).click();
  await live.getByLabel("Přidat jazyk").selectOption("pl");
  const polish = live.getByRole("group", { name: "polština" });
  await polish.getByLabel("Otázka").fill("Tak?");
  await polish.getByLabel("Odpověď").fill("Tak.");
  // From the top: what is half under the header would count as too small.
  await page.evaluate(() => window.scrollTo(0, 0));
  expect(await problems(page)).toEqual([]);
  expect(
    await sent("admin_save_faq", () =>
      live.getByRole("button", { name: "Uložit změny" }).click()
    )
  ).toEqual({
    p_id: OTHER,
    p_seen: AT,
    p_texts: {
      cs: { question: LONG, answer: LONG },
      pl: { question: "Tak?", answer: "Tak." },
    },
  });

  await live.getByRole("button", { name: "Smazat" }).click();
  expect(
    await sent("admin_set_faq", () =>
      page.getByRole("dialog").getByRole("button", { name: "Smazat" }).click()
    )
  ).toEqual({ p_id: OTHER, p_seen: AT, p_action: "deleted" });
});

test("a job is highlighted by its link, and ended", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await open(page, "ADMIN");
  await page.goto("/admin/boosts");
  const item = page.getByTestId("promoted-job");
  await expect(item).toContainText("na webu");
  const link = page.getByLabel("Odkaz na nabídku práce");
  const send = page.getByRole("button", { name: "Zvýraznit", exact: true });
  await link.fill("https://www.backpackerportal.com/marketplace/jobs");
  await expect(page.getByRole("alert")).toContainText("není žádná nabídka");
  await expect(send).toBeDisabled();
  await link.fill(`https://www.backpackerportal.com/marketplace/jobs/${OTHER}?a=1`);
  await page.getByLabel("Poslední den").fill("2999-01-01");
  await page.getByLabel("Číslo faktury").fill("2026-001");
  expect(await problems(page)).toEqual([]);
  const sent = page.waitForRequest("**/rpc/admin_promote_job");
  await send.click();
  expect((await sent).postDataJSON()).toEqual({
    p_job: OTHER,
    p_until: "2999-01-01",
    p_note: "2026-001",
  });
  const ended = page.waitForRequest("**/rpc/admin_promote_job");
  await item.getByRole("button", { name: "Ukončit zvýraznění" }).click();
  expect((await ended).postDataJSON()).toEqual({ p_job: OTHER, p_until: null });
});

test("prices and discounts are set in the administration", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await open(page, "ADMIN");
  const price = {
    kind: "job",
    amount: 99_000,
    currency: "CZK",
    days: 30,
    on_sale: false,
    updated_at: AT,
  };
  await page.route("**/rest/v1/boost_prices?*", (route) =>
    route.fulfill({ json: [price] })
  );
  const discount = { percent: 50, kind: null, ends_on: null, ended_at: null };
  await page.route("**/rpc/admin_boost_discounts", (route) =>
    route.fulfill({
      json: [
        { ...discount, id: OTHER, code: null, people: 40, used: 12 },
        { ...discount, id: "used", code: "START", people: 5, used: 5 },
      ],
    })
  );
  await page.goto("/admin/boosts");
  const form = page.getByTestId("boost-price");
  await form.getByLabel("Cena", { exact: true }).fill("zdarma");
  await expect(form.getByRole("button", { name: "Uložit cenu" })).toBeDisabled();
  await form.getByLabel("Cena", { exact: true }).fill("490,50");
  await form.getByRole("switch").click();
  const saved = page.waitForRequest("**/rpc/admin_save_boost_price");
  await form.getByRole("button", { name: "Uložit cenu" }).click();
  expect((await saved).postDataJSON()).toEqual({
    p_kind: "job",
    p_amount: 49_050,
    p_currency: "CZK",
    p_days: 30,
    p_on_sale: true,
    p_seen: AT,
  });

  const items = page.getByTestId("boost-discount");
  await expect(items.first()).toContainText("50 %, pro všechny");
  await expect(items.first()).toContainText("využito 12 z 40");
  await expect(items.last()).toContainText("kód START");
  await expect(items.last()).toContainText("Skončila.");
  await page.getByLabel("Sleva v %").fill("100");
  await page.getByLabel("Jen pro prvních").fill("40");
  await page.getByLabel("Kód", { exact: true }).fill("leto-2027");
  expect(await problems(page)).toEqual([]);
  const added = page.waitForRequest("**/rpc/admin_add_boost_discount");
  await page.getByRole("button", { name: "Přidat slevu" }).click();
  expect((await added).postDataJSON()).toEqual({
    p_percent: 100,
    p_code: "LETO-2027",
    p_kind: null,
    p_people: 40,
    p_ends_on: null,
  });
  const ended = page.waitForRequest("**/rpc/admin_end_boost_discount");
  await items.first().getByRole("button", { name: "Ukončit slevu" }).click();
  expect((await ended).postDataJSON()).toEqual({ p_id: OTHER });
});

test("a photo of a sticker gets a code and a ready reply", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await open(page, "ADMIN");
  const price = { kind: "listing", amount: 9900, currency: "CZK", updated_at: AT };
  let set = { ...price, days: 14, on_sale: false };
  await page.route("**/rest/v1/boost_prices?*", (route) =>
    route.fulfill({ json: [set] })
  );
  await page.goto("/admin/print");
  const create = page.getByRole("button", { name: "Vytvořit kód" });
  await expect(page.getByText("není v prodeji")).toBeVisible();
  await expect(page.getByText("nastaveno 14")).toBeVisible();
  await expect(create).toBeDisabled();

  set = { ...price, days: 7, on_sale: true };
  await page.reload();
  const added = page.waitForRequest("**/rpc/admin_add_boost_discount");
  await create.click();
  const { p_code: code, ...rest } = (await added).postDataJSON();
  expect(rest).toEqual({
    p_percent: 100,
    p_kind: "listing",
    p_people: 1,
    p_ends_on: null,
  });
  await expect(page.getByLabel("Odpověď k odeslání")).toHaveValue(
    new RegExp(code)
  );
  expect(await problems(page)).toEqual([]);

  for (const link of await page.getByRole("link", { name: /PDF|Kartička/ }).all()) {
    const file = await page.request.get((await link.getAttribute("href")) ?? "");
    expect(file.headers()["content-type"]).toContain("pdf");
  }
  for (const image of await page.locator("main img").all()) {
    await image.scrollIntoViewIfNeeded();
    await expect(image).toHaveJSProperty("complete", true);
    expect(await image.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(0);
  }
});

test("an advert is checked before it is saved", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await open(page, "ADMIN");
  await page.goto("/admin/ads");
  const item = page.getByTestId("admin-ad");
  await expect(item.getByText("Na webu")).toBeVisible();
  await item.getByRole("button", { name: "Upravit" }).click();
  const link = item.getByLabel("Odkaz od partnera");
  await link.fill("http://partner.example");
  const save = item.getByRole("button", { name: "Uložit změny" });
  await save.click();
  await expect(item.getByRole("alert")).toContainText("https://");
  await link.fill("https://partner.example/b");
  const english = item.getByRole("group", { name: "angličtina" });
  await english.getByLabel("Nadpis").fill("Insurance");
  await save.click();
  await expect(item.getByRole("alert")).toContainText("Doplňte nadpis");
  await english.getByLabel("Text", { exact: true }).fill("For a year.");
  await english.getByLabel("Tlačítko").fill("See");
  await expect(item.getByTestId("ad")).toContainText("Advert");
  expect(await problems(page)).toEqual([]);
  // Another place has other categories.
  const category = item.getByLabel("Jen v kategorii");
  await expect(category).toHaveValue("driving");
  await item.getByLabel("Kde se ukáže").selectOption("market");
  await expect(category).toHaveValue("");
  await category.selectOption("camping_gear");
  const request = page.waitForRequest("**/rpc/admin_save_ad");
  await save.click();
  expect((await request).postDataJSON()).toMatchObject({
    p_id: OTHER,
    p_seen: AT,
    p_url: "https://partner.example/b",
    p_place: "market",
    p_category: "camping_gear",
    p_country: "AU",
    p_ends_on: null,
    p_texts: { en: { title: "Insurance", text: "For a year.", button: "See" } },
  });
});

test("an e-mail is changed, tried out and put back", async ({ page }) => {
  await open(page, "ADMIN");
  const asked = (action: string) =>
    page.waitForRequest(
      (request) =>
        request.url().includes("do=texts") &&
        request.postDataJSON().do === action
    );
  await page.goto("/admin/emails");
  await page.getByLabel("E-mail", { exact: true }).selectOption("newsletter");
  await expect(page.getByText("zatím posílá Supabase")).toBeHidden();
  const title = page.getByLabel("Předmět a nadpis");
  await expect(title).toHaveValue("Potvrďte odběr");
  await expect(
    page.frameLocator('iframe[title="Náhled e-mailu"]').getByRole("heading")
  ).toHaveText(LONG);
  const save = page.getByRole("button", { name: "Uložit" });
  await expect(save).toBeDisabled();

  await title.fill("Potvrďte {{name}}");
  await expect(page.getByRole("alert")).toContainText("{{name}}");
  await expect(save).toBeDisabled();
  await expect(page.getByRole("button", { name: "Poslat" })).toBeDisabled();

  const preview = asked("preview");
  await title.fill("Ještě krok");
  const texts = { confirm_title: "Ještě krok", confirm_action: "Ano" };
  expect((await preview).postDataJSON()).toEqual({
    do: "preview",
    mail: "newsletter",
    language: "cs",
    texts,
  });

  // The unsaved words go out, and only where the administrator says.
  await page.getByLabel("Poslat zkušební e-mail").fill("me@example.com");
  const trial = asked("send");
  await page.getByRole("button", { name: "Poslat" }).click();
  expect((await trial).postDataJSON()).toEqual({
    do: "send",
    mail: "newsletter",
    language: "cs",
    texts,
    to: "me@example.com",
  });
  await expect(page.getByText("Odesláno na me@example.com.")).toBeVisible();
  expect(await problems(page)).toEqual([]);

  const saved = page.waitForRequest("**/rpc/admin_save_mail_texts");
  await save.click();
  expect((await saved).postDataJSON()).toEqual({
    p_language: "cs",
    p_texts: { confirm_title: "Ještě krok" },
    p_seen: { confirm_title: "Potvrďte odběr" },
  });
  await expect(page.getByText("Uloženo.")).toBeVisible();

  await page.getByRole("button", { name: "Vrátit původní text" }).click();
  const back = page.waitForRequest("**/rpc/admin_save_mail_texts");
  await save.click();
  expect((await back).postDataJSON().p_texts).toEqual({ confirm_title: null });
});

test("a refused trial says why", async ({ page }) => {
  await open(page, "ADMIN");
  await page.route("**/api/send-email?do=texts", (route) =>
    route.request().postDataJSON().do === "send"
      ? route.fulfill({ status: 429, json: { error: "mail_limit" } })
      : route.fallback()
  );
  await page.goto("/admin/emails");
  await page.getByLabel("Poslat zkušební e-mail").fill("me@example.com");
  await page.getByRole("button", { name: "Poslat" }).click();
  await expect(page.getByRole("alert")).toContainText("nejvýš 30");
});

test("a record of an import is deleted only after a question", async ({
  page,
}) => {
  await open(page, "ADMIN");
  let deleted = 0;
  await page.route("**/rest/v1/imported_jobs?id=*", (route) => {
    deleted += 1;
    return route.fulfill({ status: 204 });
  });
  await page.goto("/admin/imports");
  await page.getByRole("button", { name: "Smazat" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("Nabídka na webu zůstane.");
  expect(deleted).toBe(0);
  await dialog.getByRole("button", { name: "Smazat" }).click();
  await expect(page.getByText("Záznam smazán")).toBeVisible();
  expect(deleted).toBe(1);
});

test("imports are counted past the thousand rows a request returns", async ({
  page,
}) => {
  await open(page, "ADMIN");
  await page.goto("/admin/imports");
  await expect(page.getByRole("button", { name: "Vše (2345)" })).toBeVisible();
});

test("the links of a member can be taken off", async ({ page }) => {
  await open(page, "ADMIN");
  await page.goto(`/admin/members/${OTHER}`);
  await page.getByRole("button", { name: "Smazat údaje z profilu" }).click();
  await page.getByLabel("Odkazy na web a sociální sítě").check();
  await page.getByLabel(/^Důvod/).last().fill("Reklama na cizí web");
  const [request] = await Promise.all([
    page.waitForRequest("**/rpc/admin_clean_profile"),
    page.getByRole("button", { name: "Smazat z profilu" }).click(),
  ]);
  expect(request.postDataJSON()).toEqual({
    p_member: OTHER,
    p_parts: ["links"],
    p_reason: "Reklama na cizí web",
  });
});
