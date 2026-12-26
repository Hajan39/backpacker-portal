import { Link } from "@tanstack/react-router";
import { Calendar, Eye, ImageOff, MapPin } from "lucide-react";
import { useTranslation } from "react-i18next";
import { BoostLink } from "@/components/boost/boost-link";
import { TopBadge } from "@/components/boost/top-badge";
import { cn } from "@/lib/utils";
import { analyticsService } from "@/services/analytics/analytics-service";
import { type CurrencyCode, formatPrice } from "@/utils/currency";
import {
  getListingCategoryLabel,
  getListingConditionLabel,
} from "@/utils/listing-labels";
import type { ListingWithDetails } from "../../types/listings";
import { FavoriteButton } from "../common/favorite-button";
import { PriceDisplay } from "../common/price-display";
import { Badge } from "../ui/badge";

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

  return (
    <div
      className={cn(
        "overflow-hidden rounded-lg bg-card shadow transition-shadow hover:shadow-lg",
        listing.promoted_until && "ring-2 ring-gold-line"
      )}
      data-testid="vehicle-card"
    >
      {/* Image */}
      <Link
        className="block"
        onClick={opened}
        params={{ listingId: listing.id }}
        to="/marketplace/listings/$listingId"
      >
        <div className="relative aspect-video bg-muted-strong">
          {hasImages ? (
            // biome-ignore lint/correctness/useImageSize: dynamic user listing photo
            <img
              alt={listing.title}
              className="h-full w-full object-cover"
              loading="lazy"
              src={primaryImage}
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-muted-foreground">
              <ImageOff aria-hidden="true" className="h-10 w-10" />
              <span className="text-muted-foreground text-xs">
                {t("listings.card.noImage")}
              </span>
            </div>
          )}
          {listing.promoted_until && (
            <TopBadge className="absolute top-2 left-2" />
          )}
          <FavoriteButton
            className="absolute right-2 bottom-2"
            itemId={listing.id}
            itemType="listing"
          />
        </div>
      </Link>

      {/* Content */}
      <div className="p-4">
        {/* Header */}
        <Link
          className="mb-2 block"
          onClick={opened}
          params={{ listingId: listing.id }}
          to="/marketplace/listings/$listingId"
        >
          <h3 className="line-clamp-1 font-semibold text-foreground text-lg hover:text-primary">
            {listing.title}
          </h3>
        </Link>

        {/* Category & Condition */}
        <div className="mb-2 flex items-center gap-2">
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
        <p className="mb-3 line-clamp-2 text-muted-foreground text-sm">
          {listing.description}
        </p>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t pt-3">
          <div>
            {sale && listing.status === "for_sale" && (
              <PriceDisplay
                amount={sale.price}
                className="text-primary text-xl"
                currency={sale.currency as CurrencyCode}
                locale={i18n.language}
              />
            )}
            {rental && (
              <p className="font-semibold text-primary">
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
        <div className="mt-2 flex items-center gap-1 text-muted-foreground text-xs">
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

        {/* Actions */}
        {showActions && (
          <div className="mt-3 empty:hidden">
            <BoostLink listing={listing} />
          </div>
        )}
        {showActions && (
          <div className="mt-3 flex flex-wrap gap-2 border-t pt-3">
            <button
              className="min-h-11 flex-1 rounded bg-primary-soft px-3 py-1.5 font-medium text-primary text-sm transition-colors hover:bg-primary-soft"
              onClick={() => onEdit?.(listing)}
              type="button"
            >
              {t("listings.card.edit")}
            </button>
            <Link
              className="flex min-h-11 flex-1 items-center justify-center rounded bg-muted px-3 py-1.5 font-medium text-foreground text-sm transition-colors hover:bg-muted-strong"
              params={{ listingId: listing.id }}
              to="/marketplace/listings/$listingId"
            >
              <Eye className="mr-1 inline h-4 w-4" />
              {t("listings.card.view")}
            </Link>
            <button
              className="min-h-11 rounded bg-danger-soft px-3 py-1.5 font-medium text-danger text-sm transition-colors hover:bg-danger-soft"
              onClick={() => onDelete?.(listing)}
              type="button"
            >
              {t("listings.card.delete")}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
