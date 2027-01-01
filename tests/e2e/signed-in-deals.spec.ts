import { expect, test } from "@playwright/test";
import { type Member, must, newMember } from "./signed-in-helpers";

/** Two people act at the same moment; the database has to keep one truth. */

/** The site creates the profile at the first sign-in; nobody signs in here. */
async function newTrader(name: string): Promise<Member> {
  const member = await newMember(name);
  await must(
    member.db
      .from("users")
      .insert({
        id: member.id,
        email: member.email,
        name,
        is_visible_in_community: true,
      })
      .select("id")
  );
  return member;
}

async function forSale(seller: Member): Promise<string> {
  const { id } = await must(
    seller.db
      .from("listings")
      .insert({
        owner_id: seller.id,
        title: "Tent",
        description: "Used for one summer.",
        category: "camping",
        condition: "good",
        photos: [],
        status: "for_sale",
      })
      .select("id")
      .single()
  );
  return id;
}

async function offerOn(listing: string, buyer: Member): Promise<string> {
  const { id } = await must(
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
  return id;
}

const accept = (seller: Member, offer: string) =>
  seller.db.rpc("accept_offer", {
    p_offer_id: offer,
    p_price: 100,
    p_currency: "EUR",
  });

const change = (member: Member, transfer: string, values: object) =>
  member.db
    .from("listing_transfers")
    .update(values as never)
    .eq("id", transfer)
    .select("id");

async function stateOf(seller: Member, buyer: Member, listing: string) {
  const [transfer, forSeller, forBuyer] = await Promise.all([
    must(
      seller.db
        .from("listing_transfers")
        .select("status")
        .eq("listing_id", listing)
        .single()
    ),
    seller.db.from("listings").select("owner_id, status").eq("id", listing),
    buyer.db.from("listings").select("owner_id, status").eq("id", listing),
  ]);
  const item = forSeller.data?.[0] ?? forBuyer.data?.[0];
  return {
    transfer: transfer.status,
    owner: item?.owner_id === buyer.id ? "buyer" : "seller",
    listing: item?.status,
  };
}

const COMPLETED = { transfer: "completed", owner: "buyer", listing: "owned" };
const CANCELLED = {
  transfer: "cancelled",
  owner: "seller",
  listing: "for_sale",
};
const ROUNDS = 5;

test("only one of two offers can be accepted at once", async () => {
  const [seller, first, second] = await Promise.all([
    newTrader("Seller"),
    newTrader("First"),
    newTrader("Second"),
  ]);
  for (let round = 0; round < ROUNDS; round++) {
    const listing = await forSale(seller);
    const offers = await Promise.all([
      offerOn(listing, first),
      offerOn(listing, second),
    ]);
    const answers = await Promise.all(offers.map((id) => accept(seller, id)));
    expect(answers.filter(({ error }) => !error)).toHaveLength(1);
    expect(
      await must(
        seller.db
          .from("listing_transfers")
          .select("id")
          .eq("listing_id", listing)
      )
    ).toHaveLength(1);
  }
});

test("confirming together completes the deal, cancelling leaves no half", async () => {
  const [seller, buyer] = await Promise.all([
    newTrader("Seller"),
    newTrader("Buyer"),
  ]);
  const deal = async () => {
    const listing = await forSale(seller);
    const { data } = await accept(seller, await offerOn(listing, buyer));
    return { listing, transfer: data as string };
  };

  for (let round = 0; round < ROUNDS; round++) {
    const { listing, transfer } = await deal();
    await Promise.all([
      change(buyer, transfer, { buyer_confirmed: true }),
      change(seller, transfer, { seller_confirmed: true }),
    ]);
    expect(await stateOf(seller, buyer, listing)).toEqual(COMPLETED);
  }

  // The last confirmation meets a cancellation: one of them wins entirely.
  for (let round = 0; round < ROUNDS; round++) {
    const { listing, transfer } = await deal();
    await change(seller, transfer, { seller_confirmed: true });
    await Promise.all([
      change(buyer, transfer, { buyer_confirmed: true }),
      change(seller, transfer, { status: "cancelled" }),
    ]);
    expect([COMPLETED, CANCELLED]).toContainEqual(
      await stateOf(seller, buyer, listing)
    );
  }
});

test("two confirmations at once finish the deal exactly once", async () => {
  const [seller, buyer, stranger] = await Promise.all([
    newTrader("Seller"),
    newTrader("Buyer"),
    newTrader("Stranger"),
  ]);
  const read = (transfer: string) =>
    must(
      buyer.db
        .from("listing_transfers")
        .select("status, buyer_confirmed, seller_confirmed, completed_at")
        .eq("id", transfer)
        .single()
    );
  const news = async (transfer: string) => {
    const [forSeller, forBuyer] = await Promise.all(
      [seller, buyer].map(({ db }) =>
        must(
          db
            .from("member_notifications")
            .select("kind")
            .eq("subject", `transfer:${transfer}`)
        )
      )
    );
    return [...forSeller, ...forBuyer].map(({ kind }) => kind).sort();
  };

  for (let round = 0; round < ROUNDS; round++) {
    const listing = await forSale(seller);
    const transfer = (await accept(seller, await offerOn(listing, buyer)))
      .data as string;
    const confirm = () =>
      Promise.all([
        change(buyer, transfer, { buyer_confirmed: true }),
        change(seller, transfer, { seller_confirmed: true }),
        // Both press twice, and somebody else tries as well.
        change(buyer, transfer, { buyer_confirmed: true }),
        change(seller, transfer, { seller_confirmed: true }),
        change(stranger, transfer, { buyer_confirmed: true }),
      ]);

    const answers = await confirm();
    expect(answers.map(({ error }) => error)).toEqual(Array(5).fill(null));
    expect(answers[4].data).toEqual([]);
    const finished = await read(transfer);
    expect(finished).toMatchObject({
      status: "completed",
      buyer_confirmed: true,
      seller_confirmed: true,
    });
    expect(finished.completed_at).not.toBeNull();
    expect(await stateOf(seller, buyer, listing)).toEqual(COMPLETED);
    // Whoever was first is told of the end, the other of the first step.
    const told = ["transfer_completed", "transfer_confirmed"];
    expect(await news(transfer)).toEqual(told);

    // Confirming a finished deal changes nothing and tells nobody.
    await confirm();
    expect(await read(transfer)).toEqual(finished);
    expect(await news(transfer)).toEqual(told);
  }
});

test("a deal cannot be finished around the rules", async () => {
  const [seller, buyer, stranger] = await Promise.all([
    newTrader("Seller"),
    newTrader("Buyer"),
    newTrader("Stranger"),
  ]);
  const listing = await forSale(seller);
  const offer = await offerOn(listing, buyer);

  expect((await accept(buyer, offer)).error).not.toBeNull();
  expect((await accept(stranger, offer)).error).not.toBeNull();
  const transfer = (await accept(seller, offer)).data as string;

  // Neither side speaks for the other or completes the deal alone.
  const refused: [Member, object][] = [
    [seller, { buyer_confirmed: true }],
    [buyer, { seller_confirmed: true }],
    [seller, { seller_confirmed: true, status: "completed" }],
    [buyer, { final_price: 1 }],
    [seller, { buyer_id: stranger.id }],
  ];
  for (const [member, values] of refused) {
    expect(
      (await change(member, transfer, values)).error,
      JSON.stringify(values)
    ).not.toBeNull();
  }
  // Strangers do not even find it.
  expect((await change(stranger, transfer, { status: "cancelled" })).data).toEqual(
    []
  );
  const taken = await seller.db
    .from("listings")
    .update({ owner_id: stranger.id })
    .eq("id", listing);
  expect(taken.error?.message).toContain("Ownership changes only");
  expect(await stateOf(seller, buyer, listing)).toEqual({
    transfer: "pending",
    owner: "seller",
    listing: "pending_transfer",
  });

  // A finished deal is final.
  await change(seller, transfer, { seller_confirmed: true });
  await change(buyer, transfer, { buyer_confirmed: true });
  expect(
    (await change(seller, transfer, { status: "cancelled" })).error
  ).not.toBeNull();
  expect(await stateOf(seller, buyer, listing)).toEqual(COMPLETED);
});

test("accepting outside the function never leaves a deal without a handover", async () => {
  const [seller, buyer] = await Promise.all([
    newTrader("Seller"),
    newTrader("Buyer"),
  ]);
  const listing = await forSale(seller);
  const offer = await offerOn(listing, buyer);
  const { error } = await seller.db
    .from("listing_offers")
    .update({ status: "accepted" })
    .eq("id", offer);
  expect(error?.message).toContain("accept_offer()");
  const started = await seller.db.from("listing_transfers").insert({
    listing_id: listing,
    offer_id: offer,
    seller_id: seller.id,
    buyer_id: buyer.id,
    buyer_email: buyer.email,
    final_price: 100,
    currency: "EUR",
  } as never);
  expect(started.error?.code).toBe("42501");
  // The proper way still works afterwards.
  expect((await accept(seller, offer)).error).toBeNull();
});
