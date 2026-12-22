import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { countryFlag } from "@/utils/job-format";
import { recentJobs } from "@/utils/recent-jobs";

/** Jobs opened in this browser. Renders nothing for first-time visitors. */
export function RecentJobs() {
  const { t } = useTranslation();
  const [jobs] = useState(() => recentJobs.read());

  if (jobs.length === 0) {
    return null;
  }

  return (
    <section
      aria-labelledby="recent-jobs"
      className="mx-auto max-w-5xl px-4 py-4 sm:px-6"
    >
      <h2
        className="mb-2 font-semibold text-lg text-slate-900"
        id="recent-jobs"
      >
        {t("jobs.recent.title", "Recently viewed")}
      </h2>
      <ul className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0">
        {jobs.map((job) => (
          <li className="w-60 shrink-0 snap-start" key={job.id}>
            <Link
              className="block h-full rounded-xl border border-slate-200/70 bg-white p-3 shadow-sm hover:border-primary-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
              params={{ jobId: job.id }}
              to="/marketplace/jobs/$jobId"
            >
              <span className="line-clamp-2 break-words font-medium text-slate-900 text-sm">
                {job.title}
              </span>
              <span className="mt-1 block truncate text-slate-600 text-xs">
                {countryFlag(job.country)} {job.location || job.company}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
