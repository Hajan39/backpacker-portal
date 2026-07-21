import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import {
  formatCount,
  getLandingStats,
  type LandingStats as Stats,
} from "@/services/stats/landing-stats-service";

type Tile = { key: keyof Stats; label: string };

/**
 * Homepage social-proof strip driven by live counts. Only tiles whose count
 * is available (non-null) are rendered — no fabricated numbers, and it grows
 * on its own as the platform fills up.
 */
export function LandingStats() {
  const { t } = useTranslation();

  const { data, isLoading } = useQuery({
    queryKey: ["landing-stats"],
    queryFn: getLandingStats,
    staleTime: 1000 * 60 * 30,
    gcTime: 1000 * 60 * 60,
  });

  const tiles: Tile[] = [
    { key: "jobs", label: t("homepage.stats.jobs.label", "Travel jobs") },
    {
      key: "listings",
      label: t("homepage.stats.vehicles.label", "Marketplace items"),
    },
    {
      key: "travelStories",
      label: t("homepage.stats.stories.label", "Travel stories"),
    },
    { key: "members", label: t("homepage.stats.users.label", "Travelers") },
  ];

  const visible = isLoading
    ? tiles
    : tiles.filter((tile) => (data?.[tile.key] ?? null) !== null);

  if (!(isLoading || visible.length)) {
    return null;
  }

  let cols = "sm:grid-cols-2";
  if (visible.length >= 4) {
    cols = "sm:grid-cols-4";
  } else if (visible.length === 3) {
    cols = "sm:grid-cols-3";
  }

  return (
    <section className="border-slate-100 border-b bg-white py-6">
      <div className="container mx-auto px-4">
        <div
          className={`mx-auto grid max-w-3xl grid-cols-2 gap-6 text-center ${cols}`}
        >
          {visible.map((tile) => {
            const value = data?.[tile.key];
            return (
              <div key={tile.key}>
                <div className="font-bold text-2xl text-primary-600 sm:text-3xl">
                  {isLoading || value == null ? (
                    <span className="inline-block h-7 w-14 animate-pulse rounded bg-slate-200" />
                  ) : (
                    formatCount(value)
                  )}
                </div>
                <div className="mt-1 text-slate-500 text-xs sm:text-sm">
                  {tile.label}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
