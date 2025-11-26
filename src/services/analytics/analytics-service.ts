/**
 * Google Analytics 4 Service
 *
 * Provides GDPR-compliant Google Analytics tracking with consent management.
 * Only tracks when user has given explicit consent for analytics.
 */

// Google Analytics 4 types
export type GAEventParams = {
  [key: string]: string | number | boolean;
};

type GAConfig = {
  measurement_id: string;
  debug?: boolean;
};

// Extend Window interface for dataLayer
interface WindowWithDataLayer extends Window {
  dataLayer: unknown[];
}

class AnalyticsService {
  private initialized = false;
  private config: GAConfig | null = null;
  private consentGiven = false;
  private readonly gtag: (...args: unknown[]) => void;

  constructor() {
    // Initialize gtag function
    this.gtag = (...args: unknown[]): void => {
      const windowWithDL = window as unknown as WindowWithDataLayer;
      windowWithDL.dataLayer = windowWithDL.dataLayer || [];
      windowWithDL.dataLayer.push(args);
    };

    // Initialize dataLayer if it doesn't exist
    const windowWithDL = window as unknown as WindowWithDataLayer;
    if (!windowWithDL.dataLayer) {
      windowWithDL.dataLayer = [];
    }
  }

  /**
   * Initialize Google Analytics with measurement ID
   */
  initialize(measurementId: string, debug = false): void {
    if (this.initialized || !measurementId) {
      return;
    }

    this.config = { measurement_id: measurementId, debug };

    // Load Google Analytics script
    this.loadGAScript();

    // Configure GA4
    this.gtag("js", new Date());
    this.gtag("config", measurementId, {
      debug_mode: debug,
      send_page_view: false, // We'll handle page views manually
      allow_google_signals: false, // GDPR compliance
      allow_ad_personalization_signals: false, // GDPR compliance
    });

    this.initialized = true;
    console.log("Google Analytics initialized:", measurementId);
  }

  /**
   * Update consent status
   */
  updateConsent(hasConsent: boolean): void {
    this.consentGiven = hasConsent;

    if (this.initialized && this.config) {
      // Update GA consent settings
      this.gtag("consent", "update", {
        analytics_storage: hasConsent ? "granted" : "denied",
        ad_storage: "denied", // Always deny ad storage for GDPR
        ad_user_data: "denied",
        ad_personalization: "denied",
      });
    }
  }

  /**
   * Track page view
   */
  trackPageView(path: string, title?: string): void {
    if (!this.shouldTrack()) {
      return;
    }

    this.gtag("event", "page_view", {
      page_path: path,
      page_title: title || document.title,
      page_location: window.location.href,
    });
  }

  /**
   * Track custom event
   */
  trackEvent(eventName: string, parameters: GAEventParams = {}): void {
    if (!this.shouldTrack()) {
      return;
    }

    this.gtag("event", eventName, {
      ...parameters,
      timestamp: Date.now(),
    });
  }

  /**
   * Track user engagement timing
   */
  trackTiming(name: string, value: number, category = "engagement"): void {
    if (!this.shouldTrack()) {
      return;
    }

    this.gtag("event", "timing_complete", {
      name,
      value,
      event_category: category,
    });
  }

  /**
   * Track job-related events
   */
  trackJobEvent(
    action: string,
    jobId: string,
    additionalParams: GAEventParams = {}
  ): void {
    this.trackEvent(`job_${action}`, {
      job_id: jobId,
      content_type: "job",
      ...additionalParams,
    });
  }

  /**
   * Track listing-related events
   */
  trackListingEvent(
    action: string,
    listingId: string,
    additionalParams: GAEventParams = {}
  ): void {
    this.trackEvent(`listing_${action}`, {
      listing_id: listingId,
      content_type: "listing",
      ...additionalParams,
    });
  }

  /**
   * Track user authentication events
   */
  trackAuthEvent(
    action: "login" | "register" | "logout",
    method?: string
  ): void {
    this.trackEvent("auth_interaction", {
      action,
      method: method || "unknown",
    });
  }

  /**
   * Track search events
   */
  trackSearch(query: string, category: string, resultsCount?: number): void {
    this.trackEvent("search", {
      search_term: query,
      search_category: category,
      results_count: resultsCount || 0,
    });
  }

  /**
   * Track error events
   */
  trackError(error: string, fatal = false): void {
    this.trackEvent("exception", {
      description: error,
      fatal,
    });
  }

  /**
   * Track message events
   */
  trackMessageEvent(action: "sent" | "received" | "read"): void {
    this.trackEvent("message_interaction", {
      action,
    });
  }

  /**
   * Check if tracking should be enabled
   */
  private shouldTrack(): boolean {
    return this.initialized && this.consentGiven && this.config !== null;
  }

  /**
   * Load Google Analytics script
   */
  private loadGAScript(): void {
    if (document.querySelector('script[src*="googletagmanager.com/gtag/js"]')) {
      return; // Already loaded
    }

    if (!this.config) {
      return;
    }

    const script = document.createElement("script");
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${this.config.measurement_id}`;
    document.head.appendChild(script);
  }

  /**
   * Get current consent status
   */
  getConsentStatus(): boolean {
    return this.consentGiven;
  }

  /**
   * Check if GA is initialized
   */
  isInitialized(): boolean {
    return this.initialized;
  }
}

// Export singleton instance
export const analyticsService = new AnalyticsService();

// Export types for easier use
export type { GAConfig };
