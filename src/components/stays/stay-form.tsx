import { useStore } from "@tanstack/react-form";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { type ReactNode, useRef } from "react";
import { useTranslation } from "react-i18next";
import { DataNote } from "@/components/common/data-note";
import { useAppForm } from "@/components/forms/form-context";
import { PhotoGallery } from "@/components/forms/image-gallery-upload";
import { StepForm } from "@/components/forms/steps/step-form";
import { StepSummary } from "@/components/forms/steps/step-summary";
import { useFormSteps } from "@/components/forms/steps/use-form-steps";
import { Legend } from "@/components/ui/label";
import { useSendOnce } from "@/hooks/use-send-once";
import {
  checkStay,
  EMPTY_STAY,
  MAX_DAYS,
  MAX_GUESTS,
  MAX_PHOTOS,
  STAY_KINDS,
  STAY_PERKS,
  STAY_PLACES,
  type StayRow,
  type StayValues,
  toStayValues,
} from "@/services/stays/stay-form";
import { storePhotos, tidyStayPhotos } from "@/services/stays/stay-photos";
import { type Stay, saveStay } from "@/services/stays/stays-service";
import { countryName, countryOptions } from "@/utils/country-names";
import { getAllCurrencies } from "@/utils/currency";
import { dbErrorKey } from "@/utils/db-error";
import { formatDay } from "@/utils/local-date";
import { WorkNote } from "./stay-parts";
import { type StayField, stayProblems, staySteps } from "./stay-steps";

const ERRORS = ["stay_date", "stay_limit", "bad_photo", "upload"] as const;
/** The field where a refusal is put right. */
const REFUSED: Partial<Record<string, StayField>> = {
  stay_date: "available_from",
  bad_photo: "photos",
  upload: "photos",
};

type TextName =
  | "title"
  | "town"
  | "available_from"
  | "available_to"
  | "min_nights"
  | "max_nights"
  | "hours_per_week"
  | "pay_per_week";

/** Keys of `help.json`. */
const HELP: Record<
  TextName | "kind" | "place" | "guests" | "days_per_week",
  string
> = {
  kind: "stay.kind",
  place: "stay.place",
  guests: "stay.guests",
  title: "stay.title",
  town: "stay.town",
  available_from: "stay.from",
  available_to: "stay.to",
  min_nights: "stay.minNights",
  max_nights: "stay.maxNights",
  hours_per_week: "stay.hours",
  days_per_week: "stay.days",
  pay_per_week: "stay.pay",
};

const NUMBER = { autoComplete: "off", inputMode: "numeric" } as const;

