import { AlertTriangle, CheckCircle, Info, X, XCircle } from "lucide-react";
import { useEffect, useState } from "react";

export type Toast = {
  id: string;
  type: "success" | "error" | "warning" | "info";
  title: string;
  message?: string;
  duration?: number;
};

type ToastProps = {
  toast: Toast;
  onRemove: (id: string) => void;
};

const ToastItem: React.FC<ToastProps> = ({ toast, onRemove }) => {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    // Animate in
    const timer = setTimeout(() => setIsVisible(true), 100);

    // Auto remove
    const autoRemove = setTimeout(() => {
      setIsVisible(false);
      setTimeout(() => onRemove(toast.id), 300); // Wait for animation
    }, toast.duration || 5000);

    return () => {
      clearTimeout(timer);
      clearTimeout(autoRemove);
    };
  }, [toast.id, toast.duration, onRemove]);

  const handleRemove = () => {
    setIsVisible(false);
    setTimeout(() => onRemove(toast.id), 300);
  };

  const getToastStyles = () => {
    const baseStyles = "transform transition-all duration-300 ease-in-out";
    const visibilityStyles = isVisible
      ? "translate-x-0 opacity-100"
      : "translate-x-full opacity-0";

    return `${baseStyles} ${visibilityStyles}`;
  };

  const getTypeStyles = () => {
    switch (toast.type) {
      case "success":
        return "bg-success-soft border-success-line text-success";
      case "error":
        return "bg-danger-soft border-danger-line text-danger";
      case "warning":
        return "bg-warning-soft border-warning-line text-warning";
      case "info":
        return "bg-info-soft border-info-line text-info";
      default:
        return "bg-muted border-border text-foreground";
    }
  };

  const getIcon = () => {
    switch (toast.type) {
      case "success":
        return <CheckCircle className="h-5 w-5 text-success" />;
      case "error":
        return <XCircle className="h-5 w-5 text-danger" />;
      case "warning":
        return <AlertTriangle className="h-5 w-5 text-warning" />;
      case "info":
        return <Info className="h-5 w-5 text-info" />;
      default:
        return null;
    }
  };

  return (
    <div
      className={`${getToastStyles()} ${getTypeStyles()} w-full max-w-sm rounded-lg border p-4 shadow-lg`}
    >
      <div className="flex items-start">
        <div className="flex-shrink-0">{getIcon()}</div>

        <div className="ml-3 flex-1">
          <p className="font-medium text-sm">{toast.title}</p>
          {toast.message && (
            <p className="mt-1 text-sm opacity-90">{toast.message}</p>
          )}
        </div>

        <div className="ml-4 flex-shrink-0">
          <button
            className="inline-flex text-muted-foreground hover:text-muted-foreground focus:text-muted-foreground focus:outline-none"
            onClick={handleRemove}
            type="button"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default ToastItem;
