import { useNavigate, useRouter } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { LoadingSpinner } from "@/components/common/loading-spinner";
import { readAuthNext, storeAuthNext } from "@/components/layout/auth-events";
import { SEOHead } from "@/components/seo/seo-head";
import { supabase } from "@/settings/supabase";
import { getSafeNextPath } from "@/utils/auth-guards";

const AuthCallbackPage: React.FC = () => {
  const navigate = useNavigate();
  const router = useRouter();
  const { t } = useTranslation();
  const [error, setError] = useState<string | null>(null);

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
          setError(errorDescription || errorParam);
          setTimeout(() => navigate({ to: "/" }), 3000);
          return;
        }

        // Exchange code for session (for OAuth flow)
        const code = params.get("code");
        if (code) {
          const { data, error: exchangeError } =
            await supabase.auth.exchangeCodeForSession(code);

          if (exchangeError) {
            console.error("Error exchanging code:", exchangeError);
            setError(exchangeError.message);
            setTimeout(() => navigate({ to: "/" }), 3000);
            return;
          }

          if (data.session) {
            finishSignIn();
            return;
          }
        }

        // Fallback: try to get existing session
        const { data: sessionData, error: sessionError } =
          await supabase.auth.getSession();

        if (sessionError) {
          console.error("Error getting session:", sessionError);
          setError(sessionError.message);
          setTimeout(() => navigate({ to: "/" }), 3000);
          return;
        }

        if (sessionData.session) {
          finishSignIn();
        } else {
          console.warn("No session found after OAuth callback");
          setError("No session found");
          setTimeout(() => navigate({ to: "/" }), 3000);
        }
      } catch (error) {
        console.error("Error handling OAuth callback:", error);
        setError(error instanceof Error ? error.message : "Unknown error");
        setTimeout(() => navigate({ to: "/" }), 3000);
      }
    };

    handleCallback();
  }, [navigate, router]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50">
      <SEOHead
        description="Authentication in progress."
        noIndex={true}
        title="Signing in..."
      />
      <div className="text-center">
        {error ? (
          <>
            <div className="mb-4 text-red-600">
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
            <p className="mb-2 font-medium text-red-600">
              {t("auth.callback.error", "Authentication Error")}
            </p>
            <p className="text-gray-600 text-sm">{error}</p>
            <p className="mt-4 text-gray-500 text-sm">
              {t("auth.callback.redirecting", "Redirecting to home...")}
            </p>
          </>
        ) : (
          <>
            <LoadingSpinner className="mx-auto mb-4" />
            <p className="text-gray-600">
              {t("auth.callback.completing", "Completing sign in...")}
            </p>
          </>
        )}
      </div>
    </div>
  );
};

export default AuthCallbackPage;
