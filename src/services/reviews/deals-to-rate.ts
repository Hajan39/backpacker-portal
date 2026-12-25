import type { Rental } from "@/services/rentals/rentals-service";
import type { ListingTransfer } from "@/types/listings";
import type { Review, ReviewContextType } from "@/types/reviews";

const ASK_FOR_MS = 60 * 86_400_000;

export type Deal = {
  type: ReviewContextType;
  /** What the rating is stored with: the listing, or the loan. */
  contextId: string;
  otherId: string;
};

/** Finished sales and loans of the last 60 days this member has not rated. */
export function dealsToRate(
  userId: string,
  transfers: Pick<
    ListingTransfer,
    "listing_id" | "buyer_id" | "seller_id" | "status" | "completed_at"
  >[],
  rentals: Pick<
    Rental,
    "id" | "owner_id" | "borrower_id" | "status" | "status_since"
  >[],
  written: Pick<Review, "context_id" | "reviewed_id">[],
  now = Date.now()
): Deal[] {
  const recent = (at: string | null) =>
    at !== null && now - Date.parse(at) < ASK_FOR_MS;
  const rated = new Set(
    written.map((review) => `${review.context_id} ${review.reviewed_id}`)
  );
  const sales = transfers
    .filter((sale) => sale.status === "completed" && recent(sale.completed_at))
    .map((sale) => ({
      type: "LISTING" as const,
      contextId: sale.listing_id,
      otherId: sale.buyer_id === userId ? sale.seller_id : sale.buyer_id,
    }));
  const loans = rentals
    .filter((loan) => loan.status === "completed" && recent(loan.status_since))
    .flatMap((loan) => {
      const otherId =
        loan.owner_id === userId ? loan.borrower_id : loan.owner_id;
      // Null: the other account is gone.
      return otherId
        ? [{ type: "RENTAL" as const, contextId: loan.id, otherId }]
        : [];
    });
  return [...sales, ...loans].filter(
    ({ contextId, otherId }) => !rated.has(`${contextId} ${otherId}`)
  );
}
