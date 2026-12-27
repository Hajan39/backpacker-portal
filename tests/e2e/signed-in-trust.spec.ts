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
  signIn,
} from "./signed-in-helpers";

/* Ratings, what the site says about a member, and reports about them. */

const day = (offset: number) =>
  new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);
const TERMS = { p_price_per_day: 1, p_deposit: 0, p_currency: "EUR" };

async function item(owner: Member, status: string, title = "Tent") {
  const { id } = await must(
    owner.db
      .from("listings")
      .insert({
        owner_id: owner.id,
        title,
        description: "Used for one summer.",
        category: "camping_gear",
        condition: "good",
        photos: [],
        status,
      })
      .select("id")
      .single()
  );
  return id as string;
}

/** Sold and accepted; both still have to confirm the handover. */
async function sale(seller: Member, buyer: Member) {
  const listing = await item(seller, "for_sale");
  const { id: offer } = await must(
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
  await seller.db
    .rpc("accept_offer", { p_offer_id: offer, p_price: 100, p_currency: "EUR" })
    .throwOnError();
  const { id } = await must(
    seller.db
      .from("listing_transfers")
      .select("id")
      .eq("listing_id", listing)
      .single()
  );
  const confirm = (who: Member, values: object) =>
    who.db.from("listing_transfers").update(values).eq("id", id).throwOnError();
  return {
    listing,
    finish: async () => {
      await confirm(seller, { seller_confirmed: true });
      await confirm(buyer, { buyer_confirmed: true });
    },
    cancel: () => confirm(seller, { status: "cancelled" }),
  };
}

const rate = (
  by: Member,
  about: { id: string },
  context_id: string,
  values: object = {}
) =>
  by.db.from("reviews").insert({
    reviewer_id: by.id,
    reviewed_id: about.id,
    rating: 5,
    context_type: "LISTING",
    context_id,
    ...values,
  });

const trust = async (who: Pick<Member["db"], "rpc">, id: string) =>
  (await must(who.rpc("member_trust", { p_member: id })))[0];

test("a rating comes from a finished deal and from nothing else", async () => {
  const [seller, buyer, stranger] = await Promise.all([
    member("Seller"),
    member("Buyer"),
    member("Stranger"),
  ]);
  const cancelled = await sale(seller, buyer);
  const open = await sale(seller, buyer);
  await cancelled.cancel();
  const refused = async (
    attempt: ReturnType<typeof rate>,
    code = "42501"
  ) => expect((await attempt).error?.code).toBe(code);

  await refused(rate(buyer, seller, open.listing));
  await refused(rate(buyer, seller, cancelled.listing));
  await open.finish();
  await refused(rate(buyer, seller, cancelled.listing));
  await refused(rate(buyer, seller, randomUUID()));
  await refused(rate(buyer, stranger, open.listing));
  await refused(rate(stranger, seller, open.listing));
  await refused(rate(buyer, buyer, open.listing));
  await refused(rate(stranger, seller, open.listing, { reviewer_id: buyer.id }));
  await refused(rate(buyer, seller, open.listing, { context_type: "OTHER" }));
  await refused(rate(buyer, seller, open.listing, { context_type: "JOB" }));
  await refused(rate(buyer, seller, open.listing, { verified: true }));
  await refused(rate(buyer, seller, open.listing, { rating: 6 }), "23514");
  await refused(
    rate(buyer, seller, open.listing, { comment: "a".repeat(1001) }),
    "23514"
  );

  // The same rating sent five times at once.
  const sent = await Promise.all(
    Array.from({ length: 5 }, () =>
      rate(buyer, seller, open.listing, { rating: 4, comment: " Good tent " })
    )
  );
  expect(sent.filter(({ error }) => !error)).toHaveLength(1);
  expect((await rate(seller, buyer, open.listing)).error).toBeNull();

  // Everybody sees the rating, nobody whose it is or what was sold.
  const nobody = anonymous();
  const seen = await must(
    nobody.rpc("member_reviews", { p_member: seller.id })
  );
  expect(seen).toEqual([
    {
      id: expect.any(String),
      rating: 4,
      comment: "Good tent",
      deal: "sale",
      created_at: expect.any(String),
    },
  ]);
  expect((await nobody.from("reviews").select("*")).error?.code).toBe("42501");
  expect(await must(stranger.db.from("reviews").select("id"))).toEqual([]);
  expect(await trust(nobody, seller.id)).toMatchObject({
    rating: 4,
    rating_count: 1,
    stars: [0, 0, 0, 1, 0],
    deals: null,
    deal_partners: null,
  });

  // The author changes the words, not whom they are about.
  const own = () => buyer.db.from("reviews").update({ rating: 3 });
  await own().eq("reviewed_id", seller.id).throwOnError();
  for (const values of [
    { reviewed_id: stranger.id },
    { context_id: randomUUID() },
    { verified: false },
  ]) {
    expect(
      (await buyer.db.from("reviews").update(values).eq("reviewer_id", buyer.id))
        .error?.code
    ).toBe("42501");
  }
  expect((await trust(nobody, seller.id)).rating).toBe(3);
});

test("the member decides whether the number of deals is public", async () => {
  const [seller, buyer] = await Promise.all([member("Shy"), member("Buyer")]);
  await (await sale(seller, buyer)).finish();
  expect((await trust(buyer.db, seller.id)).deals).toBeNull();
  expect((await trust(seller.db, seller.id)).deals).toBe(1);

  const show = (who: Member, user_id: string) =>
    who.db.from("profile_visibility").upsert({ user_id, show_deals: true });
  expect((await show(buyer, seller.id)).error?.code).toBe("42501");
  await show(seller, seller.id).throwOnError();
  expect(await trust(anonymous(), seller.id)).toMatchObject({
    deals: 1,
    deal_partners: 1,
    email_confirmed: true,
  });

  // A hidden member is known only to whom they deal with.
  await seller.db
    .from("users")
    .update({ is_visible_in_community: false })
    .eq("id", seller.id)
    .throwOnError();
  expect(await trust(anonymous(), seller.id)).toBeUndefined();
  expect((await trust(buyer.db, seller.id)).deals).toBe(1);
});

test("a finished loan can be rated too", async () => {
  const [owner, borrower] = await Promise.all([member("Owner"), member("B")]);
  const listing = await item(owner, "owned");
  await owner.db
    .rpc("set_rental_offer", {
      p_listing: listing,
      p_active: true,
      ...TERMS,
      p_min_days: 1,
      p_max_days: 30,
    })
    .throwOnError();
  const period = { p_first_day: day(0), p_last_day: day(1), ...TERMS };
  await borrower.db
    .rpc("request_rental", { p_listing: listing, ...period })
    .throwOnError();
  const { id } = await must(borrower.db.from("rentals").select("id").single());
  await owner.db
    .rpc("answer_rental", { p_rental: id, p_accept: true, ...period })
    .throwOnError();
  const loan = { context_type: "RENTAL" };
  expect((await rate(borrower, owner, id, loan)).error?.code).toBe("42501");
  const advance = (who: Member, to: string) =>
    who.db.rpc("advance_rental", { p_rental: id, p_to: to }).throwOnError();
  await advance(owner, "active");
  await advance(borrower, "returned");
  await advance(owner, "completed");
  expect((await rate(borrower, owner, id, loan)).error).toBeNull();
  expect((await rate(owner, borrower, id, loan)).error).toBeNull();
  expect(
    await must(owner.db.rpc("member_reviews", { p_member: owner.id }))
  ).toMatchObject([{ deal: "rental", rating: 5 }]);
});

test("a report is written, read by a moderator and decided", async ({
  browser,
}) => {
  const name = `Tent ${randomUUID().slice(0, 8)}`;
  const [seller, reporter, moderator] = await Promise.all([
    member("Reported"),
    newMember("Reporter"),
    newMember("Moderator"),
  ]);
  const listing = await item(seller, "for_sale", name);
  const statusOf = async (id: string) =>
    (
      await must(
        seller.db.from("listings").select("status").eq("id", id).single()
      )
    ).status;
  const page = await signIn(browser, reporter);

  await page.goto(`/marketplace/listings/${listing}`);
  await page.getByRole("button", { name: "Report a problem" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByText("Fraud or a demand for money").click();
  await dialog
    .getByLabel("What happened? (optional)")
    .fill("Asked for a deposit first.");
  expect(await problems(page)).toEqual([]);
  await dialog.getByRole("button", { name: "Send report" }).click();
  await expect(dialog.getByText("Thank you.")).toBeVisible();

  const again = { p_type: "listing", p_id: listing, p_reason: "scam" };
  expect(await must(reporter.db.rpc("create_report", again))).toBe(false);
  // Neither side can read or change it.
  for (const who of [reporter, seller]) {
    expect(await must(who.db.from("reports").select("id"))).toEqual([]);
    expect(await must(who.db.from("report_events").select("id"))).toEqual([]);
    expect(
      (
        await who.db.rpc("decide_report", {
          p_report: randomUUID(),
          p_seen: new Date().toISOString(),
          p_status: "dismissed",
        })
      ).error?.code
    ).toBe("42501");
    expect(
      (
        await who.db
          .from("reports")
          .update({ status: "dismissed" } as never)
          .eq("target_id", listing)
      ).error?.code
    ).toBe("42501");
  }
  expect(
    (await seller.db.from("member_notifications").select("kind")).data
  ).toEqual([]);

  const admin = await signIn(browser, moderator);
  makeAdmin(moderator.id);
  // What the owner changes now does not change the report.
  await seller.db
    .from("listings")
    .update({ title: "Nothing to see" })
    .eq("id", listing)
    .throwOnError();
  await admin.goto("/admin/reports");
  const report = admin.getByTestId("report").filter({ hasText: name });
  await expect(report.getByText("Asked for a deposit first.")).toBeVisible();
  await report.getByLabel("Poznámka jen pro správce").fill("Looks real.");
  await report.getByRole("button", { name: "Zamítnout" }).click();
  await expect(report).toHaveCount(0);
  await admin.getByRole("button", { name: "Zamítnutá" }).click();
  await expect(report.getByText("zamítnuto, Looks real.")).toBeVisible();
  expect(
    await statusOf(listing)
  ).toBe("for_sale");
  const told = async () =>
    (
      await must(reporter.db.from("member_notifications").select("kind"))
    ).map(({ kind }) => kind);
  expect(await told()).toEqual(["report_dismissed"]);

  // Reported once more, and this time it goes.
  await report.getByRole("button", { name: "Otevřít znovu" }).click();
  await admin.getByRole("button", { name: "Otevřená" }).click();
  await report.getByRole("button", { name: "Skrýt a vyřídit" }).click();
  await report.getByLabel("Častý důvod").selectOption({ index: 1 });
  await report.getByRole("button", { name: "Skrýt", exact: true }).click();
  await expect(report).toHaveCount(0);
  expect(
    await statusOf(listing)
  ).toBe("owned");
  expect(await told()).toEqual(["report_resolved"]);
  const history = await must(
    moderator.db
      .from("reports")
      .select("status, report_events(action, actor_id)")
      .eq("target_id", listing)
      .single()
  );
  expect(history).toEqual({
    status: "resolved",
    report_events: ["dismissed", "reopened", "taken_down", "resolved"].map(
      (action) => ({ action, actor_id: moderator.id })
    ),
  });
  expectClean(page, admin);
});

test("reports are limited, and two decisions do not cross", async () => {
  const [spammer, moderator, ...others] = await Promise.all(
    Array.from({ length: 14 }, (_, n) => member(`Member ${n}`))
  );
  makeAdmin(moderator.id);
  const codes: (string | undefined)[] = [];
  for (const { id } of others) {
    const { error } = await spammer.db.rpc("create_report", {
      p_type: "member",
      p_id: id,
      p_reason: "spam",
    });
    codes.push(error?.code);
  }
  expect(codes.filter((code) => !code)).toHaveLength(10);
  expect(codes.at(-1)).toBe("PT429");
  const own = { p_type: "member", p_id: spammer.id, p_reason: "spam" };
  expect((await spammer.db.rpc("create_report", own)).error?.code).toBe("42501");

  const [report] = await must(
    moderator.db
      .from("reports")
      .select("id, updated_at")
      .eq("target_id", others[0].id)
  );
  const decide = (p_status: string) =>
    moderator.db.rpc("decide_report", {
      p_report: report.id,
      p_seen: report.updated_at,
      p_status,
    });
  const both = await Promise.all([decide("resolved"), decide("dismissed")]);
  expect(both.map(({ error }) => error?.code).sort()).toEqual(
    ["P0002", undefined].sort()
  );
});
