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
      className="mb-2 block font-medium text-foreground text-sm"
      htmlFor={id}
    >
      {label}
    </label>
    <input
      className="h-11 w-full rounded-xl border border-border bg-card px-3 text-base focus:border-primary focus:outline-none focus:ring-1 focus:ring-ring sm:text-sm"
      id={id}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      type={type}
      value={value}
    />
  </div>
);
