import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ThumbsDown, ThumbsUp } from "lucide-react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { requestAuth } from "@/components/layout/auth-events";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/auth/auth-context";
import {
  getRating,
  rateStory,
  type Thumb,
} from "@/services/travel-logs/ratings-service";

const THUMBS = [
  ["up", ThumbsUp],
  ["down", ThumbsDown],
] as const;

/** Was it useful? The author only reads the numbers. */
export function StoryRating({
  logId,
  isOwner,
}: {
  logId: string;
  isOwner: boolean;
}) {
  const { t } = useTranslation();
  const { currentUser, isSessionReady } = useAuth();
  const queryClient = useQueryClient();
  const queryKey = ["travel-log", logId, "rating", currentUser?.id];
  const { data } = useQuery({
    queryKey,
    queryFn: () => getRating(logId, currentUser?.id),
    enabled: isSessionReady,
  });
  const rate = useMutation({
    mutationFn: ({ userId, thumb }: { userId: string; thumb: Thumb }) =>
      rateStory(logId, userId, data?.mine === thumb ? null : thumb),
    onError: () => toast.error(t("error.somethingWentWrong")),
    onSettled: () => queryClient.invalidateQueries({ queryKey }),
  });
  if (!data) {
    return null;
  }
  return (
    <section
      aria-label={t("travelLogs.rating.question")}
      className="flex flex-wrap items-center gap-3"
    >
      <p className="font-medium text-foreground">
        {t("travelLogs.rating.question")}
      </p>
      <div className="flex gap-2">
        {THUMBS.map(([thumb, Icon]) => (
          <Button
            aria-pressed={isOwner ? undefined : data.mine === thumb}
            className="gap-2 aria-pressed:border-primary aria-pressed:bg-primary-soft aria-pressed:text-primary"
            disabled={isOwner || rate.isPending}
            key={thumb}
            onClick={() =>
              currentUser
                ? rate.mutate({ userId: currentUser.id, thumb })
                : requestAuth({ mode: "login" })
            }
            type="button"
            variant="outline"
          >
            <Icon aria-hidden="true" className="size-4" />
            <span className="sr-only">{t(`travelLogs.rating.${thumb}`)} </span>
            {data[thumb]}
          </Button>
        ))}
      </div>
    </section>
  );
}
