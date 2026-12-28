import { useStore } from "@tanstack/react-form";
import { Calendar, Eye, EyeOff, MapPin, Plus, X } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useAppForm } from "@/components/forms/form-context";
import { refusedField, withTyped } from "@/components/forms/steps/form-step";
import { StepForm } from "@/components/forms/steps/step-form";
import { StepSummary } from "@/components/forms/steps/step-summary";
import { useFormSteps } from "@/components/forms/steps/use-form-steps";
import { WordList } from "@/components/forms/steps/word-list";
import { PlanParticipants } from "@/components/travel/plan-participants";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/auth/auth-context";
import { useDraft, useKeepDraft } from "@/hooks/use-draft";
import type {
  CreateTravelPlanData,
  TravelItineraryItem,
  TravelPlan,
  UpdateTravelPlanData,
} from "@/types/travel";
import { formatDay } from "@/utils/local-date";
import { tripDays } from "@/utils/trip-days";
import {
  EMPTY_PLAN,
  NO_STOP,
  type TravelPlanField,
  type TravelPlanValues,
  travelPlanProblems,
  travelPlanSteps,
} from "./travel-plan-steps";

type TravelPlanFormProps = {
  initialValues?: Partial<TravelPlanValues>;
  onSubmit: (
    data:
      | Omit<
          CreateTravelPlanData,
          "owner_id" | "created_at" | "updated_at" | "id"
        >
      | UpdateTravelPlanData
  ) => Promise<void>;
  onCancel?: () => void;
  submitLabel?: string;
  cancelLabel?: string;
  loading?: boolean;
  error?: string | null;
  /** What the server answered. The step with the field it names opens. */
  cause?: unknown;
  /** Keep what is written under this name until it is saved. */
  draftName?: string;
  /** Stops and people have a place of their own once the plan exists. */
  editing?: boolean;
};

const FIELDS = Object.keys(EMPTY_PLAN) as TravelPlanField[];

/** The stops, including one that was typed but not added with the button. */
const withTypedStop = ({
  itinerary,
  typedStop: { date, title, note, location },
}: TravelPlanValues): TravelItineraryItem[] =>
  title.trim()
    ? [
        ...itinerary,
        {
          id: crypto.randomUUID(),
          date: date || undefined,
          title,
          note: note || undefined,
          location: location || undefined,
        },
      ]
    : itinerary;

// Helper function to convert TravelPlan to FormData
export function travelPlanToFormData(
  plan: TravelPlan
): Partial<TravelPlanValues> {
  return {
    title: plan.title ?? "",
    destinations: plan.destinations ?? [],
    start_date: plan.start_date ?? "",
    end_date: plan.end_date ?? "",
    notes: plan.notes ?? "",
    visibility: (plan.visibility as "PRIVATE" | "PUBLIC") || "PRIVATE",
  };
}

