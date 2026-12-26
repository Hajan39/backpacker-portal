import L from "leaflet";
import { useEffect, useRef } from "react";
import { MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { useNavigate } from "@tanstack/react-router";
// Fix for default marker icons in React/Webpack
import icon from "leaflet/dist/images/marker-icon.png";
import iconRetina from "leaflet/dist/images/marker-icon-2x.png";
import iconShadow from "leaflet/dist/images/marker-shadow.png";
import { MapPin } from "lucide-react";
import { useTranslation } from "react-i18next";
import { PriceDisplay } from "@/components/common/price-display";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { ListingWithDetails } from "@/types/listings";
import type { CurrencyCode } from "@/utils/currency";

const DefaultIcon = L.icon({
  iconUrl: icon,
  shadowUrl: iconShadow,
  iconRetinaUrl: iconRetina,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  tooltipAnchor: [16, -28],
  shadowSize: [41, 41],
});

L.Marker.prototype.options.icon = DefaultIcon;

type ListingsMapProps = {
  listings: ListingWithDetails[];
  height?: string;
  className?: string;
  onBoundsChange?: (bounds: L.LatLngBounds) => void;
  selectedListingId?: string | null;
};

// Component to fit map bounds to markers and notify parent of bounds changes
function MapBounds({
  listings,
  onBoundsChange,
}: {
  listings: ListingWithDetails[];
  onBoundsChange?: (bounds: L.LatLngBounds) => void;
}) {
  const map = useMap();
  const boundsRef = useRef<L.LatLngBounds | null>(null);

  // Get valid listings with primary location coordinates
  const validListings = listings.filter(
    (listing) =>
      listing.primary_location?.latitude !== null &&
      listing.primary_location?.latitude !== undefined &&
      listing.primary_location?.longitude !== null &&
      listing.primary_location?.longitude !== undefined
  );

  useEffect(() => {
    if (validListings.length === 0) {
      // Default center (Prague) if no listings
      map.setView([50.0755, 14.4378], 6);
      return;
    }

    if (validListings.length === 1) {
      const listing = validListings[0];
      const loc = listing.primary_location;
      if (loc && loc.latitude !== null && loc.longitude !== null) {
        map.setView([loc.latitude, loc.longitude], 10);
      }
    } else {
      const bounds = L.latLngBounds(
        validListings.map((listing) => {
          const loc = listing.primary_location || { latitude: 0, longitude: 0 };
          return [loc.latitude, loc.longitude] as [number, number];
        })
      );
      map.fitBounds(bounds, { padding: [20, 20] });
    }
  }, [map, validListings]);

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
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapBounds listings={validListings} onBoundsChange={onBoundsChange} />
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
                <div style="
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
            >
              <Popup>
                <Card className="w-64 border-0 p-0 shadow-none max-sm:p-0">
                  <CardContent className="p-3">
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
                      size="sm"
                    >
                      {t("marketplace.map.viewDetails")}
                    </Button>
                  </CardContent>
                </Card>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
}
