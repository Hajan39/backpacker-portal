import type React from "react";
import { useTranslation } from "react-i18next";

type ConversationType = "ALL" | "LISTING" | "JOB" | "USER";

type ConversationFiltersProps = {
  activeFilter: ConversationType;
  onFilterChange: (filter: ConversationType) => void;
};

export const ConversationFilters: React.FC<ConversationFiltersProps> = ({
  activeFilter,
  onFilterChange,
}) => {
  const { t } = useTranslation();

  const filters: Array<{
    type: ConversationType;
    label: string;
    icon?: string;
  }> = [
    { type: "ALL", label: t("messages.filters.all", "All") },
    {
      type: "LISTING",
      label: t("messages.filters.listings", "Listings"),
      icon: "📦",
    },
    { type: "JOB", label: t("messages.filters.jobs", "Jobs"), icon: "💼" },
    { type: "USER", label: t("messages.filters.direct", "Direct"), icon: "👤" },
  ];

  return (
    <div className="mb-3 flex flex-wrap gap-2">
      {filters.map((filter) => (
        <button
          className={`rounded-full border px-3 py-1 text-xs transition-colors ${
            activeFilter === filter.type
              ? "border-primary-600 bg-primary-600 text-white"
              : "border-gray-300 text-gray-700 hover:border-primary-400 hover:bg-primary-50"
          }`}
          key={filter.type}
          onClick={() => onFilterChange(filter.type)}
          type="button"
        >
          {filter.icon && `${filter.icon} `}
          {filter.label}
        </button>
      ))}
    </div>
  );
};
