import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { NotebookPen, Plus } from "lucide-react";
import { useTranslation } from "react-i18next";
import { EmptyState } from "@/components/common/empty-state";
import { ListItemSkeleton } from "@/components/common/list-skeletons";
import { LoadFailed } from "@/components/common/load-failed";
import { PageLayout } from "@/components/common/page-layout";
import { SEOHead } from "@/components/seo/seo-head";
import { MyStoriesList } from "@/components/travel-logs/my-stories-list";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useAuth } from "@/contexts/auth/auth-context";
import { useConfirmDialog } from "@/hooks/use-dialog";
import { getRatings } from "@/services/travel-logs/ratings-service";
import {
  deleteTravelLog,
  getMyTravelLogs,
} from "@/services/travel-logs/travel-logs-service";
import { refresh } from "@/settings/refresh";
import type { TravelLog } from "@/types/travel-logs";
import { showError, showSuccess } from "@/utils/toast";

const MyTravelLogsPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { currentUser } = useAuth();
  const confirm = useConfirmDialog();
  const userId = currentUser?.id ?? "";
  const { data, isError, refetch } = useQuery({
    queryKey: ["travel-log", "mine", userId],
    queryFn: () => getMyTravelLogs(userId),
    enabled: Boolean(userId),
  });
  const published = (data ?? [])
    .filter(({ visibility }) => visibility === "PUBLIC")
    .map(({ id }) => id);
  // The list is complete without the numbers, so it does not wait for them.
  const { data: ratings } = useQuery({
    queryKey: ["travel-log", "mine", "ratings", published],
    queryFn: () => getRatings(published),
    enabled: published.length > 0,
  });

  const handleDelete = (log: TravelLog) => {
    confirm.setConfirmData({
      title: t("travelLogs.delete.title"),
      description: t("travelLogs.delete.description"),
      variant: "destructive",
      confirmLabel: t("common.delete"),
      onConfirm: async () => {
        try {
          await deleteTravelLog(log.id);
          refresh(queryClient, "stories");
          showSuccess(t("travelLogs.delete.success"));
        } catch {
          showError(t("travelLogs.delete.error"));
        }
      },
    });
    confirm.openDialog();
  };

  let list = <ListItemSkeleton height="h-28" />;
  if (isError) {
    list = <LoadFailed onRetry={() => void refetch()} />;
  } else if (data?.length === 0) {
    list = (
      <EmptyState
        action={{
          label: t("travelLogs.write"),
          onClick: () => navigate({ to: "/travel-logs/create" }),
        }}
        icon={NotebookPen}
        title={t("travelLogs.emptyMyLogs")}
      />
    );
  } else if (data) {
    list = (
      <MyStoriesList logs={data} onDelete={handleDelete} ratings={ratings} />
    );
  }

  return (
    <PageLayout
      action={
        <Button asChild>
          <Link to="/travel-logs/create">
            <Plus aria-hidden="true" className="mr-2 size-4" />
            {t("travelLogs.write")}
          </Link>
        </Button>
      }
      maxWidth="2xl"
      title={t("travelLogs.myTravelStories")}
      useHeroMode={true}
    >
      <SEOHead
        description={t("travelLogs.myTravelStories")}
        noIndex={true}
        title={t("travelLogs.myTravelStories")}
      />
      {list}
      {confirm.confirmData && (
        <ConfirmDialog
          onOpenChange={confirm.closeDialog}
          open={confirm.isOpen}
          {...confirm.confirmData}
        />
      )}
    </PageLayout>
  );
};

export default MyTravelLogsPage;
