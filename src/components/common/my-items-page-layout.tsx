import type { LucideIcon } from "lucide-react";
import { Plus } from "lucide-react";
import type React from "react";
import { useTranslation } from "react-i18next";
import { EmptyState } from "@/components/common/empty-state";
import { LoadingSpinner } from "@/components/common/loading-spinner";
import { PageLayout } from "@/components/common/page-layout";
import { Button } from "@/components/ui/button";

type MyItemsPageLayoutProps = {
  title: string;
  description?: string;
  createLabel: string;
  onCreateClick: () => void;
  isLoading: boolean;
  error?: string | null;
  onRetry?: () => void;
  isEmpty: boolean;
  emptyIcon: React.ComponentType<{ className?: string }>;
  emptyTitle: string;
  emptyDescription: string;
  children: React.ReactNode;
  // PageLayout hero props
  heroBadge?: string;
  heroAnimatedIcons?: Array<{
    icon: LucideIcon;
    position: string;
    animation: string;
  }>;
};

export const MyItemsPageLayout: React.FC<MyItemsPageLayoutProps> = ({
  title,
  description,
  createLabel,
  onCreateClick,
  isLoading,
  error,
  onRetry,
  isEmpty,
  emptyIcon,
  emptyTitle,
  emptyDescription,
  children,
  heroBadge,
  heroAnimatedIcons,
}) => {
  const { t } = useTranslation();

  return (
    <PageLayout
      description={description}
      heroAnimatedIcons={heroAnimatedIcons}
      heroBadge={heroBadge}
      maxWidth="2xl"
      title={title}
      useHeroMode={true}
    >
      {/* Header with Create Button */}
      <div className="mb-6 flex items-center justify-end">
        <Button className="flex items-center gap-2" onClick={onCreateClick}>
          <Plus className="h-5 w-5" />
          {createLabel}
        </Button>
      </div>

      {/* Error State */}
      {error && (
        <div className="mb-4 rounded-lg border border-danger-line bg-danger-soft p-4 text-danger">
          {error}
          {onRetry && (
            <button className="ml-3 underline" onClick={onRetry} type="button">
              {t("common.retry", "Retry")}
            </button>
          )}
        </div>
      )}

      {/* Loading State */}
      {isLoading && (
        <div className="flex items-center justify-center py-12">
          <LoadingSpinner />
          <span className="ml-3 text-muted-foreground">
            {t("common.loading", "Loading...")}
          </span>
        </div>
      )}

      {/* Content */}
      {!isLoading &&
        (isEmpty ? (
          <EmptyState
            action={{
              label: createLabel,
              onClick: onCreateClick,
            }}
            description={emptyDescription}
            icon={emptyIcon as LucideIcon}
            title={emptyTitle}
          />
        ) : (
          children
        ))}
    </PageLayout>
  );
};
