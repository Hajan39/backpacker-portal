/**
 * Settings Service
 *
 * Handles user settings and preferences using Supabase.
 * Manages notification settings and preferences.
 */

import { supabase } from "@/settings/supabase";

export type UserNotifications = {
  email: boolean;
};

export type UserPreferences = {
  theme?: "light" | "dark" | "system";
  language?: string;
  timezone?: string;
};

export type UserSettings = {
  id: string;
  user_id: string | null;
  notifications: UserNotifications | null;
  preferences: UserPreferences | null;
  created_at: string | null;
  updated_at: string | null;
};

export class SettingsService {
  /**
   * Get user settings
   * Returns user's settings or creates default settings if none exist
   */
  async getUserSettings(): Promise<UserSettings | null> {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        return null;
      }

      const { data, error } = await supabase
        .from("user_settings")
        .select(
          "id, user_id, notifications, preferences, created_at, updated_at"
        )
        .eq("user_id", user.id)
        .single();

      if (error) {
        if (error.code === "PGRST116") {
          // No settings found, return default settings
          return this.getDefaultSettings(user.id);
        }
        console.error("Get user settings error:", error);
        throw new Error("Failed to load user settings.");
      }

      return data as UserSettings;
    } catch (error) {
      console.error("Settings service error:", error);
      throw error instanceof Error
        ? error
        : new Error("Failed to load user settings.");
    }
  }

  /**
   * Save user settings
   * Creates or updates user settings in the database
   */
  async saveUserSettings(
    settings: Partial<
      Omit<UserSettings, "id" | "user_id" | "created_at" | "updated_at">
    >
  ): Promise<void> {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        throw new Error("User must be authenticated to save settings.");
      }

      const settingsData = {
        user_id: user.id,
        notifications: settings.notifications,
        preferences: settings.preferences,
        updated_at: new Date().toISOString(),
      };

      // Use upsert to handle both insert and update
      const { error } = await supabase
        .from("user_settings")
        .upsert(settingsData, { onConflict: "user_id" });

      if (error) {
        console.error("Save user settings error:", error);
        throw new Error("Failed to save user settings.");
      }
    } catch (error) {
      console.error("Settings service error:", error);
      throw error instanceof Error
        ? error
        : new Error("Failed to save user settings.");
    }
  }

  /**
   * Get default settings for new users
   */
  private getDefaultSettings(userId: string): UserSettings {
    return {
      id: "",
      user_id: userId,
      notifications: {
        email: true,
      },
      preferences: {
        theme: "system",
        language: "en",
      },
      created_at: null,
      updated_at: null,
    };
  }
}

// Export singleton instance
export const settingsService = new SettingsService();
