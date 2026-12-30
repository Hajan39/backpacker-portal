import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { JobCard } from "@/components/jobs/job-card";
import { JobsService } from "@/services/jobs/jobs-service";
import type { JobFilters } from "@/types/jobs";

const FRESH_MS = 300_000;

/**
 * Jobs employers pay for, apart from the results and never without a label. They
 * follow the same filters; the order of the results does not know about them.
 */
export function PromotedJobs({ filters }: { filters: JobFilters }) {
  const { t } = useTranslation();
  const { data = [] } = useQuery({
    queryKey: ["promoted-jobs", filters],
    queryFn: () => JobsService.getPromotedJobs(filters),
    staleTime: FRESH_MS,
    retry: false,
  });
  return data.length > 0 ? (
    <section
      aria-labelledby="promoted-jobs"
      className="mb-6 rounded-2xl border border-gold-line bg-gold-soft p-4"
    >
      <h2 className="font-semibold text-foreground text-lg" id="promoted-jobs">
        {t("jobs.promoted.title")}
      </h2>
      <p className="mb-3 text-foreground text-sm">{t("jobs.promoted.note")}</p>
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {data.map((job) => (
          <JobCard job={job} key={job.id} />
        ))}
      </div>
    </section>
  ) : null;
}
