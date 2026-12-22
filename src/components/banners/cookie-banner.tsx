import { Link } from "@tanstack/react-router";
import { Button } from "@ui/button";
import { X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/contexts/auth/auth-context";
import { analyticsService } from "@/services/analytics/analytics-service";
import { type CookieConsents, gdprService } from "@/services/gdpr/gdpr-service";
import { CookiePreferences } from "./cookie-preferences";

const CookieBanner: React.FC = () => {
  const { t } = useTranslation();
  const { currentUser: _currentUser } = useAuth();
  const [isVisible, setIsVisible] = useState(false);
  const [loading, setLoading] = useState(true);
  const [showPreferences, setShowPreferences] = useState(false);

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

  const handleSavePreferences = useCallback(
    async (consents: CookieConsents): Promise<void> => {
      try {
        await gdprService.saveConsent(consents);
        analyticsService.updateConsent(consents.analytics);
        setIsVisible(false);
      } catch (error) {
        console.error("Failed to save cookie consent:", error);
      }
    },
    []
  );

  const handleDismiss = useCallback(() => {
    setIsVisible(false);
  }, []);

  if (!isVisible || loading) {
    return null;
  }

  return (
    <div
      className="fixed inset-x-2 bottom-[calc(var(--bottom-nav-height)+var(--apply-bar-height)+env(safe-area-inset-bottom)+0.5rem)] z-50 max-h-[70dvh] overflow-y-auto rounded-2xl border border-slate-200/70 bg-white p-3 shadow-lg sm:right-6 sm:left-auto sm:w-96 sm:p-4 lg:bottom-6"
      data-cookie-banner
    >
      <button
        aria-label={t("gdpr.cookieBanner.dismiss", "Dismiss cookie banner")}
        className="absolute top-1 right-1 touch-manipulation rounded-full p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
        onClick={handleDismiss}
        type="button"
      >
        <X className="h-4 w-4" />
      </button>
      <p className="mb-2.5 pr-7 text-slate-600 text-xs leading-5 sm:text-sm">
        {t(
          "gdpr.cookieBanner.shortDescription",
          "We use cookies to improve your experience."
        )}{" "}
        <Link
          className="inline-flex min-h-6 items-center whitespace-nowrap px-1 text-slate-600 underline hover:text-primary-900"
          to="/legal/privacy-policy"
        >
          {t("gdpr.cookieBanner.privacyPolicy", "Privacy Policy")}
        </Link>
        {" · "}
        <button
          aria-expanded={showPreferences}
          className="inline-flex min-h-6 items-center whitespace-nowrap px-1 font-medium text-primary-900 underline hover:text-primary-700"
          onClick={() => setShowPreferences((value) => !value)}
          type="button"
        >
          {t("gdpr.cookieBanner.customize", "Customize")}
        </button>
      </p>
      {showPreferences && <CookiePreferences onSave={handleSavePreferences} />}
      <div className="grid grid-cols-2 gap-2">
        <Button
          className="h-10 rounded-xl bg-primary-900 hover:bg-primary-950"
          onClick={handleAcceptAll}
          size="sm"
        >
          {t("gdpr.cookieBanner.acceptAll", "Accept all")}
        </Button>
        <Button
          className="h-10 rounded-xl"
          onClick={handleAcceptEssential}
          size="sm"
          variant="outline"
        >
          {t("gdpr.cookieBanner.acceptEssential", "Essential only")}
        </Button>
      </div>
    </div>
  );
};

export default CookieBanner;
