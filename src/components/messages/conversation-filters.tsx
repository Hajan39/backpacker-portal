import { Briefcase, type LucideIcon, ShoppingBag, User } from "lucide-react";
import type React from "react";
import { useTranslation } from "react-i18next";
import { Segmented, SegmentedItem } from "@/components/ui/segmented";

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
    <div className="shrink-0 overflow-x-auto border-border border-b px-4 py-2 [scrollbar-width:none]">
      <Segmented className="flex w-full min-w-fit">
        {filters.map(({ type, label, Icon }) => (
          <SegmentedItem
            aria-pressed={activeFilter === type}
            className="flex-1"
            key={type}
            onClick={() => onFilterChange(type)}
          >
            {Icon && (
              <Icon aria-hidden="true" className="size-4 max-lg:hidden" />
            )}
            {label}
          </SegmentedItem>
        ))}
      </Segmented>
    </div>
  );
};
