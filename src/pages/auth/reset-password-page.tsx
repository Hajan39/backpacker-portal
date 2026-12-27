import { authService } from "@services/auth/auth-service";
import type { Session } from "@supabase/supabase-js";
import { useNavigate } from "@tanstack/react-router";
import { Button } from "@ui/button";
import { CheckCircle, Eye, EyeOff, KeyRound, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { getAuthErrorMessage } from "@/components/forms/auth/auth-error-messages";
import {
  MIN_PASSWORD_LENGTH,
  meetsPasswordRules,
} from "@/components/forms/auth/password-rules";
import { requestAuth } from "@/components/layout/auth-events";
import { SEOHead } from "@/components/seo/seo-head";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  confirmCode,
  getSecondStep,
} from "@/services/admin/second-step-service";
import { openEmailLink } from "@/services/auth/email-link";
import { supabase } from "@/settings/supabase";

const FAILED_LINK = /[?#&](code|error|error_code)=/;
const LINK_TIMEOUT_MS = 5000;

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
  const [account, setAccount] = useState("");
  // The app paired with the account. Supabase then wants its code too.
  const [factor, setFactor] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [linkExpired, setLinkExpired] = useState(false);

  useEffect(() => {
    if (sessionReady) {
      return;
    }
    const timeout = setTimeout(() => setLinkExpired(true), LINK_TIMEOUT_MS);
    return () => clearTimeout(timeout);
  }, [sessionReady]);

  useEffect(() => {
    // The client uses up the link by itself and then cleans the address. What
    // is left there means the link failed, even if somebody is signed in.
    const accept = (session: Session | null) => {
      const { search, hash } = window.location;
      if (FAILED_LINK.test(search) || FAILED_LINK.test(hash)) {
        setLinkExpired(true);
      } else if (session) {
        setAccount(session.user.email ?? "");
        setSessionReady(true);
      }
    };
    const { data: listener } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (event === "PASSWORD_RECOVERY" || event === "SIGNED_IN") {
          accept(session);
        }
      }
    );

    // The link may have been processed before this page was shown.
    void openEmailLink().then(async (link) => {
      if (link && !link.ok) {
        setLinkExpired(true);
        return;
      }
      const { data } = await supabase.auth.getSession();
      accept(data.session);
    });

    return () => {
      listener.subscription.unsubscribe();
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!meetsPasswordRules(password)) {
      setError(
        t(
          "auth.passwordRules",
          "At least 8 characters, including a lowercase letter (a–z), an uppercase letter (A–Z) and a number."
        )
      );
      return;
    }

    if (password !== confirmPassword) {
      setError(t("auth.passwordsDoNotMatch", "Passwords do not match"));
      return;
    }

    setLoading(true);
    try {
      if (factor) {
        await confirmCode(factor, code);
        setFactor(null);
      }
      const { error: updateError } = await authService.updatePassword(password);
      if (updateError?.code === "insufficient_aal") {
        setFactor((await getSecondStep()).factor);
      } else if (updateError) {
        setError(
          getAuthErrorMessage(
            updateError,
            t,
            t("auth.errors.passwordNotChanged")
          )
        );
      } else {
        setSuccess(true);
        setTimeout(() => navigate({ to: "/" }), 3000);
      }
    } catch (problem) {
      setCode("");
      setError(
        getAuthErrorMessage(problem, t, t("auth.errors.passwordNotChanged"))
      );
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center px-4">
        <div className="w-full max-w-md text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-success-soft">
            <CheckCircle className="h-8 w-8 text-success" />
          </div>
          <h1 className="mb-2 font-semibold text-2xl text-foreground">
            {t("auth.passwordResetSuccess", "Password Updated")}
          </h1>
          <p className="text-muted-foreground text-sm">
            {t(
              "auth.passwordResetSuccessDescription",
              "Your password has been updated. Redirecting..."
            )}
          </p>
        </div>
      </div>
    );
  }

  if (!sessionReady && linkExpired) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center px-4">
        <div className="w-full max-w-md space-y-4 text-center">
          <h1 className="font-semibold text-2xl text-foreground">
            {t("auth.resetLinkInvalidTitle", "Link expired or invalid")}
          </h1>
          <p className="text-muted-foreground text-sm">
            {t(
              "auth.resetLinkInvalidDescription",
              "This password reset link no longer works. Request a new one."
            )}
          </p>
          <Button onClick={() => requestAuth({ mode: "forgot-password" })}>
            {t("auth.requestNewLink", "Request a new link")}
          </Button>
        </div>
      </div>
    );
  }

  if (!sessionReady) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center px-4">
        <div className="text-center">
          <Loader2 className="mx-auto mb-4 h-8 w-8 animate-spin text-accent" />
          <h1 className="font-semibold text-2xl text-foreground">
            {t("auth.resetPasswordTitle", "Reset password")}
          </h1>
          <output className="mt-2 block text-muted-foreground text-sm">
            {t("auth.verifyingResetLink", "Verifying reset link...")}
          </output>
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
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-accent-soft">
            <KeyRound className="h-6 w-6 text-accent" />
          </div>
          <h1 className="font-semibold text-2xl text-foreground">
            {t("auth.setNewPassword", "Set New Password")}
          </h1>
          <p className="mt-2 text-muted-foreground text-sm">
            {t(
              "auth.setNewPasswordDescription",
              "Enter your new password below."
            )}
          </p>
          <p className="wrap-anywhere mt-2 font-medium text-foreground">
            {account}
          </p>
        </div>

        {error && (
          <div
            className="rounded-md border border-danger-line bg-danger-soft p-3"
            role="alert"
          >
            <p className="text-danger text-sm">{error}</p>
          </div>
        )}

        <form className="space-y-4" onSubmit={handleSubmit}>
          <div>
            <label
              className="mb-1 block font-medium text-foreground text-sm"
              htmlFor="password"
            >
              {t("auth.newPassword", "New Password")}
            </label>
            <div className="relative">
              <input
                aria-describedby="password-rules"
                autoComplete="new-password"
                className="w-full rounded-md border border-input px-3 py-2 pr-10 text-base focus:border-accent focus:outline-none focus:ring-1 focus:ring-ring md:text-sm"
                id="password"
                minLength={MIN_PASSWORD_LENGTH}
                onChange={(e) => setPassword(e.target.value)}
                required
                type={showPassword ? "text" : "password"}
                value={password}
              />
              <button
                aria-label={t("auth.togglePasswordVisibility", "Show password")}
                aria-pressed={showPassword}
                className="absolute inset-y-0 right-0 flex items-center pr-3 text-muted-foreground hover:text-muted-foreground"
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
            <p
              className="mt-1 text-muted-foreground text-sm"
              id="password-rules"
            >
              {t(
                "auth.passwordRules",
                "At least 8 characters, including a lowercase letter (a–z), an uppercase letter (A–Z) and a number."
              )}
            </p>
          </div>

          <div>
            <label
              className="mb-1 block font-medium text-foreground text-sm"
              htmlFor="confirmPassword"
            >
              {t("auth.confirmPassword", "Confirm Password")}
            </label>
            <input
              autoComplete="new-password"
              className="w-full rounded-md border border-input px-3 py-2 text-base focus:border-accent focus:outline-none focus:ring-1 focus:ring-ring md:text-sm"
              id="confirmPassword"
              minLength={MIN_PASSWORD_LENGTH}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              type={showPassword ? "text" : "password"}
              value={confirmPassword}
            />
          </div>

          {factor && (
            <div className="space-y-1">
              <Label htmlFor="second-step">{t("auth.secondStepCode")}</Label>
              <Input
                autoComplete="one-time-code"
                autoFocus
                id="second-step"
                inputMode="numeric"
                maxLength={6}
                onChange={(e) => setCode(e.target.value)}
                pattern="[0-9]{6}"
                required
                value={code}
              />
            </div>
          )}

          <Button className="w-full" disabled={loading} type="submit">
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {t("auth.updatePassword", "Update Password")}
          </Button>
        </form>
      </div>
    </div>
  );
};

export default ResetPasswordPage;
