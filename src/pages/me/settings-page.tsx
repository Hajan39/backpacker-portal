import { analyticsService } from "@services/analytics/analytics-service";
import { type CookieConsents, gdprService } from "@services/gdpr/gdpr-service";
import {
  settingsService,
  type UserNotifications,
  type UserPrivacy,
} from "@services/settings/settings-service";
import { Bell, Cookie, Settings, Shield } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { MainPageLayout } from "@/components/layouts/main-page-layout";
import { SettingsPageSEO } from "@/components/seo/seo-wrapper";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Toggle } from "@/components/ui/toggle";
import { useAuth } from "@/contexts/auth/auth-context";
import { showError, showSuccess } from "@/utils/toast";

const SettingsPage: React.FC = () => {
  const { t } = useTranslation();
  const { currentUser } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const defaultNotifications: UserNotifications = {
    email: true,
    push: false,
    marketing: false,
  };

  const defaultPrivacy: UserPrivacy = {
    profileVisibility: "public",
    showEmail: false,
    showLocation: true,
  };

  const defaultCookies: CookieConsents = {
    essential: true,
    functional: false,
    analytics: false,
    marketing: false,
  };

  const [notifications, setNotifications] =
    useState<UserNotifications>(defaultNotifications);
  const [privacy, setPrivacy] = useState<UserPrivacy>(defaultPrivacy);
  const [cookies, setCookies] = useState<CookieConsents>(defaultCookies);

  // Load user settings on mount
  useEffect(() => {
    const loadSettings = async (): Promise<void> => {
      try {
        // Load app settings
        const settings = await settingsService.getUserSettings();
        if (settings) {
          setNotifications(settings.notifications || defaultNotifications);
          setPrivacy(settings.privacy || defaultPrivacy);
        }

        // Load cookie consents
        const consents = await gdprService.getConsent();
        if (consents) {
          setCookies(consents);
        }
      } catch (error) {
        console.error("Failed to load settings:", error);
        showError(
          t("settings.loadError", "Failed to load settings. Using defaults.")
        );
      } finally {
        setLoading(false);
      }
    };

    loadSettings();
  }, [t]);

  const handleNotificationChange = (key: keyof typeof notifications): void => {
    setNotifications((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const handlePrivacyChange = (
    key: keyof typeof privacy,
    value: string | boolean
  ): void => {
    setPrivacy((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const handleCookieChange = (key: keyof CookieConsents): void => {
    setCookies((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const handleSaveSettings = useCallback(async (): Promise<void> => {
    if (saving) {
      return;
    }

    setSaving(true);
    try {
      // Validate settings
      const validation = settingsService.validateSettings({
        notifications,
        privacy,
      });

      if (!validation.isValid) {
        showError(`Invalid settings: ${validation.errors.join(", ")}`);
        return;
      }

      // Save app settings
      await settingsService.saveUserSettings({
        notifications,
        privacy,
      });

      // Save cookie consents
      await gdprService.saveConsent(cookies);

      // Update analytics consent
      analyticsService.updateConsent(cookies.analytics);

      showSuccess(t("settings.saveSuccess", "Settings saved successfully!"));
    } catch (error) {
      console.error("Failed to save settings:", error);
      showError(
        error instanceof Error
          ? error.message
          : t(
              "settings.saveError",
              "Failed to save settings. Please try again."
            )
      );
    } finally {
      setSaving(false);
    }
  }, [notifications, privacy, cookies, saving, t]);

  if (loading) {
    return (
      <SettingsPageSEO>
        <MainPageLayout
          description={t("settings.description", "Manage your preferences")}
          heroAnimatedIcons={[
            {
              Icon: Settings,
              position: "left-10 top-10",
              animationClass: "animate-float-slow",
            },
            {
              Icon: Bell,
              position: "right-20 top-20",
              animationClass: "animate-float-delayed",
            },
            {
              Icon: Shield,
              position: "left-20 bottom-20",
              animationClass: "animate-float",
            },
            {
              Icon: Cookie,
              position: "right-10 bottom-10",
              animationClass: "animate-float-slow",
            },
          ]}
          heroBadge={t("settings.badge", "Preferences")}
          title={t("settings.title", "Settings")}
          useHeroMode={true}
          usePageLayout={false}
        >
          <div className="flex min-h-[400px] items-center justify-center">
            <p className="text-gray-500">{t("common.loading", "Loading...")}</p>
          </div>
        </MainPageLayout>
      </SettingsPageSEO>
    );
  }

  return (
    <SettingsPageSEO>
      <MainPageLayout
        description={t("settings.description", "Manage your preferences")}
        heroAnimatedIcons={[
          {
            Icon: Settings,
            position: "left-10 top-10",
            animationClass: "animate-float-slow",
          },
          {
            Icon: Bell,
            position: "right-20 top-20",
            animationClass: "animate-float-delayed",
          },
          {
            Icon: Shield,
            position: "left-20 bottom-20",
            animationClass: "animate-float",
          },
          {
            Icon: Cookie,
            position: "right-10 bottom-10",
            animationClass: "animate-float-slow",
          },
        ]}
        heroBadge={t("settings.badge", "Preferences")}
        title={t("settings.title", "Settings")}
        useHeroMode={true}
        usePageLayout={false}
      >
        <div className="mx-auto max-w-4xl py-8">
          <div className="space-y-8">
            {/* Cookies & Privacy Section */}
            <Card>
              <CardHeader>
                <CardTitle className="text-xl">
                  {t("settings.cookies.title", "Cookies & Privacy")}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-medium text-gray-900">
                      {t("settings.cookies.essential", "Essential Cookies")}
                    </h3>
                    <p className="text-gray-500 text-sm">
                      {t(
                        "settings.cookies.essentialDesc",
                        "Required for the site to function"
                      )}
                    </p>
                  </div>
                  <Toggle
                    checked={cookies.essential}
                    disabled
                    onChange={() => handleCookieChange("essential")}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-medium text-gray-900">
                      {t("settings.cookies.functional", "Functional Cookies")}
                    </h3>
                    <p className="text-gray-500 text-sm">
                      {t(
                        "settings.cookies.functionalDesc",
                        "Remember your preferences"
                      )}
                    </p>
                  </div>
                  <Toggle
                    checked={cookies.functional}
                    onChange={() => handleCookieChange("functional")}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-medium text-gray-900">
                      {t("settings.cookies.analytics", "Analytics Cookies")}
                    </h3>
                    <p className="text-gray-500 text-sm">
                      {t(
                        "settings.cookies.analyticsDesc",
                        "Help us improve the site"
                      )}
                    </p>
                  </div>
                  <Toggle
                    checked={cookies.analytics}
                    onChange={() => handleCookieChange("analytics")}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-medium text-gray-900">
                      {t("settings.cookies.marketing", "Marketing Cookies")}
                    </h3>
                    <p className="text-gray-500 text-sm">
                      {t(
                        "settings.cookies.marketingDesc",
                        "Personalized advertisements"
                      )}
                    </p>
                  </div>
                  <Toggle
                    checked={cookies.marketing}
                    onChange={() => handleCookieChange("marketing")}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Notifications Section */}
            {currentUser && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-xl">
                    {t("settings.notifications.title", "Notifications")}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-medium text-gray-900">
                        {t(
                          "settings.notifications.email",
                          "Email Notifications"
                        )}
                      </h3>
                      <p className="text-gray-500 text-sm">
                        {t(
                          "settings.notifications.emailDesc",
                          "Receive updates via email"
                        )}
                      </p>
                    </div>
                    <Toggle
                      checked={notifications.email}
                      onChange={() => handleNotificationChange("email")}
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-medium text-gray-900">
                        {t("settings.notifications.push", "Push Notifications")}
                      </h3>
                      <p className="text-gray-500 text-sm">
                        {t(
                          "settings.notifications.pushDesc",
                          "Receive push notifications in browser"
                        )}
                      </p>
                    </div>
                    <Toggle
                      checked={notifications.push}
                      onChange={() => handleNotificationChange("push")}
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-medium text-gray-900">
                        {t(
                          "settings.notifications.marketing",
                          "Marketing Communications"
                        )}
                      </h3>
                      <p className="text-gray-500 text-sm">
                        {t(
                          "settings.notifications.marketingDesc",
                          "Receive promotional emails and updates"
                        )}
                      </p>
                    </div>
                    <Toggle
                      checked={notifications.marketing}
                      onChange={() => handleNotificationChange("marketing")}
                    />
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Privacy Section */}
            {currentUser && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-xl">
                    {t("settings.privacy.title", "Privacy")}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <label
                      className="mb-2 block font-medium text-gray-900 text-sm"
                      htmlFor="profileVisibility"
                    >
                      {t(
                        "settings.privacy.profileVisibility",
                        "Profile Visibility"
                      )}
                    </label>
                    <select
                      className="w-full rounded-md border border-gray-300 px-3 py-2"
                      id="profileVisibility"
                      onChange={(e) =>
                        handlePrivacyChange(
                          "profileVisibility",
                          e.target.value as "public" | "private" | "friends"
                        )
                      }
                      value={privacy.profileVisibility}
                    >
                      <option value="public">
                        {t("settings.privacy.public", "Public")}
                      </option>
                      <option value="friends">
                        {t("settings.privacy.friends", "Friends Only")}
                      </option>
                      <option value="private">
                        {t("settings.privacy.private", "Private")}
                      </option>
                    </select>
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-medium text-gray-900">
                        {t("settings.privacy.showEmail", "Show Email Address")}
                      </h3>
                      <p className="text-gray-500 text-sm">
                        {t(
                          "settings.privacy.showEmailDesc",
                          "Allow others to see your email"
                        )}
                      </p>
                    </div>
                    <Toggle
                      checked={privacy.showEmail}
                      onChange={() =>
                        handlePrivacyChange("showEmail", !privacy.showEmail)
                      }
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-medium text-gray-900">
                        {t("settings.privacy.showLocation", "Show Location")}
                      </h3>
                      <p className="text-gray-500 text-sm">
                        {t(
                          "settings.privacy.showLocationDesc",
                          "Allow others to see your location"
                        )}
                      </p>
                    </div>
                    <Toggle
                      checked={privacy.showLocation}
                      onChange={() =>
                        handlePrivacyChange(
                          "showLocation",
                          !privacy.showLocation
                        )
                      }
                    />
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Save Button */}
            <div className="flex justify-end">
              <Button
                disabled={saving || loading}
                onClick={handleSaveSettings}
                size="lg"
              >
                {saving
                  ? t("common.saving", "Saving...")
                  : t("common.save", "Save Settings")}
              </Button>
            </div>
          </div>
        </div>
      </MainPageLayout>
    </SettingsPageSEO>
  );
};

export default SettingsPage;
