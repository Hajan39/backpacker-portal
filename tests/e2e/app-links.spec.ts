import { expect, type Page, test } from "@playwright/test";
import { callsTo, openInApp, SITE, tell } from "./app-phone";
import { CORS } from "./smoke-helpers";
import { signInMocked, USER } from "./smoke-member";

const GOOGLE_RETURN = "com.backpackerportal.app://auth/callback";

async function openSignIn(page: Page) {
  await page.getByRole("button", { name: "Menu" }).click();
  await page.getByRole("button", { name: "Login", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByLabel(/password/i).first()).toBeVisible();
  return dialog;
}

test("a link to the website opens its page in the app", async ({ page }) => {
  await openInApp(page);
  await tell(page, "App.appUrlOpen", { url: `${SITE}/questions` });
  await expect(page).toHaveURL("https://localhost/questions");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});

test("a link that starts the app is opened once", async ({ page }) => {
  await openInApp(page, { startedBy: `${SITE}/rides` });
  await expect(page).toHaveURL("https://localhost/rides");
  // Tapped again later: also when the page is the one that is open.
  await page.reload();
  await expect(page).toHaveURL("https://localhost/rides");
  await page.goto("/faq");
  await page.reload();
  await expect(page).toHaveURL("https://localhost/faq");
});

test("nothing foreign opens or signs anybody in", async ({ page }) => {
  const asked: string[] = [];
  await openInApp(page, { path: "/faq" });
  page.on("request", (request) => asked.push(request.url()));
  for (const url of [
    "https://www.backpackerportal.com.evil.test/rides",
    "https://evil.test/rides",
    "http://www.backpackerportal.com/rides",
    "https://somebody@www.backpackerportal.com/rides",
    "com.backpackerportal.app://evil/rides",
    `${GOOGLE_RETURN}#access_token=a&refresh_token=b`,
    `${GOOGLE_RETURN}?token_hash=abcdefghijk&type=recovery`,
    "javascript:alert(1)",
    "nonsense",
  ]) {
    await tell(page, "App.appUrlOpen", { url });
  }
  await tell(page, "App.appUrlOpen", { url: `${SITE}/safety` });
  await expect(page).toHaveURL("https://localhost/safety");
  expect(asked.filter((url) => url.includes("/auth/v1/"))).toEqual([]);
  expect(asked.filter((url) => url.includes("evil"))).toEqual([]);
});

test("a link from an e-mail signs in with its token", async ({ page }) => {
  await openInApp(page);
  const verified = page.waitForRequest("**/auth/v1/verify");
  await page.route("**/auth/v1/verify", (route) =>
    route.fulfill({ status: 403, headers: CORS, json: { msg: "old" } })
  );
  await tell(page, "App.appUrlOpen", {
    url: `${SITE}/auth/callback?token_hash=abcdef123456&type=email`,
  });
  expect((await verified).postDataJSON()).toMatchObject({
    token_hash: "abcdef123456",
  });
});

test("Google opens in the browser and comes back with a code", async ({
  page,
}) => {
  await openInApp(page);
  await page.route("**/auth/v1/token?grant_type=pkce", (route) =>
    route.fulfill({
      headers: CORS,
      json: {
        access_token: "a.b.c",
        refresh_token: "r",
        token_type: "bearer",
        expires_in: 3600,
        user: USER,
      },
    })
  );
  const dialog = await openSignIn(page);
  await dialog.getByRole("button", { name: /Google/ }).click();
  await expect.poll(() => callsTo(page, "Browser.open")).toHaveLength(1);
  const [opened] = await callsTo(page, "Browser.open");
  const address = new URL(String(opened?.url));
  expect(address.searchParams.get("redirect_to")).toContain(GOOGLE_RETURN);
  expect(address.searchParams.get("code_challenge")).toBeTruthy();
  await expect(page).toHaveURL("https://localhost/");

  const exchanged = page.waitForRequest("**/auth/v1/token?grant_type=pkce");
  await tell(page, "App.appUrlOpen", { url: `${GOOGLE_RETURN}?code=abc-123-def` });
  expect((await exchanged).postDataJSON()).toMatchObject({
    auth_code: "abc-123-def",
    code_verifier: expect.stringMatching(/.{40,}/),
  });
});

test("an iPhone signs in with a password and says why", async ({ page }) => {
  await openInApp(page, { phone: "ios" });
  const dialog = await openSignIn(page);
  await expect(dialog.getByText(/usually sign in with Google/)).toBeVisible();
  await expect(dialog.getByRole("button", { name: /Google/ })).toHaveCount(0);
});

test("the back button closes, goes back and leaves", async ({ page }) => {
  await openInApp(page);
  await openSignIn(page);
  await tell(page, "App.backButton", { canGoBack: false });
  await expect(page.getByRole("dialog")).toHaveCount(0);

  await tell(page, "App.appUrlOpen", { url: `${SITE}/rides` });
  await expect(page).toHaveURL("https://localhost/rides");
  await tell(page, "App.backButton", { canGoBack: true });
  await expect(page).toHaveURL("https://localhost/");
  expect(await callsTo(page, "App.minimizeApp")).toHaveLength(0);
  await tell(page, "App.backButton", { canGoBack: true });
  await expect.poll(() => callsTo(page, "App.minimizeApp")).toHaveLength(1);
});

test("pages only the website has open in the browser", async ({ page }) => {
  await signInMocked(page);
  await openInApp(page, { path: "/ai" });
  await page.evaluate(() => {
    const link = document.createElement("a");
    link.href = "/jobs/feed.xml";
    link.textContent = "A feed";
    document.body.append(link);
  });
  await page.getByText("A feed").click();
  await expect
    .poll(() => callsTo(page, "Browser.open"))
    .toEqual([{ url: `${SITE}/jobs/feed.xml` }]);
  await expect(page).toHaveURL("https://localhost/ai");
});
