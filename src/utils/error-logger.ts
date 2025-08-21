import { SentryUtils } from '../settings/sentry';

// Error severity levels
export type ErrorSeverity = 'low' | 'medium' | 'high' | 'critical';

// Error context interface
export type ErrorContext = {
  userId?: string;
  action?: string;
  component?: string;
  route?: string;
  timestamp?: Date;
  userAgent?: string;
  [key: string]: unknown;
};

// Map internal severity to Sentry level
function mapSeverityToSentryLevel(
  severity: ErrorSeverity
): 'fatal' | 'error' | 'warning' | 'log' | 'info' | 'debug' {
  const sentryLevel: Record<
    ErrorSeverity,
    'fatal' | 'error' | 'warning' | 'log' | 'info' | 'debug'
  > = {
    critical: 'fatal',
    high: 'error',
    medium: 'warning',
    low: 'info',
  };
  return sentryLevel[severity] ?? 'error';
}

/**
 * Log error to Sentry with context
 */
export function logError(
  error: Error,
  severity: ErrorSeverity = 'medium',
  context: ErrorContext = {}
): void {
  // Add timestamp if not provided
  if (!context.timestamp) {
    context.timestamp = new Date();
  }

  // Add user agent if not provided
  if (!context.userAgent) {
    context.userAgent = navigator.userAgent;
  }

  // Add route if not provided
  if (!context.route) {
    context.route = window.location.pathname;
  }

  // Map severity to Sentry level
  const sentryLevel = mapSeverityToSentryLevel(severity);

  // Log to Sentry
  SentryUtils.captureException(error, {
    ...context,
    severity,
    sentryLevel,
  });

  // Log to console in development
  if (import.meta.env.DEV) {
    console.group(`🚨 Error (${severity.toUpperCase()})`);
    console.error('Error:', error);
    console.error('Context:', context);
    console.groupEnd();
  }
}

/**
 * Log warning message
 */
export function logWarning(message: string, context: ErrorContext = {}): void {
  SentryUtils.captureMessage(message, 'warning');

  if (import.meta.env.DEV) {
    console.warn(`⚠️ Warning: ${message}`, context);
  }
}

/**
 * Log info message
 */
export function logInfo(message: string, context: ErrorContext = {}): void {
  SentryUtils.addBreadcrumb({
    message,
    category: 'info',
    level: 'info',
  });

  if (import.meta.env.DEV) {
    console.info(`ℹ️ Info: ${message}`, context);
  }
}

/**
 * Log user action for debugging
 */
export function logUserAction(
  action: string,
  context: ErrorContext = {}
): void {
  SentryUtils.addBreadcrumb({
    message: `User action: ${action}`,
    category: 'user-action',
    level: 'info',
  });

  if (import.meta.env.DEV) {
    console.log(`👤 User Action: ${action}`, context);
  }
}

/**
 * Log API call
 */
export function logApiCall(
  endpoint: string,
  method: string,
  status: number,
  duration: number,
  context: ErrorContext = {}
): void {
  const level = status >= 400 ? 'error' : 'info';

  SentryUtils.addBreadcrumb({
    message: `API ${method} ${endpoint} - ${status} (${duration}ms)`,
    category: 'api',
    level,
  });

  if (import.meta.env.DEV) {
    const emoji = status >= 400 ? '❌' : '✅';
    console.log(
      `${emoji} API ${method} ${endpoint} - ${status} (${duration}ms)`,
      context
    );
  }
}

/**
 * Log performance metric
 */
export function logPerformance(
  metric: string,
  value: number,
  unit = 'ms',
  context: ErrorContext = {}
): void {
  SentryUtils.addBreadcrumb({
    message: `Performance: ${metric} = ${value}${unit}`,
    category: 'performance',
    level: 'info',
  });

  if (import.meta.env.DEV) {
    console.log(`⚡ Performance: ${metric} = ${value}${unit}`, context);
  }
}
