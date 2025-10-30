// Service Worker for Backpacker Portal
// Cache version - increment to force update
const CACHE_VERSION = 'v1.0.0';
const CACHE_NAME = `backpacker-portal-${CACHE_VERSION}`;

// Critical assets to cache immediately
const CRITICAL_CACHE = [
    '/',
    '/src/index.css',
    '/src/main.tsx',
    '/favicon.ico',
    '/favicon.png',
    '/images/backpacker.webp',
    '/images/jobs.webp',
    '/images/camper.webp',
    '/manifest.json'
];

// Static assets to cache when available
const STATIC_CACHE = [
    '/src/components/ui/',
    '/src/components/common/',
    '/src/components/layout/',
    '/public/locales/'
];

// API endpoints that support offline queuing
const API_ENDPOINTS = [
    '/api/jobs',
    '/api/vehicles',
    '/api/messages',
    '/api/feedback'
];

// Install event - cache critical assets
self.addEventListener('install', (event) => {
    console.log('[SW] Install event');

    event.waitUntil(
        (async () => {
            const cache = await caches.open(CACHE_NAME);

            // Cache critical assets first
            try {
                await cache.addAll(CRITICAL_CACHE);
                console.log('[SW] Critical assets cached');
            } catch (error) {
                console.warn('[SW] Failed to cache some critical assets:', error);
                // Continue with installation even if some assets fail
            }

            // Force activation of new service worker
            self.skipWaiting();
        })()
    );
});

// Activate event - clean old caches
self.addEventListener('activate', (event) => {
    console.log('[SW] Activate event');

    event.waitUntil(
        (async () => {
            // Clean old caches
            const cacheNames = await caches.keys();
            await Promise.all(
                cacheNames
                    .filter((cacheName) => cacheName !== CACHE_NAME)
                    .map((cacheName) => {
                        console.log('[SW] Deleting old cache:', cacheName);
                        return caches.delete(cacheName);
                    })
            );

            // Take control of all clients
            await self.clients.claim();
        })()
    );
});

// Fetch event - implement caching strategies
self.addEventListener('fetch', (event) => {
    const { request } = event;
    const url = new URL(request.url);

    // Skip non-GET requests
    if (request.method !== 'GET') {
        return;
    }

    // Skip chrome-extension requests
    if (url.protocol === 'chrome-extension:') {
        return;
    }

    // Handle API requests with network-first strategy
    if (isApiRequest(url)) {
        event.respondWith(networkFirstStrategy(request));
        return;
    }

    // Handle static assets with cache-first strategy
    if (isStaticAsset(url)) {
        event.respondWith(cacheFirstStrategy(request));
        return;
    }

    // Handle HTML pages with network-first strategy
    if (isHtmlPage(request)) {
        event.respondWith(networkFirstStrategy(request));
        return;
    }

    // Default: cache-first for everything else
    event.respondWith(cacheFirstStrategy(request));
});

// Message event - handle update commands
self.addEventListener('message', (event) => {
    if (event.data && event.data.type === 'SKIP_WAITING') {
        console.log('[SW] Skipping waiting, activating new service worker');
        self.skipWaiting();
        self.clients.claim();
    }
});

// Background sync for offline operations
self.addEventListener('sync', (event) => {
    console.log('[SW] Background sync triggered:', event.tag);

    if (event.tag === 'background-sync') {
        event.waitUntil(syncOfflineData());
    }
});

// Push notifications (placeholder for future implementation)
self.addEventListener('push', (event) => {
    console.log('[SW] Push received:', event);

    if (event.data) {
        const data = event.data.json();
        const options = {
            body: data.body,
            icon: '/favicon.png',
            badge: '/favicon.png',
            vibrate: [100, 50, 100],
            data: {
                dateOfArrival: Date.now(),
                primaryKey: 1
            }
        };

        event.waitUntil(
            self.registration.showNotification(data.title, options)
        );
    }
});

