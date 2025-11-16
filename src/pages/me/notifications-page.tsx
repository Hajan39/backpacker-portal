import { useEffect, useState } from "react";
import { PageLayout } from "@/components/common/page-layout";
import { useAuth } from "@/contexts/auth/auth-context";
import { getMyListingTransferNotifications } from "@/services/listings/listings-service";
import type { ListingTransferNotification } from "@/types/listings";

const NotificationsPage: React.FC = () => {
  const { currentUser } = useAuth();
  const [notifications, setNotifications] = useState<
    ListingTransferNotification[]
  >([]);

  useEffect(() => {
    if (!currentUser) {
      return;
    }
    const loadNotifications = async () => {
      const notifications = await getMyListingTransferNotifications(
        currentUser.id
      );
      setNotifications(notifications);
    };
    loadNotifications();
  }, [currentUser]);

  return (
    <PageLayout title="Notifications">
      <div>
        {notifications.length > 0 ? (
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
        ) : (
          <p className="text-center text-gray-500">No notifications</p>
        )}
      </div>
    </PageLayout>
  );
};

export default NotificationsPage;
