import { Check, WifiOff } from "lucide-react";
import type React from "react";
import { useTranslation } from "react-i18next";
import { useConnectionStatus } from "@/hooks/use-connection-status";

/** At the top of the header, which stays in view and moves down for it. */
export const ConnectionStatusBanner: React.FC = () => {
  const { t } = useTranslation();
  const { isOnline, wasOffline } = useConnectionStatus();

  if (isOnline && !wasOffline) {
    return null;
  }

  if (!isOnline) {
    return (
      <div
        className="flex items-center justify-center gap-2 bg-danger px-4 py-2 text-sm text-white"
        role="status"
      >
        <WifiOff aria-hidden="true" className="size-4 shrink-0" />
        {t("common.offline", "No internet connection")}
      </div>
    );
  }

  if (wasOffline) {
    return (
      <div
        className="flex items-center justify-center gap-2 bg-success px-4 py-2 text-sm text-white"
        role="status"
      >
        <Check aria-hidden="true" className="size-4 shrink-0" />
        {t("common.backOnline", "Back online")}
      </div>
    );
  }

  return null;
};
