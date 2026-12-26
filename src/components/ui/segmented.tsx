import { Slot } from "@radix-ui/react-slot";
import type * as React from "react";
import { cn } from "@/lib/utils";

/**
 * One choice of a few, all visible: a quiet track with the chosen one raised.
 * shadcn has the look only for tabs, whose roles are wrong for links to other
 * pages and for buttons that filter a list. What it means to a screen reader
 * (aria-pressed, aria-current) is said by whoever uses it.
 */
export const segmentedClass =
  "inline-flex max-w-full items-center gap-0.5 rounded-lg bg-muted-strong/70 p-0.5 text-muted-foreground dark:bg-muted";

export const segmentedItemClass =
  "inline-flex min-h-11 touch-manipulation items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-3 font-medium text-muted-foreground text-sm transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 aria-pressed:bg-card aria-pressed:text-foreground aria-pressed:shadow-sm aria-[current=page]:bg-card aria-[current=page]:text-foreground aria-[current=page]:shadow-sm data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-sm md:min-h-9 dark:aria-pressed:bg-muted-strong dark:aria-[current=page]:bg-muted-strong dark:data-[state=active]:bg-muted-strong [&_svg]:shrink-0";

type Props<Tag extends "div" | "button"> = React.ComponentProps<Tag> & {
  asChild?: boolean;
};

function Segmented({ asChild, className, ...props }: Props<"div">) {
  const Comp = asChild ? Slot : "div";
  return (
    <Comp
      className={cn(segmentedClass, className)}
      data-slot="segmented"
      {...props}
    />
  );
}

function SegmentedItem({ asChild, className, ...props }: Props<"button">) {
  const Comp = asChild ? Slot : "button";
  return (
    <Comp
      className={cn(segmentedItemClass, className)}
      data-slot="segmented-item"
      {...(asChild ? {} : { type: "button" as const })}
      {...props}
    />
  );
}

export { Segmented, SegmentedItem };
