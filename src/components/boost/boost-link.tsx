import { Link } from "@tanstack/react-router";
import { Megaphone } from "lucide-react";
import { Suspense } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import type { ListingWithDetails } from "@/types/listings";
import { useBoostOffer } from "./use-boost-offer";
import { usePromotionCredits } from "./use-promotion-credits";

function PromoteLink({ id, className }: { id: string; className?: string }) {
  const { t } = useTranslation("boost");
  return (
    <Button asChild className={className} variant="outline">
      <Link params={{ id }} to="/me/boost/$id">
        <Megaphone aria-hidden="true" className="mr-2 size-4" />
        {t("promote")}
      </Link>
    </Button>
  );
}

/** For the owner of an advert, while promotion can be bought or was earned. */
export function BoostLink({
  listing,
  className,
}: {
  listing: ListingWithDetails;
  className?: string;
}) {
  // One promotion at a time: the server refuses a second one.
  const forSale = listing.status === "for_sale" && !listing.promoted_until;
  const { offer } = useBoostOffer("listing", forSale);
  const { credits } = usePromotionCredits(forSale);
  if (!(forSale && (offer || credits.length > 0))) {
    return null;
  }
  return (
    <Suspense fallback={null}>
      <PromoteLink className={className} id={listing.id} />
    </Suspense>
  );
}
