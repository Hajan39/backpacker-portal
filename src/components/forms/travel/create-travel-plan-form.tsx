import { TravelService } from "@services/travel/travel-service";
import type { User } from "@supabase/supabase-js";
import {
  Calendar,
  Eye,
  EyeOff,
  Globe,
  MapPin,
  Plus,
  Users,
  X,
} from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { TravelPlan } from "@/types/travel";
import ErrorMessage from "../../common/error-message";
import { useAppForm } from "../form-context";

type CreateTravelPlanFormProps = {
  currentUser: User;
  onPlanCreated: (plan: TravelPlan) => void;
  onCancel?: () => void;
};

export const CreateTravelPlanForm: React.FC<CreateTravelPlanFormProps> = ({
  currentUser,
  onPlanCreated,
  onCancel,
}) => {
  const { t } = useTranslation();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [participantEmail, setParticipantEmail] = useState("");
  const [error, setError] = useState<string | null>(null);

  const form = useAppForm({
    defaultValues: {
      title: "",
      destinations: [] as string[],
      start_date: "",
      end_date: "",
      notes: "",
      visibility: "PRIVATE" as "PRIVATE" | "PUBLIC",
      participant_ids: [] as string[],
    },
    onSubmit: async ({ value }) => {
      if (!value.title.trim()) {
        return;
      }

      // Validate dates
      if (
        value.start_date &&
        value.end_date &&
        value.start_date >= value.end_date
      ) {
        setError(
          t(
            "travel.create.errors.invalidDates",
            "Start date must be before end date"
          )
        );
        return;
      }

      setError(null);
      setIsSubmitting(true);
      try {
        const created = await TravelService.createPlan(
          {
            title: value.title.trim(),
            destinations: value.destinations || [],
            start_date: value.start_date,
            end_date: value.end_date,
            notes: value.notes,
            owner_id: currentUser.id,
            visibility: value.visibility,
            participant_ids: value.participant_ids,
          },
          currentUser
        );

        onPlanCreated(created);
      } catch (err) {
        console.error("Failed to create travel plan:", err);
        setError(
          t(
            "travel.create.errors.failed",
            "Failed to create travel plan. Please try again."
          )
        );
      } finally {
        setIsSubmitting(false);
      }
    },
  });

  const addDestination = (destination: string) => {
    if (
      destination.trim() &&
      !form.state.values.destinations?.includes(destination.trim())
    ) {
      form.setFieldValue("destinations", [
        ...(form.state.values.destinations || []),
        destination.trim(),
      ]);
    }
  };

  const removeDestination = (index: number) => {
    const newDestinations = form.state.values.destinations?.filter(
      (_, i) => i !== index
    );
    form.setFieldValue("destinations", newDestinations);
  };

  const addParticipant = () => {
    if (
      participantEmail.trim() &&
      !form.state.values.participant_ids.includes(participantEmail.trim())
    ) {
      form.setFieldValue("participant_ids", [
        ...form.state.values.participant_ids,
        participantEmail.trim(),
      ]);
      setParticipantEmail("");
    }
  };

  const removeParticipant = (index: number) => {
    const newParticipants = form.state.values.participant_ids.filter(
      (_, i) => i !== index
    );
    form.setFieldValue("participant_ids", newParticipants);
  };

  const getDuration = () => {
    const { start_date, end_date } = form.state.values;
    if (!(start_date && end_date)) {
      return "";
    }

    const start = new Date(start_date);
    const end = new Date(end_date);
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
        form.handleSubmit();
      }}
    >
      {error && <ErrorMessage message={error} />}
      {/* Basic Information */}
      <div className="space-y-4">
        <h4 className="font-medium text-gray-900 text-lg">
          {t("travel.create.basicInfo", "Basic Information")}
        </h4>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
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

          <div className="flex items-center gap-2">
            <form.AppField name="start_date">
              {(field) => (
                <field.TextField
                  label={t("travel.create.startDate", "Start Date")}
                  name="start_date"
                  required
                  type="date"
                />
              )}
            </form.AppField>

            <form.AppField name="end_date">
              {(field) => (
                <field.TextField
                  label={t("travel.create.endDate", "End Date")}
                  name="end_date"
                  required
                  type="date"
                />
              )}
            </form.AppField>
          </div>
        </div>

        {/* Duration Display */}
        {form.state.values.start_date && form.state.values.end_date && (
          <div className="flex items-center gap-2 text-primary-600 text-sm">
            <Calendar className="h-4 w-4" />
            <span>
              {t("travel.create.duration", "Duration")}: {getDuration()}
            </span>
          </div>
        )}
      </div>

      {/* Destinations */}
      <div className="space-y-4">
        <h4 className="font-medium text-gray-900 text-lg">
          {t("travel.create.destinations", "Destinations")}
        </h4>

        <div className="space-y-3">
          {/* Add Destination Input */}
          <div className="flex gap-2">
            <input
              className="flex-1 rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addDestination(e.currentTarget.value);
                  e.currentTarget.value = "";
                }
              }}
              placeholder={t(
                "travel.create.destinationPlaceholder",
                "Add destination..."
              )}
              type="text"
            />
            <button
              className="flex items-center gap-2 rounded-md bg-primary-600 px-4 py-2 font-medium text-sm text-white hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2"
              onClick={(e) => {
                e.preventDefault();
                const input = e.currentTarget
                  .previousElementSibling as HTMLInputElement;
                addDestination(input.value);
                input.value = "";
              }}
              type="button"
            >
              <Plus className="h-4 w-4" />
              {t("travel.create.add", "Add")}
            </button>
          </div>

          {/* Destinations List */}
          {form.state.values.destinations?.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {form.state.values.destinations?.map((destination, index) => (
                <div
                  className="flex items-center gap-2 rounded-full bg-primary-100 px-3 py-1 text-primary-800 text-sm"
                  key={destination}
                >
                  <MapPin className="h-3 w-3" />
                  <span>{destination}</span>
                  <button
                    className="text-primary-600 hover:text-primary-800"
                    onClick={() => removeDestination(index)}
                    type="button"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Participants */}
      <div className="space-y-4">
        <h4 className="font-medium text-gray-900 text-lg">
          {t("travel.create.participants", "Participants")}
        </h4>

        <div className="space-y-3">
          {/* Add Participant Input */}
          <div className="flex gap-2">
            <input
              className="flex-1 rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
              onChange={(e) => setParticipantEmail(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addParticipant();
                }
              }}
              placeholder={t(
                "travel.create.participantPlaceholder",
                "Add participant email..."
              )}
              type="email"
              value={participantEmail}
            />
            <button
              className="flex items-center gap-2 rounded-md bg-primary-600 px-4 py-2 font-medium text-sm text-white hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2"
              onClick={(e) => {
                e.preventDefault();
                addParticipant();
              }}
              type="button"
            >
              <Plus className="h-4 w-4" />
              {t("travel.create.add", "Add")}
            </button>
          </div>

          {/* Participants List */}
          {form.state.values.participant_ids?.length > 0 && (
            <div className="space-y-2">
              {form.state.values.participant_ids?.map((participant, index) => (
                <div
                  className="flex items-center justify-between rounded-md bg-gray-100 px-3 py-2 text-sm"
                  key={participant}
                >
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-gray-500" />
                    <span>{participant}</span>
                  </div>
                  <button
                    className="text-gray-500 hover:text-gray-700"
                    onClick={() => removeParticipant(index)}
                    type="button"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Notes */}
      <div className="space-y-4">
        <h4 className="font-medium text-gray-900 text-lg">
          {t("travel.create.notes", "Notes & Details")}
        </h4>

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
      </div>

      {/* Visibility */}
      <div className="space-y-4">
        <h4 className="font-medium text-gray-900 text-lg">
          {t("travel.create.visibility", "Visibility & Sharing")}
        </h4>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <form.AppField name="visibility">
            {(field) => (
              <div>
                <label
                  className="mb-2 block font-medium text-gray-700 text-sm"
                  htmlFor="visibility-label"
                >
                  {t("travel.create.visibilityLabel", "Who can see this plan?")}
                </label>
                <div className="space-y-3">
                  <label
                    className="flex cursor-pointer items-center gap-3 rounded-lg border border-gray-200 p-3 hover:bg-gray-50"
                    htmlFor="visibility-private"
                  >
                    <input
                      checked={field.state.value === "PRIVATE"}
                      className="h-4 w-4 text-primary-600 focus:ring-primary-500"
                      id="visibility-private"
                      name="visibility"
                      onChange={(e) =>
                        field.handleChange(
                          e.target.value as "PRIVATE" | "PUBLIC"
                        )
                      }
                      type="radio"
                      value="PRIVATE"
                    />
                    <div className="flex items-center gap-2">
                      <EyeOff className="h-4 w-4 text-gray-500" />
                      <div>
                        <div className="font-medium text-gray-900">
                          {t("travel.visibility.private", "Private")}
                        </div>
                        <div className="text-gray-500 text-sm">
                          {t(
                            "travel.visibility.privateDesc",
                            "Only you and invited participants can see this plan"
                          )}
                        </div>
                      </div>
                    </div>
                  </label>

                  <label
                    className="flex cursor-pointer items-center gap-3 rounded-lg border border-gray-200 p-3 hover:bg-gray-50"
                    htmlFor="visibility-public"
                  >
                    <input
                      checked={field.state.value === "PUBLIC"}
                      className="h-4 w-4 text-primary-600 focus:ring-primary-500"
                      id="visibility-public"
                      name="visibility"
                      onChange={(e) =>
                        field.handleChange(
                          e.target.value as "PRIVATE" | "PUBLIC"
                        )
                      }
                      type="radio"
                      value="PUBLIC"
                    />
                    <div className="flex items-center gap-2">
                      <Eye className="h-4 w-4 text-gray-500" />
                      <div>
                        <div className="font-medium text-gray-900">
                          {t("travel.visibility.public", "Public")}
                        </div>
                        <div className="text-gray-500 text-sm">
                          {t(
                            "travel.visibility.publicDesc",
                            "Anyone can discover and view this plan"
                          )}
                        </div>
                      </div>
                    </div>
                  </label>
                </div>
              </div>
            )}
          </form.AppField>
        </div>
      </div>

      {/* Submit Button */}
      <div className="flex justify-end gap-3 pt-4">
        <button
          className="rounded-lg border border-gray-300 bg-white px-4 py-2 font-medium text-gray-700 text-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2"
          onClick={(e) => {
            e.preventDefault();
            if (onCancel) {
              onCancel();
            }
          }}
          type="button"
        >
          {t("travel.create.cancel", "Cancel")}
        </button>
        <button
          className="flex items-center gap-2 rounded-lg bg-primary-600 px-6 py-2 font-medium text-sm text-white hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 disabled:opacity-50"
          disabled={isSubmitting}
          type="submit"
        >
          <Globe className="h-4 w-4" />
          {isSubmitting
            ? t("travel.create.creating", "Creating...")
            : t("travel.create.create", "Create Plan")}
        </button>
      </div>
    </form>
  );
};
