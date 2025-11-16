import { Button } from '@/components/ui/button';
import type { LucideIcon } from 'lucide-react';

export interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: {
    label: string;
    onClick: () => void;
  };
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon: Icon,
  title,
  description,
  action,
  className = '',
}) => {
  return (
    <div className={`col-span-full py-12 text-center ${className}`}>
      <div className="mx-auto mb-4 h-16 w-16 text-gray-400">
        <Icon className="h-full w-full" />
      </div>
      <h3 className="mb-2 font-medium text-gray-900 text-lg">
        {title}
      </h3>
      <p className="text-gray-500">
        {description}
      </p>
      {action && (
        <Button
          className="mt-4"
          onClick={action.onClick}
        >
          {action.label}
        </Button>
      )}
    </div>
  );
};

