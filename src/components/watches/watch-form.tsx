import { useMutation, useQueryClient } from "@tanstack/react-query";
import { type FormEvent, useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { FilterInput } from "@/components/common/filter-input";
import { FilterSelect } from "@/components/common/filter-select";
import { CurrencySelect } from "@/components/forms/currency-select";
import { CountrySelect, PerkChips } from "@/components/jobs/job-filters";
import { categoryLabel } from "@/components/jobs/labels";
import { Field, fieldClass } from "@/components/meet/meet-ui";
import { Button } from "@/components/ui/button";
import { Choice } from "@/components/ui/choice";
import { STAY_KINDS } from "@/services/stays/stay-form";
import {
  MAX_NAME,
  toWatchCriteria,
  WATCH_KINDS,
  type WatchCriteria,
  type WatchKind,
} from "@/services/watches/watch-criteria";
import {
  categoryKey,
  useDescribeWatch,
} from "@/services/watches/watch-summary";
import {
  changeWatch,
  createWatch,
  type ListingWatch,
  type WatchError,
} from "@/services/watches/watches-service";
import type { JobPerk } from "@/types/jobs";
import { LISTING_CATEGORIES, LISTING_CONDITION } from "@/types/listings";
import { JOB_CATEGORIES } from "@/utils/constants";
import { countryOptions } from "@/utils/country-names";
import { getListingConditionLabel } from "@/utils/listing-labels";
import { earliestToday } from "@/utils/local-date";

const EMPTY = {
  name: "",
  search: "",
  category: "",
  condition: "",
  minPrice: "",
  maxPrice: "",
  currency: "CZK",
  place: "",
  country: "",
  perks: [] as string[],
  duration: "",
  toPlace: "",
  dateFrom: "",
  dateTo: "",
};
type Values = typeof EMPTY;

const valuesOf = (watch: ListingWatch): Values => ({
  name: watch.name ?? "",
  search: watch.search ?? "",
  category: watch.category ?? "",
  condition: watch.condition ?? "",
  minPrice: String(watch.min_price ?? ""),
  maxPrice: String(watch.max_price ?? ""),
  currency: watch.currency ?? "CZK",
  place: watch.place ?? "",
  country: watch.country ?? "",
  perks: watch.perks,
  duration: watch.duration ?? "",
  toPlace: watch.to_place ?? "",
  dateFrom: watch.date_from ?? "",
  dateTo: watch.date_to ?? "",
});

type FieldsProps = {
  values: Values;
  set: (patch: Partial<Values>) => void;
};

function ThingFields({
  values,
  set,
  kind,
}: FieldsProps & { kind: "listing" | "rental" }) {
  const { t } = useTranslation(["watches", "translation"]);
  const { t: shared } = useTranslation();
  const id = useId();
  return (
    <>
      <FilterInput
        help="watch.search"
        id={`${id}-search`}
        label={t("watches:form.search")}
        onChange={(search) => set({ search })}
        value={values.search}
      />
      <div className="grid grid-cols-2 items-end gap-3 sm:col-span-2 sm:gap-4">
        <FilterSelect
          help="watch.category"
          id={`${id}-category`}
          label={t("watches:form.category")}
          onChange={(category) => set({ category })}
          options={Object.values(LISTING_CATEGORIES)
            // Vehicles are not lent here.
            .filter((value) => kind === "listing" || value !== "vehicle")
            .map((value) => ({ value, label: t(categoryKey(value)) }))}
          value={values.category}
        />
        <FilterSelect
          help="listing.condition"
          id={`${id}-condition`}
          label={t("translation:listings.filters.condition")}
          onChange={(condition) => set({ condition })}
          options={Object.values(LISTING_CONDITION).map((value) => ({
            value,
            label: getListingConditionLabel(shared, value),
          }))}
          value={values.condition}
        />
      </div>
      <div className="grid grid-cols-2 items-end gap-3 sm:col-span-2 sm:gap-4">
        <FilterInput
          help="watch.price"
          id={`${id}-min-price`}
          label={t("watches:form.minPrice")}
          onChange={(minPrice) => set({ minPrice })}
          type="number"
          value={values.minPrice}
        />
        <FilterInput
          help="watch.price"
          id={`${id}-price`}
          label={t("watches:form.maxPrice")}
          onChange={(maxPrice) => set({ maxPrice })}
          type="number"
          value={values.maxPrice}
        />
      </div>
      <CurrencySelect
        className="min-w-0 [&_[role=combobox]]:min-h-11"
        help="watch.currency"
        label={t("watches:form.currency")}
        onChange={(currency) => set({ currency })}
        value={values.currency as "CZK"}
      />
      <FilterInput
        help="watch.place"
        id={`${id}-place`}
        label={t("watches:form.place")}
        onChange={(place) => set({ place })}
        value={values.place}
      />
    </>
  );
}

function JobFields({ values, set }: FieldsProps) {
  const { t } = useTranslation(["translation", "watches"]);
  const id = useId();
  return (
    <>
      <FilterInput
        help="watch.search"
        id={`${id}-search`}
        label={t("watches:form.search")}
        onChange={(search) => set({ search })}
        value={values.search}
      />
      <Field help="watch.country" label={t("jobs.browse.country")}>
        <CountrySelect
          onChange={(country) => set({ country })}
          value={values.country}
        />
      </Field>
      <FilterInput
        help="watch.place"
        id={`${id}-place`}
        label={t("jobs.browse.city")}
        onChange={(place) => set({ place })}
        value={values.place}
      />
      <FilterSelect
        help="watch.category"
        id={`${id}-category`}
        label={t("jobs.browse.category")}
        onChange={(category) => set({ category })}
        options={JOB_CATEGORIES.map(({ value }) => ({
          value,
          label: categoryLabel(t, value),
        }))}
        value={values.category}
      />
      <div className="min-w-0 sm:col-span-2">
        <PerkChips
          loading={false}
          search={{ perks: values.perks as JobPerk[] }}
          update={({ perks }) => set({ perks: perks ?? [] })}
        />
      </div>
      <p className="text-muted-foreground text-sm sm:col-span-2">
        {t("watches:form.jobNote")}
      </p>
    </>
  );
}

function RideFields({ values, set }: FieldsProps) {
  const { t } = useTranslation("watches");
  const id = useId();
  return (
    <>
      <FilterInput
        help="watch.place"
        id={`${id}-place`}
        label={t("form.from")}
        onChange={(place) => set({ place })}
        value={values.place}
      />
      <FilterInput
        help="watch.to"
        id={`${id}-to`}
        label={t("form.to")}
        onChange={(toPlace) => set({ toPlace })}
        value={values.toPlace}
      />
      <Field help="watch.dates" label={t("form.dateFrom")}>
        <input
          className={fieldClass}
          min={earliestToday()}
          onChange={(event) => set({ dateFrom: event.target.value })}
          type="date"
          value={values.dateFrom}
        />
      </Field>
      <Field help="watch.dates" label={t("form.dateTo")}>
        <input
          className={fieldClass}
          min={values.dateFrom || earliestToday()}
          onChange={(event) => set({ dateTo: event.target.value })}
          type="date"
          value={values.dateTo}
        />
      </Field>
    </>
  );
}

function StayFields({ values, set }: FieldsProps) {
  const { t, i18n } = useTranslation("stays");
  const id = useId();
  return (
    <>
      <FilterInput
        help="watch.place"
        id={`${id}-town`}
        label={t("form.town")}
        onChange={(place) => set({ place })}
        value={values.place}
      />
      <FilterSelect
        help="watch.country"
        id={`${id}-country`}
        label={t("form.country")}
        onChange={(country) => set({ country })}
        options={countryOptions(i18n.resolvedLanguage).map(
          ({ code, name }) => ({ value: code, label: name })
        )}
        value={values.country}
      />
      <FilterSelect
        help="stay.kind"
        id={`${id}-kind`}
        label={t("form.kind")}
        onChange={(category) => set({ category })}
        options={STAY_KINDS.map((value) => ({
          value,
          label: t(`kinds.${value}`),
        }))}
        value={values.category}
      />
    </>
  );
}

type WatchFormProps = {
  ownerId: string;
  /** Changes this one; without it a new one is made. */
  watch?: ListingWatch;
  /** No more can be added. */
  full?: boolean;
  onSaved?: () => void;
};

export function WatchForm({ ownerId, watch, full, onSaved }: WatchFormProps) {
  const { t } = useTranslation("watches");
  const describe = useDescribeWatch();
  const queryClient = useQueryClient();
  const [kind, setKind] = useState<WatchKind>(watch?.kind ?? "listing");
  const [values, setValues] = useState(watch ? valuesOf(watch) : EMPTY);
  const [nothing, setNothing] = useState(false);
  const save = useMutation({
    mutationFn: (criteria: WatchCriteria) => {
      // Notifications about jobs are called by this name.
      const name =
        values.name.trim() || describe(criteria).slice(0, MAX_NAME).trim();
      return watch
        ? changeWatch(watch.id, criteria, name)
        : createWatch(ownerId, criteria, name);
    },
    onSuccess: () => {
      setValues(EMPTY);
      onSaved?.();
      return queryClient.invalidateQueries({ queryKey: ["listing-watches"] });
    },
  });
  const set = (patch: Partial<Values>) => {
    setNothing(false);
    save.reset();
    setValues((previous) => ({ ...previous, ...patch }));
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const criteria = toWatchCriteria({
      kind,
      ...values,
      minPrice: Number(values.minPrice),
      maxPrice: Number(values.maxPrice),
    });
    if (criteria) {
      save.mutate(criteria);
    } else {
      setNothing(true);
    }
  };
  const failure = save.error
    ? ((save.error as WatchError).reason ?? "failed")
    : null;
  const fields = { values, set };

  return (
    <form className="space-y-4" noValidate onSubmit={submit}>
      <p className="text-muted-foreground text-sm">{t("form.hint")}</p>
      <div className="grid gap-4 sm:grid-cols-2">
        {!watch && (
          <Choice
            className="sm:col-span-2"
            help="watch.kind"
            label={t("form.kind")}
            name="kind"
            onChange={(next) => {
              setKind(next);
              // A category or a place means something else elsewhere.
              set({ ...EMPTY, name: values.name });
            }}
            options={WATCH_KINDS.map((value) => ({
              value,
              label: t(`kinds.${value}`),
            }))}
            value={kind}
          />
        )}
        <Field help="watch.name" label={t("form.name")}>
          <input
            className={fieldClass}
            maxLength={MAX_NAME}
            onChange={(event) => set({ name: event.target.value })}
            value={values.name}
          />
        </Field>
        {(kind === "listing" || kind === "rental") && (
          <ThingFields {...fields} kind={kind} />
        )}
        {kind === "job" && <JobFields {...fields} />}
        {kind === "ride" && <RideFields {...fields} />}
        {kind === "stay" && <StayFields {...fields} />}
      </div>
      <div aria-live="polite" className="text-danger text-sm">
        {nothing && <p>{t("error.empty")}</p>}
        {failure && (
          <p>
            {t(
              watch && failure === "failed" ? "error.save" : `error.${failure}`
            )}
          </p>
        )}
        {full && !failure && <p>{t("error.limit")}</p>}
      </div>
      <Button disabled={full} loading={save.isPending} type="submit">
        {t(watch ? "save" : "form.submit")}
      </Button>
    </form>
  );
}
