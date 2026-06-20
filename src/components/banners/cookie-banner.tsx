import { Link, useNavigate } from "@tanstack/react-router";
import { Button } from "@ui/button";
import { Cookie, X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/contexts/auth/auth-context";
import { analyticsService } from "@/services/analytics/analytics-service";
import { gdprService } from "@/services/gdpr/gdpr-service";

const CookieBanner: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { currentUser: _currentUser } = useAuth();
  const [isVisible, setIsVisible] = useState(false);
  const [loading, setLoading] = useState(true);

  // Re-check consent whenever auth state changes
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
      className="fixed right-0 bottom-20 left-0 z-50 border-primary-200 border-t bg-white shadow-lg sm:right-6 sm:bottom-6 sm:left-auto sm:w-full sm:max-w-md sm:rounded-lg sm:border sm:border-gray-200 sm:shadow-xl lg:bottom-6"
      data-cookie-banner
    >
      <div className="p-4 sm:p-5">
        <div className="mb-3 flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <Cookie className="mt-0.5 h-5 w-5 shrink-0 text-primary-600" />
            <div className="flex-1">
              <h3 className="mb-1.5 font-semibold text-base text-gray-900">
                {t(
                  "gdpr.cookieBanner.title",
                  "We use cookies to enhance your experience"
                )}
              </h3>
              <p className="mb-3 text-gray-600 text-sm leading-relaxed">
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
            </div>
          </div>
          <button
            aria-label="Dismiss cookie banner"
            className="shrink-0 touch-manipulation rounded-md p-2 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600"
            onClick={handleDismiss}
            type="button"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="flex flex-row items-center gap-2">
          <Button className="flex-1" onClick={handleAcceptAll} size="sm">
            {t("gdpr.cookieBanner.acceptAll", "Accept All")}
          </Button>
          <Button
            className="flex-1"
            onClick={handleAcceptEssential}
            size="sm"
            variant="outline"
          >
            {t("gdpr.cookieBanner.acceptEssential", "Essential Only")}
          </Button>
          <button
            className="shrink-0 text-primary-600 text-xs hover:text-primary-700 hover:underline"
            onClick={handleCustomize}
            type="button"
          >
            {t("gdpr.cookieBanner.customize", "Customize")}
          </button>
        </div>
      </div>
    </div>
  );
};

export default CookieBanner;
