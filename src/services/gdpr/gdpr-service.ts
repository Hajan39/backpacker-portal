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
  analytics: boolean;
};

const LOCALSTORAGE_KEY = "cookie_consents";

/** Ask again after a year, as the Czech data protection office advises. */
const CONSENT_LASTS_MS = 365 * 86_400_000;
const isOld = (date: string | null | undefined) =>
  !date || Date.now() - Date.parse(date) > CONSENT_LASTS_MS;

/** Event of the window that opens the cookie banner with the present choice. */
export const OPEN_COOKIE_SETTINGS = "open-cookie-settings";

function getLocalConsent(): CookieConsents | null {
  try {
    const stored = localStorage.getItem(LOCALSTORAGE_KEY);
    if (!stored) {
      return null;
    }
    const data = JSON.parse(stored) as {
      consents: CookieConsents;
      timestamp?: string;
    };
    return isOld(data.timestamp) ? null : (data.consents ?? null);
  } catch {
    return null;
  }
}

/** Refused in this browser after `date`. */
function refusedSince(date: string | null): boolean {
  try {
    const stored = JSON.parse(localStorage.getItem(LOCALSTORAGE_KEY) ?? "null");
    return (
      stored?.consents?.analytics === false &&
      Date.parse(stored.timestamp) > Date.parse(date ?? "1970-01-01")
    );
  } catch {
    return false;
  }
}

function saveLocalConsent(consents: CookieConsents): void {
  localStorage.setItem(
    LOCALSTORAGE_KEY,
    JSON.stringify({
      consents,
      timestamp: new Date().toISOString(),
    })
  );
}

async function getSessionUserId(): Promise<string | null> {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  return session?.user?.id ?? null;
}

function mapSettingsToConsents(
  settings: Tables<"privacy_settings">
): CookieConsents {
  return {
    essential: settings.allow_cookies,
    analytics: settings.allow_analytics,
  };
}

function mapConsentsToSettings(
  userId: string,
  consents: CookieConsents
): Omit<TablesInsert<"privacy_settings">, "created_at" | "updated_at"> {
  return {
    user_id: userId,
    allow_analytics: consents.analytics,
    allow_marketing: false,
    allow_third_party: false,
    allow_data_processing: false,
    allow_communications: false,
    allow_cookies: consents.essential,
  };
}

export const gdprService = {
  /**
   * Save cookie consents.
   * Authenticated → database, guest → localStorage.
   */
  async saveConsent(consents: CookieConsents): Promise<void> {
    try {
      const userId = await getSessionUserId();

      if (userId) {
        await gdprService.savePrivacySettings(
          mapConsentsToSettings(userId, consents)
        );
        // Keep localStorage in sync so banner doesn't flash on next load
        saveLocalConsent(consents);
      } else {
        saveLocalConsent(consents);
      }
    } catch (error) {
      console.error("Failed to save consent:", error);
      // Fallback to localStorage so the user's choice is not lost
      saveLocalConsent(consents);
    }
  },

  /**
   * Get cookie consents.
   * Priority: database (if authenticated) → localStorage → null.
   */
  async getConsent(): Promise<CookieConsents | null> {
    try {
      const userId = await getSessionUserId();

      if (userId) {
        const settings = await gdprService.getPrivacySettings(userId);
        if (settings) {
          const date = settings.last_updated ?? settings.updated_at;
          if (isOld(date)) {
            return null;
          }
          const consents = mapSettingsToConsents(settings);
          // A refusal that did not reach the database counts all the same.
          return refusedSince(date)
            ? { ...consents, analytics: false }
            : consents;
        }
      }

      // Fall back to localStorage (guests, or authenticated without DB record yet)
      return getLocalConsent();
    } catch (error) {
      console.error("Failed to get consent:", error);
      // Last resort: try localStorage synchronously
      return getLocalConsent();
    }
  },

  /**
   * Migrate localStorage consents to database when user logs in.
   * Only migrates if DB has no existing settings (preserves manual DB edits).
   * Clears localStorage after successful migration.
   */
  async migrateLocalStorageToDatabase(userId: string): Promise<void> {
    try {
      const localConsents = getLocalConsent();
      if (!localConsents) {
        return;
      }

      // Don't overwrite existing DB settings
      const existing = await gdprService.getPrivacySettings(userId);
      if (existing) {
        // DB already has settings — just clean up localStorage
        localStorage.removeItem(LOCALSTORAGE_KEY);
        return;
      }

      await gdprService.savePrivacySettings(
        mapConsentsToSettings(userId, localConsents)
      );

      // Clean up localStorage after successful migration
      localStorage.removeItem(LOCALSTORAGE_KEY);
    } catch (error) {
      console.error("Failed to migrate consents:", error);
    }
  },

  /**
   * Save privacy settings to database.
   */
  async savePrivacySettings(
    settings: Omit<
      TablesInsert<"privacy_settings">,
      "created_at" | "updated_at"
    >
  ): Promise<void> {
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
  },

  /**
   * Get user privacy settings from database.
   */
  async getPrivacySettings(
    userId: string
  ): Promise<Tables<"privacy_settings"> | null> {
    const { data, error } = await supabase
      .from("privacy_settings")
      .select("*")
      .eq("user_id", userId)
      .single();

    // PGRST116 = no rows found — not an error
    if (error && error.code !== "PGRST116") {
      throw new Error(`Failed to get privacy settings: ${error.message}`);
    }

    return data ?? null;
  },

  /**
   * Check if user has given consent for specific type.
   */
  async hasConsent(consentType: keyof CookieConsents): Promise<boolean> {
    const consents = await gdprService.getConsent();
    if (!consents) {
      return false;
    }
    return consents[consentType];
  },

  /**
   * Clear local consents (for logout or reset).
   */
  clearLocalConsent(): void {
    localStorage.removeItem(LOCALSTORAGE_KEY);
  },
};
