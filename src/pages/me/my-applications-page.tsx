import { useAuth } from "@contexts/auth/auth-context";
import { useQuery } from "@tanstack/react-query";
import { Briefcase } from "lucide-react";
import type React from "react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { EmptyState } from "@/components/common/empty-state";
import { PageLayout } from "@/components/common/page-layout";
import { ApplicationsList } from "@/components/jobs/applications-list";
import { JobsService } from "@/services/jobs/jobs-service";
import type { ApplicationWithDetails } from "@/types/jobs";

const MyApplicationsPage: React.FC = () => {
  const { t } = useTranslation();
  const { currentUser } = useAuth();
  const [refreshKey, setRefreshKey] = useState(0);

  const {
    data: applications = [],
    isLoading,
    isError,
  } = useQuery<ApplicationWithDetails[], Error>({
    queryKey: ["my-applications", currentUser?.id, refreshKey],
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
      // Trigger refetch
      setRefreshKey((prev) => prev + 1);
    } catch (err) {
      console.error("Failed to withdraw application:", err);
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
        <EmptyState
          description={t(
            "applications.myApplications.error",
            "Failed to load applications. Please try again."
          )}
          icon={Briefcase}
          title={t("common.error", "Error")}
        />
      </PageLayout>
    );
  }

  return (
    <PageLayout
      description={t(
        "applications.myApplications.description",
        "Track all your job applications in one place"
      )}
      title={t("applications.myApplications.title", "My Applications")}
    >
      <div className="mx-auto max-w-4xl">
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
      </div>
    </PageLayout>
  );
};

export default MyApplicationsPage;
