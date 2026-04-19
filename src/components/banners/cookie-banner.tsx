import { Link, useNavigate } from "@tanstack/react-router";
import { Button } from "@ui/button";
import { Cookie, X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { analyticsService } from "@/services/analytics/analytics-service";
import { gdprService } from "@/services/gdpr/gdpr-service";

const CookieBanner: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [isVisible, setIsVisible] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkConsent = async (): Promise<void> => {
      try {
        const consent = await gdprService.getConsent();

        // If user has already given consent, don't show banner
        if (consent) {
          setIsVisible(false);
        } else {
          setIsVisible(true);
        }
      } catch (error) {
        console.error("Failed to check cookie consent:", error);
        setIsVisible(true);
      } finally {
        setLoading(false);
      }
    };

    checkConsent();
  }, []);

  const handleAcceptAll = useCallback(async (): Promise<void> => {
    try {
      // Accept all cookie types
      await gdprService.saveConsent({
        essential: true,
        functional: true,
        analytics: true,
        marketing: true,
      });

      // Update analytics consent
      analyticsService.updateConsent(true);

      setIsVisible(false);
    } catch (error) {
      console.error("Failed to save cookie consent:", error);
    }
  }, []);

  const handleAcceptEssential = useCallback(async (): Promise<void> => {
    try {
      // Accept only essential cookies
      await gdprService.saveConsent({
        essential: true,
        functional: false,
        analytics: false,
        marketing: false,
      });

      // Update analytics consent (disabled)
      analyticsService.updateConsent(false);

      setIsVisible(false);
    } catch (error) {
      console.error("Failed to save cookie consent:", error);
    }
  }, []);

  const handleCustomize = useCallback((): void => {
    // Navigate to settings page where user can customize cookie preferences
    navigate({ to: "/me/settings" });
    setIsVisible(false);
  }, [navigate]);

  const handleDismiss = useCallback(() => {
    setIsVisible(false);
  }, []);

  if (!isVisible || loading) {
    return null;
  }

  return (
    <div
      className="fixed right-0 bottom-20 left-0 z-50 border-primary-200 border-t bg-white shadow-lg lg:bottom-0"
      data-cookie-banner
    >
      <div className="mx-auto max-w-7xl px-4 py-6">
        <div className="flex items-start justify-between">
          <div className="flex items-start gap-3">
            <Cookie className="mt-1 h-6 w-6 shrink-0 text-primary-600" />
            <div className="flex-1">
              <h3 className="mb-2 font-semibold text-gray-900 text-lg">
                {t(
                  "gdpr.cookieBanner.title",
                  "We use cookies to enhance your experience"
                )}
              </h3>
              <p className="mb-4 text-gray-600">
                {t(
                  "gdpr.cookieBanner.description",
                  'We use cookies to help personalize content and provide a better experience. By clicking "Accept All", you consent to our use of cookies.'
                )}{" "}
                <Link
                  className="text-primary-600 underline hover:text-primary-700"
                  to="/legal/privacy-policy"
                >
                  {t("gdpr.cookieBanner.privacyPolicy", "Privacy Policy")}
                </Link>
              </p>
              <div className="flex flex-wrap gap-3">
                <Button onClick={handleAcceptAll} size="sm">
                  {t("gdpr.cookieBanner.acceptAll", "Accept All")}
                </Button>
                <Button
                  onClick={handleAcceptEssential}
                  size="sm"
                  variant="outline"
                >
                  {t("gdpr.cookieBanner.acceptEssential", "Essential Only")}
                </Button>
                <Button onClick={handleCustomize} size="sm" variant="ghost">
                  {t("gdpr.cookieBanner.customize", "Customize")}
                </Button>
              </div>
            </div>
          </div>
          <button
            aria-label="Dismiss cookie banner"
            className="text-gray-400 transition-colors hover:text-gray-600"
            onClick={handleDismiss}
            type="button"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default CookieBanner;
