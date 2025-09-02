import { createRouter, RouterProvider } from '@tanstack/react-router';
import { StrictMode } from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import './settings/i18n.ts';
import { initSentry } from '@/settings/sentry';
import './utils/preloader';
import { routeTree } from './routeTree.gen';

// Initialize Sentry pro error tracking
initSentry();

// Create a new router instance
const router = createRouter({ routeTree });

// Register the router instance for type safety
declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}
// Router instance created

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Root element not found');
}

const root = ReactDOM.createRoot(rootElement);
root.render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>
);

// Dispatch a custom event when the app is considered hydrated/ready
if (typeof window !== 'undefined') {
  // Wait for next tick to ensure initial paint
  queueMicrotask(() => {
    // Mark app as hydrated for prerender waiters
    (window as unknown as { __appHydrated?: boolean }).__appHydrated = true;
    window.dispatchEvent(new Event('app-hydrated'));
  });
}
