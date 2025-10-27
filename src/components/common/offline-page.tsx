import { Button } from '@/components/ui/button';
import { WifiOff, RefreshCw } from 'lucide-react';
import { useTranslation } from 'react-i18next';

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
        <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
            <div className="max-w-md w-full bg-white rounded-lg shadow-lg p-8 text-center">
                <div className="mb-6">
                    <WifiOff className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                    <h1 className="text-2xl font-bold text-gray-900 mb-2">
                        {t('offline.title', 'You\'re offline')}
                    </h1>
                    <p className="text-gray-600">
                        {t('offline.message', 'Please check your internet connection and try again.')}
                    </p>
                </div>

                <div className="space-y-4">
                    <Button
                        onClick={handleRetry}
                        className="w-full"
                        size="mobile-lg"
                    >
                        <RefreshCw className="mr-2 h-5 w-5" />
                        {t('offline.retry', 'Try Again')}
                    </Button>

                    <div className="text-sm text-gray-500">
                        <p className="mb-2">
                            {t('offline.features', 'While offline, you can:')}
                        </p>
                        <ul className="text-left space-y-1">
                            <li>• {t('offline.viewCached', 'View previously loaded pages')}</li>
                            <li>• {t('offline.draftMessages', 'Draft messages (saved locally)')}</li>
                            <li>• {t('offline.viewProfile', 'View your profile')}</li>
                        </ul>
                    </div>
                </div>
            </div>
        </div>
    );
};
