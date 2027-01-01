/**
 * Analytics Provider
 *
 * Wraps the application with Google Analytics tracking and consent management.
 * Automatically tracks page views on route changes.
 */

import { useLocation } from "@tanstack/react-router";
import { type ReactNode, useEffect } from "react";
import { useAuth } from "@/contexts/auth/auth-context";
import { useAnalytics } from "@/hooks/use-analytics";

type AnalyticsProviderProps = {
  children: ReactNode;
};

export const AnalyticsProvider = ({
  children,
}: AnalyticsProviderProps): ReactNode => {
  const { trackPageView, updateConsent, isReady } = useAnalytics();
  const location = useLocation();
  const { currentUser } = useAuth();
  const member = currentUser?.id;

  // biome-ignore lint/correctness/useExhaustiveDependencies: the answer depends on who is signed in
  useEffect(() => {
    updateConsent();
  }, [member, updateConsent]);

  // Track page views on route changes
  useEffect(() => {
    if (!isReady) {
      return;
    }

    trackPageView(location.pathname);
  }, [location.pathname, isReady, trackPageView]);

  return <>{children}</>;
};
