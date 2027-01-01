import { mkdirSync } from "node:fs";
import { expect, type Page, test } from "@playwright/test";
import { problems } from "./accessibility";
import { mockSite } from "./smoke-helpers";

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
