/**
 * Analytics Hook
 *
 * React hook wrapper for analytics service with GDPR consent checking
 */

import { useCallback, useEffect, useState } from "react";
import {
  analyticsService,
  type GAEventParams,
} from "@/services/analytics/analytics-service";
import { gdprService } from "@/services/gdpr/gdpr-service";
import { hasAnalytics } from "@/settings/platform";

// Production GA4 property. Env vars (VITE_MEASUREMENT_ID /
// VITE_GA_MEASUREMENT_ID) take precedence so a different property can be used
// per environment; this default keeps analytics working when none is set.
// The measurement ID is not a secret — it's sent to the client in the gtag URL.
const DEFAULT_MEASUREMENT_ID = "G-Q0VRH72SLS";

export const useAnalytics = () => {
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    if (!hasAnalytics) {
      return;
    }
    // Initialize analytics with consent status
    const initializeAnalytics = async (): Promise<void> => {
      try {
        // Check if already initialized
        if (analyticsService.isInitialized()) {
          setIsReady(true);
          return;
        }

        // Env var wins per-environment; fall back to the production property.
        const measurementId =
          import.meta.env.VITE_MEASUREMENT_ID ||
          import.meta.env.VITE_GA_MEASUREMENT_ID ||
          DEFAULT_MEASUREMENT_ID;
        if (!measurementId) {
          console.warn("GA_MEASUREMENT_ID not configured");
          return;
        }

        // Initialize analytics
        analyticsService.initialize(
          measurementId,
          import.meta.env.DEV // Debug mode in development
        );

        // Check and set consent
        const hasConsent = await gdprService.hasConsent("analytics");
        analyticsService.updateConsent(hasConsent);

        setIsReady(true);
      } catch (error) {
        console.error("Failed to initialize analytics:", error);
      }
    };

    initializeAnalytics();
  }, []);

  // Update consent when it changes
  const updateConsent = useCallback(async (): Promise<void> => {
    const hasConsent = await gdprService.hasConsent("analytics");
    analyticsService.updateConsent(hasConsent);
  }, []);

  // Track page view
  const trackPageView = useCallback((path: string, title?: string): void => {
    analyticsService.trackPageView(path, title);
  }, []);

  // Track custom event
  const trackEvent = useCallback(
    (eventName: string, parameters?: GAEventParams): void => {
      analyticsService.trackEvent(eventName, parameters);
    },
    []
  );

  // Track job events
  const trackJobEvent = useCallback(
    (action: string, jobId: string, additionalParams?: GAEventParams): void => {
      analyticsService.trackJobEvent(action, jobId, additionalParams);
    },
    []
  );

  // Track listing events
  const trackListingEvent = useCallback(
    (
      action: string,
      listingId: string,
      additionalParams?: GAEventParams
    ): void => {
      analyticsService.trackListingEvent(action, listingId, additionalParams);
    },
    []
  );

  // Track auth events
  const trackAuthEvent = useCallback(
    (action: "login" | "register" | "logout", method?: string): void => {
      analyticsService.trackAuthEvent(action, method);
    },
    []
  );

  // Track search
  const trackSearch = useCallback(
    (query: string, category: string, resultsCount?: number): void => {
      analyticsService.trackSearch(query, category, resultsCount);
    },
    []
  );

  // Track error
  const trackError = useCallback((error: string, fatal?: boolean): void => {
    analyticsService.trackError(error, fatal);
  }, []);

  // Track message events
  const trackMessageEvent = useCallback(
    (action: "sent" | "received" | "read"): void => {
      analyticsService.trackMessageEvent(action);
    },
    []
  );

  // Track timing
  const trackTiming = useCallback(
    (name: string, value: number, category?: string): void => {
      analyticsService.trackTiming(name, value, category);
    },
    []
  );

  return {
    isReady,
    trackPageView,
    trackEvent,
    trackJobEvent,
    trackListingEvent,
    trackAuthEvent,
    trackSearch,
    trackError,
    trackMessageEvent,
    trackTiming,
    updateConsent,
  };
};