// Notification click handler
self.addEventListener('notificationclick', (event) => {
    console.log('[SW] Notification click received:', event);

    event.notification.close();

    event.waitUntil(
        self.clients.openWindow(event.notification.data?.url || '/')
    );
});

// Helper functions

function isApiRequest(url) {
    return API_ENDPOINTS.some(endpoint => url.pathname.startsWith(endpoint)) ||
        url.hostname.includes('supabase.co') ||
        url.hostname.includes('firestore.googleapis.com');
}

function isStaticAsset(url) {
    const staticExtensions = ['.js', '.css', '.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg', '.ico', '.woff', '.woff2', '.ttf'];
    return staticExtensions.some(ext => url.pathname.endsWith(ext)) ||
        url.pathname.includes('/images/') ||
        url.pathname.includes('/locales/');
}

function isHtmlPage(request) {
    return request.headers.get('accept')?.includes('text/html') ||
        request.destination === 'document';
}

async function cacheFirstStrategy(request) {
    try {
        // Try cache first
        const cachedResponse = await caches.match(request);
        if (cachedResponse) {
            return cachedResponse;
        }

        // Fallback to network
        const networkResponse = await fetch(request);

        // Cache successful responses
        if (networkResponse.ok) {
            const cache = await caches.open(CACHE_NAME);
            cache.put(request, networkResponse.clone());
        }

        return networkResponse;
    } catch (error) {
        console.warn('[SW] Cache-first strategy failed:', error);

        // Return offline fallback for HTML pages
        if (isHtmlPage(request)) {
            return caches.match('/offline.html') || new Response('Offline', { status: 503 });
        }

        throw error;
    }
}

async function networkFirstStrategy(request) {
    try {
        // Try network first
        const networkResponse = await fetch(request);

        // Cache successful responses
        if (networkResponse.ok) {
            const cache = await caches.open(CACHE_NAME);
            cache.put(request, networkResponse.clone());
        }

        return networkResponse;
    } catch (error) {
        console.warn('[SW] Network-first strategy failed:', error);

        // Fallback to cache
        const cachedResponse = await caches.match(request);
        if (cachedResponse) {
            return cachedResponse;
        }

        // Return offline fallback for HTML pages
        if (isHtmlPage(request)) {
            return caches.match('/offline.html') ||
                new Response('You are offline. Please check your connection.', {
                    status: 503,
                    headers: { 'Content-Type': 'text/plain' }
                });
        }

        throw error;
    }
}

async function syncOfflineData() {
    console.log('[SW] Syncing offline data');

    try {
        // Get all cached requests that failed due to offline
        const cache = await caches.open(CACHE_NAME);
        const keys = await cache.keys();

        // Process failed API requests
        const syncPromises = keys
            .filter(request => isApiRequest(new URL(request.url)))
            .map(async (request) => {
                try {
                    const response = await fetch(request);
                    if (response.ok) {
                        // Remove from cache since it succeeded
                        await cache.delete(request);
                        console.log('[SW] Synced offline request:', request.url);
                    }
                } catch (error) {
                    console.warn('[SW] Failed to sync request:', request.url, error);
                }
            });

        await Promise.all(syncPromises);
    } catch (error) {
        console.error('[SW] Background sync failed:', error);
    }
}

// Periodic cleanup (run every hour)
setInterval(async () => {
    try {
        const cache = await caches.open(CACHE_NAME);
        const keys = await cache.keys();

        // Remove old entries (older than 24 hours)
        const oneDayAgo = Date.now() - (24 * 60 * 60 * 1000);
        const cleanupPromises = keys
            .filter(request => {
                // Check if response has date header
                return request.headers.get('date') &&
                    new Date(request.headers.get('date')!).getTime() < oneDayAgo;
            })
            .map(request => cache.delete(request));

        const deletedCount = (await Promise.all(cleanupPromises)).filter(Boolean).length;
        if (deletedCount > 0) {
            console.log(`[SW] Cleaned up ${deletedCount} old cache entries`);
        }
    } catch (error) {
        console.warn('[SW] Cache cleanup failed:', error);
    }
}, 60 * 60 * 1000); // Every hour
