import { type ReactNode, useId } from "react";
import { FieldHelp } from "@/components/ui/field-help";
import { Label } from "@/components/ui/label";

type FieldProps = {
  label: string;
  /** What to fill in, in a sentence. */
  help?: string;
  required?: boolean;
  className?: string;
  children: (id: string) => ReactNode;
};

/** A field under its name. */
export function Field({
  label,
  help,
  required,
  className = "",
  children,
}: FieldProps) {
  const id = useId();
  return (
    <div className={`space-y-1.5 ${className}`}>
      <div className="flex items-center justify-between gap-2">
        <Label
          className="leading-normal"
          htmlFor={id}
          id={`${id}-label`}
          required={required}
        >
          {label}
        </Label>
        {help && <FieldHelp labelId={`${id}-label`} text={help} />}
      </div>
      {children(id)}
    </div>
  );
}
