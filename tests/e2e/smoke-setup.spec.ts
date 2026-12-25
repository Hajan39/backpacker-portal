import { mkdirSync } from "node:fs";
import { expect, type Page, test } from "@playwright/test";
import { problems } from "./accessibility";
import { mockSite } from "./smoke-helpers";

const ID = "00000000-0000-4000-8000-000000000009";
const USER = {
  id: ID,
  aud: "authenticated",
  role: "authenticated",
  email: "owner@example.com",
  app_metadata: {},
  user_metadata: {},
  created_at: "2026-01-01T00:00:00Z",
};

async function openAs(page: Page, role: string) {
  await mockSite(page);
  await page.route("**/auth/v1/user", (route) => route.fulfill({ json: USER }));
  await page.route("**/rest/v1/users?*", (route) => {
    const one = route.request().headers().accept?.includes("pgrst.object");
    const row = { id: ID, role };
    return route.fulfill({ json: one ? row : [row] });
  });
  await page.route("**/health?setup", (route) =>
    route.fulfill({
      json: {
        captcha: { siteKey: false, enforced: false },
        mail: "restricted_api_key",
        adminEmail: true,
        cron: true,
        push: true,
        boost: {
          key: "none",
          webhook: false,
          price: false,
          vat: false,
          onSale: false,
        },
        testAdverts: [{ id: ID, title: "Test" }],
        newestJob: new Date().toISOString(),
      },
    })
  );
  await page.route("https://api.github.com/**", (route) => {
    const url = route.request().url();
    if (url.includes("/issues")) {
      return route.fulfill({ json: [{ number: 35 }, { number: 36 }] });
    }
    if (url.includes("/rules/")) {
      return route.fulfill({ json: [{ type: "deletion" }] });
    }
    if (url.includes("/jobs")) {
      return route.fulfill({
        json: {
          jobs: [
            {
              conclusion: "success",
              steps: [{ name: "Back up", conclusion: "skipped" }],
            },
          ],
        },
      });
    }
    return route.fulfill({
      json: {
        workflow_runs: [
          { id: 1, status: "completed", created_at: "2026-12-25T01:41:00Z" },
        ],
      },
    });
  });
  await page.addInitScript((user) => {
    const later = Math.floor(Date.now() / 1000) + 3600;
    const part = (value: object) =>
      btoa(JSON.stringify(value)).replaceAll("=", "");
    localStorage.setItem(
      "backpacker-portal-auth",
      JSON.stringify({
        access_token: `${part({ alg: "HS256", typ: "JWT" })}.${part({ sub: user.id, exp: later })}.c2ln`,
        refresh_token: "none",
        token_type: "bearer",
        expires_in: 3600,
        expires_at: later,
        user,
      })
    );
  }, USER);
}

for (const mode of ["light", "dark"] as const) {
  for (const width of [390, 1280]) {
    test(`what is left to set up, ${mode}, ${width}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: mode });
      await page.setViewportSize({ width, height: 900 });
      await openAs(page, "ADMIN");
      await page.goto("/admin/setup");
      await expect(page.getByText("Hotovo 5 z 12.")).toBeVisible();
      // The backup job ends well even when it has nowhere to save.
      await expect(page.getByTestId("setup-backup")).toContainText(
        "Data se nezálohují."
      );
      await page.getByTestId("setup-rules").getByText("Jak na to").click();
      expect(await problems(page)).toEqual([]);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth - innerWidth
        )
      ).toBeLessThanOrEqual(0);
      const folder = process.env.SCREENSHOTS;
      if (folder) {
        mkdirSync(folder, { recursive: true });
        await page.screenshot({
          path: `${folder}/setup-${mode}-${width}.png`,
          fullPage: true,
        });
      }
    });
  }
}

test("somebody who is not an admin is sent away", async ({ page }) => {
  await openAs(page, "USER");
  await page.goto("/admin/setup");
  await expect(page).not.toHaveURL(/admin/);
  await expect(page.getByText("Co zbývá nastavit")).toHaveCount(0);
});
