import { useInfiniteQuery } from "@tanstack/react-query";
import { useCallback, useEffect, useRef } from "react";

/**
 * Configuration for infinite query pagination
 */
export type UseInfiniteQueryConfig<
  TData,
  TFilters = Record<string, unknown>,
> = {
  /** Unique query key (will be combined with filters) */
  queryKey: string[];

  /** Function to fetch data for a page */
  queryFn: (params: {
    offset: number;
    limit: number;
    filters?: TFilters;
  }) => Promise<TData[]>;

  /** Number of items per page */
  pageSize?: number;

  /** Optional filters to apply */
  filters?: TFilters;

  /** Enable/disable the query */
  enabled?: boolean;

  /** Time in ms to consider data fresh */
  staleTime?: number;

  /** Time in ms to keep unused data in cache */
  cacheTime?: number;
};

/**
 * Universal hook for infinite scroll pagination with TanStack Query
 *
 * @example
 * ```tsx
 * const { data, loadMore, hasNextPage, isLoading } = useInfiniteQueryPagination({
 *   queryKey: ['jobs'],
 *   queryFn: ({ offset, limit, filters }) => JobsService.getJobs({ offset, limit, ...filters }),
 *   pageSize: 20,
 *   filters: { category: 'tech' }
 * });
 * ```
 */
export function useInfiniteQueryPagination<
  TData,
  TFilters extends Record<string, unknown> = Record<string, unknown>,
>(config: UseInfiniteQueryConfig<TData, TFilters>) {
  const {
    queryKey,
    queryFn,
    pageSize = 20,
    filters,
    enabled = true,
    staleTime = 5 * 60 * 1000, // 5 minutes
    cacheTime = 10 * 60 * 1000, // 10 minutes
  } = config;

  // Combine query key with filters
  const fullQueryKey = [...queryKey, filters || {}];

  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
    isFetchNextPageError,
    error,
    refetch,
  } = useInfiniteQuery({
    queryKey: fullQueryKey,
    queryFn: ({ pageParam = 0 }) =>
      queryFn({ offset: pageParam, limit: pageSize, filters }),
    getNextPageParam: (lastPage, allPages) => {
      // If the last page has fewer items than pageSize, we've reached the end
      if (!lastPage || lastPage.length < pageSize) {
        return;
      }
      // Calculate next offset
      return allPages.length * pageSize;
    },
    initialPageParam: 0,
    enabled,
    staleTime,
    gcTime: cacheTime,
  });

  // Flatten all pages into a single array
  const items = data?.pages.flat() ?? [];

  // Load more function
  const loadMore = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) {
      void fetchNextPage();
    }
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  return {
    /** Flattened array of all items across all pages */
    data: items,
    /** Total number of items loaded */
    totalItems: items.length,
    /** Whether initial data is loading */
    isLoading,
    /** Whether more pages are being fetched */
    isFetchingNextPage,
    /** Whether there are more pages to load */
    hasNextPage: hasNextPage ?? false,
    /** Whether nothing could be loaded. What is on the screen stays there. */
    isError: Boolean(error) && !data,
    /** Whether the next page did not load */
    isNextPageError: isFetchNextPageError,
    /** Number of pages loaded */
    pages: data?.pages.length ?? 0,
    /** Error object if any */
    error,
    /** Function to load the next page */
    loadMore,
    /** Function to refetch all data */
    refetch,
  };
}

/**
 * Hook for automatic infinite scroll detection
 * Triggers loadMore when user scrolls near the bottom
 */
export function useInfiniteScrollTrigger(
  loadMore: () => void,
  options?: {
    /** Distance from bottom to trigger load (in pixels) */
    threshold?: number;
    /** Whether scrolling is enabled */
    enabled?: boolean;
    /** Whether there's more data to load */
    hasMore?: boolean;
    /** Whether currently loading */
    isLoading?: boolean;
  }
) {
  const {
    threshold = 300,
    enabled = true,
    hasMore = true,
    isLoading = false,
  } = options || {};

  const observerRef = useRef<IntersectionObserver | null>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!(enabled && hasMore) || isLoading) {
      return;
    }

    const sentinel = sentinelRef.current;
    if (!sentinel) {
      return;
    }

    // Create intersection observer
    observerRef.current = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry?.isIntersecting) {
          loadMore();
        }
      },
      {
        rootMargin: `${threshold}px`,
      }
    );

    observerRef.current.observe(sentinel);

    return () => {
      if (observerRef.current) {
        observerRef.current.disconnect();
      }
    };
  }, [loadMore, threshold, enabled, hasMore, isLoading]);

  return sentinelRef;
}
