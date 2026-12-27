import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import newsletter from "../../api/newsletter";
import sendJobAlerts from "../../api/send-job-alerts";
import unsubscribe from "../../api/unsubscribe";
import {
  anonymous,
  done,
  expectClean,
  member,
  must,
  newMember,
  openPage,
  service,
  signIn,
} from "./signed-in-helpers";

/** Whole ways through the site that no other test goes to the end. */

const SITE = "https://site.test";
const MAILBOX = "http://127.0.0.1:54324/api/v1";
const day = (offset: number) =>
  new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);

test("a job alert: subscribe, confirm, receive, unsubscribe", async () => {
  type Sent = { to: string[]; subject: string; html: string };
  const mails: Sent[] = [];
  const network = globalThis.fetch;
  globalThis.fetch = ((input: string | URL | Request, init?: RequestInit) => {
    const url = input instanceof Request ? input.url : String(input);
    if (new URL(url).hostname !== "api.resend.com") {
      return network(input, init);
    }
    mails.push(...[JSON.parse(String(init?.body))].flat());
    return Promise.resolve(Response.json({ data: [] }));
  }) as typeof fetch;
  process.env.RESEND_API_KEY = "test";
  process.env.CRON_SECRET = "cron";

  try {
    const mark = randomUUID().slice(0, 8);
    const address = `alert-${mark}@example.test`;
    const mailed = () => mails.filter(({ to }) => to.includes(address));
    const employer = await member("Employer");
    const job = (title: string, values = {}) =>
      done(
        employer.db.from("jobs").insert({
          author_id: employer.id,
          title,
          location: "Hastings",
          company: "Orchard",
          salary: 0,
          description: "Apples",
          category: "other",
          duration: "",
          ...values,
        })
      );
    await job(`Picker ${mark}`);
    await job(`Expired ${mark}`, { valid_until: day(-2) });

    const { data } = await anonymous().rpc("subscribe_newsletter", {
      p_email: address,
      p_source: "test",
      p_filters: { q: mark },
    });
    expect(data).toBe("confirm");
    const digest = () =>
      sendJobAlerts(
        new Request(`${SITE}/api/send-job-alerts`, {
          headers: { authorization: "Bearer cron" },
        })
      );
    // Nobody gets anything before the address is confirmed.
    expect((await digest()).status).toBe(200);
    expect(mailed()).toEqual([]);

    await newsletter(
      new Request(`${SITE}/api/newsletter`, {
        method: "POST",
        headers: { "x-forwarded-for": mark },
        body: JSON.stringify({ email: address, language: "de" }),
      })
    );
    expect(mailed()).toHaveLength(1);
    const token = /token=([0-9a-f-]{36})/.exec(mailed()[0].html)?.[1];
    const press = await newsletter(
      new Request(`${SITE}/api/newsletter?token=${token}&lang=de`, {
        method: "POST",
      })
    );
    expect(press.status).toBe(200);

    expect((await digest()).status).toBe(200);
    expect(mailed()).toHaveLength(2);
    const { html } = mailed()[1];
    expect(html).toContain('lang="de"');
    expect(html).toContain(`Picker ${mark}`);
    expect(html).not.toContain(`Expired ${mark}`);
    // The next run of the same week stays silent.
    await digest();
    expect(mailed()).toHaveLength(2);

    const way = /\/api\/unsubscribe\?token=([0-9a-f-]{36})/.exec(html)?.[1];
    const left = await unsubscribe(
      new Request(`${SITE}/api/unsubscribe?token=${way}`, { method: "POST" })
    );
    expect(left.status).toBe(200);
    const row = await must(
      service()
        .from("newsletter_subscribers")
        .update({ last_alert_sent_at: null })
        .eq("email", address)
        .select("unsubscribed_at")
        .single()
    );
    expect(row.unsubscribed_at).not.toBeNull();
    await digest();
    expect(mailed()).toHaveLength(2);
    // Leaving is for one address: the others stay.
    const { count } = await service()
      .from("newsletter_subscribers")
      .select("id", { count: "exact", head: true })
      .eq("unsubscribed_at", row.unsubscribed_at ?? "");
    expect(count).toBe(1);
  } finally {
    globalThis.fetch = network;
  }
});

