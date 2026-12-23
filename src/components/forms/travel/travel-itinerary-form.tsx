import { useStore } from "@tanstack/react-form";
import { useTranslation } from "react-i18next";
import type { TravelItineraryItem } from "@/types/travel";
import { useAppForm } from "../form-context";

type TravelItineraryFormProps = {
  onSubmit: (item: TravelItineraryItem) => void;
};

const TravelItineraryForm: React.FC<TravelItineraryFormProps> = ({
  onSubmit,
}) => {
  const { t } = useTranslation();

  const form = useAppForm({
    defaultValues: { date: "", title: "" },
    onSubmit: ({ value }) => {
      const item: TravelItineraryItem = {
        id: Math.random().toString(36).slice(2),
        date: value.date || undefined,
        title: value.title,
      };
      onSubmit(item);
      // Reset form after submission
      form.reset();
    },
  });

  const title = useStore(form.store, (state) => state.values.title);

  return (
    <form
      className="flex gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        e.stopPropagation();
        void form.handleSubmit();
      }}
    >
      <form.AppField name="date">
        {(field) => (
          <field.TextField
            label={t("travel.itinerary.date", "Date")}
            name="date"
            type="date"
          />
        )}
      </form.AppField>
      <form.AppField name="title">
        {(field) => (
          <field.TextField
            label={t("travel.itinerary.title", "Activity")}
            name="title"
            placeholder={t(
              "travel.itinerary.titlePlaceholder",
              "Activity title"
            )}
            required
          />
        )}
      </form.AppField>
      <form.SubmitButton disabled={title.trim() === ""}>
        {t("common.add", "Add")}
      </form.SubmitButton>
    </form>
  );
};

export default TravelItineraryForm;
