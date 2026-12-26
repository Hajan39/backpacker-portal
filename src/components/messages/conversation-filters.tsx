import { Briefcase, type LucideIcon, ShoppingBag, User } from "lucide-react";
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
    Icon?: LucideIcon;
  }> = [
    { type: "ALL", label: t("messages.filters.all", "All") },
    {
      type: "LISTING",
      label: t("messages.filters.listings", "Listings"),
      Icon: ShoppingBag,
    },
    { type: "JOB", label: t("messages.filters.jobs", "Jobs"), Icon: Briefcase },
    { type: "USER", label: t("messages.filters.direct", "Direct"), Icon: User },
  ];

  return (
    <div className="flex shrink-0 gap-2 overflow-x-auto border-border border-b px-4 py-2 [scrollbar-width:none]">
      {filters.map((filter) => (
        <button
          aria-pressed={activeFilter === filter.type}
          className={`inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-sm transition-colors ${
            activeFilter === filter.type
              ? "border-primary bg-primary text-white"
              : "border-input text-foreground hover:border-primary hover:bg-primary-soft"
          }`}
          key={filter.type}
          onClick={() => onFilterChange(filter.type)}
          type="button"
        >
          {filter.Icon && (
            <filter.Icon aria-hidden="true" className="size-4 max-sm:hidden" />
          )}
          {filter.label}
        </button>
      ))}
    </div>
  );
};
