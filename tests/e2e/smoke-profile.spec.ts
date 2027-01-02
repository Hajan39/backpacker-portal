import { expect, type Page, test } from "@playwright/test";
import { problems } from "./accessibility";
import { mockSite } from "./smoke-helpers";
import { ID, signInMocked } from "./smoke-member";

const PROFILE = {
  id: ID,
  name: "Jana",
  email: "jana@example.com",
  role: "USER",
  profile_data: { languages: ["Czech"], interests: [] },
};

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await mockSite(page);
  await signInMocked(page);
  await page.route("**/rpc/get_my_profile*", (route) =>
    route.fulfill({ json: [PROFILE] })
  );
  await page.route("**/rest/v1/users?*", (route) =>
    route.fulfill({
      json: route.request().headers().accept?.includes("pgrst.object")
        ? PROFILE
        : [PROFILE],
    })
  );
  await page.goto("/me/profile");
});

test("languages and interests are written as whole words", async ({ page }) => {
  const saved = page.waitForRequest(
    (request) =>
      request.method() === "PATCH" &&
      Boolean(request.postDataJSON()?.profile_data)
  );
  const languages = page.getByLabel("Languages");
  await languages.click();
  // Typed letter by letter: the field once lost the cursor after the first.
  await page.keyboard.type("Spanish");
  await expect(languages).toHaveValue("Spanish");
  await page.keyboard.press("Enter");
  await expect(languages).toBeFocused();
  await page.keyboard.type("Spanish, Thai,");
  await expect(languages).toHaveValue("");
  await page.getByRole("button", { name: "Remove: Czech" }).click();
  // Not added yet when the form is sent.
  await page.getByLabel("Interests").fill("Surfing");
  await page.locator('main form button[type="submit"]').click();
  expect((await saved).postDataJSON().profile_data).toMatchObject({
    languages: ["Spanish", "Thai"],
    interests: ["Surfing"],
  });
});

test("a wrong link opens its fields", async ({ page }) => {
  const links = page.getByText("Social Media", { exact: true });
  const instagram = page.getByRole("textbox", { name: "Instagram" });
  await expect(instagram).toBeHidden();
  await links.click();
  await instagram.fill("https://example.com/me");
  await links.click();
  await expect(instagram).toBeHidden();
  await page.locator('main form button[type="submit"]').click();
  await expect(instagram).toBeVisible();
  await expect(instagram).toHaveAttribute("aria-invalid", "true");
});

test("the profile is short on a phone and reads well", async ({ page }) => {
  await expect(page.getByLabel("Languages")).toBeVisible();
  const screens = await page.evaluate(
    () => (document.querySelector("footer")?.offsetTop ?? 0) / innerHeight
  );
  expect(screens).toBeLessThan(2.8);
  // The button to save stays above the bar of the app, before any scrolling.
  await page.getByRole("button", { name: "Essential Only" }).click();
  await page
    .locator('main form button[type="submit"]')
    .click({ trial: true, timeout: 3000 });
  expect(await page.evaluate(() => scrollY)).toBe(0);
  expect(await problems(page)).toEqual([]);
});

test("a member without a name is called by the address", async ({ page }) => {
  await page.goto("/user/profile");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    PROFILE.email
  );
  // The button is inside the card, not cut off by it.
  const edit = page.getByRole("button", { name: "Edit Profile" });
  const box = await edit.boundingBox();
  expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThan(375 - 16);
  await edit.click();
  await expect(page.getByLabel("Languages")).toBeVisible();
});

/** Saves the form and gives what was sent. */
async function save(page: Page) {
  const sent = page.waitForRequest(
    (request) =>
      request.method() === "PATCH" &&
      Boolean(request.postDataJSON()?.profile_data)
  );
  await page.locator('main form button[type="submit"]').click();
  return (await sent).postDataJSON();
}

test("a long text about oneself stops at the limit, which is shown", async ({
  page,
}) => {
  const bio = page.getByLabel("About Me");
  await bio.click();
  await page.keyboard.insertText("a".repeat(600));
  await expect(bio).toHaveValue("a".repeat(500));
  await expect(page.getByText("500 / 500 characters")).toBeVisible();
  expect((await save(page)).bio).toHaveLength(500);
});

for (const [asked, visible] of [
  ["nobody asked", null],
  ["hidden", false],
] as const) {
  test(`saving the profile keeps the answer: ${asked}`, async ({ page }) => {
    await page.route("**/rpc/get_my_profile*", (route) =>
      route.fulfill({
        json: [{ ...PROFILE, is_visible_in_community: visible }],
      })
    );
    await page.reload();
    await page.getByLabel("Nationality").fill("Czech");
    const first = await save(page);
    expect("is_visible_in_community" in first).toBe(visible !== null);
    await page.getByLabel("Make my profile visible").check();
    expect((await save(page)).is_visible_in_community).toBe(true);
  });
}
