/**
 * Analytics Provider Component
 *
 * Provides analytics tracking throughout the application.
 * Handles page view tracking and integrates with router navigation.
 */

import { useAnalytics } from "@hooks/use-analytics";
import { usePerformanceMonitoring } from "@hooks/use-performance-monitoring";
import { useLocation } from "@tanstack/react-router";
import { useEffect } from "react";

const AnalyticsProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { trackPageView, consentGiven } = useAnalytics();
  const location = useLocation();

  // Initialize performance monitoring
  usePerformanceMonitoring();

  // Track page views on route changes
  useEffect(() => {
    if (consentGiven) {
      trackPageView(location.pathname, document.title);
    }
  }, [location.pathname, consentGiven, trackPageView]);

  // Track initial page load
  useEffect(() => {
    if (consentGiven) {
      // Small delay to ensure page is fully loaded
      const timer = setTimeout(() => {
        trackPageView(location.pathname, document.title);
      }, 100);

      return () => clearTimeout(timer);
    }
  }, [consentGiven, location.pathname, trackPageView]);

  return <>{children}</>;
};

export default AnalyticsProvider;
