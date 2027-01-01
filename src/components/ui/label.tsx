"use client";

import { cn } from "@lib/utils";
import { Root } from "@radix-ui/react-label";
import type React from "react";
import { useId } from "react";
import { FieldHelp } from "./field-help";

/**
 * The star of a field that has to be filled in. The control says it itself with
 * `required` or `aria-required`. Drawn by CSS, so the name of the field stays
 * the same for everybody who asks for it.
 */
function RequiredMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn("ml-0.5 text-danger after:content-['*']", className)}
      data-slot="required-mark"
    />
  );
}

function Label({
  children,
  className,
  required = false,
  help,
  ...props
}: React.ComponentProps<typeof Root> & {
  required?: boolean;
  /** What to fill in: a key of `help.json`, behind a question mark. */
  help?: string;
}) {
  const ownId = useId();
  const labelId = props.id ?? ownId;
  const label = (
    <Root
      className={cn(
        "flex select-none items-center gap-2 font-medium text-sm leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-50 group-data-[disabled=true]:pointer-events-none group-data-[disabled=true]:opacity-50",
        !help && className
      )}
      data-slot="label"
      {...props}
      id={labelId}
    >
      {required ? (
        <span>
          {children}
          <RequiredMark />
        </span>
      ) : (
        children
      )}
    </Root>
  );
  if (!help) {
    return label;
  }
  return (
    <div className={cn("flex items-center justify-between gap-2", className)}>
      {label}
      <FieldHelp labelId={labelId} topic={help} />
    </div>
  );
}

/**
 * The name of a group of fields. The `fieldset` needs `aria-labelledby` with the
 * same `id`, or the question mark becomes a part of its name.
 */
function Legend({
  id,
  help,
  required = false,
  children,
}: {
  id: string;
  /** A key of `help.json`. */
  help?: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <legend className="mb-2 flex w-full items-center justify-between gap-2 font-medium text-foreground text-sm">
      <span id={id}>
        {children}
        {required && <RequiredMark />}
      </span>
      {help && <FieldHelp labelId={id} topic={help} />}
    </legend>
  );
}

export { Label, Legend, RequiredMark };
