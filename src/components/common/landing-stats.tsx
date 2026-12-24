import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { JobsService } from "@/services/jobs/jobs-service";
import { formatCount } from "@/services/stats/landing-stats-service";

/**
 * Homepage facts strip. The job count is live and only shown when available
 * and non-zero — no fabricated numbers. The other two facts are static and
 * true by design (public browsing, daily job import).
 */
export function LandingStats() {
  const { t } = useTranslation();

  // The same count as the job list shows, so the two can never disagree.
  const { data: jobs, isLoading } = useQuery({
    queryKey: ["landing-stats"],
    queryFn: () => JobsService.countJobs(),
    staleTime: 1000 * 60 * 30,
    gcTime: 1000 * 60 * 60,
  });

  const facts = [
    {
      key: "free",
      value: t("homepage.stats.free.value", "Free"),
      label: t("homepage.stats.free.label", "to browse, no account needed"),
    },
    {
      key: "daily",
      value: t("homepage.stats.daily.value", "Daily"),
      label: t("homepage.stats.daily.label", "new jobs added"),
    },
  ];
  if (isLoading || jobs) {
    facts.unshift({
      key: "jobs",
      value: jobs ? formatCount(jobs) : "",
      label: t("homepage.stats.jobs.label", "Travel jobs"),
    });
  }

  return (
    <section className="mx-auto max-w-3xl px-4 py-4 sm:px-6">
      <dl className="flex divide-x divide-slate-200/70 rounded-2xl border border-slate-200/70 bg-white py-4 text-center shadow-sm">
        {facts.map((fact) => (
          <div
            className="flex min-w-0 flex-1 flex-col-reverse justify-end px-2"
            key={fact.key}
          >
            <dt className="wrap-anywhere mt-1 text-slate-500 text-xs sm:text-sm">
              {fact.label}
            </dt>
            <dd className="wrap-anywhere font-bold text-primary-900 text-xl sm:text-3xl min-[400px]:text-2xl">
              {fact.value || (
                <span className="inline-block h-7 w-14 animate-pulse rounded bg-slate-200" />
              )}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
