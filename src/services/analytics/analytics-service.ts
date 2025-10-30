/**
 * Google Analytics 4 Service
 *
 * Provides GDPR-compliant Google Analytics tracking with consent management.
 * Only tracks when user has given explicit consent for analytics.
 *
 * ## Setup
 * 1. Create GA4 property at https://analytics.google.com
 * 2. Add GA_TRACKING_ID to environment variables
 * 3. Ensure user consent via privacy settings
 *
 * ## Features
 * - GDPR-compliant tracking (consent required)
 * - Page view tracking
 * - Custom event tracking
 * - User engagement metrics
 * - E-commerce tracking (future)
 *
 * ## Usage
 * ```typescript
 * import { analyticsService } from '@/services/analytics/analytics-service';
 *
 * // Track page view
 * analyticsService.trackPageView('/dashboard');
 *
 * // Track custom event
 * analyticsService.trackEvent('job_applied', {
 *   job_id: '123',
 *   category: 'jobs'
 * });
 *
 * // Track user engagement
 * analyticsService.trackTiming('page_load', 1200);
 * ```
 */

import type { ConsentType } from '@/types/gdpr';

// Google Analytics 4 types
type GAEventParams = {
  [key: string]: string | number | boolean;
};

type GATimingParams = {
  name: string;
  value: number;
  category?: string;
};

type GAConfig = {
  measurement_id: string;
  debug?: boolean;
};

class AnalyticsService {
  private initialized = false;
  private config: GAConfig | null = null;
  private consentGiven = false;
  private gtag: (...args: any[]) => void;

  constructor() {
    // Initialize gtag function
    this.gtag = function () {
      // eslint-disable-next-line prefer-rest-params
      (window as any).dataLayer.push(arguments);
    };

    // Initialize dataLayer if it doesn't exist
    if (!(window as any).dataLayer) {
      (window as any).dataLayer = [];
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
    this.gtag('js', new Date());
    this.gtag('config', measurementId, {
      debug_mode: debug,
      send_page_view: false, // We'll handle page views manually
      allow_google_signals: false, // GDPR compliance
      allow_ad_personalization_signals: false, // GDPR compliance
    });

    this.initialized = true;
    console.log('Google Analytics initialized:', measurementId);
  }

  /**
   * Update consent status
   */
  updateConsent(hasConsent: boolean): void {
    this.consentGiven = hasConsent;

    if (this.initialized && this.config) {
      // Update GA consent settings
      this.gtag('consent', 'update', {
        analytics_storage: hasConsent ? 'granted' : 'denied',
        ad_storage: 'denied', // Always deny ad storage for GDPR
        ad_user_data: 'denied',
        ad_personalization: 'denied',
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

    this.gtag('event', 'page_view', {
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

    this.gtag('event', eventName, {
      ...parameters,
      timestamp: Date.now(),
    });
  }

  /**
   * Track user engagement timing
   */
  trackTiming(name: string, value: number, category = 'engagement'): void {
    if (!this.shouldTrack()) {
      return;
    }

    this.gtag('event', 'timing_complete', {
      name,
      value,
      event_category: category,
    });
  }

  /**
   * Track job-related events
   */
  trackJobEvent(action: string, jobId: string, additionalParams: GAEventParams = {}): void {
    this.trackEvent(`job_${action}`, {
      job_id: jobId,
      content_type: 'job',
      ...additionalParams,
    });
  }

  /**
   * Track vehicle-related events
   */
  trackVehicleEvent(action: string, vehicleId: string, additionalParams: GAEventParams = {}): void {
    this.trackEvent(`vehicle_${action}`, {
      vehicle_id: vehicleId,
      content_type: 'vehicle',
      ...additionalParams,
    });
  }

  /**
   * Track user authentication events
   */
  trackAuthEvent(action: 'login' | 'register' | 'logout', method?: string): void {
    this.trackEvent('auth_interaction', {
      action,
      method: method || 'unknown',
    });
  }

  /**
   * Track search events
   */
  trackSearch(query: string, category: string, resultsCount?: number): void {
    this.trackEvent('search', {
      search_term: query,
      search_category: category,
      results_count: resultsCount || 0,
    });
  }

  /**
   * Track error events
   */
  trackError(error: string, fatal = false): void {
    this.trackEvent('exception', {
      description: error,
      fatal,
    });
  }

  /**
   * Track file upload events
   */
  trackFileUpload(fileType: string, success: boolean, fileSize?: number): void {
    this.trackEvent('file_upload', {
      file_type: fileType,
      success,
      file_size: fileSize || 0,
    });
  }

  /**
   * Track message events
   */
  trackMessageEvent(action: 'sent' | 'received' | 'read'): void {
    this.trackEvent('message_interaction', {
      action,
    });
  }

  /**
   * Track feedback events
   */
  trackFeedbackEvent(type: string, rating?: number): void {
    this.trackEvent('feedback_submitted', {
      feedback_type: type,
      rating: rating || 0,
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

    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${this.config!.measurement_id}`;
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
export type { GAEventParams, GATimingParams, GAConfig };
