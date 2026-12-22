import { Link } from "@tanstack/react-router";
import { Calendar, Eye, ImageOff, MapPin } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { CurrencyCode } from "@/utils/currency";
import type { ListingWithDetails } from "../../types/listings";
import { FavoriteButton } from "../common/favorite-button";
import { PriceDisplay } from "../common/price-display";
import { Badge } from "../ui/badge";

type ListingCardProps = {
  listing: ListingWithDetails;
  showActions?: boolean;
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
}: ListingCardProps) {
  const { t, i18n } = useTranslation();

  const categoryLabels: Record<string, string> = {
    vehicle: t("nav.vehicles", "Vehicles"),
    camping_gear: t("listings.categories.campingGear", "Camping Gear"),
    electronics: t("listings.categories.electronics", "Electronics"),
    clothing: t("listings.categories.clothing", "Clothing"),
    tools: t("listings.categories.tools", "Tools"),
    sports: t("listings.categories.sports", "Sports"),
    books: t("listings.categories.books", "Books"),
    other: t("listings.categories.other", "Other"),
  };
  const categoryLabel =
    categoryLabels[listing.category] ?? listing.category.replace(/_/g, " ");

  const primaryImage = listing.photos?.[0];
  const hasImages = listing.photos && listing.photos.length > 0;
  const location = listing.primary_location;
  const sale = listing.sale;

  return (
    <div
      className="overflow-hidden rounded-lg bg-white shadow transition-shadow hover:shadow-lg"
      data-testid="vehicle-card"
    >
      {/* Image */}
      <Link
        className="block"
        params={{ listingId: listing.id }}
        to="/marketplace/listings/$listingId"
      >
        <div className="relative aspect-video bg-gray-200">
          {hasImages ? (
            // biome-ignore lint/correctness/useImageSize: dynamic user listing photo
            <img
              alt={listing.title}
              className="h-full w-full object-cover"
              loading="lazy"
              src={primaryImage}
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-gray-400">
              <ImageOff aria-hidden="true" className="h-10 w-10" />
              <span className="text-gray-600 text-xs">
                {t("listings.card.noImage")}
              </span>
            </div>
          )}
          {sale?.is_top && (
            <Badge className="absolute top-2 right-2 bg-yellow-500">
              {t("listings.card.featured")}
            </Badge>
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
          params={{ listingId: listing.id }}
          to="/marketplace/listings/$listingId"
        >
          <h3 className="line-clamp-1 font-semibold text-gray-900 text-lg hover:text-primary-600">
            {listing.title}
          </h3>
        </Link>

        {/* Category & Condition */}
        <div className="mb-2 flex items-center gap-2">
          <Badge className="capitalize" variant="outline">
            {categoryLabel}
          </Badge>
          {listing.condition && (
            <Badge className="capitalize" variant="secondary">
              {listing.condition}
            </Badge>
          )}
        </div>

        {/* Vehicle Details */}
        {listing.category === "vehicle" && listing.vehicle_details && (
          <div className="mb-2 text-gray-600 text-sm">
            {listing.vehicle_details.make} {listing.vehicle_details.model} •{" "}
            {listing.vehicle_details.year}
            {listing.vehicle_details.mileage_km && (
              <> • {listing.vehicle_details.mileage_km.toLocaleString()} km</>
            )}
          </div>
        )}

        {/* Description */}
        <p className="mb-3 line-clamp-2 text-gray-600 text-sm">
          {listing.description}
        </p>

        {/* Footer */}
        <div className="flex items-center justify-between border-t pt-3">
          <div>
            {sale && listing.status === "for_sale" && (
              <PriceDisplay
                amount={sale.price}
                className="text-primary-600 text-xl"
                currency={sale.currency as CurrencyCode}
                variant="native"
              />
            )}
            {listing.status === "owned" && (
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
            <div className="flex items-center gap-1 text-gray-500 text-sm">
              <MapPin className="h-4 w-4" />
              <span>
                {location.city}
                {location.country && `, ${location.country}`}
              </span>
            </div>
          )}
        </div>

        {/* Created date */}
        <div className="mt-2 flex items-center gap-1 text-gray-400 text-xs">
          <Calendar className="h-3 w-3" />
          <span>
            {new Date(listing.created_at || "").toLocaleDateString(
              i18n.language
            )}
          </span>
        </div>

        {owner && (
          <div className="mt-2 flex items-center gap-1.5 text-gray-500 text-xs">
            <div className="flex h-5 w-5 items-center justify-center rounded-full bg-primary-100 font-semibold text-primary-700 text-xs">
              {(owner.display_name || owner.name)?.charAt(0)?.toUpperCase() ||
                "?"}
            </div>
            <span>{owner.display_name || owner.name}</span>
          </div>
        )}

        {/* Actions */}
        {showActions && (
          <div className="mt-3 flex gap-2 border-t pt-3">
            <button
              className="flex-1 rounded bg-primary-50 px-3 py-1.5 font-medium text-primary-600 text-sm transition-colors hover:bg-primary-100"
              onClick={() => onEdit?.(listing)}
              type="button"
            >
              {t("listings.card.edit")}
            </button>
            <Link
              className="flex-1 rounded bg-gray-100 px-3 py-1.5 text-center font-medium text-gray-700 text-sm transition-colors hover:bg-gray-200"
              params={{ listingId: listing.id }}
              to="/marketplace/listings/$listingId"
            >
              <Eye className="mr-1 inline h-4 w-4" />
              {t("listings.card.view")}
            </Link>
            <button
              className="rounded bg-red-50 px-3 py-1.5 font-medium text-red-600 text-sm transition-colors hover:bg-red-100"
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
