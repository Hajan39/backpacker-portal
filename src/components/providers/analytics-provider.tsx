/**
 * Analytics Provider
 *
 * Wraps the application with Google Analytics tracking and consent management.
 * Automatically tracks page views on route changes.
 */

import { useLocation } from "@tanstack/react-router";
import { type ReactNode, useEffect } from "react";
import { useAnalytics } from "@/hooks/use-analytics";

type AnalyticsProviderProps = {
  children: ReactNode;
};

export const AnalyticsProvider = ({
  children,
}: AnalyticsProviderProps): ReactNode => {
  const { trackPageView, isReady } = useAnalytics();
  const location = useLocation();

  // Track page views on route changes
  useEffect(() => {
    if (!isReady) {
      return;
    }

    // Get page title from document or use pathname
    const title = document.title || location.pathname;

    // Track page view
    trackPageView(location.pathname, title);
  }, [location.pathname, isReady, trackPageView]);

  return <>{children}</>;
};