test("a forgotten password: the link from the e-mail sets a new one", async ({
  browser,
}) => {
  const reader = await newMember("Forgetful");
  await anonymous().auth.resetPasswordForEmail(reader.email);
  const query = encodeURIComponent(`to:"${reader.email}"`);
  const search = async () =>
    (await (await fetch(`${MAILBOX}/search?query=${query}`)).json()).messages;
  await expect.poll(async () => (await search()).length).toBe(1);
  const [{ ID }] = await search();
  const mail = await (await fetch(`${MAILBOX}/message/${ID}`)).json();
  const token = /token_hash=(\w+)&amp;type=recovery/.exec(mail.HTML)?.[1];

  const page = await openPage(browser);
  await page.goto(`/auth/reset-password?token_hash=${token}&type=recovery`);
  await expect(page.getByText(reader.email)).toBeVisible();
  const next = `Cc3-${randomUUID()}`;
  await page.getByLabel("New Password", { exact: true }).fill(next);
  await page.getByLabel("Confirm Password").fill(`${next}x`);
  await page.getByRole("button", { name: "Update Password" }).click();
  await expect(page.getByRole("alert")).toContainText("do not match");
  await page.getByLabel("Confirm Password").fill(next);
  await page.getByRole("button", { name: "Update Password" }).click();
  await expect(
    page.getByRole("heading", { name: "Password Updated" })
  ).toBeVisible();
  expectClean(page);

  const old = await anonymous().auth.signInWithPassword(reader);
  expect(old.error?.code).toBe("invalid_credentials");
  await signIn(browser, { ...reader, password: next });
});

test("a guest gets to the page they wanted after signing in", async ({
  browser,
}) => {
  const reader = await member("Returning");
  const page = await openPage(browser);
  // The dialog to sign in covers the question about cookies: answer it before.
  await page.goto("/");
  const consent = page.getByRole("button", { name: "Essential Only" });
  await page.removeLocatorHandler(consent);
  await consent.click();
  await page.goto("/me/settings");
  await page.getByLabel(/e-?mail/i).first().fill(reader.email);
  await page.locator('input[type="password"]').fill(reader.password);
  await page.getByTestId("login-submit").click();
  await expect(page).toHaveURL(/\/me\/settings$/);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  expectClean(page);
});

test("a message from the contact form is saved and passed on", async ({
  browser,
}) => {
  const text = `Is the map broken? ${randomUUID()}`;
  const page = await openPage(browser);
  let passedOn: { type?: string; submissionId?: string } = {};
  await page.route("**/api/send-email", (route) => {
    passedOn = route.request().postDataJSON();
    return route.fulfill({ json: { ok: true } });
  });
  await page.goto("/info/contact");
  await page.getByLabel(/^Name/).fill("Ann");
  await page.locator("main").getByLabel(/^Email/).fill("ann@example.test");
  await page.getByLabel(/^Subject/).fill("Map");
  await page.getByLabel(/^Message/).fill(text);
  await page.getByRole("button", { name: "Send Message" }).click();
  await expect.poll(() => passedOn.type).toBe("contact");
  const saved = await must(
    service()
      .from("contact_submissions")
      .select("id, name, email")
      .eq("message", text)
      .single()
  );
  expect(saved).toEqual({
    id: passedOn.submissionId,
    name: "Ann",
    email: "ann@example.test",
  });
  expectClean(page);
});

test("the last seat goes to one passenger and comes back when they leave", async () => {
  const [driver, first, second] = await Promise.all([
    member("Driver"),
    member("First"),
    member("Second"),
  ]);
  const ride = await must(
    driver.db
      .from("rides")
      .insert({
        driver_id: driver.id,
        from_town: "Perth",
        to_town: "Broome",
        country_code: "AU",
        departure_date: day(9),
        departure_time: "08:00",
        seats: 1,
      })
      .select("id")
      .single()
  );
  const ask = (who: typeof first) =>
    must(
      who.db
        .from("ride_requests")
        .insert({ ride_id: ride.id, member_id: who.id, seats: 1 })
        .select("id")
        .single()
    );
  const requests = await Promise.all([ask(first), ask(second)]);
  const reply = (id: string, yes: boolean) =>
    driver.db.rpc("answer_ride_request", { p_request_id: id, p_accept: yes });
  const answers = await Promise.all(requests.map(({ id }) => reply(id, true)));
  expect(answers.map(({ error }) => error?.message).sort()).toEqual([
    "ride_full",
    undefined,
  ]);

  const won = answers.findIndex(({ error }) => !error);
  const [winner, loser] = won === 0 ? [first, second] : [second, first];
  const kinds = async (who: typeof first) =>
    (await must(who.db.from("member_notifications").select("kind"))).map(
      ({ kind }) => kind
    );
  await done(reply(requests[1 - won].id, false));
  expect(await kinds(loser)).toContain("ride_declined");
  await done(
    winner.db.rpc("withdraw_ride_request", { p_request_id: requests[won].id })
  );
  expect(await kinds(driver)).toContain("ride_withdrawn");
  const { seats_taken } = await must(
    driver.db.from("rides").select("seats_taken").eq("id", ride.id).single()
  );
  expect(seats_taken).toBe(0);
});
