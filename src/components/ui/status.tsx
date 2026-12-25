import type React from "react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";

/**
 * Status components for consistent loading, empty, and error states
 * Replaces repeated patterns across the app
 */

interface LoadingSpinnerProps extends React.ComponentProps<"div"> {
  size?: "sm" | "md" | "lg";
  text?: string;
}

const spinnerSizes = {
  sm: "h-4 w-4",
  md: "h-6 w-6",
  lg: "h-8 w-8",
};

function LoadingSpinner({
  className,
  size = "md",
  text,
  ref,
  ...props
}: LoadingSpinnerProps & {
  ref?: React.Ref<HTMLDivElement>;
}): React.ReactElement {
  const { t } = useTranslation();

  return (
    <div
      className={cn("flex items-center justify-center", className)}
      ref={ref}
      {...props}
    >
      <svg
        className={cn("animate-spin text-primary", spinnerSizes[size])}
        fill="none"
        viewBox="0 0 24 24"
      >
        <title>{t("ui.loadingSpinner", "Loading spinner")}</title>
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

LoadingSpinner.displayName = "LoadingSpinner";

interface LoadingOverlayProps extends React.ComponentProps<"div"> {
  text?: string;
  blur?: boolean;
}

function LoadingOverlay({
  className,
  text,
  blur = true,
  children,
  ref,
  ...props
}: LoadingOverlayProps & {
  ref?: React.Ref<HTMLDivElement>;
}): React.ReactElement {
  return (
    <div className={cn("relative", className)} ref={ref} {...props}>
      {children}
      <div
        className={cn(
          "absolute inset-0 flex items-center justify-center bg-card/80",
          blur && "backdrop-blur-sm"
        )}
      >
        <LoadingSpinner text={text} />
      </div>
    </div>
  );
}

LoadingOverlay.displayName = "LoadingOverlay";

interface EmptyStateProps extends React.ComponentProps<"div"> {
  title?: string;
  description?: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  variant?: "default" | "card";
}

function EmptyState({
  className,
  title,
  description,
  icon,
  action,
  variant = "default",
  children,
  ref,
  ...props
}: EmptyStateProps & { ref?: React.Ref<HTMLDivElement> }): React.ReactElement {
  const { t } = useTranslation();
  const defaultTitle = title || t("common.noItemsFound");
  const containerClass =
    variant === "card"
      ? "bg-card rounded-lg shadow p-12 text-center"
      : "text-center py-12";

  return (
    <div className={cn(containerClass, className)} ref={ref} {...props}>
      {icon && (
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-muted">
          {icon}
        </div>
      )}
      {defaultTitle && (
        <h3 className="mb-2 font-medium text-foreground text-lg">
          {defaultTitle}
        </h3>
      )}
      {description && <p className="text-muted-foreground">{description}</p>}
      {action && <div className="mt-6">{action}</div>}
      {children}
    </div>
  );
}

EmptyState.displayName = "EmptyState";

interface ErrorStateProps extends React.ComponentProps<"div"> {
  title?: string;
  message?: string;
  action?: React.ReactNode;
  retry?: () => void;
}

function ErrorState({
  className,
  title,
  message,
  action,
  retry,
  ref,
  ...props
}: ErrorStateProps & { ref?: React.Ref<HTMLDivElement> }): React.ReactElement {
  const { t } = useTranslation();
  const defaultTitle = title || t("error.somethingWentWrong");

  return (
    <div className={cn("py-12 text-center", className)} ref={ref} {...props}>
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-danger-soft">
        <svg
          className="h-6 w-6 text-danger"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.5}
          viewBox="0 0 24 24"
        >
          <title>{t("common.error", "Error")}</title>
          <path
            d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      <h3 className="mb-2 font-medium text-foreground text-lg">
        {defaultTitle}
      </h3>
      {message && <p className="mb-4 text-muted-foreground">{message}</p>}
      <div className="space-x-3">
        {retry && (
          <button
            className="inline-flex items-center rounded-md border border-transparent bg-primary px-4 py-2 font-medium text-sm text-white hover:bg-primary-hover focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
            onClick={retry}
            type="button"
          >
            {t("common.retry", "Try again")}
          </button>
        )}
        {action}
      </div>
    </div>
  );
}

ErrorState.displayName = "ErrorState";

export { LoadingSpinner, LoadingOverlay, EmptyState, ErrorState };
export type {
  LoadingSpinnerProps,
  LoadingOverlayProps,
  EmptyStateProps,
  ErrorStateProps,
};
