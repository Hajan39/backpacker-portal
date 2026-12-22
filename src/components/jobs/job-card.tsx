import { Link } from "@tanstack/react-router";
import dayjs from "dayjs";
import type React from "react";
import { FavoriteButton } from "@/components/common/favorite-button";
import { PriceWithFrequency } from "@/components/common/price-display";
import type { Job } from "@/types/jobs";
import type { CurrencyCode } from "@/utils/currency";
import { useTranslation } from "@/utils/i18n-helpers";

// Constants for magic numbers
const DAYS_IN_WEEK = 7;

type JobCardProps = {
  job: Job;
};

export const JobCard: React.FC<JobCardProps> = ({ job }) => {
  const { t, i18n } = useTranslation();

  const isNewJob = (() => {
    try {
      const createdDate = job.created_at ? dayjs(job.created_at) : null;
      if (!createdDate) {
        return false;
      }
      return dayjs().diff(createdDate, "day") < DAYS_IN_WEEK;
    } catch {
      return false;
    }
  })();

  return (
    <Link
      className="group hover:-translate-y-0.5 block cursor-pointer rounded-2xl border border-slate-200/70 bg-white p-4 shadow-sm transition duration-200 hover:border-primary-200 hover:shadow-lg sm:p-5"
      data-testid="job-card"
      params={{ jobId: job.id }}
      to="/marketplace/jobs/$jobId"
    >
      <div className="flex items-start justify-between gap-4">
        {/* Left: Main info */}
        <div className="min-w-0 flex-1">
          {/* Company avatar */}
          <div className="mb-2 flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary-900 font-semibold text-sm text-white">
              {job.company?.charAt(0)?.toUpperCase() || "?"}
            </div>
            <p className="truncate font-medium text-gray-600 text-sm">
              {job.company}
            </p>
          </div>
          <div className="mb-1 flex items-center gap-2">
            <h3 className="line-clamp-2 font-semibold text-gray-900 text-lg">
              {job.title}
            </h3>
            {isNewJob && (
              <span className="rounded-full bg-emerald-100 px-2 py-0.5 font-semibold text-emerald-700 text-xs">
                {t("jobs.badge.new", "NEW")}
              </span>
            )}
          </div>

          {/* Key decision factors */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-gray-700 text-sm">
            <span className="flex items-center gap-1">
              <svg
                className="size-4 text-gray-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <title>Location</title>
                <path
                  d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                />
                <path
                  d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                />
              </svg>
              {job.location}
            </span>
            <span className="flex items-center gap-1">
              <svg
                className="size-4 text-gray-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <title>Duration</title>
                <path
                  d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                />
              </svg>
              {job.duration}
            </span>
            {job.accommodation && (
              <span className="flex items-center gap-1 font-medium text-primary-600">
                <svg
                  className="size-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <title>Accommodation</title>
                  <path
                    d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                  />
                </svg>
                {t("jobs.accommodationIncluded", "Accommodation")}
              </span>
            )}
          </div>
        </div>

        {/* Right: Salary */}
        <div className="flex shrink-0 items-center gap-3">
          <div className="text-right">
            {job.salary_amount && job.salary_currency ? (
              <PriceWithFrequency
                amount={job.salary_amount}
                className="font-bold text-gray-900 text-xl"
                currency={job.salary_currency as CurrencyCode}
                frequency={job.salary_frequency || undefined}
                locale={i18n.language}
              />
            ) : (
              <div className="font-bold text-gray-900 text-xl">
                {job.salary}
              </div>
            )}
            <div className="text-gray-500 text-xs">
              {t(`jobs.filters.categories.${job.category}`, job.category)}
            </div>
          </div>
          <FavoriteButton itemId={job.id} itemType="job" />
          <svg
            className="size-5 text-gray-400 transition-transform group-hover:translate-x-1"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <title>{t("marketplace.map.viewDetails")}</title>
            <path
              d="M9 5l7 7-7 7"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
            />
          </svg>
        </div>
      </div>
    </Link>
  );
};
