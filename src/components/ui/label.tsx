"use client";

import { cn } from "@lib/utils";
import { Root } from "@radix-ui/react-label";
import type React from "react";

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
  ...props
}: React.ComponentProps<typeof Root> & { required?: boolean }) {
  return (
    <Root
      className={cn(
        "flex select-none items-center gap-2 font-medium text-sm leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-50 group-data-[disabled=true]:pointer-events-none group-data-[disabled=true]:opacity-50",
        className
      )}
      data-slot="label"
      {...props}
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
}

export { Label, RequiredMark };
