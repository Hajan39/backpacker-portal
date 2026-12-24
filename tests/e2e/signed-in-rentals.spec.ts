import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { problems } from "./accessibility";
import {
  expectClean,
  type Member,
  must,
  newMember,
  signIn,
} from "./signed-in-helpers";

/*
 * Lending between members, against the real rules of the database. What a page
 * hides is not a protection, so most of this talks to the API directly.
 */

const TERMS = { p_price_per_day: 10.1, p_deposit: 50, p_currency: "EUR" };
const ROUNDS = 5;
const JPEG = Buffer.from(
  "/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=",
  "base64"
);

const day = (offset: number) =>
  new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);

const anonymous = () =>
  createClient(
    process.env.VITE_SUPABASE_URL ?? "",
    process.env.VITE_SUPABASE_ANON_KEY ?? "",
    { auth: { persistSession: false } }
  );

/** The site creates the profile at the first sign-in; not everybody signs in. */
async function member(name: string): Promise<Member> {
  const created = await newMember(name);
  await must(
    created.db
      .from("users")
      .insert({ id: created.id, email: created.email, name })
      .select("id")
  );
  return created;
}

async function item(
  owner: Member,
  { status = "owned", category = "camping_gear", title = "Tent" } = {}
): Promise<string> {
  const { id } = await must(
    owner.db
      .from("listings")
      .insert({
        owner_id: owner.id,
        title,
        description: "Used for one summer.",
        category,
        condition: "good",
        photos: [],
        status,
      })
      .select("id")
      .single()
  );
  return id;
}

const offer = (owner: Member, listing: string, values: object = {}) =>
  owner.db.rpc("set_rental_offer", {
    p_listing: listing,
    p_active: true,
    ...TERMS,
    p_min_days: 1,
    p_max_days: 30,
    ...values,
  });

const ask = (
  borrower: Member,
  listing: string,
  from: number,
  to: number,
  values: object = {}
) =>
  borrower.db.rpc("request_rental", {
    p_listing: listing,
    p_first_day: day(from),
    p_last_day: day(to),
    ...TERMS,
    ...values,
  });

const answer = (
  who: Member,
  rental: string,
  from: number,
  to: number,
  accept = true,
  terms: object = TERMS
) =>
  who.db.rpc("answer_rental", {
    p_rental: rental,
    p_accept: accept,
    p_first_day: day(from),
    p_last_day: day(to),
    ...terms,
  });

const advance = (who: Member, rental: string, to: string) =>
  who.db.rpc("advance_rental", { p_rental: rental, p_to: to });

const statusOf = async (who: Member, rental: string) =>
  (
    await must(
      who.db.from("rentals").select("status").eq("id", rental).single()
    )
  ).status;

async function lent(owner: Member, listing = item(owner)): Promise<string> {
  const id = await listing;
  expect((await offer(owner, id)).error).toBeNull();
  return id;
}

const refused = async (
  call: PromiseLike<{ error: { message: string } | null }>,
  message: string
) => expect((await call).error?.message).toContain(message);

