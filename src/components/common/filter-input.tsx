import type * as React from 'react';

export interface FilterInputProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: 'text' | 'number';
  className?: string;
}

export const FilterInput: React.FC<FilterInputProps> = ({
  id,
  label,
  value,
  onChange,
  placeholder,
  type = 'text',
  className = '',
}) => {
  return (
    <div className={className}>
      <label
        className="mb-2 block font-medium text-gray-700 text-sm"
        htmlFor={id}
      >
        {label}
      </label>
      <input
        className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
        id={id}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        type={type}
        value={value}
      />
    </div>
  );
};

