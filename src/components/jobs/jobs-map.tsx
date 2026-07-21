import "leaflet/dist/leaflet.css";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import L from "leaflet";
import { MapPin } from "lucide-react";
import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { JobsService } from "@/services/jobs/jobs-service";
import type { JobFilters } from "@/types/jobs";

// Custom marker icon — avoids Vite asset path issues with default Leaflet PNGs
function makeMarkerIcon(highlighted = false) {
  return L.divIcon({
    className: "",
    html: `<div style="
      width:32px;height:32px;
      background:${highlighted ? "#dc2626" : "#2563EB"};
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

const DEFAULT_CENTER: [number, number] = [20, 0];
const DEFAULT_ZOOM = 2;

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

  const { data: jobs = [], isLoading } = useQuery({
    queryKey: ["jobs-map", filters],
    queryFn: () => JobsService.getJobsForMap(filters),
    // Keep the previous markers on screen while a filter change refetches,
    // so the map isn't torn down and rebuilt on every filter tweak.
    placeholderData: keepPreviousData,
  });

  useEffect(() => {
    if (!containerRef.current || mapRef.current) {
      return;
    }

    const map = L.map(containerRef.current, {
      center: DEFAULT_CENTER,
      zoom: DEFAULT_ZOOM,
      zoomControl: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 18,
    }).addTo(map);

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [isLoading]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) {
      return;
    }

    // Clear existing markers
    map.eachLayer((layer) => {
      if (layer instanceof L.Marker) {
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

      const marker = L.marker(pos, { icon: makeMarkerIcon() }).addTo(map);

      marker.bindPopup(
        `<div style="min-width:200px">
          <div style="font-weight:700;font-size:14px;margin-bottom:4px">${job.title}</div>
          <div style="color:#6b7280;font-size:13px;margin-bottom:2px">🏢 ${job.company}</div>
          <div style="color:#6b7280;font-size:13px;margin-bottom:8px">📍 ${job.location}</div>
          <a href="/marketplace/jobs/${job.id}"
             style="
               display:inline-block;
               background:#2563EB;color:white;
               padding:4px 10px;border-radius:6px;
               font-size:12px;text-decoration:none;
             "
             onclick="event.preventDefault();"
             data-job-id="${job.id}"
          >${t("jobs.map.viewJob", "View job")}</a>
        </div>`
      );

      marker.on("popupopen", () => {
        const link = document.querySelector<HTMLAnchorElement>(
          `a[data-job-id="${job.id}"]`
        );
        if (link) {
          link.onclick = (e) => {
            e.preventDefault();
            navigate({
              to: "/marketplace/jobs/$jobId",
              params: { jobId: job.id },
            });
          };
        }
      });
    }

    if (bounds.length > 0) {
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 10 });
    }
  }, [jobs, navigate, t]);

  if (isLoading) {
    return (
      <div
        className={`flex items-center justify-center rounded-xl bg-gray-100 ${className}`}
        style={{ minHeight: 480 }}
      >
        <p className="text-gray-500">{t("common.loading", "Loading...")}</p>
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden rounded-xl border border-gray-200 shadow-sm ${className}`}
      style={{ minHeight: 480, isolation: "isolate" }}
    >
      <div ref={containerRef} style={{ height: 480, width: "100%" }} />
      {jobs.length === 0 && (
        <div className="absolute inset-0 z-[1000] flex flex-col items-center justify-center gap-3 bg-gray-50/90">
          <MapPin className="h-12 w-12 text-gray-300" />
          <p className="text-gray-500">
            {t("jobs.map.noJobs", "No jobs match these filters.")}
          </p>
        </div>
      )}
    </div>
  );
};
