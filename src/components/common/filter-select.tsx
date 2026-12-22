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
        className="mb-2 block font-medium text-gray-700 text-sm"
        htmlFor={id}
      >
        {label}
      </label>
      <select
        className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500 sm:text-sm"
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
