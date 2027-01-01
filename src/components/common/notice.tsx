import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

const TONE = {
  info: "border-border border-t pt-3 text-foreground",
  warning: "border-warning border-t-2 pt-3 text-foreground",
  danger: "text-danger",
} as const;

/**
 * Something to know before going on: plain text on the page under a thin line.
 * No box, no background and no icon. One or two sentences.
 */
export function Notice({
  tone = "info",
  title,
  children,
  className,
  ...props
}: Omit<ComponentProps<"div">, "title"> & {
  tone?: keyof typeof TONE;
  title?: ReactNode;
}) {
  // With a name of its own it is a part of the page a screen reader can go to.
  const Tag = props["aria-labelledby"] ? "section" : "div";
  return (
    <Tag
      className={cn("text-sm leading-6", TONE[tone], className)}
      data-slot="notice"
      {...props}
    >
      {title && <p className="font-semibold">{title}</p>}
      {children}
    </Tag>
  );
}
