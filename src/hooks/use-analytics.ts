/**
 * Analytics Hook
 *
 * Provides GDPR-compliant analytics tracking with consent management.
 * Integrates with privacy settings to ensure user consent before tracking.
 */

import { useAuth } from "@contexts/auth/auth-context";
import {
  analyticsService,
  type GAEventParams,
} from "@services/analytics/analytics-service";
import { gdprService } from "@services/gdpr/gdpr-service";
import { useCallback, useEffect, useState } from "react";

type UseAnalyticsReturn = {
  // Consent management
  consentGiven: boolean;
  updateConsent: (hasConsent: boolean) => Promise<void>;

  // Tracking methods
  trackPageView: (path?: string, title?: string) => void;
  trackEvent: (eventName: string, parameters?: GAEventParams) => void;
  trackTiming: (name: string, value: number, category?: string) => void;

  // Business-specific tracking
  trackJobEvent: (
    action: string,
    jobId: string,
    params?: GAEventParams
  ) => void;
  trackVehicleEvent: (
    action: string,
    vehicleId: string,
    params?: GAEventParams
  ) => void;
  trackAuthEvent: (
    action: "login" | "register" | "logout",
    method?: string
  ) => void;
  trackSearch: (query: string, category: string, resultsCount?: number) => void;
  trackError: (error: string, fatal?: boolean) => void;
  trackFileUpload: (
    fileType: string,
    success: boolean,
    fileSize?: number
  ) => void;
  trackMessageEvent: (action: "sent" | "received" | "read") => void;
  trackFeedbackEvent: (type: string, rating?: number) => void;
};

export const useAnalytics = (): UseAnalyticsReturn => {
  const { currentUser } = useAuth();
  const [consentGiven, setConsentGiven] = useState(false);

  // Initialize analytics on mount
  useEffect(() => {
    const gaTrackingId = import.meta.env.VITE_GA_TRACKING_ID;

    if (gaTrackingId && import.meta.env.PROD) {
      analyticsService.initialize(gaTrackingId, import.meta.env.DEV);
    }
  }, []);

  // Load user consent settings
  useEffect(() => {
    const loadConsentSettings = async () => {
      if (!currentUser) {
        // For anonymous users, check localStorage consent
        const localConsent = localStorage.getItem("cookie_consents");
        if (localConsent) {
          try {
            const parsed = JSON.parse(localConsent);
            const hasAnalyticsConsent = parsed.consents?.analytics === true;
            setConsentGiven(hasAnalyticsConsent);
            analyticsService.updateConsent(hasAnalyticsConsent);
          } catch (error) {
            console.warn("Failed to parse local consent:", error);
          }
        }
        return;
      }

      try {
        const settings = await gdprService.getPrivacySettings(currentUser.id);
        if (settings) {
          const hasConsent = settings.allowAnalytics;
          setConsentGiven(hasConsent);
          analyticsService.updateConsent(hasConsent);
        }
      } catch (error) {
        console.warn("Failed to load privacy settings:", error);
      }
    };

    loadConsentSettings();
  }, [currentUser]);

  const updateConsent = useCallback(
    async (hasConsent: boolean) => {
      setConsentGiven(hasConsent);
      analyticsService.updateConsent(hasConsent);

      // Persist to privacy settings if user is logged in
      if (currentUser && hasConsent) {
        try {
          await gdprService.savePrivacySettings({
            userId: currentUser.id,
            allowAnalytics: true,
            allowMarketing: false, // Keep marketing separate
            allowThirdParty: false,
            allowDataProcessing: false,
            allowCommunications: false,
            allowCookies: false,
          });
        } catch (error) {
          console.warn("Failed to save analytics consent:", error);
        }
      }
    },
    [currentUser]
  );

  const trackPageView = useCallback((path?: string, title?: string) => {
    analyticsService.trackPageView(path || window.location.pathname, title);
  }, []);

  const trackEvent = useCallback(
    (eventName: string, parameters?: GAEventParams) => {
      analyticsService.trackEvent(eventName, parameters);
    },
    []
  );

  const trackTiming = useCallback(
    (name: string, value: number, category?: string) => {
      analyticsService.trackTiming(name, value, category);
    },
    []
  );

  const trackJobEvent = useCallback(
    (action: string, jobId: string, params?: GAEventParams) => {
      analyticsService.trackJobEvent(action, jobId, params);
    },
    []
  );

  const trackVehicleEvent = useCallback(
    (action: string, vehicleId: string, params?: GAEventParams) => {
      analyticsService.trackVehicleEvent(action, vehicleId, params);
    },
    []
  );

  const trackAuthEvent = useCallback(
    (action: "login" | "register" | "logout", method?: string) => {
      analyticsService.trackAuthEvent(action, method);
    },
    []
  );

  const trackSearch = useCallback(
    (query: string, category: string, resultsCount?: number) => {
      analyticsService.trackSearch(query, category, resultsCount);
    },
    []
  );

  const trackError = useCallback((error: string, fatal?: boolean) => {
    analyticsService.trackError(error, fatal);
  }, []);

  const trackFileUpload = useCallback(
    (fileType: string, success: boolean, fileSize?: number) => {
      analyticsService.trackFileUpload(fileType, success, fileSize);
    },
    []
  );

  const trackMessageEvent = useCallback(
    (action: "sent" | "received" | "read") => {
      analyticsService.trackMessageEvent(action);
    },
    []
  );

  const trackFeedbackEvent = useCallback((type: string, rating?: number) => {
    analyticsService.trackFeedbackEvent(type, rating);
  }, []);

  return {
    consentGiven,
    updateConsent,
    trackPageView,
    trackEvent,
    trackTiming,
    trackJobEvent,
    trackVehicleEvent,
    trackAuthEvent,
    trackSearch,
    trackError,
    trackFileUpload,
    trackMessageEvent,
    trackFeedbackEvent,
  };
};
