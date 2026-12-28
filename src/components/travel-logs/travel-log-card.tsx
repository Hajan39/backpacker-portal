import { Link } from "@tanstack/react-router";
import { Calendar, ImageOff, MapPin, ThumbsUp } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { Rating } from "@/services/travel-logs/ratings-service";
import type { TravelLog } from "@/types/travel-logs";
import { formatDate } from "@/utils/format-date";
import { storyIn } from "@/utils/story-versions";

type TravelLogCardProps = {
  log: TravelLog;
  rating?: Rating;
};

export function TravelLogCard({ log, rating }: TravelLogCardProps) {
  const { t, i18n } = useTranslation();
  const text = storyIn(log, i18n.resolvedLanguage ?? "en");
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
            alt={text.title}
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
        {log.kind === "article" && (
          <Badge className="mb-2" variant="secondary">
            {t("travelLogs.kind.article")}
          </Badge>
        )}
        <h3
          className="wrap-anywhere mb-2 line-clamp-2 font-semibold text-lg"
          lang={text.language}
        >
          {text.title}
        </h3>

        {/* Location */}
        {log.location && (
          <p className="mb-2 flex items-center gap-1.5 text-muted-foreground text-sm">
            <MapPin aria-hidden="true" className="size-4 shrink-0" />
            {log.location}
          </p>
        )}

        {/* Content Preview */}
        {text.content && (
          <p
            className="wrap-anywhere mb-3 line-clamp-3 text-muted-foreground text-sm"
            lang={text.language}
          >
            {text.content}
          </p>
        )}

        {/* Date */}
        <p className="mb-3 flex items-center gap-1.5 text-muted-foreground text-xs">
          <Calendar aria-hidden="true" className="size-3.5 shrink-0" />
          {formatDate(log.created_at)}
          {rating && (
            <span className="ml-auto inline-flex items-center gap-1.5">
              <ThumbsUp aria-hidden="true" className="size-3.5 shrink-0" />
              <span className="sr-only">{t("travelLogs.rating.up")}</span>
              {rating.up}
            </span>
          )}
        </p>
        <Button asChild className="w-full" variant="outline">
          <Link params={{ logId: log.id }} to="/travel-logs/$logId">
            {t("travelLogs.card.readMore", "Read More")}
          </Link>
        </Button>
      </div>
    </Card>
  );
}
