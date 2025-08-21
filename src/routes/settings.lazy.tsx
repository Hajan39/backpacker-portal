import { createLazyFileRoute } from '@tanstack/react-router';
import { useCallback, useState } from 'react';
import { PageLayout } from '../components/common/page-layout';
import { SettingsPageSEO } from '../components/seo/seo-wrapper';
import { Button } from '../components/ui/button';

const SettingsPage: React.FC = () => {
  const [notifications, setNotifications] = useState({
    email: true,
    push: false,
    marketing: false,
  });

  const [privacy, setPrivacy] = useState({
    profileVisibility: 'public',
    showEmail: false,
    showLocation: true,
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

  const handleSaveSettings = useCallback(() => {
    // TODO: Implement actual settings save
    console.log('Saving settings:', { notifications, privacy });
  }, [notifications, privacy]);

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
                      onChange={() => handleNotificationChange('email')}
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
                      onChange={() => handleNotificationChange('push')}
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
                      onChange={() => handleNotificationChange('marketing')}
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
                <div>
                  <label
                    className="mb-2 block font-medium text-gray-700 text-sm"
                    htmlFor="profile-visibility"
                  >
                    Profile Visibility
                  </label>
                  <select
                    className="w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
                    id="profile-visibility"
                    onChange={(e) =>
                      handlePrivacyChange('profileVisibility', e.target.value)
                    }
                    value={privacy.profileVisibility}
                  >
                    <option value="public">Public</option>
                    <option value="friends">Friends Only</option>
                    <option value="private">Private</option>
                  </select>
                </div>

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
                        handlePrivacyChange('showEmail', !privacy.showEmail)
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
                          'showLocation',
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
              <Button onClick={handleSaveSettings} size="lg">
                Save Settings
              </Button>
            </div>
          </div>
        </div>
      </PageLayout>
    </SettingsPageSEO>
  );
};

export const Route = createLazyFileRoute('/settings')({
  component: SettingsPage,
});
