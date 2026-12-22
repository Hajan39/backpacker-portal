import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { SectionHeading } from "@/components/home/section-heading";
import { JobCard } from "@/components/jobs/job-card";
import { JobsService } from "@/services/jobs/jobs-service";

const LATEST_COUNT = 6;
const SKELETON_KEYS = Array.from(
  { length: LATEST_COUNT },
  (_, index) => `skeleton-${index}`
);

function JobSkeleton() {
  return (
    <div
      className="animate-pulse space-y-3 rounded-2xl border border-slate-200/70 bg-white p-5 shadow-sm"
      data-testid="job-skeleton"
    >
      <div className="flex items-center gap-3">
        <div className="h-9 w-9 rounded-xl bg-slate-200" />
        <div className="h-4 w-32 rounded bg-slate-200" />
      </div>
      <div className="h-5 w-3/4 rounded bg-slate-200" />
      <div className="h-4 w-1/2 rounded bg-slate-200" />
    </div>
  );
}

/** The newest jobs. Hidden entirely when there is nothing to show. */
export function LatestJobs() {
  const { t } = useTranslation();
  const { data, isLoading, isError } = useQuery({
    queryKey: ["jobs", "latest", LATEST_COUNT],
    queryFn: () => JobsService.getAllJobs({ limit: LATEST_COUNT, offset: 0 }),
    staleTime: 1000 * 60 * 5,
  });

  if (isError || !(isLoading || data?.length)) {
    return null;
  }

  return (
    <section
      aria-labelledby="home-latest"
      className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12"
    >
      <SectionHeading
        accent={t("homepage.latest.titleAccent", "jobs")}
        id="home-latest"
        title={t("homepage.latest.title", "Latest")}
      />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {isLoading
          ? SKELETON_KEYS.map((key) => <JobSkeleton key={key} />)
          : data?.map((job) => <JobCard job={job} key={job.id} />)}
      </div>
      <div className="mt-8 text-center">
        <Link
          className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-primary-900 px-6 font-semibold text-white transition-colors hover:bg-primary-800"
          to="/marketplace/jobs"
        >
          {t("homepage.latest.seeAll", "See all jobs")}
          <ArrowRight aria-hidden="true" className="h-4 w-4" />
        </Link>
      </div>
    </section>
  );
}
