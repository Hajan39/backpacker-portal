import { Eye, Settings } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import ConsentCheckbox from '@/components/common/consent-checkbox';
import type { PrivacySettings } from '@/types/gdpr';

type PrivacySettingsCheckboxProps = {
  settings: PrivacySettings;
  onSettingChange: (key: keyof PrivacySettings, value: boolean) => void;
};

const PrivacySettingsCheckbox: React.FC<PrivacySettingsCheckboxProps> = ({
  settings,
  onSettingChange,
}) => {
  const { t } = useTranslation();

  const checkboxItems = [
    {
      key: 'allowAnalytics' as keyof PrivacySettings,
      icon: <Eye className="h-5 w-5" />,
      iconColor: 'text-blue-500',
      title: t('gdpr.privacySettings.analytics', 'Analytics Cookies'),
      description: t(
        'gdpr.privacySettings.analyticsDescription',
        'Help us understand how you use our website'
      ),
    },
    {
      key: 'allowMarketing' as keyof PrivacySettings,
      icon: <Eye className="h-5 w-5" />,
      iconColor: 'text-green-500',
      title: t('gdpr.privacySettings.marketing', 'Marketing Cookies'),
      description: t(
        'gdpr.privacySettings.marketingDescription',
        'Used to deliver personalized advertisements'
      ),
    },
    {
      key: 'allowThirdParty' as keyof PrivacySettings,
      icon: <Settings className="h-5 w-5" />,
      iconColor: 'text-purple-500',
      title: t('gdpr.privacySettings.thirdParty', 'Third-Party Services'),
      description: t(
        'gdpr.privacySettings.thirdPartyDescription',
        'Allow third-party services to function'
      ),
    },
    {
      key: 'allowCommunications' as keyof PrivacySettings,
      icon: <Eye className="h-5 w-5" />,
      iconColor: 'text-orange-500',
      title: t('gdpr.privacySettings.communications', 'Communications'),
      description: t(
        'gdpr.privacySettings.communicationsDescription',
        'Receive updates and notifications'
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
