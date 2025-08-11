import type React from 'react';

interface ErrorMessageProps {
  message: string;
  onDismiss?: () => void;
  className?: string;
}

export const ErrorMessage: React.FC<ErrorMessageProps> = ({
  message,
  onDismiss,
  className = '',
}) => {
  return (
    <div
      className={`rounded-md border border-danger-200 bg-danger-50 p-4 ${className}`}
      role="alert"
    >
      <div className="flex items-start">
        <span className="mr-3 text-danger-500">⚠️</span>
        <span className="flex-1 text-danger-700 text-sm">{message}</span>
        {onDismiss && (
          <button
            aria-label="Dismiss error"
            className="ml-3 text-danger-400 hover:text-danger-600"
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
