import type React from 'react';
import { useTranslation } from 'react-i18next';
import { LoadingSpinner } from './loading-spinner';

// Helper function to generate unique keys for skeleton items
const generateSkeletonKey = (
  prefix: string,
  index: number,
  additional?: string
) => {
  const RANDOM_LENGTH = 9;
  const BASE_36 = 36;
  return `${prefix}-${additional || 'item'}-${index}-${Math.random().toString(BASE_36).substr(2, RANDOM_LENGTH)}`;
};

// Helper function to generate unique keys for table items
const generateTableKey = (
  rowIndex: number,
  colIndex: number,
  prefix: string
) => {
  const RANDOM_LENGTH = 5;
  const BASE_36 = 36;
  return `${prefix}-row-${rowIndex}-col-${colIndex}-${Math.random().toString(BASE_36).substr(2, RANDOM_LENGTH)}`;
};

// Loading overlay for entire page
export const PageLoadingOverlay: React.FC<{ message?: string }> = ({
  message,
}) => {
  const { t } = useTranslation();
  const defaultMessage = t('common.loading', 'Loading...');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-white bg-opacity-90 backdrop-blur-sm">
      <div className="text-center">
        <LoadingSpinner className="mx-auto mb-4" size="lg" />
        <p className="font-medium text-lg text-primary-700">
          {message || defaultMessage}
        </p>
      </div>
    </div>
  );
};

// Loading skeleton for cards
export const CardSkeleton: React.FC<{ className?: string }> = ({
  className = '',
}) => (
  <div
    className={`animate-pulse rounded-lg bg-white p-6 shadow-sm ${className}`}
  >
    <div className="flex items-center space-x-4">
      <div className="h-12 w-12 rounded-full bg-gray-200" />
      <div className="flex-1 space-y-2">
        <div className="h-4 w-3/4 rounded bg-gray-200" />
        <div className="h-3 w-1/2 rounded bg-gray-200" />
      </div>
    </div>
    <div className="mt-4 space-y-2">
      <div className="h-3 rounded bg-gray-200" />
      <div className="h-3 w-5/6 rounded bg-gray-200" />
      <div className="h-3 w-4/6 rounded bg-gray-200" />
    </div>
  </div>
);

// Loading skeleton for card lists
export const CardListSkeleton: React.FC<{
  count?: number;
  className?: string;
}> = ({ count = 3, className = '' }) => (
  <div className={`space-y-4 ${className}`}>
    {Array.from({ length: count }).map((_, index) => (
      <CardSkeleton
        key={generateSkeletonKey('card-skeleton', index, count.toString())}
      />
    ))}
  </div>
);

// Loading skeleton for forms
export const FormSkeleton: React.FC<{ className?: string }> = ({
  className = '',
}) => (
  <div className={`animate-pulse space-y-6 ${className}`}>
    <div className="space-y-4">
      <div className="h-4 w-24 rounded bg-gray-200" />
      <div className="h-10 rounded-md bg-gray-200" />
    </div>
    <div className="space-y-4">
      <div className="h-4 w-32 rounded bg-gray-200" />
      <div className="h-24 rounded-md bg-gray-200" />
    </div>
    <div className="space-y-4">
      <div className="h-4 w-20 rounded bg-gray-200" />
      <div className="h-10 rounded-md bg-gray-200" />
    </div>
    <div className="h-10 w-24 rounded-md bg-gray-200" />
  </div>
);

