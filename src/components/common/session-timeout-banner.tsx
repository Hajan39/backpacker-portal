import { useTranslation } from 'react-i18next';
import { useSessionTimeout } from '../../hooks/use-session-timeout';
import { Button } from '../ui/button';

// Constants for session timeout configuration
const SESSION_TIMEOUT_DAYS = 30;
const DAYS_IN_MONTH = 24;
const HOURS_IN_DAY = 60;
const WARNING_MINUTES = 5;

const SessionTimeoutBanner: React.FC = () => {
  const { t } = useTranslation();
  const { showWarning, formatTimeRemaining, extendSession, logoutNow } =
    useSessionTimeout({
      timeoutMinutes: SESSION_TIMEOUT_DAYS * DAYS_IN_MONTH * HOURS_IN_DAY, // 30 days (month)
      warningMinutes: WARNING_MINUTES, // 5 minutes warning
      extendSession: true,
    });

  if (!showWarning) {
    return null;
  }

  return (
    <div className="fixed top-0 right-0 left-0 z-50 bg-warning-600 px-4 py-3 text-white">
      <div className="mx-auto flex max-w-7xl items-center justify-between">
        <div>
          <p className="font-medium">
            {t('session.timeoutWarning', { time: formatTimeRemaining() })}
          </p>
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
