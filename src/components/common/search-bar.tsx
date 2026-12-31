import { Search } from "lucide-react";
import type * as React from "react";
import { useTranslation } from "react-i18next";

export type SearchBarProps = {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onSearchKeyDown?: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  placeholder?: string;
  className?: string;
};

export const SearchBar: React.FC<SearchBarProps> = ({
  searchQuery,
  onSearchChange,
  onSearchKeyDown,
  placeholder,
  className = "",
}) => {
  const { t } = useTranslation();

  return (
    <div className={`relative min-w-0 max-w-md flex-1 ${className}`}>
      <Search className="absolute top-1/2 left-3 size-4.5 -translate-y-1/2 text-muted-foreground" />
      <input
        className="h-11 w-full rounded-lg border border-input bg-card pr-4 pl-10 text-base shadow-xs transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/30 sm:text-sm"
        onChange={(e) => onSearchChange(e.target.value)}
        onKeyDown={onSearchKeyDown}
        placeholder={placeholder || t("common.search.placeholder", "Search...")}
        type="text"
        value={searchQuery}
      />
    </div>
  );
};
