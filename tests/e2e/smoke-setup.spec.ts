import { mkdirSync } from "node:fs";
import { expect, type Page, test } from "@playwright/test";
import { problems } from "./accessibility";
import { mockSite } from "./smoke-helpers";
import { ID, signInMocked } from "./smoke-member";

async function openAs(page: Page, role: string, push = true) {
  await mockSite(page);
  await page.route("**/rest/v1/users?*", (route) => {
    const one = route.request().headers().accept?.includes("pgrst.object");
    const row = { id: ID, role };
    return route.fulfill({ json: one ? row : [row] });
  });
  await page.route("**/rpc/admin_overview", (route) =>
    route.fulfill({ json: { waiting: {} } })
  );
  await page.route("**/health?setup", (route) =>
    route.fulfill({
      json: {
        captcha: { siteKey: false, enforced: false },
        mail: "restricted_api_key",
        signInMail: false,
        adminEmail: true,
        cron: true,
        push,
        appPush: false,
        boost: {
          key: "none",
          webhook: false,
          price: false,
          vat: false,
          onSale: false,
          jobsOnSale: false,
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
  await signInMocked(page);
}

for (const mode of ["light", "dark"] as const) {
  for (const width of [390, 1280]) {
    test(`what is left to set up, ${mode}, ${width}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: mode });
      await page.setViewportSize({ width, height: 900 });
      await openAs(page, "ADMIN");
      await page.goto("/admin/setup");
      await expect(page.getByText("Hotovo 5 z 14.")).toBeVisible();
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

test("keys for push notifications are made in the browser", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await openAs(page, "ADMIN", false);
  await page.goto("/admin/setup");
  const item = page.getByTestId("setup-push");
  await item.getByText("Jak na to").click();
  const sent: string[] = [];
  page.on("request", (request) => sent.push(request.url()));
  await item.getByRole("button", { name: "Vytvořit klíče" }).click();
  // The lengths of a point and of a number on the curve P-256.
  await expect(item.getByLabel("VITE_VAPID_PUBLIC_KEY", { exact: true })).toHaveValue(
    /^B[\w-]{86}$/
  );
  await expect(item.getByLabel("VAPID_PRIVATE_KEY", { exact: true })).toHaveValue(
    /^[\w-]{43}$/
  );
  expect(sent).toEqual([]);
  expect(await problems(page)).toEqual([]);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
  ).toBeLessThanOrEqual(0);
  const folder = process.env.SCREENSHOTS;
  if (folder) {
    mkdirSync(folder, { recursive: true });
    await item.screenshot({ path: `${folder}/push-keys.png` });
  }
});
