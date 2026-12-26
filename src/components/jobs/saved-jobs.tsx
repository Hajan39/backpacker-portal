import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Heart } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { JobCard } from "@/components/jobs/job-card";
import { JobCardSkeletons } from "@/components/jobs/job-card-skeleton";
import { SourceCredits } from "@/components/jobs/source-credits";
import { requestAuth } from "@/components/layout/auth-events";
import { SEOHead } from "@/components/seo/seo-head";
import { useAuth } from "@/contexts/auth/auth-context";
import {
  useAccountFavorites,
  useGuestSavedJobIds,
} from "@/hooks/use-favorites";
import { JobsService } from "@/services/jobs/jobs-service";
import { JOBS_PATH } from "@/utils/job-search";
import { removeSavedJobs } from "@/utils/saved-jobs-storage";

const isExpired = (validUntil: string | null): boolean =>
  Boolean(validUntil) &&
  (validUntil as string) < new Date().toISOString().slice(0, 10);

/** Saved jobs: from this browser for guests, from the account otherwise. */
export function SavedJobs() {
  const { t } = useTranslation();
  const { currentUser, loading: authLoading } = useAuth();
  const guestIds = useGuestSavedJobIds();
  const account = useAccountFavorites();
  const [gone, setGone] = useState(0);

  const ids = currentUser
    ? (account.data ?? [])
        .filter((item) => item.item_type === "job")
        .map((item) => item.item_id)
    : guestIds;

  const jobs = useQuery({
    queryKey: ["saved-jobs", [...ids].sort()],
    queryFn: async () => {
      const rows = await JobsService.getJobsByIds(ids);
      const live = rows.filter((job) => !isExpired(job.valid_until));
      const liveIds = new Set(live.map((job) => job.id));
      return { live, missing: ids.filter((id) => !liveIds.has(id)) };
    },
    enabled: !authLoading && ids.length > 0,
    placeholderData: (previous) => previous,
  });

  const missing = jobs.data?.missing;
  const isPlaceholder = jobs.isPlaceholderData;
  useEffect(() => {
    if (!missing?.length || isPlaceholder) {
      return;
    }
    if (currentUser) {
      setGone(missing.length);
    } else {
      // Guests: forget the dead ones, but keep telling how many went.
      setGone((count) => count + missing.length);
      removeSavedJobs(missing);
    }
  }, [missing, isPlaceholder, currentUser]);

  // Keep the order the jobs were saved in, and react to hearts at once.
  const byId = new Map(jobs.data?.live.map((job) => [job.id, job]));
  const shown = ids.flatMap((id) => byId.get(id) ?? []);
  const loading =
    authLoading ||
    (Boolean(currentUser) && account.isLoading) ||
    (ids.length > 0 && jobs.isLoading);

  return (
    <div className="min-h-screen bg-page-wash pt-6 pb-12">
      <SEOHead
        description="Jobs you saved."
        noIndex={true}
        title={t("jobs.saved.title", "Saved jobs")}
      />
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <h1 className="font-semibold text-2xl text-foreground sm:text-3xl">
          {t("jobs.saved.title", "Saved jobs")}
        </h1>

        {!(currentUser || authLoading) && (
          <div className="mt-4 rounded-2xl border border-primary-line bg-primary-soft p-4">
            <p className="text-foreground text-sm">
              {t(
                "jobs.saved.guestNote",
                "These jobs are saved in this browser only. Sign in to keep them and see them on your other devices."
              )}
            </p>
            <button
              className="mt-3 min-h-11 rounded-xl bg-primary px-5 font-semibold text-sm text-white hover:bg-primary-hover"
              onClick={() => requestAuth({ next: "/saved" })}
              type="button"
            >
              {t("jobs.saved.signIn", "Sign in to keep them")}
            </button>
          </div>
        )}

        {gone > 0 && (
          <output className="mt-4 block rounded-xl border border-warning-line bg-warning-soft p-3 text-sm text-warning">
            {t("jobs.saved.gone", "No longer available: {{count}}", {
              count: gone,
            })}
          </output>
        )}

        {(jobs.isError || account.isError) && (
          <p className="mt-4 text-danger" role="alert">
            {t(
              "jobs.saved.loadError",
              "Your saved jobs could not be loaded. Please try again."
            )}
          </p>
        )}

        <SourceCredits jobs={shown} />

        <div className="mt-4 space-y-3">
          {loading && <JobCardSkeletons count={3} />}
          {!loading && shown.map((job) => <JobCard job={job} key={job.id} />)}
        </div>

        {!(loading || jobs.isError || account.isError) &&
          shown.length === 0 && (
            <div className="py-12 text-center">
              <Heart
                aria-hidden="true"
                className="mx-auto mb-3 size-10 text-muted-foreground"
              />
              <p className="text-foreground">
                {t(
                  "jobs.saved.empty",
                  "No saved jobs yet. Tap the heart on a job to keep it here."
                )}
              </p>
              <a
                className="mt-4 inline-flex min-h-11 items-center rounded-xl bg-primary px-5 font-semibold text-sm text-white"
                href={JOBS_PATH}
              >
                {t("jobs.error.backToList", "Browse all jobs")}
              </a>
            </div>
          )}

        {currentUser && (
          <p className="mt-6 text-center">
            <Link
              className="inline-flex min-h-11 items-center font-medium text-primary underline underline-offset-2"
              to="/me/favorites"
            >
              {t("jobs.saved.listings", "Saved marketplace listings")}
            </Link>
          </p>
        )}
      </div>
    </div>
  );
}
