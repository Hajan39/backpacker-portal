import {
  settingsService,
  type UserNotifications,
  type UserPrivacy,
} from "@services/settings/settings-service";
import { useCallback, useEffect, useState } from "react";
import { PageLayout } from "@/components/common/page-layout";
import { useAppForm } from "@/components/forms/form-context";
import { SettingsPageSEO } from "@/components/seo/seo-wrapper";
import { Button } from "@/components/ui/button";
import { showError, showSuccess } from "@/utils/toast";

const SettingsPage: React.FC = () => {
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

  const [notifications, setNotifications] =
    useState<UserNotifications>(defaultNotifications);

  const [privacy, setPrivacy] = useState<UserPrivacy>(defaultPrivacy);

  // Load user settings on mount
  useEffect(() => {
    const loadSettings = async () => {
      try {
        const settings = await settingsService.getUserSettings();
        if (settings) {
          setNotifications(settings.notifications || defaultNotifications);
          setPrivacy(settings.privacy || defaultPrivacy);
        }
      } catch (error) {
        console.error("Failed to load settings:", error);
        showError("Failed to load settings. Using defaults.");
      } finally {
        setLoading(false);
      }
    };

    loadSettings();
  }, [showError]);

  const form = useAppForm({
    defaultValues: {
      profileVisibility: privacy.profileVisibility,
      showEmail: privacy.showEmail,
      showLocation: privacy.showLocation,
    },
    onSubmit: () => {
      // This form is for display only, not submission
    },
  });

  const handleNotificationChange = (key: keyof typeof notifications) => {
    setNotifications((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const handlePrivacyChange = (
    key: keyof typeof privacy,
    value: string | boolean
  ) => {
    setPrivacy((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const handleSaveSettings = useCallback(async () => {
    if (saving) return;

    setSaving(true);
    try {
      // Validate settings
      const validation = settingsService.validateSettings({
        notifications,
        privacy,
      });

      if (!validation.isValid) {
        showError("Invalid settings: " + validation.errors.join(", "));
        return;
      }

      // Save settings
      await settingsService.saveUserSettings({
        notifications,
        privacy,
      });

      showSuccess("Settings saved successfully!");
    } catch (error) {
      console.error("Failed to save settings:", error);
      showError(
        error instanceof Error
          ? error.message
          : "Failed to save settings. Please try again."
      );
    } finally {
      setSaving(false);
    }
  }, [notifications, privacy, saving, showSuccess, showError]);

  return (
    <SettingsPageSEO>
      <PageLayout description="Manage your preferences" title="Settings">
        <div className="mx-auto max-w-4xl py-8">
          <div className="space-y-8">
            {/* Notifications Section */}
            <div className="rounded-lg border border-gray-200 bg-white p-6">
              <h2 className="mb-4 font-semibold text-gray-900 text-xl">
                Notifications
              </h2>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-medium text-gray-900">
                      Email Notifications
                    </h3>
                    <p className="text-gray-500 text-sm">
                      Receive updates via email
                    </p>
                  </div>
                  <label className="relative inline-flex cursor-pointer items-center">
                    <input
                      checked={notifications.email}
                      className="peer sr-only"
                      onChange={() => handleNotificationChange("email")}
                      type="checkbox"
                    />
                    <div className="peer h-6 w-11 rounded-full bg-gray-200 after:absolute after:top-[2px] after:left-[2px] after:h-5 after:w-5 after:rounded-full after:border after:border-gray-300 after:bg-white after:transition-all after:content-[''] peer-checked:bg-primary-600 peer-checked:after:translate-x-full peer-checked:after:border-white peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300" />
                  </label>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-medium text-gray-900">
                      Push Notifications
                    </h3>
                    <p className="text-gray-500 text-sm">
                      Receive push notifications in browser
                    </p>
                  </div>
                  <label className="relative inline-flex cursor-pointer items-center">
                    <input
                      checked={notifications.push}
                      className="peer sr-only"
                      onChange={() => handleNotificationChange("push")}
                      type="checkbox"
                    />
                    <div className="peer h-6 w-11 rounded-full bg-gray-200 after:absolute after:top-[2px] after:left-[2px] after:h-5 after:w-5 after:rounded-full after:border after:border-gray-300 after:bg-white after:transition-all after:content-[''] peer-checked:bg-primary-600 peer-checked:after:translate-x-full peer-checked:after:border-white peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300" />
                  </label>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-medium text-gray-900">
                      Marketing Communications
                    </h3>
                    <p className="text-gray-500 text-sm">
                      Receive promotional emails and updates
                    </p>
                  </div>
                  <label className="relative inline-flex cursor-pointer items-center">
                    <input
                      checked={notifications.marketing}
                      className="peer sr-only"
                      onChange={() => handleNotificationChange("marketing")}
                      type="checkbox"
                    />
                    <div className="peer h-6 w-11 rounded-full bg-gray-200 after:absolute after:top-[2px] after:left-[2px] after:h-5 after:w-5 after:rounded-full after:border after:border-gray-300 after:bg-white after:transition-all after:content-[''] peer-checked:bg-primary-600 peer-checked:after:translate-x-full peer-checked:after:border-white peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300" />
                  </label>
                </div>
              </div>
            </div>

            {/* Privacy Section */}
            <div className="rounded-lg border border-gray-200 bg-white p-6">
              <h2 className="mb-4 font-semibold text-gray-900 text-xl">
                Privacy
              </h2>
              <div className="space-y-4">
                <form.AppField name="profileVisibility">
                  {(field) => (
                    <field.Select
                      label="Profile Visibility"
                      name="profileVisibility"
                      options={[
                        { value: "public", label: "Public" },
                        { value: "friends", label: "Friends Only" },
                        { value: "private", label: "Private" },
                      ]}
                    />
                  )}
                </form.AppField>

                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-medium text-gray-900">
                      Show Email Address
                    </h3>
                    <p className="text-gray-500 text-sm">
                      Allow others to see your email
                    </p>
                  </div>
                  <label className="relative inline-flex cursor-pointer items-center">
                    <input
                      checked={privacy.showEmail}
                      className="peer sr-only"
                      onChange={() =>
                        handlePrivacyChange("showEmail", !privacy.showEmail)
                      }
                      type="checkbox"
                    />
                    <div className="peer h-6 w-11 rounded-full bg-gray-200 after:absolute after:top-[2px] after:left-[2px] after:h-5 after:w-5 after:rounded-full after:border after:border-gray-300 after:bg-white after:transition-all after:content-[''] peer-checked:bg-primary-600 peer-checked:after:translate-x-full peer-checked:after:border-white peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300" />
                  </label>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-medium text-gray-900">Show Location</h3>
                    <p className="text-gray-500 text-sm">
                      Allow others to see your location
                    </p>
                  </div>
                  <label className="relative inline-flex cursor-pointer items-center">
                    <input
                      checked={privacy.showLocation}
                      className="peer sr-only"
                      onChange={() =>
                        handlePrivacyChange(
                          "showLocation",
                          !privacy.showLocation
                        )
                      }
                      type="checkbox"
                    />
                    <div className="peer h-6 w-11 rounded-full bg-gray-200 after:absolute after:top-[2px] after:left-[2px] after:h-5 after:w-5 after:rounded-full after:border after:border-gray-300 after:bg-white after:transition-all after:content-[''] peer-checked:bg-primary-600 peer-checked:after:translate-x-full peer-checked:after:border-white peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300" />
                  </label>
                </div>
              </div>
            </div>

            {/* Save Button */}
            <div className="flex justify-end">
              <Button
                disabled={saving || loading}
                onClick={handleSaveSettings}
                size="lg"
              >
                {saving ? "Saving..." : "Save Settings"}
              </Button>
            </div>
          </div>
        </div>
      </PageLayout>
    </SettingsPageSEO>
  );
};

export default SettingsPage;
