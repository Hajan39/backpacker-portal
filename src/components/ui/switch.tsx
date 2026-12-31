// biome-ignore lint/performance/noNamespaceImport: required by shadcn/ui pattern
import * as SwitchPrimitive from "@radix-ui/react-switch";
import type * as React from "react";

import { cn } from "@/lib/utils";

function Switch({
  className,
  ...props
}: React.ComponentProps<typeof SwitchPrimitive.Root>) {
  return (
    <SwitchPrimitive.Root
      className={cn(
        // The area to tap reaches beyond the 24 px high track.
        "peer relative inline-flex h-6 w-11 shrink-0 touch-manipulation items-center rounded-full border border-input outline-none transition-colors after:absolute after:-inset-2.5 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=unchecked]:bg-muted-strong",
        className
      )}
      data-slot="switch"
      {...props}
    >
      <SwitchPrimitive.Thumb
        className="pointer-events-none block size-4.5 rounded-full bg-white shadow-sm ring-1 ring-input transition-transform data-[state=checked]:translate-x-5.5 data-[state=unchecked]:translate-x-0.5"
        data-slot="switch-thumb"
      />
    </SwitchPrimitive.Root>
  );
}

export { Switch };
