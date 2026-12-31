import { useStore } from "@tanstack/react-form";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { DataNote } from "@/components/common/data-note";
import { useAppForm } from "@/components/forms/form-context";
import { PhotoGallery } from "@/components/forms/image-gallery-upload";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  checkStay,
  EMPTY_STAY,
  MAX_DAYS,
  MAX_GUESTS,
  MAX_HOURS,
  MAX_PHOTOS,
  STAY_KINDS,
  STAY_PERKS,
  STAY_PLACES,
  type StayProblems,
  type StayRow,
  type StayValues,
  toStayValues,
} from "@/services/stays/stay-form";
import { storePhotos, tidyStayPhotos } from "@/services/stays/stay-photos";
import { type Stay, saveStay } from "@/services/stays/stays-service";
import { countryOptions } from "@/utils/country-names";
import { getAllCurrencies } from "@/utils/currency";
import { dbErrorKey } from "@/utils/db-error";
import { WorkNote } from "./stay-parts";

const ERRORS = ["stay_date", "stay_limit", "bad_photo", "upload"] as const;

export function StayForm({ stay, userId }: { stay?: Stay; userId: string }) {
  const { t, i18n } = useTranslation("stays");
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const formRef = useRef<HTMLFormElement>(null);
  const stored = useRef(new Map<File, string>());
  const [problems, setProblems] = useState<StayProblems>({});
  const save = useMutation({
    mutationFn: async ({
      row,
      photos,
    }: Pick<StayValues, "photos"> & { row: StayRow }) => {
      const urls = await storePhotos(photos, stored.current).catch((cause) => {
        throw new Error("upload", { cause });
      });
      const id = await saveStay({ ...row, photos: urls }, userId, stay?.id);
      void tidyStayPhotos(
        userId,
        stay?.photos.filter((url) => !urls.includes(url)) ?? []
      );
      return id;
    },
    onSuccess: async (stayId) => {
      await queryClient.invalidateQueries({ queryKey: ["stays"] });
      await navigate({ to: "/stays/$stayId", params: { stayId } });
    },
  });
  const form = useAppForm({
    defaultValues: stay ? toStayValues(stay) : EMPTY_STAY,
    onSubmit: ({ value }) => {
      const checked = checkStay(value);
      if ("row" in checked) {
        setProblems({});
        save.mutate({ row: checked.row, photos: value.photos });
        return;
      }
      setProblems(checked.problems);
      // The mistakes are drawn first.
      requestAnimationFrame(() =>
        formRef.current
          ?.querySelector<HTMLElement>('[aria-invalid="true"]')
          ?.focus()
      );
    },
  });
  const kind = useStore(form.store, (state) => state.values.kind);
  const country = useStore(form.store, (state) => state.values.country_code);

  const error = (name: keyof StayValues) =>
    problems[name] && t(`problems.${problems[name]}`);
  const text = (
    name: "title" | "town" | "available_from" | "available_to",
    label: string,
    more: { helperText?: string; required?: boolean; type?: string } = {}
  ) => (
    <form.AppField name={name}>
      {(field) => (
        <field.TextField
          error={error(name)}
          label={label}
          name={name}
          {...more}
        />
      )}
    </form.AppField>
  );
  const number = (
    name:
      | "guests"
      | "min_nights"
      | "max_nights"
      | "hours_per_week"
      | "days_per_week"
      | "pay_per_week",
    label: string,
    more: { helperText?: string; required?: boolean; maxLength?: number } = {}
  ) => (
    <form.AppField name={name}>
      {(field) => (
        <field.TextField
          autoComplete="off"
          error={error(name)}
          inputMode={name === "pay_per_week" ? "decimal" : "numeric"}
          label={label}
          name={name}
          {...more}
        />
      )}
    </form.AppField>
  );

  return (
    <form
      className="space-y-6"
      data-testid="stay-form"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
      ref={formRef}
    >
      <Card className="gap-4 p-4 sm:p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <form.AppField name="kind">
            {(field) => (
              <field.Select
                label={t("form.kind")}
                name="kind"
                options={STAY_KINDS.map((value) => ({
                  value,
                  label: t(`kinds.${value}`),
                }))}
              />
            )}
          </form.AppField>
          <form.AppField name="place">
            {(field) => (
              <field.Select
                label={t("form.place")}
                name="place"
                options={STAY_PLACES.map((value) => ({
                  value,
                  label: t(`places.${value}`),
                }))}
              />
            )}
          </form.AppField>
        </div>
        {text("title", t("form.title"), { required: true })}
        <div className="grid gap-4 sm:grid-cols-2">
          {text("town", t("form.town"), {
            required: true,
            helperText: t("form.townHint"),
          })}
          <form.AppField name="country_code">
            {(field) => (
              <field.Select
                error={error("country_code")}
                label={t("form.country")}
                name="country_code"
                options={[
                  { value: "", label: t("form.chooseCountry") },
                  ...countryOptions(i18n.resolvedLanguage).map(
                    ({ code, name }) => ({ value: code, label: name })
                  ),
                ]}
                required
              />
            )}
          </form.AppField>
        </div>
        <form.AppField name="description">
          {(field) => (
            <field.Textarea
              error={error("description")}
              label={t("form.description")}
              maxLength={3000}
              name="description"
              required
              rows={5}
            />
          )}
        </form.AppField>
        <fieldset aria-describedby="stay-photos-hint" className="min-w-0">
          <legend className="mb-2 font-medium text-foreground text-sm">
            {t("form.photos")}
          </legend>
          <form.AppField name="photos">
            {(field) => (
              <PhotoGallery
                maxImages={MAX_PHOTOS}
                onChange={field.handleChange}
                photos={field.state.value}
                sortable
              />
            )}
          </form.AppField>
          <p
            className="mt-2 text-muted-foreground text-sm"
            id="stay-photos-hint"
          >
            {t("form.photosHint", { most: MAX_PHOTOS })}
          </p>
        </fieldset>
        <fieldset>
          <legend className="mb-2 font-medium text-foreground text-sm">
            {t("form.perks")}
          </legend>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {STAY_PERKS.map((perk) => (
              <form.AppField key={perk} name={`perks.${perk}`}>
                {(field) => (
                  <field.Checkbox label={t(`perks.${perk}`)} name={perk} />
                )}
              </form.AppField>
            ))}
          </div>
        </fieldset>
      </Card>

      {kind === "work" && (
        <Card className="gap-4 p-4 sm:p-6">
          <WorkNote country={country} />
          <form.AppField name="tasks">
            {(field) => (
              <field.Textarea
                error={error("tasks")}
                label={t("form.tasks")}
                maxLength={1000}
                name="tasks"
                required
                rows={3}
              />
            )}
          </form.AppField>
          <div className="grid items-start gap-4 sm:grid-cols-2">
            {number("hours_per_week", t("form.hours"), {
              required: true,
              helperText: t("form.hoursHint", { most: MAX_HOURS }),
            })}
            {number("days_per_week", t("form.days"), {
              required: true,
              helperText: t("form.most", { most: MAX_DAYS }),
            })}
            {number("pay_per_week", t("form.pay"))}
            <form.AppField name="currency">
              {(field) => (
                <field.Select
                  label={t("form.currency")}
                  name="currency"
                  options={getAllCurrencies().map(({ code }) => ({
                    value: code,
                    label: code,
                  }))}
                />
              )}
            </form.AppField>
          </div>
        </Card>
      )}

      <Card className="gap-4 p-4 sm:p-6">
        <div className="grid items-start gap-4 sm:grid-cols-2">
          {text("available_from", t("form.from"), { type: "date" })}
          {text("available_to", t("form.to"), { type: "date" })}
          {number("min_nights", t("form.minNights"))}
          {number("max_nights", t("form.maxNights"))}
          {number("guests", t("form.guests"), {
            required: true,
            helperText: t("form.most", { most: MAX_GUESTS }),
          })}
        </div>
      </Card>

      {save.isError && (
        <p className="text-danger text-sm" role="alert">
          {t(`errors.${dbErrorKey(save.error, ERRORS)}`)}
        </p>
      )}
      <Button loading={save.isPending} type="submit">
        {t(stay ? "save" : "publish")}
      </Button>
      <DataNote withTerms>{t("dataNote")}</DataNote>
    </form>
  );
}
