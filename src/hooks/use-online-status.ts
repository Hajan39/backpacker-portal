import { useState, useEffect } from 'react';

export const useOnlineStatus = () => {
    const [isOnline, setIsOnline] = useState(navigator.onLine);
    const [connectionQuality, setConnectionQuality] = useState<'fast' | 'slow' | 'offline'>('fast');

    useEffect(() => {
        const handleOnline = () => {
            setIsOnline(true);
            updateConnectionQuality();
        };

        const handleOffline = () => {
            setIsOnline(false);
            setConnectionQuality('offline');
        };

        window.addEventListener('online', handleOnline);
        window.addEventListener('offline', handleOffline);

        // Check connection quality
        const updateConnectionQuality = () => {
            if (!navigator.onLine) {
                setConnectionQuality('offline');
                return;
            }

            // Check using Network Information API if available
            if ('connection' in navigator) {
                const connection = (navigator as any).connection;
                if (connection) {
                    const effectiveType = connection.effectiveType;
                    const downlink = connection.downlink;

                    if (effectiveType === 'slow-2g' || effectiveType === '2g' || downlink < 1) {
                        setConnectionQuality('slow');
                    } else {
                        setConnectionQuality('fast');
                    }

                    // Listen for connection changes
                    const handleConnectionChange = () => {
                        updateConnectionQuality();
                    };

                    connection.addEventListener('change', handleConnectionChange);

                    return () => {
                        connection.removeEventListener('change', handleConnectionChange);
                    };
                }
            }

            // Fallback: assume fast connection
            setConnectionQuality('fast');
        };

        updateConnectionQuality();

        return () => {
            window.removeEventListener('online', handleOnline);
            window.removeEventListener('offline', handleOffline);
        };
    }, []);

    return {
        isOnline,
        connectionQuality,
        isSlowConnection: connectionQuality === 'slow',
        isOffline: connectionQuality === 'offline',
    };
};

// Hook for handling offline/online state changes
export const useNetworkStatus = (callbacks?: {
    onOnline?: () => void;
    onOffline?: () => void;
    onConnectionQualityChange?: (quality: 'fast' | 'slow' | 'offline') => void;
}) => {
    const { isOnline, connectionQuality } = useOnlineStatus();

    useEffect(() => {
        if (isOnline && callbacks?.onOnline) {
            callbacks.onOnline();
        } else if (!isOnline && callbacks?.onOffline) {
            callbacks.onOffline();
        }
    }, [isOnline, callbacks]);

    useEffect(() => {
        if (callbacks?.onConnectionQualityChange) {
            callbacks.onConnectionQualityChange(connectionQuality);
        }
    }, [connectionQuality, callbacks]);

    return { isOnline, connectionQuality };
};
