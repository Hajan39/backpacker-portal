import { X } from "lucide-react";
import type * as React from "react";
import { useTranslation } from "react-i18next";
import { Badge } from "@/components/ui/badge";

export type ActiveFilter = {
  label: string;
  value: string;
  onRemove: () => void;
};

export type ActiveFiltersProps = {
  filters: ActiveFilter[];
  onClearAll?: () => void;
  className?: string;
};

export const ActiveFilters: React.FC<ActiveFiltersProps> = ({
  filters,
  onClearAll,
  className = "",
}) => {
  const { t } = useTranslation();
  if (filters.length === 0) {
    return null;
  }

  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`}>
      {filters.map((filter) => (
        <Badge
          className="flex items-center gap-1.5 px-3 py-1 text-sm"
          key={filter.value}
          variant="secondary"
        >
          <span>{filter.label}:</span>
          <span className="font-medium">{filter.value}</span>
          <button
            aria-label={t("common.filters.removeFilter", {
              label: filter.label,
            })}
            className="ml-1 inline-flex min-h-[20px] min-w-[20px] items-center justify-center rounded-full hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-primary-500"
            onClick={filter.onRemove}
            type="button"
          >
            <X className="h-3 w-3" />
          </button>
        </Badge>
      ))}
      {onClearAll && filters.length > 1 && (
        <button
          className="font-medium text-primary-600 text-sm hover:text-primary-700"
          onClick={onClearAll}
          type="button"
        >
          {t("common.filters.clearAll")}
        </button>
      )}
    </div>
  );
};
