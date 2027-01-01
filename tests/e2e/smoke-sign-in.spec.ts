import { mkdirSync } from "node:fs";
import { expect, type Page, test } from "@playwright/test";
import { problems } from "./accessibility";
import { CORS, mockSite } from "./smoke-helpers";
import { session, USER } from "./smoke-member";

/* The window for signing in, on a phone and with a keyboard at hand. */

const KEYBOARD = 340;

const opened = async (page: Page) => {
  await mockSite(page);
  await page.goto("/?login=1");
  const dialog = page.getByRole("dialog", { name: "Sign in" });
  await expect(dialog).toBeVisible();
  return dialog;
};

async function shot(page: Page, name: string) {
  if (process.env.SCREENSHOTS) {
    mkdirSync(process.env.SCREENSHOTS, { recursive: true });
    await page.screenshot({ path: `${process.env.SCREENSHOTS}/${name}.png` });
  }
}

/** What a phone does when its keyboard opens: the page keeps its size. */
const openKeyboard = (page: Page, height: number) =>
  page.evaluate((taken) => {
    const area = window.visualViewport as VisualViewport;
    const free = window.innerHeight - taken;
    Object.defineProperty(area, "height", { get: () => free });
    area.dispatchEvent(new Event("resize"));
  }, height);

test.describe("on a phone", () => {
  test.use({
    viewport: { width: 390, height: 760 },
    hasTouch: true,
    isMobile: true,
    deviceScaleFactor: 2,
  });

  test("the keyboard waits for a tap and the window makes room for it", async ({
    page,
  }) => {
    const dialog = await opened(page);
    await expect(dialog).toBeFocused();
    await expect(dialog.getByTestId("google-signin")).toBeInViewport();
    expect(await problems(page)).toEqual([]);
    await shot(page, "sign-in-phone");

    await dialog.getByLabel("Email").tap();
    await expect(dialog.getByLabel("Email")).toBeFocused();
    await openKeyboard(page, KEYBOARD);
    await expect
      .poll(async () => {
        const box = await dialog.boundingBox();
        return box ? box.y + box.height : Number.POSITIVE_INFINITY;
      })
      .toBeLessThanOrEqual(760 - KEYBOARD);
    await dialog.getByTestId("login-submit").scrollIntoViewIfNeeded();
    await shot(page, "sign-in-keyboard");
    const button = await dialog.getByTestId("login-submit").boundingBox();
    expect((button?.y ?? 0) + (button?.height ?? 0)).toBeLessThanOrEqual(
      760 - KEYBOARD
    );
  });
});

test("with a keyboard at hand writing starts at once", async ({ page }) => {
  const dialog = await opened(page);
  await expect(dialog.getByLabel("Email")).toBeFocused();
  await shot(page, "sign-in-computer");
});

for (const width of [320, 1280]) {
  test(`a code from an e-mail signs in at ${width} pixels`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 760 });
    await opened(page);
    const asked: Record<string, unknown>[] = [];
    let answer: { status: number; json: object } = { status: 200, json: {} };
    await page.route(/\/auth\/v1\/(otp|verify)/, (route) => {
      if (route.request().method() === "POST") {
        asked.push(route.request().postDataJSON());
      }
      return route.fulfill({ ...answer, headers: CORS });
    });
    await page
      .getByRole("button", { name: "Sign in with a code from e-mail" })
      .click();
    const dialog = page.getByRole("dialog", { name: "Sign in with a code" });
    await dialog.getByLabel("Email").fill("me@example.test");
    await shot(page, `code-ask-${width}`);

    // An address without an account reads the same.
    answer = {
      status: 422,
      json: { code: 422, error_code: "otp_disabled", msg: "no" },
    };
    await dialog.getByRole("button", { name: "Send the code" }).click();
    await expect(dialog.getByRole("status")).toContainText("me@example.test");
    expect(asked[0]).toMatchObject({
      email: "me@example.test",
      create_user: false,
    });
    expect(await problems(page)).toEqual([]);
    expect(await page.evaluate(() => document.body.scrollWidth)).toBe(width);

    answer = {
      status: 403,
      json: { code: 403, error_code: "otp_expired", msg: "no" },
    };
    await dialog.getByLabel("Code from the e-mail").fill("123 456");
    await dialog.getByRole("button", { name: "Sign In", exact: true }).click();
    await expect(dialog.getByRole("alert")).toHaveText(
      "The code is not right or no longer works."
    );
    expect(asked[1]).toMatchObject({
      email: "me@example.test",
      token: "123456",
      type: "email",
    });
    await shot(page, `code-wrong-${width}`);

    answer = {
      status: 429,
      json: { code: 429, error_code: "over_email_send_rate_limit", msg: "no" },
    };
    await dialog.getByRole("button", { name: "Send a new code" }).click();
    await expect(dialog.getByRole("alert")).toContainText("Too many requests");

    await page.route("**/auth/v1/user", (route) =>
      route.fulfill({ json: USER, headers: CORS })
    );
    answer = { status: 200, json: session() };
    await dialog.getByRole("button", { name: "Sign In", exact: true }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });
}
