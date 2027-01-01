import { useAuth } from "@contexts/auth/auth-context";
import { Button } from "@ui/button";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Notice } from "@/components/common/notice";
import { cn } from "@/lib/utils";
import { isEmailVerified } from "@/utils/user-utils";
import { getAuthErrorMessage } from "./auth-error-messages";
import { CaptchaSlot } from "./captcha-slot";

type EmailVerificationBannerProps = {
  className?: string;
};

const EmailVerificationBanner: React.FC<EmailVerificationBannerProps> = ({
  className,
}) => {
  const { t } = useTranslation();
  const { currentUser } = useAuth();
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{
    text: string;
    ok: boolean;
  } | null>(null);

  // Prevent state updates after unmount (avoids unhandled rejections in tests)
  const isMountedRef = useRef(true);
  useEffect(
    () => () => {
      isMountedRef.current = false;
    },
    []
  );

  // Don't show if user is not logged in or email is already verified
  if (!currentUser || isEmailVerified(currentUser)) {
    return null;
  }

  const handleResendVerification = async () => {
    if (!isMountedRef.current) {
      return;
    }
    setLoading(true);
    setMessage(null);

    try {
      // Import authService here to avoid circular dependency
      const { authService } = await import("@/services/auth/auth-service");
      const { error } = await authService.resendEmailVerification(
        currentUser.email || ""
      );
      if (error) {
        throw error;
      }
      if (isMountedRef.current) {
        setMessage({ ok: true, text: t("auth.verificationEmailSent") });
      }
    } catch (error) {
      if (!isMountedRef.current) {
        return;
      }
      setMessage({
        ok: false,
        text: getAuthErrorMessage(error, t, t("auth.verificationEmailError")),
      });
    } finally {
      if (isMountedRef.current) {
        setLoading(false);
      }
    }
  };

  const handleRefreshUser = async () => {
    if (!isMountedRef.current) {
      return;
    }
    setLoading(true);
    try {
      // Import supabase to get fresh user data
      const { supabase } = await import("@/settings/supabase");
      await supabase.auth.getUser();
      // Force re-render by reloading the page
      // Use window.location.reload() only if window is available (not in test environment)
      if (typeof window !== "undefined") {
        window.location.reload();
      }
    } catch (error) {
      console.error("Failed to reload user:", error);
    } finally {
      if (isMountedRef.current) {
        setLoading(false);
      }
    }
  };

  return (
    <Notice
      className={cn(
        "flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-0 pt-0",
        className
      )}
      tone="warning"
    >
      <div className="min-w-0 sm:flex-1">
        <h3 className="font-semibold">{t("auth.verifyEmailTitle")}</h3>
        <p className="max-sm:sr-only">{t("auth.verifyEmailDescription")}</p>
      </div>

      {message && (
        <output
          className={`order-last block w-full pb-1 text-sm ${
            message.ok ? "text-success" : "text-danger"
          }`}
        >
          {message.text}
        </output>
      )}

      <CaptchaSlot />
      <div className="flex flex-wrap gap-2">
        <Button
          className="h-8 px-3 py-1 text-xs max-sm:px-2"
          loading={loading}
          onClick={handleResendVerification}
          variant="outline"
        >
          {t("auth.resendVerificationEmail")}
        </Button>

        <Button
          className="h-8 px-3 py-1 text-xs max-sm:hidden"
          loading={loading}
          onClick={handleRefreshUser}
          variant="outline"
        >
          {t("auth.refreshStatus")}
        </Button>
      </div>
    </Notice>
  );
};

export default EmailVerificationBanner;
