import { expect, type Page, test } from "@playwright/test";
import { PUBLIC_PAGES } from "./smoke-helpers";

// Runs via playwright.smoke.config.ts: production build, empty database.

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "*",
  "access-control-allow-methods": "*",
  "access-control-expose-headers": "content-range",
};

let pageErrors: string[] = [];

test.beforeEach(async ({ page, baseURL }) => {
  pageErrors = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  await page.route(
    (url) => url.origin !== new URL(baseURL ?? "").origin,
    (route) => route.abort()
  );
  await page.route("**/*.supabase.co/**", (route) => {
    const request = route.request();
    if (request.method() === "OPTIONS") {
      return route.fulfill({ status: 204, headers: CORS });
    }
    if (request.url().includes("/auth/v1/token")) {
      return route.fulfill({
        status: 400,
        headers: CORS,
        json: { code: "invalid_credentials", msg: "Invalid login credentials" },
      });
    }
    return route.fulfill({
      status: 200,
      headers: { ...CORS, "content-range": "*/0" },
      json: [],
    });
  });
});

test.afterEach(() => {
  expect(pageErrors).toEqual([]);
});

const SCREENS = [
  { name: "a small phone", width: 360, height: 740 },
  { name: "a phone", width: 375, height: 812 },
  { name: "a tablet", width: 768, height: 1024 },
  { name: "a computer", width: 1440, height: 900 },
];

for (const { name, ...size } of SCREENS) {
  test(`every public page shows its own heading and fits ${name}`, async ({
  page,
}) => {
  await page.setViewportSize(size);
  const headings = new Set<string>();
  for (const path of PUBLIC_PAGES) {
    await page.goto(path);
    const heading = page.getByRole("heading", { level: 1 }).first();
    await expect(heading, path).toHaveText(/\S/);
    headings.add(await heading.innerText());
    const wider = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    expect(wider, `${path} scrolls sideways`).toBeLessThanOrEqual(0);
  }
  // A not-found or error page would repeat.
  expect(headings.size).toBe(PUBLIC_PAGES.length);
});
}

for (const path of ["/me/profile", "/me/messages", "/me/watches"]) {
  test(`a guest on ${path} is asked to sign in`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByTestId("login-form")).toBeVisible();
    expect(new URL(page.url()).pathname).toBe("/");
  });
}

const openLogin = async (page: Page) => {
  await page.goto("/");
  await page.locator('header [data-auth="login"]').click();
  return page.getByTestId("login-form");
};

test("signing in needs an e-mail and says when the password is wrong", async ({
  page,
}) => {
  const asked: unknown[] = [];
  page.on("request", (request) => {
    // The build has no captcha key, so Cloudflare is never contacted.
    expect(request.url()).not.toContain("cloudflare");
    if (request.url().includes("/auth/v1/token")) {
      asked.push(request.postDataJSON().gotrue_meta_security);
    }
  });
  const form = await openLogin(page);
  await form.locator('input[type="password"]').fill("TestPassword123");
  for (const email of ["", "not-an-email"]) {
    await form.locator('input[type="email"]').fill(email);
    await page.getByTestId("login-submit").click();
    await expect(form.locator('input[type="email"]:invalid')).toBeFocused();
  }
  expect(asked).toEqual([]);

  await form.locator('input[type="email"]').fill("me@example.test");
  await page.getByTestId("login-submit").click();
  await expect(page.getByText("Incorrect email or password.")).toBeVisible();
  expect(asked).toEqual([{}]);
});

test("the chosen language survives a reload", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Language selector" }).first().click();
  await page.getByText("Čeština").first().click();
  await expect(page.locator("html")).toHaveAttribute("lang", "cs");
  const czech = await page.getByRole("heading", { level: 1 }).innerText();
  expect(czech).not.toContain("while you travel");
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(czech);
});

test("the HTML itself says who runs the site, once per page", async ({
  request,
  page,
}) => {
  const home = await (await request.get("/")).text();
  expect(home.match(/<h1/g)).toHaveLength(1);
  expect(home).toContain('"@type":"Organization"');
  expect(home).toContain('href="/info/contact"');

  const other = await (await request.get("/info/about")).text();
  expect(other).toContain('"@type":"Organization"');
  expect(other).toContain("<title>About us | Backpacker Portal</title>");
  expect(other).toContain("https://www.backpackerportal.com/info/about");
  const member = await (await request.get("/me/listings")).text();
  expect(member).not.toContain('rel="canonical"');
  expect(other.match(/<h1[^>]*>[^<]*/g)).toEqual([
    expect.stringMatching(/>About us$/),
  ]);
  expect(await (await request.get("/404.html")).text()).toContain("noindex");

  await page.goto("/");
  await expect(page.getByTestId("helmet").first()).toBeVisible();
  await expect(page.locator("h1")).toHaveCount(1);
  await expect(page.locator("#site-schema")).toHaveCount(1);
});

test.describe("a browser in a language the site does not have", () => {
  test.use({ locale: "sv-SE" });

  test("gets the site in English", async ({ page }) => {
    await page.goto("/marketplace/jobs");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByRole("button", { name: "Essential only" })).toBeVisible();
  });
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 412, height: 839 } });

  for (const address of ["/safety", "/marketplace/rentals", "/travel-logs"]) {
    test(`${address} does not jump while it loads`, async ({ page }) => {
      await page.addInitScript(() => {
        const seen = window as unknown as { shifted: number };
        seen.shifted = 0;
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            seen.shifted += (entry as unknown as { value: number }).value;
          }
        }).observe({ type: "layout-shift", buffered: true });
      });
      await page.goto(address);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await page.waitForLoadState("networkidle");
      const shifted = await page.evaluate(
        () => (window as unknown as { shifted: number }).shifted
      );
      // Google calls 0.1 good.
      expect(shifted).toBeLessThan(0.1);
    });
  }
});
