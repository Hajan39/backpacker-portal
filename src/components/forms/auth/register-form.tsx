import { useForm } from '@tanstack/react-form';
import { Chrome } from 'lucide-react';
import type React from 'react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../../contexts/auth/auth-context';
import {
  validateConfirmPassword,
  validateEmail,
  validatePassword,
} from '../../../utils/validation';
import { Button } from '../../ui/button';
import { FormInput } from '../form-input';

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
            <FormInput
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
            <FormInput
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
            <FormInput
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
        <Chrome className="mr-2 h-5 w-5" />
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
