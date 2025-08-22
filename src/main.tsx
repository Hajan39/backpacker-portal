import { createRouter, RouterProvider } from '@tanstack/react-router';
import React from 'react';
import ReactDOM from 'react-dom/client';
import { HelmetProvider } from 'react-helmet-async';
import { routeTree } from './routeTree.gen';
import './settings/i18n.ts';
import { initSentry } from '@/settings/sentry';
import './utils/preloader';

// Initialize Sentry pro error tracking
initSentry();

// Create a new router instance
const router = createRouter({ routeTree });

// Router instance created

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Root element not found');
}

ReactDOM.createRoot(rootElement).render(
  <React.StrictMode>
    <HelmetProvider>
      <RouterProvider router={router} />
    </HelmetProvider>
  </React.StrictMode>
);