test("lends a tent from the offer to the return", async ({ browser }) => {
  test.setTimeout(120_000);
  const name = randomUUID().slice(0, 8);
  const [owner, borrower] = await Promise.all([
    newMember(`Olga ${name}`),
    newMember(`Bruno ${name}`),
  ]);
  const [ownerPage, borrowerPage] = await Promise.all([
    signIn(browser, owner),
    signIn(browser, borrower),
  ]);
  const title = `Tent ${name}`;
  const listing = await item(owner, { title });

  // My things are private until I offer them.
  await ownerPage.goto(`/me/listings/${listing}`);
  const settings = ownerPage.getByTestId("rental-settings");
  await settings.getByLabel("Offer it for rent").check();
  await settings.locator('input[name="price"]').fill("10.10");
  await settings.locator('select[name="currency"]').selectOption("EUR");
  await settings.locator('input[name="deposit"]').fill("50");
  await settings.getByRole("button", { name: "Save lending" }).click();
  await expect(ownerPage.getByText("Lending was saved.")).toBeVisible();

  // Two days for myself.
  await settings.locator('input[name="first"]').fill(day(5));
  await settings.locator('input[name="last"]').fill(day(6));
  await settings.getByRole("button", { name: "Block days" }).click();
  await expect(
    settings.getByRole("button", { name: /^Free .* again$/ })
  ).toHaveCount(1);
  expect(await problems(ownerPage)).toEqual([]);

  await borrowerPage.goto("/marketplace/rentals");
  await borrowerPage.getByRole("link", { name: title }).first().click();
  const panel = borrowerPage.getByTestId("rental-offer");
  await expect(panel).toContainText("€10.10 per day");
  await panel.locator('input[name="first"]').fill(day(0));
  await panel.locator('input[name="last"]').fill(day(5));
  await expect(panel.getByRole("alert")).toContainText("already taken");
  await panel.locator('input[name="last"]').fill(day(2));
  await expect(panel.getByTestId("rental-total")).toContainText("€30.30");
  expect(await problems(borrowerPage)).toEqual([]);
  await panel.getByRole("button", { name: "Ask to borrow" }).click();
  await expect(borrowerPage).toHaveURL(/\/me\/rentals\/[0-9a-f-]{36}$/);
  const status = borrowerPage.getByTestId("rental-status");
  await expect(status).toHaveText("Waiting for an answer");

  await ownerPage.goto("/me/listings?tab=rentals");
  await ownerPage
    .getByTestId("rentals-todo")
    .getByRole("link", { name: title })
    .click();
  await ownerPage.getByLabel("Handover and return").fill("Bus stop, 10:00");
  await ownerPage.getByRole("button", { name: "Approve" }).click();
  await expect(ownerPage.getByTestId("rental-status")).toHaveText("Approved");

  await borrowerPage.reload();
  await expect(status).toHaveText("Approved");
  await expect(borrowerPage.getByTestId("rental-handover")).toContainText(
    "Bus stop, 10:00"
  );
  await borrowerPage
    .getByTestId("rental-photos")
    .locator('input[type="file"]')
    .first()
    .setInputFiles("public/favicon-white.png");
  await expect(
    borrowerPage.getByTestId("rental-photos").locator("img")
  ).toHaveCount(1);
  expect(await problems(borrowerPage)).toEqual([]);

  const confirm = async (page: typeof ownerPage, label: string) => {
    await page.getByRole("button", { name: label }).click();
    await page.getByRole("dialog").getByRole("button", { name: label }).click();
  };
  await confirm(ownerPage, "I have handed it over");
  await expect(ownerPage.getByTestId("rental-status")).toHaveText("Lent out");
  await expect(
    ownerPage.getByTestId("rental-photos").locator("img")
  ).toHaveCount(1);
  await borrowerPage.reload();
  await confirm(borrowerPage, "I have returned it");
  await expect(status).toContainText("Returned");
  await ownerPage.reload();
  await confirm(ownerPage, "I have it back");
  await expect(ownerPage.getByTestId("rental-status")).toHaveText("Finished");
  await ownerPage.goto("/me/listings?tab=rentals");
  await expect(
    ownerPage.getByTestId("rentals-history").getByRole("link", { name: title })
  ).toBeVisible();

  const news = await must(
    borrower.db.from("member_notifications").select("kind, link")
  );
  expect(news.map(({ kind }) => kind)).toContain("rental_completed");
  expectClean(ownerPage, borrowerPage);
});

test("who is not signed in sees the offer and nothing else", async () => {
  const [owner, borrower] = await Promise.all([
    member("Owner"),
    member("Borrower"),
  ]);
  const [listing, hidden] = await Promise.all([lent(owner), item(owner)]);
  const rental = (await ask(borrower, listing, 3, 4, { p_message: "secret" }))
    .data as string;
  await answer(owner, rental, 3, 4);
  const nobody = anonymous();

  const seen = await must(
    nobody.from("listings").select("id").in("id", [listing, hidden])
  );
  expect(seen).toEqual([{ id: listing }]);
  // The days, without a word about whose they are.
  expect(
    await must(nobody.rpc("rental_busy_days", { p_listing: listing }))
  ).toEqual([{ first_day: day(3), last_day: day(4) }]);
  expect(
    (await nobody.rpc("rental_busy_days", { p_listing: hidden })).data
  ).toEqual([]);
  for (const table of ["rentals", "rental_periods", "rental_events"]) {
    expect((await nobody.from(table).select("*")).error?.code, table).toBe(
      "42501"
    );
  }
  const calls: [string, object][] = [
    ["request_rental", { p_listing: listing, p_first_day: day(9), p_last_day: day(9), ...TERMS }],
    ["answer_rental", { p_rental: rental, p_accept: true, p_first_day: day(3), p_last_day: day(4), ...TERMS }],
    ["cancel_rental", { p_rental: rental }],
    ["advance_rental", { p_rental: rental, p_to: "active" }],
    ["set_rental_handover", { p_rental: rental, p_note: "x" }],
    ["run_rental_schedule", {}],
  ];
  for (const [name, args] of calls) {
    expect((await nobody.rpc(name, args)).error?.code, name).toBe("42501");
  }
});

