import { useNavigate } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/auth/auth-context';
import { useSessionTimeoutBanner } from '@/hooks/use-session-timeout';

// Constants for session timeout configuration
const SESSION_TIMEOUT_DAYS = 30;
const DAYS_IN_MONTH = 24;
const HOURS_IN_DAY = 60;

const SessionTimeoutBanner: React.FC = () => {
  const { t } = useTranslation();
  const { logout } = useAuth();
  const navigate = useNavigate();
  const { isWarning, getWarningMessage } = useSessionTimeoutBanner(
    SESSION_TIMEOUT_DAYS * DAYS_IN_MONTH * HOURS_IN_DAY
  );

  const extendSession = () => {
    // Reset timers by triggering user activity
    window.dispatchEvent(new Event('mousemove'));
  };

  const logoutNow = () => {
    logout();
    navigate({ to: '/auth/login' });
  };

  if (!isWarning) {
    return null;
  }

  return (
    <div className="fixed top-0 right-0 left-0 z-50 bg-warning-600 px-4 py-3 text-white">
      <div className="mx-auto flex max-w-7xl items-center justify-between">
        <div>
          <p className="font-medium">{getWarningMessage()}</p>
          <p className="text-sm text-warning-200">
            {t(
              'session.timeoutDescription',
              "Your session will expire soon. Click 'Extend Session' to stay logged in."
            )}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button
            className="bg-warning-700 text-white hover:bg-warning-800"
            onClick={extendSession}
            size="sm"
            variant="secondary"
          >
            {t('session.extendSession', 'Extend Session')}
          </Button>
          <Button
            className="bg-warning-700 text-white hover:bg-warning-800"
            onClick={logoutNow}
            size="sm"
            variant="secondary"
          >
            {t('session.logoutNow', 'Logout Now')}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default SessionTimeoutBanner;
