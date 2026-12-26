import { Loader2 } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { useInfiniteScrollTrigger } from "@/hooks/use-infinite-query";

/** So many pages load by themselves. Then a button, so that the footer can be reached. */
const PAGES_BY_THEMSELVES = 3;

type InfiniteScrollContainerProps = {
  /** Child content to render */
  children: ReactNode;

  /** Function to load more items */
  onLoadMore: () => void;

  /** Whether there are more items to load */
  hasMore: boolean;

  /** Whether initial data is loading */
  isLoading?: boolean;

  /** Whether next page is loading */
  isFetchingNextPage?: boolean;

  /** Whether the last attempt at the next page failed */
  isNextPageError?: boolean;

  /**
   * Number of pages loaded so far. Leave it out where the page itself filters
   * what was loaded, there the search has to go through everything.
   */
  pages?: number;

  /** Loading component for initial load */
  loadingComponent?: ReactNode;

  /** Component to show when no more items */
  endMessage?: ReactNode;

  /** Set when there are no items, so no "you've seen all" message shows */
  isEmpty?: boolean;

  /** Distance from bottom to trigger auto-load (in pixels) */
  threshold?: number;

  /** Custom className for container */
  className?: string;
};

/**
 * Container component for infinite scroll functionality
 *
 * @example
 * ```tsx
 * <InfiniteScrollContainer
 *   onLoadMore={loadMore}
 *   hasMore={hasNextPage}
 *   isLoading={isLoading}
 *   isFetchingNextPage={isFetchingNextPage}
 * >
 *   {items.map(item => <ItemCard key={item.id} item={item} />)}
 * </InfiniteScrollContainer>
 * ```
 */
export function InfiniteScrollContainer({
  children,
  onLoadMore,
  hasMore,
  isLoading = false,
  isFetchingNextPage = false,
  loadingComponent,
  endMessage,
  isEmpty = false,
  threshold = 300,
  isNextPageError = false,
  pages = 0,
  className = "",
}: InfiniteScrollContainerProps) {
  const { t } = useTranslation();
  const useButton = isNextPageError || pages >= PAGES_BY_THEMSELVES;
  // Use intersection observer for auto-loading
  const sentinelRef = useInfiniteScrollTrigger(onLoadMore, {
    threshold,
    enabled: !useButton,
    hasMore,
    isLoading: isFetchingNextPage,
  });

  // Show initial loading state
  if (isLoading) {
    return (
      <div className={`w-full ${className}`}>
        {loadingComponent || <DefaultLoadingComponent />}
      </div>
    );
  }

  return (
    <div className={`w-full ${className}`}>
      {children}

      {/* Loading indicator for next page */}
      {isFetchingNextPage && (
        <div className="mt-6 flex justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      )}

      {/* Load more button or auto-load sentinel */}
      {hasMore && !isFetchingNextPage && (
        <div className="mt-6 flex flex-col items-center gap-3">
          {isNextPageError && (
            <p className="text-danger text-sm" role="alert">
              {t("error.loadFailed")}
            </p>
          )}
          {useButton ? (
            <Button
              disabled={isFetchingNextPage}
              onClick={onLoadMore}
              type="button"
              variant="outline"
            >
              {isNextPageError ? t("common.retry") : t("common.loadMore")}
            </Button>
          ) : (
            <div className="h-4 w-full" ref={sentinelRef} />
          )}
        </div>
      )}

      {/* End message */}
      {!(hasMore || isLoading || isEmpty) && (
        <div className="mt-6 text-center text-muted-foreground">
          {endMessage === undefined ? <DefaultEndMessage /> : endMessage}
        </div>
      )}
    </div>
  );
}

/**
 * Default loading component
 */
function DefaultLoadingComponent() {
  const { t } = useTranslation();
  return (
    <div className="flex min-h-[400px] items-center justify-center">
      <div className="text-center">
        <Loader2 className="mx-auto h-12 w-12 animate-spin text-primary" />
        <p className="mt-4 text-muted-foreground">
          {t("common.loading", "Loading...")}
        </p>
      </div>
    </div>
  );
}

/**
 * Default end message
 */
function DefaultEndMessage() {
  const { t } = useTranslation();
  return (
    <div className="rounded-lg border border-border bg-muted p-4">
      <p className="text-muted-foreground text-sm">
        {t("common.endOfList", "You've reached the end of the list")}
      </p>
    </div>
  );
}

/**
 * Grid layout wrapper for infinite scroll items
 */
export function InfiniteScrollGrid({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 ${className}`}
    >
      {children}
    </div>
  );
}

/**
 * List layout wrapper for infinite scroll items
 */
export function InfiniteScrollList({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={`space-y-3 ${className}`}>{children}</div>;
}
