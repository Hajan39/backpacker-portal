import { X } from "lucide-react";
import type React from "react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import { Notice } from "./notice";

type ErrorMessageProps = {
  message: string;
  onDismiss?: () => void;
  className?: string;
};

export const ErrorMessage: React.FC<ErrorMessageProps> = ({
  message,
  onDismiss,
  className,
}) => {
  const { t } = useTranslation();

  return (
    <Notice
      className={cn("flex items-start", className)}
      role="alert"
      tone="danger"
    >
      <span className="min-w-0 flex-1">{message}</span>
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
    </Notice>
  );
};

export default ErrorMessage;
