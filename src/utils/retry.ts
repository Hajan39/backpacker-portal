/**
 * Retry utility for handling failed async operations
 * Useful for network requests that might fail temporarily
 */

type RetryOptions = {
  maxRetries?: number;
  delayMs?: number;
  backoff?: boolean;
  onRetry?: (attempt: number, error: Error) => void;
};

/**
 * Retry an async operation with exponential backoff
 */
export async function withRetry<T>(
  fn: () => Promise<T>,
  options: RetryOptions = {}
): Promise<T> {
  const {
    maxRetries = 3,
    delayMs = 1000,
    backoff = true,
    onRetry,
  } = options;

  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));

      // Don't retry on last attempt
      if (attempt === maxRetries) {
        break;
      }

      // Call onRetry callback if provided
      if (onRetry) {
        onRetry(attempt + 1, lastError);
      }

      // Calculate delay with exponential backoff
      const delay = backoff ? delayMs * 2 ** attempt : delayMs;

      // Wait before retrying
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }

  throw lastError;
}

/**
 * Check if error is retryable (network/timeout errors)
 */
export function isRetryableError(error: unknown): boolean {
  if (!(error instanceof Error)) {
    return false;
  }

  const message = error.message.toLowerCase();

  return (
    message.includes("fetch") ||
    message.includes("network") ||
    message.includes("timeout") ||
    message.includes("aborted") ||
    message.includes("econnrefused") ||
    message.includes("enotfound") ||
    error.name === "AbortError" ||
    error.name === "TimeoutError"
  );
}

/**
 * Wrapper for Supabase queries with retry logic
 */
export async function withSupabaseRetry<T>(
  queryFn: () => Promise<{ data: T | null; error: Error | null }>,
  options: RetryOptions = {}
): Promise<{ data: T | null; error: Error | null }> {
  try {
    const result = await withRetry(async () => {
      const response = await queryFn();

      // If there's an error and it's retryable, throw to trigger retry
      if (response.error && isRetryableError(response.error)) {
        throw response.error;
      }

      return response;
    }, options);

    return result;
  } catch (error) {
    // Return error in Supabase format
    return {
      data: null,
      error: error instanceof Error ? error : new Error(String(error)),
    };
  }
}
