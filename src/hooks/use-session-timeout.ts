import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '../contexts/auth/auth-context';

type SessionTimeoutOptions = {
  timeoutMinutes: number; // Session timeout v minutách
  warningMinutes: number; // Kdy zobrazit varování (např. 5 minut před timeoutem)
  extendSession: boolean; // Zda umožnit prodloužení session
};

const DEFAULT_OPTIONS: SessionTimeoutOptions = {
  timeoutMinutes: 30 * 24 * 60, // 30 dní (měsíc)
  warningMinutes: 5, // 5 minut varování
  extendSession: true,
};

export const useSessionTimeout = (
  options: Partial<SessionTimeoutOptions> = {}
) => {
  const config = { ...DEFAULT_OPTIONS, ...options };
  const { logout } = useAuth();
  const [showWarning, setShowWarning] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState<number>(0);
  const [isActive, setIsActive] = useState(true);

  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const warningRef = useRef<NodeJS.Timeout | null>(null);
  const lastActivityRef = useRef<number>(Date.now());

  // Reset timer při user aktivitě
  const resetTimer = useCallback(() => {
    lastActivityRef.current = Date.now();
    setIsActive(true);
    setShowWarning(false);

    // Clear existing timers
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    if (warningRef.current) {
      clearTimeout(warningRef.current);
    }

    // Set new warning timer
    const warningTime = config.timeoutMinutes - config.warningMinutes;
    warningRef.current = setTimeout(
      () => {
        setShowWarning(true);
        setTimeRemaining(config.warningMinutes);
      },
      warningTime * 60 * 1000
    );

    // Set new timeout timer
    timeoutRef.current = setTimeout(
      () => {
        logout();
      },
      config.timeoutMinutes * 60 * 1000
    );
  }, [config.timeoutMinutes, config.warningMinutes, logout]);

  // Extend session
  const extendSession = useCallback(() => {
    resetTimer();
  }, [resetTimer]);

  // Logout now
  const logoutNow = useCallback(() => {
    logout();
  }, [logout]);

  // Update countdown timer
  useEffect(() => {
    if (!showWarning) {
      return;
    }

    const interval = setInterval(() => {
      const remaining = Math.max(0, timeRemaining - 1);
      setTimeRemaining(remaining);

      if (remaining === 0) {
        logout();
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [showWarning, timeRemaining, logout]);

  // Setup activity listeners
  useEffect(() => {
    const events = [
      'mousedown',
      'mousemove',
      'keypress',
      'scroll',
      'touchstart',
      'click',
    ];

    const handleActivity = () => {
      if (isActive) {
        resetTimer();
      }
    };

    events.forEach((event) => {
      document.addEventListener(event, handleActivity, { passive: true });
    });

    // Initial timer setup
    resetTimer();

    return () => {
      events.forEach((event) => {
        document.removeEventListener(event, handleActivity);
      });

      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
      if (warningRef.current) {
        clearTimeout(warningRef.current);
      }
    };
  }, [isActive, resetTimer]);

  // Pause timer when tab is not visible
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        setIsActive(false);
        if (timeoutRef.current) {
          clearTimeout(timeoutRef.current);
        }
        if (warningRef.current) {
          clearTimeout(warningRef.current);
        }
      } else {
        setIsActive(true);
        resetTimer();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () =>
      document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [resetTimer]);

  const formatTimeRemaining = useCallback((): string => {
    const minutes = Math.floor(timeRemaining / 60);
    const seconds = timeRemaining % 60;

    if (minutes > 0) {
      return `${minutes}m ${seconds}s`;
    }
    return `${seconds}s`;
  }, [timeRemaining]);

  return {
    showWarning,
    timeRemaining,
    formatTimeRemaining,
    extendSession,
    logoutNow,
    isActive,
    config,
  };
};
