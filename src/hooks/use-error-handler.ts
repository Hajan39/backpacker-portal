import { useCallback } from "react";
import {
  type ErrorContext,
  type ErrorSeverity,
  logError,
} from "@/utils/error-logger";
import { showError, showSuccess, showWarning } from "@/utils/toast";

/**
 * Custom hook for standardized error handling
 * Provides consistent error handling patterns across the app
 */
export function useErrorHandler() {
  const handleError = useCallback(
    (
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
        title = "Error",
        fallbackMessage = "An unexpected error occurred",
        severity = "medium",
        context = {},
        showToast = true,
      } = options;

      // Extract error message
      const errorMessage =
        error instanceof Error ? error.message : fallbackMessage;

      // Log error with context
      if (error instanceof Error) {
        logError(error, severity, context);
      }

      // Show toast notification
      if (showToast) {
        showError(`${title}: ${errorMessage}`);
      }

      return errorMessage;
    },
    []
  );

  const handleSuccess = useCallback(
    (message: string, options: { showToast?: boolean } = {}) => {
      const { showToast = true } = options;

      if (showToast) {
        showSuccess(message);
      }
    },
    []
  );

  const handleWarning = useCallback(
    (message: string, options: { showToast?: boolean } = {}) => {
      const { showToast = true } = options;

      if (showToast) {
        showWarning(message);
      }
    },
    []
  );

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
  const withErrorHandling = useCallback(
    async <T>(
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
        const errorMessage =
          error instanceof Error
            ? error.message
            : options.fallbackMessage || "An unexpected error occurred";

        // Log error with context
        if (error instanceof Error) {
          logError(error, options.severity || "medium", options.context);
        }

        // Show toast notification
        showError(`${options.errorTitle || "Error"}: ${errorMessage}`);

        return null;
      }
    },
    []
  );

  const handleSuccess = useCallback((message: string) => {
    showSuccess(message);
  }, []);

  const handleWarning = useCallback((message: string) => {
    showWarning(message);
  }, []);

  return {
    withErrorHandling,
    handleSuccess,
    handleWarning,
  };
}
