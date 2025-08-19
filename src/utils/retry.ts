/**
 * Retry utility with exponential backoff for Firebase operations
 */

export interface RetryOptions {
  maxAttempts?: number;
  baseDelay?: number;
  maxDelay?: number;
  backoffMultiplier?: number;
  shouldRetry?: (error: unknown) => boolean;
}

export type RetryResult<T> =
  | {
      success: true;
      data: T;
      attempts: number;
    }
  | {
      success: false;
      error: unknown;
      attempts: number;
    };

/**
 * Default retry options
 */
const DEFAULT_OPTIONS: Required<RetryOptions> = {
  maxAttempts: 3,
  baseDelay: 1000, // 1 second
  maxDelay: 10_000, // 10 seconds
  backoffMultiplier: 2,
  shouldRetry: (error: unknown) => {
    // Retry on network errors, rate limiting, and temporary Firebase errors
    if (error instanceof Error) {
      const message = error.message.toLowerCase();
      return (
        message.includes('network') ||
        message.includes('timeout') ||
        message.includes('rate limit') ||
        message.includes('quota exceeded') ||
        message.includes('unavailable') ||
        message.includes('internal error') ||
        message.includes('service unavailable')
      );
    }
    return false;
  },
};

/**
 * Calculate delay for next retry attempt
 */
function calculateDelay(
  attempt: number,
  options: Required<RetryOptions>
): number {
  const delay = options.baseDelay * options.backoffMultiplier ** (attempt - 1);
  return Math.min(delay, options.maxDelay);
}

/**
 * Wait for specified milliseconds
 */
function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Retry function with exponential backoff
 */
export async function withRetry<T>(
  operation: () => Promise<T>,
  options: RetryOptions = {}
): Promise<RetryResult<T>> {
  const config = { ...DEFAULT_OPTIONS, ...options };
  let lastError: unknown;

  for (let attempt = 1; attempt <= config.maxAttempts; attempt++) {
    try {
      const result = await operation();
      return {
        success: true,
        data: result,
        attempts: attempt,
      };
    } catch (error) {
      lastError = error;

      // Don't retry if this is the last attempt
      if (attempt === config.maxAttempts) {
        break;
      }

      // Don't retry if error is not retryable
      if (!config.shouldRetry(error)) {
        break;
      }

      // Wait before next attempt (except for the last attempt)
      if (attempt < config.maxAttempts) {
        const delay = calculateDelay(attempt, config);
        console.warn(
          `Retry attempt ${attempt} failed, retrying in ${delay}ms...`,
          error
        );
        // eslint-disable-next-line no-await-in-loop
        await wait(delay);
      }
    }
  }

  return {
    success: false,
    error: lastError,
    attempts: config.maxAttempts,
  };
}

/**
 * Retry wrapper for Firebase operations
 */
export async function withFirebaseRetry<T>(
  operation: () => Promise<T>,
  options: RetryOptions = {}
): Promise<T> {
  const result = await withRetry(operation, {
    shouldRetry: (error: unknown) => {
      // Firebase-specific retry logic
      if (error instanceof Error) {
        const message = error.message.toLowerCase();
        const code = (error as { code?: string }).code?.toLowerCase();

        // Retry on common Firebase errors
        return (
          message.includes('network') ||
          message.includes('timeout') ||
          message.includes('unavailable') ||
          message.includes('internal error') ||
          code === 'unavailable' ||
          code === 'internal' ||
          code === 'resource-exhausted' ||
          code === 'deadline-exceeded'
        );
      }
      return false;
    },
    ...options,
  });

  if (result.success) {
    return result.data;
  }

  throw result.error;
}

/**
 * Retry wrapper for authentication operations
 */
export async function withAuthRetry<T>(
  operation: () => Promise<T>,
  options: RetryOptions = {}
): Promise<T> {
  return await withFirebaseRetry(operation, {
    maxAttempts: 2, // Auth operations usually don't need many retries
    baseDelay: 500, // Shorter delay for auth
    ...options,
  });
}
