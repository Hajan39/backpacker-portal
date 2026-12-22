import { JobsService } from "@services/jobs/jobs-service";
import { SkeletonCard } from "@ui/skeleton";
import dayjs from "dayjs";
import { Briefcase, Building, Clock, DollarSign, MapPin } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { PriceWithFrequency } from "@/components/common/price-display";
import { useAsyncErrorHandler } from "@/hooks/use-error-handler";
import type { Job, JobFilters } from "@/types/jobs";
import type { CurrencyCode } from "@/utils/currency";
import { useTranslation } from "@/utils/i18n-helpers";
import VirtualList from "../layout/virtual-list";

type VirtualJobsListProps = {
  filters?: JobFilters;
  onJobClick?: (job: Job) => void;
  className?: string;
};

const VirtualJobsList: React.FC<VirtualJobsListProps> = ({
  filters = {},
  onJobClick,
  className = "",
}) => {
  const { t, i18n } = useTranslation();
  const { withErrorHandling } = useAsyncErrorHandler();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);

  // Virtual scrolling configuration
  const ITEM_HEIGHT = 120; // Height of each job card
  const CONTAINER_HEIGHT = 600; // Height of the visible container

  // Constants for magic numbers
  const MAX_TAGS_TO_SHOW = 3;
  const SKELETON_ITEMS_COUNT = 5;

  const loadJobs = useCallback(async () => {
    setLoading(true);
    const result = await withErrorHandling(
      () => JobsService.getAllJobs(filters),
      {
        errorTitle: "Failed to load jobs",
        fallbackMessage: "Please try again",
        context: { component: "VirtualJobsList", action: "loadJobs", filters },
      }
    );

    if (result) {
      setJobs(result);
    }
    setLoading(false);
  }, [filters, withErrorHandling]);

  useEffect(() => {
    loadJobs();
  }, [loadJobs]);

  const handleJobClick = useCallback(
    (job: Job) => {
      onJobClick?.(job);
    },
    [onJobClick]
  );

  const renderJobItem = useCallback(
    (job: Job) => (
      <button
        className="w-full cursor-pointer rounded-lg border border-primary-200 bg-white p-4 text-left transition-shadow hover:border-primary-300 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2"
        onClick={() => handleJobClick(job)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            handleJobClick(job);
          }
        }}
        type="button"
      >
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <div className="mb-2 flex items-center gap-2">
              <Briefcase className="h-4 w-4 text-primary-600" />
              <h3 className="line-clamp-1 font-semibold text-lg text-primary-800">
                {job.title}
              </h3>
              {job.accommodation && (
                <span className="inline-flex items-center rounded-full bg-green-100 px-2 py-1 font-medium text-green-800 text-xs">
                  {t("jobs.accommodation", "Accommodation")}
                </span>
              )}
            </div>

            <div className="mb-2 flex items-center gap-4 text-primary-700 text-sm">
              <div className="flex items-center gap-1">
                <Building className="h-4 w-4" />
                <span>{job.company}</span>
              </div>
              {job.location && (
                <div className="flex items-center gap-1">
                  <MapPin className="h-4 w-4" />
                  <span>{job.location}</span>
                </div>
              )}
              {job.duration && (
                <div className="flex items-center gap-1">
                  <Clock className="h-4 w-4" />
                  <span>{job.duration}</span>
                </div>
              )}
            </div>

            {Boolean(job.salary_amount || job.salary) && (
              <div className="mb-2 flex items-center gap-1 text-primary-700 text-sm">
                <DollarSign className="h-4 w-4" />
                {job.salary_amount && job.salary_currency ? (
                  <PriceWithFrequency
                    amount={job.salary_amount}
                    currency={job.salary_currency as CurrencyCode}
                    frequency={job.salary_frequency || undefined}
                    locale={i18n.resolvedLanguage}
                  />
                ) : (
                  <span>{job.salary}</span>
                )}
              </div>
            )}

            {job.description && (
              <p className="line-clamp-2 text-primary-700 text-sm">
                {job.description}
              </p>
            )}

            {job.tags && job.tags.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {job.tags.slice(0, MAX_TAGS_TO_SHOW).map((tag) => (
                  <span
                    className="inline-flex items-center rounded-full bg-gray-100 px-2 py-1 font-medium text-gray-800 text-xs"
                    key={tag}
                  >
                    {tag}
                  </span>
                ))}
                {job.tags.length > MAX_TAGS_TO_SHOW && (
                  <span className="inline-flex items-center rounded-full bg-gray-100 px-2 py-1 font-medium text-gray-800 text-xs">
                    +{job.tags.length - MAX_TAGS_TO_SHOW}{" "}
                    {t("jobs.moreTags", "more")}
                  </span>
                )}
              </div>
            )}

            <div className="mt-3 flex items-center justify-between text-gray-500 text-sm">
              <div className="flex items-center gap-2">
                <span>
                  {t("jobs.postedBy", "Posted by")}{" "}
                  {job.author_id || t("jobs.author.anonymous", "Anonymous")}
                </span>
              </div>
              <span>
                {job.created_at
                  ? dayjs(job.created_at).format("DD.MM.YYYY")
                  : ""}
              </span>
            </div>
          </div>
        </div>
      </button>
    ),
    [handleJobClick, t, i18n.resolvedLanguage]
  );

  if (loading) {
    return (
      <div className="space-y-4">
        {Array.from({ length: SKELETON_ITEMS_COUNT }).map((_, index) => (
          <SkeletonCard key={`skeleton-${index}-${Math.random()}`} />
        ))}
      </div>
    );
  }

  if (jobs.length === 0) {
    return (
      <div className="py-12 text-center">
        <Briefcase className="mx-auto h-12 w-12 text-gray-400" />
        <h3 className="mt-2 font-medium text-gray-900 text-sm">
          {t("jobs.noJobsFound", "No jobs found")}
        </h3>
        <p className="mt-1 text-gray-500 text-sm">
          {t("jobs.noJobsDescription", "Try adjusting your search or filters")}
        </p>
      </div>
    );
  }

  return (
    <div className={className}>
      {/* Performance info */}
      <div className="mb-4 text-gray-500 text-sm">
        {t(
          "jobs.performance.info",
          "Showing {{count}} jobs with virtual scrolling optimization",
          { count: jobs.length }
        )}
      </div>

      {/* Virtual List */}
      <VirtualList
        className="rounded-lg border border-gray-200"
        containerHeight={CONTAINER_HEIGHT}
        itemHeight={ITEM_HEIGHT}
        items={jobs}
        overscan={5}
        renderItem={renderJobItem}
      />
    </div>
  );
};

export default VirtualJobsList;
