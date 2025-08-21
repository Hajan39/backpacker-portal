import { useForm } from '@tanstack/react-form';
import { Chrome } from 'lucide-react';
import type React from 'react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../../contexts/auth/auth-context';
import { useAuthThrottling } from '../../../hooks/use-auth-throttling';
import { validateEmail, validatePassword } from '../../../utils/validation';
import { Button } from '../../ui/button';
import { FormInput } from '../form-input';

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
  const [error, setError] = useState<string>('');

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

  const form = useForm({
    defaultValues: {
      email: '',
      password: '',
    },
    onSubmit: async ({ value }) => {
      if (!canAttempt()) {
        setError(t('auth.tooManyAttempts'));
        return;
      }

      setLoading(true);
      setError('');

      try {
        await signIn(value.email, value.password);
        onSuccess?.();
      } catch (err: unknown) {
        recordAttempt();
        setError(err instanceof Error ? err.message : 'Failed to sign in');
      } finally {
        setLoading(false);
      }
    },
  });

  const handleGoogleSignIn = async () => {
    if (!canAttempt()) {
      setError(t('auth.tooManyAttempts'));
      return;
    }

    setLoading(true);
    setError('');

    try {
      await signInWithGoogle();
      onSuccess?.();
    } catch (err: unknown) {
      recordAttempt();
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
        <h2 className="font-bold text-2xl text-primary-800">
          {t('auth.signIn')}
        </h2>
        <p className="mt-2 text-primary-700 text-sm">
          {t('auth.signInDescription')}
        </p>
      </div>

      {error && (
        <div className="rounded-md border border-danger-200 bg-danger-50 p-3">
          <p className="text-danger-800 text-sm">{error}</p>
        </div>
      )}

      {/* Throttling Warning */}
      {isBlocked && (
        <div className="rounded-md border border-warning-200 bg-warning-50 p-3">
          <p className="text-sm text-warning-800">
            {t('auth.tooManyAttempts')}{' '}
            {t('auth.tryAgainIn', { time: formatTimeRemaining() })}
          </p>
        </div>
      )}

      {/* Remaining Attempts */}
      {!isBlocked && remainingAttempts < WARNING_THRESHOLD && (
        <div className="rounded-md border border-info-200 bg-info-50 p-3">
          <p className="text-info-800 text-sm">
            {t('auth.remainingAttempts', { count: remainingAttempts })}
          </p>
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

        <Button
          className="w-full"
          disabled={!form.state.canSubmit}
          loading={loading}
          type="submit"
        >
          {t('auth.signIn')}
        </Button>

        {/* Forgot Password Link */}
        <div className="text-center">
          <button
            className="text-primary-600 text-sm hover:text-primary-700"
            onClick={onForgotPassword}
            type="button"
          >
            {t('auth.forgotPassword')}
          </button>
        </div>
      </form>

      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-gray-300 border-t" />
        </div>
        <div className="relative flex justify-center text-sm">
          <span className="bg-white px-2 text-primary-600">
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
          {t('auth.noAccount')} {t('auth.signUp')}
        </button>
      </div>
    </div>
  );
};

export default LoginForm;
