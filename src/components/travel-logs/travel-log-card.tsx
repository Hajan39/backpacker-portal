import { Link } from "@tanstack/react-router";
import { Calendar, ImageOff, MapPin } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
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
      className="overflow-hidden transition-shadow hover:shadow-lg"
      data-testid="travel-log-card"
    >
      {/* Image */}
      <div className="relative aspect-video bg-muted-strong">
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

        {/* Visibility Badge */}
        <div className="absolute top-2 right-2">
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
        </div>
      </div>

      {/* Content */}
      <div className="p-4">
        {/* Title */}
        <h3 className="mb-2 line-clamp-1 font-semibold text-lg">{log.title}</h3>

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
        </p>

        {/* Actions */}
        {showActions ? (
          <div className="flex gap-2">
            {onEdit && (
              <button
                className="flex-1 rounded bg-primary px-3 py-2 text-sm text-white hover:bg-primary-hover"
                onClick={() => onEdit(log)}
                type="button"
              >
                {t("common.edit", "Edit")}
              </button>
            )}
            {onDelete && (
              <button
                className="rounded bg-danger px-3 py-2 text-sm text-white hover:bg-danger-hover"
                onClick={() => onDelete(log)}
                type="button"
              >
                {t("common.delete", "Delete")}
              </button>
            )}
          </div>
        ) : (
          <Link
            className="block rounded bg-primary px-4 py-2 text-center text-white hover:bg-primary-hover"
            params={{ logId: log.id }}
            to="/travel-logs/$logId"
          >
            {t("travelLogs.card.readMore", "Read More")}
          </Link>
        )}
      </div>
    </Card>
  );
}
