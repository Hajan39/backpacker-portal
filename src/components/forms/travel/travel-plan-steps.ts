import type { TFunction } from "i18next";
import type { FormStep, Problems } from "@/components/forms/steps/form-step";
import type { TravelItineraryItem } from "@/types/travel";

export type TravelPlanValues = {
  title: string;
  destinations: string[];
  /** Typed, but not added yet. */
  typedDestination: string;
  start_date: string;
  end_date: string;
  notes: string;
  visibility: "PRIVATE" | "PUBLIC";
  participant_ids: string[];
  itinerary: TravelItineraryItem[];
  /** The stop that is being typed. */
  typedStop: { date: string; title: string; note: string; location: string };
};
export type TravelPlanField = keyof TravelPlanValues;

export const NO_STOP = { date: "", title: "", note: "", location: "" };

export const EMPTY_PLAN: TravelPlanValues = {
  title: "",
  destinations: [],
  typedDestination: "",
  start_date: "",
  end_date: "",
  notes: "",
  visibility: "PRIVATE",
  participant_ids: [],
  itinerary: [],
  typedStop: NO_STOP,
};

/** Stops and people have a place of their own once the plan exists. */
export const travelPlanSteps = (
  t: TFunction,
  editing: boolean
): FormStep<TravelPlanField>[] => [
  {
    name: "trip",
    title: t("travel.create.basicInfo", "Basic Information"),
    fields: ["title", "start_date", "end_date", "notes"],
  },
  {
    name: "route",
    title: editing
      ? t("travel.create.destinations", "Destinations")
      : t("travel.create.itinerary", "Itinerary"),
    fields: [
      "destinations",
      "typedDestination",
      ...(editing ? [] : (["itinerary", "typedStop"] as const)),
    ],
  },
  {
    name: "sharing",
    title: t("travel.create.visibility", "Visibility & Sharing"),
    fields: ["visibility", ...(editing ? [] : (["participant_ids"] as const))],
  },
  ...(editing ? [] : [{ name: "check", title: t("steps.check"), fields: [] }]),
];

export function travelPlanProblems(
  t: TFunction,
  value: TravelPlanValues
): Problems<TravelPlanField> {
  const problems: Problems<TravelPlanField> = {};
  if (!value.title) {
    problems.title = t("steps.required");
  }
  // ISO dates compare correctly as strings
  if (value.start_date && value.end_date && value.end_date < value.start_date) {
    problems.end_date = t(
      "travel.create.endBeforeStart",
      "The end date must not be before the start date."
    );
  }
  return problems;
}
