import type * as React from "react";
import { Label } from "@/components/ui/label";

export type FilterInputProps = {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: "text" | "number";
  className?: string;
  /** A key of `help.json`. */
  help?: string;
};

export const FilterInput: React.FC<FilterInputProps> = ({
  id,
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  className = "",
  help,
}) => (
  <div className={className}>
    <Label
      className="mb-1 block text-foreground leading-5"
      help={help}
      htmlFor={id}
    >
      {label}
    </Label>
    <input
      className="h-11 w-full rounded-lg border border-input bg-card px-3 text-base focus:border-primary focus:outline-none focus:ring-1 focus:ring-ring sm:text-sm"
      id={id}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      type={type}
      value={value}
    />
  </div>
);
