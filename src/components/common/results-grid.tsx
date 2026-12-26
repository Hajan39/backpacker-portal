import type { ReactNode } from "react";
import { cn } from "../../lib/utils";

export type ResultsGridProps = {
  children: ReactNode;
  columns?: {
    sm?: number;
    lg?: number;
    xl?: number;
  };
  className?: string;
};

export const ResultsGrid: React.FC<ResultsGridProps> = ({
  children,
  columns = { sm: 2, lg: 3, xl: 4 },
  className = "",
}) => {
  const sm = columns.sm || 2;
  const lg = columns.lg || 3;
  const xl = columns.xl || 4;

  // Use explicit classes for common cases (Tailwind needs full class names)
  const gridClasses = cn(
    "grid",
    "gap-3 sm:gap-6",
    sm === 1 && "sm:grid-cols-1",
    sm === 2 && "sm:grid-cols-2",
    sm === 3 && "sm:grid-cols-3",
    sm === 4 && "sm:grid-cols-4",
    lg === 1 && "lg:grid-cols-1",
    lg === 2 && "lg:grid-cols-2",
    lg === 3 && "lg:grid-cols-3",
    lg === 4 && "lg:grid-cols-4",
    xl === 1 && "xl:grid-cols-1",
    xl === 2 && "xl:grid-cols-2",
    xl === 3 && "xl:grid-cols-3",
    xl === 4 && "xl:grid-cols-4",
    className
  );

  return <div className={gridClasses}>{children}</div>;
};
