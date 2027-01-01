/**
 * The answer about cookies. A yes counts only in the browser where it was given:
 * somebody else may use the next one, and nobody was asked there. A no is also
 * kept with the account, so that a member is not asked in every browser.
 */

import { supabase } from "@/settings/supabase";
import type { Tables, TablesInsert } from "@/types/database.types";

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

type LocalConsent = { consents: CookieConsents; timestamp: string };

function getLocalConsent(): LocalConsent | null {
  try {
    const stored = localStorage.getItem(LOCALSTORAGE_KEY);
    if (!stored) {
      return null;
    }
    const data = JSON.parse(stored) as Partial<LocalConsent>;
    return data.consents && data.timestamp && !isOld(data.timestamp)
      ? { consents: data.consents, timestamp: data.timestamp }
      : null;
  } catch {
    return null;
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

/** When the member refused statistics, here or in another browser. */
async function accountRefusal(): Promise<string | null> {
  const userId = await getSessionUserId();
  const settings = userId && (await gdprService.getPrivacySettings(userId));
  if (!settings || settings.allow_analytics) {
    return null;
  }
  const date = settings.last_updated ?? settings.updated_at;
  return isOld(date) ? null : date;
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
  async saveConsent(consents: CookieConsents): Promise<void> {
    saveLocalConsent(consents);
    try {
      const userId = await getSessionUserId();
      if (userId) {
        await gdprService.savePrivacySettings(
          mapConsentsToSettings(userId, consents)
        );
      }
    } catch (error) {
      // The answer holds in this browser all the same.
      console.error("Failed to save consent:", error);
    }
  },

  /** Null: nobody has answered here yet. The newer answer wins. */
  async getConsent(): Promise<CookieConsents | null> {
    const before = getLocalConsent();
    if (before && !before.consents.analytics) {
      return before.consents;
    }
    try {
      const refused = await accountRefusal();
      // Read again: the visitor may have answered in the meantime.
      const local = getLocalConsent();
      if (
        refused &&
        !(local && Date.parse(local.timestamp) > Date.parse(refused))
      ) {
        return { essential: true, analytics: false };
      }
    } catch (error) {
      console.error("Failed to get consent:", error);
    }
    return getLocalConsent()?.consents ?? null;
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

  /** After signing out: the next person at this browser is asked. A no stays. */
  forgetPermission(): void {
    if (getLocalConsent()?.consents.analytics) {
      localStorage.removeItem(LOCALSTORAGE_KEY);
    }
  },
};
