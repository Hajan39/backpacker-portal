import { useCallback } from 'react';
import { useToast } from '@/contexts/toast/toast-context';
import { logError, type ErrorContext, type ErrorSeverity } from '@/utils/error-logger';

/**
 * Custom hook for standardized error handling
 * Provides consistent error handling patterns across the app
 */
export function useErrorHandler() {
  const { showError, showSuccess, showWarning } = useToast();

  const handleError = useCallback((
    error: unknown,
    options: {
      title?: string;
      fallbackMessage?: string;
      severity?: ErrorSeverity;
      context?: ErrorContext;
      showToast?: boolean;
    } = {}
  ) => {
    const {
      title = 'Error',
      fallbackMessage = 'An unexpected error occurred',
      severity = 'medium',
      context = {},
      showToast = true,
    } = options;

    // Extract error message
    const errorMessage = error instanceof Error ? error.message : fallbackMessage;

    // Log error with context
    if (error instanceof Error) {
      logError(error, severity, context);
    }

    // Show toast notification
    if (showToast) {
      showError(`${title}: ${errorMessage}`);
    }

    return errorMessage;
  }, [showError]);

  const handleSuccess = useCallback((
    message: string,
    options: { showToast?: boolean } = {}
  ) => {
    const { showToast = true } = options;

    if (showToast) {
      showSuccess(message);
    }
  }, [showSuccess]);

  const handleWarning = useCallback((
    message: string,
    options: { showToast?: boolean } = {}
  ) => {
    const { showToast = true } = options;

    if (showToast) {
      showWarning(message);
    }
  }, [showWarning]);

  return {
    handleError,
    handleSuccess,
    handleWarning,
  };
}

/**
 * Hook for async operations with standardized error handling
 */
export function useAsyncErrorHandler() {
  const { showError, showSuccess, showWarning } = useToast();

  const withErrorHandling = useCallback(async <T>(
    operation: () => Promise<T>,
    options: {
      successMessage?: string;
      errorTitle?: string;
      fallbackMessage?: string;
      severity?: ErrorSeverity;
      context?: ErrorContext;
    } = {}
  ): Promise<T | null> => {
    try {
      const result = await operation();

      if (options.successMessage) {
        showSuccess(options.successMessage);
      }

      return result;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : options.fallbackMessage || 'An unexpected error occurred';

      // Log error with context
      if (error instanceof Error) {
        logError(error, options.severity || 'medium', options.context);
      }

      // Show toast notification
      showError(`${options.errorTitle || 'Error'}: ${errorMessage}`);

      return null;
    }
  }, [showError, showSuccess]);

  const handleSuccess = useCallback((message: string) => {
    showSuccess(message);
  }, [showSuccess]);

  const handleWarning = useCallback((message: string) => {
    showWarning(message);
  }, [showWarning]);

  return {
    withErrorHandling,
    handleSuccess,
    handleWarning,
  };
}
