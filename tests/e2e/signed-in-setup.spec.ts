import { expect, type Page, test } from "@playwright/test";
import health from "../../api/health";
import { problems } from "./accessibility";
import {
  expectClean,
  makeAdmin,
  member,
  signIn,
} from "./signed-in-helpers";

/** Our server answers against the real database; GitHub is played. */
async function openServer(page: Page) {
  await page.route("**/health?setup", async (route) => {
    const response = await health(
      new Request("https://site.test/health?setup", {
        headers: await route.request().allHeaders(),
      })
    );
    await route.fulfill({
      status: response.status,
      contentType: "application/json",
      body: await response.text(),
    });
  });
  await page.route("https://api.github.com/**", (route) => {
    const url = route.request().url();
    if (url.includes("/issues")) {
      return route.fulfill({ json: [{ number: 30 }, { number: 35 }] });
    }
    if (url.includes("/rules/")) {
      return route.fulfill({ json: [{ type: "deletion" }] });
    }
    return route.fulfill({ status: 403, json: {} });
  });
}

test("the admin sees what is left to set up, a member does not", async ({
  browser,
}) => {
  const owner = await member("Olga");
  makeAdmin(owner.id);
  const page = await signIn(browser, owner);
  await openServer(page);
  await page.goto("/");
  await page.getByTestId("user-menu").click();
  await page.getByRole("menuitem", { name: "Administration" }).click();
  await expect(page).toHaveURL(/\/admin$/);
  await page
    .getByRole("navigation", { name: "Administrace" })
    .getByRole("link", { name: "Nastavení webu" })
    .click();
  await expect(page).toHaveURL(/\/admin\/setup$/);
  await expect(page.getByTestId("setup-rules")).toContainText(
    "Chybí: povinný pull request a povinné kontroly."
  );
  await expect(page.getByTestId("setup-passwords")).toContainText("Hotovo");
  // GitHub refused to say, so nothing is claimed.
  await expect(page.getByTestId("setup-backup")).toContainText("Nezjištěno");
  const captcha = page.getByTestId("setup-captcha");
  await expect(captcha).toContainText("Na webu chybí klíč.");
  await captcha.getByText("Jak na to").click();
  await expect(captcha.getByRole("listitem").first()).toBeVisible();
  expect(await problems(page)).toEqual([]);

  const other = await member("Karel");
  const theirs = await signIn(browser, other);
  await openServer(theirs);
  await theirs.goto("/");
  await theirs.getByTestId("user-menu").click();
  await expect(theirs.getByTestId("logout-button")).toBeVisible();
  await expect(
    theirs.getByRole("menuitem", { name: "Administration" })
  ).toHaveCount(0);
  await theirs.goto("/admin/setup");
  await expect(theirs).not.toHaveURL(/admin/);
  const token = (await other.db.auth.getSession()).data.session?.access_token;
  const refused = await health(
    new Request("https://site.test/health?setup", {
      headers: { Authorization: `Bearer ${token}` },
    })
  );
  expect(refused.status).toBe(403);
  expectClean(theirs);
});
