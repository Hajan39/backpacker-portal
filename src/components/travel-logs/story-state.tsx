import { useTranslation } from "react-i18next";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { TravelLog } from "@/types/travel-logs";

/** Where the story stands. Only its author sees anything but public ones. */
export function StoryState({ log }: { log: TravelLog }) {
  const { t } = useTranslation();
  if (log.visibility === "PUBLIC") {
    return (
      <Badge className="bg-success-soft text-success">
        {t("travelLogs.visibility.public")}
      </Badge>
    );
  }
  if (log.visibility === "WAITING" || log.review_note) {
    return (
      <Badge className="bg-warning-soft text-warning">
        {t(
          log.visibility === "WAITING"
            ? "travelLogs.visibility.waiting"
            : "travelLogs.visibility.returned"
        )}
      </Badge>
    );
  }
  return (
    <Badge className="bg-muted text-foreground">
      {t("travelLogs.visibility.private")}
    </Badge>
  );
}

export function ReturnedNote({
  log,
  className,
}: {
  log: TravelLog;
  className?: string;
}) {
  const { t } = useTranslation();
  return (
    <p
      className={cn(
        "wrap-anywhere rounded-lg bg-warning-soft p-3 text-sm text-warning",
        className
      )}
    >
      {t("travelLogs.returned", { reason: log.review_note })}
    </p>
  );
}
