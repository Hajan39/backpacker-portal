import { useNavigate } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { PageLayout } from "@/components/common/page-layout";
import { TravelLogsList } from "@/components/travel-logs/travel-logs-list";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/auth/auth-context";
import { getPublicTravelLogs } from "@/services/travel-logs/travel-logs-service";
import type { TravelLog } from "@/types/travel-logs";

const TravelLogsPage: React.FC = () => {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const [logs, setLogs] = useState<TravelLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadLogs = async () => {
      try {
        const data = await getPublicTravelLogs();
        setLogs(data);
      } catch (err) {
        console.error("Error loading travel logs:", err);
        setError(
          err instanceof Error ? err.message : "Failed to load travel logs"
        );
      } finally {
        setLoading(false);
      }
    };

    loadLogs();
  }, []);

  return (
    <PageLayout
      description="Explore adventures and experiences from travelers around the world"
      maxWidth="2xl"
      title="Travel Stories"
    >
      {currentUser && (
        <div className="mb-6 flex justify-end gap-2">
          <Button
            onClick={() => navigate({ to: "/user/travel-logs" })}
            variant="outline"
          >
            My Stories
          </Button>
          <Button
            className="flex items-center gap-2"
            onClick={() => navigate({ to: "/travel-logs/create" })}
          >
            <Plus className="h-5 w-5" />
            Share Story
          </Button>
        </div>
      )}

      {error && (
        <div className="mb-4 rounded-lg bg-red-50 p-4 text-red-800">
          {error}
        </div>
      )}

      <TravelLogsList
        emptyMessage="No public travel stories yet. Be the first to share!"
        loading={loading}
        logs={logs}
      />
    </PageLayout>
  );
};

export default TravelLogsPage;
