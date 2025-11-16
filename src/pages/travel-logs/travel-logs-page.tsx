import { useNavigate } from "@tanstack/react-router";
import { useAuth } from "@/contexts/auth/auth-context";
import { TravelLogsList } from "@/components/travel-logs/travel-logs-list";
import { getPublicTravelLogs } from "@/services/travel-logs/travel-logs-service";
import type { TravelLog } from "@/types/travel-logs";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { PageLayout } from "@/components/common/page-layout";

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
      title="Travel Stories"
      description="Explore adventures and experiences from travelers around the world"
      maxWidth="2xl"
    >
      {currentUser && (
        <div className="mb-6 flex justify-end gap-2">
          <Button
            variant="outline"
            onClick={() => navigate({ to: "/user/travel-logs" })}
          >
            My Stories
          </Button>
          <Button
            onClick={() => navigate({ to: "/travel-logs/create" })}
            className="flex items-center gap-2"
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
        logs={logs}
        loading={loading}
        emptyMessage="No public travel stories yet. Be the first to share!"
      />
    </PageLayout>
  );
};

export default TravelLogsPage;

