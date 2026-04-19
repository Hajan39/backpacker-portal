import { toast } from "sonner";

/**
 * Toast utility functions using sonner
 * Provides the same API as the old toast context for easy migration
 */

export const showToast = (toastData: {
  type: "success" | "error" | "warning" | "info";
  title: string;
  message?: string;
  duration?: number;
}) => {
  const options = {
    duration: toastData.duration || 5000,
    ...(toastData.message && { description: toastData.message }),
  };

  switch (toastData.type) {
    case "success":
      toast.success(toastData.title, options);
      break;
    case "error":
      toast.error(toastData.title, options);
      break;
    case "warning":
      toast.warning(toastData.title, options);
      break;
    case "info":
      toast.info(toastData.title, options);
      break;
    default:
      toast(toastData.title, options);
      break;
  }
};

export const showSuccess = (title: string, message?: string) => {
  if (message) {
    toast.success(title, { description: message });
  } else {
    toast.success(title);
  }
};

export const showError = (title: string, message?: string) => {
  if (message) {
    toast.error(title, { description: message });
  } else {
    toast.error(title);
  }
};

export const showWarning = (title: string, message?: string) => {
  if (message) {
    toast.warning(title, { description: message });
  } else {
    toast.warning(title);
  }
};

export const showInfo = (title: string, message?: string) => {
  if (message) {
    toast.info(title, { description: message });
  } else {
    toast.info(title);
  }
};

export const removeToast = (id: string | number) => {
  toast.dismiss(id);
};
