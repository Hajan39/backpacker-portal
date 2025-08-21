import { Download, Edit3, Eye, Settings, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../contexts/auth/auth-context';
import { useToast } from '../../contexts/toast/toast-context';
import { gdprService } from '../../services/gdpr/gdpr-service';
import type { DataRequestType, PrivacySettings } from '../../types/gdpr';
import { Button } from '../ui/button';
import Modal from '../ui/modal';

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

            <div className="space-y-3">
              {/* Analytics */}
              <div className="flex items-center justify-between rounded-lg border border-gray-200 p-3">
                <div className="flex items-center gap-3">
                  <Eye className="h-5 w-5 text-blue-500" />
                  <div>
                    <h4 className="font-medium text-gray-900">
                      {t('gdpr.privacySettings.analytics', 'Analytics Cookies')}
                    </h4>
                    <p className="text-gray-600 text-sm">
                      {t(
                        'gdpr.privacySettings.analyticsDescription',
                        'Help us understand how you use our website'
                      )}
                    </p>
                  </div>
                </div>
                <label className="flex items-center">
                  <input
                    checked={settings.allowAnalytics}
                    className="h-4 w-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                    onChange={(e) =>
                      handleSettingChange('allowAnalytics', e.target.checked)
                    }
                    type="checkbox"
                  />
                </label>
              </div>

              {/* Marketing */}
              <div className="flex items-center justify-between rounded-lg border border-gray-200 p-3">
                <div className="flex items-center gap-3">
                  <Eye className="h-5 w-5 text-green-500" />
                  <div>
                    <h4 className="font-medium text-gray-900">
                      {t('gdpr.privacySettings.marketing', 'Marketing Cookies')}
                    </h4>
                    <p className="text-gray-600 text-sm">
                      {t(
                        'gdpr.privacySettings.marketingDescription',
                        'Used to deliver personalized advertisements'
                      )}
                    </p>
                  </div>
                </div>
                <label className="flex items-center">
                  <input
                    checked={settings.allowMarketing}
                    className="h-4 w-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                    onChange={(e) =>
                      handleSettingChange('allowMarketing', e.target.checked)
                    }
                    type="checkbox"
                  />
                </label>
              </div>

              {/* Third Party */}
              <div className="flex items-center justify-between rounded-lg border border-gray-200 p-3">
                <div className="flex items-center gap-3">
                  <Settings className="h-5 w-5 text-purple-500" />
                  <div>
                    <h4 className="font-medium text-gray-900">
                      {t(
                        'gdpr.privacySettings.thirdParty',
                        'Third-Party Services'
                      )}
                    </h4>
                    <p className="text-gray-600 text-sm">
                      {t(
                        'gdpr.privacySettings.thirdPartyDescription',
                        'Allow third-party services to function'
                      )}
                    </p>
                  </div>
                </div>
                <label className="flex items-center">
                  <input
                    checked={settings.allowThirdParty}
                    className="h-4 w-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                    onChange={(e) =>
                      handleSettingChange('allowThirdParty', e.target.checked)
                    }
                    type="checkbox"
                  />
                </label>
              </div>

              {/* Communications */}
              <div className="flex items-center justify-between rounded-lg border border-gray-200 p-3">
                <div className="flex items-center gap-3">
                  <Eye className="h-5 w-5 text-orange-500" />
                  <div>
                    <h4 className="font-medium text-gray-900">
                      {t(
                        'gdpr.privacySettings.communications',
                        'Communications'
                      )}
                    </h4>
                    <p className="text-gray-600 text-sm">
                      {t(
                        'gdpr.privacySettings.communicationsDescription',
                        'Receive updates and notifications'
                      )}
                    </p>
                  </div>
                </div>
                <label className="flex items-center">
                  <input
                    checked={settings.allowCommunications}
                    className="h-4 w-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                    onChange={(e) =>
                      handleSettingChange(
                        'allowCommunications',
                        e.target.checked
                      )
                    }
                    type="checkbox"
                  />
                </label>
              </div>
            </div>
          </div>

          {/* Data Actions */}
          <div className="space-y-4">
            <h3 className="font-medium text-lg text-primary-800">
              {t('gdpr.privacySettings.dataActions', 'Data Actions')}
            </h3>

            <div className="grid gap-3 md:grid-cols-2">
              <Button
                className="justify-start"
                loading={loading}
                onClick={handleExportData}
                variant="outline"
              >
                <Download className="mr-2 h-4 w-4" />
                {t('gdpr.privacySettings.exportData', 'Export My Data')}
              </Button>

              <Button
                className="justify-start"
                onClick={() => setShowDataRequestModal(true)}
                variant="outline"
              >
                <Edit3 className="mr-2 h-4 w-4" />
                {t('gdpr.privacySettings.requestData', 'Request Data Changes')}
              </Button>

              <Button
                className="justify-start text-red-600 hover:text-red-700"
                loading={loading}
                onClick={handleDeleteData}
                variant="outline"
              >
                <Trash2 className="mr-2 h-4 w-4" />
                {t('gdpr.privacySettings.deleteData', 'Delete My Data')}
              </Button>
            </div>
          </div>

          {/* Save Button */}
          <div className="flex justify-end border-gray-200 border-t pt-4">
            <Button loading={loading} onClick={handleSaveSettings}>
              {t('gdpr.privacySettings.save', 'Save Settings')}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Data Request Modal */}
      <Modal
        onClose={() => setShowDataRequestModal(false)}
        open={showDataRequestModal}
        title={t('gdpr.dataRequest.title', 'Data Request')}
      >
        <div className="space-y-4">
          <div>
            <label
              className="mb-2 block font-medium text-gray-700 text-sm"
              htmlFor="data-request-type"
            >
              {t('gdpr.dataRequest.type', 'Request Type')}
            </label>
            <select
              className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
              id="data-request-type"
              onChange={(e) => setDataRequestType(e.target.value)}
              value={dataRequestType}
            >
              <option value="">
                {t('gdpr.dataRequest.selectType', 'Select request type')}
              </option>
              <option value="data_correction">
                {t('gdpr.dataRequest.correction', 'Correct My Data')}
              </option>
              <option value="consent_withdrawal">
                {t('gdpr.dataRequest.withdrawal', 'Withdraw Consent')}
              </option>
              <option value="data_portability">
                {t('gdpr.dataRequest.portability', 'Data Portability')}
              </option>
            </select>
          </div>

          <div>
            <label
              className="mb-2 block font-medium text-gray-700 text-sm"
              htmlFor="data-request-description"
            >
              {t('gdpr.dataRequest.description', 'Description')}
            </label>
            <textarea
              className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
              id="data-request-description"
              onChange={(e) => setDataRequestDescription(e.target.value)}
              placeholder={t(
                'gdpr.dataRequest.descriptionPlaceholder',
                'Please describe your request...'
              )}
              rows={4}
              value={dataRequestDescription}
            />
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Button
              onClick={() => setShowDataRequestModal(false)}
              variant="outline"
            >
              {t('common.cancel', 'Cancel')}
            </Button>
            <Button
              disabled={!dataRequestType}
              loading={loading}
              onClick={handleDataRequest}
            >
              {t('gdpr.dataRequest.submit', 'Submit Request')}
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
};

export default PrivacySettingsComponent;
