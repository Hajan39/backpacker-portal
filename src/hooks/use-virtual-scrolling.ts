import { useCallback, useEffect, useMemo, useRef, useState } from "react";

type VirtualScrollingOptions = {
  itemHeight: number;
  containerHeight: number;
  overscan?: number;
  scrollContainer?: HTMLElement | null;
};

type VirtualScrollingReturn<T> = {
  virtualItems: Array<{
    index: number;
    start: number;
    end: number;
    size: number;
    data: T;
  }>;
  totalSize: number;
  scrollToIndex: (index: number) => void;
  scrollToOffset: (offset: number) => void;
  containerProps: {
    ref: (node: HTMLElement | null) => void;
    style: React.CSSProperties;
  };
  containerRef: React.RefObject<HTMLElement | null>;
};

export function useVirtualScrolling<T>(
  items: T[],
  options: VirtualScrollingOptions
): VirtualScrollingReturn<T> {
  const {
    itemHeight,
    containerHeight,
    overscan = 3,
    scrollContainer,
  } = options;

  const containerRef = useRef<HTMLElement>(null);
  const [scrollTop, setScrollTop] = useState(0);

  // Calculate virtual scrolling values
  const totalSize = items.length * itemHeight;
  const visibleCount = Math.ceil(containerHeight / itemHeight);
  const startIndex = Math.max(0, Math.floor(scrollTop / itemHeight) - overscan);
  const endIndex = Math.min(
    items.length - 1,
    Math.floor(scrollTop / containerHeight) + visibleCount + overscan
  );

  // Generate virtual items
  const virtualItems = useMemo(() => {
    const itemsToRender: Array<{
      index: number;
      start: number;
      end: number;
      size: number;
      data: T;
    }> = [];

    for (let i = startIndex; i <= endIndex; i++) {
      if (i >= 0 && i < items.length) {
        itemsToRender.push({
          index: i,
          start: i * itemHeight,
          end: (i + 1) * itemHeight,
          size: itemHeight,
          data: items[i],
        });
      }
    }

    return itemsToRender;
  }, [items, startIndex, endIndex, itemHeight]);

  const scrollToOffset = useCallback((offset: number) => {
    if (containerRef.current) {
      containerRef.current.scrollTop = offset;
    }
  }, []);
  // Scroll handlers
  const scrollToIndex = useCallback(
    (index: number) => {
      const offset = index * itemHeight;
      scrollToOffset(offset);
    },
    [itemHeight, scrollToOffset]
  );

  // Handle scroll events
  const handleScroll = useCallback((event: Event) => {
    const target = event.target as HTMLElement;
    setScrollTop(target.scrollTop);
  }, []);

  // Set up scroll listener
  useEffect(() => {
    const container = scrollContainer || containerRef.current;
    if (container) {
      container.addEventListener("scroll", handleScroll, { passive: true });
      return () => container.removeEventListener("scroll", handleScroll);
    }
  }, [handleScroll, scrollContainer]);

  // Container props for easy integration
  const containerProps = useMemo(
    () => ({
      ref: (node: HTMLElement | null) => {
        if (node) {
          containerRef.current = node;
        }
      },
      style: {
        height: containerHeight,
        overflow: "auto",
        position: "relative" as const,
      },
    }),
    [containerHeight]
  );

  return {
    virtualItems,
    totalSize,
    scrollToIndex,
    scrollToOffset,
    containerProps,
    containerRef,
  };
}
