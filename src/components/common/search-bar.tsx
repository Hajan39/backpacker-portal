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
      <Search className="-translate-y-1/2 absolute top-1/2 left-3 h-5 w-5 text-gray-400" />
      <input
        className="h-11 w-full rounded-xl border border-slate-200 bg-white pr-4 pl-10 text-base shadow-sm transition focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/30 sm:text-sm"
        onChange={(e) => onSearchChange(e.target.value)}
        onKeyDown={onSearchKeyDown}
        placeholder={placeholder || t("common.search.placeholder", "Search...")}
        type="text"
        value={searchQuery}
      />
    </div>
  );
};