// Loading skeleton for tables
export const TableSkeleton: React.FC<{
  rows?: number;
  columns?: number;
  className?: string;
}> = ({ rows = 5, columns = 4, className = '' }) => (
  <div className={`animate-pulse ${className}`}>
    <div className="overflow-hidden rounded-lg border border-gray-200">
      <div className="bg-gray-50 px-6 py-3">
        <div className="flex space-x-6">
          {Array.from({ length: columns }).map((_, index) => (
            <div
              className="h-4 w-20 rounded bg-gray-200"
              key={generateSkeletonKey('header-col', index, columns.toString())}
            />
          ))}
        </div>
      </div>
      <div className="divide-y divide-gray-200">
        {Array.from({ length: rows }).map((_, rowIndex) => (
          <div
            className="px-6 py-4"
            key={generateSkeletonKey('row', rowIndex, rows.toString())}
          >
            <div className="flex space-x-6">
              {Array.from({ length: columns }).map((_, colIndex) => (
                <div
                  className="h-4 w-24 rounded bg-gray-200"
                  key={generateTableKey(rowIndex, colIndex, 'cell')}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  </div>
);

// Loading skeleton for grid layout
export const GridSkeleton: React.FC<{
  rows?: number;
  columns?: number;
  className?: string;
  itemClassName?: string;
}> = ({ rows = 3, columns = 3, className = '', itemClassName = '' }) => (
  <div
    className={`grid gap-4 ${className}`}
    style={{
      gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
    }}
  >
    {Array.from({ length: rows * columns }).map((_, index) => (
      <CardSkeleton
        className={itemClassName}
        key={generateSkeletonKey('grid-item', index, `${rows}-${columns}`)}
      />
    ))}
  </div>
);

// Loading skeleton for profile
export const ProfileSkeleton: React.FC<{ className?: string }> = ({
  className = '',
}) => (
  <div className={`animate-pulse space-y-6 ${className}`}>
    <div className="text-center">
      <div className="mx-auto h-24 w-24 rounded-full bg-gray-200" />
      <div className="mt-4 space-y-2">
        <div className="mx-auto h-6 w-48 rounded bg-gray-200" />
        <div className="mx-auto h-4 w-32 rounded bg-gray-200" />
      </div>
    </div>
    <div className="space-y-4">
      <div className="h-4 w-24 rounded bg-gray-200" />
      <div className="h-20 rounded-md bg-gray-200" />
    </div>
    <div className="space-y-4">
      <div className="h-4 w-20 rounded bg-gray-200" />
      <div className="flex flex-wrap gap-2">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            className="h-6 w-16 rounded-full bg-gray-200"
            key={generateSkeletonKey('tag', index, '4')}
          />
        ))}
      </div>
    </div>
  </div>
);

// Loading skeleton for messages
export const MessageSkeleton: React.FC<{ className?: string }> = ({
  className = '',
}) => (
  <div className={`animate-pulse space-y-4 ${className}`}>
    {Array.from({ length: 3 }).map((_, index) => (
      <div
        className="flex space-x-3"
        key={generateSkeletonKey('message', index, '3')}
      >
        <div className="h-8 w-8 rounded-full bg-gray-200" />
        <div className="flex-1 space-y-2">
          <div className="h-4 w-32 rounded bg-gray-200" />
          <div className="h-16 rounded-lg bg-gray-200" />
        </div>
      </div>
    ))}
  </div>
);

// Loading skeleton for navigation
export const NavigationSkeleton: React.FC<{ className?: string }> = ({
  className = '',
}) => (
  <div className={`animate-pulse ${className}`}>
    <div className="flex items-center space-x-4">
      <div className="h-8 w-8 rounded bg-gray-200" />
      <div className="flex space-x-6">
        {Array.from({ length: 5 }).map((_, index) => (
          <div
            className="h-4 w-16 rounded bg-gray-200"
            key={generateSkeletonKey('nav-item', index, '5')}
          />
        ))}
      </div>
    </div>
  </div>
);

// Loading skeleton for sidebar
export const SidebarSkeleton: React.FC<{ className?: string }> = ({
  className = '',
}) => (
  <div className={`animate-pulse space-y-4 ${className}`}>
    {Array.from({ length: 6 }).map((_, index) => (
      <div
        className="flex items-center space-x-3"
        key={generateSkeletonKey('sidebar-item', index, '6')}
      >
        <div className="h-5 w-5 rounded bg-gray-200" />
        <div className="h-4 w-24 rounded bg-gray-200" />
      </div>
    ))}
  </div>
);

// Loading skeleton for map
export const MapSkeleton: React.FC<{ className?: string }> = ({
  className = '',
}) => (
  <div
    className={`animate-pulse rounded-lg bg-gray-200 ${className}`}
    style={{ aspectRatio: '16/9' }}
  >
    <div className="flex h-full items-center justify-center">
      <div className="text-center">
        <div className="mx-auto h-12 w-12 rounded-full bg-gray-300" />
        <div className="mt-2 h-4 w-32 rounded bg-gray-300" />
      </div>
    </div>
  </div>
);

// Loading skeleton for gallery
export const GallerySkeleton: React.FC<{
  columns?: number;
  rows?: number;
  className?: string;
  itemClassName?: string;
}> = ({ columns = 3, rows = 2, className = '', itemClassName = '' }) => (
  <div
    className={`grid gap-4 ${className}`}
    style={{
      gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
    }}
  >
    {Array.from({ length: rows * columns }).map((_, index) => (
      <div
        className={`animate-pulse rounded-lg bg-gray-200 ${itemClassName}`}
        key={generateSkeletonKey('gallery-item', index, `${rows}-${columns}`)}
        style={{ aspectRatio: '1/1' }}
      />
    ))}
  </div>
);

// Loading skeleton for comments
export const CommentsSkeleton: React.FC<{
  count?: number;
  className?: string;
}> = ({ count = 3, className = '' }) => (
  <div className={`space-y-4 ${className}`}>
    {Array.from({ length: count }).map((_, index) => (
      <div
        className="animate-pulse space-y-3"
        key={generateSkeletonKey('comment', index, count.toString())}
      >
        <div className="flex items-center space-x-3">
          <div className="h-8 w-8 rounded-full bg-gray-200" />
          <div className="space-y-1">
            <div className="h-3 w-24 rounded bg-gray-200" />
            <div className="h-3 w-16 rounded bg-gray-200" />
          </div>
        </div>
        <div className="ml-11 space-y-2">
          <div className="h-3 rounded bg-gray-200" />
          <div className="h-3 w-5/6 rounded bg-gray-200" />
        </div>
      </div>
    ))}
  </div>
);

// Loading skeleton for statistics
export const StatsSkeleton: React.FC<{
  count?: number;
  className?: string;
}> = ({ count = 4, className = '' }) => (
  <div
    className={`grid gap-4 ${className}`}
    style={{
      gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))`,
    }}
  >
    {Array.from({ length: count }).map((_, index) => (
      <div
        className="animate-pulse rounded-lg bg-white p-6 shadow-sm"
        key={generateSkeletonKey('stat', index, count.toString())}
      >
        <div className="space-y-3">
          <div className="h-4 w-20 rounded bg-gray-200" />
          <div className="h-8 w-16 rounded bg-gray-200" />
          <div className="h-3 w-24 rounded bg-gray-200" />
        </div>
      </div>
    ))}
  </div>
);
