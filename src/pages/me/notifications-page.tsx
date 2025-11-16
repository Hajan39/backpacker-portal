import { getMyListingTransferNotifications } from '@/services/listings/listings-service';
import { useState, useEffect } from 'react';
import { ListingTransferNotification } from '@/types/listings';
import { useAuth } from '@/contexts/auth/auth-context';
import { PageLayout } from '@/components/common/page-layout';

const NotificationsPage: React.FC = () => {
  const { currentUser } = useAuth();
  const [notifications, setNotifications] = useState<ListingTransferNotification[]>([]);

  useEffect(() => {
    if (!currentUser) {
      return;
    }
    const loadNotifications = async () => {
      const notifications = await getMyListingTransferNotifications(currentUser.id);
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
              <div key={notification.id} className="bg-white rounded-lg shadow p-4">
                <h3 className="font-semibold text-lg">{notification.title}</h3>
                {notification.message && (
                  <p className="text-gray-600 mt-2">{notification.message}</p>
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

