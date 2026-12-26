import { Link } from "@tanstack/react-router";
import { Calendar, ImageOff, MapPin, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { TravelLog } from "@/types/travel-logs";
import { formatDate } from "@/utils/format-date";

type TravelLogCardProps = {
  log: TravelLog;
  showActions?: boolean;
  onEdit?: (log: TravelLog) => void;
  onDelete?: (log: TravelLog) => void;
};

export function TravelLogCard({
  log,
  showActions = false,
  onEdit,
  onDelete,
}: TravelLogCardProps) {
  const { t } = useTranslation();
  const firstPhoto = log.photos?.[0];

  return (
    <Card
      className="gap-0 overflow-hidden py-0 transition-shadow hover:shadow-md"
      data-testid="travel-log-card"
    >
      {/* Image */}
      <div
        className={cn(
          "aspect-video bg-muted-strong",
          // Without a photo a phone goes straight to the words.
          !firstPhoto && "max-sm:hidden"
        )}
      >
        {firstPhoto ? (
          // biome-ignore lint/correctness/useImageSize: dynamic user photo
          <img
            alt={log.title}
            className="h-full w-full object-cover"
            loading="lazy"
            src={firstPhoto}
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-muted-foreground text-xs">
            <ImageOff aria-hidden="true" className="size-10" />
            {t("travelLogs.card.noPhoto", "No photo")}
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-4">
        {/* Title */}
        <h3 className="mb-2 line-clamp-2 font-semibold text-lg">{log.title}</h3>

        {/* Location */}
        {log.location && (
          <p className="mb-2 flex items-center gap-1.5 text-muted-foreground text-sm">
            <MapPin aria-hidden="true" className="size-4 shrink-0" />
            {log.location}
          </p>
        )}

        {/* Content Preview */}
        {log.content && (
          <p className="mb-3 line-clamp-3 text-muted-foreground text-sm">
            {log.content}
          </p>
        )}

        {/* Date */}
        <p className="mb-3 flex items-center gap-1.5 text-muted-foreground text-xs">
          <Calendar aria-hidden="true" className="size-3.5 shrink-0" />
          {formatDate(log.created_at)}
          {/* Everybody else sees only public stories. */}
          {showActions && (
            <Badge
              className={
                log.visibility === "PUBLIC"
                  ? "bg-success-soft text-success"
                  : "bg-muted text-foreground"
              }
            >
              {log.visibility === "PUBLIC"
                ? t("travelLogs.visibility.public", "Public")
                : t("travelLogs.visibility.private", "Private")}
            </Badge>
          )}
        </p>

        {/* Actions */}
        {showActions ? (
          <div className="flex gap-2">
            {onEdit && (
              <Button
                className="flex-1"
                onClick={() => onEdit(log)}
                type="button"
                variant="outline"
              >
                {t("common.edit", "Edit")}
              </Button>
            )}
            {onDelete && (
              <Button
                aria-label={t("common.delete", "Delete")}
                className="text-danger hover:bg-danger-soft hover:text-danger"
                onClick={() => onDelete(log)}
                size="icon"
                title={t("common.delete", "Delete")}
                type="button"
                variant="ghost"
              >
                <Trash2 aria-hidden="true" className="size-5" />
              </Button>
            )}
          </div>
        ) : (
          <Button asChild className="w-full" variant="outline">
            <Link params={{ logId: log.id }} to="/travel-logs/$logId">
              {t("travelLogs.card.readMore", "Read More")}
            </Link>
          </Button>
        )}
      </div>
    </Card>
  );
}
