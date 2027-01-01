import type * as React from "react";
import { useTranslation } from "react-i18next";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";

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
  /** A key of `help.json`. */
  help?: string;
};

export const FilterSelect: React.FC<FilterSelectProps> = ({
  id,
  label,
  value,
  onChange,
  options,
  className = "",
  help,
}) => {
  const { t } = useTranslation();

  return (
    <div className={className}>
      <Label
        className="mb-1 block text-foreground leading-5"
        help={help}
        htmlFor={id}
      >
        {label}
      </Label>
      <NativeSelect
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
      </NativeSelect>
    </div>
  );
};
