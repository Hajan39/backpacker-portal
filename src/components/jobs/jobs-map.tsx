import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import L from "leaflet";
import { LocateFixed, MapPin } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { streetMap, useButtonNames } from "@/components/maps/street-map";
import { Button } from "@/components/ui/button";
import { JobsService } from "@/services/jobs/jobs-service";
import type { JobFilters } from "@/types/jobs";

// Great-circle distance in km between two [lat, lng] points.
function haversineKm(a: [number, number], b: [number, number]): number {
  const R = 6371;
  const dLat = ((b[0] - a[0]) * Math.PI) / 180;
  const dLng = ((b[1] - a[1]) * Math.PI) / 180;
  const lat1 = (a[0] * Math.PI) / 180;
  const lat2 = (b[0] * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

// Pulsing "you are here" marker.
function makeUserIcon() {
  return L.divIcon({
    className: "",
    html: `<div style="
      width:18px;height:18px;
      background:var(--success);
      border:3px solid white;
      border-radius:50%;
      box-shadow:0 0 0 4px rgba(22,163,74,0.35);
    "></div>`,
    iconSize: [18, 18],
    iconAnchor: [9, 9],
  });
}

// Custom marker icon — avoids Vite asset path issues with default Leaflet PNGs
function makeMarkerIcon(highlighted = false) {
  return L.divIcon({
    className: "",
    html: `<div style="
      width:32px;height:32px;
      background:${highlighted ? "var(--accent)" : "var(--primary)"};
      border:3px solid white;
      border-radius:50% 50% 50% 0;
      transform:rotate(-45deg);
      box-shadow:0 2px 6px rgba(0,0,0,0.35);
    "></div>`,
    iconSize: [32, 32],
    iconAnchor: [16, 32],
    popupAnchor: [0, -34],
  });
}

const WORLD = { lat: 20, lng: 0, zoom: 2 };

type JobsMapProps = {
  className?: string;
  filters?: JobFilters;
};

export const JobsMap: React.FC<JobsMapProps> = ({
  className = "",
  filters,
}) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const mapRef = useRef<L.Map | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const userMarkerRef = useRef<L.Marker | null>(null);
  const [userPos, setUserPos] = useState<[number, number] | null>(null);
  const [locating, setLocating] = useState(false);
  const [locateError, setLocateError] = useState<string | null>(null);

  const { data: jobs = [], isLoading } = useQuery({
    queryKey: ["jobs-map", filters],
    queryFn: () => JobsService.getJobsForMap(filters),
    // Keep the previous markers on screen while a filter change refetches,
    // so the map isn't torn down and rebuilt on every filter tweak.
    placeholderData: keepPreviousData,
  });

  const handleLocate = useCallback(() => {
    if (!("geolocation" in navigator)) {
      setLocateError(
        t("jobs.map.geoUnsupported", "Location isn't available on this device.")
      );
      return;
    }
    setLocating(true);
    setLocateError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserPos([pos.coords.latitude, pos.coords.longitude]);
        setLocating(false);
      },
      () => {
        setLocateError(
          t(
            "jobs.map.geoDenied",
            "Couldn't get your location. Check your browser permissions."
          )
        );
        setLocating(false);
      },
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 300_000 }
    );
  }, [t]);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) {
      return;
    }

    const map = streetMap(containerRef.current, WORLD);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);
  useButtonNames(mapRef);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) {
      return;
    }

    // Clear existing job markers, but keep the user "you are here" marker.
    map.eachLayer((layer) => {
      if (layer instanceof L.Marker && layer !== userMarkerRef.current) {
        map.removeLayer(layer);
      }
    });

    const bounds: [number, number][] = [];

    for (const job of jobs) {
      if (job.latitude == null || job.longitude == null) {
        continue;
      }
      const pos: [number, number] = [job.latitude, job.longitude];
      bounds.push(pos);

      const marker = L.marker(pos, {
        icon: makeMarkerIcon(),
        title: job.title,
      }).addTo(map);

      // Built from DOM nodes: job fields come from users and third-party
      // feeds, so they must never be interpreted as HTML.
      const popup = document.createElement("div");
      popup.style.minWidth = "200px";
      const addLine = (text: string, style: string) => {
        const line = document.createElement("div");
        line.style.cssText = style;
        line.textContent = text;
        popup.appendChild(line);
      };
      addLine(job.title, "font-weight:700;font-size:14px;margin-bottom:4px");
      if (job.company) {
        addLine(
          job.company,
          "color:var(--muted-foreground);font-size:13px;margin-bottom:2px"
        );
      }
      addLine(
        job.location,
        "color:var(--muted-foreground);font-size:13px;margin-bottom:8px"
      );
      const link = document.createElement("a");
      link.href = `/marketplace/jobs/${encodeURIComponent(job.id)}`;
      link.style.cssText =
        "display:inline-flex;align-items:center;min-height:44px;background:var(--primary);color:var(--primary-foreground);padding:0 16px;border-radius:8px;font-size:14px;text-decoration:none";
      link.textContent = t("jobs.map.viewJob", "View job");
      link.addEventListener("click", (e) => {
        e.preventDefault();
        navigate({
          to: "/marketplace/jobs/$jobId",
          params: { jobId: job.id },
        });
      });
      popup.appendChild(link);
      marker.bindPopup(popup);
    }

    if (userPos) {
      // Center on the user and zoom in around the nearest jobs.
      const nearest = bounds
        .map((p) => ({ p, d: haversineKm(userPos, p) }))
        .sort((a, b) => a.d - b.d)
        .slice(0, 8)
        .map((x) => x.p);
      map.fitBounds([userPos, ...nearest], { padding: [40, 40], maxZoom: 11 });
    } else if (bounds.length > 0) {
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 10 });
    }
  }, [jobs, navigate, t, userPos]);

  // Render / update the user "you are here" marker.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) {
      return;
    }
    if (userMarkerRef.current) {
      map.removeLayer(userMarkerRef.current);
      userMarkerRef.current = null;
    }
    if (userPos) {
      const marker = L.marker(userPos, {
        icon: makeUserIcon(),
        title: t("jobs.map.youAreHere", "You are here"),
        zIndexOffset: 1000,
      }).addTo(map);
      marker.bindPopup(`<b>${t("jobs.map.youAreHere", "You are here")}</b>`);
      userMarkerRef.current = marker;
    }
  }, [userPos, t]);

  return (
    <div
      className={`relative isolate overflow-hidden rounded-xl border border-border shadow-sm ${className}`}
    >
      <div className="h-112 sm:h-120" ref={containerRef} />
      {isLoading && (
        <div className="absolute inset-0 z-[1000] flex items-center justify-center bg-muted">
          <p className="text-muted-foreground">
            {t("common.loading", "Loading...")}
          </p>
        </div>
      )}
      <Button
        className="absolute top-3 right-3 z-[1000] gap-1.5 shadow-md"
        disabled={locating}
        onClick={handleLocate}
        type="button"
        variant="outline"
      >
        <LocateFixed aria-hidden="true" className="size-4 text-primary" />
        {locating
          ? t("jobs.map.locating", "Locating…")
          : t("jobs.map.nearMe", "Jobs near me")}
      </Button>
      {locateError && (
        <div
          className="absolute top-16 right-3 z-[1000] max-w-60 rounded-lg bg-danger-soft px-3 py-2 text-danger text-xs shadow-md"
          role="alert"
        >
          {locateError}
        </div>
      )}
      {!isLoading && jobs.length === 0 && (
        <div className="absolute inset-0 z-[1000] flex flex-col items-center justify-center gap-3 bg-muted/90">
          <MapPin className="h-12 w-12 text-night-muted" />
          <p className="text-muted-foreground">
            {t("jobs.map.noJobs", "No jobs match these filters.")}
          </p>
        </div>
      )}
    </div>
  );
};
