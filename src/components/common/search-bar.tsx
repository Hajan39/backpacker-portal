import { Search } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type * as React from 'react';

export interface SearchBarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onSearchKeyDown?: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  placeholder?: string;
  className?: string;
}

export const SearchBar: React.FC<SearchBarProps> = ({
  searchQuery,
  onSearchChange,
  onSearchKeyDown,
  placeholder,
  className = '',
}) => {
  const { t } = useTranslation();

  return (
    <div className={`relative max-w-md flex-1 ${className}`}>
      <Search className="-translate-y-1/2 absolute top-1/2 left-3 h-5 w-5 text-gray-400" />
      <input
        className="w-full rounded-lg border border-gray-300 py-2 pr-4 pl-10 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
        onChange={(e) => onSearchChange(e.target.value)}
        onKeyDown={onSearchKeyDown}
        placeholder={placeholder || t('common.search.placeholder', 'Search...')}
        type="text"
        value={searchQuery}
      />
    </div>
  );
};

