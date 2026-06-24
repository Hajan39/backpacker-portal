import { useNavigate } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { PageLayout } from "@/components/common/page-layout";
import { SEOHead } from "@/components/seo/seo-head";
import { TravelLogsList } from "@/components/travel-logs/travel-logs-list";
import { ConfirmDialog } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/auth/auth-context";
import { useConfirmDialog } from "@/hooks/use-dialog";
import {
  deleteTravelLog,
  getMyTravelLogs,
} from "@/services/travel-logs/travel-logs-service";
import type { TravelLog } from "@/types/travel-logs";
import { showError, showSuccess } from "@/utils/toast";

const MyTravelLogsPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const [logs, setLogs] = useState<TravelLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const confirm = useConfirmDialog();

  useEffect(() => {
    const loadLogs = async () => {
      if (!currentUser) {
        setLoading(false);
        return;
      }

      try {
        const data = await getMyTravelLogs(currentUser.id);
        setLogs(data);
      } catch (err) {
        console.error("Error loading travel logs:", err);
        setError(
          err instanceof Error
            ? err.message
            : t(
                "travelLogs.errors.loadListFailed",
                "Failed to load travel logs"
              )
        );
      } finally {
        setLoading(false);
      }
    };

    loadLogs();
  }, [currentUser, t]);

  const handleEdit = (log: TravelLog) => {
    navigate({ to: "/travel-logs/$logId/edit", params: { logId: log.id } });
  };

  const handleDelete = (log: TravelLog) => {
    confirm.setConfirmData({
      title: t("travelLogs.delete.title", "Delete travel log?"),
      description: t(
        "travelLogs.delete.description",
        "Are you sure you want to delete this travel log? This action cannot be undone."
      ),
      variant: "destructive",
      confirmText: t("common.delete", "Delete"),
      onConfirm: async () => {
        try {
          await deleteTravelLog(log.id);
          setLogs((prev) => prev.filter((l) => l.id !== log.id));
          showSuccess(
            t("travelLogs.delete.success", "Travel log deleted successfully")
          );
        } catch (err) {
          console.error("Error deleting travel log:", err);
          showError(
            err instanceof Error
              ? err.message
              : t("travelLogs.delete.error", "Failed to delete travel log")
          );
        }
      },
    });
    confirm.openDialog();
  };

  if (!currentUser) {
    return (
      <PageLayout title={t("travelLogs.myTravelStories", "My Travel Stories")}>
        <p className="text-center text-gray-500">
          {t(
            "travelLogs.loginToView",
            "Please log in to view your travel stories"
          )}
        </p>
      </PageLayout>
    );
  }

  return (
    <PageLayout
      maxWidth="2xl"
      title={t("travelLogs.myTravelStories", "My Travel Stories")}
    >
      <SEOHead
        description="Manage your travel stories."
        noIndex={true}
        title="My Travel Logs"
      />
      <div className="mb-6 flex justify-end">
        <Button
          className="flex items-center gap-2"
          onClick={() => navigate({ to: "/travel-logs/create" })}
        >
          <Plus className="h-5 w-5" />
          {t("travelLogs.shareStory", "Share Story")}
        </Button>
      </div>

      {error && (
        <div className="mb-4 rounded-lg bg-red-50 p-4 text-red-800">
          {error}
        </div>
      )}

      <TravelLogsList
        emptyMessage={t(
          "travelLogs.emptyMyLogs",
          "You haven't shared any travel stories yet. Share your first adventure!"
        )}
        loading={loading}
        logs={logs}
        onDelete={handleDelete}
        onEdit={handleEdit}
        showActions
      />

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
