import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { MessageButton } from "@/components/meet/meet-ui";
import { Button } from "@/components/ui/button";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { getSimilarStories } from "@/services/travel-logs/writing-service";

const PAUSE_MS = 600;
const MIN_TITLE = 5;

type SimilarStoriesProps = {
  title: string;
  place: string;
  /** The story that is being changed. */
  except?: string;
};

/** What is on the site on the same subject, before somebody writes it again. */
export function SimilarStories({ title, place, except }: SimilarStoriesProps) {
  const { t } = useTranslation();
  const [dismissed, setDismissed] = useState<string[]>([]);
  const asked = useDebouncedValue(title.trim(), PAUSE_MS);
  const where = useDebouncedValue(place.trim(), PAUSE_MS);
  // Without an answer there is nothing to show: writing goes on.
  const { data } = useQuery({
    queryKey: ["travel-log", "similar", asked, where, except],
    queryFn: ({ signal }) => getSimilarStories(asked, where, except, signal),
    enabled: asked.length >= MIN_TITLE,
    retry: false,
  });
  const stories = (data ?? []).filter(({ id }) => !dismissed.includes(id));
  if (asked.length < MIN_TITLE || stories.length === 0) {
    return null;
  }
  return (
    <section
      aria-labelledby="similar-stories"
      className="space-y-3 rounded-lg bg-info-soft p-3 text-sm"
    >
      <h2 className="font-medium text-info" id="similar-stories">
        {t("travelLogs.similar.title")}
      </h2>
      <ul className="space-y-3">
        {stories.map((story) => (
          <li className="space-y-2" key={story.id}>
            <p className="wrap-anywhere text-foreground">
              {story.title}
              {story.location && (
                <span className="text-muted-foreground">
                  {`, ${story.location}`}
                </span>
              )}
            </p>
            <div className="flex flex-wrap gap-2">
              {story.mine ? (
                <Button asChild variant="outline">
                  <Link
                    params={{ logId: story.id }}
                    to="/travel-logs/$logId/edit"
                  >
                    {t("travelLogs.similar.editMine")}
                  </Link>
                </Button>
              ) : (
                <>
                  <Button asChild variant="outline">
                    <Link
                      params={{ logId: story.id }}
                      target="_blank"
                      to="/travel-logs/$logId"
                    >
                      {t("travelLogs.card.readMore")}
                    </Link>
                  </Button>
                  {story.author_id && (
                    <MessageButton memberId={story.author_id} />
                  )}
                </>
              )}
            </div>
          </li>
        ))}
      </ul>
      <Button
        onClick={() =>
          setDismissed((ids) => [...ids, ...stories.map(({ id }) => id)])
        }
        type="button"
        variant="ghost"
      >
        {t("travelLogs.similar.different")}
      </Button>
    </section>
  );
}
