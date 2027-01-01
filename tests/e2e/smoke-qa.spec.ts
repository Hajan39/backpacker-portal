import { expect, type Page, test } from "@playwright/test";
import { problems } from "./accessibility";
import { noteStorage, unlisted } from "./browser-storage";
import { mockSite, PUBLIC_PAGES } from "./smoke-helpers";

/* The owner's checklist: console, network, texts, cookies, a small phone. */

const LANGUAGES = "cs de en es fr it ja ko nl pl pt ru th tr vi zh".split(" ");

test.beforeEach(({ page }) => mockSite(page));

/** Collects what DevTools would show in red. */
function watch(page: Page): string[] {
  const seen: string[] = [];
  page.on("pageerror", (error) => seen.push(error.message));
  page.on("console", (message) => {
    // Other sites are blocked in these tests, which is not our mistake.
    if (message.type() === "error" && !/ERR_FAILED/.test(message.text())) {
      seen.push(message.text());
    }
  });
  page.on("response", (response) => {
    if (response.status() >= 400) {
      seen.push(`${response.status()} ${response.url()}`);
    }
  });
  return seen;
}

const speak = (page: Page, language: string) =>
  page.addInitScript(
    (lng) => localStorage.setItem("i18nextLng", lng),
    language
  );

/** Texts such as "nav.jobs" that nobody has translated. */
const rawKeys = (page: Page) =>
  page.evaluate(() => {
    const texts: string[] = [];
    const walker = document.createTreeWalker(
      document.body,
      NodeFilter.SHOW_TEXT
    );
    while (walker.nextNode()) {
      const { parentElement, textContent } = walker.currentNode;
      if (!parentElement?.closest("script, style")) {
        texts.push(textContent ?? "");
      }
    }
    for (const element of document.querySelectorAll("*")) {
      for (const name of ["aria-label", "placeholder", "title", "alt"]) {
        texts.push(element.getAttribute(name) ?? "");
      }
    }
    return texts
      .map((text) => text.trim())
      .filter((text) => /^[a-z]\w*(\.\w+)+$/.test(text) && !/\.com$/.test(text));
  });

test("public pages load without an error, in Czech", async ({ page }) => {
  test.slow();
  const seen = watch(page);
  await speak(page, "cs");
  for (const path of PUBLIC_PAGES) {
    await page.goto(path, { waitUntil: "networkidle" });
    await expect(page.locator("html"), path).toHaveAttribute("lang", "cs");
    expect(await rawKeys(page), path).toEqual([]);
    expect(seen, path).toEqual([]);
  }
});

for (const path of [
  "/",
  "/marketplace/jobs",
  "/info/contact",
  "/legal/privacy-policy",
  "/legal/terms-of-service",
]) {
  test(`${path} works in every language and fits a phone`, async ({ page }) => {
    test.slow();
    await page.setViewportSize({ width: 375, height: 740 });
    const seen = watch(page);
    await page.goto(path);
    for (const language of LANGUAGES) {
      await page.evaluate(
        (lng) => localStorage.setItem("i18nextLng", lng),
        language
      );
      await page.reload({ waitUntil: "networkidle" });
      await expect(page.locator("html"), language).toHaveAttribute(
        "lang",
        language
      );
      // The error page has a heading too, but no way to the rest of the site.
      await expect(page.locator("header a").first(), language).toBeVisible();
      await expect(
        page.getByRole("heading", { level: 1 }).first(),
        language
      ).toHaveText(/\S/);
      expect(await rawKeys(page), language).toEqual([]);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth
        ),
        `${language} scrolls sideways`
      ).toBeLessThanOrEqual(0);
    }
    expect(seen).toEqual([]);
  });
}

test("marketplace filters are translated and reach the database", async ({
  page,
}) => {
  const asked: string[] = [];
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (request.method() === "GET" && url.pathname.endsWith("/listings")) {
      asked.push(decodeURIComponent(url.search));
    }
  });
  await speak(page, "cs");
  await page.goto("/marketplace/listings");
  await expect(page).toHaveTitle(/^Tržiště/);
  await page.getByRole("button", { name: /^Filtr/ }).first().click();
  const category = page.locator("#category-filter");
  await expect(category).not.toContainText("Camping Gear");
  await category.selectOption({ label: "Kempingové vybavení" });
  await page.locator("#condition-filter").selectOption({ label: "Dobrý stav" });
  await expect
    .poll(() => asked.at(-1))
    .toMatch(/category=eq\.camping_gear.*condition=eq\.good/);
});

