import { X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import type * as React from 'react';

export interface ActiveFilter {
  label: string;
  value: string;
  onRemove: () => void;
}

export interface ActiveFiltersProps {
  filters: ActiveFilter[];
  onClearAll?: () => void;
  className?: string;
}

export const ActiveFilters: React.FC<ActiveFiltersProps> = ({
  filters,
  onClearAll,
  className = '',
}) => {
  if (filters.length === 0) {
    return null;
  }

  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`}>
      {filters.map((filter, index) => (
        <Badge
          key={index}
          variant="secondary"
          className="flex items-center gap-1.5 px-3 py-1 text-sm"
        >
          <span>{filter.label}:</span>
          <span className="font-medium">{filter.value}</span>
          <button
            className="ml-1 rounded-full hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-primary-500"
            onClick={filter.onRemove}
            type="button"
            aria-label={`Remove ${filter.label} filter`}
          >
            <X className="h-3 w-3" />
          </button>
        </Badge>
      ))}
      {onClearAll && filters.length > 1 && (
        <button
          className="text-primary-600 text-sm hover:text-primary-700 font-medium"
          onClick={onClearAll}
          type="button"
        >
          Clear all
        </button>
      )}
    </div>
  );
};

