import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";

type FoldProps = { title: string; open: boolean; children: ReactNode };

/** Fields most people leave out, under a line that opens them. */
export const Fold = ({ title, open, children }: FoldProps) => (
  <details className="group rounded-xl border border-border px-4" open={open}>
    <summary className="flex min-h-12 cursor-pointer items-center gap-2 font-medium text-foreground">
      {title}
      <ChevronDown
        aria-hidden="true"
        className="size-4 group-open:rotate-180"
      />
    </summary>
    <div className="space-y-4 pt-2 pb-4">{children}</div>
  </details>
);
