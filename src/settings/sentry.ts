import {
  addBreadcrumb,
  browserTracingIntegration,
  captureException,
  captureMessage,
  ErrorBoundary,
  init as initSentrySDK,
  Profiler,
  setExtra,
  setTag,
  setUser,
} from '@sentry/react';

// Regex patterns pro ignoreErrors (top-level pro performance)
const EXTENSION_CONTEXT_REGEX = /Extension context invalidated/;
const REACT_DEVTOOLS_REGEX = /__REACT_DEVTOOLS_GLOBAL_HOOK__/;
const SERVICE_WORKER_REGEX = /ServiceWorker/;

// Sentry konfigurace pro error tracking a performance monitoring
export function initSentry(): void {
  // Kontrola, jestli jsme v produkci
  if (import.meta.env.PROD && import.meta.env.VITE_SENTRY_DSN) {
    initSentrySDK({
      dsn: import.meta.env.VITE_SENTRY_DSN,
      integrations: [browserTracingIntegration()],

      // Performance monitoring
      tracesSampleRate: 0.1, // 10% of transactions

      // Error sampling
      replaysSessionSampleRate: 0.1,
      replaysOnErrorSampleRate: 1.0,

      // Environment
      environment: import.meta.env.VITE_APP_ENV || 'development',
      release: import.meta.env.VITE_APP_VERSION || '1.0.0',

      // Debug mode
      debug: import.meta.env.DEV,

      // Before send hook pro filtrování chyb
      beforeSend(event) {
        // Filtrujeme Firebase auth chyby (nejsou relevantní pro Sentry)
        if (event.exception?.values?.[0]?.type === 'FirebaseError') {
          return null;
        }

        // Filtrujeme network chyby (mohou být false positive)
        if (
          event.exception?.values?.[0]?.type === 'TypeError' &&
          event.exception?.values?.[0]?.value?.includes('fetch')
        ) {
          return null;
        }

        return event;
      },

      // Ignorujeme určité chyby
      ignoreErrors: [
        // Ignorujeme chyby z browser extensions
        EXTENSION_CONTEXT_REGEX,
        // Ignorujeme chyby z development tools
        REACT_DEVTOOLS_REGEX,
        // Ignorujeme chyby z service workers
        SERVICE_WORKER_REGEX,
      ],
    });

    console.log('✅ Sentry initialized for production');
  } else {
    console.log('ℹ️ Sentry not initialized (development mode or missing DSN)');
  }
}

// Utility funkce pro manuální error reporting
export const SentryUtils = {
  // Capture error
  captureException: (error: Error, context?: Record<string, unknown>): void => {
    if (import.meta.env.PROD && import.meta.env.VITE_SENTRY_DSN) {
      captureException(error, {
        extra: context,
      });
    }
  },

  // Capture message
  captureMessage: (
    message: string,
    level: 'fatal' | 'error' | 'warning' | 'log' | 'info' | 'debug' = 'info'
  ): void => {
    if (import.meta.env.PROD && import.meta.env.VITE_SENTRY_DSN) {
      captureMessage(message, level);
    }
  },

  // Add breadcrumb
  addBreadcrumb: (breadcrumb: {
    message: string;
    category?: string;
    level?: 'fatal' | 'error' | 'warning' | 'log' | 'info' | 'debug';
  }): void => {
    if (import.meta.env.PROD && import.meta.env.VITE_SENTRY_DSN) {
      addBreadcrumb(breadcrumb);
    }
  },

  // Set user context
  setUser: (user: { id: string; email?: string; username?: string }): void => {
    if (import.meta.env.PROD && import.meta.env.VITE_SENTRY_DSN) {
      setUser(user);
    }
  },

  // Set tag
  setTag: (key: string, value: string): void => {
    if (import.meta.env.PROD && import.meta.env.VITE_SENTRY_DSN) {
      setTag(key, value);
    }
  },

  // Set extra context
  setExtra: (key: string, value: unknown): void => {
    if (import.meta.env.PROD && import.meta.env.VITE_SENTRY_DSN) {
      setExtra(key, value);
    }
  },
};

// Error boundary wrapper pro Sentry
export const SentryErrorBoundary = ErrorBoundary;

// Performance monitoring wrapper
export const SentryProfiler = Profiler;
