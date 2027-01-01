import { useId } from "react";
import { cn } from "@/lib/utils";
import { Legend } from "./label";

type ChoiceProps<T extends string | number | boolean> = {
  name: string;
  label: string;
  /** A key of `help.json`. */
  help?: string;
  options: readonly { value: T; label: string }[];
  value: T | null | undefined;
  onChange: (value: T) => void;
  /** Without it, a second tap on what is chosen takes the answer back. */
  onClear?: () => void;
  required?: boolean;
  error?: string;
  className?: string;
};

/**
 * A few answers next to each other, one tap each. shadcn draws its radio group
 * as circles in a list, which takes a line for every answer.
 */
export function Choice<T extends string | number | boolean>({
  name,
  label,
  help,
  options,
  value,
  onChange,
  onClear,
  required,
  error,
  className,
}: ChoiceProps<T>) {
  const id = useId();
  return (
    <fieldset
      aria-describedby={error ? `${id}-error` : undefined}
      aria-labelledby={`${id}-label`}
      className={cn("min-w-0", className)}
      data-testid={`choice-${name}`}
    >
      <Legend help={help} id={`${id}-label`} required={required}>
        {label}
      </Legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <label
            className="relative flex min-h-11 min-w-11 cursor-pointer touch-manipulation items-center justify-center rounded-lg border border-input bg-card px-3 py-1.5 text-foreground text-sm transition-colors hover:border-primary has-checked:border-primary has-checked:bg-primary has-checked:text-primary-foreground has-focus-visible:ring-[3px] has-focus-visible:ring-ring/50 md:min-h-10"
            key={String(option.value)}
          >
            <input
              aria-invalid={error ? true : undefined}
              checked={value === option.value}
              className="absolute inset-0 size-full cursor-pointer appearance-none rounded-lg outline-none"
              name={`${name}-${id}`}
              onChange={() => onChange(option.value)}
              onClick={() => value === option.value && onClear?.()}
              required={required}
              type="radio"
              value={String(option.value)}
            />
            {option.label}
          </label>
        ))}
      </div>
      {error && (
        <p className="mt-2 text-danger text-sm" id={`${id}-error`} role="alert">
          {error}
        </p>
      )}
    </fieldset>
  );
}
