import L from "leaflet";
import { MapPin } from "lucide-react";
import { useTranslation } from "react-i18next";
import { MapContainer, Marker, Popup } from "react-leaflet";
import { MapSetup } from "./map-setup";
import { motionOptions } from "./street-map";

// Custom styles for numbered markers
const customMarkerStyles = `
  .custom-numbered-marker {
    background: transparent !important;
    border: none !important;
  }
`;

// Inject styles
if (typeof document !== "undefined") {
  const style = document.createElement("style");
  style.textContent = customMarkerStyles;
  document.head.appendChild(style);
}

type Location = {
  cityName: string;
  countryName: string;
  latitude: number | null;
  longitude: number | null;
  isPrimary?: boolean;
};

type LocationsMapProps = {
  locations: Location[];
  height?: string;
  className?: string;
};

export function LocationsMap({
  locations,
  height = "400px",
  className = "",
}: LocationsMapProps) {
  const { t } = useTranslation();
  const validLocations = locations.filter(
    (loc) => loc.latitude !== null && loc.longitude !== null
  );

  // Default center (Prague) if no locations
  const defaultCenter: [number, number] = [50.0755, 14.4378];
  const defaultZoom = 2;

  if (validLocations.length === 0) {
    return (
      <div
        className={`flex items-center justify-center rounded-lg border bg-muted/50 ${className}`}
        style={{ height }}
      >
        <p className="text-muted-foreground text-sm">
          {t("maps.selectLocations", "Select locations to see them on the map")}
        </p>
      </div>
    );
  }

  // Calculate center from locations
  const center: [number, number] =
    validLocations.length > 0
      ? [
          validLocations
            .filter((loc) => loc.latitude != null)
            .reduce((sum, loc) => sum + (loc.latitude as number), 0) /
            validLocations.filter((loc) => loc.latitude != null).length,
          validLocations
            .filter((loc) => loc.longitude != null)
            .reduce((sum, loc) => sum + (loc.longitude as number), 0) /
            validLocations.filter((loc) => loc.longitude != null).length,
        ]
      : defaultCenter;

  return (
    <div
      className={`overflow-hidden rounded-lg border ${className}`}
      style={{ height, isolation: "isolate" }}
    >
      <MapContainer
        center={center}
        // One finger scrolls the page past this small map, two move the map.
        dragging={!window.matchMedia("(pointer: coarse)").matches}
        scrollWheelZoom={true}
        style={{ height: "100%", width: "100%" }}
        zoom={defaultZoom}
        {...motionOptions()}
      >
        <MapSetup
          points={validLocations.flatMap(({ latitude, longitude }) =>
            latitude !== null && longitude !== null
              ? [[latitude, longitude] as [number, number]]
              : []
          )}
        />
        {validLocations.map((location, index) => {
          if (location.latitude === null || location.longitude === null) {
            return null;
          }

          // Create custom icon for all locations with numbers
          // Primary location gets blue color, others get gray
          const backgroundColor = location.isPrimary
            ? "var(--primary)"
            : "#5a605c";
          const customIcon = L.divIcon({
            className: "custom-numbered-marker",
            html: `
              <div style="
                background-color: ${backgroundColor};
                width: 30px;
                height: 30px;
                border-radius: 50% 50% 50% 0;
                transform: rotate(-45deg);
                border: 3px solid white;
                box-shadow: 0 2px 4px rgba(0,0,0,0.3);
              ">
                <div aria-hidden="true" style="
                  transform: rotate(45deg);
                  color: white;
                  font-weight: bold;
                  font-size: 14px;
                  display: flex;
                  align-items: center;
                  justify-content: center;
                  height: 100%;
                ">${index + 1}</div>
              </div>
            `,
            iconSize: [30, 30],
            iconAnchor: [15, 30],
            popupAnchor: [0, -30],
          });

          return (
            <Marker
              icon={customIcon}
              // biome-ignore lint/suspicious/noArrayIndexKey: two places may share coordinates
              key={`${location.latitude}-${location.longitude}-${index}`}
              position={[location.latitude, location.longitude]}
              title={location.cityName || t("maps.unknownCity", "Unknown City")}
            >
              <Popup>
                <div>
                  <div className="font-semibold text-sm">
                    {location.isPrimary && (
                      <MapPin
                        aria-hidden="true"
                        className="mr-1 inline size-4 text-primary"
                      />
                    )}
                    {location.cityName || t("maps.unknownCity", "Unknown City")}
                  </div>
                  {location.countryName && (
                    <div className="text-muted-foreground text-xs">
                      {location.countryName}
                    </div>
                  )}
                  {location.isPrimary && (
                    <div className="mt-1 text-primary text-xs">
                      {t("listings.form.primaryLocation", "Primary Location")}
                    </div>
                  )}
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
}
