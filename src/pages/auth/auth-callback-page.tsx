import { useNavigate, useRouter } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { LoadingSpinner } from "@/components/common/loading-spinner";
import {
  readAuthNext,
  requestAuth,
  storeAuthNext,
} from "@/components/layout/auth-events";
import { SEOHead } from "@/components/seo/seo-head";
import { Button } from "@/components/ui/button";
import { trackStep } from "@/services/analytics/steps";
import { openEmailLink } from "@/services/auth/email-link";
import { openGoogleAnswer } from "@/services/auth/google-sign-in";
import { takeGoogleStart } from "@/services/auth/google-start";
import { supabase } from "@/settings/supabase";
import { getSafeNextPath } from "@/utils/auth-guards";

const REDIRECT_AFTER_MS = 3000;
const NEW_ACCOUNT_MS = 5 * 60 * 1000;

const AuthCallbackPage: React.FC = () => {
  const navigate = useNavigate();
  const router = useRouter();
  const { t } = useTranslation();
  const [error, setError] = useState(false);
  const [notice, setNotice] = useState<"confirmed" | "used" | null>(null);

  useEffect(() => {
    // Return to the page that asked for sign-in, if any
    const finishSignIn = () => {
      const next = getSafeNextPath(readAuthNext());
      storeAuthNext(null);
      if (next) {
        router.history.push(next);
      } else {
        navigate({ to: "/" });
      }
    };

    // Handle the OAuth callback
    const handleCallback = async () => {
      try {
        // Check for error in URL params
        const params = new URLSearchParams(window.location.search);
        const errorParam = params.get("error");
        const errorDescription = params.get("error_description");

        if (errorParam) {
          console.error("OAuth error:", errorParam, errorDescription);
          setError(true);
          setTimeout(() => navigate({ to: "/" }), REDIRECT_AFTER_MS);
          return;
        }

        const google = await openGoogleAnswer();
        if (google && !google.ok) {
          setError(true);
          setTimeout(() => navigate({ to: "/" }), REDIRECT_AFTER_MS);
          return;
        }

        const link = await openEmailLink();
        const fromGoogle = takeGoogleStart();

        // The client exchanges the code in the address by itself, once.
        // This waits for it; a second exchange would always fail.
        const { data: sessionData, error: sessionError } =
          await supabase.auth.getSession();

        if (sessionError) {
          console.error("Error getting session:", sessionError);
          setError(true);
          setTimeout(() => navigate({ to: "/" }), REDIRECT_AFTER_MS);
          return;
        }

        if (sessionData.session) {
          const { user } = sessionData.session;
          // The link in the verification e-mail leads here too.
          if (user.app_metadata.provider === "google") {
            const isNew =
              Date.now() - Date.parse(user.created_at) < NEW_ACCOUNT_MS;
            trackStep(isNew ? "sign_up" : "login", { method: "google" });
          }
          finishSignIn();
        } else {
          if (link) {
            setNotice("used");
            return;
          }
          // A code from an e-mail is given only after the address was
          // confirmed. Without a session it was opened in another browser than
          // the one that asked.
          if (params.has("code") && !fromGoogle) {
            setNotice("confirmed");
            return;
          }
          setError(true);
          setTimeout(() => navigate({ to: "/" }), REDIRECT_AFTER_MS);
        }
      } catch (error) {
        console.error("Error handling OAuth callback:", error);
        setError(true);
        setTimeout(() => navigate({ to: "/" }), REDIRECT_AFTER_MS);
      }
    };

    handleCallback();
  }, [navigate, router]);

  if (notice) {
    return (
      <div className="flex justify-center px-4 py-24">
        <SEOHead
          description="Link from an e-mail."
          noIndex={true}
          title="Link from an e-mail"
        />
        <div className="w-full max-w-md space-y-4 text-center">
          <h1 className="font-semibold text-2xl text-foreground">
            {notice === "used"
              ? t("auth.resetLinkInvalidTitle")
              : t("auth.callback.confirmedTitle")}
          </h1>
          <p className="text-muted-foreground">
            {notice === "used"
              ? t("auth.callback.usedHint")
              : t("auth.callback.confirmedHint")}
          </p>
          <Button onClick={() => requestAuth({ mode: "login" })}>
            {t("auth.signIn")}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex justify-center px-4 py-24">
      <SEOHead
        description="Authentication in progress."
        noIndex={true}
        title="Signing in..."
      />
      <div className="text-center">
        {error ? (
          <>
            <div className="mb-4 text-danger">
              <svg
                className="mx-auto h-12 w-12"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <title>Error Icon</title>
                <path
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                />
              </svg>
            </div>
            <p className="mb-2 font-medium text-danger">
              {t("auth.callback.error", "Authentication Error")}
            </p>
            <p className="mt-4 text-muted-foreground text-sm">
              {t("auth.callback.redirecting", {
                seconds: REDIRECT_AFTER_MS / 1000,
              })}
            </p>
          </>
        ) : (
          <>
            <LoadingSpinner className="mx-auto mb-4" />
            <p className="text-muted-foreground">
              {t("auth.callback.completing", "Completing sign in...")}
            </p>
          </>
        )}
      </div>
    </div>
  );
};

export default AuthCallbackPage;
