import { expect, test } from "@playwright/test";
import { problems } from "./accessibility";
import { newMember, signIn } from "./signed-in-helpers";

const MEMBER_PAGES = [
  "/me/profile",
  "/me/settings",
  "/me/messages",
  "/me/notifications",
  "/me/watches",
  "/me/employer",
  "/me/experience",
  "/questions/ask",
  "/me/favorites",
  "/me/applications",
  "/me/jobs",
  "/me/jobs/create",
  "/me/listings",
  "/me/listings/create",
  "/me/travel",
  "/me/travel/create",
  "/travel-logs/create",
  "/me/listings?tab=rentals",
  "/rides/new",
  "/employers/review",
  "/nearby",
];

for (const colorScheme of ["light", "dark"] as const) {
  test(`member pages are accessible, ${colorScheme}`, async ({ browser }) => {
    test.setTimeout(120_000);
    const page = await signIn(browser, await newMember(`Axe ${colorScheme}`));
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    const found = new Set<string>();
    for (const path of MEMBER_PAGES) {
      await page.goto(path);
      await expect(
        page.getByRole("heading", { level: 1 }).first(),
        path
      ).toHaveText(/\S/);
      await page.waitForTimeout(500);
      for (const problem of await problems(page)) {
        found.add(`${path} ${problem}`);
      }
    }
    expect([...found]).toEqual([]);
  });
}