export function TravelPlanForm({
  initialValues,
  onSubmit,
  onCancel,
  submitLabel,
  cancelLabel,
  loading = false,
  error,
  cause,
  draftName,
  editing = false,
}: TravelPlanFormProps) {
  const { t, i18n } = useTranslation(["translation", "trips"]);
  const { currentUser } = useAuth();
  const draft = useDraft<TravelPlanValues>(draftName, currentUser?.id);

  const form = useAppForm({
    defaultValues: {
      ...EMPTY_PLAN,
      ...initialValues,
      ...draft,
    } as TravelPlanValues,
    onSubmit: async ({ value }) => {
      const data = {
        title: value.title,
        // Including one that was typed but not added with the button.
        destinations: withTyped(value.destinations, value.typedDestination),
        start_date: value.start_date || null,
        end_date: value.end_date || null,
        notes: value.notes || null,
        visibility: value.visibility,
        ...(!editing && {
          participant_ids: value.participant_ids,
          // Including one that was typed but not added with the button.
          itinerary: withTypedStop(value),
        }),
      } as
        | Omit<
            CreateTravelPlanData,
            "owner_id" | "created_at" | "updated_at" | "id"
          >
        | UpdateTravelPlanData;

      await onSubmit(data);
    },
  });

  // Redraw on every change; form.state alone does not.
  const values = useStore(form.store, (state) => state.values);

  useKeepDraft(form.store, draftName, currentUser?.id);

  const isSubmitting = useStore(form.store, (state) => state.isSubmitting);
  const steps = useFormSteps<TravelPlanField>({
    steps: travelPlanSteps(t, editing),
    problems: travelPlanProblems(t, values),
    editing,
    resumed: Boolean(draft),
  });
  const { typedStop: stop } = values;
  const setStop = (change: Partial<typeof stop>) =>
    form.setFieldValue("typedStop", { ...stop, ...change });

  const days = tripDays(values.start_date, values.end_date);
  const day = (date: string) => date && formatDay(date, i18n.language);

  const content: Record<string, ReactNode> = {
    trip: (
      <>
        <form.AppField name="title">
          {(field) => (
            <field.TextField
              error={steps.problem("title")}
              label={t("travel.create.tripTitle", "Trip Title")}
              name="title"
              placeholder={t(
                "travel.create.titlePlaceholder",
                "e.g. Backpacking Europe 2024"
              )}
              required
            />
          )}
        </form.AppField>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <form.AppField name="start_date">
            {(field) => (
              <field.TextField
                id="plan-start"
                label={t("travel.create.startDate", "Start Date")}
                name="start_date"
                type="date"
              />
            )}
          </form.AppField>
          <form.AppField name="end_date">
            {(field) => (
              <field.TextField
                error={steps.problem("end_date")}
                id="plan-end"
                label={t("travel.create.endDate", "End Date")}
                min={values.start_date || undefined}
                name="end_date"
                type="date"
              />
            )}
          </form.AppField>
        </div>
        {values.start_date && values.end_date && (
          <div className="flex items-center gap-2 text-primary text-sm">
            <Calendar className="h-4 w-4" />
            <span>
              {t("travel.create.duration", "Duration")}:{" "}
              {days ? t("travel.dayCount", { count: days }) : ""}
            </span>
          </div>
        )}

        <form.AppField name="notes">
          {(field) => (
            <field.Textarea
              label={t("travel.create.notesLabel", "Additional Notes")}
              name="notes"
              placeholder={t(
                "travel.create.notesPlaceholder",
                "Describe your trip, special requirements, or any other details..."
              )}
              rows={4}
            />
          )}
        </form.AppField>
      </>
    ),
    route: (
      <>
        <WordList
          label={t("travel.create.destinations", "Destinations")}
          onChange={(words) => form.setFieldValue("destinations", words)}
          onTyped={(typed) => form.setFieldValue("typedDestination", typed)}
          placeholder={t(
            "travel.create.destinationPlaceholder",
            "Add destination..."
          )}
          typed={values.typedDestination}
          words={values.destinations}
        />
        {!editing && (
          <>
            <div className="space-y-2">
              <h3 className="font-medium text-sm">{t("trips:add")}</h3>
              <div className="grid grid-cols-1 gap-2 md:grid-cols-4">
                <Input
                  aria-label={t("travel.itinerary.date", "Date")}
                  onChange={(e) => setStop({ date: e.target.value })}
                  placeholder={t("travel.itinerary.date", "Date")}
                  type="date"
                  value={stop.date}
                />
                <Input
                  aria-label={t("travel.itinerary.titlePlaceholder")}
                  onChange={(e) =>
                    setStop({
                      title: e.target.value,
                    })
                  }
                  placeholder={t(
                    "travel.itinerary.titlePlaceholder",
                    "Activity title"
                  )}
                  value={stop.title}
                />
                <Input
                  aria-label={t("travel.itinerary.location", "Location")}
                  onChange={(e) =>
                    setStop({
                      location: e.target.value,
                    })
                  }
                  placeholder={t("travel.itinerary.location", "Location")}
                  value={stop.location}
                />
                <Button
                  className="flex items-center gap-2"
                  onClick={() => {
                    if (stop.title.trim()) {
                      form.setFieldValue("itinerary", withTypedStop(values));
                      form.setFieldValue("typedStop", NO_STOP);
                    }
                  }}
                  type="button"
                  variant="outline"
                >
                  <Plus className="h-4 w-4" />
                  {t("common.add", "Add")}
                </Button>
              </div>
              {stop.title && (
                <Input
                  aria-label={t("travel.itinerary.note", "Note (optional)")}
                  onChange={(e) => setStop({ note: e.target.value })}
                  placeholder={t("travel.itinerary.note", "Note (optional)")}
                  value={stop.note}
                />
              )}
            </div>

            {/* Itinerary List */}
            {values.itinerary && values.itinerary.length > 0 && (
              <div className="space-y-2">
                {values.itinerary.map((item, index) => (
                  <div
                    className="flex items-center justify-between rounded-md border bg-muted/50 p-3"
                    key={item.id || index}
                  >
                    <div className="flex-1">
                      <div className="font-medium">{item.title}</div>
                      <div className="flex items-center gap-2 text-muted-foreground text-sm">
                        {item.date && (
                          <>
                            <Calendar className="h-3 w-3" />
                            <span>{item.date}</span>
                          </>
                        )}
                        {item.location && (
                          <>
                            <MapPin className="h-3 w-3" />
                            <span>{item.location}</span>
                          </>
                        )}
                      </div>
                      {item.note && (
                        <p className="mt-1 text-muted-foreground text-sm">
                          {item.note}
                        </p>
                      )}
                    </div>
                    <Button
                      aria-label={`${t("common.remove", "Remove")} ${item.title}`}
                      className="text-danger hover:text-danger"
                      onClick={() => {
                        const current = values.itinerary || [];
                        form.setFieldValue(
                          "itinerary",
                          current.filter((_, i) => i !== index)
                        );
                      }}
                      size="icon"
                      type="button"
                      variant="ghost"
                    >
                      <X className="size-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </>
    ),
    sharing: (
      <>
        <form.AppField name="visibility">
          {(field) => (
            <div className="space-y-3">
              <label
                className="flex cursor-pointer items-center gap-3 rounded-lg border p-3 hover:bg-muted/50"
                htmlFor="visibility-private"
              >
                <input
                  checked={field.state.value === "PRIVATE"}
                  className="h-4 w-4 text-primary focus:ring-primary"
                  id="visibility-private"
                  name="visibility"
                  onChange={(e) =>
                    field.handleChange(e.target.value as "PRIVATE" | "PUBLIC")
                  }
                  type="radio"
                  value="PRIVATE"
                />
                <EyeOff className="h-4 w-4 text-muted-foreground" />
                <div className="flex-1">
                  <div className="font-medium">
                    {t("travel.visibility.private", "Private")}
                  </div>
                  <div className="text-muted-foreground text-sm">
                    {t(
                      "travel.visibility.privateDesc",
                      "Only you and invited participants can see this plan"
                    )}
                  </div>
                </div>
              </label>

              <label
                className="flex cursor-pointer items-center gap-3 rounded-lg border p-3 hover:bg-muted/50"
                htmlFor="visibility-public"
              >
                <input
                  checked={field.state.value === "PUBLIC"}
                  className="h-4 w-4 text-primary focus:ring-primary"
                  id="visibility-public"
                  name="visibility"
                  onChange={(e) =>
                    field.handleChange(e.target.value as "PRIVATE" | "PUBLIC")
                  }
                  type="radio"
                  value="PUBLIC"
                />
                <Eye className="h-4 w-4 text-muted-foreground" />
                <div className="flex-1">
                  <div className="font-medium">
                    {t("travel.visibility.public", "Public")}
                  </div>
                  <div className="text-muted-foreground text-sm">
                    {t(
                      "travel.visibility.publicDesc",
                      "Anyone can discover and view this plan"
                    )}
                  </div>
                </div>
              </label>
            </div>
          )}
        </form.AppField>

        {!editing && (
          <div className="space-y-2">
            <h3 className="font-medium text-sm">
              {t("travel.create.participants", "Participants")}
            </h3>
            <form.AppField name="participant_ids">
              {(field) => (
                <PlanParticipants
                  ids={field.state.value}
                  onChange={(ids) => field.handleChange(ids)}
                />
              )}
            </form.AppField>
          </div>
        )}
      </>
    ),
    check: (
      <StepSummary
        rows={{
          trip: [
            [t("travel.create.tripTitle", "Trip Title"), values.title],
            [
              t("travel.create.startDate", "Start Date"),
              day(values.start_date),
            ],
            [t("travel.create.endDate", "End Date"), day(values.end_date)],
            [t("travel.create.notesLabel", "Additional Notes"), values.notes],
          ],
          route: [
            [
              t("travel.create.destinations", "Destinations"),
              withTyped(values.destinations, values.typedDestination).join(
                ", "
              ),
            ],
            [
              t("travel.create.itinerary", "Itinerary"),
              withTypedStop(values)
                .map(({ title }) => title)
                .join(", "),
            ],
          ],
          sharing: [
            [
              t("travel.create.visibility", "Visibility & Sharing"),
              values.visibility === "PUBLIC"
                ? t("travel.visibility.public", "Public")
                : t("travel.visibility.private", "Private"),
            ],
            [
              t("travel.create.participants", "Participants"),
              values.participant_ids.length,
            ],
          ],
        }}
        steps={steps}
      />
    ),
  };

  return (
    <StepForm
      cancelLabel={cancelLabel}
      error={error}
      errorField={refusedField(cause, FIELDS)}
      onCancel={onCancel}
      onSend={() => void form.handleSubmit()}
      sending={isSubmitting || loading}
      steps={steps}
      submitLabel={submitLabel || t("travel.create.create", "Create Plan")}
    >
      {content[steps.step.name]}
    </StepForm>
  );
}
