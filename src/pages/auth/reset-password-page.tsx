import { authService } from "@services/auth/auth-service";
import { useNavigate } from "@tanstack/react-router";
import { Button } from "@ui/button";
import { CheckCircle, Eye, EyeOff, KeyRound, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { SEOHead } from "@/components/seo/seo-head";
import { supabase } from "@/settings/supabase";

const ResetPasswordPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [sessionReady, setSessionReady] = useState(false);

  useEffect(() => {
    const { data: listener } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (event === "PASSWORD_RECOVERY" && session) {
          setSessionReady(true);
        } else if (event === "SIGNED_IN" && session) {
          // Supabase may fire SIGNED_IN instead on some flows
          setSessionReady(true);
        }
      }
    );

    // Also check if session already exists (e.g. tokens were auto-exchanged)
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) {
        setSessionReady(true);
      }
    });

    return () => {
      listener.subscription.unsubscribe();
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password.length < 6) {
      setError(
        t("auth.passwordTooShort", "Password must be at least 6 characters")
      );
      return;
    }

    if (password !== confirmPassword) {
      setError(t("auth.passwordsDoNotMatch", "Passwords do not match"));
      return;
    }

    setLoading(true);
    try {
      const { error: updateError } = await authService.updatePassword(password);
      if (updateError) {
        setError(updateError.message);
      } else {
        setSuccess(true);
        setTimeout(() => navigate({ to: "/" }), 3000);
      }
    } catch {
      setError(t("auth.passwordResetError", "Failed to reset password"));
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center px-4">
        <div className="w-full max-w-md text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-green-100">
            <CheckCircle className="h-8 w-8 text-green-600" />
          </div>
          <h2 className="mb-2 font-bold text-2xl text-gray-900">
            {t("auth.passwordResetSuccess", "Password Updated")}
          </h2>
          <p className="text-gray-600 text-sm">
            {t(
              "auth.passwordResetSuccessDescription",
              "Your password has been updated. Redirecting..."
            )}
          </p>
        </div>
      </div>
    );
  }

  if (!sessionReady) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center px-4">
        <div className="text-center">
          <Loader2 className="mx-auto mb-4 h-8 w-8 animate-spin text-amber-500" />
          <p className="text-gray-600 text-sm">
            {t("auth.verifyingResetLink", "Verifying reset link...")}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-[60vh] items-center justify-center px-4">
      <SEOHead
        description="Set a new password for your account."
        noIndex={true}
        title="Reset Password"
      />
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-amber-100">
            <KeyRound className="h-6 w-6 text-amber-600" />
          </div>
          <h2 className="font-bold text-2xl text-gray-900">
            {t("auth.setNewPassword", "Set New Password")}
          </h2>
          <p className="mt-2 text-gray-600 text-sm">
            {t(
              "auth.setNewPasswordDescription",
              "Enter your new password below."
            )}
          </p>
        </div>

        {error && (
          <div className="rounded-md border border-red-200 bg-red-50 p-3">
            <p className="text-red-800 text-sm">{error}</p>
          </div>
        )}

        <form className="space-y-4" onSubmit={handleSubmit}>
          <div>
            <label
              className="mb-1 block font-medium text-gray-700 text-sm"
              htmlFor="password"
            >
              {t("auth.newPassword", "New Password")}
            </label>
            <div className="relative">
              <input
                autoComplete="new-password"
                className="w-full rounded-md border border-gray-300 px-3 py-2 pr-10 text-sm focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
                id="password"
                minLength={6}
                onChange={(e) => setPassword(e.target.value)}
                required
                type={showPassword ? "text" : "password"}
                value={password}
              />
              <button
                className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400 hover:text-gray-600"
                onClick={() => setShowPassword(!showPassword)}
                type="button"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          <div>
            <label
              className="mb-1 block font-medium text-gray-700 text-sm"
              htmlFor="confirmPassword"
            >
              {t("auth.confirmPassword", "Confirm Password")}
            </label>
            <input
              autoComplete="new-password"
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
              id="confirmPassword"
              minLength={6}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              type={showPassword ? "text" : "password"}
              value={confirmPassword}
            />
          </div>

          <Button
            className="w-full"
            disabled={loading}
            type="submit"
            variant="amber"
          >
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {t("auth.updatePassword", "Update Password")}
          </Button>
        </form>
      </div>
    </div>
  );
};

export default ResetPasswordPage;
