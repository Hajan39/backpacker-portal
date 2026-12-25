import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { problems } from "./accessibility";
import {
  member,
  service,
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
  await expect(page.getByText("No saved searches yet")).toBeVisible();
  await page.getByLabel("Name (optional)").fill("My van");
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
  await expect(page.getByText("No saved searches yet")).toBeVisible();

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

const day = (offset: number) =>
  new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);

const alerts = (who: Member) =>
  must(
    who.db
      .from("member_notifications")
      .select("kind, link, params")
      .in("kind", ["rental_match", "job_match", "ride_match"])
      .is("read_at", null)
  );

test("a saved ride can be changed, paused and switched on again", async ({
  browser,
}) => {
  const [driver, watcher] = await Promise.all([
    member("Driver"),
    newMember("Rider"),
  ]);
  const page = await signIn(browser, watcher);
  const town = `Town${randomUUID().slice(0, 6)}`;
  const drive = async (to_town: string, offset: number) =>
    (
      await must(
        driver.db
          .from("rides")
          .insert({
            driver_id: driver.id,
            from_town: town,
            to_town,
            country_code: "NZ",
            departure_date: day(offset),
            departure_time: "10:00",
            seats: 2,
          })
          .select("id")
          .single()
      )
    ).id as string;

  await page.goto("/me/watches");
  await page.getByLabel("What are you looking for?").selectOption("ride");
  await page.getByLabel("From", { exact: true }).fill(town.toUpperCase());
  await page.getByLabel("Not after").fill(day(5));
  await page.getByRole("button", { name: "Create alert" }).click();
  const watch = page.getByTestId("watch");
  await expect(watch).toContainText("A ride");

  await drive("Late", 20);
  expect(await alerts(watcher)).toEqual([]);
  const ride = await drive("Soon", 3);
  expect(await alerts(watcher)).toEqual([
    {
      kind: "ride_match",
      link: `/rides/${ride}`,
      params: { title: `${town} → Soon` },
    },
  ]);
  // A cancelled ride is no news.
  await driver.db
    .from("rides")
    .update({ cancelled_at: new Date().toISOString() })
    .eq("id", ride)
    .throwOnError();
  expect(await alerts(watcher)).toEqual([]);

  await page.getByRole("button", { name: /^Pause/ }).click();
  await expect(watch).toContainText("Paused");
  await drive("Unseen", 3);
  expect(await alerts(watcher)).toEqual([]);
  await page.getByRole("button", { name: /^Switch on again/ }).click();
  await expect(watch).not.toContainText("Paused");

  await page.getByRole("button", { name: /^Change/ }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("To", { exact: true }).fill("wellington");
  await dialog.getByLabel("Name (optional)").fill("Going south");
  expect(await problems(page)).toEqual([]);
  await dialog.getByRole("button", { name: "Save" }).click();
  await expect(watch).toContainText("Going south");
  await drive("Napier", 4);
  expect(await alerts(watcher)).toEqual([]);
  await drive("Wellington", 4);
  expect(await alerts(watcher)).toHaveLength(1);

  // Nobody else changes it, and the server keeps its own times.
  const change = (who: Member, values: object) =>
    who.db
      .from("listing_watches")
      .update(values as never)
      .eq("owner_id", watcher.id)
      .select("id");
  expect((await change(driver, { name: "Mine" })).data).toEqual([]);
  expect((await change(watcher, { armed_at: day(-9) })).error?.code).toBe(
    "42501"
  );
  expect((await change(watcher, { owner_id: driver.id })).error?.code).toBe(
    "42501"
  );
  expectClean(page);
});

test("new jobs come once a day in one message", async ({ browser }) => {
  const [author, watcher] = await Promise.all([
    member("Farmer"),
    newMember("Worker"),
  ]);
  const page = await signIn(browser, watcher);
  const word = `picking${randomUUID().slice(0, 6)}`;
  const advertise = (title: string, values: object = {}) =>
    author.db
      .from("jobs")
      .insert({
        author_id: author.id,
        title: `${title} ${word}`,
        location: "Auckland, New Zealand",
        company: "Farm",
        salary: 0,
        description: "Outdoors.",
        category: "farm",
        duration: "seasonal",
        ...values,
      })
      .throwOnError();
  const run = async () => {
    const { error } = await service().rpc("report_jobs_to_watches");
    expect(error).toBeNull();
  };
  await advertise("Old");

  await page.goto(`/marketplace/jobs?q=${word}&country=NZ`);
  await page.getByRole("button", { name: "Tell me about new ones" }).click();
  await expect(
    page.getByText("Done. You will be told about new ones.")
  ).toBeVisible();
  await run();
  expect(await alerts(watcher)).toEqual([]);

  await advertise("Apple");
  await advertise("Kiwi");
  await advertise("Expired", { valid_until: day(-3) });
  await advertise("Elsewhere", { location: "Sydney, Australia" });
  // Twice at once, and a job is still counted once.
  await Promise.all([run(), run()]);
  await run();
  const [alert, ...more] = await alerts(watcher);
  expect(more).toEqual([]);
  expect(alert).toMatchObject({ kind: "job_match", params: { total: 2 } });
  await page.goto(alert.link);
  await expect(page.getByText(`Kiwi ${word}`).first()).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`country=NZ`));

  for (const who of [author, watcher]) {
    expect((await who.db.rpc("report_jobs_to_watches")).error?.code).toBe(
      "42501"
    );
    expect((await who.db.from("watch_hits").select("item_id")).error?.code).toBe(
      "42501"
    );
  }
  expectClean(page);
});

test("something new to borrow is told, and taken back when it ends", async () => {
  const [owner, watcher] = await Promise.all([member("Owner"), member("W")]);
  const word = `tent${randomUUID().slice(0, 8)}`;
  await watcher.db
    .from("listing_watches")
    .insert({
      owner_id: watcher.id,
      kind: "rental",
      search: word,
      max_price: 5,
      currency: "EUR",
    })
    .throwOnError();
  const { id } = await must(
    owner.db
      .from("listings")
      .insert({
        owner_id: owner.id,
        title: word,
        description: "Two people.",
        category: "camping_gear",
        status: "owned",
      })
      .select("id")
      .single()
  );
  const offer = (p_price_per_day: number, p_active = true) =>
    owner.db
      .rpc("set_rental_offer", {
        p_listing: id,
        p_active,
        p_price_per_day,
        p_deposit: 0,
        p_currency: "EUR",
        p_min_days: 1,
        p_max_days: 30,
      })
      .throwOnError();
  await offer(9);
  expect(await alerts(watcher)).toEqual([]);
  await offer(4);
  expect(await alerts(watcher)).toMatchObject([
    { kind: "rental_match", link: `/marketplace/listings/${id}` },
  ]);
  await offer(4, false);
  expect(await alerts(watcher)).toEqual([]);
});
