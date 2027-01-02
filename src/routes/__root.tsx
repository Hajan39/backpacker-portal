import { AuthProvider } from "@contexts/auth/auth-context";
import { MessagesProvider } from "@contexts/messages/messages-context";
import { UserProvider } from "@contexts/user/user-context";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createRootRoute, Outlet } from "@tanstack/react-router";
import { TanStackRouterDevtools } from "@tanstack/react-router-devtools";
import { lazy, Suspense } from "react";
import { BlockedNotice } from "@/components/account/blocked-notice";
import CookieBanner from "@/components/banners/cookie-banner";
import { CommandPalette } from "@/components/common/command-palette";
import { ErrorBoundary } from "@/components/common/error-boundary";
import { InstallPrompt } from "@/components/common/install-prompt";
import { NotificationsSync } from "@/components/common/notifications-sync";
import PageFade from "@/components/common/page-fade";
import { PhoneApp } from "@/components/common/phone-app";
import { ReferralCapture } from "@/components/common/referral-capture";
import { Toasts } from "@/components/common/toasts";
import { WriteLimitNotice } from "@/components/common/write-limit-notice";
import { AreaTabs } from "@/components/layout/area-tabs";
import Footer from "@/components/layout/footer";
import Header from "@/components/layout/header";
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";
import { SkipLink } from "@/components/layout/skip-link";
import { AnalyticsProvider } from "@/components/providers/analytics-provider";
import { hasAnalytics, phone } from "@/settings/platform";
import { isNoRow } from "@/utils/supabase-helpers";

const AppParts = phone && lazy(phone.parts);

// Create a client
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes
      gcTime: 1000 * 60 * 10, // 10 minutes
      retry: (failureCount, error) => {
        // Don't retry on 4xx client errors (bad request, auth, etc)
        if (error instanceof Error) {
          // Sold, deleted or never there: asking again finds nothing either.
          if (isNoRow(error.cause)) {
            return false;
          }
          const message = error.message.toLowerCase();
          if (
            message.includes("400") ||
            message.includes("401") ||
            message.includes("403") ||
            message.includes("404")
          ) {
            return false;
          }
        }
        // Retry up to 3 times with exponential backoff for network/server errors
        return failureCount < 3;
      },
      retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 10_000),
    },
    mutations: {
      // The first try may have been saved although the answer got lost;
      // sending it again is for the member to decide.
      retry: false,
    },
  },
});

export const Route = createRootRoute({
  component: () => (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <UserProvider>
            <MessagesProvider>
              <AnalyticsProvider>
                <SkipLink />
                <PageFade />
                <div className="flex min-h-dvh flex-col bg-background">
                  <Header />
                  <BlockedNotice />
                  {/* A screen high from the start, or the footer jumps when a page loads. */}
                  <main
                    className="min-h-svh flex-1 outline-none has-[[data-short-page]]:min-h-0"
                    id="main-content"
                    tabIndex={-1}
                  >
                    <AreaTabs />
                    <Outlet />
                  </main>
                  <Footer />
                  {hasAnalytics && <CookieBanner />}
                  <MobileBottomNav />
                  <CommandPalette />
                  <ReferralCapture />
                  <InstallPrompt />
                  <PhoneApp />
                  <NotificationsSync />
                  <WriteLimitNotice />
                  {AppParts && (
                    <Suspense fallback={null}>
                      <AppParts />
                    </Suspense>
                  )}
                  {import.meta.env.DEV && <TanStackRouterDevtools />}
                </div>
                <Toasts />
              </AnalyticsProvider>
            </MessagesProvider>
          </UserProvider>
        </AuthProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  ),
});
