import { Link } from "@tanstack/react-router";
import { Megaphone } from "lucide-react";
import { Suspense } from "react";
import { useTranslation } from "react-i18next";
import type { ListingWithDetails } from "@/types/listings";
import { useBoostOffer } from "./use-boost-offer";

function PromoteLink({ id }: { id: string }) {
  const { t } = useTranslation("boost");
  return (
    <Link
      className="inline-flex min-h-11 items-center gap-2 rounded-md border border-input bg-card px-4 font-medium text-foreground text-sm hover:border-primary"
      params={{ id }}
      to="/me/boost/$id"
    >
      <Megaphone aria-hidden="true" className="size-4" />
      {t("promote")}
    </Link>
  );
}

/** For the owner of an advert, and only while promotion can be bought. */
export function BoostLink({ listing }: { listing: ListingWithDetails }) {
  const forSale = listing.status === "for_sale";
  const { offer } = useBoostOffer(forSale);
  if (!(forSale && offer)) {
    return null;
  }
  return (
    <Suspense fallback={null}>
      <PromoteLink id={listing.id} />
    </Suspense>
  );
}
