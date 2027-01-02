import { analyticsService } from "@services/analytics/analytics-service";
import { type CookieConsents, gdprService } from "@services/gdpr/gdpr-service";
import {
  settingsService,
  type UserNotifications,
} from "@services/settings/settings-service";
import { Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { LoadFailed } from "@/components/common/load-failed";
import { PushToggle } from "@/components/common/push-toggle";
import { MainPageLayout } from "@/components/layouts/main-page-layout";
import { SettingsPageSEO } from "@/components/seo/seo-wrapper";
import { ShowDealsToggle } from "@/components/trust/show-deals-toggle";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { NativeSelect } from "@/components/ui/native-select";
import { Switch } from "@/components/ui/switch";
import { AccountData } from "@/components/user/account-data";
import { BlockedMembers } from "@/components/user/blocked-members";
import { Passkeys } from "@/components/user/passkeys";
import { useAuth } from "@/contexts/auth/auth-context";
import { useUser } from "@/contexts/user/user-context";
import { hasAnalytics } from "@/settings/platform";
import { showError, showSuccess } from "@/utils/toast";

const SettingsPage: React.FC = () => {
  const { t } = useTranslation(["translation", "experience"]);
  const { currentUser } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const defaultNotifications: UserNotifications = {
    email: true,
  };

  const defaultCookies: CookieConsents = {
    essential: true,
    analytics: false,
  };

  const [notifications, setNotifications] =
    useState<UserNotifications>(defaultNotifications);
  const { profile, updateProfile } = useUser();
  const [isPublic, setIsPublic] = useState(true);
  const savedPublic = profile?.is_visible_in_community ?? false;
  useEffect(() => setIsPublic(savedPublic), [savedPublic]);
  const [cookies, setCookies] = useState<CookieConsents>(defaultCookies);
  const [savedCookies, setSavedCookies] = useState(defaultCookies);

  // Saving what could not be read would replace it with the defaults.
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  // biome-ignore lint/correctness/useExhaustiveDependencies: attempt tries it again
  useEffect(() => {
    const loadSettings = async (): Promise<void> => {
      setFailed(false);
      setLoading(true);
      try {
        // Load app settings
        const settings = await settingsService.getUserSettings();
        if (settings) {
          setNotifications(settings.notifications || defaultNotifications);
        }

        // Load cookie consents
        const consents = await gdprService.getConsent();
        if (consents) {
          setCookies(consents);
          setSavedCookies(consents);
        }
      } catch (error) {
        console.error("Failed to load settings:", error);
        setFailed(true);
      } finally {
        setLoading(false);
      }
    };

    loadSettings();
  }, [attempt]);

  const handleNotificationChange = (key: keyof typeof notifications): void => {
    setNotifications((prev) => ({
      ...prev,
      [key]: !prev[key],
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
      // Save app settings
      await settingsService.saveUserSettings({
        notifications,
      });
      if (isPublic !== savedPublic) {
        await updateProfile({ is_visible_in_community: isPublic });
      }

      // Only a change is an answer: saving the rest must not renew its date.
      if (cookies.analytics !== savedCookies.analytics) {
        await gdprService.saveConsent(cookies);
        analyticsService.updateConsent(cookies.analytics);
        setSavedCookies(cookies);
      }

      showSuccess(t("settings.saveSuccess", "Settings saved successfully!"));
    } catch (error) {
      console.error("Failed to save settings:", error);
      showError(
        t("settings.saveError", "Failed to save settings. Please try again.")
      );
    } finally {
      setSaving(false);
    }
  }, [
    notifications,
    isPublic,
    savedPublic,
    updateProfile,
    cookies,
    savedCookies,
    saving,
    t,
  ]);

  if (loading) {
    return (
      <SettingsPageSEO>
        <MainPageLayout
          description={t("settings.description", "Manage your preferences")}
          heroBadge={t("settings.badge", "Preferences")}
          title={t("settings.title", "Settings")}
          useHeroMode={true}
          usePageLayout={false}
        >
          <div className="flex min-h-[400px] items-center justify-center">
            <p className="text-muted-foreground">
              {t("common.loading", "Loading...")}
            </p>
          </div>
        </MainPageLayout>
      </SettingsPageSEO>
    );
  }

  if (failed) {
    return (
      <SettingsPageSEO>
        <MainPageLayout
          title={t("settings.title", "Settings")}
          usePageLayout={false}
        >
          <LoadFailed onRetry={() => setAttempt((count) => count + 1)} />
        </MainPageLayout>
      </SettingsPageSEO>
    );
  }

  return (
    <SettingsPageSEO>
      <MainPageLayout
        description={t("settings.description", "Manage your preferences")}
        heroBadge={t("settings.badge", "Preferences")}
        title={t("settings.title", "Settings")}
        useHeroMode={true}
        usePageLayout={false}
      >
        <div className="max-w-3xl pt-2">
          <div className="space-y-4 sm:space-y-6">
            {/* Cookies & Privacy Section */}
            {hasAnalytics && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">
                    {t("settings.cookies.title", "Cookies & Privacy")}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <h3 className="font-medium text-foreground">
                        {t("settings.cookies.essential", "Essential Cookies")}
                      </h3>
                      <p className="text-muted-foreground text-sm">
                        {t(
                          "settings.cookies.essentialDesc",
                          "Required for the site to function"
                        )}
                      </p>
                    </div>
                    <Switch
                      aria-label={t(
                        "settings.cookies.essential",
                        "Essential Cookies"
                      )}
                      checked={cookies.essential}
                      disabled
                      onCheckedChange={() => handleCookieChange("essential")}
                    />
                  </div>

                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <h3 className="font-medium text-foreground">
                        {t("settings.cookies.analytics", "Analytics Cookies")}
                      </h3>
                      <p className="text-muted-foreground text-sm">
                        {t(
                          "settings.cookies.analyticsDesc",
                          "Help us improve the site"
                        )}
                      </p>
                    </div>
                    <Switch
                      aria-label={t(
                        "settings.cookies.analytics",
                        "Analytics Cookies"
                      )}
                      checked={cookies.analytics}
                      onCheckedChange={() => handleCookieChange("analytics")}
                    />
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Notifications Section */}
            {currentUser && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">
                    {t("settings.notifications.title", "Notifications")}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <h3 className="font-medium text-foreground">
                        {t(
                          "settings.notifications.email",
                          "Email Notifications"
                        )}
                      </h3>
                      <p className="text-muted-foreground text-sm">
                        {t(
                          "settings.notifications.emailDesc",
                          "Receive updates via email"
                        )}
                      </p>
                    </div>
                    <Switch
                      aria-label={t(
                        "settings.notifications.email",
                        "Email Notifications"
                      )}
                      checked={notifications.email}
                      onCheckedChange={() => handleNotificationChange("email")}
                    />
                  </div>

                  <PushToggle />
                </CardContent>
              </Card>
            )}

            {/* Privacy Section */}
            {currentUser && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">
                    {t("settings.privacy.title", "Privacy")}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <label
                      className="mb-2 block font-medium text-foreground text-sm"
                      htmlFor="profileVisibility"
                    >
                      {t(
                        "settings.privacy.profileVisibility",
                        "Profile Visibility"
                      )}
                    </label>
                    <NativeSelect
                      id="profileVisibility"
                      onChange={(e) => setIsPublic(e.target.value === "public")}
                      value={isPublic ? "public" : "private"}
                    >
                      <option value="public">
                        {t("settings.privacy.public", "Public")}
                      </option>
                      <option value="private">
                        {t("settings.privacy.private", "Private")}
                      </option>
                    </NativeSelect>
                  </div>
                  <ShowDealsToggle userId={currentUser.id} />
                  <Link
                    className="inline-flex min-h-11 items-center font-medium text-primary underline underline-offset-2"
                    to="/me/experience"
                  >
                    {t("experience:edit")}
                  </Link>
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

            {currentUser && <Passkeys userId={currentUser.id} />}
            <BlockedMembers />
            {currentUser && <AccountData userId={currentUser.id} />}
          </div>
        </div>
      </MainPageLayout>
    </SettingsPageSEO>
  );
};

export default SettingsPage;
