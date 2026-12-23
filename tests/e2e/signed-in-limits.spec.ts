import { expect, test } from "@playwright/test";
import {
  expectOnlyErrors,
  type Member,
  newMember,
  signIn,
} from "./signed-in-helpers";

const message = (member: Member, n: number) => ({
  id: crypto.randomUUID(),
  name: "Test",
  email: "sender@example.test",
  subject: `Question ${n}`,
  message: "Hello",
  user_id: member.id,
});

const listing = (member: Member, n: number) => ({
  owner_id: member.id,
  title: `Tent ${n}`,
  description: "Dry.",
  category: "other",
  status: "for_sale",
});

test("one member cannot flood the site", async ({ browser }) => {
  const [flooder, other] = await Promise.all([
    newMember("Flooder"),
    newMember("Other"),
  ]);
  const page = await signIn(browser, flooder);
  await signIn(browser, other);

  // All at once, as a script would: exactly the allowed number gets through.
  const results = await Promise.all(
    Array.from({ length: 26 }, (_, n) =>
      flooder.db.from("listings").insert(listing(flooder, n))
    )
  );
  expect(results.filter(({ error }) => !error)).toHaveLength(20);
  expect(new Set(results.map(({ status }) => status))).toEqual(
    new Set([201, 429])
  );

  // Deleting does not give new tries, and nobody else is affected.
  expect(
    (await flooder.db.from("listings").delete().eq("owner_id", flooder.id))
      .error
  ).toBeNull();
  expect(
    (await flooder.db.from("listings").insert(listing(flooder, 99))).status
  ).toBe(429);
  expect(
    (await other.db.from("listings").insert(listing(other, 1))).error
  ).toBeNull();

  // The counters are nobody's business.
  expect((await flooder.db.from("write_log").select("writer")).error?.code).toBe(
    "42501"
  );
  expect(
    (
      await flooder.db.rpc("count_write", {
        p_writer: other.id,
        p_action: "listings",
        p_per_hour: 1,
        p_per_day: 1,
      })
    ).error
  ).not.toBeNull();

  // Nobody writes to us in the name of somebody else.
  expect(
    (
      await flooder.db
        .from("contact_submissions")
        .insert({ ...message(flooder, 0), user_id: other.id })
    ).error?.code
  ).toBe("42501");

  // The person is told why, and what they wrote stays in the form.
  for (let n = 1; n <= 5; n++) {
    expect(
      (await flooder.db.from("contact_submissions").insert(message(flooder, n)))
        .error
    ).toBeNull();
  }
  await page.goto("/info/contact");
  await page.locator("#contact-name").fill("Flooder");
  await page.locator("#contact-email").fill("flooder@example.test");
  await page.locator("#contact-message").fill("One more");
  await page.locator("form:has(#contact-message) [type=submit]").click();
  await expect(
    page.getByText("Too many requests. Please wait a moment and try again.")
  ).toBeVisible();
  await expect(page.locator("#contact-message")).toHaveValue("One more");
  expectOnlyErrors(page, ["429 POST /rest/v1/contact_submissions"]);
});
