import type React from "react";
import { useTranslation } from "react-i18next";

type ErrorMessageProps = {
  message: string;
  onDismiss?: () => void;
  className?: string;
};

export const ErrorMessage: React.FC<ErrorMessageProps> = ({
  message,
  onDismiss,
  className = "",
}) => {
  const { t } = useTranslation();

  return (
    <div
      className={`rounded-md border border-danger-line bg-danger-soft p-4 ${className}`}
      role="alert"
    >
      <div className="flex items-start">
        <span className="mr-3 text-danger">⚠️</span>
        <span className="flex-1 text-danger text-sm">{message}</span>
        {onDismiss && (
          <button
            aria-label={t("ui.error.dismiss", "Dismiss error")}
            className="ml-3 text-danger hover:text-danger"
            onClick={onDismiss}
            type="button"
          >
            ✕
          </button>
        )}
      </div>
    </div>
  );
};

export default ErrorMessage;
