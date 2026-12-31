import { useAuth } from "@contexts/auth/auth-context";
import { useState } from "react";
import { Chrome } from "@/components/common/brand-icons";
import { DataNote } from "@/components/common/data-note";
import { useAppForm } from "@/components/forms/form-context";
import { InviteWelcome } from "@/components/invite/invite-welcome";
import { hasGoogleSignIn } from "@/settings/platform";
import { useTranslation } from "@/utils/i18n-helpers";
import { getAuthErrorMessage } from "./auth-error-messages";
import { AuthDescription, AuthTitle } from "./auth-heading";
import { CaptchaSlot } from "./captcha-slot";
import { MIN_PASSWORD_LENGTH, meetsPasswordRules } from "./password-rules";

type RegisterFormProps = {
  onToggleMode: () => void;
  onSuccess?: () => void;
};

const RegisterForm: React.FC<RegisterFormProps> = ({
  onToggleMode,
  onSuccess,
}) => {
  const { t } = useTranslation();
  const { signUp, signInWithGoogle } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>("");
  const [registrationSuccess, setRegistrationSuccess] = useState(false);

  const createFailed = () =>
    t("auth.errors.createAccountFailed", "Failed to create account");
  const googleFailed = () =>
    t("auth.errors.googleSignInFailed", "Failed to sign in with Google");

  const form = useAppForm({
    defaultValues: {
      email: "",
      password: "",
      confirmPassword: "",
    },
    onSubmit: async ({ value }) => {
      setLoading(true);
      setError("");

      if (!meetsPasswordRules(value.password)) {
        setError(
          t(
            "auth.passwordRules",
            "At least 8 characters, including a lowercase letter (a–z), an uppercase letter (A–Z) and a number."
          )
        );
        setLoading(false);
        return;
      }

      // Validate passwords match
      if (value.password !== value.confirmPassword) {
        setError(t("auth.passwordsDoNotMatch", "Passwords do not match"));
        setLoading(false);
        return;
      }

      try {
        const { error: signUpError } = await signUp(
          value.email,
          value.password
        );

        // Check if email verification is required
        if (signUpError) {
          setError(getAuthErrorMessage(signUpError, t, createFailed()));
          return; // Don't show success if there's an error
        }

        setRegistrationSuccess(true);
        // Don't close modal immediately - show verification message
      } catch (err: unknown) {
        setError(getAuthErrorMessage(err, t, createFailed()));
      } finally {
        setLoading(false);
      }
    },
  });

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setError("");

    try {
      const { error: signInError } = await signInWithGoogle();

      if (signInError) {
        setError(getAuthErrorMessage(signInError, t, googleFailed()));
        return; // Don't call onSuccess if there's an error
      }

      // Only call onSuccess if sign in was successful
      onSuccess?.();
    } catch (err: unknown) {
      setError(getAuthErrorMessage(err, t, googleFailed()));
    } finally {
      setLoading(false);
    }
  };

  // Show success message after registration
  if (registrationSuccess) {
    return (
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-success-soft">
            <svg
              className="h-6 w-6 text-success"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <title>{t("common.success", "Success")}</title>
              <path
                d="M5 13l4 4L19 7"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
              />
            </svg>
          </div>
          <AuthTitle className="font-bold text-2xl text-foreground">
            {t("auth.verifyEmailTitle")}
          </AuthTitle>
          <AuthDescription className="mt-2 text-muted-foreground text-sm">
            {t("auth.verifyEmailDescription")}
          </AuthDescription>
        </div>

        <div className="rounded-md border border-info-line bg-info-soft p-4">
          <p className="text-info text-sm">{t("auth.verificationHint")}</p>
        </div>

        <div className="text-center">
          <button
            className="text-primary text-sm hover:text-primary"
            onClick={onToggleMode}
            type="button"
          >
            {t("auth.backToLogin")}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-md space-y-6">
      <div className="text-center">
        <AuthTitle className="font-bold text-2xl text-foreground">
          {t("auth.signUp")}
        </AuthTitle>
      </div>

      <InviteWelcome />

      {error && (
        <div
          className="rounded-md border border-danger-line bg-danger-soft p-3"
          role="alert"
        >
          <p className="text-danger text-sm">{error}</p>
        </div>
      )}

      <form
        className="space-y-4"
        data-testid="register-form"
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
              autoComplete="new-password"
              helperText={t(
                "auth.passwordRules",
                "At least 8 characters, including a lowercase letter (a–z), an uppercase letter (A–Z) and a number."
              )}
              label={t("auth.password")}
              minLength={MIN_PASSWORD_LENGTH}
              name="password"
              placeholder={t("auth.passwordPlaceholder")}
              required
              type="password"
            />
          )}
        </form.AppField>

        <form.AppField name="confirmPassword">
          {(field) => (
            <field.TextField
              autoComplete="new-password"
              label={t("auth.confirmPassword")}
              minLength={MIN_PASSWORD_LENGTH}
              name="confirmPassword"
              placeholder={t("auth.confirmPasswordPlaceholder")}
              required
              type="password"
            />
          )}
        </form.AppField>

        <CaptchaSlot />

        <form.SubmitButton
          className="w-full"
          data-testid="register-submit"
          loading={loading}
        >
          {t("auth.signUp")}
        </form.SubmitButton>
      </form>

      {hasGoogleSignIn() ? (
        <>
          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-input border-t" />
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="bg-card px-2 text-muted-foreground">
                {t("auth.orContinueWith")}
              </span>
            </div>
          </div>

          <form.CancelButton className="w-full" onClick={handleGoogleSignIn}>
            <Chrome className="mr-2 h-5 w-5" />
            {t("auth.signInWithGoogle")}
          </form.CancelButton>
        </>
      ) : null}

      <DataNote className="text-center" withTerms>
        {t("auth.accountNote")}
      </DataNote>

      <div className="text-center">
        <form.Button
          className="text-primary text-sm hover:text-primary"
          onClick={onToggleMode}
          type="button"
        >
          {t("auth.alreadyHaveAccount")} {t("auth.signIn")}
        </form.Button>
      </div>
    </div>
  );
};

export default RegisterForm;
