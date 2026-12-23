import { useTranslation } from "react-i18next";
import { currentMonth, FIRST_YEAR } from "@/services/employers/review-form";

export const fieldClass =
  "h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-base focus:border-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-600 sm:text-sm";
export const labelClass = "mb-1 block font-medium text-slate-800 text-sm";

const MONTHS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

/** Two lists, because `type="month"` is not supported by every browser. */
export function MonthSelect({
  id,
  legend,
  value,
  onChange,
}: {
  id: string;
  legend: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const { t, i18n } = useTranslation("employers");
  const [year = "", month = ""] = value.split("-");
  const thisYear = Number(currentMonth().slice(0, 4));
  const years = Array.from(
    { length: thisYear - FIRST_YEAR + 1 },
    (_, index) => thisYear - index
  );
  const monthName = (index: number) =>
    new Date(Date.UTC(2000, index, 15)).toLocaleDateString(i18n.language, {
      month: "long",
      timeZone: "UTC",
    });
  return (
    <fieldset className="min-w-0">
      <legend className={labelClass}>{legend}</legend>
      <div className="grid grid-cols-2 gap-2">
        <select
          aria-label={`${legend}: ${t("form.month")}`}
          className={fieldClass}
          id={`${id}-month`}
          onChange={(e) => onChange(`${year}-${e.target.value}`)}
          value={month}
        >
          <option value="">{t("form.month")}</option>
          {MONTHS.map((number) => (
            <option key={number} value={String(number).padStart(2, "0")}>
              {monthName(number - 1)}
            </option>
          ))}
        </select>
        <select
          aria-label={`${legend}: ${t("form.year")}`}
          className={fieldClass}
          id={`${id}-year`}
          onChange={(e) => onChange(`${e.target.value}-${month}`)}
          value={year}
        >
          <option value="">{t("form.year")}</option>
          {years.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      </div>
    </fieldset>
  );
}

/** A row of radio buttons; `options` are [value, visible text]. */
export function Choice<T extends number | boolean>({
  name,
  legend,
  options,
  value,
  onChange,
}: {
  name: string;
  legend: string;
  options: [T, string][];
  value: T | null;
  onChange: (value: T) => void;
}) {
  return (
    <fieldset data-testid={`choice-${name}`}>
      <legend className={labelClass}>{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map(([option, text]) => (
          <label
            className="flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-xl border border-slate-300 bg-white px-3 text-slate-800 text-sm has-checked:border-primary-800 has-checked:bg-primary-800 has-checked:text-white has-focus-visible:ring-2 has-focus-visible:ring-primary-600 has-focus-visible:ring-offset-2"
            key={String(option)}
          >
            <input
              checked={value === option}
              className="sr-only"
              name={name}
              onChange={() => onChange(option)}
              type="radio"
            />
            {text}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
