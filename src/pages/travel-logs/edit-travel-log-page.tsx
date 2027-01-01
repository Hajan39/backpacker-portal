import { useNavigate, useParams } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { LoadingSpinner } from "@/components/common/loading-spinner";
import { Notice } from "@/components/common/notice";
import { PageLayout } from "@/components/common/page-layout";
import { TravelLogForm } from "@/components/forms/travel-logs/travel-log-form";
import { SEOHead } from "@/components/seo/seo-head";
import { ReturnedNote } from "@/components/travel-logs/story-state";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useAuth } from "@/contexts/auth/auth-context";
import { getTravelLogById } from "@/services/travel-logs/travel-logs-service";
import type { TravelLog } from "@/types/travel-logs";

const EditTravelLogPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { currentUser, isSessionReady } = useAuth();
  const { logId } = useParams({ from: "/travel-logs/$logId_/edit" });
  const [log, setLog] = useState<TravelLog | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!currentUser) {
      if (isSessionReady) {
        navigate({ to: "/" });
      }
      return;
    }

    const loadLog = async () => {
      try {
        const data = await getTravelLogById(logId);
        if (!data) {
          setError(t("travelLogs.errors.notFound", "Travel log not found"));
          return;
        }
        if (data.user_id !== currentUser.id) {
          setError(
            t(
              "travelLogs.errors.notOwner",
              "You can only edit your own travel logs"
            )
          );
          return;
        }
        setLog(data);
      } catch (err) {
        console.error(err);
        setError(
          t("travelLogs.errors.loadFailed", "Failed to load travel log")
        );
      } finally {
        setLoading(false);
      }
    };

    loadLog();
  }, [logId, currentUser, navigate, t, isSessionReady]);

  if (loading) {
    return (
      <PageLayout
        maxWidth="lg"
        title={t("travelLogs.edit.title", "Edit Travel Log")}
      >
        <div className="flex items-center justify-center py-12">
          <LoadingSpinner />
        </div>
      </PageLayout>
    );
  }

  if (error || !log) {
    return (
      <PageLayout
        maxWidth="lg"
        title={t("travelLogs.edit.title", "Edit Travel Log")}
      >
        <Notice className="text-center" tone="danger">
          <p className="text-danger">
            {error || t("travelLogs.errors.notFound", "Travel log not found")}
          </p>
          <Button
            className="mt-4"
            onClick={() => navigate({ to: "/user/travel-logs" })}
            variant="outline"
          >
            {t("travelLogs.backToMyLogs", "Back to My Travel Logs")}
          </Button>
        </Notice>
      </PageLayout>
    );
  }

  return (
    <PageLayout
      maxWidth="lg"
      title={t("travelLogs.edit.title", "Edit Travel Log")}
    >
      <SEOHead
        description="Edit your travel story."
        noIndex={true}
        title={t("travelLogs.edit.title", "Edit Travel Log")}
      />
      <Button
        className="-mt-3 mb-2 -ml-4 flex items-center gap-2"
        onClick={() => navigate({ to: "/user/travel-logs" })}
        variant="ghost"
      >
        <ArrowLeft className="h-4 w-4" />
        {t("travelLogs.backToMyLogs", "Back to My Travel Logs")}
      </Button>

      {log.review_note && <ReturnedNote className="mb-4" log={log} />}
      <Card className="gap-0 p-4 sm:p-6">
        <TravelLogForm
          key={log.id}
          log={log}
          onCancel={() => navigate({ to: "/user/travel-logs" })}
          onSuccess={() => navigate({ to: "/user/travel-logs" })}
          userId={log.user_id}
        />
      </Card>
    </PageLayout>
  );
};

export default EditTravelLogPage;
