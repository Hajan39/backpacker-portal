import {
  type ErrorContext,
  type ErrorSeverity,
  logError,
} from "./error-logger";

/**
 * Standardized error handling utilities
 */

/**
 * Extract user-friendly error message from various error types
 */
export function getErrorMessage(
  error: unknown,
  fallbackMessage = "An unexpected error occurred"
): string {
  if (error instanceof Error) {
    return error.message;
  }

  if (typeof error === "string") {
    return error;
  }

  if (error && typeof error === "object" && "message" in error) {
    return String(error.message);
  }

  return fallbackMessage;
}

/**
 * Handle async operation with standardized error handling
 */
export async function handleAsyncOperation<T>(
  operation: () => Promise<T>,
  options: {
    onSuccess?: (result: T) => void;
    onError?: (error: Error, errorMessage: string) => void;
    fallbackMessage?: string;
    severity?: ErrorSeverity;
    // biome-ignore lint/suspicious/noExplicitAny: generic error context can be any shape
    context?: any;
  } = {}
): Promise<T | null> {
  const {
    onSuccess,
    onError,
    fallbackMessage = "An unexpected error occurred",
    severity = "medium",
    context = {},
  } = options;

  try {
    const result = await operation();
    onSuccess?.(result);
    return result;
  } catch (error) {
    const errorMessage = getErrorMessage(error, fallbackMessage);

    // Log error with context
    if (error instanceof Error) {
      logError(error, severity, context);
    }

    // Call error callback
    onError?.(
      error instanceof Error ? error : new Error(errorMessage),
      errorMessage
    );

    return null;
  }
}

/**
 * Create standardized error response
 */
export function createErrorResponse(
  error: unknown,
  options: {
    title?: string;
    fallbackMessage?: string;
    severity?: ErrorSeverity;
    context?: ErrorContext;
  } = {}
) {
  const {
    title = "Error",
    fallbackMessage = "An unexpected error occurred",
    severity = "medium",
    context = {},
  } = options;

  const message = getErrorMessage(error, fallbackMessage);

  // Log error
  if (error instanceof Error) {
    logError(error, severity, context);
  }

  return {
    success: false,
    error: message,
    title,
    originalError: error instanceof Error ? error : undefined,
  };
}

/**
 * Create standardized success response
 */
export function createSuccessResponse<T>(
  data: T,
  options: {
    message?: string;
  } = {}
) {
  const { message } = options;

  return {
    success: true,
    data,
    message,
  };
}

/**
 * Validation error type
 */
export type ValidationError = {
  field: string;
  message: string;
  code?: string;
};

/**
 * Create validation error response
 */
export function createValidationErrorResponse(errors: ValidationError[]) {
  return {
    success: false,
    errors,
    isValidationError: true,
  };
}

/**
 * Type guard for validation errors
 */
// biome-ignore lint/suspicious/noExplicitAny: type guard requires any input
export function isValidationErrorResponse(response: any): response is {
  success: false;
  errors: ValidationError[];
  isValidationError: true;
} {
  return (
    response &&
    !response.success &&
    response.isValidationError &&
    Array.isArray(response.errors)
  );
}

/**
 * API error response type
 */
export type ApiErrorResponse = {
  success: false;
  error: string;
  statusCode?: number;
  // biome-ignore lint/suspicious/noExplicitAny: error details can be any shape
  details?: Record<string, any>;
};

/**
 * Type guard for API errors
 */
export function isApiErrorResponse(
  // biome-ignore lint/suspicious/noExplicitAny: type guard requires any input
  response: any
): response is ApiErrorResponse {
  return response && !response.success && typeof response.error === "string";
}