test("nobody acts for somebody else", async () => {
  const [owner, borrower, stranger] = await Promise.all([
    member("Owner"),
    member("Borrower"),
    member("Stranger"),
  ]);
  const listing = await lent(owner);
  const rental = (await ask(borrower, listing, 3, 4)).data as string;

  // Not mine to read.
  for (const table of ["rentals", "rental_events", "rental_periods"]) {
    expect((await stranger.db.from(table).select("*")).data, table).toEqual([]);
  }
  // Not mine to decide.
  await refused(offer(stranger, listing), "rental_not_found");
  await refused(answer(stranger, rental, 3, 4), "rental_not_found");
  await refused(answer(borrower, rental, 3, 4), "rental_not_found");
  await refused(
    stranger.db.rpc("cancel_rental", { p_rental: rental }),
    "rental_not_found"
  );
  await refused(advance(stranger, rental, "active"), "rental_not_found");
  await refused(
    stranger.db.rpc("set_rental_handover", { p_rental: rental, p_note: "x" }),
    "rental_not_found"
  );
  await refused(ask(owner, listing, 9, 9), "rental_own");
  await refused(ask(borrower, randomUUID(), 9, 9), "rental_closed");

  // Not around the functions either, with whatever identity in the request.
  const forged = {
    listing_id: listing,
    owner_id: owner.id,
    borrower_id: stranger.id,
    title: "x",
    first_day: day(20),
    last_day: day(20),
    price_per_day: 0,
    deposit: 0,
    currency: "EUR",
    status: "approved",
  };
  const writes = [
    stranger.db.from("rentals").insert(forged),
    borrower.db.from("rentals").update({ status: "approved" }).eq("id", rental),
    borrower.db.from("rentals").delete().eq("id", rental),
    owner.db.from("listing_rentals").update({ price_per_day: -1 }).eq("listing_id", listing),
    owner.db.from("rental_events").delete().eq("rental_id", rental),
    owner.db.from("rental_events").update({ action: "x" }).eq("rental_id", rental),
    owner.db.from("rental_periods").insert({
      listing_id: listing,
      first_day: day(8),
      last_day: day(8),
      rental_id: rental,
    }),
    stranger.db
      .from("rental_periods")
      .insert({ listing_id: listing, first_day: day(8), last_day: day(8) }),
  ];
  for (const { error } of await Promise.all(writes)) {
    expect(error?.code).toBe("42501");
  }
  // The thing keeps its owner, and a stranger cannot touch it.
  await refused(
    owner.db.from("listings").update({ owner_id: stranger.id }).eq("id", listing),
    "Ownership changes only"
  );
  await stranger.db.from("listings").update({ title: "Mine" }).eq("id", listing);
  expect(
    await must(
      owner.db.from("listings").select("title, owner_id").eq("id", listing).single()
    )
  ).toEqual({ title: "Tent", owner_id: owner.id });
  expect(await statusOf(borrower, rental)).toBe("pending");
});

