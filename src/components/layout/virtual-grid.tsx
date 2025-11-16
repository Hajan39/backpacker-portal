import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

type VirtualGridOptions = {
  itemWidth: number;
  itemHeight: number;
  containerWidth: number;
  containerHeight: number;
  overscan?: number;
};

type VirtualGridReturn<T> = {
  virtualItems: Array<{
    index: number;
    row: number;
    col: number;
    startX: number;
    startY: number;
    data: T;
  }>;
  columnsCount: number;
  rowsCount: number;
  scrollToIndex: (index: number) => void;
  scrollToPosition: (x: number, y: number) => void;
  containerProps: {
    ref: (node: HTMLElement | null) => void;
    style: React.CSSProperties;
  };
};

export function useVirtualGrid<T>(
  items: T[],
  options: VirtualGridOptions
): VirtualGridReturn<T> {
  const {
    itemWidth,
    itemHeight,
    containerWidth,
    containerHeight,
    overscan = 2,
  } = options;

  const containerRef = useRef<HTMLElement>(null);
  const [scrollTop, setScrollTop] = useState(0);

  // Calculate grid dimensions
  const columnsCount = Math.floor(containerWidth / itemWidth);
  const rowsCount = Math.ceil(items.length / columnsCount);

  // Calculate visible range
  const startRow = Math.max(0, Math.floor(scrollTop / itemHeight) - overscan);
  const endRow = Math.min(
    rowsCount - 1,
    Math.ceil((scrollTop + containerHeight) / itemHeight) + overscan
  );

  // Generate virtual items for visible rows
  const virtualItems = useMemo(() => {
    const itemsToRender: Array<{
      index: number;
      row: number;
      col: number;
      startX: number;
      startY: number;
      data: T;
    }> = [];

    for (let row = startRow; row <= endRow; row++) {
      for (let col = 0; col < columnsCount; col++) {
        const index = row * columnsCount + col;
        if (index < items.length) {
          itemsToRender.push({
            index,
            row,
            col,
            startX: col * itemWidth,
            startY: row * itemHeight,
            data: items[index],
          });
        }
      }
    }

    return itemsToRender;
  }, [items, startRow, endRow, columnsCount, itemWidth, itemHeight]);

  const scrollToPosition = useCallback((x: number, y: number) => {
    if (containerRef.current) {
      containerRef.current.scrollLeft = x;
      containerRef.current.scrollTop = y;
    }
  }, []);
  // Scroll handlers
  const scrollToIndex = useCallback(
    (index: number) => {
      const row = Math.floor(index / columnsCount);
      const y = row * itemHeight;
      scrollToPosition(0, y);
    },
    [columnsCount, itemHeight, scrollToPosition]
  );

  // Handle scroll events
  const handleScroll = useCallback((event: Event) => {
    const target = event.target as HTMLElement;
    setScrollTop(target.scrollTop);
  }, []);

  // Set up scroll listener
  useEffect(() => {
    const container = containerRef.current;
    if (container) {
      container.addEventListener("scroll", handleScroll, { passive: true });
      return () => container.removeEventListener("scroll", handleScroll);
    }
  }, [handleScroll]);

  // Container props
  const containerProps = useMemo(
    () => ({
      ref: (node: HTMLElement | null) => {
        if (node) {
          containerRef.current = node;
        }
      },
      style: {
        width: containerWidth,
        height: containerHeight,
        overflow: "auto",
        position: "relative" as const,
      },
    }),
    [containerWidth, containerHeight]
  );

  return {
    virtualItems,
    columnsCount,
    rowsCount,
    scrollToIndex,
    scrollToPosition,
    containerProps,
  };
}

type VirtualGridProps<T> = {
  items: T[];
  itemWidth: number;
  itemHeight: number;
  containerWidth: number;
  containerHeight: number;
  overscan?: number;
  renderItem: (
    item: T,
    index: number,
    row: number,
    col: number
  ) => React.ReactNode;
  className?: string;
  onScroll?: (scrollTop: number, scrollLeft: number) => void;
};

function VirtualGrid<T>({
  items,
  itemWidth,
  itemHeight,
  containerWidth,
  containerHeight,
  overscan = 2,
  renderItem,
  className = "",
  onScroll,
}: VirtualGridProps<T>) {
  const { virtualItems, columnsCount, rowsCount, containerProps } =
    useVirtualGrid(items, {
      itemWidth,
      itemHeight,
      containerWidth,
      containerHeight,
      overscan,
    });

  // Custom scroll handler
  const handleScroll = React.useCallback(
    (event: React.UIEvent<HTMLDivElement>) => {
      const scrollTop = event.currentTarget.scrollTop;
      const scrollLeft = event.currentTarget.scrollLeft;
      onScroll?.(scrollTop, scrollLeft);
    },
    [onScroll]
  );

  // Calculate total grid size
  const totalWidth = columnsCount * itemWidth;
  const totalHeight = rowsCount * itemHeight;

  return (
    <div {...containerProps} className={className} onScroll={handleScroll}>
      {/* Grid container with total size */}
      <div
        style={{ width: totalWidth, height: totalHeight, position: "relative" }}
      >
        {/* Render only visible items */}
        {virtualItems.map(({ index, startX, startY, data, row, col }) => (
          <div
            key={index}
            style={{
              position: "absolute",
              left: startX,
              top: startY,
              width: itemWidth,
              height: itemHeight,
            }}
          >
            {renderItem(data, index, row, col)}
          </div>
        ))}
      </div>
    </div>
  );
}

export default VirtualGrid;
