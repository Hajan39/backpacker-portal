import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import {
  expectClean,
  must,
  newMember,
  signIn,
} from "./signed-in-helpers";

const day = (offset: number) =>
  new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);

async function addStay(
  page: Page,
  town: string,
  from: string,
  to: string,
  note: string
) {
  await page.goto("/nearby");
  await page.getByRole("button", { name: "Add a stay" }).click();
  await page.locator('main input[name="town"]').fill(town);
  await page.locator('main select[name="country"]').selectOption("NZ");
  await page.locator('main input[name="from"]').fill(from);
  await page.locator('main input[name="to"]').fill(to);
  await page.locator('main textarea[name="note"]').fill(note);
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.locator('main input[name="town"]')).toHaveCount(0);
}

test("says where to be and finds who else is there", async ({ browser }) => {
  const id = randomUUID().slice(0, 8);
  const [first, second, stranger] = await Promise.all([
    newMember(`Nina ${id}`),
    newMember(`Omar ${id}`),
    newMember(`Stranger ${id}`),
  ]);
  const [firstPage, secondPage] = await Promise.all([
    signIn(browser, first),
    signIn(browser, second),
  ]);
  // A town of this run only, written differently by the two.
  const town = `Taupō ${id}`;

  await addStay(firstPage, town, day(5), day(40), "Looking for hiking company");
  await expect(
    firstPage.getByText("Nobody else has shared a stay here")
  ).toBeVisible();

  await addStay(secondPage, `  taupo ${id} `, day(30), day(60), "");
  await expect(
    secondPage.getByRole("link", { name: `Nina ${id}` })
  ).toBeVisible();
  await expect(
    secondPage.getByText("Looking for hiking company")
  ).toBeVisible();
  await expect(
    secondPage.getByRole("button", { name: "Report a problem" })
  ).toBeVisible();

  // Nobody lists the stays of others, and without a stay there is nobody.
  expect((await stranger.db.from("member_stays").select("*")).data).toEqual([]);
  const ask = {
    p_town: town,
    p_country: "NZ",
    p_from: day(0),
    p_to: day(90),
  };
  expect((await stranger.db.rpc("people_nearby", ask)).data).toEqual([]);
  expect(
    (
      await stranger.db.from("member_stays").insert({
        member_id: first.id,
        town,
        country_code: "NZ",
        from_date: day(1),
        to_date: day(2),
      })
    ).error?.code
  ).toBe("42501");
  expect(
    (
      await stranger.db
        .from("member_stays")
        .delete()
        .eq("member_id", first.id)
        .select("id")
    ).data
  ).toEqual([]);

  // Who hides from the others does not see them either.
  const visible = (value: boolean) =>
    must(
      second.db
        .from("users")
        .update({ is_visible_in_community: value })
        .eq("id", second.id)
        .select("id")
    );
  expect((await second.db.rpc("people_nearby", ask)).data).toHaveLength(1);
  await visible(false);
  expect((await second.db.rpc("people_nearby", ask)).data).toEqual([]);
  await visible(true);

  // Blocking hides both from each other.
  await must(
    first.db
      .from("member_blocks")
      .insert({ blocker_id: first.id, blocked_id: second.id })
      .select("blocked_id")
  );
  expect((await second.db.rpc("people_nearby", ask)).data).toEqual([]);
  await must(
    first.db
      .from("member_blocks")
      .delete()
      .eq("blocked_id", second.id)
      .select("blocked_id")
  );

  await secondPage.getByRole("button", { name: "Send Message" }).click();
  await expect(secondPage).toHaveURL(/\/me\/messages/);

  await firstPage.goto("/nearby");
  await firstPage.getByRole("button", { name: "Delete", exact: true }).click();
  await firstPage
    .getByRole("dialog")
    .getByRole("button", { name: "Delete", exact: true })
    .click();
  await expect(firstPage.getByText("No stays yet")).toBeVisible();
  expect((await second.db.rpc("people_nearby", ask)).data).toEqual([]);
  expectClean(firstPage, secondPage);
});
