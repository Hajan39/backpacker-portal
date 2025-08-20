import React from 'react';
import { useVirtualScrolling } from '../../hooks/use-virtual-scrolling';

interface VirtualListProps<T> {
  items: T[];
  itemHeight: number;
  containerHeight: number;
  overscan?: number;
  renderItem: (item: T, index: number) => React.ReactNode;
  className?: string;
  onScroll?: (scrollTop: number) => void;
  scrollToIndex?: number;
}

function VirtualList<T>({
  items,
  itemHeight,
  containerHeight,
  overscan = 3,
  renderItem,
  className = '',
  onScroll,
  scrollToIndex,
}: VirtualListProps<T>) {
  const {
    virtualItems,
    totalSize,
    scrollToIndex: scrollToIndexFn,
    containerProps,
  } = useVirtualScrolling(items, {
    itemHeight,
    containerHeight,
    overscan,
  });

  // Auto-scroll to specific index if provided
  React.useEffect(() => {
    if (scrollToIndex !== undefined && scrollToIndex >= 0) {
      scrollToIndexFn(scrollToIndex);
    }
  }, [scrollToIndex, scrollToIndexFn]);

  // Custom scroll handler
  const handleScroll = React.useCallback(
    (event: React.UIEvent<HTMLDivElement>) => {
      const scrollTop = event.currentTarget.scrollTop;
      onScroll?.(scrollTop);
    },
    [onScroll]
  );

  return (
    <div {...containerProps} className={className} onScroll={handleScroll}>
      {/* Spacer to maintain scroll height */}
      <div style={{ height: totalSize, position: 'relative' }}>
        {/* Render only visible items */}
        {virtualItems.map(({ index, start, data }) => (
          <div
            key={index}
            style={{
              position: 'absolute',
              top: start,
              height: itemHeight,
              width: '100%',
            }}
          >
            {renderItem(data, index)}
          </div>
        ))}
      </div>
    </div>
  );
}

export default VirtualList;
