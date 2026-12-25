import type * as React from "react";
import { useTranslation } from "react-i18next";

export type FilterSelectOption = {
  value: string;
  label: string;
};

export type FilterSelectProps = {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: FilterSelectOption[];
  className?: string;
};

export const FilterSelect: React.FC<FilterSelectProps> = ({
  id,
  label,
  value,
  onChange,
  options,
  className = "",
}) => {
  const { t } = useTranslation();

  return (
    <div className={className}>
      <label
        className="mb-2 block font-medium text-foreground text-sm"
        htmlFor={id}
      >
        {label}
      </label>
      <select
        className="h-11 w-full rounded-xl border border-border bg-card px-3 text-base focus:border-primary focus:outline-none focus:ring-1 focus:ring-ring sm:text-sm"
        id={id}
        onChange={(e) => onChange(e.target.value)}
        value={value}
      >
        <option value="">{t("common.all", "All")}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
};
