import { createFileRoute } from '@tanstack/react-router'
import { getMyListingTransferNotifications } from '../../services/listings/listings-service';
import { useState } from 'react';
import { useEffect } from 'react';
import { ListingTransferNotification } from '../../types/listings';
import { useAuth } from '../../contexts/auth/auth-context';
export const NotificationsPage: React.FC = () => {
    const { currentUser } = useAuth();
    const [notifications, setNotifications] = useState<ListingTransferNotification[]>([]);

    useEffect(() => {
        if (!currentUser) {
            return;
        }
        const loadNotifications = async () => {
            const notifications = await getMyListingTransferNotifications(currentUser.id);
            setNotifications(notifications);
        }
        loadNotifications();
    }, []);
    return <div>
        <h1>Notifications</h1>
        <div>
            {notifications.map((notification) => (
                <div key={notification.id}>{notification.title}</div>
            ))}
        </div>
    </div>
};

export const Route = createFileRoute('/me/notifications')({
    component: NotificationsPage,
})
