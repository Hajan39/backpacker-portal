import { useAuth } from "@contexts/auth/auth-context";
import { useAuthThrottling } from "@hooks/use-auth-throttling";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Chrome } from "@/components/common/brand-icons";
import { DataNote } from "@/components/common/data-note";
import { useAppForm } from "@/components/forms/form-context";
import { hasGoogleSignIn } from "@/settings/platform";
import { getAuthErrorMessage } from "./auth-error-messages";
import { AuthTitle } from "./auth-heading";
import { CaptchaSlot } from "./captcha-slot";
import { GoogleHint } from "./google-hint";

type LoginFormProps = {
  onToggleMode: () => void;
  onSuccess?: () => void;
  onForgotPassword?: () => void;
};

const LoginForm: React.FC<LoginFormProps> = ({
  onToggleMode,
  onSuccess,
  onForgotPassword,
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
        <div
          className="rounded-md border border-danger-line bg-danger-soft p-3"
          role="alert"
        >
          <p className="text-danger text-sm">{error}</p>
        </div>
      )}

      {/* Throttling Warning */}
      {isBlocked && (
        <div className="rounded-md border border-warning-line bg-warning-soft p-3">
          <p className="text-sm text-warning">
            {t("auth.tooManyAttempts")}{" "}
            {t("auth.tryAgainIn", { time: formatTimeRemaining() })}
          </p>
        </div>
      )}

      {/* Remaining Attempts */}
      {!isBlocked && remainingAttempts < WARNING_THRESHOLD && (
        <div className="rounded-md border border-info-line bg-info-soft p-3">
          <p className="text-info text-sm">
            {t("auth.remainingAttempts", { count: remainingAttempts })}
          </p>
        </div>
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

      {hasGoogleSignIn() ? (
        <>
          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-input border-t" />
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="bg-card px-2 text-primary">
                {t("auth.orContinueWith")}
              </span>
            </div>
          </div>

          <form.CancelButton
            className="w-full"
            data-testid="google-signin"
            onClick={handleGoogleSignIn}
          >
            <Chrome className="mr-2 h-5 w-5" />
            {t("auth.signInWithGoogle")}
          </form.CancelButton>
        </>
      ) : (
        <GoogleHint />
      )}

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
