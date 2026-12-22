import {
  Calendar,
  Eye,
  EyeOff,
  FileText,
  Globe,
  MapPin,
  Plus,
  Route,
  Users,
  X,
} from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useAppForm } from "@/components/forms/form-context";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type {
  CreateTravelPlanData,
  TravelItineraryItem,
  TravelPlan,
  UpdateTravelPlanData,
} from "@/types/travel";

type FormData = {
  title: string;
  destinations: string[];
  start_date: string;
  end_date: string;
  notes: string;
  visibility: "PRIVATE" | "PUBLIC";
  participant_ids: string[];
  itinerary: TravelItineraryItem[];
};

type TravelPlanFormProps = {
  initialValues?: Partial<FormData>;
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
};

// Helper function to convert TravelPlan to FormData
export function travelPlanToFormData(plan: TravelPlan): Partial<FormData> {
  return {
    title: plan.title ?? "",
    destinations: plan.destinations ?? [],
    start_date: plan.start_date ?? "",
    end_date: plan.end_date ?? "",
    notes: plan.notes ?? "",
    visibility: (plan.visibility as "PRIVATE" | "PUBLIC") || "PRIVATE",
    participant_ids: plan.participant_ids ?? [],
    itinerary: (plan.itinerary as TravelItineraryItem[]) || [],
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
}: TravelPlanFormProps) {
  const { t } = useTranslation();
  const [dateError, setDateError] = useState<string | null>(null);
  const [destinationInput, setDestinationInput] = useState("");
  const [participantEmail, setParticipantEmail] = useState("");
  const [itineraryItem, setItineraryItem] = useState({
    date: "",
    title: "",
    note: "",
    location: "",
  });

  const defaultFormData: FormData = {
    title: "",
    destinations: [],
    start_date: "",
    end_date: "",
    notes: "",
    visibility: "PRIVATE",
    participant_ids: [],
    itinerary: [],
  };

  const form = useAppForm({
    defaultValues: {
      ...defaultFormData,
      ...initialValues,
    } as FormData,
    onSubmit: async ({ value }) => {
      // ISO dates compare correctly as strings
      if (
        value.start_date &&
        value.end_date &&
        value.end_date < value.start_date
      ) {
        setDateError(
          t(
            "travel.create.endBeforeStart",
            "The end date must not be before the start date."
          )
        );
        return;
      }
      setDateError(null);
      const data = {
        title: value.title,
        destinations:
          value.destinations.length > 0 ? value.destinations : undefined,
        start_date: value.start_date || undefined,
        end_date: value.end_date || undefined,
        notes: value.notes || undefined,
        visibility: value.visibility,
        participant_ids:
          value.participant_ids.length > 0 ? value.participant_ids : undefined,
        itinerary:
          value.itinerary.length > 0
            ? (value.itinerary as unknown as typeof value.itinerary)
            : undefined,
      } as
        | Omit<
            CreateTravelPlanData,
            "owner_id" | "created_at" | "updated_at" | "id"
          >
        | UpdateTravelPlanData;

      await onSubmit(data);
    },
  });

  const getDuration = () => {
    const startDate = form.state.values.start_date;
    const endDate = form.state.values.end_date;
    if (!(startDate && endDate)) {
      return "";
    }

    const start = new Date(startDate);
    const end = new Date(endDate);
    const diffTime = Math.abs(end.getTime() - start.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return `${diffDays} days`;
  };

  return (
    <form
      className="space-y-6"
      onSubmit={(e) => {
        e.preventDefault();
        e.stopPropagation();
        void form.handleSubmit();
      }}
    >
      {/* Error Display */}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
          {error}
        </div>
      )}

      {/* Basic Information */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Globe className="h-5 w-5 text-primary" />
            <CardTitle>
              {t("travel.create.basicInfo", "Basic Information")}
            </CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <form.AppField name="title">
            {(field) => (
              <field.TextField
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
                <div className="space-y-2">
                  <Label>{t("travel.create.startDate", "Start Date")}</Label>
                  <Input
                    onChange={(e) => field.handleChange(e.target.value)}
                    required
                    type="date"
                    value={field.state.value}
                  />
                </div>
              )}
            </form.AppField>

            <form.AppField name="end_date">
              {(field) => (
                <div className="space-y-2">
                  <Label>{t("travel.create.endDate", "End Date")}</Label>
                  <Input
                    min={form.state.values.start_date || undefined}
                    onChange={(e) => field.handleChange(e.target.value)}
                    required
                    type="date"
                    value={field.state.value}
                  />
                </div>
              )}
            </form.AppField>
          </div>

          {dateError && (
            <p className="text-red-600 text-sm" role="alert">
              {dateError}
            </p>
          )}

          {/* Duration Display */}
          {form.state.values.start_date && form.state.values.end_date && (
            <div className="flex items-center gap-2 text-primary text-sm">
              <Calendar className="h-4 w-4" />
              <span>
                {t("travel.create.duration", "Duration")}: {getDuration()}
              </span>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Destinations */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <MapPin className="h-5 w-5 text-primary" />
            <CardTitle>
              {t("travel.create.destinations", "Destinations")}
            </CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2">
            <Input
              onChange={(e) => setDestinationInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && destinationInput.trim()) {
                  e.preventDefault();
                  const current = form.state.values.destinations || [];
                  if (!current.includes(destinationInput.trim())) {
                    form.setFieldValue("destinations", [
                      ...current,
                      destinationInput.trim(),
                    ]);
                  }
                  setDestinationInput("");
                }
              }}
              placeholder={t(
                "travel.create.destinationPlaceholder",
                "Add destination..."
              )}
              value={destinationInput}
            />
            <Button
              className="flex items-center gap-2"
              onClick={() => {
                if (destinationInput.trim()) {
                  const current = form.state.values.destinations || [];
                  if (!current.includes(destinationInput.trim())) {
                    form.setFieldValue("destinations", [
                      ...current,
                      destinationInput.trim(),
                    ]);
                  }
                  setDestinationInput("");
                }
              }}
              type="button"
              variant="outline"
            >
              <Plus className="h-4 w-4" />
              {t("travel.create.add", "Add")}
            </Button>
          </div>

          {/* Destinations List */}
          {form.state.values.destinations &&
            form.state.values.destinations.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {form.state.values.destinations.map((destination, index) => (
                  <div
                    className="flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-primary text-sm"
                    key={destination}
                  >
                    <MapPin className="h-3 w-3" />
                    <span>{destination}</span>
                    <button
                      className="text-primary hover:text-primary/80"
                      onClick={() => {
                        const current = form.state.values.destinations || [];
                        form.setFieldValue(
                          "destinations",
                          current.filter((_, i) => i !== index)
                        );
                      }}
                      type="button"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
        </CardContent>
      </Card>

      {/* Itinerary */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Route className="h-5 w-5 text-primary" />
            <CardTitle>{t("travel.create.itinerary", "Itinerary")}</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <div className="grid grid-cols-1 gap-2 md:grid-cols-4">
              <Input
                onChange={(e) =>
                  setItineraryItem({ ...itineraryItem, date: e.target.value })
                }
                placeholder={t("travel.itinerary.date", "Date")}
                type="date"
                value={itineraryItem.date}
              />
              <Input
                onChange={(e) =>
                  setItineraryItem({ ...itineraryItem, title: e.target.value })
                }
                placeholder={t(
                  "travel.itinerary.titlePlaceholder",
                  "Activity title"
                )}
                required
                value={itineraryItem.title}
              />
              <Input
                onChange={(e) =>
                  setItineraryItem({
                    ...itineraryItem,
                    location: e.target.value,
                  })
                }
                placeholder={t("travel.itinerary.location", "Location")}
                value={itineraryItem.location}
              />
              <Button
                className="flex items-center gap-2"
                onClick={() => {
                  if (itineraryItem.title.trim()) {
                    const current = form.state.values.itinerary || [];
                    const newItem: TravelItineraryItem = {
                      id: Math.random().toString(36).slice(2),
                      date: itineraryItem.date || undefined,
                      title: itineraryItem.title,
                      note: itineraryItem.note || undefined,
                      location: itineraryItem.location || undefined,
                    };
                    form.setFieldValue("itinerary", [...current, newItem]);
                    setItineraryItem({
                      date: "",
                      title: "",
                      note: "",
                      location: "",
                    });
                  }
                }}
                type="button"
                variant="outline"
              >
                <Plus className="h-4 w-4" />
                {t("common.add", "Add")}
              </Button>
            </div>
            {itineraryItem.title && (
              <Input
                onChange={(e) =>
                  setItineraryItem({ ...itineraryItem, note: e.target.value })
                }
                placeholder={t("travel.itinerary.note", "Note (optional)")}
                value={itineraryItem.note}
              />
            )}
          </div>

          {/* Itinerary List */}
          {form.state.values.itinerary &&
            form.state.values.itinerary.length > 0 && (
              <div className="space-y-2">
                {form.state.values.itinerary.map((item, index) => (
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
                      className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                      onClick={() => {
                        const current = form.state.values.itinerary || [];
                        form.setFieldValue(
                          "itinerary",
                          current.filter((_, i) => i !== index)
                        );
                      }}
                      size="sm"
                      type="button"
                      variant="ghost"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
        </CardContent>
      </Card>

      {/* Participants */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-primary" />
            <CardTitle>
              {t("travel.create.participants", "Participants")}
            </CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2">
            <Input
              onChange={(e) => setParticipantEmail(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && participantEmail.trim()) {
                  e.preventDefault();
                  const current = form.state.values.participant_ids || [];
                  if (!current.includes(participantEmail.trim())) {
                    form.setFieldValue("participant_ids", [
                      ...current,
                      participantEmail.trim(),
                    ]);
                  }
                  setParticipantEmail("");
                }
              }}
              placeholder={t(
                "travel.create.participantPlaceholder",
                "Add participant email..."
              )}
              type="email"
              value={participantEmail}
            />
            <Button
              className="flex items-center gap-2"
              onClick={() => {
                if (participantEmail.trim()) {
                  const current = form.state.values.participant_ids || [];
                  if (!current.includes(participantEmail.trim())) {
                    form.setFieldValue("participant_ids", [
                      ...current,
                      participantEmail.trim(),
                    ]);
                  }
                  setParticipantEmail("");
                }
              }}
              type="button"
              variant="outline"
            >
              <Plus className="h-4 w-4" />
              {t("travel.create.add", "Add")}
            </Button>
          </div>

          {/* Participants List */}
          {form.state.values.participant_ids &&
            form.state.values.participant_ids.length > 0 && (
              <div className="space-y-2">
                {form.state.values.participant_ids.map((participant, index) => (
                  <div
                    className="flex items-center justify-between rounded-md bg-muted/50 px-3 py-2"
                    key={participant}
                  >
                    <div className="flex items-center gap-2">
                      <Users className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm">{participant}</span>
                    </div>
                    <Button
                      className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
                      onClick={() => {
                        const current = form.state.values.participant_ids || [];
                        form.setFieldValue(
                          "participant_ids",
                          current.filter((_, i) => i !== index)
                        );
                      }}
                      size="sm"
                      type="button"
                      variant="ghost"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
        </CardContent>
      </Card>

      {/* Notes */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-primary" />
            <CardTitle>{t("travel.create.notes", "Notes & Details")}</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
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
        </CardContent>
      </Card>

      {/* Visibility */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Eye className="h-5 w-5 text-primary" />
            <CardTitle>
              {t("travel.create.visibility", "Visibility & Sharing")}
            </CardTitle>
          </div>
        </CardHeader>
        <CardContent>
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
        </CardContent>
      </Card>

      {/* Submit */}
      <form.Subscribe
        selector={(state) => [state.canSubmit, state.isSubmitting]}
      >
        {([canSubmit, isSubmitting]) => (
          <div className="flex gap-3">
            {onCancel && (
              <Button
                disabled={isSubmitting || loading}
                onClick={onCancel}
                type="button"
                variant="outline"
              >
                {cancelLabel || t("common.cancel", "Cancel")}
              </Button>
            )}
            <form.SubmitButton
              disabled={!canSubmit || isSubmitting || loading}
              loading={isSubmitting || loading}
            >
              {submitLabel || t("travel.create.create", "Create Plan")}
            </form.SubmitButton>
          </div>
        )}
      </form.Subscribe>
    </form>
  );
}
