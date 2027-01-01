import { authService } from "@services/auth/auth-service";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Notice } from "@/components/common/notice";
import { useAppForm } from "@/components/forms/form-context";
import { hasKeyboard } from "@/utils/has-keyboard";
import { getAuthErrorMessage } from "./auth-error-messages";
import { AuthDescription, AuthTitle } from "./auth-heading";
import { CaptchaSlot } from "./captcha-slot";

const NOT_DIGITS = /\D/g;

type CodeFormProps = {
  onBackToLogin: () => void;
  onSuccess: () => void;
};

/** Signs in with a code from an e-mail instead of a password. */
export function CodeForm({ onBackToLogin, onSuccess }: CodeFormProps) {
  const { t } = useTranslation();
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const run = async (
    call: () => Promise<{ error: unknown }>,
    onDone: () => void
  ) => {
    setLoading(true);
    setError("");
    const failed = await call().then(
      (result) => result.error,
      (thrown: unknown) => thrown ?? true
    );
    setLoading(false);
    if (failed) {
      setError(getAuthErrorMessage(failed, t, t("auth.errors.signInFailed")));
    } else {
      onDone();
    }
  };
  const send = (email: string) =>
    run(
      () => authService.sendSignInCode(email),
      () => setSentTo(email)
    );

  const form = useAppForm({
    defaultValues: { email: "", code: "" },
    onSubmit: ({ value }) =>
      sentTo === null
        ? send(value.email.trim())
        : run(
            () =>
              authService.signInWithCode(
                sentTo,
                value.code.replace(NOT_DIGITS, "")
              ),
            onSuccess
          ),
  });

  return (
    <div className="w-full max-w-md space-y-6">
      <div className="text-center">
        <AuthTitle className="font-bold text-2xl text-foreground">
          {t("auth.code.title")}
        </AuthTitle>
        {/* Read out when the text changes after sending. */}
        <div role="status">
          <AuthDescription className="wrap-anywhere mt-2 text-muted-foreground text-sm">
            {sentTo === null
              ? t("auth.code.hint")
              : t("auth.code.sent", { email: sentTo })}
          </AuthDescription>
        </div>
      </div>

      {error && (
        <Notice role="alert" tone="danger">
          {error}
        </Notice>
      )}

      <form
        className="space-y-4"
        data-testid="code-form"
        onSubmit={(e) => {
          e.preventDefault();
          e.stopPropagation();
          form.handleSubmit();
        }}
      >
        {sentTo === null ? (
          <form.AppField key="email" name="email">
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
        ) : (
          <form.AppField key="code" name="code">
            {(field) => (
              <field.TextField
                autoComplete="one-time-code"
                autoFocus={hasKeyboard()}
                help="auth.code"
                inputMode="numeric"
                label={t("auth.code.label")}
                maxLength={12}
                name="code"
                required
              />
            )}
          </form.AppField>
        )}

        <CaptchaSlot />

        <form.SubmitButton className="w-full" loading={loading}>
          {sentTo === null ? t("auth.code.send") : t("auth.signIn")}
        </form.SubmitButton>
        {sentTo !== null && (
          <form.CancelButton
            className="w-full"
            disabled={loading}
            onClick={() => send(sentTo)}
          >
            {t("auth.code.again")}
          </form.CancelButton>
        )}
      </form>

      <div className="text-center">
        <form.Button
          className="text-primary text-sm hover:text-primary"
          onClick={onBackToLogin}
          type="button"
        >
          {t("auth.backToLogin")}
        </form.Button>
      </div>
    </div>
  );
}
