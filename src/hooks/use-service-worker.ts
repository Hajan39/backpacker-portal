import { useEffect, useState } from 'react';

export const useServiceWorker = () => {
    const [isRegistered, setIsRegistered] = useState(false);
    const [updateAvailable, setUpdateAvailable] = useState(false);
    const [registration, setRegistration] = useState<ServiceWorkerRegistration | null>(null);

    useEffect(() => {
        if ('serviceWorker' in navigator) {
            // Register service worker
            navigator.serviceWorker
                .register('/sw.js')
                .then(registration => {
                    setRegistration(registration);
                    setIsRegistered(true);

                    // Check for updates
                    registration.addEventListener('updatefound', () => {
                        const newWorker = registration.installing;
                        if (newWorker) {
                            newWorker.addEventListener('statechange', () => {
                                if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                                    setUpdateAvailable(true);
                                }
                            });
                        }
                    });

                    // Listen for updates
                    registration.addEventListener('updatefound', () => {
                        const newWorker = registration.installing;
                        if (newWorker) {
                            newWorker.addEventListener('statechange', () => {
                                if (newWorker.state === 'installed') {
                                    if (navigator.serviceWorker.controller) {
                                        // New update available
                                        setUpdateAvailable(true);
                                    } else {
                                        // First time installation
                                    }
                                }
                            });
                        }
                    });
                })
                .catch(error => {
                    console.error('[SW] Service worker registration failed:', error);
                });

            // Listen for controller change (when SW takes control)
            navigator.serviceWorker.addEventListener('controllerchange', () => {
                window.location.reload();
            });
        }
    }, []);

    const updateServiceWorker = () => {
        if (registration && registration.waiting) {
            registration.waiting.postMessage({ type: 'SKIP_WAITING' });
            setUpdateAvailable(false);
        }
    };

    return {
        isRegistered,
        updateAvailable,
        updateServiceWorker,
    };
};
