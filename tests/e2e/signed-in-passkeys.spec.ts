import { expect, type Page, test } from "@playwright/test";
import type { SupabaseClient } from "@supabase/supabase-js";
import { problems } from "./accessibility";
import {
  appCode,
  makeAdmin,
  must,
  newMember,
  openPage,
  signInOn,
} from "./signed-in-helpers";

// A passkey belongs to a name, never to a number such as 127.0.0.1.
const SITE = "http://localhost:4175";

/** A made-up authenticator in the browser that agrees to everything. */
async function withAuthenticator(page: Page) {
  const client = await page.context().newCDPSession(page);
  await client.send("WebAuthn.enable");
  const { authenticatorId } = await client.send(
    "WebAuthn.addVirtualAuthenticator",
    {
      options: {
        protocol: "ctap2",
        transport: "internal",
        hasResidentKey: true,
        hasUserVerification: true,
        isUserVerified: true,
        automaticPresenceSimulation: true,
      },
    }
  );
  return () =>
    client.send("WebAuthn.clearCredentials", { authenticatorId });
}

async function open(browser: Parameters<typeof openPage>[0]) {
  const page = await openPage(browser);
  await page.route(`${SITE}/**`, (route) => route.continue());
  return page;
}

const signOut = (page: Page) =>
  page.evaluate(() => localStorage.clear()).then(() => page.goto(`${SITE}/`));

const openLogin = (page: Page) =>
  page.locator('header [data-auth="login"]').click();

const withPasskey = (page: Page) =>
  page.getByRole("button", { name: "Sign in with a passkey" });

/** What the database says to the session of the page. */
const isAdmin = (page: Page, id: string) =>
  page.evaluate(async (user) => {
    const { __SUPABASE_CLIENT__: db } = window as unknown as {
      __SUPABASE_CLIENT__: SupabaseClient;
    };
    return (await db.rpc("is_admin", { user_id: user })).data;
  }, id);

test("a member adds a passkey, signs in with it and removes it", async ({
  browser,
}) => {
  const who = await newMember("Passenger");
  const page = await open(browser);
  const forget = await withAuthenticator(page);
  await signInOn(page, who, SITE);

  await page.goto(`${SITE}/me/settings`);
  await page.getByRole("button", { name: "Add a passkey" }).click();
  const remove = page.getByRole("button", { name: /^Remove / });
  await expect(remove).toHaveCount(1);
  expect(await problems(page)).toEqual([]);

  await signOut(page);
  await openLogin(page);
  expect(await problems(page)).toEqual([]);
  await withPasskey(page).click();
  await expect(page.locator('header [data-auth="login"]')).toHaveCount(0);

  await page.goto(`${SITE}/me/settings`);
  await remove.click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Remove", exact: true })
    .click();
  await expect(remove).toHaveCount(0);

  // The device still has it, the server does not.
  await signOut(page);
  await openLogin(page);
  await withPasskey(page).click();
  await expect(page.getByRole("alert")).toContainText("did not work");
  await expect(page.locator('header [data-auth="login"]')).toHaveCount(1);
  await forget();
});

test("a passkey does not replace the second step of an administrator", async ({
  browser,
}) => {
  const boss = await newMember("Boss");
  const page = await open(browser);
  await withAuthenticator(page);
  await signInOn(page, boss, SITE);
  makeAdmin(boss.id);
  await page.goto(`${SITE}/me/settings`);
  await page.getByRole("button", { name: "Add a passkey" }).click();
  await expect(page.getByRole("button", { name: /^Remove / })).toHaveCount(1);

  const { data, error } = await boss.db.auth.mfa.enroll({
    factorType: "totp",
    friendlyName: "Mine",
  });
  if (error) {
    throw error;
  }
  const { secret } = data.totp;
  await must(
    boss.db.auth.mfa.challengeAndVerify({
      factorId: data.id,
      code: appCode(secret),
    })
  );

  await signOut(page);
  await openLogin(page);
  await withPasskey(page).click();
  await expect(page.locator('header [data-auth="login"]')).toHaveCount(0);
  await page.goto(`${SITE}/admin/members`);
  const code = page.getByLabel("Šestimístný kód z aplikace");
  await expect(code).toBeVisible();
  expect(await isAdmin(page, boss.id)).toBe(false);

  await code.fill(appCode(secret, 30));
  await page.getByRole("button", { name: "Pokračovat" }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Členové" })
  ).toBeVisible();
  expect(await isAdmin(page, boss.id)).toBe(true);
});
