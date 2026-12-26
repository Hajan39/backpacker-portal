import { TriangleAlert, X } from "lucide-react";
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
        <TriangleAlert
          aria-hidden="true"
          className="mr-3 size-5 shrink-0 text-danger"
        />
        <span className="flex-1 text-danger text-sm">{message}</span>
        {onDismiss && (
          <button
            aria-label={t("ui.error.dismiss", "Dismiss error")}
            className="-my-3 -mr-3 inline-flex size-11 shrink-0 items-center justify-center text-danger"
            onClick={onDismiss}
            type="button"
          >
            <X aria-hidden="true" className="size-4" />
          </button>
        )}
      </div>
    </div>
  );
};

export default ErrorMessage;