test("takes only days, terms and texts that make sense", async () => {
  const [owner, borrower] = await Promise.all([
    member("Owner"),
    member("Borrower"),
  ]);
  const listing = await lent(owner);
  await refused(offer(owner, listing, { p_price_per_day: -1 }), "check");
  await refused(offer(owner, listing, { p_deposit: -1 }), "check");
  await refused(offer(owner, listing, { p_currency: "eur'--" }), "check");
  await refused(offer(owner, listing, { p_price_per_day: 1.001 }), "rental_offer");
  await refused(offer(owner, listing, { p_min_days: 9, p_max_days: 2 }), "rental_offer");
  await refused(
    offer(owner, await item(owner, { category: "vehicle" })),
    "rental_vehicle"
  );

  await refused(ask(borrower, listing, -3, 1), "rental_dates");
  await refused(ask(borrower, listing, 6, 5), "rental_dates");
  await refused(ask(borrower, listing, 3, 60), "rental_length");
  await refused(ask(borrower, listing, 3, 4, { p_price_per_day: 0.01 }), "rental_terms");
  await refused(ask(borrower, listing, 3, 4, { p_message: "x".repeat(501) }), "check");
  expect((await ask(borrower, listing, 3, 4, { p_first_day: "' or 1=1" })).error).not.toBeNull();

  // Text is text, for the database and for the page.
  const message = `'); drop table rentals; -- <img src=x onerror=alert(1)>`;
  const rental = (await ask(borrower, listing, 3, 5, { p_message: message }))
    .data as string;
  const saved = await must(
    owner.db.from("rentals").select("message, total_price").eq("id", rental).single()
  );
  expect(saved).toEqual({ message, total_price: 30.3 });

  // The same request again is the same request.
  const again = await Promise.all(
    [1, 2, 3].map(() => ask(borrower, listing, 3, 5))
  );
  expect(again.map(({ data }) => data)).toEqual([rental, rental, rental]);
  await refused(ask(borrower, listing, 8, 9), "rental_waiting");
  // Approving needs the price that was asked for, not another one.
  await refused(
    answer(owner, rental, 3, 5, true, { ...TERMS, p_deposit: 500 }),
    "rental_terms"
  );

  // A new price is for new requests.
  expect((await offer(owner, listing, { p_price_per_day: 99 })).error).toBeNull();
  await answer(owner, rental, 3, 5);
  expect(
    await must(
      borrower.db.from("rentals").select("status, price_per_day").eq("id", rental).single()
    )
  ).toEqual({ status: "approved", price_per_day: 10.1 });
});

test("goes only from one step to the next", async () => {
  const [owner, borrower] = await Promise.all([
    member("Owner"),
    member("Borrower"),
  ]);
  const listing = await lent(owner);
  const rental = (await ask(borrower, listing, 0, 2)).data as string;
  await refused(advance(owner, rental, "active"), "rental_state");
  // The borrower changed the days: the owner has not seen them.
  expect(
    (
      await borrower.db.rpc("change_rental_days", {
        p_rental: rental,
        p_first_day: day(0),
        p_last_day: day(1),
        ...TERMS,
      })
    ).error
  ).toBeNull();
  await refused(answer(owner, rental, 0, 2), "rental_terms");
  expect((await answer(owner, rental, 0, 1)).error).toBeNull();
  await refused(answer(owner, rental, 0, 1), "rental_answered");
  await refused(advance(borrower, rental, "active"), "rental_state");
  await refused(advance(owner, rental, "completed"), "rental_state");
  expect((await advance(owner, rental, "active")).error).toBeNull();
  await refused(borrower.db.rpc("cancel_rental", { p_rental: rental }), "rental_answered");
  await refused(advance(owner, rental, "returned"), "rental_state");
  // Nobody disappears with a thing that is not theirs.
  await refused(borrower.db.rpc("delete_my_account"), "rental_open");
  expect((await advance(borrower, rental, "returned")).error).toBeNull();
  await refused(advance(borrower, rental, "completed"), "rental_state");
  expect((await advance(owner, rental, "completed")).error).toBeNull();
  await refused(advance(owner, rental, "active"), "rental_state");

  const events = await must(
    borrower.db.from("rental_events").select("action, actor_id").eq("rental_id", rental).order("id")
  );
  expect(events).toEqual([
    { action: "requested", actor_id: borrower.id },
    { action: "days_changed", actor_id: borrower.id },
    { action: "approved", actor_id: owner.id },
    { action: "active", actor_id: owner.id },
    { action: "returned", actor_id: borrower.id },
    { action: "completed", actor_id: owner.id },
  ]);
  // The owner may leave; the borrower keeps the history without the person.
  expect((await owner.db.rpc("delete_my_account")).error).toBeNull();
  expect(
    await must(
      borrower.db.from("rentals").select("status, owner_id, listing_id").eq("id", rental).single()
    )
  ).toEqual({ status: "completed", owner_id: null, listing_id: null });
});

