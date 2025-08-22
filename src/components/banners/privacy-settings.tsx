import { useAuth } from '@contexts/auth/auth-context';
import { useToast } from '@contexts/toast/toast-context';
import { gdprService } from '@services/gdpr/gdpr-service';
import { Button } from '@ui/button';
import Modal from '@ui/modal';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { DataRequestType, PrivacySettings } from '@/types/gdpr';
import PrivacySettingsCheckbox from './privacy-settings-checkbox';
import PrivacySettingsDataActions from './privacy-settings-data-actions';
import PrivacySettingsDataRequestModal from './privacy-settings-data-request-modal';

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
  const { showSuccess, showError } = useToast();
  const [loading, setLoading] = useState(false);
  const [settings, setSettings] = useState<PrivacySettings | null>(null);
  const [showDataRequestModal, setShowDataRequestModal] = useState(false);
  const [dataRequestType, setDataRequestType] = useState<string>('');
  const [dataRequestDescription, setDataRequestDescription] = useState('');

  const loadPrivacySettings = useCallback(async () => {
    if (!currentUser) {
      return;
    }

    try {
      const userSettings = await gdprService.getPrivacySettings(
        currentUser.uid
      );
      if (userSettings) {
        setSettings(userSettings);
      } else {
        // Create default settings
        const defaultSettings: PrivacySettings = {
          userId: currentUser.uid,
          allowAnalytics: false,
          allowMarketing: false,
          allowThirdParty: false,
          allowDataProcessing: false,
          allowCommunications: false,
          allowCookies: false,
          lastUpdated: new Date(),
        };
        setSettings(defaultSettings);
      }
    } catch (_error) {
      showError('Failed to load privacy settings', 'Please try again');
    }
  }, [currentUser, showError]);

  useEffect(() => {
    if (isOpen && currentUser) {
      loadPrivacySettings();
    }
  }, [isOpen, currentUser, loadPrivacySettings]);

  const handleSettingChange = useCallback(
    (key: keyof PrivacySettings, value: boolean) => {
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
      console.log('Saving privacy settings:', settings);
      await gdprService.savePrivacySettings(settings);
      showSuccess(
        'Privacy settings saved',
        'Your preferences have been updated'
      );
    } catch (error) {
      console.error('Failed to save privacy settings:', error);
      showError('Failed to save settings', 'Please try again');
    } finally {
      setLoading(false);
    }
  }, [currentUser, settings, showError, showSuccess]);

  const handleDataRequest = useCallback(async () => {
    if (!(currentUser && dataRequestType)) {
      return;
    }

    setLoading(true);
    try {
      await gdprService.createDataRequest({
        userId: currentUser.uid,
        requestType: dataRequestType as DataRequestType,
        description: dataRequestDescription,
      });

      showSuccess(
        'Data request submitted',
        'We will process your request within 30 days'
      );
      setShowDataRequestModal(false);
      setDataRequestType('');
      setDataRequestDescription('');
    } catch (_error) {
      showError('Failed to submit request', 'Please try again');
    } finally {
      setLoading(false);
    }
  }, [
    currentUser,
    dataRequestDescription,
    dataRequestType,
    showError,
    showSuccess,
  ]);

  const handleExportData = useCallback(async () => {
    if (!currentUser) {
      return;
    }

    setLoading(true);
    try {
      const data = await gdprService.exportUserData(currentUser.uid);

      // Create and download JSON file
      const blob = new Blob([JSON.stringify(data, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `user-data-${currentUser.uid}-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      showSuccess('Data exported', 'Your data has been downloaded');
    } catch (_error) {
      showError('Failed to export data', 'Please try again');
    } finally {
      setLoading(false);
    }
  }, [currentUser, showError, showSuccess]);

  const handleDeleteData = useCallback(async () => {
    if (!currentUser) {
      return;
    }

    const confirmed = window.confirm(
      'Are you sure you want to delete all your data? This action cannot be undone.'
    );

    if (!confirmed) {
      return;
    }

    setLoading(true);
    try {
      await gdprService.deleteUserData(currentUser.uid);
      showSuccess(
        'Data deletion request submitted',
        'We will process your request within 30 days'
      );
    } catch (_error) {
      showError('Failed to submit deletion request', 'Please try again');
    } finally {
      setLoading(false);
    }
  }, [currentUser, showError, showSuccess]);

  if (!settings) {
    return null;
  }

  return (
    <>
      <Modal
        onClose={onClose}
        open={isOpen}
        title={t('gdpr.privacySettings.title', 'Privacy Settings')}
      >
        <div className="space-y-6">
          {/* Privacy Settings */}
          <div className="space-y-4">
            <h3 className="font-medium text-lg text-primary-800">
              {t(
                'gdpr.privacySettings.cookiePreferences',
                'Cookie Preferences'
              )}
            </h3>

            <PrivacySettingsCheckbox
              onSettingChange={handleSettingChange}
              settings={settings}
            />
          </div>

          {/* Data Actions */}
          <PrivacySettingsDataActions
            loading={loading}
            onDeleteData={handleDeleteData}
            onExportData={handleExportData}
            onRequestData={() => setShowDataRequestModal(true)}
          />

          {/* Save Button */}
          <div className="flex justify-end border-gray-200 border-t pt-4">
            <Button loading={loading} onClick={handleSaveSettings}>
              {t('gdpr.privacySettings.save', 'Save Settings')}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Data Request Modal */}
      <PrivacySettingsDataRequestModal
        dataRequestDescription={dataRequestDescription}
        dataRequestType={dataRequestType}
        isOpen={showDataRequestModal}
        loading={loading}
        onClose={() => setShowDataRequestModal(false)}
        onDataRequestDescriptionChange={setDataRequestDescription}
        onDataRequestTypeChange={setDataRequestType}
        onSubmit={handleDataRequest}
      />
    </>
  );
};

export default PrivacySettingsComponent;
