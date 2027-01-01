import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Field, fieldClass } from "@/components/meet/meet-ui";
import { Button } from "@/components/ui/button";
import {
  deleteTripContact,
  saveTripContact,
  tripContact,
} from "@/services/travel/trip-service";

/** Stored for the owner alone; nobody else on the plan can read it. */
export function TripContactForm({ planId }: { planId: string }) {
  const { t } = useTranslation("trips");
  const { t: tr } = useTranslation();
  const queryClient = useQueryClient();
  const queryKey = ["trip", planId, "contact"];
  const { data: contact, isPending } = useQuery({
    queryKey,
    queryFn: () => tripContact(planId),
  });
  const settle = {
    onSuccess: () => {
      toast.success(t("saved"));
      return queryClient.invalidateQueries({ queryKey });
    },
    onError: () => toast.error(t("failed")),
  };
  const save = useMutation({ mutationFn: saveTripContact, ...settle });
  const remove = useMutation({ mutationFn: deleteTripContact, ...settle });
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const text = (name: string) => String(data.get(name) ?? "").trim();
    save.mutate({
      plan_id: planId,
      name: text("name"),
      phone: text("phone"),
      note: text("note") || null,
    });
  };
  if (isPending) {
    return null;
  }
  return (
    <form className="space-y-3" key={JSON.stringify(contact)} onSubmit={submit}>
      <p className="text-muted-foreground text-sm">{t("contactHint")}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field help="trip.contactName" label={t("contactName")}>
          <input
            className={fieldClass}
            defaultValue={contact?.name}
            maxLength={100}
            name="name"
            required
          />
        </Field>
        <Field help="trip.contactPhone" label={t("contactPhone")}>
          <input
            className={fieldClass}
            defaultValue={contact?.phone}
            maxLength={40}
            minLength={3}
            name="phone"
            pattern="[0-9+\(\) .\/\-]+"
            required
            type="tel"
          />
        </Field>
      </div>
      <Field help="trip.contactNote" label={tr("travel.itinerary.note")}>
        <input
          className={fieldClass}
          defaultValue={contact?.note ?? ""}
          maxLength={300}
          name="note"
        />
      </Field>
      <div className="flex flex-wrap gap-2">
        <Button loading={save.isPending} type="submit" variant="outline">
          {tr("common.save")}
        </Button>
        {contact && (
          <Button
            loading={remove.isPending}
            onClick={() => remove.mutate(planId)}
            type="button"
            variant="outline"
          >
            {tr("common.delete")}
          </Button>
        )}
      </div>
    </form>
  );
}
