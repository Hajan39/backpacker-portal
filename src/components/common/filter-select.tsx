import { useTranslation } from 'react-i18next';
import type * as React from 'react';

export interface FilterSelectOption {
  value: string;
  label: string;
}

export interface FilterSelectProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: FilterSelectOption[];
  className?: string;
}

export const FilterSelect: React.FC<FilterSelectProps> = ({
  id,
  label,
  value,
  onChange,
  options,
  className = '',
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
        className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
        id={id}
        onChange={(e) => onChange(e.target.value)}
        value={value}
      >
        <option value="">{t('common.all', 'All')}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
};

