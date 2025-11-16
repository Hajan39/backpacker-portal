import { RefreshCw, WifiOff } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";

interface OfflinePageProps {
  onRetry?: () => void;
}

export const OfflinePage: React.FC<OfflinePageProps> = ({ onRetry }) => {
  const { t } = useTranslation();

  const handleRetry = () => {
    if (onRetry) {
      onRetry();
    } else {
      window.location.reload();
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 p-4">
      <div className="w-full max-w-md rounded-lg bg-white p-8 text-center shadow-lg">
        <div className="mb-6">
          <WifiOff className="mx-auto mb-4 h-16 w-16 text-gray-400" />
          <h1 className="mb-2 font-bold text-2xl text-gray-900">
            {t("offline.title", "You're offline")}
          </h1>
          <p className="text-gray-600">
            {t(
              "offline.message",
              "Please check your internet connection and try again."
            )}
          </p>
        </div>

        <div className="space-y-4">
          <Button className="w-full" onClick={handleRetry} size="mobile-lg">
            <RefreshCw className="mr-2 h-5 w-5" />
            {t("offline.retry", "Try Again")}
          </Button>

          <div className="text-gray-500 text-sm">
            <p className="mb-2">
              {t("offline.features", "While offline, you can:")}
            </p>
            <ul className="space-y-1 text-left">
              <li>
                • {t("offline.viewCached", "View previously loaded pages")}
              </li>
              <li>
                • {t("offline.draftMessages", "Draft messages (saved locally)")}
              </li>
              <li>• {t("offline.viewProfile", "View your profile")}</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};
