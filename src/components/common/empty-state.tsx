import type { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

export type EmptyStateProps = {
  icon: LucideIcon;
  title: string;
  description: string;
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
  <div className={`col-span-full py-12 text-center ${className}`}>
    <div className="mx-auto mb-4 h-16 w-16 text-muted-foreground">
      <Icon className="h-full w-full" />
    </div>
    <h3 className="mb-2 font-medium text-foreground text-lg">{title}</h3>
    <p className="text-muted-foreground">{description}</p>
    {action && (
      <Button className="mt-4" onClick={action.onClick}>
        {action.label}
      </Button>
    )}
  </div>
);
