import { type ReactNode, useId } from "react";
import { Label } from "@/components/ui/label";

type FieldProps = {
  label: string;
  className?: string;
  children: (id: string) => ReactNode;
};

/** A field under its name. */
export function Field({ label, className = "", children }: FieldProps) {
  const id = useId();
  return (
    <div className={`space-y-1.5 ${className}`}>
      <Label className="leading-normal" htmlFor={id}>
        {label}
      </Label>
      {children(id)}
    </div>
  );
}
