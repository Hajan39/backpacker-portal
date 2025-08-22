import { useNavigate } from '@tanstack/react-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/contexts/auth/auth-context';

type UseSessionTimeoutOptions = {
  timeoutMinutes?: number;
  warningMinutes?: number;
  onTimeout?: () => void;
  onWarning?: () => void;
};

type SessionTimeoutState = {
  isWarning: boolean;
  timeRemaining: number;
  isActive: boolean;
};

export const useSessionTimeout = ({
  timeoutMinutes = 30,
  warningMinutes = 5,
  onTimeout,
  onWarning,
}: UseSessionTimeoutOptions = {}): SessionTimeoutState => {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [state, setState] = useState<SessionTimeoutState>({
    isWarning: false,
    timeRemaining: timeoutMinutes * 60,
    isActive: false,
  });

  const timeoutRef = useRef<NodeJS.Timeout>(null);
  const warningRef = useRef<NodeJS.Timeout>(null);
  const activityRef = useRef<NodeJS.Timeout>(null);

  const resetTimers = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    if (warningRef.current) {
      clearTimeout(warningRef.current);
    }
    if (activityRef.current) {
      clearTimeout(activityRef.current);
    }

    const warningTime = (timeoutMinutes - warningMinutes) * 60;
    const timeoutTime = timeoutMinutes * 60;

    // Set warning timer
    warningRef.current = setTimeout(() => {
      setState((prev) => ({
        ...prev,
        isWarning: true,
        timeRemaining: warningMinutes * 60,
      }));
      if (onWarning) {
        onWarning();
      }
    }, warningTime * 1000);

    // Set timeout timer
    timeoutRef.current = setTimeout(() => {
      setState((prev) => ({
        ...prev,
        isActive: false,
        isWarning: false,
        timeRemaining: 0,
      }));
      if (onTimeout) {
        onTimeout();
      }
      logout();
      navigate({ to: '/auth/login' });
    }, timeoutTime * 1000);

    // Set activity timer for countdown
    const startCountdown = () => {
      activityRef.current = setInterval(() => {
        setState((prev) => {
          if (prev.timeRemaining <= 1) {
            return prev;
          }
          return {
            ...prev,
            timeRemaining: prev.timeRemaining - 1,
          };
        });
      }, 1000);
    };

    startCountdown();
  }, [timeoutMinutes, warningMinutes, onTimeout, onWarning, logout, navigate]);

  const handleUserActivity = useCallback(() => {
    if (state.isWarning) {
      setState((prev) => ({
        ...prev,
        isWarning: false,
        timeRemaining: timeoutMinutes * 60,
      }));
    }
    resetTimers();
  }, [state.isWarning, timeoutMinutes, resetTimers]);

  useEffect(() => {
    const events = [
      'mousedown',
      'mousemove',
      'keypress',
      'scroll',
      'touchstart',
      'click',
    ];

    events.forEach((event) => {
      document.addEventListener(event, handleUserActivity, true);
    });

    resetTimers();

    return () => {
      events.forEach((event) => {
        document.removeEventListener(event, handleUserActivity, true);
      });

      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
      if (warningRef.current) {
        clearTimeout(warningRef.current);
      }
      if (activityRef.current) {
        clearInterval(activityRef.current);
      }
    };
  }, [handleUserActivity, resetTimers]);

  useEffect(() => {
    setState((prev) => ({
      ...prev,
      isActive: true,
    }));
  }, []);

  return state;
};

export const useSessionTimeoutBanner = (timeoutMinutes = 30) => {
  const { t } = useTranslation();
  const { isWarning, timeRemaining, isActive } = useSessionTimeout({
    timeoutMinutes,
    warningMinutes: 5,
    onWarning: () => {
      // Show warning banner
      console.log(t('session.warning.message'));
    },
    onTimeout: () => {
      // Handle timeout
      console.log(t('session.timeout.message'));
    },
  });

  const formatTime = useCallback((seconds: number): string => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  }, []);

  const getWarningMessage = useCallback((): string => {
    if (!isWarning) {
      return '';
    }
    return t('session.warning.banner', {
      time: formatTime(timeRemaining),
    });
  }, [isWarning, timeRemaining, formatTime, t]);

  const getTimeoutMessage = useCallback((): string => {
    if (timeRemaining > 0) {
      return '';
    }
    return t('session.timeout.banner');
  }, [timeRemaining, t]);

  return {
    isWarning,
    isActive,
    timeRemaining,
    formatTime,
    getWarningMessage,
    getTimeoutMessage,
  };
};
