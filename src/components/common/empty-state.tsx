import type { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

export type EmptyStateProps = {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: {
    label: string;
    onClick: () => void;
  };
  className?: string;
};

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon: Icon,
  title,
  description,
  action,
  className = "",
}) => (
  <div
    className={`col-span-full rounded-xl border border-border border-dashed px-4 py-10 text-center ${className}`}
  >
    <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-lg bg-muted text-muted-foreground">
      <Icon aria-hidden="true" className="size-6" />
    </div>
    <h3 className="mb-1 font-semibold text-foreground text-lg">{title}</h3>
    {description && (
      <p className="mx-auto max-w-md text-muted-foreground text-sm">
        {description}
      </p>
    )}
    {action && (
      <Button className="mt-4" onClick={action.onClick}>
        {action.label}
      </Button>
    )}
  </div>
);
