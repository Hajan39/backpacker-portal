import { Link } from "@tanstack/react-router";
import { Pencil, ThumbsUp, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  cardLinkClass,
  clickableCardClass,
} from "@/components/common/clickable-card";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { Rating } from "@/services/travel-logs/ratings-service";
import type { TravelLog } from "@/types/travel-logs";
import { formatDate } from "@/utils/format-date";
import { ReturnedNote, StoryState } from "./story-state";

type MyStoriesListProps = {
  logs: TravelLog[];
  ratings?: Record<string, Rating>;
  onDelete: (log: TravelLog) => void;
};

/** What a member wrote, with where each text stands. */
export function MyStoriesList({ logs, ratings, onDelete }: MyStoriesListProps) {
  const { t } = useTranslation();
  return (
    <ul className="space-y-3">
      {logs.map((log) => (
        <li key={log.id}>
          <Card
            className={cn("gap-3 p-4", clickableCardClass)}
            data-testid="travel-log-card"
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0 space-y-2">
                <h2 className="wrap-anywhere font-semibold text-lg">
                  <Link
                    className={cardLinkClass}
                    params={{ logId: log.id }}
                    to="/travel-logs/$logId"
                  >
                    {log.title}
                  </Link>
                </h2>
                <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-muted-foreground text-sm">
                  <StoryState log={log} />
                  <span>{t(`travelLogs.kind.${log.kind}`)}</span>
                  <span>{formatDate(log.created_at)}</span>
                  {log.visibility === "PUBLIC" && (
                    <span className="inline-flex items-center gap-1.5">
                      <ThumbsUp aria-hidden="true" className="size-4" />
                      <span className="sr-only">
                        {t("travelLogs.rating.up")}
                      </span>
                      {ratings?.[log.id]?.up ?? 0}
                    </span>
                  )}
                </p>
              </div>
              <div className="relative z-10 flex shrink-0 gap-2">
                <Button asChild variant="outline">
                  <Link
                    params={{ logId: log.id }}
                    to="/travel-logs/$logId/edit"
                  >
                    <Pencil aria-hidden="true" className="mr-2 size-4" />
                    {t("common.edit")}
                  </Link>
                </Button>
                <Button
                  aria-label={`${t("common.delete")}: ${log.title}`}
                  className="size-11"
                  onClick={() => onDelete(log)}
                  size="icon"
                  title={t("common.delete")}
                  type="button"
                  variant="ghost"
                >
                  <Trash2 aria-hidden="true" className="size-5 text-danger" />
                </Button>
              </div>
            </div>
            {log.review_note && <ReturnedNote log={log} />}
          </Card>
        </li>
      ))}
    </ul>
  );
}
