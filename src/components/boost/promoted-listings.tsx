import { useQuery } from "@tanstack/react-query";
import { Suspense, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { ListingCard } from "@/components/listings/listing-card";
import { analyticsService } from "@/services/analytics/analytics-service";
import { getPromotedListings } from "@/services/listings/listings-service";
import { hasPaidPromotion } from "@/settings/platform";
import type { ListingFilters, ListingWithDetails } from "@/types/listings";

const FRESH_MS = 300_000;

function Box({ listings }: { listings: ListingWithDetails[] }) {
  const { t } = useTranslation("boost");
  const shown = listings.map(({ id }) => id).join(",");
  useEffect(() => {
    analyticsService.trackEvent("view_item_list", {
      item_list_name: "promoted",
      items: shown,
    });
  }, [shown]);
  return (
    <section
      aria-labelledby="promoted-listings"
      className="mb-8 rounded-2xl border border-gold-line bg-gold-soft p-4"
    >
      <h2
        className="font-semibold text-foreground text-lg"
        id="promoted-listings"
      >
        {t("slot")}
      </h2>
      {hasPaidPromotion && (
        <p className="mb-4 text-foreground text-sm">{t("slotNote")}</p>
      )}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {listings.map((listing) => (
          <ListingCard
            key={listing.id}
            listing={listing}
            placement="promoted"
          />
        ))}
      </div>
    </section>
  );
}

/**
 * Paid or earned places, apart from the results and never without a label. They follow
 * the same filters; the order of the results does not know about them.
 */
export function PromotedListings({ filters }: { filters: ListingFilters }) {
  const { data = [] } = useQuery({
    queryKey: ["promoted-listings", filters],
    queryFn: () => getPromotedListings(filters),
    staleTime: FRESH_MS,
  });
  // Its texts load on their own; the page must not wait for them.
  return data.length > 0 ? (
    <Suspense fallback={null}>
      <Box listings={data} />
    </Suspense>
  ) : null;
}