test("never lends the same day twice, whatever happens at once", async () => {
  test.setTimeout(120_000);
  const owner = await member("Owner");
  for (let round = 0; round < ROUNDS; round++) {
    // New people: nobody may ask one owner more than five times a day.
    const [first, second, listing] = await Promise.all([
      member("First"),
      member("Second"),
      lent(owner),
    ]);
    const [a, b] = await Promise.all([
      ask(first, listing, 3, 6),
      ask(second, listing, 6, 8),
    ]);
    const answers = await Promise.all([
      answer(owner, a.data, 3, 6),
      answer(owner, b.data, 6, 8),
    ]);
    expect(answers.filter(({ error }) => !error)).toHaveLength(1);
    const states = [
      await statusOf(first, a.data),
      await statusOf(second, b.data),
    ].sort();
    expect(states).toEqual(["approved", "rejected"]);
    expect(
      await must(
        owner.db.from("rental_periods").select("id").eq("listing_id", listing)
      )
    ).toHaveLength(1);

    // Cancelling frees the days, and whoever was declined can ask again.
    const [winner, id, loser] =
      (await statusOf(first, a.data)) === "approved"
        ? [first, a.data, second]
        : [second, b.data, first];
    await refused(ask(loser, listing, 6, 6), "rental_taken");
    expect(
      (await winner.db.rpc("cancel_rental", { p_rental: id })).error
    ).toBeNull();
    expect((await ask(loser, listing, 6, 6)).error).toBeNull();
  }
});

test("cancelling and approving at once leaves one truth", async () => {
  const owner = await member("Owner");
  for (let round = 0; round < ROUNDS; round++) {
    const borrower = await member("Borrower");
    const listing = await lent(owner);
    const rental = (await ask(borrower, listing, 3, 6)).data as string;
    await Promise.all([
      answer(owner, rental, 3, 6),
      borrower.db.rpc("cancel_rental", { p_rental: rental }),
    ]);
    // Either order ends cancelled, except when the cancellation came too early
    // to be allowed; in no case do free days stay taken.
    const status = await statusOf(borrower, rental);
    const taken = await must(
      owner.db.from("rental_periods").select("id").eq("listing_id", listing)
    );
    expect([
      ["cancelled", 0],
      ["approved", 1],
    ]).toContainEqual([status, taken.length]);
  }
});

test("selling and lending do not cross", async () => {
  const [owner, borrower, buyer] = await Promise.all([
    member("Owner"),
    member("Borrower"),
    member("Buyer"),
  ]);
  const listing = await lent(owner, item(owner, { status: "for_sale" }));
  const rental = (await ask(borrower, listing, 3, 4)).data as string;
  const { id: bid } = await must(
    buyer.db
      .from("listing_offers")
      .insert({
        listing_id: listing,
        buyer_id: buyer.id,
        offered_price: 100,
        currency: "EUR",
      })
      .select("id")
      .single()
  );
  const sell = () =>
    owner.db.rpc("accept_offer", {
      p_offer_id: bid,
      p_price: 100,
      p_currency: "EUR",
    });

  // Promised: neither sold nor deleted.
  await answer(owner, rental, 3, 4);
  await refused(sell(), "rental_open");
  await refused(
    owner.db.from("listings").update({ status: "deleted" }).eq("id", listing),
    "rental_open"
  );
  await owner.db.rpc("cancel_rental", { p_rental: rental });

  // Only asked: the sale goes on and the request is answered.
  const waiting = (await ask(borrower, listing, 5, 6)).data as string;
  const transfer = (await sell()).data as string;
  await refused(answer(owner, waiting, 5, 6), "rental_closed");
  await refused(offer(owner, listing), "rental_closed");
  await owner.db.from("listing_transfers").update({ seller_confirmed: true }).eq("id", transfer);
  await buyer.db.from("listing_transfers").update({ buyer_confirmed: true }).eq("id", transfer);
  expect(await statusOf(borrower, waiting)).toBe("rejected");
  expect(
    await must(
      buyer.db.from("listings").select("owner_id, status").eq("id", listing).single()
    )
  ).toEqual({ owner_id: buyer.id, status: "owned" });
  // The new owner decides anew whether to lend it.
  expect(
    (await buyer.db.from("listing_rentals").select("*").eq("listing_id", listing)).data
  ).toEqual([]);
  await refused(ask(borrower, listing, 5, 6), "rental_closed");
});

