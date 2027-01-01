import type { TFunction } from "i18next";
import type { FormStep, Problems } from "@/components/forms/steps/form-step";
import { checkStay, type StayValues } from "@/services/stays/stay-form";

export type StayField = keyof StayValues;

/** `t` reads stays.json. Somebody who helps for the bed gets a step more. */
export const staySteps = (
  t: TFunction,
  work: boolean,
  editing: boolean
): FormStep<StayField>[] => [
  {
    name: "offer",
    title: t("steps.offer"),
    fields: ["kind", "place", "guests", "perks"],
  },
  {
    name: "about",
    title: t("steps.about"),
    fields: ["title", "town", "country_code", "description", "photos"],
  },
  ...(work
    ? [
        {
          name: "help",
          title: t("steps.help"),
          fields: [
            "tasks",
            "hours_per_week",
            "days_per_week",
            "pay_per_week",
            "currency",
          ] satisfies StayField[],
        },
      ]
    : []),
  {
    name: "when",
    title: t("steps.when"),
    fields: ["available_from", "available_to", "min_nights", "max_nights"],
  },
  ...(editing
    ? []
    : [{ name: "check", title: t("translation:steps.check"), fields: [] }]),
];

export function stayProblems(
  t: TFunction,
  values: StayValues
): Problems<StayField> {
  const checked = checkStay(values);
  return "row" in checked
    ? {}
    : Object.fromEntries(
        Object.entries(checked.problems).map(([field, problem]) => [
          field,
          t(`problems.${problem}`),
        ])
      );
}
