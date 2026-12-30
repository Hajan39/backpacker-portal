import { Link } from "@tanstack/react-router";
import {
  Calendar,
  Eye,
  ImageOff,
  ImagePlus,
  MapPin,
  Trash2,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { BoostLink } from "@/components/boost/boost-link";
import { TopBadge } from "@/components/boost/top-badge";
import {
  cardLinkClass,
  clickableCardClass,
} from "@/components/common/clickable-card";
import { FavoriteButton } from "@/components/common/favorite-button";
import { PriceDisplay } from "@/components/common/price-display";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { analyticsService } from "@/services/analytics/analytics-service";
import type { ListingWithDetails } from "@/types/listings";
import { type CurrencyCode, formatPrice } from "@/utils/currency";
import {
  getListingCategoryLabel,
  getListingConditionLabel,
} from "@/utils/listing-labels";

type ListingCardProps = {
  listing: ListingWithDetails;
  showActions?: boolean;
  /** Where the card is shown, to tell paid places from the results. */
  placement?: "promoted" | "results";
  onEdit?: (listing: ListingWithDetails) => void;
  onDelete?: (listing: ListingWithDetails) => void;
  owner?: {
    name: string;
    display_name?: string | null;
    profile_picture?: string | null;
  } | null;
};

export function ListingCard({
  listing,
  showActions = false,
  onEdit,
  onDelete,
  owner,
  placement,
}: ListingCardProps) {
  const { t, i18n } = useTranslation();

  const categoryLabel = getListingCategoryLabel(t, listing.category);

  const primaryImage = listing.photos?.[0];
  const hasImages = listing.photos && listing.photos.length > 0;
  const location = listing.primary_location;
  const sale = listing.sale;
  const opened = () => {
    if (placement) {
      analyticsService.trackEvent("select_item", {
        item_list_name: placement,
        item_id: listing.id,
      });
    }
  };
  const rental = listing.rental?.active ? listing.rental : null;
  const needsPhoto = showActions && !hasImages;

  return (
    <Card
      className={cn(
        // A phone shows a row with a small photo, so that several fit at once.
        "gap-0 overflow-hidden py-0 max-sm:grid max-sm:grid-cols-[7.5rem_minmax(0,1fr)]",
        clickableCardClass,
        listing.promoted_until && "ring-2 ring-gold-line"
      )}
      data-testid="vehicle-card"
    >
      {/* Image */}
      <div className="relative bg-muted-strong max-sm:h-full max-sm:min-h-30 sm:aspect-4/3">
        {needsPhoto && (
          <Link
            className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 text-muted-foreground hover:text-primary"
            params={{ id: listing.id }}
            to="/me/listings/$id"
          >
            <ImagePlus aria-hidden="true" className="size-8" />
            <span className="px-2 text-center font-medium text-sm">
              {t("listings.card.addPhoto")}
            </span>
          </Link>
        )}
        {hasImages && (
          // biome-ignore lint/correctness/useImageSize: dynamic user listing photo
          <img
            alt={listing.title}
            className="h-full w-full object-cover max-sm:absolute max-sm:inset-0"
            loading="lazy"
            src={primaryImage}
          />
        )}
        {!(hasImages || needsPhoto) && (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-muted-foreground">
            <ImageOff aria-hidden="true" className="size-8" />
            <span className="text-xs max-sm:sr-only">
              {t("listings.card.noImage")}
            </span>
          </div>
        )}
        {listing.promoted_until && (
          <TopBadge className="absolute top-2 left-2" />
        )}
        {!showActions && (
          <FavoriteButton
            className="absolute right-1 bottom-1 z-10 sm:right-2 sm:bottom-2"
            itemId={listing.id}
            itemType="listing"
          />
        )}
      </div>

      {/* Content */}
      <div className="min-w-0 p-3">
        {/* Header */}
        <h3 className="mb-1 line-clamp-2 font-semibold text-base text-foreground sm:mb-2 sm:line-clamp-1">
          <Link
            className={cardLinkClass}
            onClick={opened}
            params={{ listingId: listing.id }}
            to="/marketplace/listings/$listingId"
          >
            {listing.title}
          </Link>
        </h3>

        {/* Category & Condition */}
        <div className="mb-2 flex flex-wrap items-center gap-1 sm:gap-2">
          <Badge variant="outline">{categoryLabel}</Badge>
          {listing.condition && (
            <Badge variant="outline">
              {getListingConditionLabel(t, listing.condition)}
            </Badge>
          )}
        </div>

        {/* Vehicle Details */}
        {listing.category === "vehicle" && listing.vehicle_details && (
          <div className="mb-2 text-muted-foreground text-sm">
            {listing.vehicle_details.make} {listing.vehicle_details.model} •{" "}
            {listing.vehicle_details.year}
            {listing.vehicle_details.mileage_km && (
              <>
                {" "}
                •{" "}
                {listing.vehicle_details.mileage_km.toLocaleString(
                  i18n.language
                )}{" "}
                km
              </>
            )}
          </div>
        )}

        {/* Description */}
        <p className="mb-2 line-clamp-2 text-muted-foreground text-sm max-sm:hidden">
          {listing.description}
        </p>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
          <div>
            {sale && listing.status === "for_sale" && (
              <PriceDisplay
                amount={sale.price}
                className="text-foreground text-lg"
                currency={sale.currency as CurrencyCode}
                locale={i18n.language}
              />
            )}
            {rental && (
              <p className="font-semibold text-foreground">
                {rental.price_per_day > 0
                  ? t("listings.rental.perDay", {
                      price: formatPrice(
                        rental.price_per_day,
                        rental.currency,
                        i18n.language
                      ),
                    })
                  : t("listings.rental.free")}
              </p>
            )}
            {listing.status === "owned" && !rental && (
              <Badge variant="secondary">
                {t("listings.card.inInventory")}
              </Badge>
            )}
            {listing.status === "pending_transfer" && (
              <Badge variant="outline">
                {t("listings.card.pendingTransfer")}
              </Badge>
            )}
            {listing.status === "sold" && (
              <Badge>{t("listings.card.sold")}</Badge>
            )}
          </div>

          {location && (
            <div className="flex items-center gap-1 text-muted-foreground text-sm">
              <MapPin aria-hidden="true" className="h-4 w-4 shrink-0" />
              <span>
                {[location.city, location.country].filter(Boolean).join(", ")}
              </span>
            </div>
          )}
        </div>

        {/* Created date */}
        <div className="mt-2 flex items-center gap-1 text-muted-foreground text-xs max-sm:hidden">
          <Calendar className="h-3 w-3" />
          <span>
            {new Date(listing.created_at || "").toLocaleDateString(
              i18n.language
            )}
          </span>
        </div>

        {owner && (
          <div className="mt-2 flex items-center gap-1.5 text-muted-foreground text-xs">
            <div className="flex h-5 w-5 items-center justify-center rounded-full bg-primary-soft font-semibold text-primary text-xs">
              {(owner.display_name || owner.name)?.charAt(0)?.toUpperCase() ||
                "?"}
            </div>
            <span>{owner.display_name || owner.name}</span>
          </div>
        )}
      </div>

      {/* Actions */}
      {showActions && (
        <div className="relative z-10 flex gap-2 border-t bg-card p-3 max-sm:col-span-2">
          <Button
            className="min-w-0 flex-1"
            onClick={() => onEdit?.(listing)}
            type="button"
            variant="outline"
          >
            {t("listings.card.edit")}
          </Button>
          <BoostLink className="min-w-0 flex-1" listing={listing} />
          <Button asChild size="icon" variant="outline">
            <Link
              aria-label={`${t("owner.view")}: ${listing.title}`}
              params={{ listingId: listing.id }}
              title={t("owner.view")}
              to="/marketplace/listings/$listingId"
            >
              <Eye aria-hidden="true" className="size-5" />
            </Link>
          </Button>
          <Button
            aria-label={t("listings.card.delete")}
            className="text-danger hover:bg-danger-soft hover:text-danger"
            onClick={() => onDelete?.(listing)}
            size="icon"
            title={t("listings.card.delete")}
            type="button"
            variant="ghost"
          >
            <Trash2 aria-hidden="true" className="size-5" />
          </Button>
        </div>
      )}
    </Card>
  );
}
