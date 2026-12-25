import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import mcp from "../../api/mcp";
import { done, member, must, newListing } from "./signed-in-helpers";

/* What an assistant without an account gets from the real database. */

const search = async (args: object) => {
  const answer = await mcp(
    new Request("https://site.test/mcp", {
      method: "POST",
      headers: { "x-forwarded-for": randomUUID() },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: { name: "search_listings", arguments: args },
      }),
    })
  );
  const { result } = await answer.json();
  expect(result.isError, JSON.stringify(result.content)).toBeUndefined();
  return result.structuredContent.listings;
};

test("an assistant finds adverts on offer and nothing hidden", async () => {
  const seller = await member("Seller");
  const word = `w${randomUUID().slice(0, 8)}`;
  const add = (title: string) =>
    newListing(seller, {
      title: `${title} ${word}`,
      category: "camping_gear",
      price: 80,
    });
  const [open, hidden] = [await add("Tent"), await add("Stove")];
  await done(
    seller.db
      .from("listing_locations")
      .insert({
        listing_id: open,
        city: "Queenstown",
        country: "New Zealand",
        latitude: -45.03,
        longitude: 168.66,
        is_primary: true,
      })
  );
  await must(
    seller.db
      .from("listings")
      .update({ status: "owned" })
      .eq("id", hidden)
      .select("id")
  );
  const found = await search({ query: word });
  expect(found).toMatchObject([
    { id: open, price: 80, currency: "EUR", place: "Queenstown, New Zealand" },
  ]);
  const text = JSON.stringify(found);
  for (const secret of [seller.id, seller.email, "168.66"]) {
    expect(text).not.toContain(secret);
  }
  expect(await search({ query: word, place: "queenstown" })).toHaveLength(1);
  expect(await search({ query: word, place: "Auckland" })).toEqual([]);

  // To borrow, only once the owner offers it.
  expect(await search({ query: word, kind: "rental" })).toEqual([]);
  await done(
    seller.db.rpc("set_rental_offer", {
      p_listing: hidden,
      p_active: true,
      p_price_per_day: 5,
      p_deposit: 0,
      p_currency: "EUR",
      p_min_days: 1,
      p_max_days: 30,
    })
  );
  // Another question: the same one is answered from memory for a minute.
  expect(
    await search({ query: word, kind: "rental", category: "camping_gear" })
  ).toMatchObject([
    { id: hidden, price: 5, priceUnit: "day" },
  ]);
});
