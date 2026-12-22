import { Search } from "lucide-react";
import { useId } from "react";
import { useTranslation } from "react-i18next";
import { categoryLabel, perkLabel } from "@/components/jobs/labels";
import { useDebouncedText } from "@/hooks/use-job-search";
import { cn } from "@/lib/utils";
import type { JobFacets, JobPerk } from "@/types/jobs";
import { JOB_CATEGORIES, JOB_DURATIONS } from "@/utils/constants";
import { COMMON_COUNTRIES, countryFlag, countryName } from "@/utils/job-format";
import type { JobSearch } from "@/utils/job-search";

/** The perk chips, most used first. */
export const PERK_CHIPS: JobPerk[] = [
  "accommodation",
  "no_experience",
  "seasonal",
  "working_holiday",
  "visa_sponsorship",
  "ski",
  "summer",
  "immediate_start",
];

export const FIELD_CLASS =
  "h-11 w-full min-w-0 rounded-xl border border-slate-300 bg-white px-3 text-base text-slate-900 placeholder:text-slate-500 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/40 md:text-sm";
const LABEL_CLASS = "mb-1 block font-medium text-slate-700 text-sm";

type TextFieldProps = {
  value: string;
  onCommit: (value: string) => void;
  label: string;
  placeholder: string;
  search?: boolean;
  hideLabel?: boolean;
};

export function DebouncedField({
  value,
  onCommit,
  label,
  placeholder,
  search = false,
  hideLabel = false,
}: TextFieldProps) {
  const id = useId();
  const { draft, onChange, flush } = useDebouncedText(value, onCommit);

  return (
    <div className="min-w-0">
      <label className={hideLabel ? "sr-only" : LABEL_CLASS} htmlFor={id}>
        {label}
      </label>
      <div className="relative">
        {search && (
          <Search
            aria-hidden="true"
            className="-translate-y-1/2 pointer-events-none absolute top-1/2 left-3 size-5 text-slate-500"
          />
        )}
        <input
          className={cn(FIELD_CLASS, search && "pl-10")}
          enterKeyHint="search"
          id={id}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={(event) => event.key === "Enter" && flush()}
          placeholder={placeholder}
          type={search ? "search" : "text"}
          value={draft}
        />
      </div>
    </div>
  );
}

type CountrySelectProps = {
  value: string;
  onChange: (code: string) => void;
  facets?: JobFacets;
  className?: string;
  id?: string;
  name?: string;
};

/** Countries that have jobs, with counts; a plain list if counts fail. */
export function CountrySelect({
  value,
  onChange,
  facets,
  className,
  id,
  name,
}: CountrySelectProps) {
  const { t, i18n } = useTranslation();
  const counts = facets?.country;
  const codes = counts
    ? Object.keys(counts).filter((code) => counts[code] > 0)
    : [...COMMON_COUNTRIES];
  if (value && !codes.includes(value)) {
    codes.push(value);
  }
  const options = codes
    .map((code) => ({
      code,
      name: countryName(code, i18n.language),
      count: counts?.[code],
    }))
    .sort(
      (a, b) =>
        (b.count ?? 0) - (a.count ?? 0) ||
        a.name.localeCompare(b.name, i18n.language)
    );

  return (
    <select
      aria-label={id ? undefined : t("jobs.browse.country", "Country")}
      className={cn(FIELD_CLASS, className)}
      id={id}
      name={name}
      onChange={(event) => onChange(event.target.value)}
      value={value}
    >
      <option value="">{t("jobs.browse.anyCountry", "All countries")}</option>
      {options.map((option) => (
        <option key={option.code} value={option.code}>
          {`${countryFlag(option.code)} ${option.name}`}
          {option.count === undefined ? "" : ` (${option.count})`}
        </option>
      ))}
    </select>
  );
}

type FieldsProps = {
  search: JobSearch;
  update: (patch: JobSearch) => void;
  facets?: JobFacets;
};

