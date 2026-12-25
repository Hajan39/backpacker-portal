import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { problems } from "./accessibility";
import {
  anonymous,
  expectClean,
  type Member,
  makeAdmin,
  member,
  must,
  newMember,
  openPage,
  signIn,
} from "./signed-in-helpers";

/* Who acts for a business, and adverts worth a look by a moderator. */

const advertise = async (who: Member, company: string, values: object = {}) =>
  (
    await must(
      who.db
        .from("jobs")
        .insert({
          author_id: who.id,
          title: `Picking for ${company}`,
          location: "Auckland, New Zealand",
          company,
          salary: 0,
          description: "Outdoors.",
          category: "farm",
          duration: "seasonal",
          ...values,
        })
        .select("id")
        .single()
    )
  ).id as string;

const since = (job: string) =>
  anonymous()
    .rpc("job_checked_since", { p_job: job })
    .throwOnError()
    .then(({ data }) => data);

test("an employer is checked, marked and revoked", async ({ browser }) => {
  const [boss, moderator, impostor] = await Promise.all([
    newMember("Boss"),
    newMember("Moderator"),
    member("Impostor"),
  ]);
  const name = `Orchard ${randomUUID().slice(0, 8)}`;
  const page = await signIn(browser, boss);
  const admin = await signIn(browser, moderator);
  makeAdmin(moderator.id);
  const job = await advertise(boss, name);
  const fake = await advertise(impostor, name);

  await page.goto("/me/employer");
  await page.getByLabel("Name of the employer").fill(name);
  await page.getByLabel("Town").fill("Auckland");
  await page.getByLabel("Your position there").fill("Owner");
  await page.getByLabel("Link to the business").fill("register.example/1");
  await page.getByLabel("Country").selectOption("NZ");
  await page.getByRole("button", { name: "Ask for a check" }).click();
  const mine = page.getByTestId("employer-check");
  await expect(mine).toContainText("Waiting for a moderator");
  expect(await since(job)).toBeNull();

  const [check] = await must(
    boss.db.from("employer_verifications").select("*")
  );
  const decide = (who: Member, p_status: string, p_seen = check.updated_at) =>
    who.db.rpc("decide_employer_check", {
      p_id: check.id,
      p_seen,
      p_status,
      p_reason: "x",
    });

  // Nobody marks themselves, and what was sent stays private.
  expect((await decide(boss, "approved")).error?.code).toBe("42501");
  for (const change of [
    boss.db
      .from("employer_verifications")
      .update({ status: "approved" } as never)
      .eq("id", check.id),
    boss.db
      .from("employer_verifications")
      .insert({
        member_id: boss.id,
        name: "Another farm",
        town: "Auckland",
        country_code: "NZ",
        register_url: "https://register.example/2",
        position: "Owner",
        status: "approved",
      } as never),
    boss.db
      .from("employer_verification_events")
      .insert({ verification_id: check.id } as never),
    anonymous().from("employer_verifications").select("id"),
  ]) {
    expect((await change).error?.code).toBe("42501");
  }
  for (const table of [
    "employer_verifications",
    "employer_verification_events",
  ] as const) {
    expect(await must(impostor.db.from(table).select("id"))).toEqual([]);
  }
  expect(
    await must(boss.db.from("employer_verification_events").select("id"))
  ).toEqual([]);
  expect((await decide(moderator, "revoked")).error?.code).toBe("P0002");

  await admin.goto("/admin/employer-checks");
  const request = admin
    .getByTestId("employer-check")
    .filter({ hasText: name });
  await expect(request).toContainText("https://register.example/1");
  await expect(request.getByRole("button", { name: "Reject" })).toBeDisabled();
  await request.getByRole("button", { name: "Approve" }).click();
  await expect(request).toHaveCount(0);

  // The mark is on the advert of this member and not on the copy.
  const guest = await openPage(browser);
  await guest.goto(`/marketplace/jobs/${job}`);
  const mark = guest.getByTestId("checked-employer");
  await mark.getByText("Checked employer").click();
  await expect(mark).toContainText("no promise that the job is safe");
  expect(await problems(guest)).toEqual([]);
  expect(await since(fake)).toBeNull();
  await admin.reload();
  await expect(
    admin.getByTestId("job-signal").filter({ hasText: name })
  ).toContainText("Carries the name of a checked employer");

  await admin.getByRole("button", { name: "Approved" }).click();
  await request.getByLabel(/^Reason/).fill("Left the company.");
  await request.getByRole("button", { name: "Revoke" }).click();
  await expect(request).toHaveCount(0);
  expect(await since(job)).toBeNull();
  await page.reload();
  await expect(mine).toContainText("No longer valid");
  await expect(mine).toContainText("Left the company.");

  // Sent again it waits again; withdrawn it is gone, the history is not.
  await page.getByRole("button", { name: /^Change/ }).click();
  await page.getByLabel("Your position there").fill("Manager");
  await page.getByRole("button", { name: "Ask for a check" }).click();
  await expect(mine).toContainText("Waiting for a moderator");
  await page.getByRole("button", { name: /^Withdraw/ }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Delete" })
    .click();
  await expect(mine).toHaveCount(0);
  const history = await must(
    moderator.db
      .from("employer_verification_events")
      .select("action")
      .eq("verification_id", check.id)
      .order("id")
  );
  expect(history.map(({ action }) => action)).toEqual([
    "requested",
    "approved",
    "revoked",
    "requested",
    "withdrawn",
  ]);
  expectClean(page, admin, guest);
});

test("signals point at adverts and do nothing to them", async () => {
  const [first, second, moderator] = await Promise.all([
    member("One"),
    member("Two"),
    member("Moderator"),
  ]);
  makeAdmin(moderator.id);
  const tag = randomUUID().slice(0, 8);
  const description = `Pick fruit with us near the sea, meals and a bed are included. Write to ${tag}@farm.example for details.`;
  const [a, b, fee, plain] = await Promise.all([
    advertise(first, `Farm ${tag}`, { description }),
    advertise(second, `Other ${tag}`, { description }),
    advertise(first, `Fee ${tag}`, {
      description: "Please pay a registration fee before we send the contract.",
    }),
    advertise(second, `Plain ${tag}`),
  ]);
  const signals = async (job: string) =>
    (await must(moderator.db.rpc("job_signals")))
      .filter((row: { job_id: string }) => row.job_id === job)
      .map((row: { signal: string; detail: string }) => [row.signal, row.detail]);
  const contact = ["same_contact", `${tag}@farm.example`];
  expect(await signals(a)).toEqual([contact, ["same_text", `Other ${tag}`]]);
  expect(await signals(b)).toEqual([contact, ["same_text", `Farm ${tag}`]]);
  expect(await signals(fee)).toEqual([["asks_for_money", "registration fee"]]);
  expect(await signals(plain)).toEqual([]);
  expect((await first.db.rpc("job_signals")).error?.code).toBe("42501");
  const jobs = await must(
    anonymous().from("jobs").select("listed, closed_at").in("id", [a, b, fee])
  );
  expect(jobs).toEqual(
    Array.from({ length: 3 }, () => ({ listed: true, closed_at: null }))
  );
});
