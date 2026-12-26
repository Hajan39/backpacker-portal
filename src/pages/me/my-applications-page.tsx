import { useAuth } from "@contexts/auth/auth-context";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Briefcase } from "lucide-react";
import type React from "react";
import { useTranslation } from "react-i18next";
import { EmptyState } from "@/components/common/empty-state";
import { LoadFailed } from "@/components/common/load-failed";
import { PageLayout } from "@/components/common/page-layout";
import { InviteNudge } from "@/components/invite/invite-nudge";
import { ApplicationsList } from "@/components/jobs/applications-list";
import { SEOHead } from "@/components/seo/seo-head";
import { Button } from "@/components/ui/button";
import { JobsService } from "@/services/jobs/jobs-service";
import { refresh } from "@/settings/refresh";
import type { ApplicationWithDetails } from "@/types/jobs";
import { showError } from "@/utils/toast";

const MyApplicationsPage: React.FC = () => {
  const { t } = useTranslation();
  const { currentUser } = useAuth();
  const queryClient = useQueryClient();

  const {
    data: applications = [],
    isLoading,
    isError,
    refetch,
  } = useQuery<ApplicationWithDetails[], Error>({
    queryKey: ["my-applications", currentUser?.id],
    queryFn: () => {
      if (!currentUser) {
        return Promise.resolve([]);
      }
      return JobsService.getMyApplications(currentUser);
    },
    enabled: Boolean(currentUser),
  });

  const handleWithdraw = async (applicationId: string): Promise<void> => {
    if (!currentUser) {
      return;
    }

    try {
      await JobsService.withdrawApplication(applicationId, currentUser);
      refresh(queryClient, "applications");
    } catch (err) {
      console.error("Failed to withdraw application:", err);
      showError(t("listings.counter.failed"));
    }
  };

  if (!currentUser) {
    return (
      <PageLayout
        title={t("applications.myApplications.title", "My Applications")}
      >
        <EmptyState
          description={t(
            "applications.myApplications.loginRequired",
            "You must be logged in to view your applications"
          )}
          icon={Briefcase}
          title={t("common.authRequired", "Authentication Required")}
        />
      </PageLayout>
    );
  }

  if (isError) {
    return (
      <PageLayout
        title={t("applications.myApplications.title", "My Applications")}
      >
        <LoadFailed onRetry={() => void refetch()} />
      </PageLayout>
    );
  }

  return (
    <PageLayout
      description={t(
        "applications.myApplications.description",
        "Track all your job applications in one place"
      )}
      heroBadge={t("applications.my.badge", "Your Applications")}
      maxWidth="2xl"
      title={t("applications.myApplications.title", "My Applications")}
      useHeroMode={true}
    >
      <SEOHead
        description="Track your job applications."
        noIndex={true}
        title={t("applications.myApplications.title", "My Applications")}
      />
      <div className="mx-auto max-w-4xl">
        {applications?.length === 0 && (
          <Button asChild>
            <Link to="/marketplace/jobs">{t("jobs.error.backToList")}</Link>
          </Button>
        )}
        <ApplicationsList
          applications={applications}
          emptyMessage={t(
            "applications.myApplications.empty",
            "You haven't applied to any jobs yet. Browse job offers to get started!"
          )}
          loading={isLoading}
          onWithdraw={handleWithdraw}
          showActions={true}
          showApplicant={false}
          showJob={true}
        />
        {applications?.some(({ status }) => status === "ACCEPTED") && (
          <InviteNudge />
        )}
      </div>
    </PageLayout>
  );
};

export default MyApplicationsPage;
