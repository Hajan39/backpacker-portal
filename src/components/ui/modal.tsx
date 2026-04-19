import type React from "react";
import { useTranslation } from "react-i18next";

type ModalProps = {
  open: boolean;
  title?: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
  size?: "sm" | "md" | "lg" | "xl" | "full";
};

const Modal: React.FC<ModalProps> = ({
  open,
  title,
  onClose,
  children,
  footer,
  size = "md",
}) => {
  const { t } = useTranslation();

  if (!open) {
    return null;
  }

  const sizeClasses = {
    sm: "max-w-sm",
    md: "max-w-2xl",
    lg: "max-w-4xl",
    xl: "max-w-6xl",
    full: "max-w-[95vw]",
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-600 bg-opacity-50 p-4">
      <div
        className={`w-full ${sizeClasses[size]} flex max-h-[90vh] flex-col rounded-lg border border-primary-100 bg-white shadow-xl`}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-gray-200 border-b px-6 py-4">
          <h2 className="font-semibold text-gray-900 text-lg">{title}</h2>
          <button
            aria-label={t("ui.modal.close", "Close modal")}
            className="touch-manipulation rounded-full p-2 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600"
            onClick={onClose}
            title={t("ui.modal.close", "Close")}
            type="button"
          >
            <svg
              aria-label={t("ui.modal.close", "Close")}
              className="h-6 w-6"
              fill="none"
              role="img"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                d="M6 18L18 6M6 6l12 12"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
              />
            </svg>
          </button>
        </div>

        {/* Content - scrollable */}
        <div className="flex-1 overflow-y-auto px-6 py-4">{children}</div>

        {/* Footer */}
        {footer && (
          <div className="border-gray-200 border-t px-6 py-4">{footer}</div>
        )}
      </div>
    </div>
  );
};

export default Modal;
