import { authService } from "@services/auth/auth-service";
import { Button } from "@ui/button";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useAppForm } from "../form-context";
import { getAuthErrorMessage } from "./auth-error-messages";
import { AuthDescription, AuthTitle } from "./auth-heading";
import { CaptchaSlot } from "./captcha-slot";

type ForgotPasswordFormProps = {
  onBackToLogin: () => void;
  onSuccess?: () => void;
  onClose?: () => void;
};

const ForgotPasswordForm: React.FC<ForgotPasswordFormProps> = ({
  onBackToLogin,
  onSuccess,
  onClose,
}) => {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>("");
  const [success, setSuccess] = useState(false);

  const resetFailed = () =>
    t("auth.passwordResetError", "Failed to send reset email");

  const form = useAppForm({
    defaultValues: {
      email: "",
    },
    onSubmit: async ({ value }) => {
      setLoading(true);
      setError("");

      try {
        const { error: resetError } = await authService.sendPasswordResetEmail(
          value.email
        );
        if (resetError) {
          setError(getAuthErrorMessage(resetError, t, resetFailed()));
          return;
        }
        setSuccess(true);
        onSuccess?.();
      } catch (err: unknown) {
        setError(getAuthErrorMessage(err, t, resetFailed()));
      } finally {
        setLoading(false);
      }
    },
  });

  if (success) {
    return (
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-success-100">
            <svg
              className="h-8 w-8 text-success-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <title>{t("ui.successIcon", "Success Icon")}</title>
              <path
                d="M5 13l4 4L19 7"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
              />
            </svg>
          </div>

          <AuthTitle className="font-bold text-2xl text-gray-900">
            {t("auth.checkYourEmail", "Check your email")}
          </AuthTitle>

          <AuthDescription className="mt-2 text-gray-600 text-sm">
            {t(
              "auth.passwordResetNeutral",
              "If an account exists for this address, we sent a reset link."
            )}
          </AuthDescription>
        </div>

        <div className="space-y-3">
          {onClose && (
            <Button className="w-full" onClick={onClose} type="button">
              {t("auth.close", "Close")}
            </Button>
          )}
          <form.CancelButton className="w-full" onClick={onBackToLogin}>
            {t("auth.backToLogin")}
          </form.CancelButton>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-md space-y-6">
      <div className="text-center">
        <AuthTitle className="font-bold text-2xl text-gray-900">
          {t("auth.forgotPassword")}
        </AuthTitle>

        <AuthDescription className="mt-2 text-gray-600 text-sm">
          {t("auth.forgotPasswordDescription")}
        </AuthDescription>
      </div>

      {error && (
        <div
          className="rounded-md border border-danger-200 bg-danger-50 p-3"
          role="alert"
        >
          <p className="text-danger-800 text-sm">{error}</p>
        </div>
      )}

      <form
        className="space-y-4"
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

        <CaptchaSlot />

        <form.SubmitButton className="w-full" loading={loading}>
          {t("auth.sendResetEmail")}
        </form.SubmitButton>
      </form>

      <div className="text-center">
        <form.Button
          className="text-primary-600 text-sm hover:text-primary-700"
          onClick={onBackToLogin}
          type="button"
        >
          {t("auth.backToLogin")}
        </form.Button>
      </div>
    </div>
  );
};

export default ForgotPasswordForm;
