import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { LoadingSpinner } from "@/components/common/loading-spinner";
import { PageLayout } from "@/components/common/page-layout";
import { SEOHead } from "@/components/seo/seo-head";
import { useAuth } from "@/contexts/auth/auth-context";
import { getMyListingTransferNotifications } from "@/services/listings/listings-service";
import type { ListingTransferNotification } from "@/types/listings";

const NotificationsPage: React.FC = () => {
  const { t } = useTranslation();
  const { currentUser } = useAuth();
  const [notifications, setNotifications] = useState<
    ListingTransferNotification[]
  >([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!currentUser) {
      return;
    }
    const loadNotifications = async () => {
      try {
        setLoading(true);
        setError(null);
        const result = await getMyListingTransferNotifications(currentUser.id);
        setNotifications(result);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : t(
                "common.notifications.loadError",
                "Failed to load notifications"
              )
        );
        setNotifications([]);
      } finally {
        setLoading(false);
      }
    };
    void loadNotifications();
  }, [currentUser, t]);

  return (
    <PageLayout title={t("common.notifications.title", "Notifications")}>
      <SEOHead
        description="Your notifications."
        noIndex={true}
        title="Notifications"
      />
      <div>
        {loading && (
          <div className="flex items-center justify-center py-12">
            <LoadingSpinner />
          </div>
        )}

        {!loading && error && (
          <div className="rounded-md border border-error-200 bg-error-50 p-3 text-error-800">
            {error}
          </div>
        )}

        {!(loading || error) && notifications.length > 0 && (
          <div className="space-y-4">
            {notifications.map((notification) => (
              <div
                className="rounded-lg bg-white p-4 shadow"
                key={notification.id}
              >
                <h3 className="font-semibold text-lg">{notification.title}</h3>
                {notification.message && (
                  <p className="mt-2 text-gray-600">{notification.message}</p>
                )}
              </div>
            ))}
          </div>
        )}

        {!(loading || error) && notifications.length === 0 && (
          <p className="text-center text-gray-500">
            {t("common.notifications.noNotifications", "No notifications")}
          </p>
        )}
      </div>
    </PageLayout>
  );
};

export default NotificationsPage;
