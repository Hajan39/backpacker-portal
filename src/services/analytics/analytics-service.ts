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

/**
 * gtag.js only runs commands pushed as an `arguments` object. A plain array,
 * which rest parameters would give, is silently ignored.
 */
function gtag(..._command: unknown[]): void {
  const target = window as unknown as WindowWithDataLayer;
  target.dataLayer = target.dataLayer || [];
  // biome-ignore lint/complexity/noArguments: required by gtag.js, see above
  target.dataLayer.push(arguments);
}

const consentState = (analytics: boolean) => ({
  analytics_storage: analytics ? "granted" : "denied",
  ad_storage: "denied", // Always deny ad storage for GDPR
  ad_user_data: "denied",
  ad_personalization: "denied",
});

/** Whose profile it was is nobody's business: /community/<id>, /users/<id>. */
const PROFILE_RE = /\/(community|users)\/[^/]+/;
const withoutMember = (path: string) => path.replace(PROFILE_RE, "/$1/member");

/**
 * The address without what the reader typed or a link carried: searches, answers
 * in the tools, tokens. Only the marks of our campaigns stay.
 */
function publicAddress(): string {
  const { origin, pathname, search } = window.location;
  const campaign = [...new URLSearchParams(search)].filter(([name]) =>
    name.startsWith("utm_")
  );
  const query = new URLSearchParams(campaign).toString();
  return origin + withoutMember(pathname) + (query && `?${query}`);
}

/** Google's cookies go when the visitor takes the consent back. */
function forgetVisitor(): void {
  const { hostname } = window.location;
  for (const cookie of document.cookie.split("; ")) {
    const [name] = cookie.split("=");
    if (name.startsWith("_ga")) {
      for (const domain of ["", `; domain=.${hostname.replace("www.", "")}`]) {
        // biome-ignore lint/suspicious/noDocumentCookie: the Cookie Store API is missing in Safari and Firefox
        document.cookie = `${name}=; path=/; max-age=0${domain}`;
      }
    }
  }
}

class AnalyticsService {
  private initialized = false;
  private config: GAConfig | null = null;
  private consentGiven = false;
  private started = false;
  /** The page being viewed when nobody had answered the cookie banner yet. */
  private pendingView: GAEventParams | null = null;

  /**
   * Remember the measurement ID. Nothing is loaded from or sent to Google
   * until the visitor agrees to analytics.
   */
  initialize(measurementId: string, debug = false): void {
    if (this.initialized || !measurementId) {
      return;
    }
    this.config = { measurement_id: measurementId, debug };
    this.initialized = true;
  }

  /** Load Google Analytics; runs once, after consent. */
  private start(config: GAConfig): void {
    this.started = true;
    gtag("consent", "default", consentState(true));
    gtag("js", new Date());
    gtag("config", config.measurement_id, {
      ...(config.debug ? { debug_mode: true } : {}),
      send_page_view: false, // We'll handle page views manually
      allow_google_signals: false, // GDPR compliance
      allow_ad_personalization_signals: false, // GDPR compliance
    });
    this.loadGAScript();
  }

  /**
   * Update consent status
   */
  updateConsent(hasConsent: boolean): void {
    this.consentGiven = hasConsent;
    if (!hasConsent) {
      forgetVisitor();
    }
    if (!(this.initialized && this.config)) {
      return;
    }
    // Google's own switch: its script then sends nothing, not even a ping.
    Object.assign(window, {
      [`ga-disable-${this.config.measurement_id}`]: !hasConsent,
    });
    if (this.started) {
      gtag("consent", "update", consentState(hasConsent));
    } else if (hasConsent) {
      this.start(this.config);
    }
    // Without this the landing page, and where the visitor came from, is lost.
    if (hasConsent && this.pendingView) {
      this.sendView(this.pendingView);
      this.pendingView = null;
    }
  }

  /**
   * Track page view
   */
  trackPageView(path: string): void {
    const page = withoutMember(path);
    const view = {
      page_path: page,
      // Titles can hold the name of a member.
      page_title: page,
      page_location: publicAddress(),
    };
    if (!this.shouldTrack()) {
      this.pendingView = view;
      return;
    }
    this.sendView(view);
  }

  private sendView(view: GAEventParams): void {
    // Without this every later event would carry the real address and title.
    gtag("set", {
      page_location: view.page_location,
      page_title: view.page_title,
    });
    gtag("event", "page_view", view);
  }

  /**
   * Track custom event
   */
  trackEvent(eventName: string, parameters: GAEventParams = {}): void {
    if (!this.shouldTrack()) {
      return;
    }

    gtag("event", eventName, {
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

    gtag("event", "timing_complete", {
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
