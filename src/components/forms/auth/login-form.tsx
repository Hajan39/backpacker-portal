import { useAuth } from "@contexts/auth/auth-context";
import { useAuthThrottling } from "@hooks/use-auth-throttling";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { DataNote } from "@/components/common/data-note";
import { Notice } from "@/components/common/notice";
import { useAppForm } from "@/components/forms/form-context";
import { Button } from "@/components/ui/button";
import {
  canUsePasskeys,
  isCancelled,
  signInWithPasskey,
} from "@/services/auth/passkey-service";
import { hasGoogleSignIn } from "@/settings/platform";
import { getAuthErrorMessage } from "./auth-error-messages";
import { AuthTitle } from "./auth-heading";
import { CaptchaSlot } from "./captcha-slot";
import { GoogleHint } from "./google-hint";
import { GoogleOption } from "./google-option";

type LoginFormProps = {
  onToggleMode: () => void;
  onSuccess?: () => void;
  onForgotPassword?: () => void;
  onCode?: () => void;
};

const LoginForm: React.FC<LoginFormProps> = ({
  onToggleMode,
  onSuccess,
  onForgotPassword,
  onCode,
}) => {
  const { t } = useTranslation();
  const { signIn, signInWithGoogle } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>("");

  const signInFailed = () => t("auth.errors.signInFailed", "Failed to sign in");
  const googleFailed = () =>
    t("auth.errors.googleSignInFailed", "Failed to sign in with Google");

  const {
    canAttempt,
    recordAttempt,
    isBlocked,
    remainingAttempts,
    formatTimeRemaining,
  } = useAuthThrottling();

  const WARNING_THRESHOLD = 5;

  // Update countdown timer
  useEffect(() => {
    if (!isBlocked) {
      return;
    }

    const REFRESH_INTERVAL_MS = 1000;
    const interval = setInterval(() => {
      // Force re-render to update timer
      setLoading(false);
    }, REFRESH_INTERVAL_MS);

    return () => clearInterval(interval);
  }, [isBlocked]);

  const form = useAppForm({
    defaultValues: {
      email: "",
      password: "",
    },
    onSubmit: async ({ value }) => {
      if (!canAttempt()) {
        setError(t("auth.tooManyAttempts"));
        return;
      }

      setLoading(true);
      setError("");

      try {
        const { error: signInError } = await signIn(
          value.email,
          value.password
        );

        if (signInError) {
          recordAttempt();
          setError(getAuthErrorMessage(signInError, t, signInFailed()));
          return; // Don't call onSuccess if there's an error
        }

        // Only call onSuccess if sign in was successful
        onSuccess?.();
      } catch (err: unknown) {
        recordAttempt();
        setError(getAuthErrorMessage(err, t, signInFailed()));
      } finally {
        setLoading(false);
      }
    },
  });

  const handlePasskey = async () => {
    if (!canAttempt()) {
      setError(t("auth.tooManyAttempts"));
      return;
    }
    setLoading(true);
    setError("");
    try {
      const { error: problem } = await signInWithPasskey();
      if (!problem) {
        onSuccess?.();
      } else if (isCancelled(problem)) {
        // Nothing was guessed, so it is no attempt.
        setError(t("auth.passkey.none"));
      } else {
        recordAttempt();
        setError(getAuthErrorMessage(problem, t, t("auth.passkey.failed")));
      }
    } catch (err: unknown) {
      setError(getAuthErrorMessage(err, t, t("auth.passkey.failed")));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    if (!canAttempt()) {
      setError(t("auth.tooManyAttempts"));
      return;
    }

    setLoading(true);
    setError("");

    try {
      const { error: signInError } = await signInWithGoogle();

      if (signInError) {
        recordAttempt();
        setError(getAuthErrorMessage(signInError, t, googleFailed()));
        return; // Don't call onSuccess if there's an error
      }

      // Only call onSuccess if sign in was successful
      onSuccess?.();
    } catch (err: unknown) {
      recordAttempt();
      setError(getAuthErrorMessage(err, t, googleFailed()));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md space-y-6">
      <div className="text-center">
        <AuthTitle className="font-bold text-2xl text-primary">
          {t("auth.signIn")}
        </AuthTitle>
      </div>

      {error && (
        <Notice role="alert" tone="danger">
          {error}
        </Notice>
      )}

      {/* Throttling Warning */}
      {isBlocked && (
        <Notice tone="warning">
          {t("auth.tooManyAttempts")}{" "}
          {t("auth.tryAgainIn", { time: formatTimeRemaining() })}
        </Notice>
      )}

      {/* Remaining Attempts */}
      {!isBlocked && remainingAttempts < WARNING_THRESHOLD && (
        <Notice tone="info">
          {t("auth.remainingAttempts", { count: remainingAttempts })}
        </Notice>
      )}

      {hasGoogleSignIn() && (
        <GoogleOption disabled={loading} onClick={handleGoogleSignIn}>
          {canUsePasskeys() && (
            <Button
              className="h-11 w-full"
              disabled={loading}
              onClick={handlePasskey}
              type="button"
              variant="outline"
            >
              {t("auth.passkey.signIn")}
            </Button>
          )}
        </GoogleOption>
      )}

      <form
        className="space-y-4"
        data-testid="login-form"
        onSubmit={(e) => {
          e.preventDefault();
          e.stopPropagation();
          form.handleSubmit();
        }}
      >
        <form.AppField name="email">
          {(field) => (
            <field.TextField
              autoComplete="email"
              help="auth.email"
              label={t("auth.email")}
              name="email"
              placeholder={t("auth.emailPlaceholder")}
              required
              type="email"
            />
          )}
        </form.AppField>

        <form.AppField name="password">
          {(field) => (
            <field.TextField
              autoComplete="current-password"
              help="auth.password"
              label={t("auth.password")}
              name="password"
              placeholder={t("auth.passwordPlaceholder")}
              required
              type="password"
            />
          )}
        </form.AppField>

        <CaptchaSlot />

        <form.SubmitButton
          className="w-full"
          data-testid="login-submit"
          loading={loading}
        >
          {t("auth.signIn")}
        </form.SubmitButton>

        <form.CancelButton className="w-full" onClick={onCode}>
          {t("auth.code.start")}
        </form.CancelButton>

        {/* Forgot Password Link */}
        <div className="text-center">
          <form.Button
            className="text-primary text-sm hover:text-primary"
            onClick={onForgotPassword}
            type="button"
          >
            {t("auth.forgotPassword")}
          </form.Button>
        </div>
      </form>

      {!hasGoogleSignIn() && <GoogleHint />}

      {/* The first sign-in with Google creates the account. */}
      <DataNote className="text-center" withTerms>
        {t("auth.accountNote")}
      </DataNote>

      <div className="text-center">
        <form.Button
          className="text-primary text-sm hover:text-primary"
          onClick={onToggleMode}
          type="button"
        >
          {t("auth.noAccount")} {t("auth.signUp")}
        </form.Button>
      </div>
    </div>
  );
};

export default LoginForm;
