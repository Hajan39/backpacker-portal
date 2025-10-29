import { useAuth } from '@contexts/auth/auth-context';
import { useToast } from '@contexts/toast/toast-context';
import { gdprService } from '@services/gdpr/gdpr-service';
import { Link } from '@tanstack/react-router';
import { Button } from '@ui/button';
import { Cookie, Settings, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { isEmailVerified } from '@/utils/user-utils';
import type { ConsentType } from '@/types/gdpr';
import CookieBannerConsents from './cookie-banner-consents';

const THIRTY_DAYS = 30;

type CookieBannerProps = {
  className?: string;
  onConsentChange?: (consents: Record<ConsentType, boolean>) => void;
};

const CookieBanner: React.FC<CookieBannerProps> = ({
  className = '',
  onConsentChange,
}) => {
  const { t } = useTranslation();
  const { currentUser } = useAuth();
  const { showSuccess, showError } = useToast();
  const [isVisible, setIsVisible] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [loading, setLoading] = useState(false);
  const [consents, setConsents] = useState<Record<ConsentType, boolean>>({
    essential: true, // Always required
    functional: false,
    analytics: false,
    marketing: false,
    third_party: false,
    data_processing: false,
    communication: false,
    cookies: false,
    privacy_policy: false,
    terms_of_service: false,
  });
  const [failedConsents, setFailedConsents] = useState<string[]>([]);
  const [retryCount, setRetryCount] = useState(0);

  // Load consents from localStorage
  const loadConsentsLocally = useCallback((): Record<
    ConsentType,
    boolean
  > | null => {
    try {
      const storageKey = `cookie_consents_${currentUser?.id || 'anonymous'}`;
      console.log('Loading consents from localStorage with key:', storageKey);
      const stored = localStorage.getItem(storageKey);
      if (stored) {
        console.log('Found stored data:', stored);
        const data = JSON.parse(stored);
        // Check if the stored data is recent (within 30 days)
        const storedDate = new Date(data.timestamp);
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - THIRTY_DAYS);

        console.log(
          'Stored date:',
          storedDate,
          'Thirty days ago:',
          thirtyDaysAgo
        );
        if (storedDate > thirtyDaysAgo && data.consents) {
          console.log('Returning valid local consents:', data.consents);
          return data.consents;
        }
        console.log('Stored consents are too old or invalid');
      } else {
        console.log('No stored data found for key:', storageKey);
      }
    } catch (error) {
      console.error('Failed to load consents from localStorage:', error);
    }
    return null;
  }, [currentUser]);

  const checkExistingConsents = useCallback(async () => {
    console.log('=== checkExistingConsents called ===');
    console.log('Current user:', currentUser);

    // First check localStorage for any existing consents
    const localConsents = loadConsentsLocally();
    console.log('Local consents loaded:', localConsents);

    if (localConsents) {
      console.log('Found locally stored consents:', localConsents);
      setConsents(localConsents);

      // If we have local consents, don't show banner
      setIsVisible(false);
      console.log('Banner hidden due to existing local consents');
      return;
    }

    if (currentUser) {
      console.log('User is authenticated, checking database consents...');
      try {
        const hasConsented = await gdprService.hasConsent(
          currentUser.id,
          'cookies'
        );
        if (hasConsented) {
          // User has consented, don't show banner
          console.log('User has consented in database, hiding banner');
          setIsVisible(false);
        } else {
          console.log('User has not consented, showing banner');
          setIsVisible(true);
        }
      } catch (error) {
        console.error('Error checking database consents:', error);
        // If there's an error, show banner
        setIsVisible(true);
      }
      return;
    }

    // For non-authenticated users without local consents, show banner
    console.log('No authenticated user and no local consents, showing banner');
    setIsVisible(true);
  }, [currentUser, loadConsentsLocally]);

  useEffect(() => {
    // Check if user has already made consent choices
    console.log('useEffect triggered - checking existing consents');
    checkExistingConsents();
  }, [checkExistingConsents]);

  // Fallback method to store consents locally
  const storeConsentsLocally = useCallback(
    (consents: Record<ConsentType, boolean>): void => {
      try {
        const storageKey = `cookie_consents_${currentUser?.id || 'anonymous'}`;
        const consentData = {
          consents,
          timestamp: new Date().toISOString(),
          userId: currentUser?.id || 'anonymous',
        };
        console.log('Storing consents locally with key:', storageKey);
        console.log('Consent data to store:', consentData);
        localStorage.setItem(storageKey, JSON.stringify(consentData));
        console.log('Consents stored locally successfully');

        // Verify storage
        const stored = localStorage.getItem(storageKey);
        console.log('Verification - stored data:', stored);
      } catch (error) {
        console.error('Failed to store consents locally:', error);
      }
    },
    [currentUser]
  );
  const handleConsentChange = useCallback(
    (consentType: ConsentType, value: boolean) => {
      setConsents((prev) => ({
        ...prev,
        [consentType]: value,
      }));
    },
    []
  );

  const handleSaveConsents = useCallback(
    async (consentsToSave: Record<ConsentType, boolean>) => {
      if (!currentUser) {
        // For non-authenticated users, store locally and hide the banner
        console.log('User not authenticated, storing consents locally');
        storeConsentsLocally(consentsToSave);
        setIsVisible(false);
        onConsentChange?.(consentsToSave);
        return;
      }

      // Additional authentication checks
      if (!(currentUser.id && isEmailVerified(currentUser))) {
        console.warn('User not properly authenticated:', {
          uid: currentUser.id,
          emailVerified: isEmailVerified(currentUser),
        });
        showError(
          'Authentication required',
          'Please ensure you are properly signed in before saving preferences.'
        );
        return;
      }

      setLoading(true);
      try {
        console.log('Starting to save consents for user:', currentUser.id);
        console.log('Consents to save:', consentsToSave);

        // Test Firebase connection first
        try {
          console.log('Testing Firebase connection...');
          // Simple test to see if we can access Firestore
          const testDoc = await gdprService.hasConsent(
            currentUser.id,
            'essential'
          );
          console.log(
            'Firebase connection test successful, existing consent check result:',
            testDoc
          );
        } catch (connectionError) {
          console.error('Firebase connection test failed:', connectionError);
          // Store preferences locally as fallback
          storeConsentsLocally(consentsToSave);
          showError(
            'Connection error',
            'Unable to connect to the server. Preferences saved locally. Please try again later.'
          );
          setIsVisible(false);
          onConsentChange?.(consentsToSave);
          return;
        }

        // Save each consent type individually to better handle errors
        const results: Array<{
          type: string;
          success: boolean;
          result?: unknown;
          error?: unknown;
        }> = [];
        for (const [type, granted] of Object.entries(consentsToSave)) {
          try {
            console.log(`Attempting to save consent for ${type}:`, granted);
            const result = await gdprService.saveConsent({
              userId: currentUser.id,
              consentType: type as ConsentType,
              consentVersion: '1.0',
              granted,
              ipAddress: '127.0.0.1', // In production, get real IP
              userAgent: navigator.userAgent,
            });
            console.log(`Successfully saved consent for ${type}:`, result);
            results.push({ type, success: true, result });
          } catch (error) {
            console.error(`Failed to save consent for ${type}:`, error);
            // Log more details about the error
            if (error instanceof Error) {
              console.error(`Error details for ${type}:`, {
                message: error.message,
                name: error.name,
                stack: error.stack,
              });
            }
            results.push({ type, success: false, error });
          }
        }

        // Check if all consents were saved successfully
        const failedConsents = results.filter((r) => !r.success);
        const successfulConsents = results.filter((r) => r.success);

        console.log('Consent save results:', {
          total: results.length,
          successful: successfulConsents.length,
          failed: failedConsents.length,
          failedTypes: failedConsents.map((r) => r.type),
        });

        if (failedConsents.length > 0) {
          console.warn('Some consents failed to save:', failedConsents);

          // Store preferences locally as fallback
          storeConsentsLocally(consentsToSave);

          // Track failed consents for retry
          setFailedConsents(failedConsents.map((r) => r.type));

          // If all consents failed, show a different message
          if (successfulConsents.length === 0) {
            showError(
              'Failed to save preferences',
              'All preferences failed to save. Preferences saved locally. Please check your connection and try again.'
            );
          } else {
            showError(
              'Partially saved preferences',
              `${successfulConsents.length} of ${results.length} preferences saved. Remaining preferences saved locally. Please try again.`
            );
          }

          // Still allow user to continue with their preferences
          setIsVisible(false);
          onConsentChange?.(consentsToSave);
          return;
        }

        // Clear any previous failed consents
        setFailedConsents([]);
        setRetryCount(0);

        showSuccess(
          'Cookie preferences saved',
          'Your privacy settings have been updated'
        );
        setIsVisible(false);
        onConsentChange?.(consentsToSave);
      } catch (error) {
        console.error('Failed to save preferences:', error);
        // Store preferences locally as fallback
        storeConsentsLocally(consentsToSave);
        showError(
          'Failed to save preferences',
          'Preferences saved locally. Please try again later.'
        );
        setIsVisible(false);
        onConsentChange?.(consentsToSave);
      } finally {
        setLoading(false);
      }
    },
    [
      currentUser,
      showError,
      showSuccess,
      onConsentChange, // Store preferences locally as fallback
      storeConsentsLocally,
    ]
  );
  const handleAcceptEssential = useCallback(() => {
    const essentialOnly = {
      essential: true,
      functional: false,
      analytics: false,
      marketing: false,
      third_party: false,
      data_processing: false,
      communication: false,
      cookies: false,
      privacy_policy: false,
      terms_of_service: false,
    };
    setConsents(essentialOnly);

    // Store locally first for immediate effect
    if (!currentUser) {
      console.log('User not authenticated, storing essential consents locally');
      storeConsentsLocally(essentialOnly);
      setIsVisible(false);
      onConsentChange?.(essentialOnly);
      return;
    }

    // For authenticated users, try to save to database
    handleSaveConsents(essentialOnly).catch((error) => {
      console.warn(
        'Failed to save essential consents to database, but allowing user to continue:',
        error
      );
      // Even if database save fails, allow user to continue with essential cookies
      setIsVisible(false);
      onConsentChange?.(essentialOnly);
    });
  }, [currentUser, handleSaveConsents, onConsentChange, storeConsentsLocally]);

  const handleAcceptAll = useCallback(() => {
    const allAccepted = {
      essential: true,
      functional: true,
      analytics: true,
      marketing: true,
      third_party: true,
      data_processing: true,
      communication: true,
      cookies: true,
      privacy_policy: true,
      terms_of_service: true,
    };
    setConsents(allAccepted);

    // Store locally first for immediate effect
    if (!currentUser) {
      console.log('User not authenticated, storing all consents locally');
      storeConsentsLocally(allAccepted);
      setIsVisible(false);
      onConsentChange?.(allAccepted);
      return;
    }

    // For authenticated users, try to save to database
    handleSaveConsents(allAccepted).catch((error) => {
      console.warn(
        'Failed to save all consents to database, but allowing user to continue:',
        error
      );
      // Even if database save fails, allow user to continue with all cookies
      setIsVisible(false);
      onConsentChange?.(allAccepted);
    });
  }, [currentUser, handleSaveConsents, onConsentChange, storeConsentsLocally]);

  // Retry saving failed consents
  const retryFailedConsents = useCallback(async () => {
    if (failedConsents.length === 0) {
      return;
    }

    setRetryCount((prev) => prev + 1);
    setLoading(true);

    try {
      // Only retry the failed consents
      const consentsToRetry: Partial<Record<ConsentType, boolean>> = {};
      failedConsents.forEach((type) => {
        consentsToRetry[type as ConsentType] = consents[type as ConsentType];
      });

      console.log('Retrying failed consents:', consentsToRetry);

      const results: Array<{
        type: string;
        success: boolean;
        result?: unknown;
        error?: unknown;
      }> = [];
      for (const [type, granted] of Object.entries(consentsToRetry)) {
        try {
          const result = await gdprService.saveConsent({
            userId: currentUser?.id || '',
            consentType: type as ConsentType,
            consentVersion: '1.0',
            granted,
            ipAddress: '127.0.0.1',
            userAgent: navigator.userAgent,
          });
          results.push({ type, success: true, result });
        } catch (error) {
          console.error(`Retry failed for consent ${type}:`, error);
          results.push({ type, success: false, error });
        }
      }

      const stillFailed = results.filter((r) => !r.success);
      if (stillFailed.length === 0) {
        // All retries succeeded
        setFailedConsents([]);
        showSuccess(
          'Preferences updated',
          'All preferences have been saved successfully'
        );
      } else {
        // Some still failed
        setFailedConsents(stillFailed.map((r) => r.type));
        showError(
          'Some preferences still failed',
          `${results.length - stillFailed.length} of ${results.length} retries succeeded. Please try again later.`
        );
      }
    } catch (error) {
      console.error('Retry operation failed:', error);
      showError('Retry failed', 'Please try again later');
    } finally {
      setLoading(false);
    }
  }, [currentUser, failedConsents, showError, showSuccess, consents]);

  const getConsentDescription = useCallback(
    (consentType: ConsentType): string => {
      if (consentType === 'essential') {
        return t(
          'gdpr.consent.essential.description',
          'Required for the website to function properly'
        );
      }
      if (consentType === 'functional') {
        return t(
          'gdpr.consent.functional.description',
          'Enhances user experience and functionality'
        );
      }
      if (consentType === 'analytics') {
        return t(
          'gdpr.consent.analytics.description',
          'Helps us understand how visitors use our website'
        );
      }
      if (consentType === 'marketing') {
        return t(
          'gdpr.consent.marketing.description',
          'Used to deliver personalized advertisements'
        );
      }
      if (consentType === 'third_party') {
        return t(
          'gdpr.consent.third_party.description',
          'Allows third-party services to function'
        );
      }
      if (consentType === 'data_processing') {
        return t(
          'gdpr.consent.data_processing.description',
          'Required for processing your data'
        );
      }
      if (consentType === 'communication') {
        return t(
          'gdpr.consent.communication.description',
          'Allows us to send you updates and notifications'
        );
      }
      if (consentType === 'cookies') {
        return t(
          'gdpr.consent.cookies.description',
          'General cookie consent for all non-essential cookies'
        );
      }
      if (consentType === 'privacy_policy') {
        return t(
          'gdpr.consent.privacy_policy.description',
          'Acceptance of our privacy policy'
        );
      }
      if (consentType === 'terms_of_service') {
        return t(
          'gdpr.consent.terms_of_service.description',
          'Acceptance of our terms of service'
        );
      }
      return '';
    },
    [t]
  );

  if (!isVisible) {
    return null;
  }

  return (
    <div
      className={`fixed right-0 bottom-0 left-0 z-50 border-primary-200 border-t bg-white shadow-lg ${className}`}
      data-cookie-banner
    >
      <div className="mx-auto max-w-7xl px-4 py-6">
        {/* Main Banner */}
        {!showDetails && (
          <div className="flex items-start justify-between">
            <div className="flex items-start gap-3">
              <Cookie className="mt-1 h-6 w-6 flex-shrink-0 text-primary-600" />
              <div className="flex-1">
                <h3 className="mb-2 font-semibold text-gray-900 text-lg">
                  {t(
                    'gdpr.cookieBanner.title',
                    'We use cookies to enhance your experience'
                  )}
                </h3>
                <p className="mb-4 text-gray-600">
                  {t(
                    'gdpr.cookieBanner.description',
                    'We use cookies and similar technologies to help personalize content, tailor and measure ads, and provide a better experience. By clicking "Accept All", you consent to our use of cookies.'
                  )}
                </p>
                <div className="flex flex-wrap gap-3">
                  <Button
                    onClick={handleAcceptEssential}
                    size="sm"
                    variant="outline"
                  >
                    {t('gdpr.cookieBanner.essentialOnly', 'Essential Only')}
                  </Button>
                  <Button onClick={handleAcceptAll} size="sm">
                    {t('gdpr.cookieBanner.acceptAll', 'Accept All')}
                  </Button>
                  <Button
                    onClick={() => setShowDetails(true)}
                    size="sm"
                    variant="outline"
                  >
                    <Settings className="mr-2 h-4 w-4" />
                    {t('gdpr.cookieBanner.customize', 'Customize')}
                  </Button>
                  {import.meta.env.DEV && (
                    <Button
                      onClick={() => {
                        console.log('=== DEBUG INFO ===');
                        console.log('Current user:', currentUser);
                        console.log('Is banner visible:', isVisible);
                        console.log('Current consents state:', consents);
                        console.log(
                          'Local storage keys:',
                          Object.keys(localStorage)
                        );
                        console.log(
                          'Cookie consents anonymous:',
                          localStorage.getItem('cookie_consents_anonymous')
                        );
                        if (currentUser) {
                          console.log(
                            'Cookie consents user:',
                            localStorage.getItem(
                              `cookie_consents_${currentUser.id}`
                            )
                          );
                        }

                        // Check all cookie consent keys
                        const cookieKeys = Object.keys(localStorage).filter(
                          (key) => key.startsWith('cookie_consents_')
                        );
                        console.log('All cookie consent keys:', cookieKeys);
                        cookieKeys.forEach((key) => {
                          console.log(`${key}:`, localStorage.getItem(key));
                        });

                        console.log('==================');
                      }}
                      size="sm"
                      variant="outline"
                    >
                      Debug
                    </Button>
                  )}
                </div>
              </div>
            </div>
            <button
              className="text-gray-400 transition-colors hover:text-gray-600"
              onClick={() => setIsVisible(false)}
              type="button"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        )}

        {/* Detailed Settings */}
        {showDetails && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-gray-900 text-lg">
                {t('gdpr.cookieBanner.detailedSettings', 'Cookie Preferences')}
              </h3>
              <button
                className="text-gray-400 transition-colors hover:text-gray-600"
                onClick={() => setShowDetails(false)}
                type="button"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <CookieBannerConsents
              consents={consents}
              failedConsents={failedConsents}
              getConsentDescription={getConsentDescription}
              onConsentChange={handleConsentChange}
            />

            <div className="flex items-center justify-between border-gray-200 border-t pt-4">
              <div className="text-gray-500 text-sm">
                {t('gdpr.cookieBanner.learnMore', 'Learn more about our')}{' '}
                <Link
                  className="text-primary-600 underline hover:text-primary-700"
                  to="/legal/privacy-policy"
                >
                  {t('gdpr.cookieBanner.privacyPolicy', 'Privacy Policy')}
                </Link>{' '}
                {t('gdpr.cookieBanner.and', 'and')}{' '}
                <Link
                  className="text-primary-600 underline hover:text-primary-700"
                  to="/legal/terms-of-service"
                >
                  {t('gdpr.cookieBanner.termsOfService', 'Terms of Service')}
                </Link>
                {failedConsents.length > 0 && (
                  <div className="mt-2 text-danger-600">
                    {t(
                      'gdpr.cookieBanner.failedSummary',
                      '{{count}} preferences failed to save',
                      { count: failedConsents.length }
                    )}
                  </div>
                )}
              </div>
              <div className="flex gap-3">
                <Button onClick={() => setShowDetails(false)} variant="outline">
                  {t('gdpr.cookieBanner.back', 'Back')}
                </Button>
                <Button
                  loading={loading}
                  onClick={() => handleSaveConsents(consents)}
                >
                  {t('gdpr.cookieBanner.savePreferences', 'Save Preferences')}
                </Button>
                {failedConsents.length > 0 && retryCount > 0 && (
                  <Button
                    onClick={retryFailedConsents}
                    size="sm"
                    variant="outline"
                  >
                    {t('gdpr.cookieBanner.retryFailed', 'Retry Failed')}
                  </Button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CookieBanner;
