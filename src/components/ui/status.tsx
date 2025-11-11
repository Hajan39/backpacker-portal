import React from 'react';
import { cn } from '@/lib/utils';
import { useTranslation } from 'react-i18next';

/**
 * Status components for consistent loading, empty, and error states
 * Replaces repeated patterns across the app
 */

interface LoadingSpinnerProps extends React.ComponentProps<'div'> {
  size?: 'sm' | 'md' | 'lg';
  text?: string;
}

const spinnerSizes = {
  sm: 'h-4 w-4',
  md: 'h-6 w-6',
  lg: 'h-8 w-8',
};

const LoadingSpinner = React.forwardRef<HTMLDivElement, LoadingSpinnerProps>(
  ({ className, size = 'md', text, ...props }, ref) => {
    const { t } = useTranslation();

    return (
      <div
        ref={ref}
        className={cn('flex items-center justify-center', className)}
        {...props}
      >
        <svg
          className={cn('animate-spin text-primary', spinnerSizes[size])}
          fill="none"
          viewBox="0 0 24 24"
        >
          <title>{t('ui.loadingSpinner', 'Loading spinner')}</title>
          <circle
            className="opacity-25"
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            strokeWidth="4"
          />
          <path
            className="opacity-75"
            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            fill="currentColor"
          />
        </svg>
        {text && <span className="ml-2 text-sm">{text}</span>}
      </div>
    );
  }
);

LoadingSpinner.displayName = 'LoadingSpinner';

interface LoadingOverlayProps extends React.ComponentProps<'div'> {
  text?: string;
  blur?: boolean;
}

const LoadingOverlay = React.forwardRef<HTMLDivElement, LoadingOverlayProps>(
  ({ className, text, blur = true, children, ...props }, ref) => {
    return (
      <div ref={ref} className={cn('relative', className)} {...props}>
        {children}
        <div
          className={cn(
            'absolute inset-0 flex items-center justify-center bg-white/80',
            blur && 'backdrop-blur-sm'
          )}
        >
          <LoadingSpinner text={text} />
        </div>
      </div>
    );
  }
);

LoadingOverlay.displayName = 'LoadingOverlay';

interface EmptyStateProps extends React.ComponentProps<'div'> {
  title?: string;
  description?: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  variant?: 'default' | 'card';
}

const EmptyState = React.forwardRef<HTMLDivElement, EmptyStateProps>(
  ({
    className,
    title = 'No items found',
    description,
    icon,
    action,
    variant = 'default',
    children,
    ...props
  }, ref) => {
    const containerClass = variant === 'card'
      ? 'bg-white rounded-lg shadow p-12 text-center'
      : 'text-center py-12';

    return (
      <div
        ref={ref}
        className={cn(containerClass, className)}
        {...props}
      >
        {icon && (
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-gray-100">
            {icon}
          </div>
        )}
        {title && (
          <h3 className="mb-2 text-lg font-medium text-gray-900">
            {title}
          </h3>
        )}
        {description && (
          <p className="text-gray-500">
            {description}
          </p>
        )}
        {action && (
          <div className="mt-6">
            {action}
          </div>
        )}
        {children}
      </div>
    );
  }
);

EmptyState.displayName = 'EmptyState';

interface ErrorStateProps extends React.ComponentProps<'div'> {
  title?: string;
  message?: string;
  action?: React.ReactNode;
  retry?: () => void;
}

const ErrorState = React.forwardRef<HTMLDivElement, ErrorStateProps>(
  ({
    className,
    title = 'Something went wrong',
    message,
    action,
    retry,
    ...props
  }, ref) => {
    const { t } = useTranslation();

    return (
      <div
        ref={ref}
        className={cn('text-center py-12', className)}
        {...props}
      >
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-100">
          <svg
            className="h-6 w-6 text-red-600"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={1.5}
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"
            />
          </svg>
        </div>
        <h3 className="mb-2 text-lg font-medium text-gray-900">
          {title}
        </h3>
        {message && (
          <p className="text-gray-500 mb-4">
            {message}
          </p>
        )}
        <div className="space-x-3">
          {retry && (
            <button
              onClick={retry}
              className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-primary hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary"
            >
              {t('common.retry', 'Try again')}
            </button>
          )}
          {action}
        </div>
      </div>
    );
  }
);

ErrorState.displayName = 'ErrorState';

export { LoadingSpinner, LoadingOverlay, EmptyState, ErrorState };
export type { LoadingSpinnerProps, LoadingOverlayProps, EmptyStateProps, ErrorStateProps };
