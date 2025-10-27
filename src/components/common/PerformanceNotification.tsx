import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { useServiceWorker } from '@/hooks/use-service-worker';

export const PerformanceNotification: React.FC = () => {
    const { t } = useTranslation();
    const { updateAvailable, updateServiceWorker } = useServiceWorker();
    const [isOnline, setIsOnline] = useState(true);
    const [slowConnection, setSlowConnection] = useState(false);

    useEffect(() => {
        // Monitor online/offline status
        const handleOnline = () => setIsOnline(true);
        const handleOffline = () => setIsOnline(false);

        window.addEventListener('online', handleOnline);
        window.addEventListener('offline', handleOffline);

        // Monitor connection speed
        if ('connection' in navigator) {
            const connection = (navigator as any).connection;
            const handleConnectionChange = () => {
                const slow = connection.effectiveType === 'slow-2g' ||
                    connection.effectiveType === '2g' ||
                    connection.downlink < 1;
                setSlowConnection(slow);
            };

            connection.addEventListener('change', handleConnectionChange);
            handleConnectionChange();

            return () => {
                window.removeEventListener('online', handleOnline);
                window.removeEventListener('offline', handleOffline);
                connection.removeEventListener('change', handleConnectionChange);
            };
        }

        return () => {
            window.removeEventListener('online', handleOnline);
            window.removeEventListener('offline', handleOffline);
        };
    }, []);

    if (!updateAvailable && isOnline && !slowConnection) {
        return null;
    }

    return (
        <div className="fixed top-4 right-4 z-50 max-w-sm space-y-2">
            {!isOnline && (
                <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-800 shadow-lg">
                    <div className="flex items-center gap-2">
                        <div className="h-2 w-2 rounded-full bg-red-500"></div>
                        <span className="font-medium">
                            {t('performance.offline.title', 'You are offline')}
                        </span>
                    </div>
                    <p className="mt-1 text-sm">
                        {t('performance.offline.message', 'Some features may not be available')}
                    </p>
                </div>
            )}

            {slowConnection && isOnline && (
                <div className="rounded-lg border border-yellow-200 bg-yellow-50 p-4 text-yellow-800 shadow-lg">
                    <div className="flex items-center gap-2">
                        <div className="h-2 w-2 rounded-full bg-yellow-500"></div>
                        <span className="font-medium">
                            {t('performance.slowConnection.title', 'Slow connection')}
                        </span>
                    </div>
                    <p className="mt-1 text-sm">
                        {t('performance.slowConnection.message', 'Loading may take longer than usual')}
                    </p>
                </div>
            )}

            {updateAvailable && (
                <div className="rounded-lg border border-blue-200 bg-blue-50 p-4 text-blue-800 shadow-lg">
                    <div className="flex items-center gap-2">
                        <div className="h-2 w-2 rounded-full bg-blue-500"></div>
                        <span className="font-medium">
                            {t('performance.update.title', 'Update available')}
                        </span>
                    </div>
                    <p className="mt-1 text-sm">
                        {t('performance.update.message', 'A new version is ready to install')}
                    </p>
                    <div className="mt-3 flex gap-2">
                        <Button
                            onClick={updateServiceWorker}
                            size="sm"
                            className="bg-blue-600 hover:bg-blue-700"
                        >
                            {t('performance.update.install', 'Install update')}
                        </Button>
                        <Button
                            onClick={() => window.location.reload()}
                            size="sm"
                            variant="outline"
                        >
                            {t('performance.update.refresh', 'Refresh page')}
                        </Button>
                    </div>
                </div>
            )}
        </div>
    );
};
