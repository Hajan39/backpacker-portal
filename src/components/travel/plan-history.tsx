import { useQueries, useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { planChanges } from "@/services/travel/trip-service";
import { UserService } from "@/services/user/user-service";

/** Fields of a change to the words the forms use for them. */
const FIELDS: Record<string, string> = {
  title: "translation:travel.basics.title",
  notes: "translation:travel.basics.notes",
  visibility: "translation:travel.basics.visibility",
  start_date: "translation:travel.create.startDate",
  end_date: "translation:travel.create.endDate",
  destinations: "translation:travel.create.destinations",
  day: "translation:travel.itinerary.date",
  place: "translation:travel.itinerary.location",
  note: "translation:travel.itinerary.note",
  link: "link",
  cost: "cost",
  viewer: "viewer",
  editor: "editor",
};

export function PlanHistory({ planId }: { planId: string }) {
  const { t, i18n } = useTranslation("trips");
  const { data: changes = [] } = useQuery({
    queryKey: ["trip", planId, "changes"],
    queryFn: () => planChanges(planId),
  });
  const actors = [
    ...new Set(changes.flatMap(({ actor_id }) => actor_id ?? [])),
  ];
  const profiles = useQueries({
    queries: actors.map((id) => ({
      queryKey: ["participant", id],
      queryFn: () => UserService.getProfile(id),
    })),
  });
  const nameOf = (id: string | null) => {
    const profile = id ? profiles[actors.indexOf(id)]?.data : null;
    return profile?.display_name || profile?.name || t("somebody");
  };
  if (changes.length === 0) {
    return null;
  }
  return (
    <details>
      <summary className="min-h-11 cursor-pointer py-2 font-semibold text-foreground">
        {t("history")}
      </summary>
      <ul className="space-y-2 text-sm" data-testid="plan-history">
        {changes.map((change) => (
          <li className="wrap-anywhere text-foreground" key={change.id}>
            <span className="text-muted-foreground">
              {new Date(change.created_at).toLocaleString(i18n.language, {
                dateStyle: "medium",
                timeStyle: "short",
              })}
              {" · "}
              {nameOf(change.actor_id)}
            </span>
            <br />
            {t(`did.${change.action}`)}
            {change.subject && `: ${change.subject}`}
            {change.fields.length > 0 &&
              ` (${change.fields.map((field) => t(FIELDS[field] ?? field)).join(", ")})`}
          </li>
        ))}
      </ul>
    </details>
  );
}
