import type { ReactNode } from "react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

type AdminTableProps = { label: string; head: string[]; children: ReactNode };

/** A table on a computer. On a phone each row is a block, so nothing scrolls sideways. */
export const AdminTable = ({ label, head, children }: AdminTableProps) => (
  <Card className="overflow-hidden p-0 sm:p-0">
    <table aria-label={label} className="w-full text-sm max-lg:block">
      <thead className="border-b text-left text-muted-foreground max-lg:hidden">
        <tr>
          {head.map((name) => (
            <th className="p-3 font-medium" key={name} scope="col">
              {name}
            </th>
          ))}
        </tr>
      </thead>
      <tbody className="divide-y max-lg:block">{children}</tbody>
    </table>
  </Card>
);

export const AdminRow = ({ children }: { children: ReactNode }) => (
  <tr className="align-top max-lg:block max-lg:space-y-1 max-lg:p-4">
    {children}
  </tr>
);

type CellProps = {
  /** The name of the column, said again where the head is not seen. */
  label?: string;
  className?: string;
  children?: ReactNode;
};

export const AdminCell = ({ label, className, children }: CellProps) => (
  <td
    className={cn(
      "wrap-anywhere max-lg:block max-lg:empty:hidden lg:p-3",
      className
    )}
  >
    {label && (
      <span className="text-muted-foreground lg:hidden">{label}: </span>
    )}
    {children}
  </td>
);
