import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import {
  expectClean,
  type Member,
  must,
  newMember,
  signIn,
} from "./signed-in-helpers";

/** What the app does, in the same order: listing, price, place. */
async function sell(seller: Member, title: string, price: number) {
  const [listing] = await must(
    seller.db
      .from("listings")
      .insert({
        owner_id: seller.id,
        title,
        description: "Runs well.",
        category: "vehicle",
        status: "for_sale",
      })
      .select("id")
  );
  await must(
    seller.db
      .from("listing_sales")
      .insert({ listing_id: listing.id, price, currency: "CZK" })
      .select("id")
  );
  await must(
    seller.db
      .from("listing_locations")
      .insert({
        listing_id: listing.id,
        city: "Auckland",
        country: "New Zealand",
        is_primary: true,
      })
      .select("id")
  );
  return listing.id as string;
}

const told = (member: Member) =>
  must(
    member.db
      .from("member_notifications")
      .select("link")
      .eq("kind", "listing_match")
  );

test("watches the marketplace and hears about a matching listing", async ({
  browser,
}) => {
  const [seller, watcher] = await Promise.all([
    newMember("Seller"),
    newMember("Watcher"),
  ]);
  // The seller needs a profile row; signing in creates it.
  await signIn(browser, seller);
  const page = await signIn(browser, watcher);
  const word = `van${randomUUID().slice(0, 8)}`;

  await page.goto("/me/watches");
  await expect(page.getByText("No alerts yet")).toBeVisible();
  await page.getByLabel("Search words").fill(word);
  await page.getByLabel("Highest price").fill("5000");
  await page.getByLabel("City or country").fill("auckland");
  await page.getByRole("button", { name: "Create alert" }).click();
  await expect(page.getByText("Nothing has matched yet")).toBeVisible();

  // The seller has an alert of their own and is not told about their listing.
  await must(
    seller.db
      .from("listing_watches")
      .insert({ owner_id: seller.id, search: word })
      .select("id")
  );

  const id = await sell(seller, `Old ${word}`, 6000);
  expect(await told(watcher)).toEqual([]);
  // A price that drops into range counts, and only once.
  for (const price of [4800, 4500]) {
    await must(
      seller.db
        .from("listing_sales")
        .update({ price })
        .eq("listing_id", id)
        .select("id")
    );
  }
  expect(await told(watcher)).toEqual([
    { link: `/marketplace/listings/${id}` },
  ]);
  expect(await told(seller)).toEqual([]);
  await page.reload();
  await expect(page.getByText(/^Last match/)).toBeVisible();

  // Listing and deleting again and again does not write to people for ever.
  for (const name of ["One", "Two", "Three"]) {
    const again = await sell(seller, `${name} ${word}`, 100);
    expect(await told(watcher)).toHaveLength(name === "One" ? 2 : 1);
    await must(
      seller.db.from("listings").delete().eq("id", again).select("id")
    );
    expect(await told(watcher)).toHaveLength(1);
  }

  // Nobody else reads or removes the alert, or writes one in another name.
  const stranger = await newMember("Stranger");
  expect((await stranger.db.from("listing_watches").select("id")).data).toEqual(
    []
  );
  await stranger.db
    .from("listing_watches")
    .delete()
    .eq("owner_id", watcher.id);
  expect(
    (
      await stranger.db
        .from("listing_watches")
        .insert({ owner_id: watcher.id, search: "x" })
    ).error?.code
  ).toBe("42501");
  expect(
    (await stranger.db.from("listing_watch_hits").select("watch_id")).error?.code
  ).toBe("42501");
  expect(
    (await watcher.db.from("listing_watches").select("id")).data
  ).toHaveLength(1);

  await page.getByRole("button", { name: /^Delete alert/ }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Delete", exact: true })
    .click();
  await expect(page.getByText("No alerts yet")).toBeVisible();

  // The same from the marketplace, and a blocked seller stays silent.
  await page.goto("/marketplace/listings");
  await page.getByPlaceholder("Search listings...").fill(word);
  await page.getByRole("button", { name: "Tell me about new ones" }).click();
  await expect(
    page.getByText("Done. You will be told about new ones.")
  ).toBeVisible();
  await must(
    watcher.db
      .from("member_blocks")
      .insert({ blocker_id: watcher.id, blocked_id: seller.id })
      .select()
  );
  await sell(seller, `Second ${word}`, 100);
  expect(await told(watcher)).toHaveLength(1);

  expectClean(page);
});
