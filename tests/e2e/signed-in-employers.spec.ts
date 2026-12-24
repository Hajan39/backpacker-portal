import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import {
  expectClean,
  must,
  newMember,
  openPage,
  signIn,
} from "./signed-in-helpers";

/**
 * No member can make themselves an admin, so this goes into the database of the
 * throwaway stack (scripts/e2e/start-supabase.sh) directly.
 */
function makeAdmin(id: string) {
  execFileSync("docker", [
    "exec",
    "supabase_db_e2e",
    "psql",
    "-U",
    "postgres",
    "-d",
    "postgres",
    "-v",
    "ON_ERROR_STOP=1",
    "-c",
    `update public.users set role = 'ADMIN' where id = '${id}'`,
  ]);
}

const pick = (page: Page, name: string, value: string) =>
  page
    .getByTestId(`choice-${name}`)
    .getByText(value, { exact: true })
    .click();

async function month(page: Page, id: string, year: string, value: string) {
  await page.locator(`#${id}-month`).selectOption(value);
  await page.locator(`#${id}-year`).selectOption(year);
}

test("a review is public only after approval, without its author", async ({
  browser,
}) => {
  const [author, other] = await Promise.all([
    newMember("Quiet Author"),
    newMember("Other"),
  ]);
  const page = await signIn(browser, author);
  const visitor = await openPage(browser);
  const name = `Hill Orchard ${randomUUID().slice(0, 8)}`;
  const text = "Paid every Friday, long days, a clean bunk room to sleep in.";

  await page.goto("/employers/review");
  await page.locator("#review-name").fill(name);
  await page.locator("#review-town").fill("Nelson");
  await page.locator("#review-country").selectOption("NZ");
  await page.locator("#review-kind").selectOption("farm");
  await month(page, "review-from", "2025", "02");
  await month(page, "review-to", "2025", "04");
  await page.locator("#review-role").fill("Picker");
  await pick(page, "pay", "5");
  await pick(page, "conditions", "3");
  await pick(page, "return", "Yes");
  await page.locator("#review-text").fill(text);
  await page.getByRole("button", { name: "Send for approval" }).click();
  await expect(page).toHaveURL(/\/employers$/);
  await expect(page.getByText("Waiting for approval", { exact: true })).toBeVisible();

  const [review] = await must(
    author.db.from("employer_reviews").select("id, updated_at, employer_id")
  );
  const [employer] = await must(
    author.db.from("employers").select("slug").eq("id", review.employer_id)
  );

  // Nobody else sees anything yet.
  await visitor.goto(`/employers/${employer.slug}`);
  await expect(visitor.getByText("No published reviews", { exact: true })).toBeVisible();
  expect(
    (await other.db.from("employer_reviews").select("id")).data
  ).toEqual([]);
  expect((await other.db.from("employers").select("id")).data).toEqual([]);
  expect(
    (await other.db.from("public_employer_reviews").select("id")).data
  ).not.toContainEqual({ id: review.id });
  expect(
    (await other.db.rpc("match_employers", { p_name: name })).data
  ).toEqual([]);

  // Neither the author nor anybody else decides about it.
  const approve = {
    p_review_id: review.id,
    p_seen: review.updated_at,
    p_status: "approved",
  };
  for (const member of [author, other]) {
    expect(
      (await member.db.rpc("moderate_employer_review", approve)).error?.code
    ).toBe("42501");
    expect(
      (
        await member.db
          .from("employer_reviews")
          .update({ status: "approved" } as never)
          .eq("id", review.id)
      ).error?.code
    ).toBe("42501");
  }
  expect(
    (
      await author.db
        .from("employer_reviews")
        .insert({ employer_id: review.employer_id } as never)
    ).error?.code
  ).toBe("42501");
  await other.db.from("employer_reviews").delete().eq("id", review.id);
  expect(
    (await author.db.from("employer_reviews").select("id")).data
  ).toHaveLength(1);

  // Create the moderator before submitting the review: the insert trigger
  // notifies existing admins, so creating the admin afterwards misses the event.
  const moderator = await newMember("Moderator");
  makeAdmin(moderator.id);
  const admin = await signIn(browser, moderator);

  // Rejected with a reason, which the author reads.
  await admin.goto("/admin/employer-reviews");
  const item = admin.getByTestId("moderation-item").filter({ hasText: name });
  await item
    .getByLabel("Reason for rejection (the author reads it)")
    .fill("Please leave out names.");
  await item.getByRole("button", { name: "Reject" }).click();
  await expect(item).toHaveCount(0);
  await page.reload();
  await expect(page.getByText("Reason: Please leave out names.")).toBeVisible();

  // Editing sends it back to the queue.
  const stale = (
    await must(author.db.from("employer_reviews").select("updated_at"))
  )[0].updated_at;
  await page.getByRole("link", { name: "Edit", exact: true }).click();
  await expect(page.locator("#review-text")).toHaveValue(text);
  await page.locator("#review-text").fill(`${text} Would go again.`);
  await page.getByRole("button", { name: "Send for approval" }).click();
  await expect(page).toHaveURL(/\/employers$/);
  await expect(page.getByText("Waiting for approval", { exact: true })).toBeVisible();
  // A version the admin has not read cannot be approved.
  expect(
    (
      await moderator.db.rpc("moderate_employer_review", {
        ...approve,
        p_seen: stale,
      })
    ).error
  ).not.toBeNull();

  // The admin was told that something waits.
  expect(
    await must(
      moderator.db
        .from("member_notifications")
        .select("kind")
        .eq("kind", "review_pending")
    )
  ).toHaveLength(1);

  await admin.reload();
  await item
    .getByLabel("Reply on the employer's behalf (published with the review)")
    .fill("Thank you for the season.");
  await item.getByRole("button", { name: "Approve" }).click();
  await expect(item).toHaveCount(0);

  // Now everybody reads it, without learning who wrote it.
  await visitor.reload();
  await expect(
    visitor.getByRole("heading", { level: 1, name })
  ).toBeVisible();
  await expect(visitor.getByText("Traveller · Picker")).toBeVisible();
  await expect(visitor.getByText("Thank you for the season.")).toBeVisible();
  await expect(visitor.getByText("Quiet Author")).toHaveCount(0);
  await visitor.goto("/employers");
  await visitor.getByLabel("Name or town").fill(name);
  await expect(visitor.getByRole("heading", { name })).toBeVisible();

  const stranger = createClient(
    process.env.VITE_SUPABASE_URL ?? "",
    process.env.VITE_SUPABASE_ANON_KEY ?? "",
    { auth: { persistSession: false } }
  );
  const [shown] = await must(
    stranger
      .from("public_employer_reviews")
      .select("*")
      .eq("employer_slug", employer.slug)
  );
  expect(shown.author_name).toBeNull();
  expect(JSON.stringify(shown)).not.toContain(author.id);
  for (const table of ["employer_reviews", "employers"]) {
    expect((await stranger.from(table).select("*")).error?.code).toBe("42501");
  }
  expect((await other.db.from("employers").select("created_by")).error).not.toBe(
    null
  );
  // The link for a job ad: the same name, written a little differently.
  const found = await stranger.rpc("employer_for_job", {
    p_company: `  ${name.toUpperCase()}.`,
    p_country: "NZ",
  });
  expect(found.data).toEqual([
    { slug: employer.slug, rating: 4, review_count: 1 },
  ]);

  await page.reload();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Delete", exact: true })
    .click();
  await expect(page.getByText("Published", { exact: true })).toHaveCount(0);
  expect((await author.db.from("employers").select("id")).data).toEqual([]);

  expectClean(page, visitor, admin);
});
