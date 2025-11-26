import { Eye, Settings } from "lucide-react";
import { useTranslation } from "react-i18next";
import ConsentCheckbox from "@/components/common/consent-checkbox";
import type { Tables } from "@/types/database.types";

type PrivacySettingsCheckboxProps = {
  settings: Tables<"privacy_settings">;
  onSettingChange: (
    key: keyof Tables<"privacy_settings">,
    value: boolean
  ) => void;
};

const PrivacySettingsCheckbox: React.FC<PrivacySettingsCheckboxProps> = ({
  settings,
  onSettingChange,
}) => {
  const { t } = useTranslation();

  const checkboxItems = [
    {
      key: "allow_analytics" as keyof Tables<"privacy_settings">,
      icon: <Eye className="h-5 w-5" />,
      iconColor: "text-blue-500",
      title: t("gdpr.privacySettings.analytics", "Analytics Cookies"),
      description: t(
        "gdpr.privacySettings.analyticsDescription",
        "Help us understand how you use our website"
      ),
    },
    {
      key: "allow_marketing" as keyof Tables<"privacy_settings">,
      icon: <Eye className="h-5 w-5" />,
      iconColor: "text-green-500",
      title: t("gdpr.privacySettings.marketing", "Marketing Cookies"),
      description: t(
        "gdpr.privacySettings.marketingDescription",
        "Used to deliver personalized advertisements"
      ),
    },
    {
      key: "allow_third_party" as keyof Tables<"privacy_settings">,
      icon: <Settings className="h-5 w-5" />,
      iconColor: "text-purple-500",
      title: t("gdpr.privacySettings.thirdParty", "Third-Party Services"),
      description: t(
        "gdpr.privacySettings.thirdPartyDescription",
        "Allow third-party services to function"
      ),
    },
    {
      key: "allow_communications" as keyof Tables<"privacy_settings">,
      icon: <Eye className="h-5 w-5" />,
      iconColor: "text-orange-500",
      title: t("gdpr.privacySettings.communications", "Communications"),
      description: t(
        "gdpr.privacySettings.communicationsDescription",
        "Receive updates and notifications"
      ),
    },
  ];

  return (
    <div className="space-y-3">
      {checkboxItems.map((item) => (
        <ConsentCheckbox
          checked={settings[item.key] as boolean}
          description={item.description}
          icon={item.icon}
          iconColor={item.iconColor}
          id={`privacy-${item.key}`}
          key={item.key}
          onChange={(checked) => onSettingChange(item.key, checked)}
          title={item.title}
        />
      ))}
    </div>
  );
};

export default PrivacySettingsCheckbox;
