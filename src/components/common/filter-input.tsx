import type * as React from "react";

export type FilterInputProps = {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: "text" | "number";
  className?: string;
};

export const FilterInput: React.FC<FilterInputProps> = ({
  id,
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  className = "",
}) => (
  <div className={className}>
    <label
      className="mb-2 block font-medium text-gray-700 text-sm"
      htmlFor={id}
    >
      {label}
    </label>
    <input
      className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500 sm:text-sm"
      id={id}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      type={type}
      value={value}
    />
  </div>
);
