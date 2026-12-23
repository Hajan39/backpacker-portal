import { Component, type ErrorInfo, type ReactNode } from "react";
import { SentryUtils } from "@/settings/sentry";
import { removeBootScreen } from "@/utils/boot-screen";

type Props = {
  children: ReactNode;
  fallback?: ReactNode;
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
};

type State = {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
};

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
    };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      error,
      errorInfo: null,
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    removeBootScreen();
    this.setState({
      error,
      errorInfo,
    });

    // Log error to console in development
    if (import.meta.env.DEV) {
      console.error("ErrorBoundary caught an error:", error, errorInfo);
    }

    // Call custom error handler if provided
    this.props.onError?.(error, errorInfo);

    // In production, send to Sentry for error tracking
    if (import.meta.env.PROD) {
      SentryUtils.captureException(error, {
        errorInfo,
        componentStack: errorInfo.componentStack,
        errorBoundary: "GlobalErrorBoundary",
      });
    }
  }

  render(): ReactNode {
    if (this.state.hasError) {
      // Custom fallback UI
      if (this.props.fallback) {
        return this.props.fallback;
      }

      // Default error UI
      return (
        <div className="flex min-h-screen items-center justify-center bg-gray-50 p-4">
          <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-lg">
            <div className="text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-danger-100">
                <svg
                  className="h-8 w-8 text-danger-600"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <title>Error Icon</title>
                  <path
                    d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                  />
                </svg>
              </div>

              <h1 className="mb-2 font-semibold text-gray-900 text-xl">
                {this.getTranslation(
                  "error.boundary.title",
                  "Oops! Something went wrong"
                )}
              </h1>

              <p className="mb-4 text-gray-600">
                {this.getTranslation(
                  "error.boundary.message",
                  "We're sorry, but something unexpected happened. Please try refreshing the page."
                )}
              </p>

              {import.meta.env.DEV && this.state.error && (
                <details className="text-left">
                  <summary className="mb-2 cursor-pointer text-danger-600 text-sm hover:text-danger-800">
                    {this.getTranslation(
                      "error.boundary.detailsTitle",
                      "Error Details (Development)"
                    )}
                  </summary>
                  <div className="overflow-auto rounded bg-gray-100 p-3 font-mono text-gray-800 text-xs">
                    <div className="mb-2">
                      <strong>
                        {this.getTranslation(
                          "error.boundary.errorLabel",
                          "Error"
                        )}
                        :
                      </strong>{" "}
                      {this.state.error.toString()}
                    </div>
                    {this.state.errorInfo && (
                      <div>
                        <strong>
                          {this.getTranslation(
                            "error.boundary.stackLabel",
                            "Component Stack"
                          )}
                          :
                        </strong>
                        <pre className="mt-1 whitespace-pre-wrap">
                          {this.state.errorInfo.componentStack}
                        </pre>
                      </div>
                    )}
                  </div>
                </details>
              )}

              <div className="flex justify-center gap-3">
                <button
                  className="rounded-md bg-primary-600 px-4 py-2 text-white transition-colors hover:bg-primary-700"
                  onClick={() => window.location.reload()}
                  type="button"
                >
                  {this.getTranslation(
                    "error.boundary.refreshButton",
                    "Refresh Page"
                  )}
                </button>

                <button
                  className="rounded-md bg-gray-200 px-4 py-2 text-gray-800 transition-colors hover:bg-gray-300"
                  onClick={() =>
                    this.setState({
                      hasError: false,
                      error: null,
                      errorInfo: null,
                    })
                  }
                  type="button"
                >
                  {this.getTranslation(
                    "error.boundary.tryAgainButton",
                    "Try Again"
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }

  private getTranslation(key: string, defaultValue: string): string {
    // Since this is a class component, we can't use useTranslation hook
    // We'll use a simple fallback mechanism
    try {
      // Try to get translation from window object if available
      if (
        typeof window !== "undefined" &&
        (
          window as Window & {
            __TRANSLATIONS__?: Record<string, Record<string, string>>;
            __CURRENT_LANG__?: string;
          }
        ).__TRANSLATIONS__
      ) {
        const windowWithTranslations = window as Window & {
          __TRANSLATIONS__?: Record<string, Record<string, string>>;
          __CURRENT_LANG__?: string;
        };
        const translations = windowWithTranslations.__TRANSLATIONS__;
        const currentLang = windowWithTranslations.__CURRENT_LANG__ || "en";
        return translations?.[currentLang]?.[key] || defaultValue;
      }
    } catch (_error) {
      // Fallback to default value
    }
    return defaultValue;
  }
}

export default ErrorBoundary;