/** Country, city and category. */
export function LocationFields({ search, update, facets }: FieldsProps) {
  const { t } = useTranslation();
  const countryId = useId();
  const categoryId = useId();

  return (
    <>
      <div className="min-w-0">
        <label className={LABEL_CLASS} htmlFor={countryId}>
          {t("jobs.browse.country", "Country")}
        </label>
        <CountrySelect
          facets={facets}
          id={countryId}
          onChange={(country) => update({ country })}
          value={search.country ?? ""}
        />
      </div>
      <DebouncedField
        label={t("jobs.browse.city", "City or region")}
        onCommit={(location) => update({ location })}
        placeholder={t("jobs.browse.cityPlaceholder", "e.g. Queenstown")}
        value={search.location ?? ""}
      />
      <div className="min-w-0">
        <label className={LABEL_CLASS} htmlFor={categoryId}>
          {t("jobs.browse.category", "Category")}
        </label>
        <select
          className={FIELD_CLASS}
          id={categoryId}
          onChange={(event) => update({ category: event.target.value })}
          value={search.category ?? ""}
        >
          <option value="">
            {t("jobs.browse.anyCategory", "All categories")}
          </option>
          {JOB_CATEGORIES.map(({ value }) => {
            const count = facets ? (facets.category[value] ?? 0) : undefined;
            return (
              <option key={value} value={value}>
                {categoryLabel(t, value)}
                {count === undefined ? "" : ` (${count})`}
              </option>
            );
          })}
        </select>
      </div>
    </>
  );
}

/**
 * Filters fewer adverts can answer: half of them do not state a length, so it
 * stays out of the way until asked for.
 */
export function MoreFilters({
  search,
  update,
}: Pick<FieldsProps, "search" | "update">) {
  const { t } = useTranslation();
  const id = useId();

  return (
    <details open={search.duration ? true : undefined}>
      <summary className="inline-flex min-h-11 cursor-pointer items-center font-medium text-primary-800 text-sm underline underline-offset-2">
        {t("jobs.browse.moreFilters", "More filters")}
      </summary>
      <div className="max-w-xs pb-2">
        <label className={LABEL_CLASS} htmlFor={id}>
          {t("jobs.filters.duration", "Duration")}
        </label>
        <select
          className={FIELD_CLASS}
          id={id}
          onChange={(event) => update({ duration: event.target.value })}
          value={search.duration ?? ""}
        >
          <option value="">{t("jobs.filters.any", "Any")}</option>
          {JOB_DURATIONS.map(({ value, label }) => (
            <option key={value} value={value}>
              {t(`jobs.durations.${value}`, label)}
            </option>
          ))}
        </select>
        <p className="mt-1 text-slate-600 text-xs">
          {t(
            "jobs.browse.durationHint",
            "Only adverts that state a length are shown."
          )}
        </p>
      </div>
    </details>
  );
}

const SKELETON_WIDTHS = ["w-44", "w-32", "w-28", "w-36", "w-36", "w-28"];

/** Multi-select perk filters; a job must have all the selected ones. */
export function PerkChips({
  search,
  update,
  facets,
  loading,
  scroll = false,
}: FieldsProps & { loading: boolean; scroll?: boolean }) {
  const { t } = useTranslation();
  const selected = search.perks ?? [];
  const layout = scroll
    ? "-mx-4 flex-nowrap overflow-x-auto px-4 [scrollbar-width:none]"
    : "flex-wrap";

  if (loading) {
    return (
      <div aria-hidden="true" className={cn("flex gap-2 py-1", layout)}>
        {SKELETON_WIDTHS.map((width, index) => (
          <div
            className={cn(
              "h-11 shrink-0 animate-pulse rounded-full bg-slate-200 md:h-9",
              width
            )}
            // biome-ignore lint/suspicious/noArrayIndexKey: static placeholders
            key={index}
          />
        ))}
      </div>
    );
  }

  const chips = PERK_CHIPS.filter(
    (perk) => !facets || selected.includes(perk) || (facets.perk[perk] ?? 0) > 0
  );

  return (
    <fieldset className={cn("flex min-w-0 gap-2 py-1", layout)}>
      <legend className="sr-only">{t("jobs.browse.perks", "Perks")}</legend>
      {chips.map((perk) => {
        const pressed = selected.includes(perk);
        return (
          <button
            aria-pressed={pressed}
            className={cn(
              "inline-flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-4 font-medium text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 md:min-h-9 md:px-3",
              pressed
                ? "border-primary-900 bg-primary-900 text-white"
                : "border-slate-300 bg-white text-slate-700 hover:border-primary-400"
            )}
            key={perk}
            onClick={() =>
              update({
                perks: pressed
                  ? selected.filter((p) => p !== perk)
                  : [...selected, perk],
              })
            }
            type="button"
          >
            {perkLabel(t, perk)}
            {facets && (
              <span
                className={cn(
                  "text-xs",
                  pressed ? "text-primary-100" : "text-slate-500"
                )}
              >
                {facets.perk[perk] ?? 0}
              </span>
            )}
          </button>
        );
      })}
    </fieldset>
  );
}
