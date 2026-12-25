import { expect, type Page, test } from "@playwright/test";
import { mockSite } from "./smoke-helpers";
import { signInMocked } from "./smoke-member";

const IPHONE =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1";

/** A browser that lets everything through, without a real push service. */
async function mockPush(page: Page) {
  await page.addInitScript(() => {
    let on = false;
    const subscription = {
      endpoint: "https://push.example.com/1",
      unsubscribe: () => Promise.resolve(true),
    };
    const registration = {
      pushManager: {
        getSubscription: () => Promise.resolve(on ? subscription : null),
        subscribe: () => {
          on = true;
          return Promise.resolve(subscription);
        },
      },
    };
    Object.defineProperty(navigator, "serviceWorker", {
      value: {
        ready: Promise.resolve(registration),
        register: () => Promise.resolve(registration),
        getRegistration: () => Promise.resolve(registration),
        addEventListener: () => undefined,
      },
    });
    Object.defineProperty(Notification, "permission", {
      get: () => (on ? "granted" : "default"),
    });
    Notification.requestPermission = () => Promise.resolve("granted");
  });
}

async function open(page: Page) {
  await page.setViewportSize({ width: 390, height: 800 });
  await mockSite(page);
  await mockPush(page);
  await page.goto("/info/contact");
}

async function openSteps(page: Page) {
  await page.locator("header button").last().click();
  await page.getByRole("button", { name: "Add to your phone" }).click();
  return page.getByRole("dialog", { name: "Add to your phone" });
}

const offerInstall = (page: Page) =>
  page.evaluate(() => {
    const event = new Event("beforeinstallprompt", { cancelable: true });
    Object.assign(event, {
      prompt: () => Promise.resolve(),
      userChoice: Promise.resolve({ outcome: "accepted" }),
    });
    window.dispatchEvent(event);
  });

test("Android: one tap adds the app and turns on notifications", async ({
  page,
}) => {
  await signInMocked(page);
  let saved: unknown;
  await open(page);
  await page.route("**/rpc/save_push_subscription", (route) => {
    saved = route.request().postDataJSON();
    return route.fulfill({ json: null });
  });
  await offerInstall(page);
  // The offer at the bottom leads to the same steps as the menu.
  await expect(page.getByTestId("app-offer")).toBeVisible();
  const steps = await openSteps(page);
  await expect(
    steps.getByRole("button", { name: "Turn on notifications" })
  ).toBeVisible();
  await steps.getByRole("button", { name: "Install" }).click();
  await expect(steps).toContainText("The app is installed.");
  await expect(steps).toContainText("Notifications are on.");
  expect(saved).toEqual({ p_endpoint: "https://push.example.com/1" });
});

test("a guest is asked to sign in before notifications", async ({ page }) => {
  await open(page);
  const steps = await openSteps(page);
  await expect(steps).toContainText("Open the browser menu");
  await steps
    .getByRole("button", { name: "Sign in to get notifications" })
    .click();
  await expect(steps).toBeHidden();
  await expect(page.getByRole("dialog").getByLabel(/e-?mail/i)).toBeVisible();
});

test.describe("iPhone", () => {
  test.use({ userAgent: IPHONE });

  test("shows how to add the app", async ({ page }) => {
    await open(page);
    const steps = await openSteps(page);
    await expect(steps.getByRole("listitem")).toHaveCount(3);
    await expect(steps).toContainText("Add to Home Screen");
  });

  test("the opened app offers notifications, once", async ({ page }) => {
    await page.addInitScript(() =>
      Object.defineProperty(navigator, "standalone", { value: true })
    );
    await signInMocked(page);
    await open(page);
    await page.route("**/rpc/save_push_subscription", (route) =>
      route.fulfill({ json: null })
    );
    const offer = page.getByTestId("app-offer");
    await offer.getByRole("button", { name: "Turn on notifications" }).click();
    await expect(offer).toBeHidden();
    await page.reload();
    await expect(page.locator("header")).toBeVisible();
    await expect(offer).toBeHidden();
    // Nothing is left to add.
    await page.locator("header button").last().click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Add to your phone" })
    ).toHaveCount(0);
  });
});
