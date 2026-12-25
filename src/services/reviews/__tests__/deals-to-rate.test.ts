import { expect, it } from "vitest";
import { dealsToRate } from "../deals-to-rate";

const now = Date.parse("2026-12-25T12:00:00Z");
const recent = "2026-12-20T12:00:00Z";
const sale = {
  listing_id: "tent",
  buyer_id: "me",
  seller_id: "anna",
  status: "completed",
  completed_at: recent,
} as never;
const loan = {
  id: "loan",
  owner_id: "me",
  borrower_id: "ben",
  status: "completed",
  status_since: recent,
} as never;
const change = (deal: object, values: object) =>
  ({ ...deal, ...values }) as never;

it("asks about finished sales and loans, about the other person", () => {
  expect(dealsToRate("me", [sale], [loan], [], now)).toEqual([
    { type: "LISTING", contextId: "tent", otherId: "anna" },
    { type: "RENTAL", contextId: "loan", otherId: "ben" },
  ]);
});

it("leaves out what is open, old, rated or with a deleted account", () => {
  const rated = [{ context_id: "tent", reviewed_id: "anna" }];
  expect(
    dealsToRate(
      "me",
      [
        sale,
        change(sale, { listing_id: "a", status: "pending" }),
        change(sale, { listing_id: "b", completed_at: "2026-01-01T00:00:00Z" }),
      ],
      [
        change(loan, { status: "returned" }),
        change(loan, { borrower_id: null }),
      ],
      rated,
      now
    )
  ).toEqual([]);
});
