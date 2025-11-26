import { useAuth } from "@contexts/auth/auth-context";
import { gdprService } from "@services/gdpr/gdpr-service";
import { Button } from "@ui/button";
import Modal from "@ui/modal";
import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import type { Tables } from "@/types/database.types";
import { showError, showSuccess } from "@/utils/toast";
import PrivacySettingsCheckbox from "./privacy-settings-checkbox";

type PrivacySettingsProps = {
  isOpen: boolean;
  onClose: () => void;
  className?: string;
};

const PrivacySettingsComponent: React.FC<PrivacySettingsProps> = ({
  isOpen,
  onClose,
}) => {
  const { t } = useTranslation();
  const { currentUser } = useAuth();
  const [loading, setLoading] = useState(false);
  const [settings, setSettings] = useState<Tables<"privacy_settings"> | null>(
    null
  );

  const loadPrivacySettings = useCallback(async () => {
    if (!currentUser) {
      return;
    }

    try {
      const userSettings = await gdprService.getPrivacySettings(currentUser.id);
      if (userSettings) {
        setSettings(userSettings);
      } else {
        // Create default settings
        const defaultSettings: Tables<"privacy_settings"> = {
          user_id: currentUser.id,
          allow_analytics: false,
          allow_marketing: false,
          allow_third_party: false,
          allow_data_processing: false,
          allow_communications: false,
          allow_cookies: false,
          created_at: null,
          updated_at: null,
          last_updated: null,
        };
        setSettings(defaultSettings);
      }
    } catch (_error) {
      showError("Failed to load privacy settings", "Please try again");
    }
  }, [currentUser]);

  useEffect(() => {
    if (isOpen && currentUser) {
      loadPrivacySettings();
    }
  }, [isOpen, currentUser, loadPrivacySettings]);

  const handleSettingChange = useCallback(
    (key: keyof Tables<"privacy_settings">, value: boolean) => {
      if (!settings) {
        return;
      }

      setSettings((prev) =>
        prev
          ? {
              ...prev,
              [key]: value,
            }
          : null
      );
    },
    [settings]
  );

  const handleSaveSettings = useCallback(async () => {
    if (!(settings && currentUser)) {
      return;
    }

    setLoading(true);
    try {
      await gdprService.savePrivacySettings(settings);
      showSuccess(
        "Privacy settings saved",
        "Your preferences have been updated"
      );
    } catch (error) {
      console.error("Failed to save privacy settings:", error);
      showError("Failed to save settings", "Please try again");
    } finally {
      setLoading(false);
    }
  }, [currentUser, settings]);

  if (!settings) {
    return null;
  }

  return (
    <Modal
      onClose={onClose}
      open={isOpen}
      title={t("gdpr.privacySettings.title", "Privacy Settings")}
    >
      <div className="space-y-6">
        {/* Privacy Settings */}
        <div className="space-y-4">
          <h3 className="font-medium text-lg text-primary-800">
            {t("gdpr.privacySettings.cookiePreferences", "Cookie Preferences")}
          </h3>

          <PrivacySettingsCheckbox
            onSettingChange={handleSettingChange}
            settings={settings}
          />
        </div>

        {/* Save Button */}
        <div className="flex justify-end border-gray-200 border-t pt-4">
          <Button loading={loading} onClick={handleSaveSettings}>
            {t("gdpr.privacySettings.save", "Save Settings")}
          </Button>
        </div>
      </div>
    </Modal>
  );
};

export default PrivacySettingsComponent;
