import { Link } from "@tanstack/react-router";
import type React from "react";
import { useTranslation } from "react-i18next";
import { FavoriteButton } from "@/components/common/favorite-button";
import { JobPerkBadges } from "@/components/jobs/job-perks";
import { payLabel } from "@/components/jobs/labels";
import type { Job } from "@/types/jobs";
import {
  countryFlag,
  countryName,
  relativeDate,
  sourceName,
} from "@/utils/job-format";
import { getJobPay } from "@/utils/job-pay";

type JobCardProps = {
  job: Job;
};

const CARD_PERKS = 3;

export const JobCard: React.FC<JobCardProps> = ({ job }) => {
  const { t, i18n } = useTranslation();
  const locale = i18n.language;
  const pay = getJobPay(job, locale);
  const posted = relativeDate(job.created_at, locale);
  const source = sourceName(job.source);
  const flag = countryFlag(job.country);
  const place =
    job.location ||
    (job.country ? countryName(job.country, locale) : undefined);

  return (
    <article
      className="relative rounded-2xl border border-border bg-card p-4 shadow-sm transition hover:border-primary-line hover:shadow-lg sm:p-5"
      data-testid="job-card"
    >
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <h3 className="line-clamp-2 break-words font-semibold text-base text-foreground leading-snug sm:text-lg">
            {/* The link covers the whole card. */}
            <Link
              className="after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring"
              params={{ jobId: job.id }}
              to="/marketplace/jobs/$jobId"
            >
              {job.title}
            </Link>
          </h3>
          {job.company && (
            <p className="mt-0.5 truncate text-muted-foreground text-sm">
              {job.company}
            </p>
          )}
        </div>
        <FavoriteButton
          className="-mt-2 -mr-2 relative z-10"
          itemId={job.id}
          itemType="job"
        />
      </div>

      {place && (
        <p className="mt-2 flex min-w-0 gap-1.5 text-foreground text-sm">
          {flag && (
            <span
              aria-label={countryName(job.country ?? "", locale)}
              role="img"
            >
              {flag}
            </span>
          )}
          <span className="truncate">{place}</span>
        </p>
      )}

      {pay && (
        <p className="mt-1 font-bold text-base text-foreground">
          {payLabel(t, pay)}
        </p>
      )}

      <div className="mt-2 empty:hidden">
        <JobPerkBadges job={job} limit={CARD_PERKS} />
      </div>

      {(posted || source) && (
        <p className="mt-3 text-muted-foreground text-xs">
          {[posted, source && t("jobs.card.via", "via {{source}}", { source })]
            .filter(Boolean)
            .join(" · ")}
        </p>
      )}
    </article>
  );
};
