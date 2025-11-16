import { useCallback, useRef, useState } from "react";

type ThrottleOptions = {
  maxAttempts: number;
  timeWindow: number; // in milliseconds
  cooldownPeriod: number; // in milliseconds
};

type ThrottleState = {
  attempts: number;
  lastAttempt: number;
  blockedUntil: number;
};

const DEFAULT_OPTIONS: ThrottleOptions = {
  maxAttempts: 5,
  timeWindow: 5 * 60 * 1000, // 5 minutes
  cooldownPeriod: 15 * 60 * 1000, // 15 minutes
};

export const useAuthThrottling = (options: Partial<ThrottleOptions> = {}) => {
  const config = { ...DEFAULT_OPTIONS, ...options };
  const [isBlocked, setIsBlocked] = useState(false);
  const [remainingAttempts, setRemainingAttempts] = useState(
    config.maxAttempts
  );
  const [blockedUntil, setBlockedUntil] = useState<Date | null>(null);

  const throttleRef = useRef<ThrottleState>({
    attempts: 0,
    lastAttempt: 0,
    blockedUntil: 0,
  });

  const canAttempt = useCallback((): boolean => {
    const now = Date.now();
    const state = throttleRef.current;

    // Check if we're in cooldown period
    if (now < state.blockedUntil) {
      return false;
    }

    // Reset if time window has passed
    if (now - state.lastAttempt > config.timeWindow) {
      state.attempts = 0;
      state.blockedUntil = 0;
      setRemainingAttempts(config.maxAttempts);
      setIsBlocked(false);
      setBlockedUntil(null);
    }

    return state.attempts < config.maxAttempts;
  }, [config.maxAttempts, config.timeWindow]);

  const recordAttempt = useCallback((): void => {
    const now = Date.now();
    const state = throttleRef.current;

    state.attempts++;
    state.lastAttempt = now;

    const newRemaining = config.maxAttempts - state.attempts;
    setRemainingAttempts(newRemaining);

    // Block if max attempts reached
    if (state.attempts >= config.maxAttempts) {
      state.blockedUntil = now + config.cooldownPeriod;
      setIsBlocked(true);
      setBlockedUntil(new Date(state.blockedUntil));
    }
  }, [config.maxAttempts, config.cooldownPeriod]);

  const resetThrottle = useCallback((): void => {
    throttleRef.current = {
      attempts: 0,
      lastAttempt: 0,
      blockedUntil: 0,
    };
    setRemainingAttempts(config.maxAttempts);
    setIsBlocked(false);
    setBlockedUntil(null);
  }, [config.maxAttempts]);

  const getTimeUntilReset = useCallback((): number => {
    if (!(isBlocked && blockedUntil)) {
      return 0;
    }
    return Math.max(0, blockedUntil.getTime() - Date.now());
  }, [isBlocked, blockedUntil]);

  const formatTimeRemaining = useCallback((): string => {
    const timeLeft = getTimeUntilReset();
    if (timeLeft === 0) {
      return "";
    }

    const minutes = Math.floor(timeLeft / 60_000);
    const seconds = Math.floor((timeLeft % 60_000) / 1000);

    if (minutes > 0) {
      return `${minutes}m ${seconds}s`;
    }
    return `${seconds}s`;
  }, [getTimeUntilReset]);

  return {
    canAttempt,
    recordAttempt,
    resetThrottle,
    isBlocked,
    remainingAttempts,
    blockedUntil,
    getTimeUntilReset,
    formatTimeRemaining,
    maxAttempts: config.maxAttempts,
    timeWindow: config.timeWindow,
    cooldownPeriod: config.cooldownPeriod,
  };
};