test("switching off declines who waits and keeps what is agreed", async () => {
  const [owner, first, second] = await Promise.all([
    member("Owner"),
    member("First"),
    member("Second"),
  ]);
  const listing = await lent(owner);
  const agreed = (await ask(first, listing, 3, 4)).data as string;
  const waiting = (await ask(second, listing, 6, 7)).data as string;
  await answer(owner, agreed, 3, 4);
  expect((await offer(owner, listing, { p_active: false })).error).toBeNull();
  expect(await statusOf(first, agreed)).toBe("approved");
  expect(await statusOf(second, waiting)).toBe("rejected");
  await refused(ask(second, listing, 6, 7), "rental_closed");
  expect((await anonymous().from("listings").select("id").eq("id", listing)).data).toEqual([]);
});

test("photos of the handover are for the two people only", async () => {
  const [owner, borrower, stranger] = await Promise.all([
    member("Owner"),
    member("Borrower"),
    member("Stranger"),
  ]);
  const listing = await lent(owner);
  const rental = (await ask(borrower, listing, 0, 1)).data as string;
  const files = (who: { storage: Member["db"]["storage"] }) =>
    who.storage.from("rental-photos");
  const path = (stage: string, who: Member, end = "jpg") =>
    `${rental}/${stage}-${who.id}-${randomUUID()}.${end}`;
  const jpeg = { contentType: "image/jpeg" };

  // Nothing before the approval.
  expect((await files(borrower.db).upload(path("handover", borrower), JPEG, jpeg)).error).not.toBeNull();
  await answer(owner, rental, 0, 1);
  const photo = path("handover", borrower);
  expect((await files(borrower.db).upload(photo, JPEG, jpeg)).error).toBeNull();

  const uploads = [
    files(stranger.db).upload(path("handover", stranger), JPEG, jpeg),
    files(borrower.db).upload(path("handover", owner), JPEG, jpeg),
    files(borrower.db).upload(path("return", borrower), JPEG, jpeg),
    files(borrower.db).upload(path("handover", borrower, "html"), JPEG, jpeg),
    files(borrower.db).upload(path("handover", borrower), "<script>", { contentType: "text/html" }),
    files(borrower.db).upload(path("handover", borrower), Buffer.alloc(6_000_000), jpeg),
    files(owner.db).upload(photo, JPEG, { ...jpeg, upsert: true }),
    files(borrower.db).upload(photo, JPEG, { ...jpeg, upsert: true }),
    files(anonymous()).upload(path("handover", borrower), JPEG, jpeg),
  ];
  for (const [index, { error }] of (await Promise.all(uploads)).entries()) {
    expect(error, `upload ${index}`).not.toBeNull();
  }

  // One side cannot use up the space of the other.
  const many = await Promise.all(
    Array.from({ length: 14 }, () =>
      files(borrower.db).upload(path("handover", borrower), JPEG, jpeg)
    )
  );
  expect(many.some(({ error }) => error)).toBe(true);
  expect(
    (await files(owner.db).upload(path("handover", owner), JPEG, jpeg)).error
  ).toBeNull();

  expect((await files(owner.db).download(photo)).error).toBeNull();
  for (const who of [stranger.db, anonymous()]) {
    expect((await files(who).download(photo)).error).not.toBeNull();
    expect((await files(who).createSignedUrl(photo, 60)).error).not.toBeNull();
    expect((await files(who).list(rental)).data).toEqual([]);
  }
  // There is no public address, only a signed one.
  const open = files(owner.db).getPublicUrl(photo).data.publicUrl;
  expect((await fetch(open)).ok).toBe(false);
  const signed = await must(files(owner.db).createSignedUrl(photo, 60));
  expect((await fetch(signed.signedUrl)).ok).toBe(true);
  expect((await fetch(signed.signedUrl.replace(/token=.*/, "token=x"))).ok).toBe(false);

  // Evidence stays while the thing is out; others never delete it.
  await advance(owner, rental, "active");
  for (const who of [borrower, owner, stranger]) {
    expect((await files(who.db).remove([photo])).data ?? []).toEqual([]);
  }
  await advance(owner, rental, "completed");
  expect((await files(owner.db).remove([photo])).data ?? []).toEqual([]);
  expect((await files(borrower.db).remove([photo])).data).toHaveLength(1);
});
