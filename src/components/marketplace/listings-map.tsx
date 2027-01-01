import { useNavigate } from "@tanstack/react-router";
import L from "leaflet";
import { MapPin } from "lucide-react";
import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { MapContainer, Marker, Popup, useMap } from "react-leaflet";
import { PriceDisplay } from "@/components/common/price-display";
import { MapSetup } from "@/components/maps/map-setup";
import { motionOptions } from "@/components/maps/street-map";
import { Button } from "@/components/ui/button";
import type { ListingWithDetails } from "@/types/listings";
import type { CurrencyCode } from "@/utils/currency";

type ListingsMapProps = {
  listings: ListingWithDetails[];
  height?: string;
  className?: string;
  onBoundsChange?: (bounds: L.LatLngBounds) => void;
  selectedListingId?: string | null;
};

/** Says what part of the world the map shows. */
function MapBounds({
  onBoundsChange,
}: {
  onBoundsChange?: (bounds: L.LatLngBounds) => void;
}) {
  const map = useMap();
  const boundsRef = useRef<L.LatLngBounds | null>(null);

  // Listen to map bounds changes
  useEffect(() => {
    const updateBounds = () => {
      const bounds = map.getBounds();
      if (boundsRef.current === null || !bounds.equals(boundsRef.current)) {
        boundsRef.current = bounds;
        onBoundsChange?.(bounds);
      }
    };

    map.on("moveend", updateBounds);
    map.on("zoomend", updateBounds);

    return () => {
      map.off("moveend", updateBounds);
      map.off("zoomend", updateBounds);
    };
  }, [map, onBoundsChange]);

  return null;
}

export function ListingsMap({
  listings,
  height = "100%",
  className = "",
  onBoundsChange,
  selectedListingId,
}: ListingsMapProps) {
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();

  // Get valid listings with primary location coordinates
  // Using only primary location to avoid map clutter
  const validListings = listings.filter(
    (listing) =>
      listing.primary_location?.latitude !== null &&
      listing.primary_location?.latitude !== undefined &&
      listing.primary_location?.longitude !== null &&
      listing.primary_location?.longitude !== undefined
  );

  // Default center (Prague) if no listings
  const defaultCenter: [number, number] = [50.0755, 14.4378];
  const defaultZoom = 6;

  if (validListings.length === 0) {
    return (
      <div
        className={`flex items-center justify-center rounded-lg border bg-muted/50 ${className}`}
        style={{ height }}
      >
        <p className="text-muted-foreground text-sm">
          {t("marketplace.map.noListingsWithLocation")}
        </p>
      </div>
    );
  }

  // Calculate center from listings
  const center: [number, number] =
    validListings.length > 0
      ? [
          validListings.reduce(
            (sum, listing) => sum + (listing.primary_location?.latitude || 0),
            0
          ) / validListings.length,
          validListings.reduce(
            (sum, listing) => sum + (listing.primary_location?.longitude || 0),
            0
          ) / validListings.length,
        ]
      : defaultCenter;

  return (
    <div
      className={`overflow-hidden rounded-lg border ${className}`}
      style={{ height, isolation: "isolate" }}
    >
      <MapContainer
        center={center}
        scrollWheelZoom={true}
        style={{ height: "100%", width: "100%" }}
        zoom={defaultZoom}
        {...motionOptions()}
      >
        <MapSetup
          points={validListings.flatMap(({ primary_location: at }) =>
            at?.latitude != null && at.longitude != null
              ? [[at.latitude, at.longitude] as [number, number]]
              : []
          )}
        />
        <MapBounds onBoundsChange={onBoundsChange} />
        {validListings.map((listing) => {
          const loc = listing.primary_location;
          if (!loc || loc.latitude === null || loc.longitude === null) {
            return null;
          }

          // Create custom icon - gold for paid, gray for regular
          const isFeatured = Boolean(listing.promoted_until);
          const backgroundColor = isFeatured ? "var(--gold-line)" : "#5a605c";
          const isSelected = selectedListingId === listing.id;
          const borderColor = isSelected ? "var(--accent)" : "white";
          const borderWidth = isSelected ? 4 : 3;

          const customIcon = L.divIcon({
            className: "custom-listing-marker",
            html: `
              <div style="
                background-color: ${backgroundColor};
                width: 32px;
                height: 32px;
                border-radius: 50%;
                border: ${borderWidth}px solid ${borderColor};
                box-shadow: 0 2px 4px rgba(0,0,0,0.3);
                display: flex;
                align-items: center;
                justify-content: center;
              ">
                <div aria-hidden="true" style="
                  color: white;
                  font-weight: bold;
                  font-size: 12px;
                ">${isFeatured ? "★" : "●"}</div>
              </div>
            `,
            iconSize: [32, 32],
            iconAnchor: [16, 16],
            popupAnchor: [0, -16],
          });

          return (
            <Marker
              icon={customIcon}
              key={listing.id}
              position={[loc.latitude, loc.longitude]}
              title={listing.title}
            >
              <Popup>
                <div className="w-50 sm:w-64">
                  {listing.photos && listing.photos.length > 0 && (
                    // biome-ignore lint/correctness/useImageSize: dynamic user listing photo
                    <img
                      alt={listing.title}
                      className="mb-2 h-32 w-full rounded-lg object-cover"
                      loading="lazy"
                      src={listing.photos[0]}
                    />
                  )}
                  <h3 className="mb-1 line-clamp-2 font-semibold text-sm">
                    {listing.title}
                  </h3>
                  {listing.sale && (
                    <PriceDisplay
                      amount={listing.sale.price}
                      className="mb-2 block text-primary text-sm"
                      currency={listing.sale.currency as CurrencyCode}
                      locale={i18n.language}
                    />
                  )}
                  {"city" in loc && loc.city && (
                    <p className="mb-3 flex items-center gap-1 text-muted-foreground text-xs">
                      <MapPin className="h-3 w-3" />
                      {loc.city}
                      {"country" in loc && loc.country && `, ${loc.country}`}
                    </p>
                  )}
                  <Button
                    className="w-full"
                    onClick={() =>
                      navigate({
                        to: "/marketplace/listings/$listingId",
                        params: { listingId: listing.id },
                      })
                    }
                  >
                    {t("marketplace.map.viewDetails")}
                  </Button>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
}
