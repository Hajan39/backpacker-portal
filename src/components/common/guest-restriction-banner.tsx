import { Lock, LogIn, UserPlus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '../ui/button';

type GuestRestrictionBannerProps = {
  title: string;
  message: string;
  actionType?: 'login' | 'register' | 'both';
  onLoginClick?: () => void;
  onRegisterClick?: () => void;
  className?: string;
};

const GuestRestrictionBanner: React.FC<GuestRestrictionBannerProps> = ({
  title,
  message,
  actionType = 'both',
  onLoginClick,
  onRegisterClick,
  className = '',
}) => {
  const { t } = useTranslation();

  const handleLoginClick = () => {
    if (onLoginClick) {
      onLoginClick();
    } else {
      // Fallback: try to find login button and click it
      const loginButton = document.querySelector('[data-auth="login"]');
      if (loginButton instanceof HTMLElement) {
        loginButton.click();
      }
    }
  };

  const handleRegisterClick = () => {
    if (onRegisterClick) {
      onRegisterClick();
    } else {
      // Fallback: try to find register button and click it
      const registerButton = document.querySelector('[data-auth="register"]');
      if (registerButton instanceof HTMLElement) {
        registerButton.click();
      }
    }
  };

  return (
    <div
      className={`rounded-lg border border-amber-200 bg-amber-50 p-6 text-center ${className}`}
    >
      <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-amber-100">
        <Lock className="h-8 w-8 text-amber-600" />
      </div>

      <h3 className="mb-2 font-semibold text-amber-800 text-lg">{title}</h3>

      <p className="mb-6 text-amber-700">{message}</p>

      <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
        {actionType === 'login' || actionType === 'both' ? (
          <Button
            className="flex items-center gap-2"
            onClick={handleLoginClick}
            size="sm"
            variant="primary"
          >
            <LogIn className="h-4 w-4" />
            {t('auth.signIn', 'Sign In')}
          </Button>
        ) : null}
        {actionType === 'register' || actionType === 'both' ? (
          <Button
            className="flex items-center gap-2"
            onClick={handleRegisterClick}
            size="lg"
            variant="outline"
          >
            <UserPlus className="h-4 w-4" />
            {t('auth.signUp', 'Sign Up')}
          </Button>
        ) : null}
      </div>

      <p className="mt-4 text-amber-600 text-sm">
        {t(
          'auth.registrationInfo',
          'Registration is free and takes just a few minutes'
        )}
      </p>
    </div>
  );
};

export default GuestRestrictionBanner;
