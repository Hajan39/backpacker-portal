import { useForm } from '@tanstack/react-form';
import type React from 'react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../../contexts/auth/auth-context';
import {
  validateConfirmPassword,
  validateEmail,
  validatePassword,
} from '../../../utils/validation';
import { Button, Input } from '../../ui';

interface RegisterFormProps {
  onToggleMode: () => void;
  onSuccess?: () => void;
}

const RegisterForm: React.FC<RegisterFormProps> = ({
  onToggleMode,
  onSuccess,
}) => {
  const { t } = useTranslation();
  const { signUp, signInWithGoogle } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>('');

  const form = useForm({
    defaultValues: {
      email: '',
      password: '',
      confirmPassword: '',
    },
    onSubmit: async ({ value }) => {
      setLoading(true);
      setError('');

      try {
        await signUp(value.email, value.password);
        onSuccess?.();
      } catch (err: unknown) {
        setError(
          err instanceof Error ? err.message : 'Failed to create account'
        );
      } finally {
        setLoading(false);
      }
    },
  });

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setError('');

    try {
      await signInWithGoogle();
      onSuccess?.();
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Failed to sign in with Google'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md space-y-6">
      <div className="text-center">
        <h2 className="font-bold text-2xl text-gray-900">{t('auth.signUp')}</h2>
        <p className="mt-2 text-gray-600 text-sm">
          {t('auth.signUpDescription')}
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
        <form.Field
          name="email"
          validators={{
            onChange: ({ value }) => validateEmail(value),
          }}
        >
          {(field) => (
            <Input
              error={
                field.state.meta.isTouched ? field.state.meta.errors[0] : ''
              }
              label={t('auth.email')}
              onBlur={field.handleBlur}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                field.handleChange(e.target.value)
              }
              placeholder={t('auth.emailPlaceholder')}
              required
              type="email"
              value={field.state.value}
            />
          )}
        </form.Field>

        <form.Field
          name="password"
          validators={{
            onChange: ({ value }) => validatePassword(value),
          }}
        >
          {(field) => (
            <Input
              error={
                field.state.meta.isTouched ? field.state.meta.errors[0] : ''
              }
              label={t('auth.password')}
              onBlur={field.handleBlur}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                field.handleChange(e.target.value)
              }
              placeholder={t('auth.passwordPlaceholder')}
              required
              type="password"
              value={field.state.value}
            />
          )}
        </form.Field>

        <form.Field
          name="confirmPassword"
          validators={{
            onChange: ({ value, fieldApi }) => {
              const password = fieldApi.form.getFieldValue('password');
              return validateConfirmPassword(password, value);
            },
          }}
        >
          {(field) => (
            <Input
              error={
                field.state.meta.isTouched ? field.state.meta.errors[0] : ''
              }
              label={t('auth.confirmPassword')}
              onBlur={field.handleBlur}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                field.handleChange(e.target.value)
              }
              placeholder={t('auth.confirmPasswordPlaceholder')}
              required
              type="password"
              value={field.state.value}
            />
          )}
        </form.Field>

        <Button
          className="w-full"
          disabled={!form.state.canSubmit}
          loading={loading}
          type="submit"
        >
          {t('auth.signUp')}
        </Button>
      </form>

      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-gray-300 border-t" />
        </div>
        <div className="relative flex justify-center text-sm">
          <span className="bg-white px-2 text-gray-500">
            {t('auth.orContinueWith')}
          </span>
        </div>
      </div>

      <Button
        className="w-full"
        loading={loading}
        onClick={handleGoogleSignIn}
        variant="secondary"
      >
        <svg className="mr-2 h-5 w-5" viewBox="0 0 24 24">
          <title>Google</title>
          <path
            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            fill="currentColor"
          />
          <path
            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            fill="currentColor"
          />
          <path
            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
            fill="currentColor"
          />
          <path
            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
            fill="currentColor"
          />
        </svg>
        {t('auth.signInWithGoogle')}
      </Button>

      <div className="text-center">
        <button
          className="text-primary-600 text-sm hover:text-primary-700"
          onClick={onToggleMode}
          type="button"
        >
          {t('auth.alreadyHaveAccount')} {t('auth.signIn')}
        </button>
      </div>
    </div>
  );
};

export default RegisterForm;