export function StayForm({ stay, userId }: { stay?: Stay; userId: string }) {
  const { t, i18n } = useTranslation("stays");
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const stored = useRef(new Map<File, string>());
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
  const send = useSendOnce(save.mutateAsync);
  const form = useAppForm({
    defaultValues: stay ? toStayValues(stay) : EMPTY_STAY,
    onSubmit: async ({ value }) => {
      const checked = checkStay(value);
      if ("row" in checked) {
        await send({ row: checked.row, photos: value.photos });
      }
    },
  });
  const editing = Boolean(stay);
  const values = useStore(form.store, (state) => state.values);
  const work = values.kind === "work";
  const steps = useFormSteps<StayField>({
    steps: staySteps(t, work, editing),
    problems: stayProblems(t, values),
    editing,
    resumed: false,
  });
  const failure = save.isError ? dbErrorKey(save.error, ERRORS) : null;

  const text = (
    name: TextName,
    label: string,
    more: Pick<
      React.ComponentProps<"input">,
      "autoComplete" | "inputMode" | "maxLength" | "required" | "type"
    > = {}
  ) => (
    <form.AppField name={name}>
      {(field) => (
        <field.TextField
          error={steps.problem(name)}
          help={HELP[name]}
          label={label}
          name={name}
          {...more}
        />
      )}
    </form.AppField>
  );
  const upTo = (most: number) =>
    Array.from({ length: most }, (_, index) => ({
      value: String(index + 1),
      label: String(index + 1),
    }));
  const choice = (
    name: "kind" | "place" | "guests" | "days_per_week",
    label: string,
    options: { value: string; label: string }[],
    required?: boolean
  ) => (
    <form.AppField name={name}>
      {(field) => (
        <field.Choice
          error={steps.problem(name)}
          help={HELP[name]}
          label={label}
          name={name}
          options={options}
          required={required}
        />
      )}
    </form.AppField>
  );

  const content: Record<string, ReactNode> = {
    offer: (
      <>
        {choice(
          "kind",
          t("form.kind"),
          STAY_KINDS.map((value) => ({ value, label: t(`kinds.${value}`) }))
        )}
        {choice(
          "place",
          t("form.place"),
          STAY_PLACES.map((value) => ({ value, label: t(`places.${value}`) }))
        )}
        {choice("guests", t("form.guests"), upTo(MAX_GUESTS))}
        <fieldset aria-labelledby="stay-perks">
          <Legend help="stay.perks" id="stay-perks">
            {t("form.perks")}
          </Legend>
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
      </>
    ),
    about: (
      <>
        {text("title", t("form.title"), { required: true })}
        <div className="grid items-start gap-4 sm:grid-cols-2">
          {text("town", t("form.town"), { required: true })}
          <form.AppField name="country_code">
            {(field) => (
              <field.Select
                error={steps.problem("country_code")}
                help="common.country"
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
              error={steps.problem("description")}
              help="stay.description"
              label={t("form.description")}
              maxLength={3000}
              name="description"
              required
              rows={5}
            />
          )}
        </form.AppField>
        <fieldset aria-labelledby="stay-photos" className="min-w-0">
          <Legend help="stay.photos" id="stay-photos">
            {t("form.photos")}
          </Legend>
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
        </fieldset>
      </>
    ),
    help: (
      <>
        <WorkNote country={values.country_code} />
        <form.AppField name="tasks">
          {(field) => (
            <field.Textarea
              error={steps.problem("tasks")}
              help="stay.tasks"
              label={t("form.tasks")}
              maxLength={1000}
              name="tasks"
              required
              rows={3}
            />
          )}
        </form.AppField>
        {text("hours_per_week", t("form.hours"), {
          required: true,
          ...NUMBER,
        })}
        {choice("days_per_week", t("form.days"), upTo(MAX_DAYS), true)}
        <div className="grid items-start gap-4 sm:grid-cols-2">
          {text("pay_per_week", t("form.pay"), {
            autoComplete: "off",
            inputMode: "decimal",
          })}
          <form.AppField name="currency">
            {(field) => (
              <field.Select
                help="common.currency"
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
      </>
    ),
    when: (
      <div className="grid grid-cols-2 items-start gap-4">
        {text("available_from", t("form.from"), { type: "date" })}
        {text("available_to", t("form.to"), { type: "date" })}
        {text("min_nights", t("form.minNights"), NUMBER)}
        {text("max_nights", t("form.maxNights"), NUMBER)}
      </div>
    ),
    check: (
      <StepSummary
        rows={{
          offer: [
            [t("form.kind"), t(`kinds.${values.kind}`)],
            [t("form.place"), t(`places.${values.place}`)],
            [t("form.guests"), values.guests],
            [
              t("form.perks"),
              STAY_PERKS.filter((perk) => values.perks[perk])
                .map((perk) => t(`perks.${perk}`))
                .join(", "),
            ],
          ],
          about: [
            [t("form.title"), values.title],
            [t("form.town"), values.town],
            [
              t("form.country"),
              values.country_code &&
                countryName(values.country_code, i18n.resolvedLanguage),
            ],
            [t("form.description"), values.description],
            [t("form.photos"), values.photos.length],
          ],
          help: [
            [t("form.tasks"), values.tasks],
            [t("form.hours"), values.hours_per_week],
            [t("form.days"), values.days_per_week],
            [
              t("form.pay"),
              values.pay_per_week &&
                `${values.pay_per_week} ${values.currency}`,
            ],
          ],
          when: [
            [
              t("form.from"),
              values.available_from &&
                formatDay(values.available_from, i18n.resolvedLanguage),
            ],
            [
              t("form.to"),
              values.available_to &&
                formatDay(values.available_to, i18n.resolvedLanguage),
            ],
            [t("form.minNights"), values.min_nights],
            [t("form.maxNights"), values.max_nights],
          ],
        }}
        steps={steps}
      />
    ),
  };

  return (
    <div className="space-y-4" data-testid="stay-form">
      <StepForm
        error={failure && t(`errors.${failure}`)}
        errorField={failure ? REFUSED[failure] : undefined}
        onSend={() => void form.handleSubmit()}
        sending={save.isPending}
        steps={steps}
        submitLabel={t(stay ? "save" : "publish")}
      >
        {content[steps.step.name]}
      </StepForm>
      <DataNote withTerms>{t("dataNote")}</DataNote>
    </div>
  );
}
