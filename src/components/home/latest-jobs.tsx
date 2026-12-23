import { useQuery } from "@tanstack/react-query";
import { ArrowRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { SectionHeading } from "@/components/home/section-heading";
import { JobCard } from "@/components/jobs/job-card";
import { JobCardSkeletons } from "@/components/jobs/job-card-skeleton";
import { JobsLink } from "@/components/jobs/jobs-link";
import { SourceCredits } from "@/components/jobs/source-credits";
import { JobsService } from "@/services/jobs/jobs-service";

const LATEST_COUNT = 6;

/** Recent jobs that suit travellers. Hidden entirely when there is nothing to show. */
export function LatestJobs() {
  const { t } = useTranslation();
  const { data, isLoading, isError } = useQuery({
    queryKey: ["jobs", "picks", LATEST_COUNT],
    queryFn: () => JobsService.getTravellerPicks(LATEST_COUNT),
    staleTime: 1000 * 60 * 5,
  });

  if (isError || !(isLoading || data?.length)) {
    return null;
  }

  return (
    <section
      aria-labelledby="home-latest"
      className="mx-auto max-w-5xl px-4 py-8 sm:px-6"
    >
      <SectionHeading
        accent={t("homepage.latest.titleAccent", "for travellers")}
        id="home-latest"
        title={t("homepage.latest.title", "Recent jobs")}
      />
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {isLoading ? (
          <JobCardSkeletons count={LATEST_COUNT} />
        ) : (
          data?.map((job) => <JobCard job={job} key={job.id} />)
        )}
      </div>
      <SourceCredits jobs={data ?? []} />
      <div className="mt-6 text-center">
        <JobsLink
          className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-primary-900 px-6 font-semibold text-white transition-colors hover:bg-primary-800"
          search={{}}
        >
          {t("homepage.latest.seeAll", "See all jobs")}
          <ArrowRight aria-hidden="true" className="size-4" />
        </JobsLink>
      </div>
    </section>
  );
}
