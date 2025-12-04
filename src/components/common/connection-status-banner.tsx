import type React from "react";
import { useTranslation } from "react-i18next";
import { useConnectionStatus } from "@/hooks/use-connection-status";

export const ConnectionStatusBanner: React.FC = () => {
  const { t } = useTranslation();
  const { isOnline, wasOffline } = useConnectionStatus();

  if (isOnline && !wasOffline) {
    return null;
  }

  if (!isOnline) {
    return (
      <div className="fixed top-0 left-0 right-0 z-50 bg-red-600 px-4 py-2 text-center text-white text-sm">
        ⚠️ {t("common.offline", "No internet connection")}
      </div>
    );
  }

  if (wasOffline) {
    return (
      <div className="fixed top-0 left-0 right-0 z-50 bg-green-600 px-4 py-2 text-center text-white text-sm">
        ✓ {t("common.backOnline", "Back online")}
      </div>
    );
  }

  return null;
};

