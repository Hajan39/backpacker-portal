/**
 * GDPR Service
 *
 * Handles GDPR-compliant cookie consent and privacy settings.
 * Stores consent in database for authenticated users, localStorage for guests.
 */

import { supabase } from "@/settings/supabase";
import type { Tables, TablesInsert } from "@/types/database.types";

export type ConsentType =
  | "essential"
  | "functional"
  | "analytics"
  | "marketing"
  | "third_party";

export type CookieConsents = {
  essential: boolean;
  functional: boolean;
  analytics: boolean;
  marketing: boolean;
};

const LOCALSTORAGE_KEY = "cookie_consents";

export class GDPRService {
  /**
   * Save cookie consents
   * If user is authenticated: save to database
   * If user is guest: save to localStorage
   */
  async saveConsent(consents: CookieConsents): Promise<void> {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        // Authenticated user - save to database
        await this.savePrivacySettings({
          user_id: user.id,
          allow_analytics: consents.analytics,
          allow_marketing: consents.marketing,
          allow_third_party: false, // Not exposed in simple cookie banner
          allow_data_processing: consents.functional,
          allow_communications: consents.marketing,
          allow_cookies: consents.essential,
        });
      } else {
        // Guest user - save to localStorage
        localStorage.setItem(
          LOCALSTORAGE_KEY,
          JSON.stringify({
            consents,
            timestamp: new Date().toISOString(),
          })
        );
      }
    } catch (error) {
      console.error("Failed to save consent:", error);
      // Fallback to localStorage
      localStorage.setItem(
        LOCALSTORAGE_KEY,
        JSON.stringify({
          consents,
          timestamp: new Date().toISOString(),
        })
      );
    }
  }

  /**
   * Get cookie consents
   * Priority: database (if authenticated) > localStorage > defaults
   */
  async getConsent(): Promise<CookieConsents | null> {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        // Try to get from database
        const settings = await this.getPrivacySettings(user.id);
        if (settings) {
          return {
            essential: settings.allow_cookies,
            functional: settings.allow_data_processing,
            analytics: settings.allow_analytics,
            marketing: settings.allow_marketing,
          };
        }
      }

      // Fall back to localStorage
      const stored = localStorage.getItem(LOCALSTORAGE_KEY);
      if (stored) {
        const data = JSON.parse(stored);
        return data.consents;
      }

      return null; // No consent given yet
    } catch (error) {
      console.error("Failed to get consent:", error);
      return null;
    }
  }

  /**
   * Migrate localStorage consents to database when user logs in
   */
  async migrateLocalStorageToDatabase(userId: string): Promise<void> {
    try {
      const stored = localStorage.getItem(LOCALSTORAGE_KEY);
      if (!stored) {
        return;
      }

      const data = JSON.parse(stored);
      const consents: CookieConsents = data.consents;

      await this.savePrivacySettings({
        user_id: userId,
        allow_analytics: consents.analytics,
        allow_marketing: consents.marketing,
        allow_third_party: false,
        allow_data_processing: consents.functional,
        allow_communications: consents.marketing,
        allow_cookies: consents.essential,
        last_updated: null,
      });

      // Keep localStorage as backup
      console.log("Migrated cookie consents to database for user:", userId);
    } catch (error) {
      console.error("Failed to migrate consents:", error);
    }
  }

  /**
   * Save privacy settings to database
   */
  async savePrivacySettings(
    settings: Omit<
      TablesInsert<"privacy_settings">,
      "created_at" | "updated_at"
    >
  ): Promise<void> {
    try {
      const settingsData = {
        ...settings,
        last_updated: new Date().toISOString(),
      };

      const { error } = await supabase
        .from("privacy_settings")
        .upsert(settingsData, { onConflict: "user_id" });

      if (error) {
        throw new Error(`Failed to save privacy settings: ${error.message}`);
      }
    } catch (error) {
      console.error("Error saving privacy settings:", error);
      throw error;
    }
  }

  /**
   * Get user privacy settings from database
   */
  async getPrivacySettings(
    userId: string
  ): Promise<Tables<"privacy_settings"> | null> {
    try {
      const { data, error } = await supabase
        .from("privacy_settings")
        .select("*")
        .eq("user_id", userId)
        .single();

      if (error && error.code !== "PGRST116") {
        throw new Error(`Failed to get privacy settings: ${error.message}`);
      }

      if (!data) {
        return null;
      }

      return data;
    } catch (error) {
      console.error("Error getting privacy settings:", error);
      return null;
    }
  }

  /**
   * Check if user has given consent for specific type
   */
  async hasConsent(consentType: keyof CookieConsents): Promise<boolean> {
    const consents = await this.getConsent();
    if (!consents) {
      return false;
    }
    return consents[consentType];
  }

  /**
   * Clear all consents (for logout or reset)
   */
  clearLocalConsent(): void {
    localStorage.removeItem(LOCALSTORAGE_KEY);
  }
}

// Export singleton instance
export const gdprService = new GDPRService();
