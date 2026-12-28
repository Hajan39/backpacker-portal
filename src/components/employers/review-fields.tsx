import { useTranslation } from "react-i18next";
import { RequiredMark } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { currentMonth, FIRST_YEAR } from "@/services/employers/review-form";

export const fieldClass =
  "h-11 w-full rounded-xl border border-input bg-card px-3 text-base focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring sm:text-sm";
export const labelClass = "mb-1 block font-medium text-foreground text-sm";

const MONTHS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

/** A required month: two lists, because not every browser has `type="month"`. */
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
      <legend className={labelClass}>
        {legend}
        <RequiredMark />
      </legend>
      <div className="grid grid-cols-2 gap-2">
        <NativeSelect
          aria-label={`${legend}: ${t("form.month")}`}
          id={`${id}-month`}
          onChange={(e) => onChange(`${year}-${e.target.value}`)}
          required
          value={month}
        >
          <option value="">{t("form.month")}</option>
          {MONTHS.map((number) => (
            <option key={number} value={String(number).padStart(2, "0")}>
              {monthName(number - 1)}
            </option>
          ))}
        </NativeSelect>
        <NativeSelect
          aria-label={`${legend}: ${t("form.year")}`}
          id={`${id}-year`}
          onChange={(e) => onChange(`${e.target.value}-${month}`)}
          required
          value={year}
        >
          <option value="">{t("form.year")}</option>
          {years.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </NativeSelect>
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
  required,
}: {
  name: string;
  legend: string;
  options: [T, string][];
  value: T | null;
  onChange: (value: T) => void;
  required?: boolean;
}) {
  return (
    <fieldset data-testid={`choice-${name}`}>
      <legend className={labelClass}>
        {legend}
        {required && <RequiredMark />}
      </legend>
      <div className="flex flex-wrap gap-2">
        {options.map(([option, text]) => (
          <label
            className="flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-xl border border-input bg-card px-3 text-foreground text-sm has-checked:border-primary has-checked:bg-primary has-checked:text-white has-focus-visible:ring-2 has-focus-visible:ring-ring has-focus-visible:ring-offset-2"
            key={String(option)}
          >
            <input
              checked={value === option}
              className="sr-only"
              name={name}
              onChange={() => onChange(option)}
              required={required}
              type="radio"
            />
            {text}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
