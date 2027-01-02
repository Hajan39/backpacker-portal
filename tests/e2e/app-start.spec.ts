import { expect, test } from "@playwright/test";
import { callsTo, openInApp, SITE, tell } from "./app-phone";
import { CORS, PUBLIC_PAGES } from "./smoke-helpers";
import { ID, signInMocked } from "./smoke-member";

const NOTIFICATIONS = "Notifications on this device";
const TOKEN = "first-token-of-firebase";

test("starts without what belongs to the website", async ({ page }) => {
  const asked: string[] = [];
  page.on("request", (request) => asked.push(request.url()));
  await openInApp(page);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect.poll(() => callsTo(page, "SplashScreen.hide")).toHaveLength(1);
  expect(await callsTo(page, "SystemBars.setStyle")).toEqual([
    { style: "LIGHT" },
  ]);
  await expect(page.getByText(/cookies/i).and(page.getByRole("dialog"))).toHaveCount(0);
  // The phone asks for nothing before it is needed.
  expect(await callsTo(page, "PushNotifications.requestPermissions")).toEqual([]);
  expect(asked.filter((url) => /google\.com|google-analytics|googletagmanager|\/sw\.js/.test(url))).toEqual([]);
});

test("the bars of the phone follow the colours", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await openInApp(page);
  await expect
    .poll(async () => (await callsTo(page, "SystemBars.setStyle")).at(-1))
    .toEqual({ style: "DARK" });
});

for (const path of PUBLIC_PAGES) {
  test(`${path} works under the rules for content`, async ({ page }) => {
    const refused: string[] = [];
    page.on("console", (message) => {
      if (message.text().includes("Content Security Policy")) {
        refused.push(message.text());
      }
    });
    await openInApp(page, { path });
    await expect(page.locator("main").first()).toBeVisible();
    await expect(page.locator("main").first()).not.toBeEmpty();
    expect(refused).toEqual([]);
  });
}

test("notifications are switched on, renewed and given up", async ({
  page,
}) => {
  await signInMocked(page);
  await openInApp(page, {
    path: "/me/settings",
    tokens: ["token-of-somebody-else", TOKEN],
  });
  const sent: string[] = [];
  await page.route("**/rpc/save_push_token", (route) => {
    const { p_token } = route.request().postDataJSON() ?? {};
    if (route.request().method() === "OPTIONS") {
      return route.fulfill({ status: 204, headers: CORS });
    }
    sent.push(p_token);
    return sent.length === 1
      ? route.fulfill({
          status: 403,
          headers: CORS,
          json: { code: "42501", message: "belongs to another account" },
        })
      : route.fulfill({ status: 204, headers: CORS });
  });
  const toggle = page.getByRole("switch", { name: NOTIFICATIONS });
  await toggle.click();
  await expect(toggle).toBeChecked();
  expect(sent).toEqual(["token-of-somebody-else", TOKEN]);
  expect(await callsTo(page, "PushNotifications.unregister")).toHaveLength(1);

  await tell(page, "PushNotifications.pushNotificationActionPerformed", {});
  await expect(page).toHaveURL("https://localhost/me/notifications");
  await page.goBack();

  const removed = page.waitForRequest(
    (request) =>
      request.url().includes("/rpc/delete_push_subscription") &&
      request.method() === "POST"
  );
  await page.getByRole("switch", { name: NOTIFICATIONS }).click();
  expect((await removed).postDataJSON()).toEqual({ p_endpoint: TOKEN });
  await expect(
    page.getByRole("switch", { name: NOTIFICATIONS })
  ).not.toBeChecked();
  expect(await callsTo(page, "PushNotifications.unregister")).toHaveLength(2);
});

test("the map of places outdoors asks the server, not the phone", async ({
  page,
}) => {
  const asked: string[] = [];
  page.on("request", (request) => asked.push(request.url()));
  await page.route("**/api/outdoors?*", (route) =>
    route.fulfill({ headers: CORS, json: { places: [] } })
  );
  await openInApp(page, { path: "/stays/outdoors?at=50.00000,14.50000,10" });
  await expect
    .poll(() => asked.filter((url) => url.includes("/api/outdoors")).length)
    .toBeGreaterThan(0);
  for (const url of asked.filter((one) => one.includes("/api/outdoors"))) {
    expect(new URL(url).origin).toBe(SITE);
  }
});

test("nothing is for sale", async ({ page }) => {
  const asked: string[] = [];
  page.on("request", (request) => asked.push(request.url()));
  await signInMocked(page);
  await openInApp(page, { path: `/me/boost/${ID}` });
  await expect(page.locator("main").getByText("Promotion is not on sale at the moment.")).toBeVisible();
  await expect(page.getByRole("button", { name: /pay/i })).toHaveCount(0);
  expect(asked.filter((url) => url.includes("/api/boost"))).toEqual([]);
});

test("says when the server turns the app away", async ({ page }) => {
  await openInApp(page);
  await page.route("**/rpc/subscribe_newsletter", (route) =>
    route.fulfill({ headers: CORS, json: "confirm" })
  );
  // Nobody answers there in the tests, as when the firewall does it.
  const asked = page.waitForRequest(`${SITE}/api/newsletter`);
  const form = page.locator("footer form");
  await form.getByRole("textbox").fill("somebody@example.test");
  await form.getByRole("button").click();
  await asked;
  await expect(
    page.getByText("The server refused the request from the app.")
  ).toBeVisible();
});

test("a field for photos offers the camera", async ({ page }) => {
  await openInApp(page);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.evaluate(() => {
    const field = document.createElement("input");
    field.type = "file";
    field.accept = "image/jpeg,image/png";
    field.setAttribute("aria-label", "A photo");
    const main = document.querySelector("main");
    main?.prepend(field);
  });
  await page.getByLabel("A photo").click();
  const choice = page.getByRole("dialog", { name: "Add a photo" });
  const chooser = page.waitForEvent("filechooser");
  await choice.getByRole("button", { name: "Take a photo" }).click();
  await chooser;
  await expect(choice).toHaveCount(0);
  await expect(page.getByLabel("A photo")).toHaveAttribute(
    "accept",
    "image/jpeg,image/png"
  );
});

test("the tabs make room for the keyboard", async ({ page }) => {
  await openInApp(page, { path: "/faq" });
  const tabs = page.locator("nav.fixed");
  await expect(tabs).toBeVisible();
  await tell(page, "Keyboard.keyboardWillShow", { keyboardHeight: 300 });
  await expect(tabs).toBeHidden();
  await tell(page, "Keyboard.keyboardWillHide");
  await expect(tabs).toBeVisible();
});
