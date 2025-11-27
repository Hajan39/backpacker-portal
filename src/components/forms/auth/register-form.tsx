import { useAuth } from "@contexts/auth/auth-context";
import { Chrome } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "@/utils/i18n-helpers";
import { useAppForm } from "../form-context";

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

  const form = useAppForm({
    defaultValues: {
      email: "",
      password: "",
      confirmPassword: "",
    },
    onSubmit: async ({ value }) => {
      setLoading(true);
      setError("");

      try {
        await signUp(value.email, value.password);
        onSuccess?.();
      } catch (err: unknown) {
        setError(
          err instanceof Error
            ? err.message
            : t("auth.errors.createAccountFailed", "Failed to create account")
        );
      } finally {
        setLoading(false);
      }
    },
  });

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setError("");

    try {
      await signInWithGoogle();
      onSuccess?.();
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : t("auth.errors.googleSignInFailed", "Failed to sign in with Google")
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md space-y-6">
      <div className="text-center">
        <h2 className="font-bold text-2xl text-gray-900">{t("auth.signUp")}</h2>
        <p className="mt-2 text-gray-600 text-sm">
          {t("auth.signUpDescription")}
        </p>
      </div>

      {error && (
        <div className="rounded-md border border-danger-200 bg-danger-50 p-3">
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
              label={t("auth.password")}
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
              label={t("auth.confirmPassword")}
              name="confirmPassword"
              placeholder={t("auth.confirmPasswordPlaceholder")}
              required
              type="password"
            />
          )}
        </form.AppField>

        <form.SubmitButton className="w-full" loading={loading}>
          {t("auth.signUp")}
        </form.SubmitButton>
      </form>

      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-gray-300 border-t" />
        </div>
        <div className="relative flex justify-center text-sm">
          <span className="bg-white px-2 text-gray-500">
            {t("auth.orContinueWith")}
          </span>
        </div>
      </div>

      <form.CancelButton className="w-full" onClick={handleGoogleSignIn}>
        <Chrome className="mr-2 h-5 w-5" />
        {t("auth.signInWithGoogle")}
      </form.CancelButton>

      <div className="text-center">
        <form.Button
          className="text-primary-600 text-sm hover:text-primary-700"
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
