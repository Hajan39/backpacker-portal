import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { anonymous, expectClean, newMember, service, signIn } from "./signed-in-helpers";

/** The mailbox of the throwaway Supabase: scripts/e2e/start-supabase.sh. */
const MAILBOX = "http://127.0.0.1:54324/api/v1";

const texts = (language: string) =>
  JSON.parse(
    readFileSync(`public/locales/${language}/auth-mail.json`, "utf8")
  );

/** The newest e-mail to this address, once `count` of them have arrived. */
async function mailTo(address: string, count = 1) {
  let found: { ID: string }[] = [];
  await expect
    .poll(async () => {
      const query = encodeURIComponent(`to:"${address}"`);
      const answer = await fetch(`${MAILBOX}/search?query=${query}`);
      found = (await answer.json()).messages;
      return found.length;
    })
    .toBe(count);
  const mail = await fetch(`${MAILBOX}/message/${found[0].ID}`);
  return (await mail.json()) as { Subject: string; HTML: string };
}

async function unconfirmed(data: Record<string, unknown>) {
  const email = `mail-${randomUUID()}@example.test`;
  const { error } = await service().auth.admin.createUser({
    email,
    password: `Aa1-${randomUUID()}`,
    email_confirm: false,
    user_metadata: data,
  });
  expect(error).toBeNull();
  return email;
}

for (const [name, data, language] of [
  ["Czech", { language: "cs" }, "cs"],
  ["French, with an apostrophe", { language: "fr" }, "fr"],
  ["Japanese", { language: "ja" }, "ja"],
  ["no language", {}, "en"],
  ["a language we do not have", { language: "xx" }, "en"],
  ["nonsense instead of a language", { language: { a: 1 } }, "en"],
] as const) {
  test(`the e-mail to confirm an address: ${name}`, async () => {
    const email = await unconfirmed(data);
    const { error } = await service().auth.resend({ type: "signup", email });
    expect(error).toBeNull();
    const mail = await mailTo(email);
    const { confirmation, ignore } = texts(language);
    expect(mail.Subject).toBe(confirmation.title);
    expect(mail.HTML).toContain(`<html lang="${language}">`);
    expect(mail.HTML).toContain(`${confirmation.text} ${ignore}`);
    expect(mail.HTML).toContain(`>${confirmation.action}</a>`);
    expect(mail.HTML).not.toContain("{{");
  });
}

test("the site saves the language, a new password works in it", async ({
  browser,
}) => {
  const member = await newMember("Reader");
  const page = await signIn(browser, member);
  const saved = async () =>
    (await service().auth.admin.getUserById(member.id)).data.user
      ?.user_metadata;
  // The account was made without one, as those from Google are.
  await expect.poll(saved).toMatchObject({ language: "en" });
  await page.evaluate(() => localStorage.setItem("i18nextLng", "de"));
  await page.reload();
  await expect
    .poll(saved)
    .toMatchObject({ language: "de", full_name: "Reader" });
  expectClean(page);

  await member.db.auth.resetPasswordForEmail(member.email);
  const mail = await mailTo(member.email);
  const { recovery } = texts("de");
  expect(mail.Subject).toBe(recovery.title);
  expect(mail.HTML).toContain(recovery.text);

  // The link carries a token that opens the account.
  const token = /token_hash=(\w+)&amp;type=recovery/.exec(mail.HTML)?.[1] ?? "";
  const { data, error } = await member.db.auth.verifyOtp({
    token_hash: token,
    type: "recovery",
  });
  expect(error).toBeNull();
  expect(data.user?.id).toBe(member.id);
});

test("a change of the address names both of them", async () => {
  const member = await newMember("Mover");
  await member.db.auth.updateUser({ data: { language: "pl" } });
  const next = `new-${randomUUID()}@example.test`;
  const { error } = await member.db.auth.updateUser({ email: next });
  expect(error).toBeNull();
  const mail = await mailTo(next);
  const { email_change } = texts("pl");
  expect(mail.Subject).toBe(email_change.title);
  expect(mail.HTML).toContain(
    email_change.text
      .replace("{{from}}", member.email)
      .replace("{{to}}", next)
  );
});

test("a code from the e-mail signs in once, and only where there is an account", async () => {
  const member = await newMember("Coder");
  await member.db.auth.updateUser({ data: { language: "cs" } });
  const guest = anonymous();
  const ask = (email: string) =>
    guest.auth.signInWithOtp({ email, options: { shouldCreateUser: false } });
  expect((await ask(member.email)).error).toBeNull();
  const mail = await mailTo(member.email);
  expect(mail.Subject).toBe(texts("cs").magic_link.title);
  expect(mail.HTML).not.toContain("token_hash");
  const token = />(\d{6})<\/p>/.exec(mail.HTML)?.[1] ?? "";
  const enter = (code: string) =>
    anonymous().auth.verifyOtp({ email: member.email, token: code, type: "email" });
  const wrong = String((Number(token) + 1) % 1_000_000).padStart(6, "0");
  expect((await enter(wrong)).error?.code).toBe("otp_expired");
  expect((await enter(token)).data.user?.id).toBe(member.id);
  expect((await enter(token)).error?.code).toBe("otp_expired");

  const stranger = `nobody-${randomUUID()}@example.test`;
  expect((await ask(stranger)).error?.code).toBe("otp_disabled");
});
