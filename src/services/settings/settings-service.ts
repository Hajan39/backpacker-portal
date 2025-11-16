/**
 * Settings Service
 *
 * Handles user settings and preferences using Supabase.
 * Manages notifications, privacy settings, and user preferences.
 *
 * ## Database Schema
 * ```sql
 * CREATE TABLE user_settings (
 *   id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
 *   user_id UUID REFERENCES users(id) ON DELETE CASCADE UNIQUE,
 *   notifications JSONB DEFAULT '{}',
 *   privacy JSONB DEFAULT '{}',
 *   preferences JSONB DEFAULT '{}',
 *   created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
 *   updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
 * );
 *
 * -- RLS Policy
 * ALTER TABLE user_settings ENABLE ROW LEVEL SECURITY;
 * CREATE POLICY "Users can manage their own settings" ON user_settings
 *   FOR ALL USING (auth.uid() = user_id);
 * ```
 */

import { supabase } from "@/settings/supabase";

export interface UserNotifications {
  email: boolean;
  push: boolean;
  marketing: boolean;
}

export interface UserPrivacy {
  profileVisibility: "public" | "private" | "friends";
  showEmail: boolean;
  showLocation: boolean;
}

export interface UserPreferences {
  theme?: "light" | "dark" | "system";
  language?: string;
  timezone?: string;
}

export interface UserSettings {
  id: string;
  user_id: string | null;
  notifications: UserNotifications | null;
  privacy: UserPrivacy | null;
  preferences: UserPreferences | null;
  created_at: string | null;
  updated_at: string | null;
}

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
        .select("*")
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
        privacy: settings.privacy,
        preferences: settings.preferences,
        updated_at: new Date().toISOString(),
      };

      // Try to update first
      const { error: updateError } = await (supabase as any)
        .from("user_settings")
        .update(settingsData)
        .eq("user_id", user.id);

      if (updateError) {
        if (updateError.code === "PGRST116") {
          // No existing settings, create new ones
          const { error: insertError } = await supabase
            .from("user_settings")
            .insert([settingsData as any]);

          if (insertError) {
            console.error("Create user settings error:", insertError);
            throw new Error("Failed to save user settings.");
          }
        } else {
          console.error("Update user settings error:", updateError);
          throw new Error("Failed to save user settings.");
        }
      }
    } catch (error) {
      console.error("Settings service error:", error);
      throw error instanceof Error
        ? error
        : new Error("Failed to save user settings.");
    }
  }

  /**
   * Update notifications settings
   */
  async updateNotifications(notifications: UserNotifications): Promise<void> {
    await this.saveUserSettings({ notifications });
  }

  /**
   * Update privacy settings
   */
  async updatePrivacy(privacy: UserPrivacy): Promise<void> {
    await this.saveUserSettings({ privacy });
  }

  /**
   * Update user preferences
   */
  async updatePreferences(preferences: UserPreferences): Promise<void> {
    await this.saveUserSettings({ preferences });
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
        push: false,
        marketing: false,
      },
      privacy: {
        profileVisibility: "public",
        showEmail: false,
        showLocation: true,
      },
      preferences: {
        theme: "system",
        language: "en",
      },
      created_at: null,
      updated_at: null,
    };
  }

  /**
   * Validate settings data
   */
  validateSettings(settings: Partial<UserSettings>): {
    isValid: boolean;
    errors: string[];
  } {
    const errors: string[] = [];

    // Validate notifications
    if (settings.notifications) {
      const { email, push, marketing } = settings.notifications;
      if (typeof email !== "boolean")
        errors.push("Email notification must be boolean.");
      if (typeof push !== "boolean")
        errors.push("Push notification must be boolean.");
      if (typeof marketing !== "boolean")
        errors.push("Marketing notification must be boolean.");
    }

    // Validate privacy
    if (settings.privacy) {
      const { profileVisibility, showEmail, showLocation } = settings.privacy;
      if (
        profileVisibility &&
        !["public", "private", "friends"].includes(profileVisibility)
      ) {
        errors.push("Profile visibility must be public, private, or friends.");
      }
      if (typeof showEmail !== "boolean")
        errors.push("Show email must be boolean.");
      if (typeof showLocation !== "boolean")
        errors.push("Show location must be boolean.");
    }

    // Validate preferences
    if (settings.preferences) {
      const { theme, language } = settings.preferences;
      if (theme && !["light", "dark", "system"].includes(theme)) {
        errors.push("Theme must be light, dark, or system.");
      }
      if (language && typeof language !== "string") {
        errors.push("Language must be a string.");
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }
}

// Export singleton instance
export const settingsService = new SettingsService();