test("page titles and the path above the page are translated", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1200, height: 800 });
  await speak(page, "cs");
  for (const [path, name] of [
    ["/faq", "Časté dotazy"],
    ["/info/contact", "Kontakt"],
    ["/marketplace/jobs", "Pracovní nabídky"],
  ]) {
    await page.goto(path);
    await expect(page).toHaveTitle(`${name} | Backpacker Portal`);
    await expect(
      page.locator('[data-breadcrumbs] [aria-current="page"]')
    ).toHaveText(name);
  }
});

test("legal texts are in one language and say which", async ({ page }) => {
  await speak(page, "de");
  await page.goto("/legal/terms-of-service");
  await expect(page.getByText("Du siehst die englische Fassung")).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Terms of Service"
  );
  await page.goto("/legal/cookies");
  await expect(page.getByRole("cell", { name: "_ga, _ga_*" })).toBeVisible();
  await expect(page.locator("main")).not.toContainText("Facebook Pixel");
});

test("the cookie page names everything a guest's browser keeps", async ({
  page,
}) => {
  const seen = await noteStorage(page);
  await page.goto("/?ref=00000000-0000-4000-8000-0000000000aa");
  await page.getByRole("button", { name: "Accept All" }).click();
  await page.locator("footer").getByText("Dark", { exact: true }).click();
  await page.goto("/marketplace/jobs");
  await page
    .getByTestId("job-card")
    .first()
    .locator("button[aria-pressed]")
    .click();
  await page.getByTestId("job-card").first().getByRole("link").click();
  await expect.poll(() => [...seen]).toContain("localStorage bp.recentJobs.v1");
  await page.goto("/tools/checklist?country=NZ");
  await page.getByRole("checkbox").first().check();
  await page.goto("/me/profile");
  await expect(page.getByTestId("login-form")).toBeVisible();

  await expect
    .poll(() => [...seen].sort())
    .toEqual(
      expect.arrayContaining([
        "localStorage bp.recentJobs.v1",
        "localStorage bp.savedJobs.v1",
        "localStorage bp_ref",
        "localStorage checklist:NZ",
        "localStorage cookie_consents",
        "localStorage i18nextLng",
        "localStorage theme",
        "sessionStorage auth-next-path",
      ])
    );
  expect(unlisted(seen)).toEqual([]);
  expect(await page.context().cookies()).toEqual([]);
});

test("the job list counts only offers that still run", async ({ page }) => {
  const rules: string[] = [];
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (request.method() === "HEAD" && url.pathname.endsWith("/jobs")) {
      rules.push(url.search);
    }
  });
  await page.goto("/marketplace/jobs", { waitUntil: "networkidle" });
  expect(rules[0]).toContain("valid_until");
});

test("the questions lead to the assistant and to the contact", async ({
  page,
}) => {
  await page.goto("/faq");
  await expect(page.getByText("What does an advert cost?")).toBeVisible();
  const main = page.locator("main");
  await expect(main.locator('a[href="/ai"]')).toBeVisible();
  await expect(main.locator('a[href="/info/contact"]')).toBeVisible();
});

test("added questions come after the fixed ones, in a language there is", async ({
  page,
}) => {
  await page.route("**/rest/v1/faq_entries*", (route) =>
    route.fulfill({
      json: [
        {
          id: "1",
          texts: {
            cs: { question: "Jak dlouho?", answer: "Dva dny." },
            en: { question: "How long?", answer: "<b>Two</b> days." },
          },
        },
        { id: "2", texts: { cs: { question: "Kolik?", answer: "Nic." } } },
      ],
    })
  );
  await page.goto("/faq");
  const questions = page.locator("main dt");
  await expect(questions).toHaveCount(12);
  await expect(questions.nth(10)).toHaveText("How long?");
  // Plain text, whatever somebody wrote.
  await expect(page.getByText("<b>Two</b> days.")).toBeVisible();
  await expect(page.locator('main [lang="en"]')).toContainText("How long?");
  await expect(page.locator('main [lang="cs"]')).toContainText("Kolik?");
  expect(await problems(page)).toEqual([]);
});

test("the fixed questions stay when the added ones do not load", async ({
  page,
}) => {
  await page.route("**/rest/v1/faq_entries*", (route) =>
    route.fulfill({ status: 404, json: { code: "PGRST205", message: "none" } })
  );
  const asked = page.waitForResponse("**/rest/v1/faq_entries*");
  await page.goto("/faq");
  await asked;
  await expect(page.locator("main dt")).toHaveCount(10);
  await expect(page.getByRole("alert")).toHaveCount(0);
  await expect(page.locator("[data-sonner-toast]")).toHaveCount(0);
});

for (const choice of ["Accept All", "Essential Only"]) {
  test(`the answer "${choice}" about cookies is remembered`, async ({
    page,
  }) => {
    await page.goto("/");
    const button = page.getByRole("button", { name: choice });
    await button.click();
    await expect(button).toBeHidden();
    await page.reload({ waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(button).toBeHidden();
  });
}
