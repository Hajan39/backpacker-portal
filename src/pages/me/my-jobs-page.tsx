import { useAuth } from "@contexts/auth/auth-context";
import { JobsService } from "@services/jobs/jobs-service";
import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { Briefcase, Calendar, DollarSign, Plus, Users } from "lucide-react";
import type React from "react";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { EmptyState } from "@/components/common/empty-state";
import { LoadingSpinner } from "@/components/common/loading-spinner";
import { PageLayout } from "@/components/common/page-layout";
import { Button } from "@/components/ui/button";
import type { Job } from "@/types/jobs";
import { MyJobsPageSEO } from "../../components/seo/seo-wrapper";

const MyJobsPage: React.FC = () => {
  const { t } = useTranslation();
  const { currentUser, isSessionReady } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (isSessionReady && !currentUser) {
      navigate({ to: "/" });
    }
  }, [currentUser, isSessionReady, navigate]);

  const {
    data: jobs = [],
    isLoading: loading,
    isError,
    error,
    refetch,
  } = useQuery<Job[], Error>({
    queryKey: ["my-jobs", currentUser?.id],
    queryFn: () => JobsService.getMyJobs(currentUser!),
    enabled: isSessionReady && !!currentUser,
  });

  if (!currentUser) {
    return null;
  }

  return (
    <MyJobsPageSEO>
      <PageLayout
        description={t(
          "jobs.my.description",
          "Manage your job offers and applications"
        )}
        heroAnimatedIcons={[
          {
            icon: Briefcase,
            position: "left-10 top-10",
            animation: "float-slow",
          },
          {
            icon: DollarSign,
            position: "right-20 top-20",
            animation: "float-delayed",
          },
          { icon: Users, position: "left-20 bottom-20", animation: "float" },
          {
            icon: Calendar,
            position: "right-10 bottom-10",
            animation: "float-slow",
          },
        ]}
        heroBadge={t("jobs.my.badge", "Your Dashboard")}
        maxWidth="2xl"
        title={t("jobs.my.title", "My Job Offers")}
        useHeroMode={true}
      >
        {/* Header with Create Button */}
        <div className="mb-6 flex items-center justify-end">
          <Button
            className="flex items-center gap-2"
            onClick={() => navigate({ to: "/me/jobs/create" })}
          >
            <Plus className="h-5 w-5" />
            {t("jobs.create.new", "Create Offer")}
          </Button>
        </div>

        {/* Error State */}
        {isError && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-4 text-red-800">
            {(error as Error)?.message ||
              t("common.error", "Something went wrong")}
            <button
              className="ml-3 underline"
              onClick={() => refetch()}
              type="button"
            >
              {t("common.retry", "Retry")}
            </button>
          </div>
        )}

        {/* Loading State */}
        {loading && (
          <div className="flex items-center justify-center py-12">
            <LoadingSpinner />
            <span className="ml-3 text-gray-600">
              {t("common.loading", "Loading...")}
            </span>
          </div>
        )}

        {/* Content */}
        {!loading &&
          (jobs.length === 0 ? (
            <EmptyState
              action={{
                label: t("jobs.create.new", "Create Offer"),
                onClick: () => navigate({ to: "/me/jobs/create" }),
              }}
              description={t(
                "jobs.my.empty",
                "You don't have any job offers yet."
              )}
              icon={Briefcase}
              title={t("jobs.my.emptyTitle", "No job offers")}
            />
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {jobs.map((job) => (
                <div
                  className="rounded-lg border bg-white p-4 shadow-sm transition-shadow hover:shadow-md"
                  key={job.id}
                >
                  <div className="mb-1 font-medium text-lg">{job.title}</div>
                  <div className="text-gray-600 text-sm">
                    {job.company} • {job.location}
                  </div>
                  <div className="mt-3 flex items-center gap-3">
                    <Link
                      className="inline-flex items-center rounded-md bg-primary-600 px-3 py-1.5 text-sm text-white hover:bg-primary-700"
                      params={{ id: job.id }}
                      to="/me/jobs/$id"
                    >
                      {t("common.edit", "Edit")}
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          ))}
      </PageLayout>
    </MyJobsPageSEO>
  );
};

export default MyJobsPage;
